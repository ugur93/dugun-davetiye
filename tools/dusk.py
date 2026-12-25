"""The bay at dusk for the last pop-up, made from 1-arka.webp. usage: python tools/dusk.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
P = "public/resimler/popup/"
im = Image.open(P + "1-arka.webp").convert("RGBA"); a = np.asarray(im).astype(float); W, H = im.size
rgb, al = a[..., :3] / 255, a[..., 3:]
y = np.linspace(0, 1, H)[:, None, None]
stops = [(0, (.27, .27, .50)), (.28, (.48, .38, .60)), (.46, (.93, .60, .52)), (.56, (1, .74, .46)), (.62, (.55, .47, .62)), (1, (.33, .36, .56))]
sky = np.stack([np.interp(y[:, 0, 0], [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], -1)[:, None, :]
g = rgb.mean(-1, keepdims=True); out = (rgb * .55 + g * .45) * sky * 1.12
glow = Image.new("RGB", (W, H)); d = ImageDraw.Draw(glow); ink = Image.new("RGB", (W, H)); e = ImageDraw.Draw(ink)
r = np.random.default_rng(5)
for _ in range(46): # stars
    x, yy, s = r.uniform(60, W - 60), r.uniform(.05, .33) * H, r.uniform(.8, 2.2)
    e.ellipse([x - s, yy - s, x + s, yy + s], fill=(255, 240, 200))
for _ in range(80): # the lights of the town round the bay, and their reflections
    x = r.uniform(150, W - 150); yy = .565 * H + r.uniform(-9, 7); s = r.uniform(1.2, 2.6)
    e.ellipse([x - s, yy - s, x + s, yy + s], fill=(255, 214, 130)); d.ellipse([x - 7, yy - 7, x + 7, yy + 7], fill=(150, 95, 35))
    if r.random() < .5: d.rectangle([x - 1.5, yy + 10, x + 1.5, yy + r.uniform(25, 70)], fill=(120, 82, 40))
m = Image.new("L", (W, H)); k = ImageDraw.Draw(m); mx, my = .73 * W, .17 * H
k.ellipse([mx - 25, my - 25, mx + 25, my + 25], fill=255); k.ellipse([mx - 11, my - 31, mx + 37, my + 17], fill=0)
moon = np.asarray(m.filter(ImageFilter.GaussianBlur(.8)))[..., None] / 255.
d.ellipse([mx - 50, my - 50, mx + 50, my + 50], fill=(70, 62, 60))
add = np.asarray(glow.filter(ImageFilter.GaussianBlur(6))) / 255. + np.asarray(ink.filter(ImageFilter.GaussianBlur(.6))) / 255.
out = np.clip(out + add, 0, 1); out = out * (1 - moon) + np.array([1, .95, .8]) * moon
Image.fromarray(np.dstack([out * 255, al]).clip(0, 255).astype("uint8")).save(P + "6-arka.webp", quality=84, method=6)
