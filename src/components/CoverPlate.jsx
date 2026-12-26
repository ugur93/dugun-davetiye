import { useEffect, useRef } from "react";
import { drawAlive, forget } from "../alive.js";

// The cover picture with a line of text written on the empty ribbon painted at its top.
// Drawn on a canvas sized to the picture's size on screen: as a plain <img> inside
// the tilted 3D book it comes out blocky on phones (see Diorama.jsx).
const INK = "#6b3a1e";

// What moves in the picture while the book is closed (alive.js): sea, ship, clouds,
// swallows, the ribbon's ends, the flower arch, hair and sleeve.
const px = (x, y, rx, ry, ...rest) => [x / 1200, y / 900, rx / 1200, ry / 900, ...rest];
export const PARTS = [
  px(190, 645, 150, 125, 0.004, 0.004, 1.7, 0, 22), px(865, 560, 60, 45, 0.003, 0.003, 1.7, 1, 22),
  px(210, 507, 50, 45, 0.002, 0.005, 1.2, 0),
  px(220, 250, 170, 85, 0.012, 0.002, 0.5, 0), px(155, 385, 130, 60, 0.01, 0.002, 0.42, 1),
  px(985, 240, 170, 90, 0.012, 0.002, 0.46, 2), px(1040, 350, 130, 60, 0.01, 0.002, 0.52, 3),
  px(447, 133, 58, 58, 0.003, 0.008, 4.6, 0), px(755, 133, 58, 58, 0.003, 0.008, 4.6, 1.4),
  px(450, 205, 70, 40, 0.004, 0.003, 1.4, 0), px(750, 200, 70, 40, 0.004, 0.003, 1.4, 1),
  px(335, 430, 100, 260, 0.006, 0.002, 1.2, 0, 1), px(850, 400, 110, 260, 0.006, 0.002, 1.2, 1.4, 1),
  px(735, 440, 60, 110, 0.006, 0.002, 1.5, 0, 2), px(735, 740, 70, 90, 0.005, 0.001, 1.2, 1, 1),
];
const still = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ribbon: { y, width }, the ribbon's middle and how wide the text may be, as shares of the picture
export default function CoverPlate({ src, ratio, ribbon, text }) {
  const canvas = useRef(null);

  useEffect(() => {
    const cv = canvas.current;
    let img = null, scale = 0, raf = 0, dead = false;
    const until = performance.now() + 8000; // follow the book's opening zoom for a while
    const base = document.createElement("canvas"), base2d = base.getContext("2d"); // the picture with its text, still
    let last = 0;
    const stage = cv.closest(".stage");

    const draw = () => {
      const W = (base.width = cv.width), H = (base.height = cv.height), ctx = base2d;
      forget(base);
      ctx.drawImage(img, 0, 0, W, H);
      let size = H * 0.05;
      ctx.font = `italic 600 ${size}px "Cormorant Garamond", Georgia, serif`;
      const w = ctx.measureText(text).width;
      if (w > W * ribbon.width) size *= (W * ribbon.width) / w;
      ctx.font = `italic 600 ${size}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, W / 2, H * ribbon.y);
      cv.getContext("2d").drawImage(base, 0, 0);
    };
    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!img || !cv.offsetWidth || !r.width) return;
      const want = Math.min(4, Math.max(1, (r.width / cv.offsetWidth) * (devicePixelRatio || 1)));
      if (scale && Math.abs(want / scale - 1) < 0.15) return;
      scale = want;
      cv.width = Math.min(img.naturalWidth, Math.round(cv.offsetWidth * scale));
      cv.height = Math.round(cv.width / ratio);
      draw();
    };
    const loop = (now) => {
      fit();
      // it moves while the closed book can be seen
      const seen = cv.offsetWidth > 0 && stage?.classList.contains("show");
      if (!still && seen && base.width === cv.width && now - last > 30) {
        last = now;
        drawAlive(cv, base, PARTS, now / 1000);
      }
      raf = !dead && (now < until || (!still && cv.offsetWidth > 0)) ? requestAnimationFrame(loop) : 0;
    };

    const im = new Image();
    im.onload = () => {
      if (dead) return;
      img = im;
      document.fonts.ready.then(() => { if (!dead) { scale = 0; fit(); } });
      raf = requestAnimationFrame(loop);
    };
    im.src = src;
    const ro = new ResizeObserver(() => { scale = 0; fit(); if (img && !raf) raf = requestAnimationFrame(loop); });
    ro.observe(cv);
    return () => { dead = true; cancelAnimationFrame(raf); forget(base); ro.disconnect(); };
  }, [src, ratio, ribbon, text]);

  return <canvas ref={canvas} className="cover-canvas" style={{ aspectRatio: ratio }} role="img" aria-label={text} />;
}
