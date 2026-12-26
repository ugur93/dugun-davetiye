import { useEffect, useMemo, useRef } from "react";
import { load, silhouette } from "./PopUp.jsx";
import { TILT } from "../tilt.js";
import { lanternChime } from "../sound.js";
import { drawAlive, forget } from "../alive.js";

// A whole pop-up scene: a ground, a back panel, trees and houses, the people and
// a front strip of flowers, each a paper layer on a hinge in the page. While the
// page is being read (it has the class .pop-on) the layers stand up one after the
// other, back to front, and the birds fly in; they stay up while you read on, and
// fold flat when you turn back past them.
// Seen from above and in front, like a reader bent over the book; tilting the
// phone moves the eye (TILT), otherwise the view stays still. While the page is read
// some parts live a little: plants sway in the breeze (sway), boats bob (bob), water
// shimmers (ripple: the rows of the picture, from the top, that are water), bands of
// sea waves slide to and fro and heave (slide, at speed). Clouds drift slowly in
// front of the back panel, and drift in once it stands. A frog hops now and then
// (hop: how high), fish leap out of the sea in an arc (leap: how high, every: seconds
// between leaps, dir: which way they swim), seen only above the page; butterflies
// (birds with kind "butterfly") flutter about.
// People breathe (breathe) and lean a little from side to side (lean); their hair, sleeves
// and hems move in the breeze (alive, see alive.js); candles and windows glow (glow).
// Drawn on a canvas, row by row, because CSS 3D in the book is blurry.
// The scenes are in src/dioramas.js.

// a picture, tried again (twice, a moment later) if the phone's connection drops it
const loadRetry = (src, tries = 3) =>
  load(src).catch((e) => (tries > 1 ? new Promise((r) => setTimeout(r, 1000)).then(() => loadRetry(src.split("?")[0] + "?r=" + tries, tries - 1)) : Promise.reject(e)));
// scenes load in turn, so the first page's pictures are not held up by the last's
let queue = Promise.resolve();
const enqueue = (job) => { const p = queue.then(job); queue = p.catch(() => {}); return p; };

// each standing picture as a piece of card: its thickness shows as a darker sliver
// just under its edges, it is a little shaded toward the fold and lit on top. Made
// once, at most 800 px wide (it replaces the picture, so no more memory than before).
function paperCard(img, edge = 1, haze = 0, dusk = 0) {
  const k = Math.min(1, 800 / img.naturalWidth);
  const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
  const r = Math.max(1.5, (w / 110) * edge); // how thick the card looks (edge: less for lacy pieces)
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  // the card's cut edge: the outline drawn a few times, a little lower each time
  for (let i = 1; i <= 4; i++) g.drawImage(img, (r * 0.35 * i) / 4, (r * i) / 4, w, h);
  g.globalCompositeOperation = "source-in";
  const side = g.createLinearGradient(0, 0, 0, h);
  side.addColorStop(0, "#d9c7a2");
  side.addColorStop(1, "#8c7350");
  g.fillStyle = side;
  g.fillRect(0, 0, w, h);
  // a pale rim where the light catches the top edge
  g.globalCompositeOperation = "destination-over";
  g.drawImage(img, -r * 0.15, -r * 0.35, w, h);
  g.globalCompositeOperation = "source-over";
  g.drawImage(img, 0, 0, w, h);
  // shade toward the fold and the sides, light on top
  g.globalCompositeOperation = "source-atop";
  const gr = g.createLinearGradient(0, h, 0, 0);
  gr.addColorStop(0, "rgba(50, 28, 10, .45)");
  gr.addColorStop(0.35, "rgba(50, 28, 10, 0)");
  gr.addColorStop(0.7, "rgba(255, 246, 225, 0)");
  gr.addColorStop(1, "rgba(255, 246, 225, .22)");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  const sd = g.createLinearGradient(0, 0, w, 0);
  sd.addColorStop(0, "rgba(255, 246, 225, .10)");
  sd.addColorStop(0.5, "rgba(0, 0, 0, 0)");
  sd.addColorStop(1, "rgba(50, 28, 10, .16)"); // the light comes from the left
  g.fillStyle = sd;
  g.fillRect(0, 0, w, h);
  if (dusk > 0) { // evening: everything a little blue and violet
    g.fillStyle = `rgba(52, 44, 104, ${dusk})`;
    g.fillRect(0, 0, w, h);
  }
  // farther pieces are paler, like hills in the distance, so the near ones stand out
  if (haze > 0) {
    g.fillStyle = `rgba(246, 233, 205, ${haze})`;
    g.fillRect(0, 0, w, h);
  }
  return c;
}

const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeOutBack = (t) => { const c = 1.5; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t;
const RAD = Math.PI / 180;

// the reader's eye and where they look
const EYE = [0, 0.68, 1.42], AT = [0, 0.22, -0.05];
const F = (() => {
  const v = [AT[0] - EYE[0], AT[1] - EYE[1], AT[2] - EYE[2]];
  const n = Math.hypot(...v);
  return [0, v[1] / n, v[2] / n];
})();
const U = [0, -F[2], F[1]]; // up on the screen; right is +x
const LIGHT = [0.22, 0.32]; // a shadow moves this far sideways / back per unit of height

// world point → screen units (before fitting), seen from eye e
function project(x, y, z, e) {
  const vx = x - e[0], vy = y - e[1], vz = z - e[2];
  const d = vy * F[1] + vz * F[2];
  return { x: vx / d, y: -(vy * U[1] + vz * U[2]) / d, d };
}

const sizeOf = (l) => {
  const [pw, ph] = l.size;
  const w = l.w ?? (l.h * pw) / ph;
  const h = l.h && l.w ? l.h : l.h ?? (l.w * ph) / pw;
  return { w, h };
};

const DRIFT = 0.03; // how far a cloud drifts either way

// a point of a layer, t up the picture from its hinge, at angle a (radians)
const onLayer = (l, t, a) => [t * Math.sin(a), l.d + t * Math.cos(a)];

// the screen box around the standing layers and the birds, so the canvas can be
// fitted to it
function bounds(scene) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const add = (p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); };
  for (const l of scene.layers) {
    const { w, h } = sizeOf(l);
    const a = (l.a ?? 90) * RAD, cx = l.x ?? 0;
    for (const t of [0, h + (l.leap ?? 0) + (l.hop ?? 0)]) {
      const [y, z] = onLayer(l, t, a);
      add(project(cx - w / 2, y, z, EYE));
      add(project(cx + w / 2, y, z, EYE));
    }
  }
  for (const b of scene.birds ?? []) { // where they fly, bobbing a little (butterflies: more)
    const h = (b.w * b.size[1]) / b.size[0];
    const mx = b.kind === "butterfly" ? 0.075 : 0, my = b.kind === "butterfly" ? 0.04 : 0.015;
    add(project(b.x - b.w / 2 - mx, b.y + h / 2 + my, b.z, EYE));
    add(project(b.x + b.w / 2 + mx, b.y - h / 2 - my, b.z, EYE));
  }
  for (const c of scene.clouds ?? []) { // where they drift
    const h = (c.w * c.size[1]) / c.size[0];
    add(project(c.x - c.w / 2 - DRIFT, c.y + h / 2 + 0.01, c.z, EYE));
    add(project(c.x + c.w / 2 + DRIFT, c.y - h / 2 - 0.01, c.z, EYE));
  }
  for (const s of scene.lights ?? []) for (const [x, y, z] of [s.from, s.to]) add(project(x * 1.03, y + 0.02, z, EYE));
  const px = (x1 - x0) * 0.02, py = (y1 - y0) * 0.01;
  return { x0: x0 - px, x1: x1 + px, y0: y0 - py, y1: y1 + py };
}

export default function Diorama({ scene, onError }) {
  const canvas = useRef(null);
  const failed = useRef(onError);
  failed.current = onError;
  const box = useMemo(() => bounds(scene), [scene]);
  const ratio = (box.x1 - box.x0) / (box.y1 - box.y0);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv.getContext("2d");
    const base = import.meta.env.BASE_URL;
    const still = { from: 0, to: 0, t0: 0, dur: 1 };
    let layers = scene.layers.map((l) => ({ ...l, ...sizeOf(l), anim: { ...still } }));
    let birds = (scene.birds ?? []).map((b) => ({ ...b, h: (b.w * b.size[1]) / b.size[0], anim: { ...still } }));
    let clouds = (scene.clouds ?? []).map((c) => ({ ...c, anim: { ...still } }));
    let lit = 0; // when the lanterns start to light, one after the other
    let ready = false, active = false, raf = 0, scale = 0, dead = false;

    const value = (a, now, ease) => {
      const t = Math.min(1, Math.max(0, (now - a.t0) / a.dur));
      return a.from + (a.to - a.from) * (a.to > a.from ? ease(t) : easeIn(t));
    };
    const moving = (now) => [...layers, ...birds, ...clouds].some((l) => now < l.anim.t0 + l.anim.dur);

    // the layer's picture with its hair and hems moving, redrawn about 30 times a second
    const alive = (l, now) => {
      if (l.movedAt && now - l.movedAt < 30) return true;
      l.movedAt = now;
      const k = Math.min(1, Math.max(0.4, Math.ceil(((l.w * cv.width) / (box.x1 - box.x0) / l.img.width) * 10) / 10)); // no more pixels than are seen
      const w = Math.round(l.img.width * k);
      if (l.moved.width !== w) { l.moved.width = w; l.moved.height = Math.round(l.img.height * k); }
      if (drawAlive(l.moved, l.img, l.alive, now / 1000)) return true;
      l.moved = null; // not possible here: the picture stays still
      return false;
    };

    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!cv.offsetWidth || !r.width) return false;
      const want = Math.min(3, Math.max(1, (r.width / cv.offsetWidth) * (devicePixelRatio || 1)));
      if (scale && Math.abs(want / scale - 1) < 0.2) return false;
      scale = want;
      cv.width = Math.round(cv.offsetWidth * scale);
      cv.height = Math.round(cv.offsetHeight * scale);
      return true;
    };

    const draw = (now) => {
      const W = cv.width, H = cv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (!ready || !W) return;
      const k = W / (box.x1 - box.x0);
      // tilting the phone moves the eye (and what it looks at) sideways and up; the
      // middle of the scene stays put, so the back slides one way, the front the other
      const sx = TILT.x * 0.36, sy = -TILT.y * 0.15;
      const mid = project(0, 0.2, 0, EYE), moved = project(-sx, 0.2 - sy, 0, EYE);
      const ox = mid.x - moved.x, oy = mid.y - moved.y;
      const screen = (x, y, z) => {
        const p = project(x - sx, y - sy, z, EYE);
        return { x: (p.x + ox - box.x0) * k, y: (p.y + oy - box.y0) * k, d: p.d };
      };

      // how far a row of a picture moves sideways (and the whole layer up) just now:
      // r runs from 0 at the top of the picture to 1 at its hinge
      const s = now / 1000;
      const live = (l, r) => {
        const up = 1 - r, ph = (l.x ?? 0) * 7;
        let dx = 0;
        if (l.sway) dx += l.sway * up * up * (Math.sin(s * 1.3 + ph) + 0.4 * Math.sin(s * 2.9 + ph * 0.5));
        if (l.lean) dx += l.lean * up * Math.sin(s * 0.9 + ph);
        if (l.bob) dx += l.bob * 0.6 * up * Math.sin(s * 1.1 + 1.2);
        if (l.slide) dx += l.slide * Math.sin(s * l.speed + l.d * 40);
        if (l.ripple) {
          const [r0, r1] = l.ripple;
          if (r > r0 && r < r1) {
            const edge = Math.min(1, (r - r0) / 0.06, (r1 - r) / 0.06);
            dx += 0.003 * edge * (0.4 + 0.6 * (r - r0) / (r1 - r0)) * Math.sin(s * 1.7 - r * 55);
          }
        }
        return dx;
      };

      // a picture standing on its hinge, row by row; shadow: flattened onto the page
      const paint = (l, img, a, shadow, p) => {
        const nw = img.width, nh = img.height;
        const cx = l.x ?? 0;
        const go = !reduce && active && p > 0.98;
        let lift = !go ? 0 : l.bob ? l.bob * (0.5 + 0.5 * Math.sin(s * 1.1))
          : l.slide ? l.slide * 0.25 * (1 + Math.sin(s * l.speed * 1.6 + l.d * 25)) : 0;
        const breath = go && l.breathe ? 1 + l.breathe * Math.sin(s * 1.5 + (l.x ?? 0) * 9) : 1;
        let swim = 0;
        if (l.hop && go) { // a quick hop every few seconds
          const v = ((s + (l.x ?? 0) * 3) % 4.2) / 0.45;
          if (v < 1) lift = l.hop * Math.sin(Math.PI * v);
        }
        if (l.leap) { // out of the water in an arc, back in, then a while under
          if (!go) return;
          const u = ((s + (l.delay ?? 0)) % (l.every ?? 6)) / 1.3;
          if (u > 1) return;
          lift = -l.h + (l.h + l.leap) * Math.sin(Math.PI * u);
          swim = (l.dir ?? 1) * 0.08 * (u - 0.5);
        }
        const at = (r) => {
          const t = ((nh - r) / nh) * l.h * breath + lift;
          let [y, z] = onLayer(l, t, a);
          const wy = y;
          let x = cx + swim + (go ? live(l, r / nh) : 0);
          if (shadow) { x += y * LIGHT[0]; z -= y * LIGHT[1]; y = 0; }
          const p = screen(x - l.w / 2, y, z), q = screen(x + l.w / 2, y, z);
          return { y: p.y, x0: p.x, x1: q.x, wy };
        };
        const first = at(0), last = at(nh);
        const rows = Math.max(1, Math.min(nh, Math.round(Math.abs(last.y - first.y) / 2.5)));
        let prev = first;
        for (let i = 0; i < rows; i++) {
          const r0 = (i * nh) / rows, r1 = ((i + 1) * nh) / rows;
          const next = at(r1);
          const mid = at((r0 + r1) / 2);
          if (l.leap && mid.wy < 0) { prev = next; continue; } // still under the water
          let y0 = Math.min(prev.y, next.y), dh = Math.abs(next.y - prev.y) + 0.8;
          if (img === l.shadow) { // see-through: rows must not overlap, or stripes show
            const y1 = Math.round(Math.max(prev.y, next.y));
            y0 = Math.round(y0);
            dh = y1 - y0;
            if (!dh) { prev = next; continue; }
          }
          ctx.drawImage(img, 0, r0, nw, r1 - r0, mid.x0, y0, mid.x1 - mid.x0, dh);
          prev = next;
        }
      };

      // clouds: in front of the back panel, behind the rest
      const sky = () => {
        for (const [i, c] of clouds.entries()) {
          const q = value(c.anim, now, easeOut);
          if (q <= 0.001) continue;
          const x = c.x + (c.from ?? 1) * 0.12 * (1 - q) + (reduce ? 0 : Math.sin(s * 0.13 + i * 2.3) * DRIFT);
          const y = c.y + (reduce ? 0 : Math.sin(s * 0.21 + i) * 0.006);
          const m = screen(x, y, c.z), e = screen(x + c.w / 2, y, c.z);
          const w = (e.x - m.x) * 2, h = (w * c.size[1]) / c.size[0];
          ctx.globalAlpha = Math.min(1, q * 1.5) * (c.alpha ?? 0.95);
          ctx.drawImage(c.img, m.x - w / 2, m.y - h / 2, w, h);
          ctx.globalAlpha = 1;
        }
      };

      // paper lanterns on strings; each warms up in its turn, from the outside in
      const lanterns = (after) => {
        let k = 0;
        const total = scene.lights.reduce((a, b) => a + b.n, 0);
        for (const [si, st] of scene.lights.entries()) {
          if (st.after !== after) { k += st.n; continue; }
          const at = (u) => {
            const [a, b] = [st.from, st.to];
            const sw = reduce ? 0 : Math.sin(s * 0.9 + u * 2 + si) * 0.004;
            return screen(a[0] + (b[0] - a[0]) * u + sw, a[1] + (b[1] - a[1]) * u - st.sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u);
          };
          ctx.beginPath();
          for (let i = 0; i <= 16; i++) { const p = at(i / 16); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
          ctx.strokeStyle = "#4a3222";
          ctx.lineWidth = Math.max(1, W / 520);
          ctx.stroke();
          for (let i = 0; i < st.n; i++, k++) {
            const p = at((i + 0.5) / st.n);
            const turn = 2 * Math.min(k, total - 1 - k); // from both ends, toward the middle
            const on = lit ? Math.min(1, Math.max(0, (now - lit - turn * 330) / 600)) : 0;
            const glow = on * (reduce ? 1 : 0.9 + 0.1 * Math.sin(s * 2.3 + k * 1.7));
            const r = W / 62, y = p.y + r * 1.3;
            if (glow > 0) {
              const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, r * 4.6);
              g.addColorStop(0, `rgba(255, 196, 92, ${0.95 * glow})`);
              g.addColorStop(0.35, `rgba(255, 170, 70, ${0.42 * glow})`);
              g.addColorStop(1, "rgba(255, 160, 60, 0)");
              ctx.fillStyle = g;
              ctx.fillRect(p.x - r * 5, y - r * 5, r * 10, r * 10);
            }
            const mix = (a, b) => Math.round(a + (b - a) * glow);
            ctx.beginPath();
            ctx.ellipse(p.x, y, r * 0.86, r, 0, 0, 7);
            ctx.fillStyle = `rgb(${mix(196, 255)}, ${mix(168, 222)}, ${mix(140, 138)})`;
            ctx.fill();
            ctx.strokeStyle = glow > 0.5 ? "#b5672a" : "#5f4632";
            ctx.lineWidth = Math.max(0.8, W / 700);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(p.x, y, r * 0.38, r, 0, 0, 7);
            ctx.stroke();
            ctx.fillStyle = "#6b4a2e";
            ctx.fillRect(p.x - r * 0.34, y - r * 1.16, r * 0.68, r * 0.24);
            ctx.fillRect(p.x - r * 0.34, y + r * 0.92, r * 0.68, r * 0.24);
          }
        }
      };

      // candle flames and lit windows: a soft light that flickers. [x, y, radius] in the picture
      const glows = (l, a) => {
        for (const [i, [fx, fy, r]] of l.glow.entries()) {
          const [y, z] = onLayer(l, (1 - fy) * l.h, a);
          const c = screen((l.x ?? 0) + (fx - 0.5) * l.w, y, z), R = r * k / c.d;
          const f = reduce ? 0.8 : 0.72 + 0.16 * Math.sin(s * 5.3 + i * 2.1) + 0.12 * Math.sin(s * 9.7 + i * 4.3);
          const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
          g.addColorStop(0, `rgba(255, 224, 140, ${0.75 * f})`);
          g.addColorStop(0.3, `rgba(255, 186, 84, ${0.34 * f})`);
          g.addColorStop(1, "rgba(255, 170, 60, 0)");
          ctx.fillStyle = g;
          ctx.fillRect(c.x - R, c.y - R, R * 2, R * 2);
        }
      };

      for (const [li, l] of layers.entries()) {
        const p = value(l.anim, now, easeOutBack);
        const flat = l.ground ? 180 : 0;
        const a = (flat + ((l.a ?? 90) - flat) * p) * RAD;
        if (!l.ground && !l.flat && p > 0.02) {
          ctx.globalAlpha = Math.min(1, p) * 0.42;
          paint(l, l.shadow, a, true, p);
          // and a soft shadow on whatever stands just behind it
          if (!l.leap && !l.hop) {
            ctx.globalAlpha = Math.min(1, p) * 0.3;
            paint({ ...l, x: (l.x ?? 0) + 0.022, d: l.d - 0.03, w: l.w * 1.03 }, l.shadow, a, false, p);
          }
          ctx.globalAlpha = 1;
        }
        paint(l, l.moved && active && p > 0.98 && alive(l, now) ? l.moved : l.img, a, false, p);
        if (l.glow && p > 0.98) glows(l, a);
        if (li === (scene.cloudsAfter ?? 1)) sky();
        if (scene.lights && value(l.anim, now, easeOut) > 0.6) lanterns(li);
      }

      // fireflies drifting over the grass once the lanterns burn
      if (scene.fireflies && lit && now > lit && !reduce) {
        for (let i = 0; i < scene.fireflies; i++) {
          const p = screen(Math.sin(i * 2.4) * 0.46 + Math.sin(s * 0.3 + i * 1.9) * 0.05, 0.08 + 0.05 * (i % 4) + Math.sin(s * 0.5 + i) * 0.025, 0.14);
          const a = Math.min(1, (now - lit) / 3000) * Math.max(0, Math.sin(s * 1.1 + i * 2.3)) * 0.9, r = W / 130;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.4);
          g.addColorStop(0, `rgba(255, 226, 120, ${a})`);
          g.addColorStop(0.3, `rgba(240, 180, 60, ${a * 0.6})`);
          g.addColorStop(1, "rgba(240, 170, 50, 0)");
          ctx.fillStyle = g;
          ctx.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6);
        }
      }

      for (const [i, b] of birds.entries()) {
        const q = value(b.anim, now, easeOut);
        if (q <= 0.001) continue;
        const fly = b.kind === "butterfly";
        const phase = (now / 1000) * 2 * Math.PI * (fly ? 3.2 : 1.4) + i * 2.1;
        const away = 1 - q;
        // a butterfly wanders in loops; a bird keeps nearly still in the air
        const x = b.x + b.from * 0.9 * away + (fly ? Math.sin(s * 0.45 + i * 2) * 0.06 + Math.sin(s * 1.1 + i) * 0.015 : Math.sin(phase * 0.23) * 0.01);
        const y = b.y + 0.18 * away + (fly ? Math.sin(s * 0.8 + i * 1.3) * 0.035 : Math.sin(phase * 0.5) * 0.012);
        const c = screen(x, y, b.z), e = screen(x + b.w / 2, y, b.z);
        const w = (e.x - c.x) * 2, h = (w * b.size[1]) / b.size[0];
        const flap = fly ? 1 : 0.8 + 0.2 * Math.sin(phase);
        const fold = fly ? 0.3 + 0.7 * Math.abs(Math.cos(phase / 2)) : 1; // wings close and open
        ctx.globalAlpha = Math.min(1, q * 2.5);
        ctx.drawImage(b.img, c.x - (w * fold) / 2, c.y - (h * flap) / 2, w * fold, h * flap);
        ctx.globalAlpha = 1;
      }
    };

    const loop = (now) => {
      raf = 0;
      fit();
      draw(now);
      if (!dead && (active || moving(now))) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };

    // on: the page is being read, rise. keep: a page before it or beside it, stay as
    // it is (a skipped one stays flat until it is read). Otherwise (turned back past
    // it): fold flat.
    let state = "", chime = 0;
    const setState = (on, keep) => {
      const next = on ? "on" : keep ? "keep" : "off";
      if (next === state) return;
      state = next;
      active = on;
      const now = performance.now();
      const n = layers.length;
      layers.forEach((l, i) => {
        const from = value(l.anim, now, easeOutBack);
        if (next === "on" && l.anim.to !== 1)
          l.anim = { from, to: 1, t0: now + (reduce ? 0 : 350 + (l.ground ? 0 : i * 170)), dur: reduce ? 1 : 1000 };
        else if (next === "off" && l.anim.to !== 0)
          l.anim = { from, to: 0, t0: now + (reduce ? 0 : (n - 1 - i) * 40), dur: reduce ? 1 : 420 };
      });
      if (scene.lights) {
        clearTimeout(chime);
        if (next === "on" && !lit) {
          const wait = reduce ? 0 : 350 + n * 170 + 700;
          lit = now + wait;
          chime = setTimeout(() => ready && active && lanternChime(), wait);
        } else if (next === "off") lit = 0;
      }
      birds.forEach((b, i) => {
        const from = value(b.anim, now, easeOut);
        if (next === "on" && b.anim.to !== 1)
          b.anim = { from, to: 1, t0: now + (reduce ? 0 : 350 + n * 170 + 500 + i * 350), dur: reduce ? 1 : 1800 };
        else if (next === "off" && b.anim.to !== 0) b.anim = { from, to: 0, t0: now, dur: reduce ? 1 : 250 };
      });
      clouds.forEach((c, i) => {
        const from = value(c.anim, now, easeOut);
        if (next === "on" && c.anim.to !== 1)
          c.anim = { from, to: 1, t0: now + (reduce ? 0 : 350 + 170 + 600 + i * 300), dur: reduce ? 1 : 2200 };
        else if (next === "off" && c.anim.to !== 0) c.anim = { from, to: 0, t0: now, dur: reduce ? 1 : 250 };
      });
      kick();
    };

    // one scene after the other (the first pages first), each picture tried a few
    // times; a missing bird, cloud or plant is left out, only a missing ground or back
    // panel gives up on the pop-up (the flat picture is shown instead)
    enqueue(() => Promise.all([...layers, ...birds, ...clouds].map((l) => loadRetry(base + l.src).catch(() => null))))
      .then((imgs) => {
        if (dead) return;
        const nl = layers.length, nb = birds.length;
        if (layers.some((l, i) => !imgs[i] && (l.ground || i < 2))) return failed.current();
        layers = layers.map((l, i) => {
          const img = imgs[i];
          if (!img || (l.ground && !l.dusk)) return { ...l, img };
          if (l.ground) return { ...l, img: paperCard(img, 0.01, 0, l.dusk) };
          return { ...l, img: paperCard(img, l.edge, l.haze ?? Math.min(0.24, Math.max(0, -l.d - 0.05) * 0.9), l.dusk), shadow: silhouette(img) };
        }).filter((l) => l.img);
        if (!reduce) for (const l of layers) if (l.alive) {
          l.moved = Object.assign(document.createElement("canvas"), { width: l.img.width, height: l.img.height });
        }
        birds = birds.map((b, i) => ({ ...b, img: imgs[nl + i] })).filter((b) => b.img);
        clouds = clouds.map((c, i) => ({ ...c, img: imgs[nl + nb + i] })).filter((c) => c.img);
        ready = true;
        kick();
      })
      .catch(() => !dead && failed.current());

    const page = cv.closest(".page");
    const watch = () => setState(!!page?.classList.contains("pop-on"), !!page?.classList.contains("pop-keep"));
    const mo = page && new MutationObserver(watch);
    mo?.observe(page, { attributes: true, attributeFilter: ["class"] });
    watch();
    const ro = new ResizeObserver(() => { scale = 0; kick(); });
    ro.observe(cv);

    return () => {
      dead = true;
      layers.forEach((l) => l.moved && forget(l.img));
      clearTimeout(chime);
      cancelAnimationFrame(raf);
      mo?.disconnect();
      ro.disconnect();
    };
  }, [scene, box]);

  return (
    <div className="pop diorama" style={{ "--ar": ratio }}>
      <canvas ref={canvas} className="pop-canvas" style={{ "--head": 0 }} aria-hidden="true" />
    </div>
  );
}
