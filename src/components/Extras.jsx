import { useEffect, useRef, useState } from "react";
import { WEDDING } from "../content.js";
import { apiEnabled, apiPost } from "../api.js";
import { adoptCode, isPlural, refreshGuest, useGuest } from "../guest.js";
import { tx, useTx } from "../i18n.js";

/* ---------- confetti ---------- */
const COLORS = ["#e3c27a", "#b8352c", "#24459a", "#1f7a45", "#fbf3dc", "#f0a3b5"];
export function confetti(count = 110) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "confetti";
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    p.style.left = 50 + (Math.random() - 0.5) * 30 + "%";
    p.style.background = COLORS[i % COLORS.length];
    p.style.setProperty("--x", (Math.random() - 0.5) * 120 + "vw");
    p.style.setProperty("--y", 40 + Math.random() * 70 + "vh");
    p.style.setProperty("--r", Math.random() * 900 - 450 + "deg");
    p.style.animationDelay = Math.random() * 0.25 + "s";
    p.style.animationDuration = 2.2 + Math.random() * 1.6 + "s";
    if (i % 3 === 0) p.style.borderRadius = "50%";
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4500);
}

/* ---------- countdown ---------- */
export function Countdown() {
  const t = useTx();
  const target = new Date(WEDDING.dateISO).getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((target - now) / 1000));
  const parts = [
    [Math.floor(s / 86400), t("gün", "dager")],
    [Math.floor((s % 86400) / 3600), t("saat", "timer")],
    [Math.floor((s % 3600) / 60), t("dakika", "min")],
    [s % 60, t("saniye", "sek")],
  ];
  return (
    <div className="countdown">
      {parts.map(([n, l]) => (
        <div key={l}><b>{n}</b><small>{l}</small></div>
      ))}
    </div>
  );
}

/* ---------- calendar ---------- */
const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
function eventTimes() {
  const start = new Date(WEDDING.dateISO);
  const end = new Date(start.getTime() + WEDDING.durationHours * 3600e3);
  return { start, end, title: tx(`${WEDDING.bride} & ${WEDDING.groom} Düğünü`, `Bryllupet til ${WEDDING.bride} & ${WEDDING.groom}`), place: `${WEDDING.venue}, ${WEDDING.address}` };
}
export function googleCalendarUrl() {
  const { start, end, title, place } = eventTimes();
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(start)}/${stamp(end)}`, location: place, details: WEDDING.siteUrl });
  return "https://calendar.google.com/calendar/render?" + q;
}
export function downloadIcs() {
  const { start, end, title, place } = eventTimes();
  const esc = (t) => t.replace(/[,;\\]/g, (m) => "\\" + m);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//dugun-davetiye//TR", "BEGIN:VEVENT",
    `UID:${start.getTime()}@dugun-davetiye`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`, `LOCATION:${esc(place)}`, `URL:${WEDDING.siteUrl}`,
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = "dugun.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- RSVP ---------- */
// With a personal link (?d=code) and the Apps Script API, answers go to the
// Google Sheet. Without one (the general link) a short form with a name field
// sends the answer to the Sheet too; WhatsApp is used only when there is no API.
export const openRsvp = () => window.dispatchEvent(new Event("rsvp:open"));
export const rsvpAvailable = () => apiEnabled || !!WEDDING.whatsapp;

export function Rsvp() {
  const g = useGuest();
  const latest = useRef(g);
  latest.current = g;
  // Which form is chosen when the modal opens, so the open form's thank-you
  // stays on screen after its answer creates a personal record.
  const [mode, setMode] = useState(null);
  useEffect(() => {
    const on = () => setMode(apiEnabled && latest.current.info ? "sheet" : apiEnabled ? "open" : "wa");
    window.addEventListener("rsvp:open", on);
    return () => window.removeEventListener("rsvp:open", on);
  }, []);
  if (!mode) return null;
  const close = () => setMode(null);
  return (
    <div className="modal" onClick={close}>
      {mode === "sheet" && g.info ? <SheetRsvp guest={g.info} close={close} />
        : mode === "wa" ? <WhatsAppRsvp close={close} />
        : <OpenRsvp close={close} />}
    </div>
  );
}

function SheetRsvp({ guest, close }) {
  const tl = useTx();
  const sen = guest.hitap === "sen";
  const du = !isPlural({ info: guest });
  const family = guest.tur === "aile";
  const prev = guest.yanit;
  const prevNames = prev?.gelenler ? prev.gelenler.split(",").map((x) => x.trim()) : [];

  const [coming, setComing] = useState(prev ? prev.katilim === "Evet" : true);
  const [count, setCount] = useState(Math.min(Math.max(prev?.kisi || (family ? guest.max : 1), 1), guest.max));
  const [names, setNames] = useState(prevNames);
  const [plusOne, setPlusOne] = useState(!family && (prev?.kisi || 0) > 1);
  const [plusName, setPlusName] = useState(!family ? prevNames[0] || "" : "");
  const [note, setNote] = useState(prev?.mesaj || "");
  const [allow, setAllow] = useState(prev ? prev.izin : true);
  const [status, setStatus] = useState("form"); // form | sending | done | error

  // t(sen, siz, du, dere): Turkish by sen/siz, Norwegian by du/dere
  const t = (senText, sizText, duText = senText, dereText = sizText) => tl(sen ? senText : sizText, du ? duText : dereText);

  const send = async (e) => {
    e.preventDefault();
    setStatus("sending");
    const kisi = !coming ? 0 : family ? count : plusOne ? 2 : 1;
    const gelenler = !coming ? "" : family ? names.slice(0, count).map((n) => n.trim()).filter(Boolean).join(", ") : plusOne ? plusName.trim() : "";
    try {
      const r = await apiPost({ action: "rsvp", code: guest.kod, katilim: coming ? "Evet" : "Hayır", kisi, gelenler, mesaj: note.trim(), izin: allow });
      if (r.error) throw new Error(r.error);
      setStatus("done");
      refreshGuest();
      if (coming) confetti();
    } catch {
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <div className="rsvp" onClick={(e) => e.stopPropagation()}>
        <h3>{tl("Teşekkür ederiz!", "Tusen takk!")}</h3>
        <p className="rsvp-sub">
          {coming
            ? t("Masalın en sıcak köşesinde yerin hazır; seni görmek için sabırsızlanıyoruz.", "Masalın en sıcak köşesinde yeriniz hazır; sizi görmek için sabırsızlanıyoruz.",
                "Plassen din i eventyrets varmeste hjørne står klar; vi gleder oss til å se deg.", "Plassen deres i eventyrets varmeste hjørne står klar; vi gleder oss til å se dere.")
            : t("Yokluğun hissedilecek; o gece bir mumu da senin için yakacağız.", "Yokluğunuz hissedilecek; o gece bir mumu da sizin için yakacağız.",
                "Vi kommer til å savne deg; den kvelden tenner vi et lys for deg.", "Vi kommer til å savne dere; den kvelden tenner vi et lys for dere.")}
        </p>
        <p className="rsvp-note">{t("Yanıtını bu linkle istediğin zaman değiştirebilirsin.", "Yanıtınızı bu linkle istediğiniz zaman değiştirebilirsiniz.",
          "Du kan endre svaret ditt når som helst med denne lenken.", "Dere kan endre svaret deres når som helst med denne lenken.")}</p>
        <button className="send" type="button" onClick={close}>{tl("Davetiyeye dön", "Tilbake til invitasjonen")}</button>
      </div>
    );
  }

  return (
    <form className="rsvp" onClick={(e) => e.stopPropagation()} onSubmit={send}>
      <h3>{tl("Katılım bildirimi", "Svar på invitasjonen")}</h3>
      <p className="rsvp-sub">{tl("Sevgili", "Kjære")} {guest.isim}{prev ? t(", yanıtını güncelleyebilirsin", ", yanıtınızı güncelleyebilirsiniz", ", du kan oppdatere svaret ditt", ", dere kan oppdatere svaret deres") : ""}</p>

      <div className="choice">
        <button type="button" className={coming ? "on" : ""} onClick={() => setComing(true)}>
          {family ? tl("Katılıyoruz", "Vi kommer") : tl("Katılıyorum", "Jeg kommer")}
        </button>
        <button type="button" className={!coming ? "on" : ""} onClick={() => setComing(false)}>
          {family ? tl("Katılamıyoruz", "Vi kan dessverre ikke") : tl("Katılamıyorum", "Jeg kan dessverre ikke")}
        </button>
      </div>

      {coming && family && (
        <>
          <label>
            <span>{tl("Kaç kişi geliyorsunuz?", "Hvor mange kommer dere?")}</span>
            <div className="stepper">
              <button type="button" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
              <b>{count}</b>
              <button type="button" onClick={() => setCount(Math.min(guest.max, count + 1))}>+</button>
              <span className="max">{tl("en fazla", "maks")} {guest.max}</span>
            </div>
          </label>
          <label>
            <span>{tl("Gelenlerin isimleri", "Navn på de som kommer")} <i>{tl("(isteğe bağlı)", "(valgfritt)")}</i></span>
            <div className="names">
              {Array.from({ length: count }, (_, i) => (
                <input
                  key={i}
                  value={names[i] || ""}
                  maxLength={40}
                  placeholder={tl(`${i + 1}. kişi`, `Person ${i + 1}`)}
                  onChange={(e) => setNames(Object.assign([...names], { [i]: e.target.value }))}
                />
              ))}
            </div>
          </label>
        </>
      )}

      {coming && !family && guest.max > 1 && (
        <>
          <label className="check">
            <input type="checkbox" checked={plusOne} onChange={(e) => setPlusOne(e.target.checked)} />
            {tl("+1 ile geleceğim", "Jeg tar med +1")}
          </label>
          {plusOne && (
            <label>
              <span>{tl("+1'in adı", "Navnet til +1")} <i>{tl("(isteğe bağlı)", "(valgfritt)")}</i></span>
              <input value={plusName} maxLength={40} onChange={(e) => setPlusName(e.target.value)} placeholder={tl("Ad Soyad", "Fornavn og etternavn")} />
            </label>
          )}
        </>
      )}

      <label>
        <span>{t("Bize bir dilek bırak", "Bize bir dilek bırakın", "Legg igjen et ønske til oss", "Legg igjen et ønske til oss")} <i>{tl("(isteğe bağlı)", "(valgfritt)")}</i></span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder={tl("Dilekler, anılar, güzel sözler…", "Ønsker, minner, fine ord …")} />
      </label>
      {note.trim() && <ConsentBox allow={allow} setAllow={setAllow} />}

      <button className="send" type="submit" disabled={status === "sending"}>
        {status === "sending" ? tl("Gönderiliyor…", "Sender …") : prev ? tl("Yanıtı güncelle", "Oppdater svaret") : tl("Gönder", "Send")}
      </button>
      {status === "error" && <p className="rsvp-error">{tl("Gönderilemedi, lütfen biraz sonra tekrar deneyin.", "Kunne ikke sendes. Prøv igjen litt senere.")}</p>}
      <button className="close" type="button" onClick={close} aria-label={tl("Kapat", "Lukk")}>×</button>
    </form>
  );
}

// General link: name + answer go to the Sheet (action rsvpOpen). The returned
// code is remembered, so next time the personal form opens with the answer.
function ConsentBox({ allow, setAllow }) {
  const t = useTx();
  return (
    <label className="check small">
      <input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} />
      {t(
        `Mesajım, ${WEDDING.bride} ile ${WEDDING.groom}'un onayıyla davetiyedeki Dilek Defteri'nde gösterilebilir`,
        `Meldingen min kan vises i Ønskeboken i invitasjonen når ${WEDDING.bride} og ${WEDDING.groom} har godkjent den`
      )}
    </label>
  );
}

function OpenRsvp({ close }) {
  const t = useTx();
  const [name, setName] = useState(WEDDING.guest);
  const [coming, setComing] = useState(true);
  const [count, setCount] = useState(1);
  const [names, setNames] = useState("");
  const [note, setNote] = useState("");
  const [allow, setAllow] = useState(true);
  const [web, setWeb] = useState(""); // honeypot, hidden from people
  const [status, setStatus] = useState("form");

  const send = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const r = await apiPost({
        action: "rsvpOpen", isim: name.trim(), katilim: coming ? "Evet" : "Hayır",
        kisi: coming ? count : 0, gelenler: coming && count > 1 ? names.trim() : "",
        mesaj: note.trim(), izin: allow, web,
      });
      if (r.error) throw new Error(r.error);
      setStatus("done");
      adoptCode(r.kod);
      if (coming) confetti();
    } catch {
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <div className="rsvp" onClick={(e) => e.stopPropagation()}>
        <h3>{t("Teşekkür ederiz!", "Tusen takk!")}</h3>
        <p className="rsvp-sub">
          {coming
            ? t("Masalın en sıcak köşesinde yeriniz hazır; sizi görmek için sabırsızlanıyoruz.", "Plassen din i eventyrets varmeste hjørne står klar; vi gleder oss til å se deg.")
            : t("Yokluğunuz hissedilecek; o gece bir mumu da sizin için yakacağız.", "Vi kommer til å savne deg; den kvelden tenner vi et lys for deg.")}
        </p>
        <p className="rsvp-note">{t("Fikriniz değişirse bu cihazdan davetiyeyi açıp yanıtınızı güncelleyebilirsiniz.", "Hvis planene endrer seg, kan du åpne invitasjonen på denne enheten og oppdatere svaret.")}</p>
        <button className="send" type="button" onClick={close}>{t("Davetiyeye dön", "Tilbake til invitasjonen")}</button>
      </div>
    );
  }

  return (
    <form className="rsvp" onClick={(e) => e.stopPropagation()} onSubmit={send}>
      <h3>{t("Katılım bildirimi", "Svar på invitasjonen")}</h3>
      <label>
        {t("Adınız soyadınız", "Fornavn og etternavn")}
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} placeholder={t("ör. Ayşe Yılmaz", "f.eks. Kari Nordmann")} autoComplete="name" />
      </label>
      <div className="choice">
        <button type="button" className={coming ? "on" : ""} onClick={() => setComing(true)}>{t("Katılıyorum", "Jeg kommer")}</button>
        <button type="button" className={!coming ? "on" : ""} onClick={() => setComing(false)}>{t("Katılamıyorum", "Jeg kan dessverre ikke")}</button>
      </div>
      {coming && (
        <label>
          <span>{t("Kaç kişi geleceksiniz?", "Hvor mange kommer?")} <i>{t("(siz dahil)", "(deg selv medregnet)")}</i></span>
          <div className="stepper">
            <button type="button" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
            <b>{count}</b>
            <button type="button" onClick={() => setCount(Math.min(10, count + 1))}>+</button>
          </div>
        </label>
      )}
      {coming && count > 1 && (
        <label>
          <span>{t("Yanınızdakilerin isimleri", "Navn på dem du tar med")} <i>{t("(isteğe bağlı)", "(valgfritt)")}</i></span>
          <input value={names} onChange={(e) => setNames(e.target.value)} maxLength={300} placeholder={t("ör. Mehmet, Elif", "f.eks. Ola, Ingrid")} />
        </label>
      )}
      <label>
        <span>{t("Bize bir dilek bırakın", "Legg igjen et ønske til oss")} <i>{t("(isteğe bağlı)", "(valgfritt)")}</i></span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder={t("Dilekler, anılar, güzel sözler…", "Ønsker, minner, fine ord …")} />
      </label>
      {note.trim() && <ConsentBox allow={allow} setAllow={setAllow} />}
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={web} onChange={(e) => setWeb(e.target.value)} />
      <button className="send" type="submit" disabled={status === "sending"}>
        {status === "sending" ? t("Gönderiliyor…", "Sender …") : t("Gönder", "Send")}
      </button>
      {status === "error" && (
        <p className="rsvp-error">{t(
          `Gönderilemedi. Lütfen biraz sonra tekrar deneyin ya da ${WEDDING.bride} veya ${WEDDING.groom}'a doğrudan haber verin.`,
          `Kunne ikke sendes. Prøv igjen litt senere, eller gi beskjed direkte til ${WEDDING.bride} eller ${WEDDING.groom}.`
        )}</p>
      )}
      <button className="close" type="button" onClick={close} aria-label={t("Kapat", "Lukk")}>×</button>
    </form>
  );
}

function WhatsAppRsvp({ close }) {
  const t = useTx();
  const [name, setName] = useState(WEDDING.guest);
  const [coming, setComing] = useState(true);
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");

  const send = (e) => {
    e.preventDefault();
    const lines = [
      t(`${WEDDING.bride} & ${WEDDING.groom} düğünü – katılım bildirimi`, `Bryllupet til ${WEDDING.bride} & ${WEDDING.groom} – svar`),
      `${t("İsim", "Navn")}: ${name.trim()}`,
      coming ? t(`Katılıyorum 🎉 (${count} kişi)`, `Jeg kommer 🎉 (${count} pers.)`) : t("Maalesef katılamıyorum 💌", "Dessverre kan jeg ikke komme 💌"),
      note.trim() && `${t("Not", "Melding")}: ${note.trim()}`,
    ].filter(Boolean);
    window.open(`https://wa.me/${WEDDING.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
    if (coming) confetti();
    close();
  };

  return (
    <form className="rsvp" onClick={(e) => e.stopPropagation()} onSubmit={send}>
      <h3>{t("Katılım bildirimi", "Svar på invitasjonen")}</h3>
      <label>
        {t("Adınız", "Navn")}
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder={t("Ad Soyad", "Fornavn og etternavn")} />
      </label>
      <div className="choice">
        <button type="button" className={coming ? "on" : ""} onClick={() => setComing(true)}>{t("Katılıyorum", "Jeg kommer")}</button>
        <button type="button" className={!coming ? "on" : ""} onClick={() => setComing(false)}>{t("Katılamıyorum", "Jeg kan dessverre ikke")}</button>
      </div>
      {coming && (
        <label>
          {t("Kaç kişi?", "Hvor mange?")}
          <div className="stepper">
            <button type="button" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
            <b>{count}</b>
            <button type="button" onClick={() => setCount(Math.min(10, count + 1))}>+</button>
          </div>
        </label>
      )}
      <label>
        {t("Notunuz (isteğe bağlı)", "Melding (valgfritt)")}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} />
      </label>
      <button className="send" type="submit">{t("WhatsApp ile gönder", "Send med WhatsApp")}</button>
      <button className="close" type="button" onClick={close} aria-label={t("Kapat", "Lukk")}>×</button>
    </form>
  );
}
