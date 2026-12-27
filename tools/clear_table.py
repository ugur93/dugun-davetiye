"""Clears everything off the table in the two seaside pictures: art/deniz*.jpg → public/resimler/.
The planks run level, so each thing is covered with clean wood from further along the same planks."""
import cv2, numpy as np

def cover(im, shape, dx=0, dy=0, mirror=None, feather=5, above=None):
    """shape: a box (x0, y0, x1, y1) or a list of points; the new picture comes from (x + dx, y + dy),
    or from the other side of the line x = mirror."""
    h, w = im.shape[:2]
    if not isinstance(shape, list):
        x0, y0, x1, y1 = shape; shape = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    m = np.zeros((h, w), np.float32); cv2.fillPoly(m, [np.int32(shape)], 1.0)
    m = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5))), (0, 0), feather, borderType=cv2.BORDER_REPLICATE)[..., None]
    if above: m[above:] = 0  # not over the edge of the table
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    src = cv2.remap(im, (2 * mirror - X) if mirror else X + dx, Y + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return im * (1 - m) + src * m

def even(im, shape, small=(28, 10), big=(260, 22)):
    """takes away patches of light and shade, keeping the grain and the slow change of light"""
    m = np.zeros(im.shape[:2], np.float32); cv2.fillPoly(m, [np.int32(shape)], 1.0)
    def mean(s):
        b = lambda a: cv2.GaussianBlur(a, (0, 0), s[0], sigmaY=s[1])
        return b(im * m[..., None]) / np.maximum(b(m), 1e-3)[..., None]
    gain = np.clip(mean(big) / np.maximum(mean(small), 1), .6, 1.6)
    soft = cv2.GaussianBlur(m, (0, 0), 3)[..., None] * m[..., None]
    return im * (1 + (gain - 1) * soft)

def run(name, steps, areas):
    im = cv2.imread(f"art/{name}.jpg").astype(np.float32)
    for shape, kw in steps: im = cover(im, shape, **kw)
    for shape, kw in areas: im = even(im, shape, **kw)
    cv2.imwrite(f"public/resimler/{name}.jpg", im.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])

at = lambda y0, pts: [(x, y + y0) for x, y in pts]
run("deniz-dikey", [
    ((245, 1105, 330, 1175), dict(dx=200)), ((172, 1177, 264, 1240), dict(dx=260)),
    ((98, 1303, 192, 1394), dict(dx=300)), ((175, 1470, 277, 1552), dict(dx=300)),
    ((798, 1100, 890, 1177), dict(dx=-210)), ((800, 1181, 1100, 1291), dict(dx=-320)), ((800, 1297, 1000, 1335), dict(dx=-320)),
    ((888, 890, 1112, 1140), dict(dx=-15, dy=-188, feather=13, above=1096)), ((855, 1140, 960, 1177), dict(dx=-300)), ((915, 1099, 1085, 1178), dict(dx=-330)),
    (at(900, [(0, 172), (120, 168), (272, 186), (235, 240), (195, 295), (108, 352), (90, 425), (60, 465), (108, 560), (155, 680),
              (172, 780), (190, 868), (236, 868), (236, 980), (240, 1100), (0, 1100)]), dict(dx=330)),
    ((-60, 1108, 290, 1660), dict(dx=330, feather=14)),
], [
    ([(0, 1099), (1095, 1099), (1125, 1125), (1125, 1636), (0, 1636)], {}), ([(0, 1682), (1088, 1682), (1088, 1766), (0, 1766)], {}),
    ([(860, 900), (1125, 900), (1125, 1092), (860, 1092)], dict(small=(22, 12), big=(90, 14))),
])
run("deniz", [
    ((1328, 662, 1412, 721), dict(dx=-210)), ((1340, 725, 1480, 783), dict(dx=-270)),
    ((1412, 482, 1622, 720), dict(dx=200, feather=12, above=673)), ((1380, 698, 1480, 721), dict(dx=-270)), ((1438, 678, 1594, 721), dict(dx=-330)), ((1440, 725, 1615, 783), dict(dx=-380)),
    (at(480, [(1472, 408), (1490, 340), (1580, 306), (1630, 294), (1690, 288), (1728, 342), (1776, 328), (1778, 365), (1804, 412),
              (1755, 440), (1660, 462), (1570, 460), (1500, 450)]), dict(dx=-420)),
    ((620, 672, 697, 722), dict(dx=200)), ((550, 716, 637, 760), dict(dx=250)), ((478, 780, 570, 847), dict(dx=300)), ((530, 868, 630, 934), dict(dx=300)),
    (at(480, [(70, 416), (150, 345), (300, 235), (350, 205), (460, 174), (640, 184), (600, 235), (565, 250), (475, 302), (440, 330),
              (450, 380), (480, 430), (505, 500), (505, 520), (175, 520), (185, 450)]), dict(mirror=990)),
    ((430, 728, 650, 955), dict(dx=300, feather=12)),
    ((205, 995, 535, 1125), dict(dx=345)), ((178, 1005, 208, 1125), dict(dx=-48, feather=2)),
], [
    ([(372, 678), (1610, 678), (1965, 972), (12, 972)], {}), ([(216, 1010), (1720, 1010), (1720, 1082), (216, 1082)], {}),
    ([(1380, 480), (1700, 480), (1700, 671), (1380, 671)], dict(small=(24, 10), big=(110, 12))),
])
