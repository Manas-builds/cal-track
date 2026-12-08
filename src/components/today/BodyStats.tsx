"use client";

import { useState } from "react";
import { setDayStats, useDayStats } from "@/lib/data";

/** Weight, waist and steps for a day; saves on blur. */
export function BodyStats({ date }: { date: string }) {
  const stats = useDayStats(date);
  if (stats === undefined) return null;
  return <BodyStatsForm key={`${date}:${stats?.updatedAt ?? 0}`} date={date} initial={stats ?? undefined} />;
}

function BodyStatsForm({ date, initial }: { date: string; initial?: { weightKg?: number | null; waistCm?: number | null; steps?: number | null } }) {
  const [v, setV] = useState({
    weightKg: initial?.weightKg?.toString() ?? "",
    waistCm: initial?.waistCm?.toString() ?? "",
    steps: initial?.steps?.toString() ?? "",
  });
  const save = (k: keyof typeof v) => {
    const n = v[k].trim() === "" ? null : Number(v[k]);
    if (n !== null && !isFinite(n)) return;
    if (n === (initial?.[k] ?? null)) return;
    void setDayStats(date, { [k]: n });
  };
  const field = (k: keyof typeof v, label: string, mode: "decimal" | "numeric") => (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">
      {label}
      <input
        inputMode={mode}
        value={v[k]}
        onChange={(e) => setV((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.]/g, "") }))}
        onBlur={() => save(k)}
        className="h-11 w-full rounded-[16px] border border-line bg-sunken px-3 text-base font-bold text-ink outline-none focus:border-brand"
      />
    </label>
  );
  return (
    <div className="glass flex flex-col gap-2 rounded-[22px] p-3.5">
      <div className="grid grid-cols-3 gap-2">
        {field("weightKg", "Weight, kg", "decimal")}
        {field("waistCm", "Waist, cm", "decimal")}
        {field("steps", "Steps", "numeric")}
      </div>
      <p className="text-xs text-muted">Weigh in the morning, before food. Measure waist at the navel.</p>
    </div>
  );
}
