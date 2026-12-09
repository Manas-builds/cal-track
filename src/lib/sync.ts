"use client";

import { db, isUuid, toEntryId, type DayStats, type HistoryFood, type LogEntry, type Profile } from "./db";
import { getSupabase } from "./supabase/client";

/*
  Offline-first sync with Supabase.
  - Every local write marks its row dirty and bumps updatedAt.
  - push(): upserts dirty rows, then clears dirty only if the row didn't change meanwhile.
  - pull(): fetches rows changed since the last pull and applies them unless the local
    copy is dirty (unsynced local edits always win until they're pushed).
  Deletes are tombstones (deleted_at) so they propagate between devices.
*/

export type SyncState = "offline" | "syncing" | "synced" | "error" | "local";
type Listener = (s: SyncState, detail?: string) => void;

const listeners = new Set<Listener>();
let state: SyncState = "local";
let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;

function emit(s: SyncState, detail?: string) {
  state = s;
  listeners.forEach((l) => l(s, detail));
}

export function onSyncState(l: Listener): () => void {
  listeners.add(l);
  l(state);
  return () => listeners.delete(l);
}

export function scheduleSync(delay = 800) {
  if (typeof window === "undefined") return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), delay);
}

const iso = (ms: number) => new Date(ms).toISOString();
const ms = (s: string | null | undefined) => (s ? Date.parse(s) : 0);

export async function syncNow(): Promise<void> {
  if (running) return running;
  const supabase = getSupabase();
  if (!supabase) return emit("local");
  if (typeof navigator !== "undefined" && !navigator.onLine) return emit("offline");

  running = (async () => {
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) return emit("local");
      emit("syncing");
      await push(uid);
      await pull();
      emit("synced");
    } catch (e) {
      emit("error", e instanceof Error ? e.message : String(e));
    } finally {
      running = null;
    }
  })();
  return running;
}

/**
 * Older imports (Cut Tracker v1 backups) stored ids like "mx96x35m8sq23", which the uuid
 * column rejects and which blocked every push. Re-key them to the same stable UUID import now uses.
 */
async function repairEntryIds() {
  const bad = await db.entries.filter((e) => !isUuid(e.id)).toArray();
  if (!bad.length) return;
  await db.transaction("rw", db.entries, async () => {
    for (const e of bad) {
      const id = toEntryId(e.id);
      await db.entries.delete(e.id);
      if (!(await db.entries.get(id))) await db.entries.put({ ...e, id, updatedAt: Date.now(), dirty: 1 });
    }
  });
}

async function push(uid: string) {
  const supabase = getSupabase()!;
  await repairEntryIds();

  const entries = await db.entries.where("dirty").equals(1).toArray();
  if (entries.length) {
    const { error } = await supabase.from("log_entries").upsert(
      entries.map((e) => ({
        id: e.id,
        user_id: uid,
        date: e.date,
        meal: e.meal,
        name: e.name,
        portion: e.portion,
        multiplier: e.multiplier,
        kcal: e.kcal,
        protein: e.protein,
        carbs: e.carbs ?? null,
        fat: e.fat ?? null,
        source: e.source,
        created_at: iso(e.createdAt),
        updated_at: iso(e.updatedAt),
        deleted_at: e.deletedAt ? iso(e.deletedAt) : null,
      })),
    );
    if (error) throw error;
    await clearDirty(db.entries, entries.map((e) => [e.id, e.updatedAt]));
  }

  const stats = await db.dayStats.where("dirty").equals(1).toArray();
  if (stats.length) {
    const { error } = await supabase.from("day_stats").upsert(
      stats.map((s) => ({
        user_id: uid,
        date: s.date,
        weight_kg: s.weightKg ?? null,
        waist_cm: s.waistCm ?? null,
        steps: s.steps ?? null,
        updated_at: iso(s.updatedAt),
      })),
      { onConflict: "user_id,date" },
    );
    if (error) throw error;
    await clearDirty(db.dayStats, stats.map((s) => [s.date, s.updatedAt]));
  }

  const hist = await db.history.where("dirty").equals(1).toArray();
  if (hist.length) {
    const { error } = await supabase.from("food_history").upsert(
      hist.map((h) => ({
        user_id: uid,
        key: h.key,
        name: h.name,
        portion: h.portion,
        kcal: h.kcal,
        protein: h.protein,
        carbs: h.carbs ?? null,
        fat: h.fat ?? null,
        uses: h.uses,
        last_used_at: iso(h.lastUsedAt),
        updated_at: iso(h.updatedAt),
        deleted_at: h.deletedAt ? iso(h.deletedAt) : null,
      })),
      { onConflict: "user_id,key" },
    );
    if (error) throw error;
    await clearDirty(db.history, hist.map((h) => [h.key, h.updatedAt]));
  }

  const profile = await db.profile.get("me");
  if (profile?.dirty) {
    const { error } = await supabase.from("profiles").upsert({
      user_id: uid,
      onboarded: profile.onboarded,
      kcal_target: profile.kcalTarget,
      protein_target: profile.proteinTarget,
      maintenance: profile.maintenance,
      baseline: profile.baseline ?? null,
      activity: profile.activity ?? null,
      goal: profile.goal ?? null,
      plan: profile.plan ?? null,
      updated_at: iso(profile.updatedAt),
    });
    if (error) throw error;
    await clearDirty(db.profile, [["me", profile.updatedAt]]);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function clearDirty(table: any, rows: [string, number][]) {
  await db.transaction("rw", table, async () => {
    for (const [key, updatedAt] of rows) {
      const cur = await table.get(key);
      if (cur && cur.updatedAt === updatedAt) await table.update(key, { dirty: 0 });
    }
  });
}

async function pull() {
  const supabase = getSupabase()!;
  const since = ((await db.meta.get("lastPull"))?.value as string | undefined) ?? "1970-01-01T00:00:00Z";
  const startedAt = new Date().toISOString();

  const [entries, stats, hist, prof] = await Promise.all([
    supabase.from("log_entries").select("*").gt("updated_at", since).limit(5000),
    supabase.from("day_stats").select("*").gt("updated_at", since).limit(5000),
    supabase.from("food_history").select("*").gt("updated_at", since).limit(2000),
    supabase.from("profiles").select("*").maybeSingle(),
  ]);
  for (const r of [entries, stats, hist, prof]) if (r.error) throw r.error;

  await db.transaction("rw", [db.entries, db.dayStats, db.history, db.profile, db.meta], async () => {
    for (const r of entries.data ?? []) {
      const local = await db.entries.get(r.id);
      if (local?.dirty || (local && local.updatedAt >= ms(r.updated_at))) continue;
      const row: LogEntry = {
        id: r.id,
        date: r.date,
        meal: r.meal,
        name: r.name,
        portion: r.portion ?? "",
        multiplier: Number(r.multiplier),
        kcal: Number(r.kcal),
        protein: Number(r.protein),
        carbs: r.carbs,
        fat: r.fat,
        source: r.source,
        createdAt: ms(r.created_at),
        updatedAt: ms(r.updated_at),
        deletedAt: r.deleted_at ? ms(r.deleted_at) : null,
        dirty: 0,
      };
      await db.entries.put(row);
    }
    for (const r of stats.data ?? []) {
      const local = await db.dayStats.get(r.date);
      if (local?.dirty || (local && local.updatedAt >= ms(r.updated_at))) continue;
      const row: DayStats = { date: r.date, weightKg: r.weight_kg, waistCm: r.waist_cm, steps: r.steps, updatedAt: ms(r.updated_at), dirty: 0 };
      await db.dayStats.put(row);
    }
    for (const r of hist.data ?? []) {
      const local = await db.history.get(r.key);
      if (local?.dirty || (local && local.updatedAt >= ms(r.updated_at))) continue;
      const row: HistoryFood = {
        key: r.key,
        name: r.name,
        portion: r.portion ?? "",
        kcal: Number(r.kcal),
        protein: Number(r.protein),
        carbs: r.carbs,
        fat: r.fat,
        uses: r.uses,
        lastUsedAt: ms(r.last_used_at),
        updatedAt: ms(r.updated_at),
        deletedAt: r.deleted_at ? ms(r.deleted_at) : null,
        dirty: 0,
      };
      await db.history.put(row);
    }
    const p = prof.data;
    if (p) {
      const local = await db.profile.get("me");
      if (!local?.dirty && (!local || local.updatedAt < ms(p.updated_at))) {
        const row: Profile = {
          id: "me",
          onboarded: p.onboarded,
          kcalTarget: p.kcal_target,
          proteinTarget: Number(p.protein_target),
          maintenance: p.maintenance,
          baseline: p.baseline ?? undefined,
          activity: p.activity ?? undefined,
          goal: p.goal ?? undefined,
          plan: p.plan ?? undefined,
          updatedAt: ms(p.updated_at),
          dirty: 0,
        };
        await db.profile.put(row);
      }
    }
    await db.meta.put({ key: "lastPull", value: startedAt });
  });
}

/** Sign-out clears local data so the next account starts clean. */
export async function clearLocalData() {
  await Promise.all([db.entries.clear(), db.dayStats.clear(), db.history.clear(), db.profile.clear(), db.meta.clear()]);
}
