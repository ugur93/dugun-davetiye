"""The painted fairy-tale table (art/masa-masal*.jpg): takes the vines off its corners.
Writes public/resimler/masal-masa.jpg and masal-masa-dikey.jpg (only the planks, right to
the edges) and sarmasik.webp (one corner's vine, laid in all four corners of the screen).
usage: python tools/fairy_table.py"""
import cv2, numpy as np
OUT = "public/resimler/"

def stack(im, x0, x1, rows, size):
    """Lays planks (y from, y to, mirrored) under each other, their dark seams melting together."""
    f, parts = 5, []
    for y0, y1, flip in rows:
        p = im[y0 - f:y1 + f, x0:x1].astype(np.float32)
        parts.append(p[:, ::-1] if flip else p)
    H = sum(p.shape[0] - 2 * f for p in parts); out = np.zeros((H + 2 * f, x1 - x0, 3), np.float32); y = 0
    for p in parts:
        a = np.ones((p.shape[0], 1, 1), np.float32)
        if y: a[:2 * f, 0, 0] = np.linspace(0, 1, 2 * f)
        out[y:y + p.shape[0]] = out[y:y + p.shape[0]] * (1 - a) + p * a
        y += p.shape[0] - 2 * f
    w, h = size; s = out[f:-f]
    k = max(w / s.shape[1], h / s.shape[0]); s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    y, x = (s.shape[0] - h) // 2, (s.shape[1] - w) // 2
    return s[y:y + h, x:x + w].clip(0, 255).astype(np.uint8)

tall = cv2.imread("art/masa-masal-dikey.jpg"); wide = cv2.imread("art/masa-masal.jpg")
A, B, C, D = (489, 746), (746, 1003), (1003, 1261), (1261, 1518)
cv2.imwrite(OUT + "masal-masa-dikey.jpg", stack(tall, 48, 1078, [(*C, 1), (*D, 1), (*A, 0), (*B, 0), (*C, 0), (*D, 0), (*A, 1), (*B, 1)], (1080, 1920)), [cv2.IMWRITE_JPEG_QUALITY, 84])
cv2.imwrite(OUT + "masal-masa.jpg", stack(wide, 190, 1810, [(564, 679, 1), (130, 269, 0), (269, 416, 0), (416, 564, 0), (564, 679, 0), (679, 824, 0), (824, 976, 0)], (1920, 1080)), [cv2.IMWRITE_JPEG_QUALITY, 84])

# the vine: what is darker or more colourful than the wood round it
v = cv2.resize(wide[22:432, 18:432], None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC)
lab = cv2.cvtColor(v, cv2.COLOR_BGR2LAB).astype(np.float32)
bg = np.median(lab.reshape(-1, 3), axis=0)  # the wood
d = np.linalg.norm((lab - bg) * [1, 1.6, 1], axis=2)
m = (cv2.GaussianBlur(d, (0, 0), 1) > 42).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
m[352:386, 149:] = 0; m[574:, 74:] = 0; m[574:612, :20] = 0; m[:22, :26] = 0; m[-8:] = 0  # the paper's edge and the seams between the planks
n, lb, st, _ = cv2.connectedComponentsWithStats(m)
main = 1 + int(st[1:, 4].argmax()); x, y, w, h, _ = st[main]
dots = [i for i in range(1, n) if 60 < st[i, 4] < 400 and .6 < st[i, 2] / st[i, 3] < 1.6 and st[i, 0] < 270 and st[i, 1] < 270]
keep = np.isin(lb, [main, *dots]).astype(np.uint8)
n, lb, st, _ = cv2.connectedComponentsWithStats(1 - keep, connectivity=4)
keep |= np.isin(lb, [i for i in range(1, n) if st[i, 4] < 420]).astype(np.uint8)  # pale spots inside leaves
a = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1.1)
cv2.imwrite(OUT + "sarmasik.webp", np.dstack([v, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
