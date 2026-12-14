"""Prepares the hand-made pop-up layers (art/popup/) for the 3D book.

  python3 tools/layers.py

For each image: a white background becomes transparent, it is trimmed to what is
drawn, scaled down and saved as public/resimler/popup/<name>.webp. Bird pictures
(*-kus.*) holding several birds, and the cloud sheet (bulut.*), are split into one
file per bird or cloud (<name>-1, -2, …).
Where each layer stands in the scene is set in src/dioramas.js.
"""
import os
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art/popup")
OUT = os.path.join(ROOT, "public/resimler/popup")
MAX = 1100  # longest side, in pixels

# extra handling per file
MIRROR = {"3-agac.webp": "3-agac-sag", "5-lale.webp": "5-lale-sag"}  # also save a mirrored copy under this name
# sheets of several pieces, cut apart and named in reading order (top row first, left to right)
PIECES = {"canlilar.webp": ["kelebek-kirmizi", "kelebek-mavi", "kelebek-sari", "kurbaga", "balik-1", "balik-2"]}
CROP_BOTTOM = {"1-zemin.webp": 0.17}  # cut off the folding tab drawn under the pond


def alpha_of(im):
    """Alpha for the drawing: the image's own transparency, or else the white
    background (near-white pixels connected to the border) made transparent."""
    rgba = np.array(im.convert("RGBA")).astype(float)
    a = rgba[..., 3]
    if a.min() < 250:
        return rgba, a
    rgb = rgba[..., :3]
    white = (rgb.min(axis=2) > 236) & (rgb.max(axis=2) - rgb.min(axis=2) < 20)
    lab, _ = ndimage.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    a = np.where(bg, 0, 255).astype(float)
    # soft edge: the ring next to the background fades by how white it is
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    soft = np.clip((255 - rgb.min(axis=2)) / 45, 0, 1) * 255
    a[ring] = soft[ring]
    return rgba, a


def save(rgba, name):
    im = Image.fromarray(rgba.astype("uint8"), "RGBA")
    box = im.getchannel("A").point(lambda v: 255 if v > 10 else 0).getbbox()
    im = im.crop(box)
    s = min(1, MAX / max(im.size))
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), quality=88, method=6)
    print(f"{name}: {im.size}")


os.makedirs(OUT, exist_ok=True)
for f in sorted(os.listdir(SRC)):
    name = os.path.splitext(f)[0]
    rgba, a = alpha_of(Image.open(os.path.join(SRC, f)))
    rgba[..., 3] = a
    if f in CROP_BOTTOM:
        ys = np.nonzero(a.max(axis=1) > 10)[0]
        cut = int(ys.max() - (ys.max() - ys.min()) * CROP_BOTTOM[f])
        rgba[cut:, :, 3] = 0
    if f in PIECES:
        lab, n = ndimage.label(ndimage.binary_dilation(rgba[..., 3] > 10, iterations=6))
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = sorted((i + 1 for i, s in enumerate(sizes) if s > sizes.max() * 0.15),
                      key=lambda k: (np.nonzero(lab == k)[0].mean() > rgba.shape[0] / 2, np.nonzero(lab == k)[1].mean()))
        for k, piece in zip(keep, PIECES[f]):
            one = rgba.copy()
            one[..., 3] = np.where(lab == k, one[..., 3], 0)
            save(one, piece)
        continue
    if name.endswith("-kus") or name == "bulut":
        lab, n = ndimage.label(ndimage.binary_dilation(rgba[..., 3] > 10, iterations=6))
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        birds = [i + 1 for i, s in enumerate(sizes) if s > sizes.max() * 0.15]
        birds.sort(key=lambda k: np.nonzero(lab == k)[1].mean())  # left to right
        for j, k in enumerate(birds):
            one = rgba.copy()
            one[..., 3] = np.where(lab == k, one[..., 3], 0)
            save(one, f"{name}-{j + 1}")
        continue
    save(rgba, name)
    if f in MIRROR:
        save(np.array(ImageOps.mirror(Image.fromarray(rgba.astype("uint8"), "RGBA"))).astype(float), MIRROR[f])
