"use client";

/** Downscale a photo to ~1600px JPEG before upload (keeps requests small and fast). */
export async function shrinkImage(file: File, maxEdge = 1600, quality = 0.85): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", quality));
  } catch {
    return file;
  }
}

/** Try to read a barcode in-browser (Chrome/Android). Returns null when unsupported or not found. */
export async function detectBarcode(file: Blob): Promise<string | null> {
  const W = window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (s: ImageBitmapSource) => Promise<{ rawValue: string }[]> } };
  if (!W.BarcodeDetector) return null;
  try {
    const det = new W.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
    const bmp = await createImageBitmap(file);
    const codes = await det.detect(bmp);
    bmp.close();
    return codes[0]?.rawValue ?? null;
  } catch {
    return null;
  }
}
