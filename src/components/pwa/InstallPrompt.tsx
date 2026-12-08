"use client";

import { useEffect, useState } from "react";
import { useClientValue } from "@/lib/hooks";
import { Button } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "Install app" card: native prompt on Chromium, instructions on iOS Safari. */
export function InstallPrompt() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const ios = useClientValue(() => /iPad|iPhone|iPod/.test(navigator.userAgent), false);
  const installed = useClientValue(
    () => window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true,
    true,
  );

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (installed || (!evt && !ios)) return null;

  return (
    <div className="glass rounded-[22px] p-4 flex flex-col gap-3">
      <div>
        <div className="font-bold">Install Cut Tracker</div>
        <p className="text-[13px] text-muted mt-0.5">
          {ios ? "Tap Share, then “Add to Home Screen”, to use it like an app, even offline." : "Add it to your home screen for quick logging, even offline."}
        </p>
      </div>
      {evt && (
        <Button
          variant="secondary"
          onClick={async () => {
            await evt.prompt();
            await evt.userChoice;
            setEvt(null);
          }}
        >
          Install app
        </Button>
      )}
    </div>
  );
}
