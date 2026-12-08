"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { useId } from "react";

/** Filter / meal chip. Selected = solid brand pill. */
export function Chip({ selected, onClick, children, size = "md" }: { selected?: boolean; onClick?: () => void; children: ReactNode; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={[
        "rounded-full whitespace-nowrap text-[13px] transition-colors",
        size === "sm" ? "h-9 px-3.5" : "h-10 px-4",
        selected ? "bg-brand text-on-brand font-bold border border-transparent" : "glass shadow-none text-muted font-semibold hover:text-ink",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/** Pill segmented control on strong glass; the active segment is a brand pill. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  stretch,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  stretch?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`glass-strong rounded-full p-1 ${stretch ? "flex" : "inline-flex"}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={[
              "rounded-full px-4 py-2 text-[13px] transition-colors",
              stretch ? "flex-1" : "",
              on ? "bg-brand text-on-brand font-bold" : "text-muted font-medium hover:text-ink",
            ].join(" ")}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Option card used in onboarding (goals, pace, steps). */
export function OptionCard({ selected, onClick, title, subtitle, solid }: { selected: boolean; onClick: () => void; title: string; subtitle?: string; solid?: boolean }) {
  const on = solid ? "bg-brand text-on-brand border border-transparent" : "glass-tint text-ink";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={["rounded-[16px] px-3 py-3 text-left transition-colors min-h-12", selected ? on : "glass shadow-none text-ink hover:bg-white/[0.06]"].join(" ")}
    >
      <div className="text-sm font-bold">{title}</div>
      {subtitle && <div className={`text-xs mt-0.5 ${selected && solid ? "opacity-80" : "text-muted"}`}>{subtitle}</div>}
    </button>
  );
}

export function Field({ label, suffix, ...rest }: { label: string; suffix?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted min-w-0">
      {label}
      <span className="relative">
        <input
          id={id}
          className="glass shadow-none h-[50px] w-full rounded-[16px] px-3.5 text-[17px] font-bold text-ink placeholder:text-muted/60 outline-none focus:border-brand"
          {...rest}
        />
        {suffix && <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

export function Stepper({ value, onChange, min = 0, max = 7, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" aria-label="Fewer" onClick={() => onChange(Math.max(min, value - 1))} className="glass shadow-none size-10 rounded-full text-xl text-ink">
        −
      </button>
      <span className="w-8 text-center text-xl font-bold" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label="More" onClick={() => onChange(Math.min(max, value + 1))} className="glass shadow-none size-10 rounded-full text-xl text-ink">
        +
      </button>
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[17px] leading-6 font-bold">{children}</h2>
      {aside && <div className="text-xs text-muted">{aside}</div>}
    </div>
  );
}
