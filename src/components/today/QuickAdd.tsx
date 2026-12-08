"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Controls";
import { Icon } from "@/components/ui/Icon";
import { addEntry, forgetFood, useHistory } from "@/lib/data";
import { MEAL_LABEL, type Meal } from "@/lib/db";
import { FOODS, type FoodCategory } from "@/lib/foods";
import { fmt } from "@/lib/nutrition";

type Tab = "recent" | FoodCategory;
const TABS: { v: Tab; l: string }[] = [
  { v: "recent", l: "Recent" },
  { v: "dishes", l: "Dishes" },
  { v: "protein", l: "Protein" },
  { v: "carbs", l: "Carbs" },
  { v: "snacks", l: "Snacks" },
];
const SERVINGS = [0.5, 1, 1.5, 2, 3];

interface Row {
  id: string;
  name: string;
  portion: string;
  kcal: number;
  protein: number;
  carbs?: number | null;
  fat?: number | null;
  meta: string;
  historyKey?: string;
}

/** Search History + the built-in library, re-add with one tap, or enter a custom food. */
export function QuickAdd({ date, meal }: { date: string; meal: Meal }) {
  const history = useHistory();
  const [tab, setTab] = useState<Tab>("recent");
  const [q, setQ] = useState("");
  const [mult, setMult] = useState(1);
  const [flash, setFlash] = useState("");
  const [custom, setCustom] = useState({ name: "", kcal: "", protein: "" });

  const rows: Row[] = useMemo(() => {
    const hist: Row[] = (history ?? []).map((h) => ({
      id: `h:${h.key}`,
      name: h.name,
      portion: h.portion,
      kcal: h.kcal,
      protein: h.protein,
      carbs: h.carbs,
      fat: h.fat,
      meta: `Used ${h.uses === 1 ? "once" : h.uses === 2 ? "twice" : `${h.uses} times`}${h.portion ? ` · ${h.portion}` : ""}`,
      historyKey: h.key,
    }));
    const lib: (Row & { cat: FoodCategory })[] = FOODS.map((f, i) => ({ id: `f:${i}`, ...f, meta: f.portion, cat: f.category }));
    const s = q.trim().toLowerCase();
    if (s) {
      const seen = new Set(hist.map((h) => h.name.toLowerCase()));
      return [...hist, ...lib.filter((f) => !seen.has(f.name.toLowerCase()))].filter((r) => `${r.name} ${r.portion}`.toLowerCase().includes(s)).slice(0, 40);
    }
    return tab === "recent" ? hist.slice(0, 30) : lib.filter((f) => f.cat === tab);
  }, [history, tab, q]);

  async function add(r: Row) {
    await addEntry(date, meal, r, r.historyKey ? "history" : "library", mult);
    setFlash(`Added ${r.name} to ${MEAL_LABEL[meal]}`);
  }

  async function addCustom(e: React.FormEvent) {
    e.preventDefault();
    const kcal = Number(custom.kcal);
    if (!custom.name.trim() || !(kcal >= 0)) return;
    await addEntry(date, meal, { name: custom.name.trim(), kcal, protein: Number(custom.protein) || 0 }, "custom");
    setFlash(`Added ${custom.name.trim()} to ${MEAL_LABEL[meal]}`);
    setCustom({ name: "", kcal: "", protein: "" });
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="glass flex h-12 items-center gap-2.5 rounded-full px-4 shadow-none">
        <Icon name="search" size={18} className="text-muted" />
        <span className="sr-only">Search foods</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search soya, roti, whey…" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted" />
      </label>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {TABS.map((t) => (
          <Chip key={t.v} size="sm" selected={!q && tab === t.v} onClick={() => (setQ(""), setTab(t.v))}>
            {t.v === "recent" ? `Recent${history?.length ? ` (${history.length})` : ""}` : t.l}
          </Chip>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">Servings</span>
        <div role="radiogroup" aria-label="Servings" className="glass-strong flex rounded-full p-1">
          {SERVINGS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={mult === s}
              onClick={() => setMult(s)}
              className={`rounded-full px-3 py-1.5 text-[13px] ${mult === s ? "bg-brand font-bold text-on-brand" : "text-muted"}`}
            >
              {s === 0.5 ? "½" : s === 1.5 ? "1½" : s}
            </button>
          ))}
        </div>
      </div>

      {flash && (
        <p role="status" className="text-[13px] text-brand">
          {flash}
        </p>
      )}

      <div className="glass max-h-[420px] overflow-y-auto rounded-[22px] px-4">
        {rows.length === 0 ? (
          <p className="py-5 text-sm text-muted">
            {tab === "recent" && !q ? "No history yet. Everything you add, from AI, the list or a custom entry, shows up here." : "No match. Try AI above or add it as a custom food below."}
          </p>
        ) : (
          rows.map((r, i) => (
            <div key={r.id} className={`flex items-center gap-3 py-3 ${i < rows.length - 1 ? "border-b border-line" : ""}`}>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{r.name}</div>
                <div className="truncate text-xs text-muted">{r.meta}</div>
                {r.historyKey && (
                  <button type="button" onClick={() => forgetFood(r.historyKey!)} className="text-xs text-muted underline hover:text-over">
                    Remove
                  </button>
                )}
              </div>
              <div className="text-right text-[13px] whitespace-nowrap">
                {fmt(r.kcal * mult)} kcal
                <div className="text-muted">{Math.round(r.protein * mult * 10) / 10} g</div>
              </div>
              <button type="button" aria-label={`Add ${r.name}`} onClick={() => add(r)} className="glass-tint flex size-10 flex-none items-center justify-center rounded-full text-brand">
                <Icon name="plus" size={20} strokeWidth={2.4} />
              </button>
            </div>
          ))
        )}
      </div>

      <form onSubmit={addCustom} className="glass flex flex-col gap-2 rounded-[22px] p-3.5">
        <span className="text-sm font-bold">Custom food</span>
        <input
          required
          maxLength={120}
          aria-label="Food name"
          placeholder="e.g. Office canteen thali"
          value={custom.name}
          onChange={(e) => setCustom((c) => ({ ...c, name: e.target.value }))}
          className="h-11 rounded-[16px] border border-line bg-sunken px-3 text-[15px] outline-none focus:border-brand"
        />
        <div className="flex gap-2">
          <input
            required
            inputMode="numeric"
            aria-label="Calories"
            placeholder="kcal"
            value={custom.kcal}
            onChange={(e) => setCustom((c) => ({ ...c, kcal: e.target.value.replace(/[^\d.]/g, "") }))}
            className="h-11 w-0 flex-1 rounded-[16px] border border-line bg-sunken px-3 text-[15px] outline-none focus:border-brand"
          />
          <input
            inputMode="decimal"
            aria-label="Protein grams"
            placeholder="Protein g"
            value={custom.protein}
            onChange={(e) => setCustom((c) => ({ ...c, protein: e.target.value.replace(/[^\d.]/g, "") }))}
            className="h-11 w-0 flex-1 rounded-[16px] border border-line bg-sunken px-3 text-[15px] outline-none focus:border-brand"
          />
          <Button type="submit" variant="secondary" className="h-11">
            Add
          </Button>
        </div>
      </form>
    </div>
  );
}
