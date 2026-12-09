"use client";

import { useState } from "react";
import { Chip, SectionTitle } from "@/components/ui/Controls";
import { AiLogger } from "@/components/today/AiLogger";
import { BodyStats } from "@/components/today/BodyStats";
import { MealLog } from "@/components/today/MealLog";
import { QuickAdd } from "@/components/today/QuickAdd";
import { totals } from "@/components/today/SummaryCard";
import { MEALS, MEAL_LABEL, type LogEntry, type Meal, type Profile } from "@/lib/db";
import { defaultMeal } from "@/lib/hooks";

/** Everything needed to log and edit one day: used by Today and by History's day editor. */
export function DayLogger({ date, entries, profile, logTitle }: { date: string; entries: LogEntry[]; profile: Profile; logTitle: string }) {
  const [picked, setMeal] = useState<Meal | null>(null);
  const meal = picked ?? defaultMeal();
  const t = totals(entries);

  const pick = (m: Meal) => {
    setMeal(m);
    document.getElementById("log")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section id="log" className="flex scroll-mt-6 flex-col gap-3">
        <SectionTitle aside={`Adding to ${MEAL_LABEL[meal]}`}>Log food</SectionTitle>
        <div role="radiogroup" aria-label="Meal" className="flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <Chip key={m} selected={meal === m} onClick={() => setMeal(m)}>
              {MEAL_LABEL[m]}
            </Chip>
          ))}
        </div>
        <AiLogger date={date} meal={meal} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Quick add</SectionTitle>
        <QuickAdd date={date} meal={meal} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle aside={entries.length ? "Tap an item to edit" : undefined}>{logTitle}</SectionTitle>
        <MealLog entries={entries} onAdd={pick} kcalLeft={profile.kcalTarget - t.kcal} />
        <BodyStats date={date} />
      </section>
    </>
  );
}
