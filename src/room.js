import { WEDDING } from "./content.js";

// the room picture (portrait on phones), or null when there is none
export const isTall = () => matchMedia("(max-aspect-ratio: 1/1)").matches;
export function pickRoom() {
  const r = WEDDING.room;
  return (r && ((isTall() && r.tall) || r.wide)) || null;
}

// The transform that lays the real closed book exactly over the painted one on the
// table, once the camera has glided to it. `stage` holds the book, untransformed.
export function overPaintedBook(stage) {
  const room = pickRoom();
  const cover = stage.querySelector(".cover-front");
  const tilt = stage.querySelector(".tilt");
  if (!room || !cover?.offsetWidth) return null;
  const keep = [stage.style.transition, stage.style.transform];
  stage.style.transition = "none";
  stage.style.transform = "none";
  const s = stage.getBoundingClientRect(), c = cover.getBoundingClientRect();
  const turn = new DOMMatrix(getComputedStyle(tilt).transform);
  [stage.style.transition, stage.style.transform] = keep;
  // measured from the middle of the stage, where its transform starts
  const ox = s.left + s.width / 2, oy = s.top + s.height / 2;
  const cx = c.left + c.width / 2 - ox, cy = c.top + c.height / 2 - oy;
  const { a: big } = new DOMMatrix(getComputedStyle(stage.querySelector(".book")).transform); // closed, it is drawn larger
  const w = (cover.offsetWidth / 2) * big, h = (cover.offsetHeight / 2) * big;
  const from = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [cx + turn.a * x + turn.c * y, cy + turn.b * x + turn.d * y]);
  const W = Math.max(innerWidth, innerHeight * room.ar), H = W / room.ar;
  const to = room.book.corners.map(([x, y]) => [
    innerWidth / 2 + ((x - room.focus[0]) / 100) * W * room.zoom - ox,
    innerHeight / 2 + ((y - room.focus[1]) / 100) * H * room.zoom - oy,
  ]);
  // the 8 numbers of the perspective map from → to (Gaussian elimination)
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
  const [a, b, tx, d, e, ty, g, j] = m.map((r, i) => r[8] / r[i]);
  return `matrix3d(${[a, d, 0, g, b, e, 0, j, 0, 0, 1, 0, tx, ty, 0, 1].map((n) => +n.toFixed(8)).join(",")})`;
}
