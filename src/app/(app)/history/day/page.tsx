"use client";

import Link from "next/link";
import { DayLogger } from "@/components/today/DayLogger";
import { SummaryCard } from "@/components/today/SummaryCard";
import { Icon } from "@/components/ui/Icon";
import { useEntries, useProfile } from "@/lib/data";
import { useClientValue, useToday } from "@/lib/hooks";
import { fromISODate } from "@/lib/nutrition";
import { PacmanLoader } from "@/components/ui/PacmanLoader";

/** Edit a past day from History: add food, fix or remove entries, update body stats. */
export default function HistoryDayPage() {
  const today = useToday();
  const raw = useClientValue(() => new URLSearchParams(window.location.search).get("date"), null);
  const date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && today && raw <= today ? raw : "";
  const profile = useProfile();
  const entries = useEntries(date);

  if (today && raw !== null && !date) {
    return (
      <div className="flex flex-col items-center gap-3 pt-10 text-center">
        <p className="text-sm text-muted">That date can’t be edited.</p>
        <Link href="/history" className="text-sm font-semibold text-brand">
          Back to History
        </Link>
      </div>
    );
  }
  if (!date || !profile || !entries) return <PacmanLoader/>

  const d = fromISODate(date);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <Link href={`/history?date=${date}`} aria-label="Back to History" className="glass flex size-10 flex-none items-center justify-center rounded-full shadow-none">
          <Icon name="back" size={18} />
        </Link>
        <div className="min-w-0">
          <div className="text-[13px] text-muted">{date === today ? "Today" : "Editing past day"}</div>
          <h1 className="truncate text-2xl font-extrabold tracking-tight">{d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}</h1>
        </div>
      </header>

      <SummaryCard entries={entries} kcalTarget={profile.kcalTarget} proteinTarget={profile.proteinTarget} />

      <DayLogger date={date} entries={entries} profile={profile} logTitle={d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} />
    </div>
  );
}
