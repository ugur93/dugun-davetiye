// 3D version: tilting the phone moves the reader's eye over the pop-up scenes
// (Diorama.jsx reads TILT.x / TILT.y, -1 … 1). Only real phone motion: no mouse and
// no swaying on its own, so a phone held still shows a still picture. The rest
// position follows how the phone is held, slowly (over several seconds), so a tilt
// is felt and the view only drifts back to the middle when the phone stays put.
// iPhone only sends motion after the visitor allows it: asked on a tap, again on
// later taps until it is allowed. Open the link with ?tilt to see what the phone sends.
import { useEffect } from "react";

export const TILT = { x: 0, y: 0, moving: false };

export function useTilt() {
  useEffect(() => {
    let gx = 0, gy = 0; // target
    let base = null; // how the phone is held
    let raf = 0, events = 0, source = "-", perm = "-", lastB = 0, lastG = 0;
    const clamp = (v) => Math.max(-1, Math.min(1, v));

    const tick = () => {
      TILT.x += (gx - TILT.x) * 0.15;
      TILT.y += (gy - TILT.y) * 0.15;
      TILT.moving = Math.abs(gx - TILT.x) + Math.abs(gy - TILT.y) > 0.002;
      raf = TILT.moving ? requestAnimationFrame(tick) : 0;
    };
    // beta: front/back (degrees), gamma: left/right
    const feed = (beta, gamma, from) => {
      events++; source = from; lastB = beta; lastG = gamma;
      const now = performance.now();
      if (!base || now - base.t > 1000) base = { b: beta, g: gamma, t: now };
      const k = Math.min(1, (now - base.t) / 8000); // rest position: time constant ~8 s
      base.t = now;
      base.b += (beta - base.b) * k;
      base.g += (gamma - base.g) * k;
      gx = clamp((gamma - base.g) / 15);
      gy = clamp((beta - base.b) / 15);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    let orientSeen = false;
    const onOrient = (e) => {
      if (e.beta == null || e.gamma == null) return;
      orientSeen = true;
      feed(e.beta, e.gamma, "orientation");
    };
    // phones whose browser sends motion but no orientation: work the angles out of gravity
    const onMotion = (e) => {
      if (orientSeen) return;
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const beta = (Math.atan2(a.y, a.z) * 180) / Math.PI;
      const gamma = (Math.atan2(-a.x, Math.hypot(a.y, a.z)) * 180) / Math.PI;
      feed(beta, gamma, "motion");
    };
    addEventListener("deviceorientation", onOrient);
    addEventListener("devicemotion", onMotion);

    // iPhone: motion events only after permission, which must be asked inside a tap.
    const D = window.DeviceOrientationEvent, M = window.DeviceMotionEvent;
    const needAsk = !!(D && typeof D.requestPermission === "function");
    let asking = false;
    const done = () => {
      removeEventListener("touchend", ask, true);
      removeEventListener("click", ask, true);
    };
    const ask = () => {
      if (asking) return;
      asking = true;
      const p = [D.requestPermission()];
      if (M && typeof M.requestPermission === "function") p.push(M.requestPermission().catch(() => "denied"));
      Promise.all(p).then(
        ([r]) => { perm = r; asking = false; if (r === "granted") done(); },
        (err) => { perm = "error: " + (err?.name || err); asking = false; } // try again on the next tap
      );
    };
    if (needAsk) {
      addEventListener("touchend", ask, true);
      addEventListener("click", ask, true);
    } else perm = "not needed";

    // ?tilt: a small readout, to see on a phone what it sends
    let dbg = 0;
    if (new URLSearchParams(location.search).has("tilt")) {
      const el = Object.assign(document.createElement("div"), { className: "tilt-debug" });
      el.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:9999;background:#000b;color:#fff;font:12px/1.35 monospace;padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre";
      document.body.append(el);
      dbg = setInterval(() => {
        el.textContent = `permission: ${perm}\nevents: ${events} (${source})\nbeta ${lastB.toFixed(1)}  gamma ${lastG.toFixed(1)}\ntilt x ${TILT.x.toFixed(2)}  y ${TILT.y.toFixed(2)}\nsecure: ${isSecureContext}  reduce: ${matchMedia("(prefers-reduced-motion: reduce)").matches}`;
      }, 200);
      el.remove = ((r) => () => { clearInterval(dbg); r.call(el); })(el.remove);
      dbg = el;
    }

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("deviceorientation", onOrient);
      removeEventListener("devicemotion", onMotion);
      done();
      if (dbg) dbg.remove();
    };
  }, []);
}
