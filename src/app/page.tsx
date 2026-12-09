"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PacmanLoader } from "@/components/ui/PacmanLoader";
import { useProfile } from "@/lib/data";

/** Sends new users to onboarding and everyone else to Today. */
export default function Home() {
  const profile = useProfile();
  const router = useRouter();
  useEffect(() => {
    if (profile) router.replace(profile.onboarded ? "/today" : "/onboarding");
  }, [profile, router]);
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <PacmanLoader />
    </main>
  );
}
