import CoverPlate from "./CoverPlate.jsx";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import { WEDDING } from "../content.js";
import { coverCreak, pageFlip, unlockSfx } from "../sound.js";
import { useTx } from "../i18n.js";
import { turnLeaf } from "../leaf.js";
import { camera } from "../room.js";

// page-flip indices: 0 = cover, then pages[i] is page i + 1, so spread n
// shows pages 2n-1 (left) and 2n (right); the last index is the back cover.
const spreadToIndex = (s) => (s ? 2 * s - 1 : 0);

function Cover() {
  const t = useTx();
  const tagline = t("Bir varmış, bir yokmuş…", "Det var en gang …"); // on the picture's ribbon, if it has one
  return (
    <div className="cover-front">
      <div className="emboss" />
      <div className="cover-text">
        <svg className="orn" viewBox="0 0 120 16" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M2 8h44M74 8h44" /><path d="M60 2l6 6-6 6-6-6z" />
          <circle cx="50" cy="8" r="1.6" fill="currentColor" /><circle cx="70" cy="8" r="1.6" fill="currentColor" />
        </svg>
        <h1>{WEDDING.bride}<em>&amp;</em>{WEDDING.groomFull || WEDDING.groom}</h1>
        {WEDDING.cover && (
          <div className={`plate${WEDDING.coverBanner ? " banner" : ""}`}>
            {WEDDING.coverBanner ? (
              <CoverPlate src={import.meta.env.BASE_URL + WEDDING.cover} ratio={WEDDING.coverBanner.ratio} ribbon={WEDDING.coverBanner} text={tagline} />
            ) : (
              <img src={import.meta.env.BASE_URL + WEDDING.cover} alt="" draggable="false" />
            )}
          </div>
        )}
        {!WEDDING.coverBanner && <p>{tagline}</p>}
        <svg className="orn" viewBox="0 0 120 16" fill="none" stroke="currentColor" strokeWidth="1.2" style={{ marginTop: "2cqw" }}>
          <path d="M2 8c20 0 28-6 40-6s14 6 18 6 6-6 18-6 20 6 40 6" />
        </svg>
      </div>
    </div>
  );
}

function BackCover() {
  const t = useTx();
  return (
    <div className="cover-front back-cover">
      <div className="emboss" />
      <div className="cover-text"><p>{t("…ve sonsuza kadar", "…og de levde lykkelig")}<br />{t("mutlu yaşadılar.", "alle sine dager.")}</p></div>
    </div>
  );
}

/**
 * A real page-curl book (page-flip). Pages can be dragged by their corners
 * or turned via the `spread` prop (0 = closed, 1..SPREADS = open spread).
 * From page to page a sheet turns over (leaf.js); page-flip turns the covers and dragged corners.
 * solo: one page fills the screen. Then every page is shown as a right-hand one, bound at its
 * left, and every step turns it over: the next page is on its back, and the view follows it
 * as it lands (and then, unseen, it is laid on the right-hand side again for the next turn).
 * A short tap opens the cover, or zooms the tapped page when open.
 */
export default function Book({ pages, spread, side, zoomed, solo, fast, slow, active = [], onOpen, onZoom, onTap, onSwipe, onFlip, onTurn }) {
  // pop-up figures stand up on the pages being read and lie flat while a page turns
  const [flipping, setFlipping] = useState(false);
  // pop-up scenes stand on the pages being read (pop-on) and stay as they are on the
  // pages before them and on the other half of the open spread, so zooming in on one
  // page doesn't fold its neighbour (pop-keep); turning back folds the pages you leave
  const lastActive = active.length ? Math.max(...active) | 1 : -1;
  const spreads = pages.length / 2;
  const indexToSpread = (i) => (i === 0 ? 0 : Math.min(Math.ceil(i / 2), spreads));
  const host = useRef(null);
  const root = useRef(null);
  const pf = useRef(null);
  const leafHost = useRef(null);
  const leaf = useRef(null); // ends the sheet that is turning now
  const latest = useRef({});
  latest.current = { spread, zoomed, onOpen, onZoom, onTap, onSwipe, onFlip, onTurn };

  // While zoomed in on a page, swipes move between pages instead of
  // dragging page corners: keep page-flip from seeing the presses.
  useEffect(() => {
    const el = root.current;
    const block = (e) => latest.current.zoomed && e.stopPropagation();
    ["mousedown", "touchstart"].forEach((ev) => el.addEventListener(ev, block, true));
    return () => ["mousedown", "touchstart"].forEach((ev) => el.removeEventListener(ev, block, true));
  }, []);

  useEffect(() => {
    // page-flip moves the page nodes into its own wrapper, so it is created
    // once and kept for the life of the page (React StrictMode runs effects twice).
    if (pf.current) return;
    const book = new PageFlip(host.current, {
      width: 600,
      height: 800,
      size: "stretch",
      minWidth: 80,
      maxWidth: 1200,
      minHeight: 106,
      maxHeight: 1600,
      showCover: true,
      usePortrait: false,
      drawShadow: true,
      maxShadowOpacity: 0.55,
      flippingTime: 800,
      disableFlipByClick: true, // taps open the zoom instead
      mobileScrollSupport: false,
      showPageCorners: true,
      startPage: spreadToIndex(latest.current.spread),
    });
    book.loadFromHTML(host.current.querySelectorAll(".pf-page"));
    book.on("changeState", (e) => {
      setFlipping(e.data !== "read");
      if (e.data !== "flipping") return;
      book.getCurrentPageIndex() === 0 ? coverCreak() : pageFlip();
    });
    book.on("flip", (e) => !leaf.current && latest.current.onFlip(indexToSpread(e.data)));
    pf.current = book;
  }, []);

  // the pages always fill the book, also when its size changes without the window's
  useEffect(() => {
    let was = host.current.offsetWidth;
    const ro = new ResizeObserver(() => {
      const w = host.current?.offsetWidth;
      if (!w || w === was) return;
      was = w;
      pf.current?.update();
    });
    ro.observe(host.current);
    return () => ro.disconnect();
  }, []);

  // Quicker page turns while rolling through several spreads.
  useEffect(() => {
    const settings = pf.current?.getSettings();
    if (settings) settings.flippingTime = fast ? 350 : slow ? 1300 * Math.max(1, 1000 / host.current.offsetWidth) : 800; // page-flip turns small books quicker
  }, [fast, slow]);

  // Route changes (buttons, keys, back button) turn the pages.
  const was = useRef({ spread, side, zoomed, solo });
  useLayoutEffect(() => {
    const book = pf.current, old = was.current;
    was.current = { spread, side, zoomed, solo };
    if (!book) return;
    const shown = indexToSpread(book.getCurrentPageIndex());
    const from = 2 * (old.spread - 1) + old.side, to = 2 * (spread - 1) + side;
    const cover = solo && !old.spread && spread === 1;
    const alone = solo && (old.solo || (old.spread && old.zoomed) || cover);
    const changed = old.spread !== spread && shown !== spread;
    // (shown is 0 while the cover is still turning)
    const turning = cover ? changed : shown && old.spread && spread && (changed || (alone && from !== to));
    if (!turning) {
      if (changed) { leaf.current?.(); book.flip(spreadToIndex(spread), "top"); }
      else if (!solo && zoomed && old.zoomed && spread && old.spread === spread && side !== old.side) {
        // both pages are in view: only the eyes move to the other one
        latest.current.onTurn(true);
        const id = setTimeout(() => latest.current.onTurn(false), 600);
        leaf.current = () => { clearTimeout(id); leaf.current = null; latest.current.onTurn(false); };
      }
      return;
    }
    leaf.current?.();
    const show = () => shown !== spread && book.turnToPage(spreadToIndex(spread));
    const page = (i) => () => host.current.querySelectorAll(".pf-page > .page")[i];
    const W = host.current.offsetWidth / 2;
    const dir = (alone ? to > from : spread > shown) ? 1 : -1;
    const low = Math.min(spread, shown); // the sheet between this open spread and the next
    const lower = Math.min(from, to);
    setFlipping(true);
    latest.current.onTurn(true);
    leaf.current = () => {};
    leaf.current = turnLeaf({
      host: leafHost.current, W, dir, swap: show,
      ms: cover ? 1450 : fast ? 480 : alone ? 1350 : 1150,
      stiff: cover,
      ...(alone
        ? {
            hinge: W,
            ...(cover
              ? { back: () => "left", front: () => root.current.parentElement.parentElement.querySelector(".flat-cover") }
              : {
                  front: page(lower), back: page(lower + 1), types: { front: "right", back: "left" },
                  rest: [
                    { page: lower > 0 ? page(lower - 1) : "left", x: 0, type: "left" },
                    { page: lower + 2 < pages.length ? page(lower + 2) : "right", x: W, type: "right" },
                  ],
                  follow: (k) => camera.follow(k),
                  fade: dir > 0 ? { page: page(to), x: W, type: "left", at: "end" } : { page: page(from), x: 0, type: "right", at: "start" },
                }),
          }
        : {
            hinge: W, front: page(2 * low - 1), back: page(2 * low),
            rest: [dir > 0 ? { page: page(2 * low - 2), x: 0 } : { page: page(2 * low + 1), x: W }],
          }),
      onLate: () => setFlipping(false),
      onDone: () => { leaf.current = null; latest.current.onTurn(false); if (changed && latest.current.spread === spread) latest.current.onFlip(spread); },
    });
    cover ? coverCreak() : pageFlip(fast ? 0 : 0.12);
  }, [spread, side, zoomed]);
  useEffect(() => () => leaf.current?.(), []);

  // A tap opens the book or zooms in on the tapped page; when zoomed, a tap
  // turns the page (left edge: back) and a horizontal swipe moves to the next/previous page.
  const down = useRef(null);
  const onPointerDown = (e) => {
    unlockSfx(); // a drag can open the book too
    down.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  };
  const onPointerUp = (e) => {
    const d = down.current;
    down.current = null;
    if (!d) return;
    const L = latest.current;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (L.zoomed && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) return L.onSwipe(dx < 0 ? 1 : -1);
    if (Math.hypot(dx, dy) > 8 || Date.now() - d.t > 500) return;
    if (e.target.closest("a, button")) return;
    if (L.zoomed) return L.onTap(e.clientX); // story mode: tap = next / previous page
    const { spread: s, onOpen: open, onZoom: zoom } = L;
    if (!s) return open();
    if (pf.current?.getState() !== "read") return;
    const r = host.current.getBoundingClientRect();
    const right = e.clientX > r.left + r.width / 2;
    zoom(2 * (s - 1) + (right ? 1 : 0));
  };

  return (
    <div className={`book${spread ? " open" : ""}${solo ? ` solo s${side}` : ""}`} ref={root}>
      <div className="shadow" />
      {/* under the open pages: the leather boards, and the stack of pages read and to come */}
      <div className="under" aria-hidden="true" style={{ "--read": spread / spreads }}>
        <i className="board l" /><i className="board r" /><i className="stack l" /><i className="stack r" />
      </div>
      <div className="flip-host" ref={host} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="pf-page" data-density="hard"><Cover /></div>
        {pages.map((Content, i) => (
          <div className="pf-page" key={i}>
            <div className={`page ${i % 2 ? "right" : "left"} v${(i >> 1) % 2}${!flipping && active.includes(i) ? " pop-on" : ""}${i <= lastActive ? " pop-keep" : ""}`}><Content /></div>
          </div>
        ))}
        <div className="pf-page" data-density="hard"><BackCover /></div>
      </div>
      <div className="leaf" ref={leafHost} aria-hidden="true" />
    </div>
  );
}
