// 3D version: the book leans a little toward the mouse (computer) or with the
// phone's motion (Android). Where neither is available (iPhone, which would ask
// for motion permission) it sways slowly on its own. The lean is written as two
// CSS variables on <html>, --tx and --ty (-1 … 1), smoothed every frame.
import { useEffect } from "react";

export function useTilt() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement.style;
    let tx = 0, ty = 0; // shown
    let gx = 0, gy = 0; // target
    let lastInput = 0; // time of the last pointer / motion input
    let base = null; // phone orientation when motion started
    const clamp = (v) => Math.max(-1, Math.min(1, v));

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      gx = clamp((e.clientX / innerWidth) * 2 - 1);
      gy = clamp((e.clientY / innerHeight) * 2 - 1);
      lastInput = performance.now();
    };
    const onOrient = (e) => {
      if (e.beta == null || e.gamma == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      // Follow slow changes in how the phone is held, so the rest position drifts back to flat.
      base.b += (e.beta - base.b) * 0.01;
      base.g += (e.gamma - base.g) * 0.01;
      gx = clamp((e.gamma - base.g) / 18);
      gy = clamp((e.beta - base.b) / 18);
      lastInput = performance.now();
    };
    addEventListener("pointermove", onMove);
    addEventListener("deviceorientation", onOrient);

    let raf;
    const tick = (now) => {
      if (now - lastInput > 2500) {
        // idle: a slow figure-eight
        const t = now / 1000;
        gx = Math.sin(t * 0.45) * 0.55;
        gy = Math.sin(t * 0.9) * 0.3;
      }
      tx += (gx - tx) * 0.06;
      ty += (gy - ty) * 0.06;
      root.setProperty("--tx", tx.toFixed(4));
      root.setProperty("--ty", ty.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", onMove);
      removeEventListener("deviceorientation", onOrient);
    };
  }, []);
}
