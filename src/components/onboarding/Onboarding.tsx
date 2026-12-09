"use client";

import { PacmanLoader } from "@/components/ui/PacmanLoader";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, OptionCard, Segmented, Stepper } from "@/components/ui/Controls";
import { Icon } from "@/components/ui/Icon";
import { saveProfile, setDayStats, useProfile } from "@/lib/data";
import type { Profile } from "@/lib/db";
import {
  activityFactor,
  activityLabel,
  bmr,
  buildPlan,
  fmt,
  fromISODate,
  toISODate,
  type Activity,
  type Baseline,
  type Goal,
  type GoalInput,
  type Pace,
  type StepsBand,
  type WorkDay,
} from "@/lib/nutrition";
import { LabelScan } from "./LabelScan";

const num = (s: string) => (s.trim() === "" || !isFinite(Number(s)) ? null : Number(s));

export function Onboarding() {
  const profile = useProfile();
  if (!profile) return <PacmanLoader />;
  return <OnboardingForm profile={profile} />;
}

function OnboardingForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  // "Recalculate my plan" from You starts from what was saved last time.
  const b0 = profile.baseline;
  const [form, setForm] = useState({
    sex: (b0?.sex ?? "male") as Baseline["sex"],
    age: b0 ? String(b0.age) : "",
    height: b0 ? String(b0.heightCm) : "",
    weight: b0 ? String(b0.weightKg) : "",
    bodyFat: b0?.bodyFatPct ? String(b0.bodyFatPct) : "",
    waist: b0?.waistCm ? String(b0.waistCm) : "",
  });
  const [activity, setActivity] = useState<Activity>(profile.activity ?? { workoutsPerWeek: 3, steps: "3to6k", workDay: "desk" });
  const [goal, setGoal] = useState<GoalInput>(profile.goal ?? { goal: "recomp", targetBodyFatPct: 18, pace: "steady" });
  const [saving, setSaving] = useState(false);

  const baseline: Baseline | null = useMemo(() => {
    const age = num(form.age), heightCm = num(form.height), weightKg = num(form.weight);
    if (!age || !heightCm || !weightKg) return null;
    return { sex: form.sex, age, heightCm, weightKg, bodyFatPct: num(form.bodyFat), waistCm: num(form.waist) };
  }, [form]);

  const plan = useMemo(() => (baseline ? buildPlan(baseline, activity, goal) : null), [baseline, activity, goal]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function finish() {
    if (!baseline || !plan) return;
    setSaving(true);
    await saveProfile({
      onboarded: true,
      kcalTarget: plan.kcalTarget,
      proteinTarget: plan.proteinG,
      maintenance: plan.maintenance,
      baseline,
      activity,
      goal,
      plan,
    });
    const today = toISODate(new Date());
    await setDayStats(today, { weightKg: baseline.weightKg, waistCm: baseline.waistCm ?? null });
    router.replace("/today");
  }

  const back = () => (step === 1 ? router.push(profile.onboarded ? "/you" : "/login") : setStep(step - 1));

  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col gap-5 px-5 pb-8" style={{ paddingTop: "calc(24px + env(safe-area-inset-top))" }}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={back} aria-label="Back" className="glass flex size-11 flex-none items-center justify-center rounded-full">
          <Icon name="back" />
        </button>
        <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <i key={i} className={`h-1.5 rounded-[6px] ${i <= step ? "bg-brand" : "bg-sunken"}`} />
          ))}
        </div>
        <span className="text-[13px] font-semibold text-muted whitespace-nowrap">{step} of 4</span>
      </div>

      {step === 1 && (
        <>
          <Header title="Your baseline" sub="We use this to work out how much energy your body burns." />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-muted">Sex</span>
            <Segmented
              stretch
              label="Sex"
              value={form.sex}
              onChange={(v) => setForm((f) => ({ ...f, sex: v }))}
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Age" inputMode="numeric" value={form.age} onChange={set("age")} placeholder="27" />
            <Field label="Height, cm" inputMode="numeric" value={form.height} onChange={set("height")} placeholder="178" />
            <Field label="Weight, kg" inputMode="decimal" value={form.weight} onChange={set("weight")} placeholder="75" />
          </div>
          <div className="glass flex flex-col gap-3 rounded-[22px] p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-bold">Body composition</span>
              <span className="text-xs text-muted">Optional</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Body fat, %" inputMode="decimal" value={form.bodyFat} onChange={set("bodyFat")} placeholder="25.4" />
              <Field label="Waist, cm" inputMode="decimal" value={form.waist} onChange={set("waist")} placeholder="89" />
            </div>
            <LabelScan
              mode="report"
              onResult={(r) => setForm((f) => ({ ...f, ...(r.bodyFat ? { bodyFat: String(r.bodyFat) } : {}), ...(r.weight ? { weight: String(r.weight) } : {}) }))}
            />
            <p className="text-xs leading-[17px] text-muted">With body fat we use lean mass for your BMR, which is more accurate.</p>
          </div>
        </>
      )}

      {step === 2 && baseline && (
        <>
          <Header title="How active are you?" sub="This sets your maintenance calories, your TDEE." />
          <div className="glass flex items-center justify-between rounded-[16px] py-2 pl-4 pr-2 shadow-none">
            <span className="font-semibold">Workouts per week</span>
            <Stepper label="Workouts per week" value={activity.workoutsPerWeek} onChange={(n) => setActivity((a) => ({ ...a, workoutsPerWeek: n }))} />
          </div>
          <Choice<StepsBand>
            label="Daily steps"
            cols={4}
            value={activity.steps}
            onChange={(v) => setActivity((a) => ({ ...a, steps: v }))}
            options={[
              ["lt3k", "Under 3k"],
              ["3to6k", "3–6k"],
              ["6to10k", "6–10k"],
              ["10kplus", "10k+"],
            ]}
          />
          <Choice<WorkDay>
            label="Your work day"
            cols={3}
            value={activity.workDay}
            onChange={(v) => setActivity((a) => ({ ...a, workDay: v }))}
            options={[
              ["desk", "Desk"],
              ["feet", "On my feet"],
              ["physical", "Physical"],
            ]}
          />
          <div className="glass-tint flex flex-col gap-3 rounded-[22px] p-[18px]">
            <div className="flex items-center gap-2.5">
              <div className="flex-1">
                <div className="text-xs text-muted">BMR, at rest</div>
                <div className="text-[22px] font-bold">{fmt(bmr(baseline).kcal)}</div>
              </div>
              <span className="text-lg font-bold text-muted">× {activityFactor(activity).toFixed(2)}</span>
              <div className="flex-1 text-right">
                <div className="text-xs text-muted">Activity</div>
                <div className="text-[22px] font-bold">{activityLabel(activityFactor(activity))}</div>
              </div>
            </div>
            <div className="border-t border-tint-line pt-3">
              <div className="text-xs text-muted">Maintenance (TDEE)</div>
              <div className="text-[44px] font-bold leading-[48px] tracking-tight text-brand">
                {fmt(plan!.maintenance)}
                <span className="text-[15px] font-semibold text-ink"> kcal/day</span>
              </div>
            </div>
            <p className="text-xs leading-[17px] text-muted">
              {bmr(baseline).method === "katch-mcardle"
                ? "BMR uses your lean mass (Katch-McArdle) since you added body fat."
                : "BMR uses Mifflin-St Jeor. Add body fat on the previous step for a more accurate number."}
            </p>
          </div>
        </>
      )}

      {step === 3 && baseline && plan && (
        <>
          <Header title="What's your goal?" />
          <div role="radiogroup" aria-label="Goal" className="grid grid-cols-2 gap-2">
            {(
              [
                ["lose", "Lose fat", "Bigger deficit"],
                ["recomp", "Recomp", "Lose fat, build muscle"],
                ["maintain", "Maintain", "Eat at TDEE"],
                ["gain", "Build muscle", "Small surplus"],
              ] as [Goal, string, string][]
            ).map(([v, t, s]) => (
              <OptionCard key={v} selected={goal.goal === v} onClick={() => setGoal((g) => ({ ...g, goal: v }))} title={t} subtitle={s} />
            ))}
          </div>
          {(goal.goal === "lose" || goal.goal === "recomp") && (
            <>
              {baseline.bodyFatPct ? (
                <div className="glass flex flex-col gap-2.5 rounded-[22px] p-4">
                  <label htmlFor="bf" className="flex items-baseline justify-between">
                    <span className="font-bold">Target body fat</span>
                    <span className="text-[22px] font-bold text-brand">{goal.targetBodyFatPct}%</span>
                  </label>
                  <input
                    id="bf"
                    type="range"
                    min={8}
                    max={Math.max(9, Math.floor(baseline.bodyFatPct) - 1)}
                    value={goal.targetBodyFatPct}
                    onChange={(e) => setGoal((g) => ({ ...g, targetBodyFatPct: Number(e.target.value) }))}
                    className="w-full accent-[var(--brand)]"
                  />
                  <div className="flex justify-between text-xs text-muted">
                    <span>8%</span>
                    <span>Now {baseline.bodyFatPct}%</span>
                  </div>
                </div>
              ) : (
                <p className="glass rounded-[16px] p-3 text-[13px] text-muted shadow-none">Add your body fat on step 1 to set a body-fat goal and see a goal date.</p>
              )}
              <Choice<Pace>
                label="Pace"
                cols={3}
                solid
                value={goal.pace}
                onChange={(v) => setGoal((g) => ({ ...g, pace: v }))}
                options={[
                  ["gentle", "Gentle", goal.goal === "lose" ? "0.35 kg/wk" : "0.25 kg/wk"],
                  ["steady", "Steady", goal.goal === "lose" ? "0.5 kg/wk" : "0.35 kg/wk"],
                  ["fast", "Fast", goal.goal === "lose" ? "0.7 kg/wk" : "0.5 kg/wk"],
                ]}
              />
            </>
          )}
          <div className="grid grid-cols-3 gap-2">
            <Mini label="Fat to lose" value={plan.fatToLoseKg != null ? `${plan.fatToLoseKg} kg` : "—"} />
            <Mini label="Goal weight" value={plan.goalWeightKg != null ? `≈ ${Math.round(plan.goalWeightKg)} kg` : "—"} />
            <Mini label="Reached by" value={plan.goalDate ? fromISODate(plan.goalDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"} />
          </div>
        </>
      )}

      {step === 4 && baseline && plan && (
        <>
          <Header title="Your daily plan" />
          <div className="glass flex flex-col gap-4 rounded-[22px] p-[18px]">
            <div className="grid grid-cols-2 gap-3">
              <Big label="Calories" value={fmt(plan.kcalTarget)} sub="kcal a day" color="text-brand" />
              <Big label="Protein" value={`${plan.proteinG} g`} sub={`${(plan.proteinG / baseline.weightKg).toFixed(1)} g per kg`} color="text-protein" />
            </div>
            <MacroSplit p={plan.proteinG} c={plan.carbsG} f={plan.fatG} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-bold">How we worked it out</span>
            <div className="glass rounded-[22px] px-4">
              {[
                [`BMR${plan.bmrMethod === "katch-mcardle" ? ", lean mass" : ""}`, `${fmt(plan.bmr)} kcal`],
                [`Maintenance (× ${plan.activityFactor.toFixed(2)})`, `${fmt(plan.maintenance)} kcal`],
                [plan.deficit >= 0 ? "Daily deficit" : "Daily surplus", `${plan.deficit >= 0 ? "−" : "+"}${fmt(Math.abs(plan.deficit))} kcal`],
                ["Expected change", plan.kgPerWeek ? `${plan.kgPerWeek.toFixed(2)} kg/week` : "Hold weight"],
                ...(plan.goalDate ? [[`Goal: ${goal.targetBodyFatPct}% body fat`, `≈ ${fromISODate(plan.goalDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`]] : []),
              ].map(([k, v], i, a) => (
                <div key={k} className={`flex min-h-11 items-center justify-between gap-3 text-sm ${i < a.length - 1 ? "border-b border-line" : ""}`}>
                  <span className="text-muted">{k}</span>
                  <span className="font-semibold whitespace-nowrap">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs leading-[17px] text-muted">You can change these targets anytime in You.</p>
        </>
      )}

      <div className="flex-1" />
      <Button
        size="lg"
        glow
        disabled={!baseline || saving}
        onClick={() => (step < 4 ? setStep(step + 1) : finish())}
      >
        {step === 3 ? "See my plan" : step === 4 ? (saving ? "Saving…" : "Start tracking") : "Continue"}
      </Button>
    </main>
  );
}

function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-tight">{title}</h1>
      {sub && <p className="mt-2 text-[15px] leading-[22px] text-muted">{sub}</p>}
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  cols,
  solid,
}: {
  label: string;
  options: [T, string, string?][];
  value: T;
  onChange: (v: T) => void;
  cols: number;
  solid?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      <div role="radiogroup" aria-label={label} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {options.map(([v, t, s]) => (
          <OptionCard key={v} solid={solid ?? true} selected={value === v} onClick={() => onChange(v)} title={t} subtitle={s} />
        ))}
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-[16px] p-3 shadow-none">
      <div className="text-xs text-muted">{label}</div>
      <div className="text-[17px] font-bold">{value}</div>
    </div>
  );
}

function Big({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className={`text-[40px] font-bold leading-[44px] tracking-tight ${color}`}>{value}</div>
      <div className="text-xs text-muted">{sub}</div>
    </div>
  );
}

export function MacroSplit({ p, c, f }: { p: number; c: number; f: number }) {
  const kp = p * 4, kc = c * 4, kf = f * 9;
  const total = kp + kc + kf || 1;
  const pct = (k: number) => Math.round((k / total) * 100);
  return (
    <>
      <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-[6px]" aria-hidden="true">
        <i className="rounded-[6px] bg-protein" style={{ width: `${pct(kp)}%` }} />
        <i className="rounded-[6px] bg-carbs" style={{ width: `${pct(kc)}%` }} />
        <i className="rounded-[6px] bg-fat" style={{ width: `${pct(kf)}%` }} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-[13px]">
        <div>
          <b>{p} g</b> protein<div className="text-muted">{pct(kp)}%</div>
        </div>
        <div>
          <b>{c} g</b> carbs<div className="text-muted">{pct(kc)}%</div>
        </div>
        <div>
          <b>{f} g</b> fat<div className="text-muted">{pct(kf)}%</div>
        </div>
      </div>
    </>
  );
}
