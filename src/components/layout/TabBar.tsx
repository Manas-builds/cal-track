"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "home" },
  { href: "/progress", label: "Progress", icon: "chart" },
  { href: "/history", label: "History", icon: "calendar" },
  { href: "/you", label: "You", icon: "user" },
];

/** Floating glass tab bar with the glowing centre + (the only glow on most screens). */
export function TabBar() {
  const path = usePathname();
  const tab = (t: (typeof TABS)[number]) => {
    const on = path.startsWith(t.href);
    return (
      <Link
        key={t.href}
        href={t.href}
        aria-current={on ? "page" : undefined}
        className={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] ${on ? "text-brand font-bold" : "text-muted font-medium"}`}
      >
        <Icon name={t.icon} size={22} />
        {t.label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Main"
      className="glass-strong fixed inset-x-4 z-40 mx-auto grid h-[72px] max-w-[440px] grid-cols-5 items-center rounded-[30px] px-1.5 shadow-glass"
      style={{ bottom: "calc(16px + env(safe-area-inset-bottom))" }}
    >
      {tab(TABS[0])}
      {tab(TABS[1])}
      <Link
        href="/today#log"
        aria-label="Add food"
        className="justify-self-center flex size-[54px] items-center justify-center rounded-full bg-brand text-on-brand shadow-glow"
      >
        <Icon name="plus" size={24} strokeWidth={2.6} />
      </Link>
      {tab(TABS[2])}
      {tab(TABS[3])}
    </nav>
  );
}
