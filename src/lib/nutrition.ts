// Energy and target maths used by onboarding and the targets editor.

export type Sex = "male" | "female";
export type Goal = "lose" | "recomp" | "maintain" | "gain";
export type Pace = "gentle" | "steady" | "fast";
export type StepsBand = "lt3k" | "3to6k" | "6to10k" | "10kplus";
export type WorkDay = "desk" | "feet" | "physical";

export interface Baseline {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  bodyFatPct?: number | null;
  waistCm?: number | null;
}

export interface Activity {
  workoutsPerWeek: number;
  steps: StepsBand;
  workDay: WorkDay;
}

export interface GoalInput {
  goal: Goal;
  targetBodyFatPct: number;
  pace: Pace;
}

export const KCAL_PER_KG_FAT = 7700;

export const PACE_KG_PER_WEEK: Record<Pace, number> = {
  gentle: 0.25,
  steady: 0.35,
  fast: 0.5,
};

/** Lean mass in kg, when body fat is known. */
export function leanMass(b: Baseline): number | null {
  if (b.bodyFatPct == null || !(b.bodyFatPct > 0)) return null;
  return b.weightKg * (1 - b.bodyFatPct / 100);
}

/**
 * BMR. Uses Katch-McArdle when body fat is known (more accurate for
 * people who lift), otherwise Mifflin-St Jeor.
 */
export function bmr(b: Baseline): { kcal: number; method: "katch-mcardle" | "mifflin-st-jeor" } {
  const lbm = leanMass(b);
  if (lbm != null) {
    return { kcal: Math.round(370 + 21.6 * lbm), method: "katch-mcardle" };
  }
  const base = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age;
  return { kcal: Math.round(b.sex === "male" ? base + 5 : base - 161), method: "mifflin-st-jeor" };
}

/** Activity multiplier from training days, steps and work type (1.2–1.9). */
export function activityFactor(a: Activity): number {
  const steps: Record<StepsBand, number> = { lt3k: 0, "3to6k": 0.1, "6to10k": 0.2, "10kplus": 0.3 };
  const work: Record<WorkDay, number> = { desk: 0, feet: 0.1, physical: 0.2 };
  const training = Math.min(Math.max(a.workoutsPerWeek, 0), 7) * 0.0375;
  const f = 1.2 + steps[a.steps] + work[a.workDay] + training;
  return Math.round(Math.min(f, 1.9) * 100) / 100;
}

export function activityLabel(f: number): string {
  if (f < 1.3) return "Sedentary";
  if (f < 1.42) return "Light";
  if (f < 1.6) return "Moderate";
  if (f < 1.75) return "Active";
  return "Very active";
}

export function tdee(b: Baseline, a: Activity): number {
  return Math.round(bmr(b).kcal * activityFactor(a));
}

export interface Plan {
  bmr: number;
  bmrMethod: "katch-mcardle" | "mifflin-st-jeor";
  activityFactor: number;
  maintenance: number;
  deficit: number; // negative = surplus
  kcalTarget: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  kgPerWeek: number;
  fatToLoseKg: number | null;
  goalWeightKg: number | null;
  weeksToGoal: number | null;
  goalDate: string | null; // ISO date (local)
}

const round50 = (n: number) => Math.round(n / 50) * 50;

export function buildPlan(b: Baseline, a: Activity, g: GoalInput, today = new Date()): Plan {
  const { kcal: bmrKcal, method } = bmr(b);
  const factor = activityFactor(a);
  const maintenance = Math.round(bmrKcal * factor);

  let kgPerWeek = 0;
  let deficit = 0;
  if (g.goal === "lose" || g.goal === "recomp") {
    kgPerWeek = PACE_KG_PER_WEEK[g.pace] * (g.goal === "lose" ? 1.4 : 1);
    deficit = Math.round((kgPerWeek * KCAL_PER_KG_FAT) / 7);
  } else if (g.goal === "gain") {
    deficit = -250;
  }
  const kcalTarget = Math.max(round50(maintenance - deficit), b.sex === "male" ? 1500 : 1200);

  // Protein: 2.0 g/kg for lose/recomp, 1.8 otherwise. Fat: 25% of kcal. Carbs: the rest.
  const proteinG = Math.round((g.goal === "lose" || g.goal === "recomp" ? 2.0 : 1.8) * b.weightKg / 5) * 5;
  const fatG = Math.round((kcalTarget * 0.25) / 9);
  const carbsG = Math.max(0, Math.round((kcalTarget - proteinG * 4 - fatG * 9) / 4));

  let fatToLoseKg: number | null = null;
  let goalWeightKg: number | null = null;
  let weeksToGoal: number | null = null;
  let goalDate: string | null = null;
  const lbm = leanMass(b);
  if (lbm != null && (g.goal === "lose" || g.goal === "recomp") && b.bodyFatPct! > g.targetBodyFatPct) {
    const muscleGain = g.goal === "recomp" ? 1.5 : 0;
    goalWeightKg = Math.round(((lbm + muscleGain) / (1 - g.targetBodyFatPct / 100)) * 10) / 10;
    const fatNow = b.weightKg - lbm;
    const fatThen = goalWeightKg * (g.targetBodyFatPct / 100);
    fatToLoseKg = Math.round((fatNow - fatThen) * 10) / 10;
    weeksToGoal = kgPerWeek > 0 ? Math.ceil(fatToLoseKg / kgPerWeek) : null;
    if (weeksToGoal != null) {
      const d = new Date(today);
      d.setDate(d.getDate() + weeksToGoal * 7);
      goalDate = toISODate(d);
    }
  }

  return {
    bmr: bmrKcal,
    bmrMethod: method,
    activityFactor: factor,
    maintenance,
    deficit,
    kcalTarget,
    proteinG,
    fatG,
    carbsG,
    kgPerWeek,
    fatToLoseKg,
    goalWeightKg,
    weeksToGoal,
    goalDate,
  };
}

export type Status = "under" | "near" | "over";

/** Ring status: near = within 10% of target. */
export function calorieStatus(eaten: number, target: number): Status {
  if (eaten > target) return "over";
  if (target - eaten <= target * 0.1) return "near";
  return "under";
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDate(s: string, days: number): string {
  const d = fromISODate(s);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export const fmt = (n: number) => Math.round(n).toLocaleString("en-IN");
