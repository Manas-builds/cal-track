"use client";

import { PacmanLoader } from "@/components/ui/PacmanLoader";
import Link from "next/link";
import { SectionTitle } from "@/components/ui/Controls";
import { Icon } from "@/components/ui/Icon";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { AccountCard, DataSection, SessionActions, TargetsForm } from "@/components/you/Account";
import { useProfile } from "@/lib/data";
import { activityLabel } from "@/lib/nutrition";

export default function YouPage() {
  const profile = useProfile();
  if (!profile) return <PacmanLoader />;
  const b = profile.baseline;
  const a = profile.activity;
  const rows: [string, string][] = [
    ["Height", b ? `${b.heightCm} cm` : "—"],
    ["Starting weight", b ? `${b.weightKg} kg` : "—"],
    ["Body fat", b?.bodyFatPct ? `${b.bodyFatPct}%` : "—"],
    ["Age", b ? String(b.age) : "—"],
    ["Activity", a ? `${a.workoutsPerWeek} workouts · ${activityLabel(profile.plan?.activityFactor ?? 1.2)}` : "—"],
    ["Diet", "Vegetarian"],
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[28px] font-extrabold tracking-tight">You</h1>
      <AccountCard />

      <section className="flex flex-col gap-3">
        <SectionTitle>Daily targets</SectionTitle>
        <TargetsForm key={profile.updatedAt} profile={profile} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Body details</SectionTitle>
        <div className="glass rounded-[22px] px-4">
          {rows.map(([k, v]) => (
            <div key={k} className="flex min-h-[50px] items-center justify-between border-b border-line text-[15px]">
              <span className="text-muted">{k}</span>
              <span className="font-semibold">{v}</span>
            </div>
          ))}
          <Link href="/onboarding" className="flex min-h-[50px] items-center justify-between text-[15px] font-semibold text-brand-strong">
            Recalculate my plan
            <Icon name="chevron" size={16} />
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Your data</SectionTitle>
        <DataSection />
      </section>

      <InstallPrompt />
      <SessionActions />
    </div>
  );
}
