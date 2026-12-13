// 3D version: tilting the phone moves the reader's eye over the pop-up scenes
// (Diorama.jsx reads TILT.x / TILT.y, -1 … 1). Only real phone motion: no mouse and
// no swaying on its own, so a phone held still shows a still picture. The rest
// position follows how the phone is held, slowly (over several seconds), so a tilt
// is felt and the view only drifts back to the middle when the phone stays put.
// iPhone asks once for motion access, on the visitor's first tap.
import { useEffect } from "react";

export const TILT = { x: 0, y: 0, moving: false };

export function useTilt() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gx = 0, gy = 0; // target
    let base = null; // how the phone is held
    let raf = 0;
    const clamp = (v) => Math.max(-1, Math.min(1, v));

    const tick = () => {
      TILT.x += (gx - TILT.x) * 0.12;
      TILT.y += (gy - TILT.y) * 0.12;
      TILT.moving = Math.abs(gx - TILT.x) + Math.abs(gy - TILT.y) > 0.002;
      raf = TILT.moving ? requestAnimationFrame(tick) : 0;
    };
    const onOrient = (e) => {
      if (e.beta == null || e.gamma == null) return;
      const now = performance.now();
      if (!base) base = { b: e.beta, g: e.gamma, t: now };
      const k = Math.min(1, (now - base.t) / 5000); // rest position: time constant ~5 s
      base.t = now;
      base.b += (e.beta - base.b) * k;
      base.g += (e.gamma - base.g) * k;
      gx = clamp((e.gamma - base.g) / 12);
      gy = clamp((e.beta - base.b) / 12);
      if (!raf) raf = requestAnimationFrame(tick);
    };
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
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("deviceorientation", onOrient);
      removeEventListener("touchend", ask, true);
      removeEventListener("click", ask, true);
    };
  }, []);
}
