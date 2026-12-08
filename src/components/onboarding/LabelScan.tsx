"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { shrinkImage } from "@/lib/image";

/** "Scan an InBody or scale report" → fills weight and body fat from a photo. */
export function LabelScan({ onResult }: { mode: "report"; onResult: (r: { weight: number | null; bodyFat: number | null }) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onFile(file: File) {
    setBusy(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("image", await shrinkImage(file), "report.jpg");
      const res = await fetch("/api/ai/report", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onResult(data);
      setMsg(data.bodyFat || data.weight ? "Filled from your report. Check the numbers." : data.note || "Couldn't read it. Type the numbers instead.");
    } catch (e) {
      setMsg(e instanceof Error && e.message ? e.message : "Couldn't read that report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="glass-tint flex h-12 items-center justify-center gap-2 rounded-full text-sm font-bold text-brand disabled:opacity-60"
      >
        <Icon name="camera" size={18} />
        {busy ? "Reading report…" : "Scan an InBody or scale report"}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onFile(f);
        }}
      />
      {msg && (
        <p role="status" className="text-xs text-muted">
          {msg}
        </p>
      )}
    </div>
  );
}
