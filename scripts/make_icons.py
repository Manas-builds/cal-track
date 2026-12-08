"""Generate PWA icons (ring logo on near-black). Run: python3 scripts/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)
BG = (10, 11, 10, 255)
LIME = (198, 240, 78, 255)
TRACK = (35, 38, 35, 255)


def icon(size: int, safe: float) -> Image.Image:
    s = size * 4  # supersample for smooth edges
    img = Image.new("RGBA", (s, s), BG)
    d = ImageDraw.Draw(img)
    r = s * safe / 2
    w = r * 0.26
    c = s / 2
    box = [c - r, c - r, c + r, c + r]
    d.ellipse(box, outline=TRACK, width=int(w))
    d.arc(box, start=-90, end=170, fill=LIME, width=int(w))
    dot = r * 0.32
    d.ellipse([c - dot, c - dot, c + dot, c + dot], fill=LIME)
    return img.resize((size, size), Image.LANCZOS)


icon(192, 0.62).save(OUT / "icon-192.png")
icon(512, 0.62).save(OUT / "icon-512.png")
icon(512, 0.46).save(OUT / "icon-maskable-512.png")  # inside the 80% safe zone
icon(180, 0.62).convert("RGB").save(OUT / "apple-touch-icon.png")
icon(48, 0.7).save(Path(__file__).resolve().parent.parent / "src" / "app" / "icon.png")
print("icons written to", OUT)
