import type { Status } from "@/lib/nutrition";
import { fmt } from "@/lib/nutrition";
import { Icon } from "./Icon";

const STATUS_COLOR: Record<Status, string> = {
  under: "var(--status-under)",
  near: "var(--status-near)",
  over: "var(--status-over)",
};

/** Daily ring: track on surface-sunken, fill in the current status colour. */
export function ProgressRing({
  value,
  max,
  status,
  size = 200,
  stroke = 16,
  children,
  label,
}: {
  value: number;
  max: number;
  status: Status;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(value / Math.max(max, 1), 1);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={STATUS_COLOR[status]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dasharray .5s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Status label: never colour alone; "over" also gets an icon. */
export function StatusLabel({ status, left }: { status: Status; left: number }) {
  const text = status === "over" ? `Over by ${fmt(-left)} kcal` : status === "near" ? `${fmt(left)} kcal left · nearly there` : "On track";
  return (
    <div className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${status === "over" ? "rounded-full bg-over-soft px-3 py-1" : ""}`}>
      {status === "over" ? <Icon name="warning" size={14} className="text-over" /> : <i className="size-2 rounded-full" style={{ background: STATUS_COLOR[status] }} />}
      {text}
    </div>
  );
}

const MACRO_COLOR = { protein: "bg-protein", carbs: "bg-carbs", fat: "bg-fat" } as const;

export function MacroTile({ name, value, unit = "g", target, kind }: { name: string; value: number; unit?: string; target?: number; kind: keyof typeof MACRO_COLOR }) {
  const pct = target ? Math.min((value / target) * 100, 100) : 0;
  return (
    <div className="glass shadow-none rounded-[16px] p-3 min-w-0">
      <div className="text-xs text-muted">{name}</div>
      <div className="text-lg font-bold mt-0.5">
        {Math.round(value)}
        <span className="text-xs font-semibold text-muted"> {target ? `/ ${target}${unit}` : unit}</span>
      </div>
      <div className="h-1 rounded-[6px] bg-sunken mt-2 overflow-hidden">
        <i className={`block h-full rounded-[6px] ${MACRO_COLOR[kind]}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function StatTile({ label, value, unit, tint }: { label: string; value: string; unit?: string; tint?: boolean }) {
  return (
    <div className={`${tint ? "glass-tint" : "glass shadow-none"} rounded-[16px] p-3.5 min-w-0`}>
      <div className="text-xs text-muted">{label}</div>
      <div className="text-[22px] font-bold mt-0.5 whitespace-nowrap">
        {value}
        {unit && <span className="text-xs font-semibold text-muted"> {unit}</span>}
      </div>
    </div>
  );
}
