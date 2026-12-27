"""Draws the closed book lying on the table of the room pictures, in their perspective.
usage: python tools/book_on_table.py cover-flat.png   (a straight-on picture of the cover)
Writes public/resimler/kitap-masada*.webp and prints their place in % for src/content.js."""
import sys, cv2, numpy as np
cover = cv2.imread(sys.argv[1]); ch, cw = cover.shape[:2]
W, D, T = .75, 1.0, .05   # width, length, thickness
def render(room, horizon, cx, y_mid, width_px, name, turn=-6, f=1200, dark=.62, sharp=1.5):
    im = cv2.imread(room); H, Wd = im.shape[:2]; cy = H / 2
    th = np.arctan((cy - horizon) / f); c, s = np.cos(th), np.sin(th)
    # camera at height 1 looking down by th; table point (X right, Z away, Y up)
    def proj(X, Z, Y, k=1):
        y, z = Y - 1, Z
        yc = -(y * c + z * s); zc = z * c - y * s
        return np.array([cx + f * X / zc, cy + f * yc / zc])
    phi = th + np.arctan((y_mid - cy) / f); Z0 = 1 / np.tan(phi)
    k = width_px / np.linalg.norm(proj(.5, Z0, 0) - proj(-.5, Z0, 0)) / W
    a = np.radians(turn)
    def P(u, v, h):  # u across, v away from us, h up, in book units
        X = u * np.cos(a) - v * np.sin(a); Z = u * np.sin(a) + v * np.cos(a)
        return proj(X * k, Z0 + Z * k, h * k)
    ss = 2; canvas = np.zeros((H * ss, Wd * ss, 4), np.float32)
    def put(tex, quad):
        h, w = tex.shape[:2]
        M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(quad) * ss)
        t = np.dstack([tex.astype(np.float32), np.full((h, w), 255, np.float32)])
        l = cv2.warpPerspective(t, M, (Wd * ss, H * ss), flags=cv2.INTER_AREA)
        al = l[..., 3:] / 255
        canvas[..., :3] = canvas[..., :3] * (1 - al) + l[..., :3] * 1.0   # premultiplied
        canvas[..., 3:] = canvas[..., 3:] * (1 - al) + l[..., 3:]
    def side(n, dark):  # board, page edges, board
        t = np.zeros((90, n, 3), np.uint8); rng = np.random.default_rng(3)
        t[:] = (28, 34, 78)
        for r in range(12, 78): t[r, 6:-6] = np.array([150, 190, 214]) * (rng.uniform(.68, 1.0))
        return (t * dark).astype(np.uint8)
    x, y = W / 2, D / 2
    # sides: whichever face us (front always)
    front = [P(-x, -y, T), P(x, -y, T), P(x, -y, 0), P(-x, -y, 0)]
    right = [P(x, -y, T), P(x, y, T), P(x, y, 0), P(x, -y, 0)]
    left = [P(-x, y, T), P(-x, -y, T), P(-x, -y, 0), P(-x, y, 0)]
    def area(q): q = np.array(q); return sum(q[i][0] * q[(i + 1) % 4][1] - q[(i + 1) % 4][0] * q[i][1] for i in range(4))
    for q, d in ((right, .6), (left, .45), (front, .8)):
        if area(q) > 0:
            tex = side(1200, d) if q is not left else np.full((90, 1200, 3), (22, 30, 74), np.uint8)
            put(tex, q)
    tex = cover.astype(np.float32)
    # same colours as the real book, which takes its place unnoticed
    put(tex.astype(np.uint8), [P(-x, y, T), P(x, y, T), P(x, -y, T), P(-x, -y, T)])
    book = cv2.resize(canvas, (Wd, H), interpolation=cv2.INTER_AREA)
    # shadow: toward us (the light is behind), and tight round the base
    sh = np.zeros((H, Wd), np.float32)
    cv2.fillConvexPoly(sh, np.int32([P(-x, y, 0), P(x, y, 0), P(x + .05, -y - .13, 0), P(-x - .03, -y - .13, 0)]), 1.)
    sh = cv2.GaussianBlur(sh, (0, 0), width_px / 28) * dark
    t2 = np.zeros((H, Wd), np.float32)
    cv2.fillConvexPoly(t2, np.int32([P(-x, y, 0), P(x, y, 0), P(x, -y - .012, 0), P(-x, -y - .012, 0)]), 1.)
    sh = np.maximum(sh, cv2.GaussianBlur(t2, (0, 0), width_px / 90) * .8)
    al = book[..., 3] / 255; A = al + sh * (1 - al)
    rgb = book[..., :3] + np.array([4, 7, 14]) * (sh * (1 - al))[..., None]
    out = np.dstack([rgb / np.maximum(A, 1e-3)[..., None], A * 255]).clip(0, 255).astype(np.uint8)
    ys, xs = np.where(out[..., 3] > 3); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    # sharper than the picture it lies in: the view comes close to it
    A2 = np.dstack([canvas[..., :3] / np.maximum(canvas[..., 3:] / 255, 1e-3), canvas[..., 3:]])[y0 * ss:y1 * ss, x0 * ss:x1 * ss]
    base = cv2.resize(out[y0:y1, x0:x1], None, fx=ss, fy=ss, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    top = (A2[..., 3:] > 250).astype(np.float32); big = A2 * top + base * (1 - top)
    big = cv2.resize(big, None, fx=sharp / ss, fy=sharp / ss, interpolation=cv2.INTER_AREA)  # much larger than shown, it would look grainy
    cv2.imwrite(f"public/resimler/{name}.webp", big.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
    q = np.array([P(-x, y, T), P(x, y, T), P(x, -y, T), P(-x, -y, T)]); m = q.mean(0)
    print(name, "box", [float(round(v, 2)) for v in (x0 / Wd * 100, y0 / H * 100, (x1 - x0) / Wd * 100, (y1 - y0) / H * 100)], "middle", (m / [Wd, H] * 100).round(1), "corners", (q / [Wd, H] * 100).round(2).tolist())
    a_ = out[..., 3:] / 255.; return (im * (1 - a_) + out[..., :3] * a_).astype(np.uint8)
# a little to the right: its left page opens onto the table beside it
a = render("public/resimler/deniz.jpg", 220, 1130, 822, 335, "kitap-masada", turn=-3, dark=.5)
b = render("public/resimler/deniz-dikey.jpg", 515, 712, 1335, 335, "kitap-masada-dikey", turn=-2, dark=.5, sharp=1.25)
if len(sys.argv) > 2:
    b2 = cv2.resize(b, (633, 1125)); cv2.imwrite(sys.argv[2], np.hstack([a, b2]))
