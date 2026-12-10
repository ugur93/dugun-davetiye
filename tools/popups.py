"""Builds the pop-up layers for the 3D book (claude/yeni3d).

For each story picture it writes, into public/resimler/pop/:
  <n>-plate.jpg   the picture with a die-cut hole where each figure was cut out
  <n>-<layer>.webp the cut-out figure, cropped, with a transparent background
and src/popups.js with each layer's place on the picture (percent) and how far it stands up.

The masks come from rembg (pip install "rembg[cpu]"): python3 tools/popups.py <folder with masks>
A mask file is a PNG the size of the picture whose alpha is the figure.
When you have hand-made layers (see POPUP-PROMPTS.md) drop them in instead.
"""
import json, sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public/resimler")
OUT = os.path.join(SRC, "pop")
masks = sys.argv[1]

# picture -> layers: (name, mask file, crop box in picture pixels or None, how far it stands up in degrees, delay s)
SCENES = {
    "1-bataklik": [("ugur", "u2net_human_seg-1-bataklik.png", None, 40, 0.15)],
    "2-bahce": [("fatma", "isnet-general-use-2-bahce.png", None, 40, 0.15)],
    "3-tanisma": [
        ("agac-sol", "isnet-general-use-3-tanisma.png", (30, 40, 235, 400), 30, 0),
        ("agac-sag", "isnet-general-use-3-tanisma.png", (830, 40, 1040, 400), 30, 0.08),
        ("cift", "u2net_human_seg-3-tanisma.png", None, 40, 0.25),
    ],
    "4-deniz": [("cift", "isnet-general-use-4-deniz.png", None, 40, 0.15)],
    "5-kral-kralice": [("cift", "fix5.png", None, 40, 0.15)],
}
PAPER = np.array([236, 224, 196], float)

os.makedirs(OUT, exist_ok=True)
data = {}
for name, layers in SCENES.items():
    pic = Image.open(os.path.join(SRC, name + ".jpg")).convert("RGB")
    W, H = pic.size
    base = np.array(pic).astype(float)
    hole = np.zeros((H, W), bool)
    out = []
    for lname, mfile, box, angle, delay in layers:
        a = np.array(Image.open(os.path.join(masks, mfile)).convert("RGBA"))[..., 3].astype(float)
        if box:
            keep = np.zeros_like(a); x0, y0, x1, y1 = box
            keep[y0:y1, x0:x1] = a[y0:y1, x0:x1]; a = keep
        m = a > 128
        lab, n = ndimage.label(m)
        if n > 1:  # the biggest piece only
            sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
            m = lab == (np.argmax(sizes) + 1)
            a = np.where(ndimage.binary_dilation(m, iterations=3), a, 0)
        ys, xs = np.nonzero(a > 8)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        rgba = np.dstack([base, a]).astype("uint8")
        Image.fromarray(rgba[y0:y1, x0:x1]).save(os.path.join(OUT, f"{name}-{lname}.webp"), quality=90, method=6)
        hole |= ndimage.binary_erosion(m, iterations=2)
        out.append({
            "src": f"resimler/pop/{name}-{lname}.webp",
            "x": round(x0 / W * 100, 2), "y": round(y0 / H * 100, 2),
            "w": round((x1 - x0) / W * 100, 2), "h": round((y1 - y0) / H * 100, 2),
            "up": angle, "delay": delay,
        })
    # die-cut hole: shaded paper, darker toward the cut edge, with a thin cut line
    dist = ndimage.distance_transform_edt(hole)
    shade = 0.80 + 0.12 * np.clip(dist / 30, 0, 1)
    plate = base.copy()
    plate[hole] = (PAPER * shade[..., None])[hole]
    edge = hole & ~ndimage.binary_erosion(hole, iterations=3)
    plate[edge] = plate[edge] * 0.45
    Image.fromarray(plate.astype("uint8")).save(os.path.join(OUT, f"{name}-plate.jpg"), quality=86)
    data["resimler/" + name + ".jpg"] = {"plate": f"resimler/pop/{name}-plate.jpg", "ratio": round(W / H, 4), "layers": out}

with open(os.path.join(ROOT, "src/popups.js"), "w") as f:
    f.write("// Pop-up layers for each story picture: written by tools/popups.py\n")
    f.write("// x, y, w, h: where the cut-out sits on the picture (percent); up: how far it stands up (degrees).\n")
    f.write("export const POPUPS = " + json.dumps(data, indent=2) + ";\n")
print("ok")
