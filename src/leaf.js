// One sheet of the book turning over: it lifts at its free edge, curls over the spine and falls
// on the other side. The sheet is a chain of narrow strips, each a little more bent than the one
// before, showing copies of the two pages printed on it. It lies over the real book, which
// already shows the new pages below.

// the picture of a page (one canvas): where it is on the page, in px
function pictureOf(page) {
  const cv = page?.querySelector(".pop-canvas");
  if (!cv?.offsetWidth) return null;
  let x = 0, y = 0;
  for (let e = cv; e && e !== page; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return { cv, x, y, w: cv.offsetWidth, h: cv.offsetHeight };
}

// draws the part of the picture that is seen in a strip
function drawSlice(slice, pic, x, w) {
  const { cv } = pic, k = cv.width / pic.w;
  if (!cv.width) return;
  slice.width = Math.ceil(w * k); slice.height = cv.height;
  const g = slice.getContext("2d");
  g.drawImage(cv, (pic.x - x) * k, 0);
  // soft sides, as .pop-canvas has
  const soft = g.createLinearGradient((pic.x - x) * k, 0, (pic.x - x) * k + cv.width, 0);
  [[0, 0], [0.06, 1], [0.94, 1], [1, 0]].forEach(([at, a]) => soft.addColorStop(at, `rgba(0,0,0,${a})`));
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = soft;
  g.fillRect(0, 0, slice.width, slice.height);
}

function div(cls, css) {
  const el = document.createElement("div");
  el.className = cls;
  el.style.cssText = css;
  return el;
}

// a window of width w on the page, from x; `page` may be a side ("left") for an empty sheet.
// type: bound as a "left" or a "right" page, whatever it is in the book
function face(page, W, x, w, type) {
  const el = div("leaf-face", `width:${w}px`);
  let copy;
  if (typeof page === "string") copy = div(`page blank ${page}`, "");
  else {
    copy = page.cloneNode(true);
    if (page.tagName === "IMG") copy.className = ""; // the cover
    copy.classList.remove("pop-on", "pop-keep");
    if (type) {
      copy.classList.remove("left", "right");
      copy.classList.add(type, ...(type === "left" ? ["blank"] : []));
    }
    copy.querySelectorAll(".pop-canvas").forEach((c) => c.remove());
  }
  copy.style.cssText = `max-width:none;position:absolute;inset:auto;top:0;left:${-x}px;width:${W}px;height:100%`;
  el.append(copy);
  let slice = null, pic = null, times = 0;
  const redraw = () => { // a page that has just been turned to gets its size and picture a moment later
    pic ??= typeof page === "string" ? null : pictureOf(page);
    if (!pic || times++ > 8) return;
    if (!slice) {
      slice = document.createElement("canvas");
      slice.className = "leaf-slice";
      slice.style.cssText = `left:${x}px;top:${pic.y}px;width:${w}px;height:${pic.h}px`;
      copy.append(slice);
    }
    drawSlice(slice, pic, x, w);
  };
  redraw();
  return { el, redraw };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2);

/**
 * host: an empty element as large as the open book.
 * hinge: where the sheet is bound, in px from the left. W: width of a page.
 * front: the page on top before the turn; back: the one seen after it ("left": empty).
 * rest: pages that lie still meanwhile, [{ page, x, type }].
 * types: how the two sides of the sheet are bound, { front, back }.
 * follow: called with 0 … 1 as the view should go from the right half to the left one.
 * fade: { page, x, type, at } the same page bound the other way, fading away at the "start" or "end".
 * dir: 1 forward, -1 back (the same movement, backwards).
 * stiff: a board (the cover), which does not bend.
 * swap: shows the new pages in the real book, called once the old ones are copied.
 */
export function turnLeaf({ host, hinge, W, front, back, rest = [], types = {}, follow, fade, dir, ms, stiff, swap, onLate, onDone }) {
  const N = stiff ? 1 : W > 300 ? 14 : 10, sw = W / N;
  const at = (i) => (i === N ? W : Math.round(i * sw)); // whole px, so that no letter is cut in two
  host.replaceChildren();
  host.style.perspectiveOrigin = `${hinge + W / 2}px 45%`;
  host.style.perspective = `${W * 3.6}px`;

  const still = (r) => {
    const f = face(typeof r.page === "string" ? r.page : r.page(), W, 0, W, r.type);
    f.el.style.left = `${r.x}px`;
    return f.el;
  };
  const fading = fade?.at === "start" ? still(fade) : null;
  const parts = []; // what is copied before the swap, and after it
  const before = () => {
    for (const r of rest) parts.push(still(r));
    return (dir > 0 ? front : back)();
  };
  // strips of the old page are made now, while it can still be measured
  const strips = Array.from({ length: N }, (_, i) => ({ i }));
  const make = (side, page) => strips.forEach((s) => {
    const x = at(s.i), w = at(s.i + 1) - x + (s.i < N - 1 ? 1 : 0); // each a hair over the next
    s[side] = side === "front" ? face(page, W, x, w, types.front) : face(page, W, W - x - w, w, types.back);
    s[side].el.classList.add(side);
    s[side].shade = ["a", "b"].map((c) => { const d = div(`leaf-shade ${c}`, ""); s[side].el.append(d); return d; });
  });
  make(dir > 0 ? "front" : "back", before());
  swap();
  make(dir > 0 ? "back" : "front", (dir > 0 ? back : front)());

  const under = div("leaf-cast", `left:${hinge}px;width:${W}px;transform-origin:0 0`);
  const over = div("leaf-cast l", `left:${hinge - W}px;width:${W}px;transform-origin:100% 0`);
  let root = null, parent = null;
  for (const s of strips) {
    s.el = div("leaf-strip", s.i ? `left:${at(s.i) - at(s.i - 1)}px` : `left:${hinge}px`);
    s.el.append(s.front.el, s.back.el);
    parent ? parent.append(s.el) : (root = s.el);
    parent = s.el;
  }
  host.append(...parts, under, ...(rest.length ? [over] : []), root, ...(fading ? [fading] : []));

  const pose = (t) => {
    const e = ease(t);
    if (follow) {
      follow(e);
      host.style.perspectiveOrigin = `${hinge + W / 2 - e * W}px 45%`;
    }
    // the free edge goes first, and is the last to lie down
    const bend = stiff ? 0 : 1.75 * Math.sin(2 * Math.PI * Math.min(1, t * 1.02)) * (t < 0.5 ? 1 : 0.8);
    const angle = (s) => clamp(Math.PI * e + bend * (s ** 1.4 - 0.25), 0, Math.PI);
    let last = 0, x = 0;
    for (const s of strips) {
      const a = angle((s.i + 0.5) / N), p = angle(s.i / N), q = angle((s.i + 1) / N);
      s.el.style.transform = `rotateY(${-(a - last)}rad)`;
      last = a;
      x += Math.cos(a) * sw;
      const dark = [p, q].map((v) => [0.5 * (1 - Math.cos(Math.min(v, Math.PI / 2))) ** 1.15, 0.42 * (1 - Math.abs(Math.cos(Math.max(v, Math.PI / 2)))) ** 0.9]);
      s.front.shade[0].style.opacity = dark[0][0]; s.front.shade[1].style.opacity = dark[1][0];
      s.back.shade[0].style.opacity = dark[1][1]; s.back.shade[1].style.opacity = dark[0][1]; // seen from behind
    }
    const lift = Math.sin(Math.PI * e);
    under.style.transform = `scaleX(${clamp(x / W + 0.16 * lift, 0.05, 1)})`;
    under.style.opacity = lift * 0.9;
    over.style.transform = `scaleX(${clamp(-x / W + 0.16 * lift, 0.02, 1)})`;
    over.style.opacity = x < W * 0.3 ? lift * 0.9 : 0;
  };

  let raf = 0, t0 = 0, late = false, ended = false;
  const end = (cut) => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    if (!late) onLate?.();
    follow?.(0);
    if (fade?.at === "end" && !cut) {
      const f = still(fade);
      host.replaceChildren(f);
      void f.offsetWidth;
      f.classList.add("leaf-fade");
      setTimeout(() => f.remove(), 450);
    } else host.replaceChildren();
    onDone?.();
  };
  const fresh = dir > 0 ? "back" : "front"; // its picture may be drawn only once the page is shown
  const step = (now) => {
    t0 ||= now;
    const u = Math.min(1, (now - t0) / ms);
    if (u < 0.5) strips.forEach((s) => s[fresh].redraw());
    pose(dir > 0 ? u : 1 - u);
    if (fading) fading.style.opacity = Math.max(0, 1 - u / 0.14); // gone before the sheet has really lifted
    if (u > (follow ? 2 : 0.8) && !late) { late = true; onLate?.(); }
    if (u >= 1) return end();
    raf = requestAnimationFrame(step);
  };
  pose(dir > 0 ? 0 : 1);
  raf = requestAnimationFrame(step);
  return () => end(true);
}
