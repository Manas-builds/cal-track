"use client";

import { useEffect } from "react";
import { scheduleSync } from "@/lib/sync";

/** Registers /sw.js in production and syncs when the app regains focus or connectivity. */
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
    const sync = () => scheduleSync(100);
    const vis = () => document.visibilityState === "visible" && sync();
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", vis);
    sync();
    return () => {
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  return null;
}
