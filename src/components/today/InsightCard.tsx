"use client";

import { Icon } from "@/components/ui/Icon";

/**
 * Rule-based nudge (no AI call): compares protein and calories with where they
 * should be by this time of day, and suggests a protein-dense vegetarian fix.
 */
export function InsightCard({ kcal, protein, kcalTarget, proteinTarget }: { kcal: number; protein: number; kcalTarget: number; proteinTarget: number }) {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const dayShare = Math.min(Math.max((h - 7) / 14, 0.15), 1); // 7am → 9pm
  const proteinGap = Math.round(proteinTarget - protein);
  const expected = proteinTarget * dayShare;
  const kcalLeft = kcalTarget - kcal;

  let text: string;
  if (kcal === 0) text = "Start with a protein-heavy breakfast: soya-besan chilla or protein oats gets you about 40 g.";
  else if (kcalLeft < 0) text = `You're ${Math.abs(Math.round(kcalLeft))} kcal over today. That's fine: tomorrow's target is unchanged, no need to compensate.`;
  else if (proteinGap <= 0) text = "Protein target hit. Nice work. Keep the rest of the day light on oil.";
  else if (protein < expected - 15) {
    const fix = proteinGap > 35 ? "150 g tofu tikka plus a whey shake" : proteinGap > 20 ? "150 g tofu tikka or 50 g soya chunks" : "30 g roasted soya nuts";
    text = `Protein is ${proteinGap} g behind. ${fix[0].toUpperCase()}${fix.slice(1)} closes most of the gap within ${Math.max(kcalLeft, 0)} kcal.`;
  } else text = `On pace: ${proteinGap} g protein and ${Math.round(kcalLeft)} kcal left for today.`;

  return (
    <aside className="glass-tint flex items-start gap-3 rounded-[22px] p-4">
      <span className="flex size-7 flex-none items-center justify-center rounded-full bg-brand text-on-brand">
        <Icon name="sparkle" size={14} />
      </span>
      <p className="text-sm leading-[21px]">{text}</p>
    </aside>
  );
}
