import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import Book from "./components/Book.jsx";
import { buildPages, invitePage } from "./components/Pages.jsx";
import { greetingName, useGuest } from "./guest.js";
import Start from "./components/Start.jsx";
import Background, { bgReady } from "./components/Background.jsx";
import { WEDDING } from "./content.js";
import { useCamera } from "./room.js";
import { useTilt } from "./tilt.js";
import { setAmbience, setSfxMuted, unlockSfx } from "./sound.js";
import { pick, setLang, useLang, useTx } from "./i18n.js";

const spreadFromPath = (pathname, SPREADS) => {
  const m = pathname.match(/^\/sayfa\/(\d+)/);
  return m ? Math.min(Math.max(+m[1], 1), SPREADS) : 0;
};

// Gentle fade-in so the music doesn't start abruptly.
function fadeIn(a, ms = 500) {
  const t0 = Date.now();
  const id = setInterval(() => {
    a.volume = Math.max(0, Math.min(1, (Date.now() - t0) / ms));
    if (a.volume >= 1 || a.paused) clearInterval(id);
  }, 50);
}

// after the tap we lean over the closed book, and it opens there: page 1 is in its place at once
const LEAN_MS = 1600, OPEN_MS = 1500, SIDE_MS = 700;

export default function Invitation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useTilt();
  const guest = useGuest();
  const lang = useLang();
  const t = useTx();
  const pages = useMemo(() => buildPages(), []);
  const SPREADS = pages.length / 2;
  const INVITE = invitePage(pages); // page index of the invitation (date, place)
  const spread = spreadFromPath(pathname, SPREADS);

  // the closed book on the table ("names") → the book. Deep links go straight to the book.
  const [phase, setPhase] = useState(spread > 0 ? "book" : "names");
  const [ready, setReady] = useState(false); // cover and paper loaded
  // Tapping a page zooms the book in on it (side 0 = left, 1 = right).
  const [zoomed, setZoomed] = useState(false);
  // pop-ups wait for the first zoom: the two-page view the book opens on only flashes by
  const [zoomedOnce, setZoomedOnce] = useState(false);
  const [side, setSide] = useState(0);
  const [zoomFit, setZoomFit] = useState({ s: 2, dy: 0, pw: 0, ph: 0, cy: 0 });
  const pendingSide = useRef(null);
  // while zoomed, turning forward shows the new left page, back the right page
  // (set in the same render as the new spread, so no wrong page flashes by)
  const [sideSpread, setSideSpread] = useState(spread);
  if (sideSpread !== spread) {
    setSideSpread(spread);
    setSide(pendingSide.current ?? (spread > sideSpread ? 0 : 1));
  }
  const [turning, setTurning] = useState(false); // a sheet is in the air, or the view goes to the other page
  const [moved, setMoved] = useState(false);
  useEffect(() => { if (turning) setMoved(true); }, [turning]);
  useEffect(() => { if (!zoomed) setMoved(false); }, [zoomed]);
  const focusRef = useRef(null);
  const [rise, setRise] = useState(false); // from leaning over the closed book until it is open
  const [landed, setLanded] = useState(spread > 0); // the real book has taken the painted one's place
  const [over, setOver] = useState(null); // meanwhile: the side of the book we are above (0 left, 1 right: the cover)
  // Story mode: the book zooms in on one page at a time and turns by itself.
  const [auto, setAuto] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false); // tab in the background
  const [coach, setCoach] = useState(false); // one-time "how it works" tip
  const storyStarted = useRef(false);
  const lastTurn = useRef(0);
  // "Yer" on the invitation rolls the book to the map; remember where to return.
  const roll = useRef(null); // { target, dir } while pages are rolling
  const zoomAfterRoll = useRef(null); // page to zoom in on when a roll ends
  const [rolling, setRolling] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hasMusic, setHasMusic] = useState(false);
  const audio = useRef(null);
  const userMuted = useRef(false);

  // The start waits while the cover, paper and table picture load
  // (at least 0.6 s, at most 6 s), so the book appears without popping in.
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
    const minimum = new Promise((r) => setTimeout(r, 600));
    Promise.all([minimum, bgReady, img(WEDDING.cover), img("resimler/kapak-duz.webp"), img(WEDDING.paper.left[0]), img(WEDDING.paper.right[0])]).then(show);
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
    pendingSide.current = null;
  }, [spread]);

  // Zoom so one page fills the space between the top buttons and the
  // arrows at the bottom, centred in that space.
  const TOP = 76, BOTTOM = 128;
  const measureZoom = () => {
    const el = focusRef.current;
    const w = el?.offsetWidth;
    if (!w) return;
    const h = w / 1.5;
    const s = Math.min((innerWidth * 0.96) / (w / 2), (innerHeight - TOP - BOTTOM - 12) / h);
    // where the stage rests, also while it is still moving there
    const stage = el.parentElement;
    const centre = stage.offsetTop + stage.offsetHeight / 2;
    const cy = (TOP + innerHeight - BOTTOM) / 2;
    // pw/ph/cy: where the zoomed page sits on screen, for the spotlight around it
    const fit = { s, dy: cy - centre, pw: (w / 2) * s, ph: h * s, cy };
    setZoomFit(fit);
    return fit;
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
    setZoomedOnce(true);
  };

  // Start story mode once the book has opened (after the cover animation),
  // or right away when the visitor arrives on a page link.
  const startStory = (delay) => {
    if (storyStarted.current) return;
    storyStarted.current = true;
    const read = () => { setAuto(true); setPaused(false); setCoach(true); };
    setTimeout(() => { zoomTo(0); if (!rise) read(); }, delay);
    if (rise) setTimeout(read, OPEN_MS); // once the cover has turned over
  };
  useEffect(() => {
    if (phase === "book" && spread > 0) startStory(rise ? 0 : 900);
  }, [phase, spread > 0]);
  useEffect(() => {
    if (!coach) return;
    const t = setTimeout(() => setCoach(false), 5000);
    return () => clearTimeout(t);
  }, [coach]);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  // Music from the very start: browsers only allow sound after a touch, so it
  // starts on the first interaction anywhere (also when
  // the page was opened straight on a /sayfa/1 link).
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
  // From the start we lean over the closed book: a flat picture of its cover, which stays
  // sharp while the view moves. Above it the real book takes its place, and only then it opens. Where the screen is too narrow for both pages, the view
  // follows the cover as it turns.
  const enterBook = (byTap) => {
    if (phase !== "names") return;
    if (byTap) { unlockSfx(); startMusic(); }
    setPhase("book");
    setRise(true);
    const fit = measureZoom();
    setOver(fit && innerWidth / 2 + fit.pw * 1.4 > innerWidth ? 1 : 0);
    setTimeout(() => setLanded(true), LEAN_MS);
    const open = LEAN_MS + 400;
    setTimeout(() => { setOver(0); go(1); navigator.vibrate?.(25); }, open);
    setTimeout(() => { setRise(false); setOver(null); }, open + OPEN_MS);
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
  // While zoomed, step page by page; otherwise spread by spread.
  const turnedJustNow = () => {
    if (Date.now() - lastTurn.current < 700) return true;
    lastTurn.current = Date.now();
    return false;
  };
  const next = () => {
    if (!spread) return open();
    if (turnedJustNow()) return;
    if (zoomed) setNear(true);
    if (zoomed && side === 0) return setSide(1);
    if (zoomed) pendingSide.current = 0;
    go(spread + 1);
  };
  const prev = () => {
    if (turnedJustNow()) return;
    if (zoomed) setNear(true);
    if (zoomed && side === 1) return setSide(0);
    if (zoomed) pendingSide.current = 1;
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

  // what is heard softly under the music, and the light in the room, follow the story
  const [place, setPlace] = useState("start");
  const placeNow = phase !== "book" || !spread ? "start" : rolling ? null : ["lake", "garden", "meadow", "sea", "royal", "night"][pageIdx];
  useEffect(() => { // a moment later: while a page turns, the page number passes through others
    if (!placeNow) return;
    const id = setTimeout(() => setPlace(placeNow), 200);
    return () => clearTimeout(id);
  }, [placeNow]);
  useEffect(() => { setAmbience(hidden ? null : place); }, [place, hidden]);
  useEffect(() => {
    if (place === "night") navigator.vibrate?.([12, 90, 12]); // Android only
  }, [place]);

  // Arriving on the invitation page (the last one) ends the autoplay.
  useEffect(() => {
    if (!auto || !zoomed || rolling || !Current?.stop) return;
    setAuto(false);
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
  // reading a page or sitting back, the book stays where it lies on the table
  const reading = (zoomed && spread > 0) || over !== null;
  const wasReading = useRef(false);
  const lean = reading !== wasReading.current;
  useEffect(() => { wasReading.current = reading; }, [reading]);
  // one page fills the screen: the view stays, and every step turns a page over
  const single = zoomFit.pw > 0 && zoomFit.pw * 1.35 > innerWidth;
  const [near, setNear] = useState(false); // the view has come down to the page
  useEffect(() => {
    if (!zoomed) return setNear(false);
    const id = setTimeout(() => setNear(true), 1150);
    return () => clearTimeout(id);
  }, [zoomed]);
  const solo = single && spread > 0 && !rolling && (rise || (zoomed && near));
  useCamera(focusRef, reading && zoomFit.pw ? { ...zoomFit, side: solo || (rise && single) ? 1 : over ?? side } : spread ? null : "start", rise ? (spread ? OPEN_MS : LEAN_MS) : lean ? 1100 : single ? 0 : SIDE_MS, solo && { side });

  const playLabel = !zoomed || !auto ? t("Oynat", "Spill av") : paused ? t("Devam", "Fortsett") : t("Durdur", "Pause");

  return (
    <>
      <Background stage={phase === "book" ? "table" : ready ? "room" : "card"} light={place} still={reading} landed={landed} spread={spread} />

      <Start show={phase === "names" && ready} name={greetingName(guest)} onOpen={enterBook} />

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
      <div className={`lang${reading ? " hide" : ""}`} role="group" aria-label="Dil / Språk">
        {[["tr", "TR"], ["no", "NO"]].map(([code, label]) => (
          <button key={code} className={lang === code ? "on" : ""} onClick={() => setLang(code)} aria-pressed={lang === code}>{label}</button>
        ))}
      </div>

      <div className={`table-dim${turning && zoomed && !rolling ? " on" : ""}`} />
      <main>
        <div className={`stage${phase === "book" ? " show" : ""}`}>
          <div
            ref={focusRef}
            className="focus"
          >
            {(phase === "names" || !landed || rise) && (
              <img className="flat-cover" src={import.meta.env.BASE_URL + "resimler/kapak-duz.webp"} alt="" style={{ opacity: spread ? 0 : 1 }} />
            )}
            <div className={`tilt${landed ? "" : " waiting"}${spread ? " open" : ""}${zoomed && spread ? " zoomed" : ""}`}>
              <Book
                pages={pages}
                spread={spread}
                side={side}
                solo={solo}
                onTurn={setTurning}
                zoomed={zoomed && spread > 0}
                onOpen={open}
                onZoom={zoomTo}
                onTap={onPageTap}
                onSwipe={(dir) => (dir > 0 ? next() : prev())}
                fast={rolling}
                slow={rise}
                onFlip={onFlipped}
                active={rolling || !spread || !zoomedOnce ? [] : zoomed ? [pageIdx] : [2 * (spread - 1), 2 * (spread - 1) + 1]}
              />
            </div>
          </div>
        </div>
      </main>

      {!spread && (
        <div className={`open-cta${phase === "book" && !rise ? " show" : ""}`}>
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
      {spread > 0 && zoomed && !rise && (
        <div className="story-bar" aria-hidden="true">
          {pages.map((P, i) => (
            <span key={i} className={i < pageIdx ? "done" : ""}>
              {i === pageIdx && (
                <i
                  key={`${pageIdx}-${auto}`}
                  className={auto && !P.stop ? "run" : "full"}
                  style={{ "--d": `${P.duration(lang)}ms`, animationPlayState: running ? "running" : "paused" }}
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
          className={`spotlight${rolling || turning ? " off" : ""}${moved ? " moved" : ""}${rise ? " late" : ""}`}
          style={(() => { // with the edges of the pages below and the cover on its outer side (.under in styles.css)
            const read = spread / (pages.length / 2);
            const right = solo || side;
            const out = zoomFit.pw * (0.016 + 2 * (right ? 0.013 - 0.009 * read : 0.004 + 0.009 * read));
            return {
              width: zoomFit.pw + out, height: zoomFit.ph * 1.024,
              left: (innerWidth - zoomFit.pw) / 2 - (right ? 0 : out), top: zoomFit.cy - zoomFit.ph * 0.509,
            };
          })()}
        />
      )}

      {spread > 0 && zoomed && !rise && <div className={`bar-edge${place === "night" ? " night" : ""}`} />}

      {spread > 0 && zoomed && pageIdx >= 0 && pageIdx < INVITE && !rolling && !rise && (
        <button className="skip" onClick={skipToInvite}>
          {t("Davetiyeye geç", "Hopp til invitasjonen")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l6 6-6 6M13 6l6 6-6 6" /></svg>
        </button>
      )}

      {/* footer: what to do now, and big page controls everyone can see */}
      <nav className={`ui${spread && !rise ? " show" : ""}${zoomed && spread ? " zoomed" : ""}`}>
        {(() => {
          // Zoomed in, the page fills the space above the controls: no hint line there.
          const hint = !zoomed && t("Okumak için bir sayfaya dokunun", "Trykk på en side for å lese");
          return hint && <p className="hint">{hint}</p>;
        })()}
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
        {!zoomed && (
          <a className="btn" href={WEDDING.mapsUrl} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.3" /></svg>
            {t("Yol tarifi al", "Veibeskrivelse")}
          </a>
        )}
      </nav>

      {zoomed && spread > 0 && !rise && (
        <button className="unzoom" onClick={unzoom} aria-label={t("Kitabın tamamını göster", "Vis hele boken")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M8 10.5h5" />
          </svg>
        </button>
      )}


    </>
  );
}
