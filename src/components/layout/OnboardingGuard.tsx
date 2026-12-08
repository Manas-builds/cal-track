"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useProfile } from "@/lib/data";

/** Sends users who haven't set a baseline to onboarding. */
export function OnboardingGuard() {
  const profile = useProfile();
  const router = useRouter();
  useEffect(() => {
    if (profile && !profile.onboarded) router.replace("/onboarding");
  }, [profile, router]);
  return null;
}
