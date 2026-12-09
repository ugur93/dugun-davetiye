import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import Book from "./components/Book.jsx";
import { buildPages, invitePage, mapSpread } from "./components/Pages.jsx";
import { apiEnabled, apiGet } from "./api.js";
import { greetingName, isPlural, isSen, useGuest } from "./guest.js";
import Envelope from "./components/Envelope.jsx";
import Background, { bgReady } from "./components/Background.jsx";
import { Rsvp, confetti, rsvpAvailable } from "./components/Extras.jsx";
import { WEDDING } from "./content.js";
import { setSfxMuted, unlockSfx } from "./sound.js";
import { pick, setLang, useLang, useTx } from "./i18n.js";

// Approved guestbook messages, fetched once while the names intro is showing.
const messagesReady = apiEnabled
  ? Promise.race([
      apiGet("messages").then((m) => (Array.isArray(m) ? m : [])).catch(() => []),
      new Promise((r) => setTimeout(() => r([]), 6000)),
    ])
  : Promise.resolve([]);

const spreadFromPath = (pathname, SPREADS) => {
  const m = pathname.match(/^\/sayfa\/(\d+)/);
  return m ? Math.min(Math.max(+m[1], 1), SPREADS) : 0;
};

// Gentle fade-in so the music doesn't start abruptly.
function fadeIn(a, ms = 1500) {
  const t0 = Date.now();
  const id = setInterval(() => {
    a.volume = Math.max(0, Math.min(1, (Date.now() - t0) / ms));
    if (a.volume >= 1 || a.paused) clearInterval(id);
  }, 50);
}

export default function Invitation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const guest = useGuest();
  const lang = useLang();
  const t = useTx();
  const [messages, setMessages] = useState(null); // null until loaded
  useEffect(() => {
    messagesReady.then(setMessages);
  }, []);
  const pages = useMemo(() => buildPages(messages || []), [messages]);
  const SPREADS = pages.length / 2;
  const MAP_SPREAD = mapSpread(pages); // map (left) + countdown (right)
  const INVITE = invitePage(pages); // page index of the invitation (date, place)
  const spread = spreadFromPath(pathname, SPREADS);

  // envelope → book. Deep links go straight to the book.
  const [phase, setPhase] = useState(spread > 0 ? "book" : "names");
  const [ready, setReady] = useState(false); // cover, paper and messages loaded
  const [opening, setOpening] = useState(false); // envelope opening → cover opening
  // Tapping a page zooms the book in on it (side 0 = left, 1 = right).
  const [zoomed, setZoomed] = useState(false);
  const [side, setSide] = useState(0);
  const [zoomFit, setZoomFit] = useState({ s: 2, dy: 0, pw: 0, ph: 0, cy: 0 });
  const pendingSide = useRef(null);
  const focusRef = useRef(null);
  // Story mode: the book zooms in on one page at a time and turns by itself.
  const [auto, setAuto] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false); // tab in the background
  const [coach, setCoach] = useState(false); // one-time "how it works" tip
  const [finished, setFinished] = useState(false);
  const storyStarted = useRef(false);
  const lastTurn = useRef(0);
  // "Yer" on the invitation rolls the book to the map; remember where to return.
  const [returnTo, setReturnTo] = useState(null);
  const roll = useRef(null); // { target, dir } while pages are rolling
  const zoomAfterRoll = useRef(null); // page to zoom in on when a roll ends
  const [rolling, setRolling] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hasMusic, setHasMusic] = useState(false);
  const audio = useRef(null);
  const userMuted = useRef(false);

  // The envelope waits while the cover, paper and table video load
  // (at least 1.2 s, at most 6 s), so the book appears without popping in.
  useEffect(() => {
    if (phase !== "names") return;
    let done = false;
    const show = () => !done && (done = true, setReady(true));
    const img = (file) => new Promise((r) => {
      if (!file) return r();
      const i = new Image();
      i.onload = i.onerror = r;
      i.src = import.meta.env.BASE_URL + file;
    });
    const minimum = new Promise((r) => setTimeout(r, 1200));
    Promise.all([minimum, bgReady, messagesReady, img(WEDDING.cover), img(WEDDING.paper)]).then(show);
    const cap = setTimeout(show, 6000);
    return () => {
      done = true;
      clearTimeout(cap);
    };
  }, [phase]);

  // Music starts as soon as the book opens, however it was opened.
  const prevSpread = useRef(spread);
  useEffect(() => {
    const before = prevSpread.current;
    prevSpread.current = spread;
    if (before === spread) return;
    if (before === 0) startMusic(); // the first page just opened
    if (!spread) setZoomed(false);
    // while zoomed, turning forward shows the new left page, back the right page
    setSide(pendingSide.current ?? (spread > before ? 0 : 1));
    pendingSide.current = null;
  }, [spread]);

  // Zoom so one page fills the space between the top buttons and the
  // arrows at the bottom, centred in that space.
  const TOP = 76, BOTTOM = 150;
  const measureZoom = () => {
    const el = focusRef.current;
    const w = el?.offsetWidth;
    if (!w) return;
    const h = w / 1.5;
    const s = Math.min((innerWidth * 0.96) / (w / 2), (innerHeight - TOP - BOTTOM - 12) / h);
    const r = el.parentElement.getBoundingClientRect(); // the stage is never zoomed
    const centre = r.top + r.height / 2;
    const cy = (TOP + innerHeight - BOTTOM) / 2;
    // pw/ph/cy: where the zoomed page sits on screen, for the spotlight around it
    setZoomFit({ s, dy: cy - centre, pw: (w / 2) * s, ph: h * s, cy });
  };
  useEffect(() => {
    if (!zoomed) return;
    addEventListener("resize", measureZoom);
    return () => removeEventListener("resize", measureZoom);
  }, [zoomed]);
  const zoomTo = (pageIndex) => {
    measureZoom();
    setSide(pageIndex % 2);
    setZoomed(true);
  };

  // Start story mode once the book has opened (after the cover animation),
  // or right away when the visitor arrives on a page link.
  const startStory = (delay) => {
    if (storyStarted.current) return;
    storyStarted.current = true;
    setTimeout(() => {
      zoomTo(0);
      setAuto(true);
      setPaused(false);
      setCoach(true);
    }, delay);
  };
  useEffect(() => {
    if (phase === "book" && spread > 0) startStory(spread === 1 ? 1900 : 900);
  }, [phase, spread > 0]);
  useEffect(() => {
    if (!coach) return;
    const t = setTimeout(() => setCoach(false), 7000);
    return () => clearTimeout(t);
  }, [coach]);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  // Answering the invitation stops the autoplay.
  useEffect(() => {
    const on = () => setAuto(false);
    addEventListener("rsvp:open", on);
    return () => removeEventListener("rsvp:open", on);
  }, []);

  // Music from the very start: browsers only allow sound after a touch, so it
  // starts on the first interaction anywhere (also when the lily is dragged,
  // or the page was opened straight on a /sayfa/1 link).
  useEffect(() => {
    const events = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
    const off = () => events.forEach((ev) => document.removeEventListener(ev, onTap, true));
    function onTap(e) {
      if (e.target.closest?.(".music")) return off(); // the music button decides itself
      if (userMuted.current || (audio.current && !audio.current.paused)) return off();
      // iOS only lets some events start sound, so keep trying until it plays
      unlockSfx();
      startMusic();
    }
    events.forEach((ev) => document.addEventListener(ev, onTap, true));
    return off;
  }, []);

  const go = (n) => {
    const next = Math.min(Math.max(n, 0), SPREADS);
    if (next === spread) return;
    navigate(next ? `/sayfa/${next}` : "/");
  };

  // Background music starts when the first page opens, unless the visitor
  // muted it with the music button.
  const startMusic = () => {
    const a = audio.current;
    if (!a || !a.paused || userMuted.current) return;
    if (a.currentTime < WEDDING.musicStart) a.currentTime = WEDDING.musicStart;
    a.volume = 0;
    a.play().then(() => fadeIn(a)).catch(() => {});
  };
  const open = () => {
    unlockSfx();
    startMusic(); // called inside the tap itself, which iOS Safari requires
    go(1);
  };
  // The lily is turned (music starts if it was a tap); when the card has been
  // read, it fades away, the book appears on the table and its cover opens.
  const turnFlower = (byTap) => {
    if (byTap) { unlockSfx(); startMusic(); }
  };
  const enterBook = (byTap) => {
    if (opening || phase !== "names") return;
    if (byTap) { unlockSfx(); startMusic(); }
    setOpening(true);
    setTimeout(() => setPhase("book"), 800);
    setTimeout(() => { go(1); setOpening(false); }, 800 + 1500);
  };
  // Turn the pages one by one (quickly) until `target` is open.
  const rollTo = (target) => {
    if (target === spread || roll.current) return;
    setZoomed(false);
    roll.current = { target, dir: target > spread ? 1 : -1 };
    setRolling(true);
    go(spread + roll.current.dir);
  };
  const onFlipped = (s) => {
    if (s !== spread) go(s);
    const r = roll.current;
    if (!r) return;
    if (s === r.target) {
      roll.current = null;
      setRolling(false);
      if (zoomAfterRoll.current != null) {
        const page = zoomAfterRoll.current;
        zoomAfterRoll.current = null;
        setTimeout(() => zoomTo(page), 150);
      }
    } else setTimeout(() => go(s + r.dir), 80);
  };
  const goToMap = () => {
    if (spread === MAP_SPREAD) return;
    setAuto(false);
    setReturnTo(spread);
    rollTo(MAP_SPREAD);
  };
  // "Davetiyeye geç": jump over the story to the page with the date and place,
  // then carry on reading from there.
  const skipToInvite = () => {
    setCoach(false);
    const target = Math.floor(INVITE / 2) + 1;
    setAuto(true);
    setPaused(false);
    if (target === spread) return zoomTo(INVITE);
    zoomAfterRoll.current = INVITE;
    rollTo(target);
  };
  const goBack = () => {
    const back = returnTo;
    setReturnTo(null);
    if (back) rollTo(back);
  };
  useEffect(() => {
    addEventListener("goto:map", goToMap);
    return () => removeEventListener("goto:map", goToMap);
  });
  // The "back" shortcut only makes sense while the map spread is open.
  useEffect(() => {
    if (!rolling && returnTo && spread !== MAP_SPREAD) setReturnTo(null);
  }, [spread, rolling]);

  // While zoomed, step page by page; otherwise spread by spread.
  const turnedJustNow = () => {
    if (Date.now() - lastTurn.current < 700) return true;
    lastTurn.current = Date.now();
    return false;
  };
  const next = () => {
    if (!spread) return open();
    if (turnedJustNow()) return;
    if (zoomed && side === 0) return setSide(1);
    // set the side together with the turn so no render shows a wrong page index
    if (zoomed) { pendingSide.current = 0; setSide(0); }
    go(spread + 1);
  };
  const prev = () => {
    if (turnedJustNow()) return;
    if (zoomed && side === 1) return setSide(0);
    if (zoomed) { pendingSide.current = 1; setSide(1); }
    go(spread - 1);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") unzoom();
      if (e.key === " " && spread) { e.preventDefault(); togglePlay(); }
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const toggleMusic = () => {
    const a = audio.current;
    if (!a) return;
    userMuted.current = !a.paused;
    setSfxMuted(userMuted.current);
    if (a.paused) {
      a.volume = 1;
      a.play().catch(() => {});
    } else a.pause();
  };


  const last = spread === SPREADS && (!zoomed || side === 1);

  // Which page is in front: index into `pages` (0-based).
  const pageIdx = spread ? 2 * (spread - 1) + (zoomed ? side : 0) : -1;
  const Current = pages[pageIdx];
  const running = auto && zoomed && !paused && !hidden && !rolling && phase === "book";

  // Arriving on the RSVP page ends the autoplay with a little celebration.
  useEffect(() => {
    if (!auto || !zoomed || rolling || !Current?.stop) return;
    setAuto(false);
    if (!finished) {
      setFinished(true);
      setTimeout(() => confetti(80), 900);
    }
  }, [pageIdx, auto, zoomed]);

  const unzoom = () => {
    setZoomed(false);
    setAuto(false);
  };
  const togglePlay = () => {
    setCoach(false);
    if (!zoomed) {
      zoomTo(Math.max(pageIdx, 0));
      setAuto(true);
      return setPaused(false);
    }
    if (!auto) {
      setAuto(true);
      return setPaused(false);
    }
    setPaused((p) => !p);
  };
  // Zoomed in: a tap on the left quarter of the screen goes back, anywhere else forward.
  const onPageTap = (x) => {
    setCoach(false);
    x < innerWidth * 0.28 ? prev() : next();
  };
  const playLabel = !zoomed || !auto ? t("Oynat", "Spill av") : paused ? t("Devam", "Fortsett") : t("Durdur", "Pause");

  return (
    <>
      <Background />

      <Envelope
        show={phase === "names"}
        ready={ready}
        name={greetingName(guest)}
        plural={isPlural(guest)}
        sen={isSen(guest)}
        onTurn={turnFlower}
        onProceed={enterBook}
      />

      <audio
        ref={audio}
        preload="auto"
        onLoadedMetadata={(e) => {
          setHasMusic(true);
          if (e.currentTarget.currentTime < WEDDING.musicStart) e.currentTarget.currentTime = WEDDING.musicStart;
        }}
        loop
        onTimeUpdate={(e) => {
          // the native loop restarts at 0:00; skip the quiet intro again
          const a = e.currentTarget;
          if (!a.paused && a.currentTime < WEDDING.musicStart - 0.5) a.currentTime = WEDDING.musicStart;
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        {WEDDING.music.map((file) => (
          <source key={file} src={import.meta.env.BASE_URL + file} type={file.endsWith(".mp3") ? "audio/mpeg" : "audio/mp4"} />
        ))}
      </audio>
      {hasMusic && (
        <button className={`music${playing ? "" : " muted"}`} onClick={toggleMusic} aria-label={t("Müziği aç/kapat", "Musikk av/på")}>
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" /></svg>
          {!playing && <span className="slash" />}
        </button>
      )}

      {/* language: Türkçe / Norsk */}
      <div className={`lang${zoomed && spread ? " hide" : ""}`} role="group" aria-label="Dil / Språk">
        {[["tr", "TR"], ["no", "NO"]].map(([code, label]) => (
          <button key={code} className={lang === code ? "on" : ""} onClick={() => setLang(code)} aria-pressed={lang === code}>{label}</button>
        ))}
      </div>

      <main>
        <div className={`stage${phase === "book" ? " show" : ""}`}>
          <div
            ref={focusRef}
            className="focus"
            style={zoomed && spread ? { transform: `translateY(${zoomFit.dy}px) scale(${zoomFit.s}) translateX(${side ? -25 : 25}%)` } : undefined}
          >
            <div className={`tilt${spread ? " open" : ""}${zoomed && spread ? " zoomed" : ""}`}>
              {messages && <Book
                pages={pages}
                spread={spread}
                zoomed={zoomed && spread > 0}
                onOpen={open}
                onZoom={zoomTo}
                onTap={onPageTap}
                onSwipe={(dir) => (dir > 0 ? next() : prev())}
                fast={rolling}
                onFlip={onFlipped}
              />}
            </div>
          </div>
        </div>
      </main>

      {!spread && (
        <div className={`open-cta${phase === "book" && !opening ? " show" : ""}`}>
          <p className="cover-date">{pick(WEDDING, "dateText", lang)} · {WEDDING.venue.split("·")[0].trim()}, {WEDDING.city}</p>
          <button className="open-btn" onClick={open}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" />
            </svg>
            {t("Davetiyeyi aç", "Åpne invitasjonen")}
          </button>

        </div>
      )}

      {/* story progress: one segment per page, the current one fills while it is read */}
      {spread > 0 && zoomed && (
        <div className="story-bar" aria-hidden="true">
          {pages.map((P, i) => (
            <span key={i} className={i < pageIdx ? "done" : ""}>
              {i === pageIdx && (
                <i
                  key={`${pageIdx}-${auto}`}
                  className={auto && !P.stop ? "run" : "full"}
                  style={{ "--d": `${P.duration || 9000}ms`, animationPlayState: running ? "running" : "paused" }}
                  onAnimationEnd={() => auto && next()}
                />
              )}
            </span>
          ))}
        </div>
      )}

      {/* spotlight: everything around the page being read is dimmed */}
      {spread > 0 && zoomed && zoomFit.pw > 0 && (
        <div
          className={`spotlight${rolling ? " off" : ""}`}
          style={{ width: zoomFit.pw, height: zoomFit.ph, left: (innerWidth - zoomFit.pw) / 2, top: zoomFit.cy - zoomFit.ph / 2 }}
        />
      )}

      {spread > 0 && zoomed && pageIdx >= 0 && pageIdx < INVITE && !rolling && (
        <button className="skip" onClick={skipToInvite}>
          {t("Davetiyeye geç", "Hopp til invitasjonen")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l6 6-6 6M13 6l6 6-6 6" /></svg>
        </button>
      )}

      {/* footer: what to do now, and big page controls everyone can see */}
      <nav className={`ui${spread ? " show" : ""}${zoomed && spread ? " zoomed" : ""}`}>
        <p className="hint">
          {!zoomed
            ? t("Okumak için bir sayfaya dokunun", "Trykk på en side for å lese")
            : finished && Current?.stop
              ? rsvpAvailable(guest)
                ? t("Masalın sonu… katılımınızı bildirmeyi unutmayın", "Slutten på eventyret … husk å svare på invitasjonen")
                : t("Masalın sonu… takviminize eklemeyi unutmayın", "Slutten på eventyret … husk å legge det i kalenderen")
              : running
                ? t("Sayfalar kendiliğinden çevrilir", "Sidene blar seg selv")
                : t("Durduruldu · devam etmek için ▶", "Pause · trykk ▶ for å fortsette")}
        </p>
        {spread > 0 && (
          <div className="controls">
            <button className="ctl" onClick={() => { setCoach(false); prev(); }} aria-label={t("Önceki sayfa", "Forrige side")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <button className={`ctl play${running ? "" : " off"}`} onClick={togglePlay} aria-label={playLabel}>
              {running
                ? <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1" /><rect x="13.5" y="5" width="4" height="14" rx="1" /></svg>
                : <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z" /></svg>}
            </button>
            <button className={`ctl next${last ? " dim" : ""}${!running && !last ? " glow" : ""}`} onClick={() => { setCoach(false); next(); }} disabled={last} aria-label={t("Sonraki sayfa", "Neste side")}>
              {t("İleri", "Neste")}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        )}
        {spread > 0 && (
          <p className="counter">{t("Sayfa", "Side")} {Math.max(pageIdx, 0) + 1} / {pages.length}</p>
        )}
        {!zoomed && (spread === MAP_SPREAD ? (
          <a className="btn" href={WEDDING.mapsUrl} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.3" /></svg>
            {t("Yol tarifi al", "Veibeskrivelse")}
          </a>
        ) : (
          <button className="btn" onClick={goToMap}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.3" /></svg>
            {t("Yol tarifi al", "Veibeskrivelse")}
          </button>
        ))}
      </nav>

      {coach && zoomed && spread > 0 && (
        <div className="coach" onClick={() => setCoach(false)}>
          <b>{t("Masal kendiliğinden ilerler", "Eventyret blar seg selv")}</b>
          {lang === "no"
            ? <span>Vil du ikke vente? Trykk på siden: <em>høyre</em> for neste, <em>venstre kant</em> for tilbake.</span>
            : <span>Beklemek istemezseniz sayfaya dokunun: <em>sağ</em> ileri, <em>sol kenar</em> geri.</span>}
          <span>{t("❚❚ ile durdurabilirsiniz.", "❚❚ setter på pause.")}</span>
        </div>
      )}

      {zoomed && spread > 0 && (
        <button className="unzoom" onClick={unzoom} aria-label={t("Kitabın tamamını göster", "Vis hele boken")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M8 10.5h5" />
          </svg>
        </button>
      )}

      {returnTo && spread === MAP_SPREAD && !rolling && (
        <button className="go-back" onClick={goBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 6l-6 6 6 6M4 12h16" />
          </svg>
          {t("Kaldığın yere dön", "Tilbake dit du var")}
        </button>
      )}

      <Rsvp />
    </>
  );
}
