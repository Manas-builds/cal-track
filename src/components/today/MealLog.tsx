"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { deleteEntry, updateEntry } from "@/lib/data";
import { MEALS, MEAL_LABEL, type LogEntry, type Meal } from "@/lib/db";
import { fmt } from "@/lib/nutrition";

/** Entries grouped by meal, with subtotals. Tap an entry to edit it; × removes it. */
export function MealLog({
  entries,
  onAdd,
  readOnly,
  kcalLeft,
  emptyText = "Nothing logged yet. Pick a meal, then add food above.",
}: {
  entries: LogEntry[];
  onAdd?: (m: Meal) => void;
  readOnly?: boolean;
  kcalLeft?: number;
  emptyText?: string;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const empty = MEALS.find((m) => !entries.some((e) => e.meal === m));
  return (
    <div className="glass rounded-[22px] px-4">
      {entries.length === 0 && <p className="py-5 text-sm text-muted">{emptyText}</p>}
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
            {rows.map((e) =>
              editing === e.id ? (
                <EntryEditor key={e.id} entry={e} onDone={() => setEditing(null)} />
              ) : (
                <div key={e.id} className="flex items-center gap-2 py-1.5 text-sm">
                  {readOnly ? (
                    <EntryLabel e={e} />
                  ) : (
                    <button type="button" aria-label={`Edit ${e.name}`} onClick={() => setEditing(e.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                      <EntryLabel e={e} />
                    </button>
                  )}
                  {!readOnly && (
                    <button type="button" aria-label={`Remove ${e.name}`} onClick={() => deleteEntry(e.id)} className="flex size-9 items-center justify-center rounded-full text-muted hover:text-over">
                      <Icon name="close" size={16} />
                    </button>
                  )}
                </div>
              ),
            )}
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

function EntryLabel({ e }: { e: LogEntry }) {
  return (
    <>
      <span className="min-w-0 flex-1 truncate">
        {e.name}
        {e.multiplier !== 1 && <span className="text-muted"> ×{e.multiplier}</span>}
      </span>
      <span className="whitespace-nowrap text-muted">
        {fmt(e.kcal)} · {Math.round(e.protein)} g
      </span>
    </>
  );
}

const num = (s: string) => s.replace(/[^\d.]/g, "");
const str = (n: number | null | undefined) => (n == null ? "" : String(n));

function EntryEditor({ entry, onDone }: { entry: LogEntry; onDone: () => void }) {
  const [v, setV] = useState({
    name: entry.name,
    meal: entry.meal,
    kcal: str(entry.kcal),
    protein: str(entry.protein),
    carbs: str(entry.carbs),
    fat: str(entry.fat),
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV((s) => ({ ...s, [k]: k === "name" || k === "meal" ? e.target.value : num(e.target.value) }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const kcal = Number(v.kcal);
    if (!v.name.trim() || v.kcal === "" || !isFinite(kcal)) return;
    const opt = (s: string) => (s.trim() === "" || !isFinite(Number(s)) ? null : Number(s));
    await updateEntry(entry.id, { name: v.name, meal: v.meal as Meal, kcal, protein: opt(v.protein) ?? 0, carbs: opt(v.carbs), fat: opt(v.fat) });
    onDone();
  }

  const input = "h-10 w-full min-w-0 rounded-[14px] border border-line bg-sunken px-2.5 text-[15px] text-ink outline-none focus:border-brand";
  const field = (k: "kcal" | "protein" | "carbs" | "fat", label: string) => (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">
      {label}
      <input inputMode="decimal" value={v[k]} onChange={set(k)} required={k === "kcal"} className={input} />
    </label>
  );

  return (
    <form onSubmit={save} onKeyDown={(e) => e.key === "Escape" && onDone()} className="my-1.5 flex flex-col gap-2 rounded-[16px] border border-line p-3">
      <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
        Food
        <input autoFocus required maxLength={120} value={v.name} onChange={set("name")} className={input} />
      </label>
      <div className="grid grid-cols-4 gap-2">
        {field("kcal", "kcal")}
        {field("protein", "Protein g")}
        {field("carbs", "Carbs g")}
        {field("fat", "Fat g")}
      </div>
      <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
        Meal
        <select value={v.meal} onChange={set("meal")} className={input}>
          {MEALS.map((m) => (
            <option key={m} value={m}>
              {MEAL_LABEL[m]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" size="sm" className="flex-1">
          Save
        </Button>
      </div>
    </form>
  );
}
