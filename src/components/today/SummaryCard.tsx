"use client";

import { MacroTile, ProgressRing, StatusLabel } from "@/components/ui/Progress";
import type { LogEntry } from "@/lib/db";
import { calorieStatus, fmt } from "@/lib/nutrition";

export function totals(entries: LogEntry[] = []) {
  return entries.reduce(
    (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein, carbs: a.carbs + (e.carbs ?? 0), fat: a.fat + (e.fat ?? 0) }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export function SummaryCard({ entries, kcalTarget, proteinTarget }: { entries: LogEntry[]; kcalTarget: number; proteinTarget: number }) {
  const t = totals(entries);
  const left = kcalTarget - t.kcal;
  const status = calorieStatus(t.kcal, kcalTarget);
  // Carbs/fat targets follow the 25% fat split used at onboarding.
  const fatTarget = Math.round((kcalTarget * 0.25) / 9);
  const carbsTarget = Math.max(0, Math.round((kcalTarget - proteinTarget * 4 - fatTarget * 9) / 4));

  return (
    <section aria-label="Today's summary" className={`flex flex-col items-center gap-4 rounded-[22px] p-5 ${status === "over" ? "glass bg-over-soft" : "glass"}`}>
      <ProgressRing value={t.kcal} max={kcalTarget} status={status} label={`${fmt(t.kcal)} of ${fmt(kcalTarget)} kcal eaten`}>
        <span className="text-5xl font-bold leading-[52px] tracking-tight">{fmt(Math.abs(left))}</span>
        <span className="text-xs text-muted">{left >= 0 ? `kcal left of ${fmt(kcalTarget)}` : "kcal over"}</span>
      </ProgressRing>
      <StatusLabel status={status} left={left} />
      <div className="grid w-full grid-cols-3 gap-2">
        <MacroTile name="Protein" kind="protein" value={t.protein} target={proteinTarget} />
        <MacroTile name="Carbs" kind="carbs" value={t.carbs} target={carbsTarget} />
        <MacroTile name="Fat" kind="fat" value={t.fat} target={fatTarget} />
      </div>
    </section>
  );
}
