"use client";

import Dexie, { type EntityTable } from "dexie";
import type { Activity, Baseline, GoalInput, Plan } from "./nutrition";

export type Meal = "breakfast" | "lunch" | "dinner" | "snacks";
export const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snacks"];
export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks",
};

export type EntrySource = "library" | "custom" | "ai_text" | "ai_photo" | "barcode" | "history";

/** Every synced row carries updatedAt (ms) and dirty (1 = not yet pushed). */
interface Syncable {
  updatedAt: number;
  dirty: 0 | 1;
  deletedAt?: number | null;
}

export interface LogEntry extends Syncable {
  id: string;
  date: string; // local YYYY-MM-DD
  meal: Meal;
  name: string;
  portion: string;
  multiplier: number;
  kcal: number; // already multiplied
  protein: number;
  carbs?: number | null;
  fat?: number | null;
  source: EntrySource;
  createdAt: number;
}

export interface DayStats extends Syncable {
  date: string;
  weightKg?: number | null;
  waistCm?: number | null;
  steps?: number | null;
}

export interface HistoryFood extends Syncable {
  key: string; // normalised name|portion
  name: string;
  portion: string;
  kcal: number;
  protein: number;
  carbs?: number | null;
  fat?: number | null;
  uses: number;
  lastUsedAt: number;
}

export interface Profile extends Syncable {
  id: "me";
  onboarded: boolean;
  kcalTarget: number;
  proteinTarget: number;
  maintenance: number;
  baseline?: Baseline;
  activity?: Activity;
  goal?: GoalInput;
  plan?: Plan;
}

export interface Meta {
  key: string;
  value: unknown;
}

export class CalTrackDB extends Dexie {
  entries!: EntityTable<LogEntry, "id">;
  dayStats!: EntityTable<DayStats, "date">;
  history!: EntityTable<HistoryFood, "key">;
  profile!: EntityTable<Profile, "id">;
  meta!: EntityTable<Meta, "key">;

  constructor() {
    super("cal-track");
    this.version(1).stores({
      entries: "id, date, [date+meal], dirty, updatedAt",
      dayStats: "date, dirty",
      history: "key, lastUsedAt, dirty",
      profile: "id",
      meta: "key",
    });
  }
}

export const db = new CalTrackDB();

export const DEFAULT_PROFILE: Profile = {
  id: "me",
  onboarded: false,
  kcalTarget: 1900,
  proteinTarget: 150,
  maintenance: 2295,
  updatedAt: 0,
  dirty: 0,
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID_RE.test(s);

/** Formats 16 bytes as an RFC 4122 v4 UUID. */
function toUuid(b: Uint8Array): string {
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Always a UUID (Supabase log_entries.id is uuid). randomUUID needs a secure context, so fall back. */
export const newId = () => {
  const c = typeof crypto !== "undefined" ? (crypto as Partial<Crypto>) : undefined;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  return toUuid(b);
};

/**
 * Maps a non-UUID id (e.g. the old Cut Tracker prototype's "mx96x35m8sq23") to a stable UUID,
 * so re-importing the same backup still de-duplicates. UUIDs pass through unchanged.
 */
export function toEntryId(id: string): string {
  if (isUuid(id)) return id.toLowerCase();
  // cyrb128: four 32-bit hashes of the old id = 128 bits.
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  const s = `cut-tracker:${id}`;
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  const out = new Uint8Array(16);
  new DataView(out.buffer).setUint32(0, (h1 ^ h2 ^ h3 ^ h4) >>> 0);
  new DataView(out.buffer).setUint32(4, (h2 ^ h1) >>> 0);
  new DataView(out.buffer).setUint32(8, (h3 ^ h1) >>> 0);
  new DataView(out.buffer).setUint32(12, (h4 ^ h1) >>> 0);
  return toUuid(out);
}

export const historyKey = (name: string, portion = "") =>
  `${name}|${portion}`.toLowerCase().replace(/\s+/g, " ").trim();
