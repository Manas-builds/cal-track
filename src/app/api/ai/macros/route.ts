import { NextResponse, type NextRequest } from "next/server";
import { estimateFromText, geminiConfigured } from "@/lib/gemini";
import { rateLimit } from "@/lib/rate-limit";
import { requireUserId } from "@/lib/supabase/server";

/** POST { text, kcalTarget?, proteinTarget? } → { items, note } */
export async function POST(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to use AI estimates." }, { status: 401 });
  if (!geminiConfigured) return NextResponse.json({ error: "AI isn't set up: add GEMINI_API_KEY." }, { status: 503 });

  const limited = rateLimit(userId);
  if (limited) return NextResponse.json({ error: limited }, { status: 429 });

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) return NextResponse.json({ error: "Describe what you ate." }, { status: 400 });

  try {
    const result = await estimateFromText(text, {
      kcalTarget: Number(body.kcalTarget) || 1900,
      proteinTarget: Number(body.proteinTarget) || 150,
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error("ai/macros", e);
    return NextResponse.json({ error: "AI couldn't estimate that. Try again or add it manually." }, { status: 502 });
  }
}
