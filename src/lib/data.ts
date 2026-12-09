"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  db,
  DEFAULT_PROFILE,
  historyKey,
  newId,
  toEntryId,
  type DayStats,
  type EntrySource,
  type HistoryFood,
  type LogEntry,
  type Meal,
  type Profile,
} from "./db";
import { scheduleSync } from "./sync";

// ---------- reads (live) ----------

export function useProfile(): Profile | undefined {
  return useLiveQuery(async () => (await db.profile.get("me")) ?? DEFAULT_PROFILE, []);
}

export function useEntries(date: string): LogEntry[] | undefined {
  return useLiveQuery(
    () =>
      db.entries
        .where("date")
        .equals(date)
        .filter((e) => !e.deletedAt)
        .sortBy("createdAt"),
    [date],
  );
}

export function useEntriesBetween(from: string, to: string): LogEntry[] | undefined {
  return useLiveQuery(
    () =>
      db.entries
        .where("date")
        .between(from, to, true, true)
        .filter((e) => !e.deletedAt)
        .toArray(),
    [from, to],
  );
}

export function useDayStats(date: string): DayStats | undefined | null {
  return useLiveQuery(async () => (await db.dayStats.get(date)) ?? null, [date]);
}

export function useDayStatsBetween(from: string, to: string): DayStats[] | undefined {
  return useLiveQuery(() => db.dayStats.where("date").between(from, to, true, true).toArray(), [from, to]);
}

export function useHistory(): HistoryFood[] | undefined {
  return useLiveQuery(
    () =>
      db.history
        .orderBy("lastUsedAt")
        .reverse()
        .filter((h) => !h.deletedAt)
        .toArray(),
    [],
  );
}

// ---------- writes ----------

export interface FoodInput {
  name: string;
  portion?: string;
  kcal: number;
  protein: number;
  carbs?: number | null;
  fat?: number | null;
}

export async function addEntry(
  date: string,
  meal: Meal,
  food: FoodInput,
  source: EntrySource,
  multiplier = 1,
): Promise<void> {
  const now = Date.now();
  const entry: LogEntry = {
    id: newId(),
    date,
    meal,
    name: food.name.slice(0, 120),
    portion: (food.portion ?? "").slice(0, 80),
    multiplier,
    kcal: Math.round(food.kcal * multiplier),
    protein: Math.round(food.protein * multiplier * 10) / 10,
    carbs: food.carbs != null ? Math.round(food.carbs * multiplier) : null,
    fat: food.fat != null ? Math.round(food.fat * multiplier) : null,
    source,
    createdAt: now,
    updatedAt: now,
    dirty: 1,
  };
  await db.transaction("rw", db.entries, db.history, async () => {
    await db.entries.add(entry);
    await rememberFood(food);
  });
  scheduleSync();
}

export type EntryPatch = Partial<Pick<LogEntry, "name" | "portion" | "meal" | "kcal" | "protein" | "carbs" | "fat">>;

/** Edit a logged entry in place (values are the final, already-multiplied amounts). */
export async function updateEntry(id: string, patch: EntryPatch): Promise<void> {
  const clean: EntryPatch = { ...patch };
  if (clean.name != null) clean.name = clean.name.trim().slice(0, 120) || "Food";
  if (clean.portion != null) clean.portion = clean.portion.slice(0, 80);
  if (clean.kcal != null) clean.kcal = Math.max(0, Math.round(clean.kcal));
  if (clean.protein != null) clean.protein = Math.max(0, Math.round(clean.protein * 10) / 10);
  if (clean.carbs != null) clean.carbs = Math.max(0, Math.round(clean.carbs));
  if (clean.fat != null) clean.fat = Math.max(0, Math.round(clean.fat));
  await db.entries.update(id, { ...clean, updatedAt: Date.now(), dirty: 1 });
  scheduleSync();
}

export async function deleteEntry(id: string): Promise<void> {
  const now = Date.now();
  await db.entries.update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
  scheduleSync();
}

/** Every added food, whatever the source, lands in History for one-tap re-logging. */
export async function rememberFood(food: FoodInput): Promise<void> {
  const key = historyKey(food.name, food.portion);
  const old = await db.history.get(key);
  const now = Date.now();
  await db.history.put({
    key,
    name: food.name.slice(0, 120),
    portion: (food.portion ?? "").slice(0, 80),
    kcal: food.kcal,
    protein: food.protein,
    carbs: food.carbs ?? null,
    fat: food.fat ?? null,
    uses: (old && !old.deletedAt ? old.uses : 0) + 1,
    lastUsedAt: now,
    updatedAt: now,
    deletedAt: null,
    dirty: 1,
  });
}

export async function forgetFood(key: string): Promise<void> {
  const now = Date.now();
  await db.history.update(key, { deletedAt: now, updatedAt: now, dirty: 1 });
  scheduleSync();
}

export async function setDayStats(date: string, patch: Partial<Pick<DayStats, "weightKg" | "waistCm" | "steps">>) {
  const old = await db.dayStats.get(date);
  await db.dayStats.put({ ...(old ?? { date }), ...patch, date, updatedAt: Date.now(), dirty: 1 });
  scheduleSync();
}

export async function saveProfile(patch: Partial<Omit<Profile, "id">>): Promise<void> {
  const old = (await db.profile.get("me")) ?? DEFAULT_PROFILE;
  await db.profile.put({ ...old, ...patch, id: "me", updatedAt: Date.now(), dirty: 1 });
  scheduleSync();
}

// ---------- backup ----------

export async function exportBackup(): Promise<string> {
  const [profile, entries, dayStats, history] = await Promise.all([
    db.profile.get("me"),
    db.entries.filter((e) => !e.deletedAt).toArray(),
    db.dayStats.toArray(),
    db.history.filter((h) => !h.deletedAt).toArray(),
  ]);
  return JSON.stringify({ app: "cal-track", version: 2, exported: new Date().toISOString(), profile, entries, dayStats, history }, null, 1);
}

/**
 * Imports a backup from this app (v2) or from the original Cut Tracker prototype (v1).
 * Merges: entries by id, body stats only where empty, history keeps the higher use count.
 */
export async function importBackup(text: string): Promise<{ entries: number; days: number; history: number }> {
  const b = JSON.parse(text);
  if (!b || (b.app !== "cal-track" && b.app !== "cut-tracker")) throw new Error("Not a Cut Tracker backup");
  const now = Date.now();
  const meals: Meal[] = ["breakfast", "lunch", "dinner", "snacks"];
  const num = (x: unknown) => (x == null || x === "" || !isFinite(Number(x)) ? null : Number(x));
  let nEntries = 0;
  let nDays = 0;
  let nHistory = 0;

  const incomingEntries: LogEntry[] = [];
  const incomingStats: DayStats[] = [];

  if (b.app === "cut-tracker") {
    // v1 prototype: { settings, days: { [date]: { items, weight, waist, steps } }, history }
    for (const [date, d] of Object.entries<Record<string, unknown>>(b.days ?? {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const items = Array.isArray(d.items) ? (d.items as Record<string, unknown>[]) : [];
      for (const x of items) {
        const meal = String(x.meal ?? "").toLowerCase() as Meal;
        incomingEntries.push({
          // v1 ids aren't UUIDs; Supabase needs one. Mapping is stable so re-imports de-dupe.
          id: x.id ? toEntryId(String(x.id)) : newId(),
          date,
          meal: meals.includes(meal) ? meal : "snacks",
          name: String(x.name ?? "Food").slice(0, 120),
          portion: "",
          multiplier: num(x.mult) ?? 1,
          kcal: Math.max(0, num(x.kcal) ?? 0),
          protein: Math.max(0, num(x.p) ?? 0),
          carbs: num(x.c),
          fat: num(x.f),
          source: "custom",
          createdAt: now + incomingEntries.length, // keep the backup's order within a day
          updatedAt: now,
          dirty: 1,
        });
      }
      incomingStats.push({ date, weightKg: num(d.weight), waistCm: num(d.waist), steps: num(d.steps) != null ? Math.round(num(d.steps)!) : null, updatedAt: now, dirty: 1 });
    }
    if (b.settings) {
      await saveProfile({
        kcalTarget: num(b.settings.kcal) ?? 1900,
        proteinTarget: num(b.settings.protein) ?? 150,
        maintenance: num(b.settings.maint) ?? 2295,
      });
    }
  } else {
    for (const e of (b.entries ?? []) as LogEntry[]) {
      if (!e?.date || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) continue;
      incomingEntries.push({
        ...e,
        id: e.id ? toEntryId(String(e.id)) : newId(),
        meal: meals.includes(e.meal) ? e.meal : "snacks",
        name: String(e.name ?? "Food").slice(0, 120),
        portion: String(e.portion ?? "").slice(0, 80),
        kcal: Math.max(0, num(e.kcal) ?? 0),
        protein: Math.max(0, num(e.protein) ?? 0),
        dirty: 1,
        updatedAt: now,
      });
    }
    for (const s of (b.dayStats ?? []) as DayStats[]) incomingStats.push({ ...s, dirty: 1, updatedAt: now });
    if (b.profile) await saveProfile({ ...b.profile, id: undefined });
  }

  await db.transaction("rw", db.entries, db.dayStats, db.history, async () => {
    for (const e of incomingEntries) {
      if (!(await db.entries.get(e.id))) {
        await db.entries.add(e);
        nEntries++;
      }
    }
    for (const s of incomingStats) {
      const old = await db.dayStats.get(s.date);
      const merged: DayStats = {
        date: s.date,
        weightKg: old?.weightKg ?? s.weightKg ?? null,
        waistCm: old?.waistCm ?? s.waistCm ?? null,
        steps: old?.steps ?? s.steps ?? null,
        updatedAt: now,
        dirty: 1,
      };
      if (!old || merged.weightKg !== old.weightKg || merged.waistCm !== old.waistCm || merged.steps !== old.steps) {
        await db.dayStats.put(merged);
        nDays++;
      }
    }
    for (const h of (b.history ?? []) as Record<string, unknown>[]) {
      if (!h?.name) continue;
      const name = String(h.name).slice(0, 120);
      const portion = String(h.portion ?? "").slice(0, 80);
      const key = historyKey(name, portion);
      const old = await db.history.get(key);
      await db.history.put({
        key,
        name,
        portion,
        kcal: num(h.kcal) ?? 0,
        protein: num(h.p ?? h.protein) ?? 0,
        carbs: num(h.c ?? h.carbs),
        fat: num(h.f ?? h.fat),
        uses: Math.max(num(h.uses) ?? 1, old?.uses ?? 0),
        lastUsedAt: Math.max(num(h.last ?? h.lastUsedAt) ?? 0, old?.lastUsedAt ?? 0),
        updatedAt: now,
        deletedAt: null,
        dirty: 1,
      });
      if (!old) nHistory++;
    }
  });
  scheduleSync();
  return { entries: nEntries, days: nDays, history: nHistory };
}
