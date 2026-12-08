"use client";

import { useState } from "react";
import { Chip, SectionTitle } from "@/components/ui/Controls";
import { AiLogger } from "@/components/today/AiLogger";
import { BodyStats } from "@/components/today/BodyStats";
import { InsightCard } from "@/components/today/InsightCard";
import { MealLog } from "@/components/today/MealLog";
import { QuickAdd } from "@/components/today/QuickAdd";
import { SummaryCard, totals } from "@/components/today/SummaryCard";
import { useEntries, useProfile } from "@/lib/data";
import { MEALS, MEAL_LABEL, type Meal } from "@/lib/db";
import { defaultMeal, useToday } from "@/lib/hooks";
import { fromISODate } from "@/lib/nutrition";

export default function TodayPage() {
  const today = useToday();
  const profile = useProfile();
  const entries = useEntries(today);
  const [picked, setMeal] = useState<Meal | null>(null);

  if (!today || !profile || !entries) return <p className="pt-10 text-center text-sm text-muted">Loading…</p>;

  // Clock reads happen only after mount (today is "" while prerendering).
  const meal = picked ?? defaultMeal();
  const t = totals(entries);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const pick = (m: Meal) => {
    setMeal(m);
    document.getElementById("log")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <div className="text-[13px] text-muted">{fromISODate(today).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</div>
        <h1 className="text-2xl font-extrabold tracking-tight">{greeting}</h1>
      </header>

      <SummaryCard entries={entries} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />
      <InsightCard kcal={t.kcal} protein={t.protein} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />

      <section id="log" className="flex scroll-mt-6 flex-col gap-3">
        <SectionTitle aside={`Adding to ${MEAL_LABEL[meal]}`}>Log food</SectionTitle>
        <div role="radiogroup" aria-label="Meal" className="flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <Chip key={m} selected={meal === m} onClick={() => setMeal(m)}>
              {MEAL_LABEL[m]}
            </Chip>
          ))}
        </div>
        <AiLogger date={today} meal={meal} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Quick add</SectionTitle>
        <QuickAdd date={today} meal={meal} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Today</SectionTitle>
        <MealLog entries={entries} onAdd={pick} kcalLeft={profile.kcalTarget - t.kcal} />
        <BodyStats date={today} />
      </section>
    </div>
  );
}
