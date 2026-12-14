import { useEffect, useRef } from "react";

// The cover picture with a line of text written on the empty ribbon painted at its top.
// Drawn on a canvas sized to the picture's size on screen: as a plain <img> inside
// the tilted 3D book it comes out blocky on phones (see Diorama.jsx).
const INK = "#6b3a1e";

// ribbon: { y, width }, the ribbon's middle and how wide the text may be, as shares of the picture
export default function CoverPlate({ src, ratio, ribbon, text }) {
  const canvas = useRef(null);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv.getContext("2d");
    let img = null, scale = 0, raf = 0, dead = false;
    const until = performance.now() + 8000; // follow the book's opening zoom for a while

    const draw = () => {
      const W = cv.width, H = cv.height;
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
      raf = !dead && now < until ? requestAnimationFrame(loop) : 0;
    };

    const im = new Image();
    im.onload = () => {
      if (dead) return;
      img = im;
      document.fonts.ready.then(() => { if (!dead) { scale = 0; fit(); } });
      raf = requestAnimationFrame(loop);
    };
    im.src = src;
    const ro = new ResizeObserver(() => { scale = 0; fit(); });
    ro.observe(cv);
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [src, ratio, ribbon, text]);

  return <canvas ref={canvas} className="cover-canvas" style={{ aspectRatio: ratio }} role="img" aria-label={text} />;
}
