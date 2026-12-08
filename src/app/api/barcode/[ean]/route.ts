import { NextResponse, type NextRequest } from "next/server";

/** GET → { items, note } from Open Food Facts for an EAN/UPC code. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/barcode/[ean]">) {
  const { ean } = await ctx.params;
  if (!/^\d{8,14}$/.test(ean)) return NextResponse.json({ error: "That isn't a valid barcode." }, { status: 400 });

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name,brands,serving_size,serving_quantity,nutriments`,
      { headers: { "User-Agent": "CutTracker/0.1 (personal nutrition app)" } },
    );
    if (!res.ok) return NextResponse.json({ items: [], note: "Product not found. Take a photo of the nutrition table instead." });
    const data = await res.json();
    const p = data?.product;
    const nm = p?.nutriments ?? {};
    if (data?.status !== 1 || !p) {
      return NextResponse.json({ items: [], note: "Product not found. Take a photo of the nutrition table instead." });
    }
    const perServing = nm["energy-kcal_serving"] != null;
    const pick = (k: string) => Number(perServing ? nm[`${k}_serving`] : nm[`${k}_100g`]) || 0;
    const name = [p.brands?.split(",")[0], p.product_name].filter(Boolean).join(" ").slice(0, 80) || "Packaged food";
    return NextResponse.json({
      items: [
        {
          name,
          portion: perServing ? String(p.serving_size ?? "1 serving") : "100 g",
          kcal: Math.round(pick("energy-kcal")),
          protein: Math.round(pick("proteins") * 10) / 10,
          carbs: Math.round(pick("carbohydrates")),
          fat: Math.round(pick("fat")),
        },
      ],
      note: perServing ? "" : "Values are per 100 g; adjust the servings.",
    });
  } catch {
    return NextResponse.json({ error: "Barcode lookup failed. Try the label photo instead." }, { status: 502 });
  }
}
