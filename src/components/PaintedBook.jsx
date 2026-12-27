import { useEffect, useRef } from "react";
import { drawAlive, forget } from "../alive.js";
import { load } from "./PopUp.jsx";
import { PARTS } from "./CoverPlate.jsx";

// The painted book lying on the table of the room. While it waits to be opened the
// picture on its cover comes alive, and now and then a golden light sweeps over its gold.
// It stays under the open book as its thick block of pages; gone: while a page is read.
// plate: the corners of the cover's picture in the painting, in % (from top left, clockwise)
const SWEEP = [1.4, 1.5, 5.5]; // seconds after it is seen, how long, and again after
const LOUDER = 1.7; // the picture is small here, so it moves a bit more
const still = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// the cover picture's moving parts, where they are in the painting
function partsOn(plate) {
  const [a, b, c, d] = plate.map(([x, y]) => [x / 100, y / 100]);
  const mix = (p, q, t) => p + (q - p) * t;
  const at = (u, v) => [0, 1].map((i) => mix(mix(a[i], b[i], u), mix(d[i], c[i], u), v));
  const w = (b[0] - a[0] + c[0] - d[0]) / 2, h = (d[1] - a[1] + c[1] - b[1]) / 2;
  return PARTS.map(([x, y, rx, ry, dx, dy, speed, phase, wave = 0]) => [...at(x, y), rx * w, ry * h, dx * w * LOUDER, dy * h * LOUDER, speed, phase, wave / h]);
}

// only the gold of the cover (not the picture on it), white
function goldOf(img, plate) {
  const c = document.createElement("canvas");
  const w = (c.width = img.width), h = (c.height = img.height), g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  plate.forEach(([x, y]) => g.lineTo((x / 100) * w, (y / 100) * h));
  g.fill();
  const px = g.getImageData(0, 0, w, h), d = px.data;
  const step = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)));
  for (let i = 0; i < d.length; i += 4) {
    d[i + 3] *= step(d[i + 1], 80, 150) * step(d[i] - d[i + 2], 30, 75);
    d[i] = d[i + 1] = d[i + 2] = 255;
  }
  g.putImageData(px, 0, 0);
  return c;
}

export default function PaintedBook({ src, plate, style, stage, gone }) {
  const canvas = useRef(null);
  const pics = useRef(null);

  useEffect(() => {
    let dead = false;
    load(src).then((img) => {
      if (dead) return;
      const cv = canvas.current;
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const base = Object.assign(document.createElement("canvas"), { width: cv.width, height: cv.height });
      base.getContext("2d").drawImage(img, 0, 0);
      cv.getContext("2d").drawImage(base, 0, 0);
      pics.current = { base };
    }).catch(() => {});
    return () => { dead = true; if (pics.current) forget(pics.current.base); };
  }, [src]);

  useEffect(() => {
    if (stage !== "room" || still) return;
    let raf = 0, last = 0;
    const t0 = performance.now(), parts = partsOn(plate);
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!pics.current || now - last < 24) return;
      last = now;
      const cv = canvas.current, g = cv.getContext("2d"), w = cv.width, h = cv.height, { base } = pics.current;
      if (!drawAlive(cv, base, parts, now / 1000)) { g.clearRect(0, 0, w, h); g.drawImage(base, 0, 0); }
      const s = (now - t0) / 1000 - SWEEP[0], u = s < 0 ? -1 : (s % SWEEP[2]) / SWEEP[1];
      if (u < 0 || u > 1) return;
      // a slanting band of light, from left to right: bright on the gold, faint on the leather
      const gold = (pics.current.gold ??= goldOf(base, plate));
      const tmp = (pics.current.tmp ??= Object.assign(document.createElement("canvas"), { width: w, height: h }));
      const x = w * (-0.35 + 1.7 * u), band = (alpha) => {
        const gr = g.createLinearGradient(x - w * 0.17, -h * 0.05, x + w * 0.17, h * 0.05);
        gr.addColorStop(0, "rgba(255, 205, 110, 0)");
        gr.addColorStop(0.5, `rgba(255, 238, 190, ${alpha})`);
        gr.addColorStop(1, "rgba(255, 205, 110, 0)");
        return gr;
      };
      const q = tmp.getContext("2d");
      q.globalCompositeOperation = "copy";
      q.drawImage(gold, 0, 0);
      q.globalCompositeOperation = "source-in";
      q.fillStyle = band(0.95);
      q.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      g.drawImage(tmp, 0, 0);
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = band(0.13);
      g.fillRect(0, 0, w, h);
      // the frame's corners sparkle as the light passes
      g.globalCompositeOperation = "source-over";
      for (const [cx, cy] of plate) {
        const X = (cx / 100) * w, Y = (cy / 100) * h, f = Math.max(0, 1 - Math.abs(x - X) / (w * 0.2)), r = w * 0.045 * f;
        if (!f) continue;
        g.fillStyle = `rgba(255, 246, 214, ${f})`;
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4, R = i % 2 ? r * 0.13 : r;
          g.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R);
        }
        g.fill();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stage, plate]);

  return <canvas ref={canvas} className={`book-prop${gone ? " gone" : ""}`} style={style} aria-hidden="true" />;
}
