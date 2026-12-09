"use client";

import { PacmanLoader } from "@/components/ui/PacmanLoader";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CalorieBars, LineChart, type DayPoint } from "@/components/progress/Charts";
import { Segmented } from "@/components/ui/Controls";
import { StatTile } from "@/components/ui/Progress";
import { useDayStatsBetween, useEntriesBetween, useProfile } from "@/lib/data";
import { useToday } from "@/lib/hooks";
import { fmt, fromISODate, KCAL_PER_KG_FAT, shiftDate } from "@/lib/nutrition";

type Range = "week" | "month";

export default function ProgressPage() {
  const today = useToday();
  const [range, setRange] = useState<Range>("week");
  const n = range === "week" ? 7 : 30;
  const from = today ? shiftDate(today, -(n - 1)) : "";
  const profile = useProfile();
  const entries = useEntriesBetween(from, today);
  const stats = useDayStatsBetween(today ? shiftDate(today, -55) : "", today);
  const router = useRouter();

  const view = useMemo(() => {
    if (!today || !entries || !profile) return null;
    const dates = Array.from({ length: n }, (_, i) => shiftDate(from, i));
    const byDay = new Map<string, { kcal: number; protein: number }>();
    for (const e of entries) {
      const d = byDay.get(e.date) ?? { kcal: 0, protein: 0 };
      d.kcal += e.kcal;
      d.protein += e.protein;
      byDay.set(e.date, d);
    }
    const label = (d: string) =>
      range === "week" ? fromISODate(d).toLocaleDateString("en-IN", { weekday: "narrow" }) : String(fromISODate(d).getDate());
    const days: DayPoint[] = dates.map((d) => ({ date: d, label: label(d), value: byDay.get(d)?.kcal ?? null, partial: d === today }));
    const complete = dates.filter((d) => d !== today && byDay.has(d)).map((d) => byDay.get(d)!);
    const avgK = complete.length ? complete.reduce((a, d) => a + d.kcal, 0) / complete.length : 0;
    const avgP = complete.length ? complete.reduce((a, d) => a + d.protein, 0) / complete.length : 0;
    const hit = complete.filter((d) => d.protein >= profile.proteinTarget * 0.95).length;
    const over = complete.filter((d) => d.kcal > profile.kcalTarget).length;
    const weekly = complete.length ? ((profile.maintenance - avgK) * 7) / KCAL_PER_KG_FAT : null;
    return { days, dates, byDay, avgK, avgP, hit, over, logged: complete.length, weekly };
  }, [today, entries, profile, n, from, range]);

  const body = useMemo(() => {
    if (!stats) return null;
    const pts = stats.filter((s) => s.weightKg || s.waistCm).sort((a, b) => a.date.localeCompare(b.date));
    return {
      labels: pts.map((s) => fromISODate(s.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })),
      weight: pts.map((s) => s.weightKg ?? null),
      waist: pts.map((s) => s.waistCm ?? null),
      dW: delta(pts.map((s) => s.weightKg)),
      dWaist: delta(pts.map((s) => s.waistCm)),
    };
  }, [stats]);

  if (!view || !profile) return <PacmanLoader />;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[13px] text-muted">
            {fromISODate(from).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – {fromISODate(today).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </div>
          <h1 className="text-[28px] font-extrabold tracking-tight">Progress</h1>
        </div>
        <Segmented
          label="Range"
          value={range}
          onChange={setRange}
          options={[
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ]}
        />
      </header>

      <div className="grid grid-cols-2 gap-2">
        <StatTile tint label="Projected fat change" value={view.weekly == null ? "—" : `${view.weekly >= 0 ? "−" : "+"}${Math.abs(view.weekly).toFixed(2)}`} unit="kg/wk" />
        <StatTile label="Average intake" value={view.logged ? fmt(view.avgK) : "—"} unit="kcal" />
        <StatTile label="Average protein" value={view.logged ? String(Math.round(view.avgP)) : "—"} unit="g" />
        <StatTile label="Protein target hit" value={String(view.hit)} unit={`of ${view.logged} days`} />
      </div>

      <section className="glass flex flex-col gap-3 rounded-[22px] p-4">
        <h2 className="text-[17px] font-bold">
          {view.logged === 0 ? "Calories per day" : view.over === 0 ? `Every logged day under ${fmt(profile.kcalTarget)} kcal` : `${view.over} ${view.over === 1 ? "day" : "days"} over ${fmt(profile.kcalTarget)} kcal`}
        </h2>
        <CalorieBars days={view.days} target={profile.kcalTarget} onPick={(d) => router.push(`/history?date=${d}`)} />
        <div className="flex flex-wrap gap-3.5 text-xs text-muted">
          <Legend color="var(--status-under)">On track</Legend>
          <Legend color="var(--status-over)">Over</Legend>
          <Legend color="var(--surface-sunken)" dashed>
            Today so far
          </Legend>
        </div>
      </section>

      <section className="glass flex flex-col gap-2.5 rounded-[22px] p-4">
        <h2 className="text-[17px] font-bold">Protein vs {profile.proteinTarget} g target</h2>
        <LineChart
          ariaLabel="Daily protein against target"
          labels={view.days.map((d) => d.label)}
          target={profile.proteinTarget}
          targetLabel={`${profile.proteinTarget} g`}
          series={[{ name: "Protein", color: "var(--macro-protein)", values: view.dates.map((d) => (view.byDay.has(d) ? Math.round(view.byDay.get(d)!.protein) : null)) }]}
        />
      </section>

      <section className="glass flex flex-col gap-2.5 rounded-[22px] p-4">
        <h2 className="text-[17px] font-bold">
          {body && body.dW != null ? `Weight ${body.dW <= 0 ? "down" : "up"} ${Math.abs(body.dW).toFixed(1)} kg` : "Weight and waist"}
          {body && body.dWaist != null ? `, waist ${body.dWaist <= 0 ? "down" : "up"} ${Math.abs(body.dWaist).toFixed(1)} cm` : ""}
        </h2>
        {body && (
          <LineChart
            ariaLabel="Weight and waist over the last 8 weeks"
            labels={body.labels}
            series={[
              { name: "Weight", color: "var(--brand)", values: body.weight },
              { name: "Waist", color: "var(--macro-carbs)", values: body.waist, dashed: true },
            ]}
          />
        )}
        <div className="flex gap-4 text-xs text-muted">
          <Legend color="var(--brand)" line>
            Weight, kg
          </Legend>
          <Legend color="var(--macro-carbs)" line>
            Waist, cm
          </Legend>
        </div>
      </section>
    </div>
  );
}

function delta(xs: (number | null | undefined)[]) {
  const v = xs.filter((x): x is number => x != null);
  return v.length > 1 ? v[v.length - 1] - v[0] : null;
}

function Legend({ color, children, dashed, line }: { color: string; children: React.ReactNode; dashed?: boolean; line?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <i
        className={line ? "h-[3px] w-3.5" : "size-2.5 rounded-[3px]"}
        style={{ background: color, border: dashed ? "1px dashed var(--ink-muted)" : undefined }}
      />
      {children}
    </span>
  );
}
