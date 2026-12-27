// The first thing guests see: the closed book alone on the table by the sea. A tap
// anywhere opens it; without one it opens by itself after a while.
import { useTx } from "../i18n.js";

export default function Start({ show, name, onOpen }) {
  const t = useTx();
  return (
    <div className={`start${show ? " show" : ""}`} onClick={() => show && onOpen(true)}>
      {name && <p>{t("Sevgili", "Kjære")} {name}</p>}
      <button className="open-btn" disabled={!show}>
        {t("Masalı aç", "Åpne eventyret")}
        <span aria-hidden="true">›</span>
      </button>
      <div className="auto-open">{show && <i onAnimationEnd={() => onOpen(false)} />}</div>
    </div>
  );
}
