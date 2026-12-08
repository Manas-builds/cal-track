"use client";

import { useOnline } from "@/lib/hooks";

/** Thin banner when offline: logging keeps working and syncs later. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="glass-tint mx-5 mt-3 rounded-full px-4 py-2 text-center text-[13px] font-semibold">
      Offline: saving on this phone, will sync when you&apos;re back online.
    </div>
  );
}
