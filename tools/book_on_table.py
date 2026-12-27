"""Draws the closed book lying on the fairy-tale table, seen from straight above.
usage: python tools/book_on_table.py   (public/resimler/kapak-duz.webp is the cover, straight on)
Writes public/resimler/kitap-masada*.webp and prints their place in % for src/content.js."""
import cv2, numpy as np
cover = cv2.imread("public/resimler/kapak-duz.webp"); ch, cw = cover.shape[:2]
PLATE = (.201, .366, .799, .706)  # the picture on the cover: left, top, right, bottom

# spine: where the book's back lies (% of the picture), middle: its height; width: the cover's, %
def draw(name, size, spine, middle, width, turn, sharp=1.5):
    W, H = size; w = width / 100 * W; h = w * ch / cw
    a = np.radians(turn); c, s = np.cos(a), np.sin(a)
    O = np.array([spine / 100 * W, middle / 100 * H])
    P = lambda x, y: O + [x * c - y * s, x * s + y * c]
    k = sharp; pad = w * .16
    q = np.array([P(0, -h / 2), P(w, -h / 2), P(w, h / 2), P(0, h / 2)])
    lo, hi = np.floor(q.min(0) - pad), np.ceil(q.max(0) + pad); bw, bh = ((hi - lo) * k).astype(int)
    pts = lambda *p: np.float32([(P(*v) - lo) * k for v in p])
    def rounded(x0, y0, x1, y1, r):  # square at the spine, round at the open side
        arc = lambda cx, cy, f: [(cx + r * np.cos(t), cy + r * np.sin(t)) for t in np.radians(np.linspace(f, f + 90, 9))]
        return pts((x0, y0), *arc(x1 - r, y0 + r, -90), *arc(x1 - r, y1 - r, 0), (x0, y1))
    def fill(poly, blur=0):
        m = np.zeros((bh, bw), np.uint8); cv2.fillPoly(m, [np.int32(poly * 16)], 255, cv2.LINE_AA, 4)
        m = m.astype(np.float32) / 255; return cv2.GaussianBlur(m, (0, 0), blur * k) if blur else m
    rgb = np.zeros((bh, bw, 3), np.float32); al = np.zeros((bh, bw, 1), np.float32)
    def put(colour, m):
        nonlocal rgb, al
        m = m[..., None]; rgb = rgb * (1 - m) + np.asarray(colour, np.float32) * m; al = al * (1 - m) + m
    r, e = w * .02, w * .006
    # warm brown shadows, as painted
    put((14, 32, 62), fill(rounded(0, -h / 2 + w * .02, w + w * .03, h / 2 + w * .07, r), w * .035) * .55)
    put((14, 32, 62), fill(rounded(-e, -h / 2, w + e, h / 2 + w * .035, r), w * .009) * .6)
    # the lower board, the pages and the ink line round the cover
    put((12, 20, 40), fill(rounded(-e, -h / 2 - e, w + e, h / 2 + w * .026, r)))
    put((140, 186, 212), fill(rounded(w * .01, 0, w - w * .006, h / 2 + w * .016, r)))
    for i in (.006, .011): put((60, 96, 130), fill(pts((w * .02, h / 2 + w * i), (w * .98, h / 2 + w * i), (w * .98, h / 2 + w * (i + .0015)), (w * .02, h / 2 + w * (i + .0015)))) * .7)
    put((12, 20, 40), fill(rounded(-e, -h / 2 - e, w + e, h / 2 + e, r)))
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [cw, 0], [cw, ch], [0, ch]]), pts((0, -h / 2), (w, -h / 2), (w, h / 2), (0, h / 2)))
    f = min(1, w * k / cw); src = cv2.GaussianBlur(cover, (0, 0), max(.01, .35 / f)) if f < .7 else cover
    put(cv2.warpPerspective(src, M, (bw, bh), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), fill(rounded(0, -h / 2, w, h / 2, r)))
    out = np.dstack([rgb / np.maximum(al, 1e-3), al * 255]).clip(0, 255).astype(np.uint8)
    cv2.imwrite(f"public/resimler/{name}.webp", out, [cv2.IMWRITE_WEBP_QUALITY, 88])
    pct = lambda p, o, z: (100 * (np.asarray(p) - o) / z).round(2).tolist()
    x0, y0, x1, y1 = PLATE
    pl = [P(x * w, (y - .5) * h) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    print(name, "box:", pct(lo, 0, [W, H]) + pct(hi - lo, 0, [W, H]), "plate:", [pct(p, lo, hi - lo) for p in pl], "corners:", [pct(p, 0, [W, H]) for p in q])

draw("kitap-masada", (1920, 1080), 50, 47, 19.6, -2.5)
draw("kitap-masada-dikey", (1080, 1920), 50, 47, 38, -2.5)
