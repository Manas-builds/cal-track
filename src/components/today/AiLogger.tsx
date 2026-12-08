"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { addEntry } from "@/lib/data";
import { MEAL_LABEL, type EntrySource, type Meal } from "@/lib/db";
import { useOnline, useSpeech } from "@/lib/hooks";
import { detectBarcode, shrinkImage } from "@/lib/image";
import { fmt } from "@/lib/nutrition";

interface Item {
  name: string;
  portion: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  on: boolean;
}

/**
 * Voice / text / photo logging:
 * hold the mic to talk (Web Speech API), "Calculate with AI" (OpenAI via /api/ai/macros),
 * or "Scan" a barcode (Open Food Facts) / nutrition label (OpenAI vision).
 * Results are always reviewed before they're added.
 */
export function AiLogger({ date, meal, kcalTarget, proteinTarget }: { date: string; meal: Meal; kcalTarget: number; proteinTarget: number }) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [source, setSource] = useState<EntrySource>("ai_text");
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const base = useRef("");
  const online = useOnline();

  const speech = useSpeech((final, interim) => setText([base.current, final, interim].filter(Boolean).join(" ")));

  function startTalk(e: React.PointerEvent | React.KeyboardEvent) {
    e.preventDefault();
    if ("pointerId" in e) (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    base.current = text.trim();
    speech.start();
  }

  function take(data: { items?: Omit<Item, "on">[]; note?: string }, src: EntrySource) {
    const list = (data.items ?? []).map((i) => ({ ...i, on: true }));
    setItems(list);
    setSource(src);
    setStatus(list.length ? (data.note ? `${data.note} ` : "") + "Check the numbers, untick anything wrong, then add." : data.note || "Couldn't find any food in that. Try describing it differently.");
  }

  async function calculate() {
    if (!text.trim()) return setStatus("Type or say what you ate first.");
    setBusy(true);
    setStatus("Estimating macros…");
    try {
      const res = await fetch("/api/ai/macros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, kcalTarget, proteinTarget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      take(data, "ai_text");
    } catch (e) {
      setStatus(e instanceof Error && e.message ? e.message : "AI couldn't estimate that.");
    } finally {
      setBusy(false);
    }
  }

  async function scan(file: File) {
    setBusy(true);
    setStatus("Reading the photo…");
    try {
      const img = await shrinkImage(file);
      const code = await detectBarcode(img);
      if (code) {
        setStatus(`Barcode ${code}: looking it up…`);
        const r = await fetch(`/api/barcode/${code}`);
        const d = await r.json();
        if (r.ok && d.items?.length) return take(d, "barcode");
      }
      const body = new FormData();
      body.append("image", img, "label.jpg");
      body.append("amount", text);
      body.append("kcalTarget", String(kcalTarget));
      body.append("proteinTarget", String(proteinTarget));
      const res = await fetch("/api/ai/label", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      take(data, "ai_photo");
    } catch (e) {
      setStatus(e instanceof Error && e.message ? e.message : "Couldn't read that photo.");
    } finally {
      setBusy(false);
    }
  }

  async function addSelected() {
    const sel = items.filter((i) => i.on);
    for (const i of sel) await addEntry(date, meal, i, source);
    setItems([]);
    setText("");
    setStatus(`Added to ${MEAL_LABEL[meal]} and saved to History.`);
  }

  const sel = items.filter((i) => i.on);
  const selK = sel.reduce((a, i) => a + i.kcal, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="glass flex flex-col gap-3 rounded-[22px] p-3.5">
        <div className="flex items-center gap-2.5">
          <label htmlFor="ate" className="sr-only">
            What did you eat?
          </label>
          <textarea
            id="ate"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="What did you eat? e.g. two rotis and a bowl of rajma"
            className="h-[76px] min-w-0 flex-1 resize-none rounded-[16px] border border-line bg-sunken px-3 py-2.5 text-[15px] leading-[22px] text-ink placeholder:text-muted outline-none focus:border-brand"
          />
          {speech.supported && (
            <button
              type="button"
              aria-label="Hold to talk"
              onPointerDown={startTalk}
              onPointerUp={speech.stop}
              onPointerCancel={speech.stop}
              onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && startTalk(e)}
              onKeyUp={(e) => (e.key === " " || e.key === "Enter") && speech.stop()}
              onContextMenu={(e) => e.preventDefault()}
              className={`flex size-[76px] flex-none touch-none select-none flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold transition-colors ${
                speech.listening ? "bg-over text-on-brand ring-4 ring-over/25" : "glass-tint text-brand"
              }`}
            >
              <Icon name="mic" size={22} />
              {speech.listening ? "Listening" : "Hold to talk"}
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={calculate} disabled={busy || !online}>
            {busy ? "Working…" : "Calculate with AI"}
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy || !online} aria-label="Scan a barcode or nutrition label">
            <Icon name="barcode" size={18} />
            Scan
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void scan(f);
            }}
          />
        </div>
        {!online && <p className="text-xs text-muted">AI and scanning need a connection. Quick add works offline.</p>}
      </div>

      {(speech.error || status) && (
        <p role="status" className="text-[13px] text-muted">
          {speech.error ?? status}
        </p>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-bold">
              {items.length} {items.length === 1 ? "item" : "items"} found · {fmt(selK)} kcal
            </span>
          </div>
          {items.map((i, idx) => (
            <label key={idx} className="glass flex cursor-pointer items-center gap-3 rounded-[16px] px-3.5 py-3 shadow-none">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={i.on}
                onChange={(e) => setItems((l) => l.map((x, j) => (j === idx ? { ...x, on: e.target.checked } : x)))}
              />
              <span className={`flex size-[22px] flex-none items-center justify-center rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-brand ${i.on ? "bg-brand text-on-brand" : "border-[1.5px] border-muted"}`}>
                {i.on && <Icon name="check" size={13} strokeWidth={3.2} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{i.name}</span>
                <span className="block text-xs text-muted">
                  {i.portion} · P {i.protein} g · C {i.carbs} g · F {i.fat} g
                </span>
              </span>
              <span className="text-[15px] font-semibold">{fmt(i.kcal)}</span>
            </label>
          ))}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setItems([])}>
              Discard
            </Button>
            <Button className="flex-1" onClick={addSelected} disabled={!sel.length}>
              Add to {MEAL_LABEL[meal]} · {fmt(selK)} kcal
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
