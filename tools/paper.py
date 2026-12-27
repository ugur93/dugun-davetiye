"""Makes the book's pages (public/resimler/kagit-*.webp): old handmade paper with fibres, soft
creases, uneven edges and the curve of an open book, from the colours of art/sayfa.jpg.
usage: python tools/paper.py   needs numpy, scipy, pillow"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W, H = 1080, 1440
def noise(rng, shape, s): # smooth, about -1 … 1
    n = nd.gaussian_filter(rng.standard_normal(shape), s, mode="wrap"); return n / np.abs(n).max()
def fibres(rng, w, h, n, long=26, k=1): # thin curved hairs, 0 … 1
    im = Image.new("L", (w * 2, h * 2)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, c = rng.uniform(0, w * 2), rng.uniform(0, h * 2), rng.uniform(0, 6.28), rng.uniform(-.16, .16); pts = [(x, y)]
        for _ in range(int(rng.uniform(4, long) / 3 * k)): x += 6 * np.cos(a); y += 6 * np.sin(a); a += c; pts.append((x, y))
        d.line(pts, fill=int(rng.uniform(60, 255)), width=2)
    return np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.
src = Image.open("art/sayfa.jpg").convert("RGB")
def page(side, seed):
    r = np.random.default_rng(seed); w = src.width // 2
    half = src.crop((0, 0, w, src.height) if side == "sol" else (w, 0, src.width, src.height))
    if seed % 2: half = half.transpose(Image.FLIP_TOP_BOTTOM)
    c = np.asarray(half.resize((W, H), Image.LANCZOS)).astype(float) / 255; c = c.mean((0, 1)) + (c - c.mean((0, 1))) * .8
    y, x = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    u = 1 - x if side == "sol" else x # 0 at the spine, 1 at the outer edge
    # relief: fibres, felt, faint mould lines, cockled paper; lit from the upper left
    hair = fibres(r, W, H, 9000)
    ridge = 1 - np.abs(noise(r, (H, W), 46)) ** .5
    z = hair * .9 + noise(r, (H, W), 1.1) * 1.5 + noise(r, (H, W), 3.2) * 2.2 + noise(r, (H, W), 14) * 6 + ridge * 5 + noise(r, (H, W), 95) * 34
    z += .16 * np.sin(np.arange(H) * 2 * np.pi / 7.5)[:, None] + .35 * np.exp(-((((x * W + 4 * noise(r, (H, W), 60)) % 135) - 67) / 2.2) ** 2)
    gy, gx = np.gradient(z); light = 1 + np.clip((-gx * .75 - gy * .65) * .105, -.17, .13)
    # the curve of the open book
    k = np.interp(u, [0, .05, .1, .17, .3, .55, .8, .93, 1], [.80, .93, 1.0, 1.05, 1.03, 1.0, .975, .93, .86])
    rgb = c * (light * k)[..., None]
    rgb *= 1 - np.array([.10, .17, .30]) * (np.clip(noise(r, (H, W), 60) - .25, 0, 1) * .55)[..., None] # faint stains
    dark = fibres(r, W, H, 170, 20)[..., None]; rgb *= 1 - dark * np.array([.28, .36, .46]) # darker hairs in the pulp
    spots = np.zeros((H, W))
    for _ in range(34): # foxing
        sx, sy, sr = r.uniform(0, W), r.uniform(0, H), r.uniform(.8, 3.6) ** 1.25; spots = np.maximum(spots, np.exp(-(((x * W - sx) ** 2 + (y * H - sy) ** 2) / (2 * sr ** 2))) * r.uniform(.15, .6))
    rgb *= 1 - spots[..., None] * np.array([.22, .42, .62])
    # uneven, handled edges (straight at the spine), rounded a little at the corners
    def wob(n, amp): e = noise(r, n, 26) * .55 + noise(r, n, 6) * .3 + noise(r, n, 1.6) * .22; return 3.5 + amp * (1 + e)
    X, Y, U = x * W, y * H, u * W; e1, e2, e3 = wob(H, 3.2)[:, None], wob(W, 2.6)[None], wob(W, 2.6)[None]
    d = np.minimum(np.minimum(W - U - e1, Y - e2), H - Y - e3); R = 20
    cx, cy = np.clip(R - (W - U - e1), 0, None), np.maximum(np.clip(R - (Y - e2), 0, None), np.clip(R - (H - Y - e3), 0, None))
    d = np.where((cx > 0) & (cy > 0), R - np.hypot(cx, cy), d)
    worn = np.exp(-np.clip(d, 0, None) / (24 + 15 * noise(r, (H, W), 34))) * .5 + np.exp(-np.clip(d, 0, None) / 5) * .22
    rgb *= 1 - worn[..., None] * np.array([.30, .46, .68])
    rgb += (np.exp(-((d - 1.4) / 1.1) ** 2) * .13)[..., None] # the torn edge catches the light
    out = np.dstack([np.clip(rgb, 0, 1), np.clip(d + .5, 0, 1)]); return Image.fromarray((out * 255).astype("uint8"))
for side, a in (("sol", 10), ("sag", 20)):
    for v in (0, 1): page(side, a + v).save(f"public/resimler/kagit-{side}-{v + 1}.webp", quality=74, method=5)
# the paper showing through the ink: flecks that go over text and drawings (tiles)
r = np.random.default_rng(3); n = 460
f = np.clip(noise(r, (n, n), .8) * 1.5 - .3, 0, 1) * .55 + np.clip(noise(r, (n, n), 9) * .8 - .15, 0, 1) * .16
Image.fromarray(np.dstack([np.full((n, n), v, "uint8") for v in (246, 233, 204)] + [(np.clip(f, 0, .6) * 255).astype("uint8")])).save("public/resimler/kagit-doku.webp", quality=60, alpha_quality=70, method=6)
