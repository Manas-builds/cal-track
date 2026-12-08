import type { Metadata } from "next";
import { GoogleSignIn } from "@/components/auth/GoogleSignIn";
import { ProgressRing } from "@/components/ui/Progress";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-6 pb-10" style={{ paddingTop: "calc(48px + env(safe-area-inset-top))" }}>
      <div className="flex items-center gap-2.5">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="11" fill="none" stroke="var(--brand)" strokeWidth="3.5" />
          <circle cx="14" cy="14" r="5" fill="var(--brand)" />
        </svg>
        <span className="text-lg font-extrabold tracking-tight">Cut Tracker</span>
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="glass flex w-[280px] flex-col items-center gap-4 rounded-[30px] p-6">
          <ProgressRing value={1240} max={1900} status="under" size={180} stroke={14} label="Example: 660 kcal left today">
            <span className="text-[44px] font-bold leading-[48px] tracking-tight">660</span>
            <span className="text-xs text-muted">kcal left</span>
          </ProgressRing>
          <p className="text-center text-xs text-muted">Example day</p>
        </div>
      </div>

      <h1 className="text-[34px] font-extrabold leading-[1.1] tracking-tight text-balance">Hit your protein. Stay under your calories.</h1>
      <p className="mt-3 mb-7 text-[15px] leading-[22px] text-muted">Log Indian vegetarian meals by voice, photo or one tap.</p>
      <GoogleSignIn />
    </main>
  );
}
