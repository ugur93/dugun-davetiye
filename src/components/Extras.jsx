import { useEffect, useRef, useState } from "react";
import { WEDDING } from "../content.js";
import { apiEnabled, apiPost } from "../api.js";
import { adoptCode, refreshGuest, useGuest } from "../guest.js";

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
  const target = new Date(WEDDING.dateISO).getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((target - now) / 1000));
  const parts = [
    [Math.floor(s / 86400), "gün"],
    [Math.floor((s % 86400) / 3600), "saat"],
    [Math.floor((s % 3600) / 60), "dakika"],
    [s % 60, "saniye"],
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
  return { start, end, title: `${WEDDING.bride} & ${WEDDING.groom} Düğünü`, place: `${WEDDING.venue}, ${WEDDING.address}` };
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
  const sen = guest.hitap === "sen";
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

  const t = (senText, sizText) => (sen ? senText : sizText);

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
        <h3>Teşekkür ederiz!</h3>
        <p className="rsvp-sub">
          {coming
            ? t("Masalın en sıcak köşesinde yerin hazır; seni görmek için sabırsızlanıyoruz.", "Masalın en sıcak köşesinde yeriniz hazır; sizi görmek için sabırsızlanıyoruz.")
            : t("Yokluğun hissedilecek; o gece bir mumu da senin için yakacağız.", "Yokluğunuz hissedilecek; o gece bir mumu da sizin için yakacağız.")}
        </p>
        <p className="rsvp-note">{t("Yanıtını bu linkle istediğin zaman değiştirebilirsin.", "Yanıtınızı bu linkle istediğiniz zaman değiştirebilirsiniz.")}</p>
        <button className="send" type="button" onClick={close}>Davetiyeye dön</button>
      </div>
    );
  }

  return (
    <form className="rsvp" onClick={(e) => e.stopPropagation()} onSubmit={send}>
      <h3>Katılım bildirimi</h3>
      <p className="rsvp-sub">Sevgili {guest.isim}{prev ? t(", yanıtını güncelleyebilirsin", ", yanıtınızı güncelleyebilirsiniz") : ""}</p>

      <div className="choice">
        <button type="button" className={coming ? "on" : ""} onClick={() => setComing(true)}>
          {family ? "Katılıyoruz" : "Katılıyorum"}
        </button>
        <button type="button" className={!coming ? "on" : ""} onClick={() => setComing(false)}>
          {family ? "Katılamıyoruz" : "Katılamıyorum"}
        </button>
      </div>

      {coming && family && (
        <>
          <label>
            Kaç kişi geliyorsunuz?
            <div className="stepper">
              <button type="button" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
              <b>{count}</b>
              <button type="button" onClick={() => setCount(Math.min(guest.max, count + 1))}>+</button>
              <span className="max">en fazla {guest.max}</span>
            </div>
          </label>
          <label>
            Gelenlerin isimleri <i>(isteğe bağlı)</i>
            <div className="names">
              {Array.from({ length: count }, (_, i) => (
                <input
                  key={i}
                  value={names[i] || ""}
                  maxLength={40}
                  placeholder={`${i + 1}. kişi`}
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
            +1 ile geleceğim
          </label>
          {plusOne && (
            <label>
              +1'in adı <i>(isteğe bağlı)</i>
              <input value={plusName} maxLength={40} onChange={(e) => setPlusName(e.target.value)} placeholder="Ad Soyad" />
            </label>
          )}
        </>
      )}

      <label>
        {t("Bize bir dilek bırak", "Bize bir dilek bırakın")} <i>(isteğe bağlı)</i>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="Dilekler, anılar, güzel sözler…" />
      </label>
      {note.trim() && (
        <label className="check small">
          <input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} />
          Mesajım, Fatma ile Uğur'un onayıyla davetiyedeki Dilek Defteri'nde gösterilebilir
        </label>
      )}

      <button className="send" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Gönderiliyor…" : prev ? "Yanıtı güncelle" : "Gönder"}
      </button>
      {status === "error" && <p className="rsvp-error">Gönderilemedi, lütfen biraz sonra tekrar deneyin.</p>}
      <button className="close" type="button" onClick={close} aria-label="Kapat">×</button>
    </form>
  );
}

// General link: name + answer go to the Sheet (action rsvpOpen). The returned
// code is remembered, so next time the personal form opens with the answer.
function OpenRsvp({ close }) {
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
        <h3>Teşekkür ederiz!</h3>
        <p className="rsvp-sub">
          {coming
            ? "Masalın en sıcak köşesinde yeriniz hazır; sizi görmek için sabırsızlanıyoruz."
            : "Yokluğunuz hissedilecek; o gece bir mumu da sizin için yakacağız."}
        </p>
        <p className="rsvp-note">Fikriniz değişirse bu cihazdan davetiyeyi açıp yanıtınızı güncelleyebilirsiniz.</p>
        <button className="send" type="button" onClick={close}>Davetiyeye dön</button>
      </div>
    );
  }

  return (
    <form className="rsvp" onClick={(e) => e.stopPropagation()} onSubmit={send}>
      <h3>Katılım bildirimi</h3>
      <label>
        Adınız soyadınız
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} placeholder="ör. Ayşe Yılmaz" autoComplete="name" />
      </label>
      <div className="choice">
        <button type="button" className={coming ? "on" : ""} onClick={() => setComing(true)}>Katılıyorum</button>
        <button type="button" className={!coming ? "on" : ""} onClick={() => setComing(false)}>Katılamıyorum</button>
      </div>
      {coming && (
        <label>
          <span>Kaç kişi geleceksiniz? <i>(siz dahil)</i></span>
          <div className="stepper">
            <button type="button" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
            <b>{count}</b>
            <button type="button" onClick={() => setCount(Math.min(10, count + 1))}>+</button>
          </div>
        </label>
      )}
      {coming && count > 1 && (
        <label>
          <span>Yanınızdakilerin isimleri <i>(isteğe bağlı)</i></span>
          <input value={names} onChange={(e) => setNames(e.target.value)} maxLength={300} placeholder="ör. Mehmet, Elif" />
        </label>
      )}
      <label>
        <span>Bize bir dilek bırakın <i>(isteğe bağlı)</i></span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="Dilekler, anılar, güzel sözler…" />
      </label>
      {note.trim() && (
        <label className="check small">
          <input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} />
          Mesajım, Fatma ile Uğur'un onayıyla davetiyedeki Dilek Defteri'nde gösterilebilir
        </label>
      )}
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={web} onChange={(e) => setWeb(e.target.value)} />
      <button className="send" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Gönderiliyor…" : "Gönder"}
      </button>
      {status === "error" && (
        <p className="rsvp-error">Gönderilemedi. Lütfen biraz sonra tekrar deneyin ya da {WEDDING.bride} veya {WEDDING.groom}'a doğrudan haber verin.</p>
      )}
      <button className="close" type="button" onClick={close} aria-label="Kapat">×</button>
    </form>
  );
}

function WhatsAppRsvp({ close }) {
  const [name, setName] = useState(WEDDING.guest);
  const [coming, setComing] = useState(true);
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");

  const send = (e) => {
    e.preventDefault();
    const lines = [
      `${WEDDING.bride} & ${WEDDING.groom} düğünü – katılım bildirimi`,
      `İsim: ${name.trim()}`,
      coming ? `Katılıyorum 🎉 (${count} kişi)` : "Maalesef katılamıyorum 💌",
      note.trim() && `Not: ${note.trim()}`,
    ].filter(Boolean);
    window.open(`https://wa.me/${WEDDING.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
    if (coming) confetti();
    close();
  };

  return (
    <form className="rsvp" onClick={(e) => e.stopPropagation()} onSubmit={send}>
      <h3>Katılım bildirimi</h3>
      <label>
        Adınız
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="Ad Soyad" />
      </label>
      <div className="choice">
        <button type="button" className={coming ? "on" : ""} onClick={() => setComing(true)}>Katılıyorum</button>
        <button type="button" className={!coming ? "on" : ""} onClick={() => setComing(false)}>Katılamıyorum</button>
      </div>
      {coming && (
        <label>
          Kaç kişi?
          <div className="stepper">
            <button type="button" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
            <b>{count}</b>
            <button type="button" onClick={() => setCount(Math.min(10, count + 1))}>+</button>
          </div>
        </label>
      )}
      <label>
        Notunuz (isteğe bağlı)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} />
      </label>
      <button className="send" type="submit">WhatsApp ile gönder</button>
      <button className="close" type="button" onClick={close} aria-label="Kapat">×</button>
    </form>
  );
}
