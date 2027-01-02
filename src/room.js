import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { WEDDING } from "./content.js";

// the picture of the place (portrait on phones), or null when there is none
export const isTall = () => matchMedia("(max-aspect-ratio: 1/1)").matches;
export function pickRoom() {
  const r = WEDDING.room;
  return (r && ((isTall() && r.tall) || r.wide)) || null;
}

// How the picture is shown once the camera has glided to the book: near enough for the
// open book to fill the screen, never past the picture's edges. All in px / %.
export function viewOf(room) {
  const W = Math.max(innerWidth, innerHeight * room.ar), H = W / room.ar;
  const [a, b, c, d] = room.book.corners;
  const spread = (2 * (c[0] - d[0]) * W) / 100; // the open book, along its near edge
  const zoom = Math.max(1, Math.min(room.zoom, (innerWidth * 0.95) / spread));
  const inside = (f, screen, size) => { const m = (50 * screen) / (size * zoom); return Math.min(100 - m, Math.max(m, f)); };
  return { W, H, zoom, focus: [inside(room.focus[0], innerWidth, W), inside(room.focus[1], innerHeight, H)] };
}

// the picture for this screen; again when the screen is turned or resized
export function useRoom() {
  const [state, set] = useState(() => { const room = pickRoom(); return { room, view: room && viewOf(room) }; });
  useEffect(() => {
    const on = () => { const room = pickRoom(); set({ room, view: room && viewOf(room) }); };
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return state;
}

// ---- perspective maps, as 3×3 matrices [a b c d e f g h 1] ----
// the map that takes four points to four others (Gaussian elimination)
function mapOf(from, to) {
  const m = from.flatMap(([x, y], i) => {
    const [u, v] = to[i];
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]];
  });
  for (let i = 0; i < 8; i++) {
    const p = m.slice(i).reduce((b, r, k) => (Math.abs(r[i]) > Math.abs(m[b][i]) ? i + k : b), i);
    [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < 8; r++) {
      if (r === i) continue;
      const f = m[r][i] / m[i][i];
      for (let k = i; k < 9; k++) m[r][k] -= f * m[i][k];
    }
  }
  return [...m.map((r, i) => r[8] / r[i]), 1];
}
const at = (m, [x, y]) => {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
};
const css = (m) => {
  const [a, b, c, d, e, f, g, h] = m.map((n) => +n.toFixed(9));
  return !g && !h ? `matrix(${a},${d},${b},${e},${c},${f})` : `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
};

/**
 * The camera. The open book lies on the table of the picture and never moves on it:
 * the book and the table always get the same movement, as when we lean over the table
 * to read a page and sit back again.
 * focusRef: the book's element, untransformed in the middle of the stage.
 * page: "start" (the closed book up close), null (sitting back, the whole open book on the
 * table) or { s, dy, side } to read.
 */
// while a page turns over on a phone, the view follows it: 0 the right half … 1 the left one
export const camera = { follow: () => {} };

export function useCamera(focusRef, page, ms, solo) {
  const last = useRef({});
  const now = useRef(null); // where the open book's corners are on screen
  const raf = useRef(0);
  const key = page?.s ? `${page.s},${page.dy},${page.side}` : page || "table";
  const [size, setSize] = useState(0);
  useEffect(() => {
    const on = () => { now.current = null; setSize((n) => n + 1); };
    addEventListener("resize", on);
    // Safari may change the book's size later than it tells about it
    let was = 0;
    const ro = new ResizeObserver(() => {
      const w = focusRef.current?.offsetWidth ?? 0;
      if (was && w && w !== was) on();
      was = w || was;
    });
    if (focusRef.current) ro.observe(focusRef.current);
    return () => { removeEventListener("resize", on); ro.disconnect(); };
  }, []);
  useLayoutEffect(() => {
    const el = focusRef.current, tables = document.querySelectorAll(".camera"); // the wood, and the painted book on it
    const room = pickRoom();
    const w = el?.offsetWidth, h = el?.offsetHeight;
    if (!w || !room) return;
    el.style.setProperty("--cover", w / 2 / 700); // .flat-cover
    const st = el.parentElement.getBoundingClientRect(); // the stage itself never moves
    const ox = st.left + st.width / 2, oy = st.top + st.height / 2;
    const { W, H, zoom, focus } = viewOf(room);
    const cover = [[0, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [0, h / 2]];
    const lying = mapOf(cover, room.book.corners.map(([x, y]) => [
      innerWidth / 2 + ((x - focus[0]) / 100) * W * zoom - ox,
      innerHeight / 2 + ((y - focus[1]) / 100) * H * zoom - oy,
    ]));
    const book = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const onTable = book.map((p) => at(lying, p));
    // the start: the closed book in the middle, a little up to leave room for the button
    const corners = cover.map((p) => at(lying, p));
    const mid = [0, 1].map((i) => corners.reduce((n, p) => n + p[i], 0) / 4);
    const near = Math.max(1, Math.min((innerWidth * 0.66) / (corners[2][0] - corners[3][0]), (innerHeight * 0.58) / (corners[3][1] - corners[0][1])));
    // never past the picture's edges
    const edge = (i, screen, size, o) => {
      const first = (screen / 2 - ((i ? focus[1] : focus[0]) / 100) * size * zoom - o); // the picture's edge now
      const lo = screen - o - near * (first + size * zoom), hi = -o - near * first;
      return Math.min(hi, Math.max(lo, (i ? innerHeight * 0.47 : innerWidth / 2) - o - near * mid[i]));
    };
    const slide = [edge(0, innerWidth, W, ox), edge(1, innerHeight, H, oy)];
    const start = onTable.map((p) => p.map((v, i) => near * v + slide[i]));
    const to = page === "start" ? start : page ? book.map(([x, y]) => [page.s * (x + (page.side ? -w / 4 : w / 4)), page.s * y + page.dy]) : onTable;
    const show = (q) => {
      now.current = q;
      el.style.transform = css(mapOf(book, q));
      const move = q === onTable ? "none" : css(mapOf(onTable, q));
      for (const table of tables) {
        table.style.transformOrigin = `${ox}px ${oy}px`;
        table.style.transform = move;
      }
    };
    // solo: the left page has moved to the right half of the book (Book.jsx). When that
    // begins or ends, the view moves along, so that the page stays where it is on screen.
    const old = last.current;
    last.current = { solo: !!solo, page0: solo ? solo.side === 0 : page?.side === 0 };
    if (now.current && !!solo !== !!old.solo && old.page0) {
      const m = mapOf(book, now.current), dx = solo ? -w / 2 : w / 2;
      now.current = book.map(([x, y]) => at(m, [x + dx, y]));
    }
    if (page?.s) {
      const [right, left] = [-w / 4, w / 4].map((dx) => book.map(([x, y]) => [page.s * (x + dx), page.s * y + page.dy]));
      camera.follow = (k) => {
        cancelAnimationFrame(raf.current);
        el.style.transform = css(mapOf(book, right.map((p, i) => [p[0] + (left[i][0] - p[0]) * k, p[1]])));
      };
    }
    cancelAnimationFrame(raf.current);
    const from = now.current;
    if (!from || !ms || matchMedia("(prefers-reduced-motion: reduce)").matches) return show(to);
    const t0 = performance.now();
    const step = (t) => {
      const u = Math.min(1, Math.max(0, (t - t0) / ms)), k = u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
      show(u === 1 ? to : from.map((p, i) => p.map((v, j) => v + (to[i][j] - v) * k)));
      if (u < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [key, size, !!solo]);
  useLayoutEffect(() => { if (solo) last.current.page0 = solo.side === 0; }, [solo?.side]);
}
