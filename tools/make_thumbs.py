"""Make small gallery previews: images/<folder>/x.webp -> images/thumbs/<folder>/x.webp.

Run from the repo root after adding photos:  python tools/make_thumbs.py
The gallery shows the thumb; the lightbox still opens the full image.
"""
import glob, os
from PIL import Image

HEIGHT, MAX_WIDTH, QUALITY = 640, 1920, 75  # 280px rows on 2x screens need ~560px height

made = 0
for src in glob.glob("images/*/*.webp"):
    if src.replace("\\", "/").startswith(("images/thumbs/", "images/comparing-pics/")):
        continue
    out = os.path.join("images", "thumbs", os.path.relpath(src, "images"))
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
        continue
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = Image.open(src)
    im.thumbnail((MAX_WIDTH, HEIGHT), Image.LANCZOS)
    im.save(out, "WEBP", quality=QUALITY, method=5)
    made += 1
print(f"made {made} thumbs")
