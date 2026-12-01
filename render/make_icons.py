"""Draw the app icon set (glowing six-pack on near-black) into assets/images/.
Run: /Library/Frameworks/Python.framework/Versions/3.13/bin/python3 render/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'assets/images'
BG, LIME = (11, 11, 15), (198, 255, 61)


def sixpack(size, color=LIME, glow=True, scale=0.56):
    """Six ab blocks centred; `scale` = share of the canvas the torso spans."""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    span = size * scale
    mid = span * 0.03          # linea alba: narrow centre line
    gap = span * 0.06           # tendinous bands between rows
    bw = span * 0.21
    rows = [0.27, 0.29, 0.31]   # blocks grow toward the navel
    h = span * 1.0
    heights = [h * r / sum(rows) - gap for r in rows]
    cx, y = size / 2, (size - span) / 2
    rad = bw * 0.30
    for i, bh in enumerate(heights):
        taper = bw * 0.10 * i   # lower blocks sit narrower
        for side in (-1, 1):
            inner = cx + side * mid
            outer = cx + side * (mid + bw - taper)
            x1, x2 = sorted((inner, outer))
            d.rounded_rectangle([x1, y, x2, y + bh], radius=rad, fill=color)
            # square the inner corners so the two columns read as one muscle split down the middle
            sx1, sx2 = sorted((inner, inner + side * rad))
            d.rectangle([sx1, y, sx2, y + bh], fill=color)
        y += bh + gap
    if not glow:
        return img
    halo = img.filter(ImageFilter.GaussianBlur(size * 0.04))
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for _ in range(2):
        out = Image.alpha_composite(out, halo)
    return Image.alpha_composite(out, img)


def background(size):
    """Near-black with a faint lime radial lift behind the abs."""
    bg = Image.new('RGB', (size, size), BG)
    lift = Image.new('L', (size, size), 0)
    ImageDraw.Draw(lift).ellipse([size * 0.18, size * 0.18, size * 0.82, size * 0.82], fill=38)
    lift = lift.filter(ImageFilter.GaussianBlur(size * 0.12))
    return Image.composite(Image.new('RGB', (size, size), LIME), bg, lift)


def on_bg(size, scale):
    img = background(size).convert('RGBA')
    return Image.alpha_composite(img, sixpack(size, scale=scale))


# iOS/App Store: 1024, opaque (Apple rejects alpha in the marketing icon).
on_bg(1024, 0.62).convert('RGB').save(OUT / 'icon.png')
# Android adaptive: launcher masks crop to the centre ~66%, so keep the art small.
sixpack(512, scale=0.40).save(OUT / 'android-icon-foreground.png')
background(512).save(OUT / 'android-icon-background.png')
mono = sixpack(432, color=(255, 255, 255), glow=False, scale=0.40)
mono.save(OUT / 'android-icon-monochrome.png')
# Splash: transparent mark on the configured #0B0B0F background.
sixpack(400, scale=0.8).save(OUT / 'splash-icon.png')
on_bg(48, 0.62).convert('RGB').save(OUT / 'favicon.png')
print('icons written to', OUT)
