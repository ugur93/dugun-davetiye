"""The painted table: art/masa-koyu*.jpg (dark wood in candlelight), cut to size without its
paper edges -> public/resimler/masal-masa.jpg, masal-masa-dikey.jpg.
The vine in the corners of the screen comes from the earlier, light table (art/masa-masal.jpg),
brightened to show on dark wood -> sarmasik.webp.   usage: python tools/fairy_table.py"""
import cv2, numpy as np
OUT = "public/resimler/"

def table(src, name, size):
    im = cv2.imread(f"art/{src}.jpg"); H, W = im.shape[:2]; c = .012
    im = im[round(H * c):round(H * (1 - c)), round(W * c):round(W * (1 - c))]
    cv2.imwrite(OUT + name + ".jpg", cv2.resize(im, size, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 86])
table("masa-koyu", "masal-masa", (1920, 1080)); table("masa-koyu-dikey", "masal-masa-dikey", (1080, 1920))

wide = cv2.imread("art/masa-masal.jpg")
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
v = np.clip(v.astype(np.float32) * [.95, 1.02, 1.04] + [4, 6, 8], 0, 225)
cv2.imwrite(OUT + "sarmasik.webp", np.dstack([v, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
