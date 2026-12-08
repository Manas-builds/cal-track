import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "tint" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-on-brand font-bold hover:bg-brand-strong active:bg-brand-strong",
  secondary: "glass text-ink font-semibold shadow-none hover:bg-white/[0.07]",
  tint: "glass-tint text-brand font-bold hover:bg-brand/10",
  ghost: "bg-transparent text-muted font-semibold hover:text-ink",
  danger: "bg-transparent text-over font-semibold hover:underline",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-12 px-5 text-sm",
  lg: "h-14 px-6 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", glow = false, extra = "") {
  return [
    "inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap transition-colors select-none",
    "disabled:opacity-50 disabled:pointer-events-none",
    variants[variant],
    sizes[size],
    glow ? "shadow-glow" : "",
    extra,
  ].join(" ");
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Only the centre + and one main CTA per screen should glow. */
  glow?: boolean;
  href?: string;
  children: ReactNode;
}

export function Button({ variant = "primary", size = "md", glow, href, className = "", children, ...rest }: Props) {
  const cls = buttonClass(variant, size, glow, className);
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
}
