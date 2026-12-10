import { useEffect, useRef } from "react";
import { TILT } from "../tilt.js";

// A pop-up picture, drawn on a canvas: the painting with die-cut holes (the
// "plate"), and cut-out figures that stand up out of it on a paper hinge at their
// feet while their page is being read (the page has the class .pop-on), and lie
// flat again while it turns. The perspective is worked out here, row by row,
// because the browser draws CSS 3D inside the page-flip book blurry.
// Layers come from src/popups.js (made by tools/popups.py).

const HEAD = 0.32; // room above the picture for heads that tip toward you
const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeOutBack = (t) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const easeIn = (t) => t * t;

export function load(src) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });
}

// the figure's silhouette, small, so that drawing it big gives a soft shadow
export function silhouette(img) {
  const c = document.createElement("canvas");
  c.width = Math.max(4, Math.round(img.naturalWidth / 10));
  c.height = Math.max(4, Math.round(img.naturalHeight / 10));
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#2a1606";
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// a white paper border around the figure, like the edge of a die-cut card
function paperEdge(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d");
  const r = Math.max(2, Math.round(img.naturalWidth / 90));
  for (let a = 0; a < 16; a++) g.drawImage(img, Math.cos((a / 16) * 2 * Math.PI) * r, Math.sin((a / 16) * 2 * Math.PI) * r);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#fbf5e6";
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-over";
  g.drawImage(img, 0, 0);
  return c;
}

export default function PopUp({ pop, onError }) {
  const canvas = useRef(null);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv.getContext("2d");
    const base = import.meta.env.BASE_URL;
    let plate = null;
    let layers = pop.layers.map((l) => ({ ...l, img: null, shadow: null, card: null, anim: { from: 0, to: 0, t0: 0, dur: 1 } }));
    let active = false, raf = 0, scale = 0, dead = false;

    const value = (a, now) => {
      const t = Math.min(1, Math.max(0, (now - a.t0) / a.dur));
      return a.from + (a.to - a.from) * (a.to > a.from ? easeOutBack(t) : easeIn(t));
    };
    const moving = (now) => layers.some((l) => now < l.anim.t0 + l.anim.dur);

    // backing pixels: as many as the canvas covers on screen (zoom included), within reason
    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!cv.offsetWidth || !r.width) return false;
      const want = Math.min(4, Math.max(1, (r.width / cv.offsetWidth) * (devicePixelRatio || 1)));
      if (scale && Math.abs(want / scale - 1) < 0.2) return false;
      scale = want;
      cv.width = Math.round(cv.offsetWidth * scale);
      cv.height = Math.round(cv.offsetHeight * scale);
      return true;
    };

    const draw = (now) => {
      const W = cv.width, H = cv.height;
      if (!plate || !W) return;
      const ih = H / (1 + HEAD), top = H - ih; // the picture sits at the bottom
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(plate, 0, top, W, ih);
      const tx = TILT.x, ty = TILT.y;
      const D = 2.3 * ih; // how far you are from the page
      const cx = W * (0.5 - tx * 0.25), oy = top + ih * (1.2 + ty * 0.12); // where you look from
      for (const l of layers) {
        if (!l.img) continue;
        const p = value(l.anim, now);
        const x = (l.x / 100) * W, w = (l.w / 100) * W;
        const h = (l.h / 100) * ih, feet = top + ((l.y + l.h) / 100) * ih;
        // shadow on the page, falling back and to the side as the figure rises
        if (p > 0.01) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, p) * 0.42;
          const lean = (0.55 + tx * 0.45) * Math.min(1, p);
          ctx.setTransform(1, 0, -lean, 1 - 0.35 * Math.min(1, p), x + w * 0.03, feet + h * 0.01);
          ctx.drawImage(l.shadow, 0, -h, w, h);
          ctx.restore();
        }
        // the figure, row by row: rows higher up stand closer to you and are drawn bigger
        const a = ((l.up * p) * Math.PI) / 180;
        const sin = Math.sin(a), cos = Math.cos(a);
        const nw = l.img.naturalWidth, nh = l.img.naturalHeight;
        const rows = p < 0.002 ? 1 : Math.min(nh, Math.max(40, Math.round(h / 2)));
        const at = (r) => { // source row r (0 = top) → where it lands
          const t = ((nh - r) / nh) * h; // height above the feet
          const z = t * sin, k = D / (D - z);
          return { y: oy + (feet - t * cos - oy) * k, k, shift: z * tx * 0.6 };
        };
        let prev = at(0);
        for (let i = 0; i < rows; i++) {
          const r0 = (i * nh) / rows, r1 = ((i + 1) * nh) / rows;
          const next = at(r1);
          const k = (prev.k + next.k) / 2, shift = (prev.shift + next.shift) / 2;
          const dx = cx + (x - cx) * k + shift;
          ctx.drawImage(p > 0.02 ? l.card : l.img, 0, r0, nw, r1 - r0, dx, prev.y, w * k, next.y - prev.y + (rows > 1 ? 0.7 : 0));
          prev = next;
        }
      }
    };

    const loop = (now) => {
      raf = 0;
      fit();
      draw(now);
      if (!dead && (active || moving(now))) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };

    const setActive = (on) => {
      if (on === active) return;
      active = on;
      const now = performance.now();
      for (const l of layers) {
        const from = value(l.anim, now);
        l.anim = on
          ? { from, to: 1, t0: now + (reduce ? 0 : (l.delay + 0.45) * 1000), dur: reduce ? 1 : 1100 }
          : { from, to: 0, t0: now, dur: reduce ? 1 : 450 };
      }
      kick();
    };

    Promise.all([load(base + pop.plate), ...layers.map((l) => load(base + l.src))])
      .then(([p, ...imgs]) => {
        if (dead) return;
        plate = p;
        layers = layers.map((l, i) => ({ ...l, img: imgs[i], shadow: silhouette(imgs[i]), card: paperEdge(imgs[i]) }));
        kick();
      })
      .catch(() => !dead && onError());

    // the page tells us when it is being read
    const page = cv.closest(".page");
    const watch = () => setActive(!!page?.classList.contains("pop-on"));
    const mo = page && new MutationObserver(watch);
    mo?.observe(page, { attributes: true, attributeFilter: ["class"] });
    watch();
    const ro = new ResizeObserver(() => { scale = 0; kick(); });
    ro.observe(cv);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      mo?.disconnect();
      ro.disconnect();
    };
  }, [pop]);

  return (
    <div className="pop" style={{ "--ar": pop.ratio }}>
      <canvas ref={canvas} className="pop-canvas" style={{ "--head": HEAD }} aria-hidden="true" />
    </div>
  );
}
