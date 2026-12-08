import { NextResponse, type NextRequest } from "next/server";
import { estimateFromLabel, geminiConfigured } from "@/lib/gemini";
import { rateLimit } from "@/lib/rate-limit";
import { requireUserId } from "@/lib/supabase/server";

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** POST multipart: image (file), amount? (text) → { items, note } */
export async function POST(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to use AI estimates." }, { status: 401 });
  if (!geminiConfigured) return NextResponse.json({ error: "AI isn't set up: add GEMINI_API_KEY." }, { status: 503 });

  const limited = rateLimit(userId);
  if (limited) return NextResponse.json({ error: limited }, { status: 429 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "Add a photo of the label." }, { status: 400 });
  if (!TYPES.includes(file.type)) return NextResponse.json({ error: "Use a JPEG, PNG or WebP photo." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That photo is too large." }, { status: 413 });

  const amount = String(form?.get("amount") ?? "");
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");

  try {
    const result = await estimateFromLabel(base64, file.type, amount, {
      kcalTarget: Number(form?.get("kcalTarget")) || 1900,
      proteinTarget: Number(form?.get("proteinTarget")) || 150,
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error("ai/label", e);
    return NextResponse.json({ error: "Couldn't read that label. Try a clearer photo of the nutrition table." }, { status: 502 });
  }
}
