"use client";

import { fmt } from "@/lib/nutrition";

export interface DayPoint {
  label: string; // short day or date label
  date: string;
  value: number | null; // null = nothing logged
  partial?: boolean; // today, still in progress
}

/** Calories per day against the target line; over-target bars in the "over" status colour. */
export function CalorieBars({ days, target, onPick }: { days: DayPoint[]; target: number; onPick?: (date: string) => void }) {
  const H = 176;
  const max = Math.max(target * 1.25, ...days.map((d) => d.value ?? 0));
  const tY = (target / max) * H + 20;
  const dense = days.length > 10;
  return (
    <div className="relative h-[200px]" role="img" aria-label={`Calories per day against a ${fmt(target)} kcal target`}>
      <div className="absolute inset-x-0 border-t border-dashed border-muted" style={{ bottom: tY }} />
      <span className="absolute right-0 text-[11px] text-muted" style={{ bottom: tY + 4 }}>
        {fmt(target)} target
      </span>
      <div className="absolute inset-0 grid items-end" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))`, gap: dense ? 2 : 8 }}>
        {days.map((d, i) => {
          const h = d.value ? Math.max((d.value / max) * H, 4) : 4;
          const color = d.value == null ? "var(--surface-sunken)" : d.partial ? "var(--surface-sunken)" : d.value > target ? "var(--status-over)" : "var(--status-under)";
          const showLabel = !dense || i % 5 === 0 || i === days.length - 1;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => onPick?.(d.date)}
              aria-label={`${d.date}: ${d.value ? `${fmt(d.value)} kcal` : "nothing logged"}`}
              className="flex h-full min-w-0 flex-col items-center justify-end gap-1"
            >
              {!dense && <span className="text-[10.5px] whitespace-nowrap text-muted">{d.value ? fmt(d.value) : ""}</span>}
              <span
                className="w-full rounded-t-[8px] rounded-b-[4px]"
                style={{ height: h, background: color, border: d.partial ? "1px dashed var(--ink-muted)" : undefined }}
              />
              <span className="h-4 text-xs text-muted">{showLabel ? d.label : ""}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Simple responsive line chart (viewBox scaled) with an optional target line. */
export function LineChart({
  series,
  labels,
  target,
  targetLabel,
  height = 150,
  ariaLabel,
}: {
  series: { name: string; color: string; values: (number | null)[]; dashed?: boolean; unit?: string }[];
  labels: string[];
  target?: number;
  targetLabel?: string;
  height?: number;
  ariaLabel: string;
}) {
  const W = 320;
  const padT = 14, padB = 24, padR = 40;
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null)).concat(target != null ? [target] : []);
  if (all.length === 0) return <p className="py-6 text-center text-sm text-muted">Not enough data yet.</p>;
  const lo = Math.min(...all), hi = Math.max(...all);
  const span = hi - lo || 1;
  const n = labels.length;
  const x = (i: number) => (n === 1 ? (W - padR) / 2 : 8 + (i * (W - padR - 16)) / (n - 1));
  const y = (v: number) => padT + (1 - (v - lo) / span) * (height - padT - padB);
  const ticks = labels.map((l, i) => ({ l, i })).filter(({ i }) => n <= 8 || i % Math.ceil(n / 6) === 0 || i === n - 1);

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={ariaLabel}>
      {target != null && (
        <>
          <line x1="0" x2={W} y1={y(target)} y2={y(target)} stroke="var(--ink-muted)" strokeDasharray="4 4" />
          <text x={W} y={y(target) - 6} textAnchor="end" fontSize="11" fill="var(--ink-muted)">
            {targetLabel}
          </text>
        </>
      )}
      {series.map((s) => {
        const pts = s.values.map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean);
        const lastIdx = s.values.map((v, i) => (v == null ? -1 : i)).reduce((a, b) => Math.max(a, b), -1);
        return (
          <g key={s.name}>
            <polyline points={pts.join(" ")} fill="none" stroke={s.color} strokeWidth="3" strokeDasharray={s.dashed ? "6 4" : undefined} strokeLinejoin="round" strokeLinecap="round" />
            {s.values.map((v, i) => (v == null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={3.5} fill={s.color} />))}
            {lastIdx >= 0 && (
              <text x={x(lastIdx) + 8} y={y(s.values[lastIdx]!) + 4} fontSize="12" fontWeight="700" fill={s.color}>
                {s.values[lastIdx]}
              </text>
            )}
          </g>
        );
      })}
      {ticks.map(({ l, i }) => (
        <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize="11" fill="var(--ink-muted)">
          {l}
        </text>
      ))}
    </svg>
  );
}
