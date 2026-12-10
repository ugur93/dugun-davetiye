// 3D version: the book leans toward the mouse (computer) or with the phone's
// motion. iPhone asks once for motion access, on the visitor's first tap; until
// then (or if refused) the book sways slowly on its own. The lean is written as two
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
      gx = clamp((e.gamma - base.g) / 12);
      gy = clamp((e.beta - base.b) / 12);
      lastInput = performance.now();
    };
    addEventListener("pointermove", onMove);
    addEventListener("deviceorientation", onOrient);
    // iPhone: motion events only after permission, which must be asked inside a tap.
    const ask = () => {
      removeEventListener("touchend", ask, true);
      removeEventListener("click", ask, true);
      const D = window.DeviceOrientationEvent;
      if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {});
    };
    addEventListener("touchend", ask, true);
    addEventListener("click", ask, true);

    let raf;
    const tick = (now) => {
      if (now - lastInput > 2500) {
        // idle: a slow figure-eight
        const t = now / 1000;
        gx = Math.sin(t * 0.6) * 0.85;
        gy = Math.sin(t * 1.2) * 0.5;
      }
      tx += (gx - tx) * 0.08;
      ty += (gy - ty) * 0.08;
      root.setProperty("--tx", tx.toFixed(4));
      root.setProperty("--ty", ty.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", onMove);
      removeEventListener("deviceorientation", onOrient);
      removeEventListener("touchend", ask, true);
      removeEventListener("click", ask, true);
    };
  }, []);
}
