"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { toISODate } from "./nutrition";
import { onSyncState, type SyncState } from "./sync";

const noopSubscribe = () => () => {};

/** Read a browser-only value without a hydration mismatch (server gets `fallback`). */
export function useClientValue<T>(read: () => T, fallback: T): T {
  return useSyncExternalStore(noopSubscribe, read, () => fallback);
}

/** Today's local date (YYYY-MM-DD). Empty on the server so nothing renders a wrong day. */
export function useToday(): string {
  const [today, setToday] = useState("");
  useEffect(() => {
    const tick = () => setToday(toISODate(new Date()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return today;
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export function useSyncState(): SyncState {
  const [s, setS] = useState<SyncState>("local");
  useEffect(() => onSyncState(setS), []);
  return s;
}

/** Meal to preselect from the clock. */
export function defaultMeal(d = new Date()) {
  const h = d.getHours();
  return h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 19 ? "snacks" : "dinner";
}

// ---- Web Speech API (hold-to-talk) ----

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

export function useSpeech(onText: (finalText: string, interim: string) => void) {
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = useClientValue(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cb = useRef(onText);
  useLayoutEffect(() => {
    cb.current = onText;
  });

  const start = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor || recRef.current) return;
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = true;
    // Rebuild from the full result list on every event instead of accumulating with
    // resultIndex: Chrome (esp. Android, continuous mode) re-delivers results and often
    // makes each result the cumulative phrase so far ("two", "two rotis", ...), which
    // produced repeated/garbled text. Collapse segments that repeat or extend the previous one.
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
    const merge = (segs: string[], t: string) => {
      const cur = t.trim();
      if (!cur) return;
      const prev = segs[segs.length - 1];
      if (prev !== undefined) {
        const a = norm(prev), b = norm(cur);
        if (b.startsWith(a)) return void (segs[segs.length - 1] = cur); // extends previous
        if (a.startsWith(b)) return; // stale/shorter repeat
      }
      segs.push(cur);
    };
    rec.onresult = (e) => {
      const finals: string[] = [];
      const interims: string[] = [];
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        merge(r.isFinal ? finals : interims, r[0].transcript);
      }
      let interim = interims.join(" ");
      const f = finals.join(" ");
      // Android may also echo the final text at the start of the interim.
      if (f && norm(interim).startsWith(norm(f))) interim = interim.trim().split(/\s+/).slice(f.split(/\s+/).length).join(" ");
      cb.current(f, interim);
    };
    rec.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone access was blocked. You can still type." : null);
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
    };
    recRef.current = rec;
    setError(null);
    setListening(true);
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
    }
  }, []);

  const stop = useCallback(() => recRef.current?.stop(), []);

  return { supported, listening, error, start, stop };
}
