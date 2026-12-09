// The first thing guests see: a sealed envelope on the table. A tap on the
// wax seal (or ~9 s of waiting) breaks it, the flap opens, the card slides
// out and the book appears.
import { WEDDING } from "../content.js";
import { pick, useLang, useTx } from "../i18n.js";

// Wax blob: a circle with a few soft bulges, like poured sealing wax.
const blob = (() => {
  const pts = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 44 + (i % 3 === 0 ? 3.5 : i % 2 ? -1.2 : 1.6);
    pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[(i + 1) % n];
    const [x0, y0] = pts[i];
    d += ` Q${((x0 + x1) / 2 + (x1 - x0) * 0.1).toFixed(1)} ${((y0 + y1) / 2 + (y1 - y0) * 0.1).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d + "Z";
})();

export function WaxSeal() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="wax" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#c45a6c" />
          <stop offset=".55" stopColor="#8e2f43" />
          <stop offset="1" stopColor="#5e1a2a" />
        </radialGradient>
      </defs>
      <path d={blob} fill="url(#wax)" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#5e1a2a" strokeWidth="2.4" opacity=".55" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#e7a3ae" strokeWidth="1" opacity=".35" transform="translate(.8 .8)" />
      <text x="50" y="60" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="30" fill="#5e1a2a" opacity=".75">
        {WEDDING.bride[0]}<tspan fontSize="18" dy="-3">&amp;</tspan><tspan dy="3">{WEDDING.groom[0]}</tspan>
      </text>
      <text x="50" y="60" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="30" fill="#f0b9c2" opacity=".45" transform="translate(-.8 -.8)">
        {WEDDING.bride[0]}<tspan fontSize="18" dy="-3">&amp;</tspan><tspan dy="3">{WEDDING.groom[0]}</tspan>
      </text>
      <ellipse cx="36" cy="30" rx="10" ry="5" fill="#fff" opacity=".18" transform="rotate(-30 36 30)" />
    </svg>
  );
}

export default function Envelope({ show, ready, opening, name, plural, onOpen, onAuto }) {
  const t = useTx();
  const l = useLang();
  return (
    <div className={`envelope-scene${show ? "" : " hide"}${opening ? " opening" : ""}`}>
      <div className="env-head">
        <h2>{WEDDING.bride}<em>&amp;</em>{WEDDING.groom}</h2>
        <p className="env-date">{pick(WEDDING, "dateText", l)} · {WEDDING.city}</p>
      </div>

      <div className="envelope">
        <div className="env-back" />
        <div className="env-letter">
          <div className="env-card">
            <span>{t("Davetlisiniz", plural ? "Dere er invitert" : "Du er invitert")}</span>
            <b>{WEDDING.bride} &amp; {WEDDING.groom}</b>
          </div>
        </div>
        <svg className="env-front" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0L150 112L0 200Z" fill="#f2e9d9" />
          <path d="M300 0L150 112L300 200Z" fill="#efe5d3" />
          <path d="M0 200L150 98L300 200Z" fill="#f7f0e3" />
          <path d="M0 200L150 98L300 200M0 0L150 112L300 0" fill="none" stroke="rgba(140, 110, 70, .22)" strokeWidth="1" />
        </svg>
        <div className="env-flap"><i className="out" /><i className="in" /></div>
        <button className="seal" onClick={onOpen} disabled={!ready || opening} aria-label={t("Mührü kır ve davetiyeyi aç", "Bryt seglet og åpne invitasjonen")}>
          <WaxSeal />
        </button>
      </div>

      <div className="env-foot">
        {name && <p className="env-to">{t("Sevgili", "Kjære")} {name},</p>}
        <p className="env-hint">{t("Davetiyeyi açmak için mühre dokunun", "Trykk på seglet for å åpne invitasjonen")}</p>
        {ready && !opening && (
          <div className="auto-open"><i onAnimationEnd={onAuto} /></div>
        )}
      </div>
    </div>
  );
}
