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

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const historyKey = (name: string, portion = "") =>
  `${name}|${portion}`.toLowerCase().replace(/\s+/g, " ").trim();
