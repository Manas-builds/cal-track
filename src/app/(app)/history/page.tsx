"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { totals } from "@/components/today/SummaryCard";
import { addEntry, useDayStats, useEntries, useEntriesBetween, useHistory, useProfile } from "@/lib/data";
import { MEAL_LABEL, type LogEntry } from "@/lib/db";
import { defaultMeal, useClientValue, useToday } from "@/lib/hooks";
import { calorieStatus, fmt, fromISODate, shiftDate } from "@/lib/nutrition";
import { PacmanLoader } from "@/components/ui/PacmanLoader";

export default function HistoryPage() {
  const today = useToday();
  const [picked, setSelected] = useState<string | null>(null);
  const urlDate = useClientValue(() => new URLSearchParams(window.location.search).get("date"), null);
  const [q, setQ] = useState("");
  const [flash, setFlash] = useState("");
  const profile = useProfile();
  const history = useHistory();

  const selected =
    picked ?? (!today ? "" : urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate) && urlDate <= today ? urlDate : shiftDate(today, -1));

  const stripEnd = selected && today ? (shiftDate(selected, 3) > today ? today : shiftDate(selected, 3)) : "";
  const stripStart = stripEnd ? shiftDate(stripEnd, -6) : "";
  const listStart = today ? shiftDate(today, -30) : "";
  const range = useEntriesBetween(listStart < stripStart || !stripStart ? listStart : stripStart, today);
  const dayEntries = useEntries(selected);
  const stats = useDayStats(selected);

  const byDay = useMemo(() => {
    const m = new Map<string, LogEntry[]>();
    for (const e of range ?? []) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return m;
  }, [range]);

  if (!today || !selected || !profile || !dayEntries) return <PacmanLoader/>

  const dot = (d: string) => {
    const es = byDay.get(d);
    if (!es?.length || d === today) return "var(--surface-sunken)";
    return calorieStatus(totals(es).kcal, profile.kcalTarget) === "over" ? "var(--status-over)" : "var(--status-under)";
  };
  const t = totals(dayEntries);
  const st = calorieStatus(t.kcal, profile.kcalTarget);
  const strip = Array.from({ length: 7 }, (_, i) => shiftDate(stripStart, i));
  const earlier = [...byDay.keys()].filter((d) => d !== selected && d !== today).sort().reverse().slice(0, 14);
  const results = q.trim() ? (history ?? []).filter((h) => `${h.name} ${h.portion}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 20) : [];

  async function again(e: { name: string; portion?: string; kcal: number; protein: number; carbs?: number | null; fat?: number | null }, mult = 1) {
    const meal = defaultMeal();
    await addEntry(today, meal, { ...e, kcal: e.kcal / mult, protein: e.protein / mult, carbs: e.carbs != null ? e.carbs / mult : null, fat: e.fat != null ? e.fat / mult : null }, "history", mult);
    setFlash(`Added ${e.name} to today's ${MEAL_LABEL[meal].toLowerCase()}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <div className="text-[13px] text-muted">{fromISODate(selected).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</div>
        <h1 className="text-[28px] font-extrabold tracking-tight">History</h1>
      </header>

      <label className="glass flex h-12 items-center gap-2.5 rounded-full px-4 shadow-none">
        <Icon name="search" size={18} className="text-muted" />
        <span className="sr-only">Search past foods</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search past foods" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted" />
      </label>

      {flash && (
        <p role="status" className="text-[13px] text-brand">
          {flash}
        </p>
      )}

      {q.trim() ? (
        <div className="glass rounded-[22px] px-4">
          {results.length === 0 && <p className="py-5 text-sm text-muted">No past foods match “{q}”.</p>}
          {results.map((h, i) => (
            <div key={h.key} className={`flex items-center gap-3 py-3 ${i < results.length - 1 ? "border-b border-line" : ""}`}>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{h.name}</div>
                <div className="text-xs text-muted">
                  {fmt(h.kcal)} kcal · {h.protein} g · used {h.uses}×
                </div>
              </div>
              <AgainButton onClick={() => again(h)} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous week" onClick={() => setSelected(shiftDate(selected, -7))} className="glass flex size-9 flex-none items-center justify-center rounded-full shadow-none">
              <Icon name="back" size={16} />
            </button>
            <div className="grid flex-1 grid-cols-7 gap-1.5">
              {strip.map((d) => {
                const on = d === selected;
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSelected(d)}
                    className={`flex h-[68px] flex-col items-center justify-center gap-0.5 rounded-[16px] ${on ? "glass-tint text-brand" : "glass shadow-none text-ink"}`}
                  >
                    <span className="text-[11px] opacity-80">{fromISODate(d).toLocaleDateString("en-IN", { weekday: "short" })}</span>
                    <span className="text-[17px] font-bold">{fromISODate(d).getDate()}</span>
                    <i className="size-1.5 rounded-full" style={{ background: dot(d) }} />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-label="Next week"
              disabled={stripEnd >= today}
              onClick={() => setSelected(shiftDate(selected, 7) > today ? today : shiftDate(selected, 7))}
              className="glass flex size-9 flex-none items-center justify-center rounded-full shadow-none disabled:opacity-30"
            >
              <Icon name="chevron" size={16} />
            </button>
          </div>

          <section className="glass flex flex-col gap-3 rounded-[22px] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold">{fromISODate(selected).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}</h2>
              {dayEntries.length > 0 && (
                <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <i className="size-2 rounded-full" style={{ background: st === "over" ? "var(--status-over)" : "var(--status-under)" }} />
                  {st === "over" ? "Over target" : "On track"}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Mini label="Calories" value={fmt(t.kcal)} />
              <Mini label="Protein" value={`${Math.round(t.protein)} g`} />
              <Mini label="Weight" value={stats?.weightKg ? `${stats.weightKg} kg` : "—"} />
            </div>
            {dayEntries.length === 0 ? (
              <p className="text-sm text-muted">Nothing logged this day yet.</p>
            ) : (
              <div>
                {dayEntries.map((e, i) => (
                  <div key={e.id} className={`flex items-center gap-2.5 py-2.5 ${i < dayEntries.length - 1 ? "border-b border-line" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-semibold">{e.name}</div>
                      <div className="text-xs text-muted">
                        {MEAL_LABEL[e.meal]} · {fmt(e.kcal)} kcal · {Math.round(e.protein)} g
                      </div>
                    </div>
                    <AgainButton onClick={() => again(e, e.multiplier)} />
                  </div>
                ))}
              </div>
            )}
            {(stats?.waistCm || stats?.steps) && (
              <div className="text-xs text-muted">
                {[stats.waistCm && `Waist ${stats.waistCm} cm`, stats.steps && `${fmt(stats.steps)} steps`].filter(Boolean).join(" · ")}
              </div>
            )}
            <Link href={selected === today ? "/today" : `/history/day?date=${selected}`} className="glass-tint flex h-11 items-center justify-center gap-2 rounded-full text-sm font-bold text-brand">
              <Icon name={dayEntries.length ? "chevron" : "plus"} size={16} strokeWidth={2.4} />
              {dayEntries.length ? "Edit this day" : "Log food for this day"}
            </Link>
          </section>

          {earlier.length > 0 && (
            <div className="glass rounded-[22px] px-4">
              {earlier.map((d, i) => {
                const tt = totals(byDay.get(d));
                return (
                  <Link key={d} href={`/history/day?date=${d}`} className={`flex w-full items-center gap-3 py-3.5 text-left ${i < earlier.length - 1 ? "border-b border-line" : ""}`}>
                    <i className="size-2 flex-none rounded-full" style={{ background: dot(d) }} />
                    <span className="flex-1 text-[15px] font-semibold">{fromISODate(d).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}</span>
                    <span className="whitespace-nowrap text-[13px] text-muted">
                      {fmt(tt.kcal)} kcal · {Math.round(tt.protein)} g
                    </span>
                    <Icon name="chevron" size={16} className="text-muted" />
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AgainButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="glass-tint h-9 flex-none whitespace-nowrap rounded-full px-3.5 text-[13px] font-bold text-brand">
      Add again
    </button>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-[16px] px-3 py-2.5 shadow-none">
      <div className="text-xs text-muted">{label}</div>
      <div className="text-[17px] font-bold">{value}</div>
    </div>
  );
}
