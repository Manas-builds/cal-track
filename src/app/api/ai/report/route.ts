import { NextResponse, type NextRequest } from "next/server";
import { geminiConfigured, readBodyReport } from "@/lib/gemini";
import { rateLimit } from "@/lib/rate-limit";
import { requireUserId } from "@/lib/supabase/server";

/** POST multipart: image → { weight, bodyFat, note } from an InBody / scale report photo. */
export async function POST(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to use AI." }, { status: 401 });
  if (!geminiConfigured) return NextResponse.json({ error: "AI isn't set up: add GEMINI_API_KEY." }, { status: 503 });
  const limited = rateLimit(userId);
  if (limited) return NextResponse.json({ error: limited }, { status: 429 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024) {
    return NextResponse.json({ error: "Use a JPEG, PNG or WebP photo under 4 MB." }, { status: 400 });
  }
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    return NextResponse.json(await readBodyReport(base64, file.type));
  } catch (e) {
    console.error("ai/report", e);
    return NextResponse.json({ error: "Couldn't read that report. Type the numbers instead." }, { status: 502 });
  }
}
