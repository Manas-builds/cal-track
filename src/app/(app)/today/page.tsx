"use client";

import { DayLogger } from "@/components/today/DayLogger";
import { InsightCard } from "@/components/today/InsightCard";
import { SummaryCard, totals } from "@/components/today/SummaryCard";
import { PacmanLoader } from "@/components/ui/PacmanLoader";
import { useEntries, useProfile } from "@/lib/data";
import { useToday } from "@/lib/hooks";
import { fromISODate } from "@/lib/nutrition";

export default function TodayPage() {
  const today = useToday();
  const profile = useProfile();
  const entries = useEntries(today);

  if (!today || !profile || !entries) return <PacmanLoader/>

  // Clock reads happen only after mount (today is "" while prerendering).
  const t = totals(entries);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="flex flex-col gap-6">
      <header>
        <div className="text-[13px] text-muted">{fromISODate(today).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</div>
        <h1 className="text-2xl font-extrabold tracking-tight">{greeting}</h1>
      </header>

      <SummaryCard entries={entries} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />
      <InsightCard kcal={t.kcal} protein={t.protein} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />

      <DayLogger date={today} entries={entries} profile={profile} logTitle="Today" />
    </div>
  );
}
