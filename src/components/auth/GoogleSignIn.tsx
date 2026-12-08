"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useClientValue } from "@/lib/hooks";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";

function GoogleG() {
  return (
    <span className="flex size-7 items-center justify-center rounded-full bg-white">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285F4" />
        <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853" />
        <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z" fill="#FBBC05" />
        <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z" fill="#EA4335" />
      </svg>
    </span>
  );
}

export function GoogleSignIn() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [signInError, setError] = useState<string | null>(null);
  const urlError = useClientValue(() => new URLSearchParams(window.location.search).has("error"), false);
  const error = signInError ?? (urlError ? "Sign-in didn't finish. Try again." : null);

  async function signIn() {
    const supabase = getSupabase();
    if (!supabase) {
      router.push("/");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/` },
    });
    if (error) {
      setBusy(false);
      setError(error.message);
    }
  }

  console.log(supabaseConfigured, "<<");

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="flex h-14 items-center justify-center gap-3 rounded-full bg-brand text-base font-bold text-on-brand shadow-glow disabled:opacity-60"
      >
        {supabaseConfigured && <GoogleG />}
        {busy ? "Opening Google…" : supabaseConfigured ? "Continue with Google" : "Continue in demo mode"}
      </button>
      {error && (
        <p role="alert" className="text-center text-[13px] text-over">
          {error}
        </p>
      )}
      <p className="text-center text-xs text-muted">
        {supabaseConfigured ? "Your food log is private to your account." : "Demo mode: data stays on this device. Add Supabase keys to enable Google sign-in."}
      </p>
    </div>
  );
}
