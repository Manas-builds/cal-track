"use client";

import { Icon } from "@/components/ui/Icon";
import { deleteEntry } from "@/lib/data";
import { MEALS, MEAL_LABEL, type LogEntry, type Meal } from "@/lib/db";
import { fmt } from "@/lib/nutrition";

/** Entries grouped by meal, with subtotals and delete. */
export function MealLog({ entries, onAdd, readOnly, kcalLeft }: { entries: LogEntry[]; onAdd?: (m: Meal) => void; readOnly?: boolean; kcalLeft?: number }) {
  const empty = MEALS.find((m) => !entries.some((e) => e.meal === m));
  return (
    <div className="glass rounded-[22px] px-4">
      {entries.length === 0 && <p className="py-5 text-sm text-muted">Nothing logged yet. Pick a meal, then add food above.</p>}
      {MEALS.map((m) => {
        const rows = entries.filter((e) => e.meal === m);
        if (!rows.length) return null;
        const k = rows.reduce((a, e) => a + e.kcal, 0);
        const p = rows.reduce((a, e) => a + e.protein, 0);
        return (
          <div key={m} className="border-b border-line py-3 last:border-b-0">
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] font-bold">{MEAL_LABEL[m]}</span>
              <span className="text-xs text-muted">
                {fmt(k)} kcal · {Math.round(p)} g
              </span>
            </div>
            {rows.map((e) => (
              <div key={e.id} className="flex items-center gap-2 py-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate">
                  {e.name}
                  {e.multiplier !== 1 && <span className="text-muted"> ×{e.multiplier}</span>}
                </span>
                <span className="whitespace-nowrap text-muted">
                  {fmt(e.kcal)} · {Math.round(e.protein)} g
                </span>
                {!readOnly && (
                  <button type="button" aria-label={`Remove ${e.name}`} onClick={() => deleteEntry(e.id)} className="flex size-9 items-center justify-center rounded-full text-muted hover:text-over">
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        );
      })}
      {!readOnly && empty && onAdd && entries.length > 0 && (
        <button type="button" onClick={() => onAdd(empty)} className="flex w-full items-center justify-between py-3.5 text-left">
          <span className="text-[15px] font-semibold text-brand-strong">+ Add {MEAL_LABEL[empty].toLowerCase()}</span>
          {kcalLeft != null && <span className="text-xs text-muted">{fmt(Math.max(kcalLeft, 0))} left</span>}
        </button>
      )}
    </div>
  );
}
