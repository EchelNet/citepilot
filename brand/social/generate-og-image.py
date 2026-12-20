#!/usr/bin/env python3
"""Generate the CitePilot 1200x630 PNG social preview (OG + Twitter).

Requires Pillow: pip install pillow
Writes brand/social/og-image.png and mirrors it to
citepilot-web/public/brand/og-image.png (served at /brand/og-image.png).
Social platforms (WhatsApp, LinkedIn, Facebook, X) do not render SVG
previews, so metadata must point at this PNG, not the SVG artwork.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

S = 2  # supersample, then downscale for antialiasing
W, H = 1200 * S, 630 * S
PAPER = (241, 235, 220)      # #F1EBDC
INK = (34, 29, 22)           # #221D16
MUTED = (92, 84, 70)
GREEN = (36, 81, 58)         # deep verified green
GREEN_SOFT = (220, 232, 214)
BRAND = (44, 62, 140)        # #2C3E8C
LINE = (201, 190, 165)

SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(path, size):
    return ImageFont.truetype(path, size * S)

img = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(img)
d.rectangle([28*S, 28*S, W-28*S, H-28*S], outline=LINE, width=2*S)
d.rectangle([28*S, 28*S, W-28*S, 36*S], fill=GREEN)
for i in range(6):
    y = (150 + i * 52) * S
    d.line([880*S, y, 1100*S, y], fill=(226, 216, 192), width=3*S)
x, y, t = 84*S, 76*S, 72*S
d.rounded_rectangle([x, y, x+t, y+t], radius=16*S, fill=GREEN)
d.line([(x+18*S, y+38*S), (x+31*S, y+51*S), (x+55*S, y+22*S)], fill=PAPER, width=9*S, joint="curve")
d.text((178*S, 84*S), "CitePilot", font=font(SERIF_B, 56), fill=INK)
d.text((84*S, 182*S), "A C A D E M I C   C I T A T I O N   A U D I T", font=font(SANS_B, 23), fill=BRAND)
d.text((82*S, 222*S), "Check your citations", font=font(SERIF_B, 78), fill=INK)
d.text((82*S, 312*S), "before you submit.", font=font(SERIF_B, 78), fill=GREEN)
d.text((84*S, 418*S), "Audit manuscript citations and reference entries", font=font(SANS, 31), fill=MUTED)
d.text((84*S, 458*S), "against Crossref metadata.", font=font(SANS, 31), fill=MUTED)
px = 84*S
for label in ["Crossref", "DOI.org", "Retraction checks", "10 citation styles"]:
    f = font(SANS_B, 24)
    w = d.textlength(label, font=f) + 44*S
    d.rounded_rectangle([px, 522*S, px+w, 574*S], radius=26*S, fill=GREEN_SOFT, outline=LINE, width=2*S)
    d.text((px+22*S, 535*S), label, font=f, fill=GREEN)
    px += w + 16*S
img = img.resize((1200, 630), Image.LANCZOS)
root = Path(__file__).resolve().parents[2]
for out in [root/"brand/social/og-image.png", root/"citepilot-web/public/brand/og-image.png"]:
    img.save(out, optimize=True)
    print(out, img.size)
