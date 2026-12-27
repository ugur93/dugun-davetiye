import { useEffect, useRef } from "react";
import { drawAlive, forget } from "../alive.js";
import { load } from "./PopUp.jsx";

// The upper part of the opening picture, alive: the sea rolls, the sun glitters on it,
// clouds drift, the flowers sway and the candle flickers. Drawn over the still picture.
// view (content.js): { height: share of the picture, alive: parts (see alive.js), glitter:
// [x, y, half width at the top, at the bottom, y end], glint: their size, candles: [[x, y, radius], …] }, all
// as shares of this upper part.
const still = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

export default function LivingView({ src, view, running }) {
  const canvas = useRef(null);
  const base = useRef(null);

  useEffect(() => {
    let dead = false;
    if (!still) load(src).then((img) => {
      if (dead) return;
      const k = Math.min(1, 1100 / img.naturalWidth), w = Math.round(img.naturalWidth * k);
      const h = Math.round(img.naturalHeight * view.height * k);
      const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
      c.getContext("2d").drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * view.height, 0, 0, w, h);
      canvas.current.width = w; canvas.current.height = h;
      base.current = c;
    }).catch(() => {});
    return () => { dead = true; if (base.current) forget(base.current); };
  }, [src, view]);

  useEffect(() => {
    if (!running || still) return;
    let raf = 0, last = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!base.current || now - last < 30) return;
      last = now;
      const cv = canvas.current, g = cv.getContext("2d"), w = cv.width, h = cv.height, s = now / 1000;
      if (!drawAlive(cv, base.current, view.alive, s)) return cancelAnimationFrame(raf);
      cv.classList.add("on");
      const [gx, gy, top, bottom, end] = view.glitter;
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 70; i++) { // glints on the water, each at a new place every time
        const life = 0.9 + rnd(i) * 1.3, n = Math.floor(s / life + rnd(i + 50)), u = s / life + rnd(i + 50) - n;
        const v = rnd(i * 3.7 + n * 1.3) ** 0.8, x = gx + (rnd(i * 5.1 + n * 2.9) + rnd(i * 2.3 + n * 7.7) - 1) * (top + (bottom - top) * v);
        const r = w * (view.glint ?? 1) * (0.001 + 0.0022 * v) * Math.sin(Math.PI * u), Y = (gy + (end - gy) * v) * h;
        g.fillStyle = `rgba(255, 226, 160, ${0.6 * Math.sin(Math.PI * u)})`;
        g.beginPath();
        g.ellipse(x * w, Y, r * 2.4, r * 0.55, 0, 0, 7);
        g.fill();
      }
      for (const [i, [cx, cy, cr]] of (view.candles ?? []).entries()) {
        const f = 0.7 + 0.18 * Math.sin(s * 5.1 + i * 2.2) + 0.12 * Math.sin(s * 9.3 + i * 4.1), R = cr * w;
        const c = g.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, R);
        c.addColorStop(0, `rgba(255, 190, 90, ${0.38 * f})`);
        c.addColorStop(0.35, `rgba(255, 150, 60, ${0.15 * f})`);
        c.addColorStop(1, "rgba(255, 140, 50, 0)");
        g.fillStyle = c;
        g.fillRect(cx * w - R, cy * h - R, R * 2, R * 2);
      }
      g.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, view]);

  return <canvas ref={canvas} className="living-view" style={{ height: `${view.height * 100}%` }} aria-hidden="true" />;
}
