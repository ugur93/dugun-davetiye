"""Cuts out the three paintings of the last pop-up.
usage: python -I tools/ending.py table.jpg couple.jpg bay.jpg   needs numpy, scipy, pillow"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
P = "public/resimler/popup/"
def cut(path, tol, hole, name, height):
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    edge = np.concatenate([a[:9].reshape(-1, 3), a[-9:].reshape(-1, 3), a[:, :9].reshape(-1, 3), a[:, -9:].reshape(-1, 3)])
    bg = np.median(edge, 0); dist = np.abs(a - bg).max(-1)
    lab, n = nd.label(dist < tol)
    rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    size = np.bincount(lab.ravel()); mean = nd.mean(dist, lab, np.arange(n + 1))
    out = [i for i in range(1, n + 1) if i in rim or (size[i] > hole and mean[i] < tol * .45)] # and the gaps inside
    print(name, "gaps:", [(int(size[i]), [int(v) for v in nd.center_of_mass(lab == i)]) for i in out if i not in rim][:12])
    solid = ~np.isin(lab, out)
    lab, n = nd.label(solid); size = np.bincount(lab.ravel()); solid = np.isin(lab, [i for i in range(1, n + 1) if size[i] > 60]) # no specks
    al = np.clip(nd.gaussian_filter(nd.binary_erosion(solid).astype(float), .8) * 1.15, 0, 1)
    inner = nd.binary_erosion(solid, iterations=2) # edge pixels take the colour just inside, not the background's
    i = nd.distance_transform_edt(~inner, return_distances=False, return_indices=True); rgb = a[i[0], i[1]]
    im = Image.fromarray(np.dstack([rgb, al * 255]).astype("uint8")); im = im.crop(im.getchannel("A").getbbox())
    im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS); im.save(P + name, quality=88, method=6); print(name, im.size)
cut(sys.argv[1], 26, 150, "6-masa.webp", 720)
cut(sys.argv[2], 20, 60, "6-cift.webp", 1000)
im = Image.open(sys.argv[3]).convert("RGB"); W, H = im.size
m = Image.new("L", (W * 2, H * 2)); d = ImageDraw.Draw(m); d.rounded_rectangle([12, 170, W * 2 - 12, H * 2 + 90], 40, fill=255)
for x, r in ((.07, .085), (.19, .115), (.32, .1), (.44, .115), (.565, .1), (.69, .125), (.82, .12), (.935, .08)): # a cloud-shaped top, cut in card
    y = (.02 + r) * W * 2 * .8 + (.09 * H if x < .1 or x > .9 else 0); r *= W * 2
    d.ellipse([x * W * 2 - r, y - r * .8, x * W * 2 + r, y + r * 1.2], fill=255)
im.putalpha(m.resize((W, H), Image.LANCZOS)); im = im.resize((1400, round(H * 1400 / W)), Image.LANCZOS); im.save(P + "6-arka.webp", quality=86, method=6); print("arka", im.size)
