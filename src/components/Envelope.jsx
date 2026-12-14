// The first thing guests see: a round lilac invitation card with a lily
// pinned to it by a little gold eyelet. The lily hangs over the card and hides
// the text; a tap (or ~10 s of waiting) turns it around its pin, like in real
// life, and the invitation shows. Then the card fades into the book, which opens.
import { useEffect, useRef, useState } from "react";
import { WEDDING } from "../content.js";
import { pick, useLang, useTx } from "../i18n.js";

// Deterministic "random" so the lily looks the same on every visit.
const rand = (n) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

// One petal pointing straight up from the centre (100,100); slightly wavy edges, curled tip.
const PETAL_BACK = "M100 100C84 88 70 62 74 38C77 20 90 8 100 4C110 8 123 20 126 38C130 62 116 88 100 100Z";
const PETAL_FRONT = "M100 100C88 86 78 62 81 40C83 24 93 12 100 6C107 12 117 24 119 40C122 62 112 86 100 100Z";

function Petal({ angle, d, front, seed }) {
  const spots = [];
  for (let i = 0; i < 16; i++) {
    const r = rand(seed * 31 + i);
    const y = 92 - r * 46; // from the throat outwards
    const spread = (100 - y) * 0.28;
    const x = 100 + (rand(seed * 17 + i) - 0.5) * 2 * spread;
    spots.push(<ellipse key={i} cx={x} cy={y} rx={0.7 + rand(i + seed) * 1.1} ry={1 + rand(i * 3 + seed) * 1.4} fill="#9c0f4a" opacity={0.55 + rand(i * 7) * 0.4} />);
  }
  return (
    <g transform={`rotate(${angle} 100 100)`}>
      <path d={d} fill="url(#lilyPetal)" stroke="#e5c6d3" strokeWidth=".6" />
      {/* soft shading along one side, like a curved petal */}
      <path d={d} fill="url(#lilyShade)" opacity={front ? 0.55 : 0.8} />
      {/* pale midrib */}
      <path d="M100 96C99 70 99 40 100 12" stroke="#fff" strokeWidth={front ? 2.2 : 1.6} opacity=".7" fill="none" strokeLinecap="round" />
      {spots}
    </g>
  );
}

export function Lily() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="lilyPetal" cx="100" cy="100" r="98" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f2d36b" />
          <stop offset=".08" stopColor="#c21d63" />
          <stop offset=".3" stopColor="#d9467f" />
          <stop offset=".5" stopColor="#efa9c4" />
          <stop offset=".7" stopColor="#fbe7ef" />
          <stop offset="1" stopColor="#ffffff" />
        </radialGradient>
        <linearGradient id="lilyShade" x1="0" x2="1">
          <stop offset="0" stopColor="#7a5a7a" stopOpacity=".28" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".25" />
        </linearGradient>
      </defs>
      {/* stem and two leaves, running up to the pin */}
      <path d="M100 100C98 80 101 56 100 28" stroke="#6f8f52" strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <path d="M100 58C88 50 74 50 62 58C74 62 88 62 100 58Z" fill="#7d9a5e" stroke="#5e7b46" strokeWidth=".8" />
      <path d="M100 46C112 36 128 34 140 40C128 46 112 48 100 46Z" fill="#8aa86a" stroke="#5e7b46" strokeWidth=".8" />
      {[30, 150, 270].map((a, i) => <Petal key={a} angle={a} d={PETAL_BACK} seed={i + 1} />)}
      {[90, 210, 330].map((a, i) => <Petal key={a} angle={a} d={PETAL_FRONT} front seed={i + 7} />)}
      {/* stamens and pistil */}
      <g fill="none" strokeLinecap="round">
        {[-62, -30, 4, 38, 70, 104].map((a, i) => {
          const r = 34 + (i % 2) * 6;
          const rad = ((a - 90) * Math.PI) / 180;
          const x = 100 + r * Math.cos(rad), y = 100 + r * Math.sin(rad);
          return (
            <g key={a}>
              <path d={`M100 100Q${100 + (x - 100) * 0.45 + 4} ${100 + (y - 100) * 0.45 - 6} ${x} ${y}`} stroke="#d9e2b0" strokeWidth="1.4" />
              <ellipse cx={x} cy={y} rx="4.2" ry="1.7" fill="#a8461f" transform={`rotate(${a} ${x} ${y})`} />
            </g>
          );
        })}
        <path d="M100 100Q108 84 104 66" stroke="#b9cf8a" strokeWidth="2" />
        <circle cx="104" cy="65" r="2.6" fill="#7c9a4d" />
      </g>
    </svg>
  );
}

const TURN_MS = 1300; // finishing a push
const SPIN_MS = 1700; // a tap: the whole half turn
const STAY_MS = 6000; // the opened card waits this long before the book comes
const CLOSED_SCALE = 1.193; // closed, the flower is drawn a bit bigger to cover the card

// How far the flower has been turned (0 = closed, 1 = open) for a turn of `d` degrees.
const progress = (d) => Math.min(Math.abs(d), 180) / 180;
const lilyTransform = (d) => `rotate(${180 + d}deg) scale(${CLOSED_SCALE + (1 - CLOSED_SCALE) * progress(d)})`;

export default function Envelope({ show, ready, name, sen, plural, onTurn, onProceed }) {
  const t = useTx();
  const l = useLang();
  const [stage, setStage] = useState("closed"); // closed → turning → turned → leaving
  // The lily can also be turned by hand: drag it round its pin.
  const [turnDeg, setTurnDeg] = useState(0);
  const [mode, setMode] = useState("idle"); // idle (swaying) | drag | anim
  const drag = useRef(null);
  const pin = useRef(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  // Finish the turn from wherever the flower is, in the direction it was going.
  const turn = (byTap, from = 0) => {
    if (stage !== "closed") return;
    onTurn(byTap);
    setStage("turning");
    const go = (m) => { setMode(m); setTurnDeg(from < 0 ? -180 : 180); };
    if (mode === "idle") {
      // pin the flower where it is first, then let it swing round slowly (a turn, not a jump)
      setMode("spin");
      setTurnDeg(0);
      requestAnimationFrame(() => requestAnimationFrame(() => go("spin")));
    } else go("anim");
    later(() => setStage("turned"), (mode === "idle" ? SPIN_MS : TURN_MS) + 100);
  };
  const proceed = (byTap) => {
    if (stage === "leaving" || stage === "closed") return;
    setStage("leaving");
    onProceed(byTap);
  };

  const angleAt = (e) => {
    const r = pin.current.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const onDown = (e) => {
    if (stage !== "closed") return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const a = angleAt(e);
    drag.current = { last: a, d: turnDeg, x: e.clientX, y: e.clientY, moved: false, v: 0, tm: e.timeStamp };
  };
  const onMove = (e) => {
    const g = drag.current;
    if (!g) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 10) return;
    if (!g.moved) { g.moved = true; setMode("drag"); }
    const a = angleAt(e);
    let step = a - g.last;
    if (step > 180) step -= 360;
    if (step < -180) step += 360;
    g.last = a;
    g.v = step / Math.max(1, e.timeStamp - g.tm); // degrees per ms, for a flick
    g.tm = e.timeStamp;
    g.d = Math.max(-180, Math.min(180, g.d + step));
    setTurnDeg(g.d);
    // pushed far enough: it slides round by itself and the card opens
    if (Math.abs(g.d) >= 70) { drag.current = null; turn(true, g.d); }
  };
  const onUp = () => {
    const g = drag.current;
    drag.current = null;
    if (!g) return;
    if (!g.moved) return turn(true, turnDeg || 1); // a tap turns it by itself
    // a push past the threshold (or a flick) finishes the turn by itself
    if (Math.abs(g.d) >= 30 || (Math.abs(g.v) > 0.3 && Math.sign(g.v) === Math.sign(g.d))) return turn(true, g.d);
    // a tiny nudge: it settles back
    setMode("anim");
    setTurnDeg(0);
    later(() => setMode("idle"), 900);
  };

  const p = stage === "closed" ? progress(turnDeg) : 1;
  const lilyStyle = mode === "idle" ? undefined : { transform: lilyTransform(turnDeg) };
  const invited = t(sen ? "Düğünümüze davetlisin" : "Düğünümüze davetlisiniz", plural ? "Dere er invitert til bryllupet vårt" : "Du er invitert til bryllupet vårt");
  const open = stage !== "closed";
  return (
    <div className={`place-scene ${stage}${mode === "drag" ? " dragging" : ""}${show ? "" : " hide"}`}>
      <div className="place-wrap">
        <div
          className={`place-card${WEDDING.card ? " paper" : ""}`}
          style={WEDDING.card ? { "--card": `url(${import.meta.env.BASE_URL}${WEDDING.card})` } : undefined}
          onClick={() => (stage === "closed" ? turn(true) : stage === "turned" && proceed(true))}>
          <div className="pc-body" aria-hidden={!open} style={mode === "drag" || mode === "held" ? { opacity: p, filter: `blur(${(1 - p) * 4}px)`, transition: "none" } : undefined}>
            {/* as on the printed card: invited, the couple, both families, date, place */}
            {name && <p className={"pc-greet" + (name.length > 14 ? " long" : "")}>{t("Sevgili", "Kjære")} {name},</p>}
            <p className="pc-title">{invited}</p>
            <h2>{WEDDING.cardNames}</h2>
            {WEDDING.families && (
              <div className="pc-families">
                {WEDDING.families.map((f) => (
                  <p key={f.surname}>{f.parents}<br />{f.surname.charAt(0) + f.surname.slice(1).toLocaleLowerCase("tr")}</p>
                ))}
              </div>
            )}
            <svg className="pc-orn" viewBox="0 0 120 12" aria-hidden="true">
              <path d="M4 6h44M72 6h44" stroke="#8a5a6e" strokeWidth=".8" />
              <path d="M48 6c4-5 8-5 12 0 4 5 8 5 12 0-4-5-8-5-12 0-4 5-8 5-12 0z" fill="none" stroke="#8a5a6e" strokeWidth=".9" />
            </svg>
            <p className="pc-date">{pick(WEDDING, "cardDate", l)}</p>
            <p className="pc-venue">{WEDDING.cardVenue[0]}<br />{WEDDING.cardVenue[1]}</p>
          </div>
        </div>
        <button
          className={`lily ${mode}`}
          style={lilyStyle}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClick={(e) => e.detail === 0 && turn(true)}
          disabled={open}
          aria-label={t("Çiçeği çevir ve davetiyeyi gör", "Snu blomsten og se invitasjonen")}>
          <img src={`${import.meta.env.BASE_URL}resimler/lilyum.webp`} alt="" draggable="false" />
        </button>
        <span className="eyelet" ref={pin} aria-hidden="true" />
      </div>
      <div className="place-foot">
        {stage === "closed" && (
          <>
            <p className="pc-hint">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20 4v4.5h-4.5" />
              </svg>
              {t("Davetiyeyi görmek için çiçeği çevirin", "Snu blomsten for å se invitasjonen")}
            </p>
            {ready && mode === "idle" && <div className="auto-open"><i onAnimationEnd={() => turn(false)} /></div>}
          </>
        )}
        {(stage === "turned" || stage === "leaving") && (
          <>
            <button className="open-btn" onClick={() => proceed(true)}>
              {t("Masalı aç", "Åpne eventyret")}
              <span aria-hidden="true">›</span>
            </button>
            <div className="auto-open stay"><i style={{ animationDuration: `${STAY_MS}ms` }} onAnimationEnd={() => proceed(false)} /></div>
          </>
        )}
      </div>
    </div>
  );
}
