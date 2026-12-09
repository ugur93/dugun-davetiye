import { useState } from "react";
import qrcode from "qrcode-generator";
import { INK } from "./Characters.jsx";
import { SCENES } from "./Scenes.jsx";
import { STORY, WEDDING } from "../content.js";
import { Countdown, downloadIcs, googleCalendarUrl, openRsvp, rsvpAvailable } from "./Extras.jsx";
import { greetingName, isPlural, isSen, useGuest } from "../guest.js";
import { pick, useLang, useTx } from "../i18n.js";

// Wedding palette: gold leaf, dusty rose, blush, sage and a soft dusty navy.
const GOLD = "#c9a24b";
const GOLD_LT = "#ead7a6";
const RED = "#9b4456"; // dusty wine rose
const BLUSH = "#ecc0c3";
const BLUE = "#4b5d72"; // dusty navy
const GREEN = "#5e7b60"; // deep sage
const LEAF = "#7d9a78"; // sage leaves
const LINE = "#8a6d4a"; // warm brown outlines

const FLEUR =
  "M10 1.5c-2.6 3-2.6 6.2 0 9.3 2.6-3.1 2.6-6.3 0-9.3zM10 11.5c-2.2-3.6-6.6-3.4-6.8-.4-.1 1.8 1.6 3 3.4 2.1M10 11.5c2.2-3.6 6.6-3.4 6.8-.4.1 1.8-1.6 3-3.4 2.1M4.6 13.6h10.8M10 13.6v6.6M7 20.2h6";

/* ---------- ornaments ---------- */
// F & U monogram in a laurel wreath (centre of the top border)
export const Monogram = ({ className = "mono" }) => (
  <svg className={className} viewBox="0 0 48 34">
    <g fill="none" stroke={GOLD} strokeWidth="1.1" strokeLinecap="round">
      <path d="M24 32C11 31 4 24 4 16S9 4 15 2" />
      <path d="M24 32c13-1 20-8 20-16S39 4 33 2" />
    </g>
    <g fill={LEAF} stroke={GREEN} strokeWidth=".4">
      {[[6, 24, -50], [4.6, 18, -80], [5.4, 12, -105], [8, 7, -130], [11.5, 3.6, -150]].map(([x, y, r], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx="1.2" ry="2.6" transform={`rotate(${r} ${x} ${y})`} />
          <ellipse cx={48 - x} cy={y} rx="1.2" ry="2.6" transform={`rotate(${-r} ${48 - x} ${y})`} />
        </g>
      ))}
    </g>
    <circle cx="24" cy="32" r="1.4" fill={BLUSH} stroke={RED} strokeWidth=".5" />
    <text x="24" y="22.5" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="15" fill={RED}>
      {WEDDING.bride[0]}<tspan fontSize="10" fill={GOLD} dx="1" dy="-1">&amp;</tspan><tspan dx="1" dy="1">{WEDDING.groom[0]}</tspan>
    </text>
  </svg>
);
// a little sage branch with a blush bud
const Sprig = () => (
  <svg viewBox="0 0 20 24">
    <path d="M10 23V6" stroke={GREEN} strokeWidth="1.1" fill="none" strokeLinecap="round" />
    <g fill={LEAF} stroke={GREEN} strokeWidth=".5">
      <path d="M10 18c-4-.5-6-3-6-5.5 3 .2 5.2 2.2 6 5.5z" /><path d="M10 18c4-.5 6-3 6-5.5-3 .2-5.2 2.2-6 5.5z" />
      <path d="M10 12c-3-.5-4.6-2.6-4.6-4.6 2.4.2 4 1.8 4.6 4.6z" /><path d="M10 12c3-.5 4.6-2.6 4.6-4.6-2.4.2-4 1.8-4.6 4.6z" />
    </g>
    <path d="M10 6c-1.8-1.2-2-3.6 0-5 2 1.4 1.8 3.8 0 5z" fill={BLUSH} stroke={RED} strokeWidth=".6" />
  </svg>
);
// a blush rose with two leaves
const Rose = () => (
  <svg viewBox="0 0 24 24">
    <g fill={LEAF} stroke={GREEN} strokeWidth=".5">
      <path d="M12 17c-5 4-9 3-10 1 3-2 6-2.4 10-1z" /><path d="M12 17c5 4 9 3 10 1-3-2-6-2.4-10-1z" />
    </g>
    <circle cx="12" cy="11" r="7.2" fill={BLUSH} stroke={RED} strokeWidth=".8" />
    <path d="M12 6.4c2.8 0 4.4 2 4.4 4.4s-2 4.2-4.4 4.2-4-1.7-4-3.8 1.6-3.5 3.6-3.5 3.1 1.3 3.1 2.9-1.2 2.5-2.6 2.5-2.3-.9-2.3-2.1.8-1.7 1.7-1.7" fill="none" stroke={RED} strokeWidth=".9" strokeLinecap="round" />
  </svg>
);
// two wedding rings
const Rings = () => (
  <svg viewBox="0 0 32 24">
    <circle cx="12.5" cy="14" r="7" fill="none" stroke={GOLD} strokeWidth="2.2" />
    <circle cx="19.5" cy="14" r="7" fill="none" stroke="#b78f3c" strokeWidth="2.2" />
    <path d="M19.5 2.4l2.2 2.2-2.2 2.6-2.2-2.6z" fill="#fff" stroke={GOLD} strokeWidth=".7" />
    <path d="M17.3 4.6h4.4" stroke={GOLD} strokeWidth=".5" />
  </svg>
);
// small diamond-leaf used in dividers
const Lozenge = () => (
  <svg viewBox="0 0 20 24">
    <path d="M10 2l7 10-7 10-7-10z" fill={BLUSH} stroke={GOLD} strokeWidth="1" />
    <circle cx="10" cy="12" r="1.8" fill={GOLD} />
  </svg>
);
const GoldFlower = ({ size = 20 }) => (
  <svg viewBox="0 0 20 20" width={size}>
    <g fill={GOLD} stroke="#9a7428" strokeWidth=".7">
      {[0, 90, 180, 270].map((r) => <path key={r} d="M10 10c-1.6-2.2-1.6-5.4 0-7.6 1.6 2.2 1.6 5.4 0 7.6z" transform={`rotate(${r} 10 10)`} />)}
      {[45, 135, 225, 315].map((r) => <path key={r} d="M10 10c-.8-1.4-.8-3 0-4.4.8 1.4.8 3 0 4.4z" transform={`rotate(${r} 10 10)`} />)}
    </g>
  </svg>
);
const Vine = ({ flip }) => (
  <svg viewBox="0 0 64 24" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M2 16c8-12 18-12 24-5s14 9 20 2 10-10 16-6" fill="none" stroke={GREEN} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M12 7c-4-5 1-8 5-6-1 4-3 5-5 6zM34 18c3 5 8 5 9 1-4-1-5-1-9-1zM52 5c2-4 7-4 7 0-3 1-4 1-7 0z" fill={LEAF} stroke={GREEN} strokeWidth=".5" />
    <circle cx="23" cy="6" r="2.6" fill={BLUSH} stroke={RED} strokeWidth=".6" />
    <circle cx="44" cy="12" r="2.2" fill={BLUSH} stroke={RED} strokeWidth=".6" />
    <circle cx="23" cy="6" r=".9" fill={GOLD} /><circle cx="44" cy="12" r=".8" fill={GOLD} />
  </svg>
);
// a white dove (also flies across the finale page)
export const Swallow = ({ flip, className }) => (
  <svg className={className} viewBox="0 0 44 28" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M3 5c6 1 12 5 16 9 3-6 9-11 17-12-3 3-5 7-5 10 4 0 8 1 11 4-6 1-10 1-14 2-2 4-7 6-12 6 2-2 3-4 3-6C13 16 8 11 3 5z" fill="#fbf8f1" stroke={LINE} strokeWidth=".8" strokeLinejoin="round" />
    <path d="M8 8c4 1 7 3 9 5M24 6c-1.5 2-2.5 4-3 7" stroke={GOLD_LT} strokeWidth="1.1" fill="none" strokeLinecap="round" />
    <path d="M38 15l4 1-4 1z" fill={GOLD} />
    <circle cx="34" cy="14" r=".9" fill={LINE} />
  </svg>
);
const Daisy = () => (
  <svg viewBox="0 0 20 20">
    <g fill={BLUSH} stroke={RED} strokeWidth=".5">
      {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="10" cy="5.4" rx="3" ry="4.2" transform={`rotate(${r} 10 10)`} />)}
    </g>
    <circle cx="10" cy="10" r="2.2" fill={GOLD} stroke="#9a7428" strokeWidth=".5" />
  </svg>
);

// Painted border images (public/resimler/serit-ust.png, serit-alt.png) replace
// the drawn ornaments when they exist.
function PaintedBand({ src, className, children }) {
  const [failed, setFailed] = useState(!src);
  return (
    <div className={`${className}${failed ? "" : " painted"}`}>
      {failed ? children : <img src={import.meta.env.BASE_URL + src} alt="" draggable="false" onError={() => setFailed(true)} />}
    </div>
  );
}

const BandTop = () => (
  <PaintedBand src={WEDDING.ornaments?.top} className="band-top">
    <Sprig /><Vine /><Rose />
    <Monogram />
    <Rose /><Vine flip /><Sprig />
  </PaintedBand>
);
const BandBottom = () => (
  <PaintedBand src={WEDDING.ornaments?.bottom} className="band-bottom">
    <Rose /><Swallow /><Daisy /><Rings /><Daisy /><Swallow flip /><Rose />
  </PaintedBand>
);

export const Dropcap = ({ letter, color = RED }) => (
  <span className="dropcap">
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M5 35c5-9 2-15 9-19M35 5c-5 9-2 15-9 19M5 5c6 4 5 9 10 10M35 35c-6-4-5-9-10-10" fill="none" stroke={LEAF} strokeWidth="1.4" />
      <path d="M9 22c-4-2-4-6-1-7 1 3 1 5 1 7zM31 18c4 2 4 6 1 7-1-3-1-5-1-7z" fill={LEAF} />
      <circle cx="6" cy="9" r="2.2" fill={BLUSH} stroke={RED} strokeWidth=".5" /><circle cx="34" cy="31" r="2.2" fill={BLUSH} stroke={RED} strokeWidth=".5" />
      <circle cx="34" cy="8" r="1.8" fill={GOLD} /><circle cx="6" cy="32" r="1.8" fill={GOLD} />
    </svg>
    <b style={{ color }}>{letter}</b>
  </span>
);

/* ---------- QR code in a decorated frame ---------- */
function QrBox() {
  const qr = qrcode(0, "M");
  qr.addData(WEDDING.siteUrl);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return (
    <div className="qr">
      <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} shapeRendering="crispEdges">
        <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fbf3dc" />
        <path d={d} fill="#5a3a46" />
      </svg>
    </div>
  );
}

function Illustration({ chapter }) {
  const [failed, setFailed] = useState(!chapter.image);
  const [videoFailed, setVideoFailed] = useState(!chapter.video);
  const Scene = SCENES[chapter.scene];
  const base = import.meta.env.BASE_URL;
  if (chapter.video && !videoFailed) {
    if (chapter.video.endsWith(".gif")) {
      return <img src={base + chapter.video} alt="" draggable="false" onError={() => setVideoFailed(true)} />;
    }
    return (
      <video
        src={base + chapter.video}
        poster={chapter.image ? base + chapter.image : undefined}
        autoPlay muted loop playsInline preload="auto"
        onError={() => setVideoFailed(true)}
      />
    );
  }
  if (failed) return <Scene />;
  return (
    <img src={base + chapter.image} alt="" draggable="false" onError={() => setFailed(true)} />
  );
}

/* ---------- pages ---------- */
function StoryPage({ chapter }) {
  const l = useLang();
  const [first, ...rest] = pick(chapter, "text", l);
  return (
    <>
      <BandTop />
      <div className="body">
        <h3 className="chapter">{pick(chapter, "title", l)}</h3>
        <p className="story"><Dropcap letter={first} />{rest.join("")}</p>
      </div>
      <div className="scene"><Illustration chapter={chapter} /></div>
      <BandBottom />
    </>
  );
}

function FinalePage({ chapter }) {
  const no = useLang() === "no";
  return (
    <>
      <BandTop />
      <div className="finale-head">
        <Dropcap letter={no ? "O" : "V"} />
        <div className="lead">
          <span className="red">{no ? "g de levde lykkelig" : "e Sonsuza Kadar"}</span>
          <span className="blue">{no ? "alle sine dager." : "Mutlu Yaşadılar."}</span>
        </div>
        <QrBox />
      </div>
      <div className="scene alive">
        <Illustration chapter={chapter} />
        <div className="life" aria-hidden="true">
          <span className="fly f1"><Swallow /></span>
          <span className="fly f2"><Swallow flip /></span>
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`spark s${i}`}>✦</span>)}
        </div>
      </div>
      <BandBottom />
    </>
  );
}

const Tile = ({ frame, children }) => (
  <span className="tile" style={{ "--frame": frame }}>{children}</span>
);
const stop = (e) => e.stopPropagation();

function InvitePage() {
  const W = WEDDING;
  const g = useGuest();
  const t = useTx();
  const l = useLang();
  const name = greetingName(g);
  const [first, ...rest] = pick(W, "event", l);
  return (
    <>
      <BandTop />
      <Swallow className="bird b1" flip />
      <Swallow className="bird b2" flip />
      <div className="invite-head">
        {name && <div className="greeting">{t("Sevgili", "Kjære")} {name},</div>}
        <div className="line1"><Dropcap letter={first} color={GREEN} /><span className="red">{rest.join("")}</span></div>
        <div className="blue">{t(isSen(g) ? "seni de yanımızda görmek" : "sizleri de yanımızda görmek", isPlural(g) ? "å ha dere hos oss" : "å ha deg hos oss")}</div>
        <div className="red">{t("masalımızın en tatlı dileği.", "er eventyrets kjæreste ønske.")}</div>
        <div className="divider">
          <GoldFlower size={14} /><Lozenge /><GoldFlower size={14} /><Lozenge /><GoldFlower size={14} />
        </div>
      </div>
      {W.families ? (
        <div className="families">
          <div>{W.families[0].parents}<b>{W.families[0].surname}</b></div>
          <GoldFlower size={22} />
          <div>{W.families[1].parents}<b>{W.families[1].surname}</b></div>
        </div>
      ) : (
        <div className="couple">{W.bride}<GoldFlower size={26} />{W.groom}</div>
      )}
      <ul className="details">
        <li>
          <Tile frame={RED}>
            <svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="14" rx="1.5" fill="#fbf3dc" stroke={INK} /><path d="M4 10h16" stroke={INK} /><path d="M8 4v4M16 4v4" stroke={INK} strokeWidth="1.6" /><path d="M8 17l1-4 3 2 3-2 1 4z" fill={GOLD} stroke={INK} strokeWidth=".6" /></svg>
          </Tile>
          <div>{pick(W, "dateText", l)}<br />{pick(W, "timeText", l)}</div>
        </li>
        <li>
          <Tile frame={GREEN}>
            <svg viewBox="0 0 24 24"><path d="M12 3a6.5 6.5 0 0 0-6.5 6.5c0 4.9 6.5 12 6.5 12s6.5-7.1 6.5-12A6.5 6.5 0 0 0 12 3z" fill={RED} stroke={INK} /><circle cx="12" cy="9.5" r="2.4" fill="#fbf3dc" /></svg>
          </Tile>
          <button className="venue-link" onClick={(e) => { e.stopPropagation(); goToMap(); }}>
            {t("Yer", "Sted")}: {W.venue}
            <small>{t("Yol tarifi ve harita ›", "Veibeskrivelse og kart ›")}</small>
          </button>
        </li>
        <li>
          <Tile frame={GOLD}>
            <svg viewBox="0 0 20 22"><path d={FLEUR} fill={RED} stroke={RED} strokeWidth="1.2" strokeLinejoin="round" /></svg>
          </Tile>
          <div>
            {t("Adres", "Adresse")}: {W.address}{" "}
            <a className="maplink" href={W.mapsUrl} target="_blank" rel="noopener noreferrer" onClick={stop}>{t("(haritada aç)", "(åpne i kart)")}</a>
          </div>
        </li>
      </ul>
      <BandBottom />
    </>
  );
}

function MapPage() {
  const W = WEDDING;
  const t = useTx();
  const l = useLang();
  const apple = `https://maps.apple.com/?q=${encodeURIComponent("Seyirtepe Düğün")}&address=${encodeURIComponent(W.address)}`;
  return (
    <>
      <BandTop />
      <h3 className="chapter map-title">{t("Masal diyarının haritası", "Kart over eventyrlandet")}</h3>
      <div className="scene map-scene"><Illustration chapter={{ scene: "map", image: W.map }} /></div>
      <div className="map-info">
        <p className="map-place"><b>{W.venue}</b><br />{W.address}</p>
        <p className="map-dir">{pick(W, "directions", l)}</p>
        <div className="actions travel-actions" onClick={stop}>
          <a className="act" href={W.mapsUrl} target="_blank" rel="noopener noreferrer">{t("Google Haritalar", "Google Maps")}</a>
          <a className="act" href={apple} target="_blank" rel="noopener noreferrer">{t("Apple Haritalar", "Apple Kart")}</a>
          <a className="act" href={W.venueUrl} target="_blank" rel="noopener noreferrer">{t("Mekânın sitesi", "Stedets nettside")}</a>
        </div>
      </div>
      <BandBottom />
    </>
  );
}



function CelebratePage() {
  const g = useGuest();
  const t = useTx();
  const du = !isPlural(g);
  const name = greetingName(g);
  const answered = g.info?.yanit;
  return (
    <>
      <BandTop />
      <div className="celebrate">
        <h3 className="chapter">{name ? `${t("Sevgili", "Kjære")} ${name},` : t("Bu masalda siz de olur musunuz?", "Blir dere med i eventyret?")}</h3>
        <p className="cel-sub">{t("Birlikte yazacağımız nice mutlu günün ilkine", "Det er bare")}</p>
        <Countdown />
        <p className="cel-sub">{t("kaldı", "igjen til den første av mange lykkelige dager")}</p>
        <div className="actions" onClick={stop}>
          {rsvpAvailable(g) && (
            <button className="act primary" onClick={openRsvp}>
              {t(
                isSen(g)
                  ? answered ? "Yanıtın alındı ✓ · değiştir" : "Katılımını bildir"
                  : answered ? "Yanıtınız alındı ✓ · değiştir" : "Katılımınızı bildirin",
                answered ? `${du ? "Svaret ditt" : "Svaret deres"} er mottatt ✓ · endre` : "Svar på invitasjonen"
              )}
            </button>
          )}
          <button className="act" onClick={downloadIcs}>{t("Takvime ekle", "Legg i kalenderen")}</button>
          <a className="act" href={googleCalendarUrl()} target="_blank" rel="noopener noreferrer">{t("Google Takvim", "Google Kalender")}</a>
        </div>
        <div className="ever">{t(isSen(g) ? "Gel, masalın devamını birlikte yazalım." : "Gelin, masalın devamını birlikte yazalım.", "Kom, la oss skrive resten av eventyret sammen.")}</div>
      </div>
      <BandBottom />
    </>
  );
}

/* ---------- Dilek Defteri: approved guest messages ---------- */
// Messages are packed onto pages by length (about 16 lines per page).
function packMessages(messages) {
  const pages = [];
  let page = [], used = 0;
  for (const m of messages) {
    const lines = Math.ceil(m.mesaj.length / 40) + 2;
    if (page.length && used + lines > 16) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(m);
    used += lines;
  }
  if (page.length) pages.push(page);
  return pages;
}

function GuestbookPage({ messages, first }) {
  const t = useTx();
  return (
    <>
      <BandTop />
      <h3 className="chapter gb-title">{t("Dilek Defteri", "Ønskeboken")}</h3>
      {first && <p className="gb-sub">{t("Sevdiklerimizin masalımıza serptiği dilekler", "Ønsker våre kjære har strødd over eventyret vårt")}</p>}
      <div className="notes">
        {messages.map((m, i) => (
          <figure key={i} className={`note n${i % 3}`}>
            <blockquote>{m.mesaj}</blockquote>
            <figcaption>— {m.isim}</figcaption>
          </figure>
        ))}
      </div>
      <BandBottom />
    </>
  );
}

function WriteToUsPage() {
  const g = useGuest();
  const t = useTx();
  const sen = isSen(g);
  const du = !isPlural(g);
  return (
    <>
      <BandTop />
      <div className="celebrate">
        <h3 className="chapter">{t(sen ? "Bir dilek de sen bırak" : "Bir dilek de siz bırakın", du ? "Legg igjen et ønske, du også" : "Legg igjen et ønske, dere også")}</h3>
        <p className="cel-sub">
          {t(
            (sen ? "Katılımını bildirirken bize bir dilek fısılda;" : "Katılımınızı bildirirken bize bir dilek fısıldayın;") + " en güzelleri bu sayfalara mürekkeple işlenecek.",
            `Hvisk oss et ønske når ${du ? "du" : "dere"} svarer på invitasjonen; de vakreste blir skrevet med blekk på disse sidene.`
          )}
        </p>
        {rsvpAvailable(g) && (
          <div className="actions" onClick={stop}>
            <button className="act primary" onClick={openRsvp}>{t("Dilek bırak", "Legg igjen et ønske")}</button>
          </div>
        )}
        <div className="ever">{t("…ve sonsuza kadar mutlu yaşadılar.", "…og de levde lykkelig alle sine dager.")}</div>
      </div>
      <BandBottom />
    </>
  );
}

// Book content in reading order: [left, right] for each spread. After the
// invitation comes the map (left) with the countdown (right); guestbook pages
// (if any messages are approved) follow at the end.
// Story mode: how long each page stays before the book turns by itself
// (a relaxed reading pace, ~14 letters a second, plus time to look at the picture).
const readMs = (chars, extra = 4000) => Math.round(Math.min(Math.max(chars / 14 * 1000 + extra, 7000), 26000));

const storyPages = STORY.map((chapter) => {
  const P = () => (chapter.finale ? <FinalePage chapter={chapter} /> : <StoryPage chapter={chapter} />);
  P.duration = chapter.finale ? 9000 : readMs((chapter.title + chapter.text).length);
  return P;
});
InvitePage.duration = 15000;
MapPage.duration = 11000;
CelebratePage.duration = 9000;
CelebratePage.stop = true; // autoplay ends on the RSVP page
WriteToUsPage.duration = 9000;

export function buildPages(messages = []) {
  const book = packMessages(messages).map((list, i) => {
    const P = () => <GuestbookPage messages={list} first={i === 0} />;
    P.duration = readMs(list.reduce((n, m) => n + m.mesaj.length + m.isim.length, 0), 3000);
    return P;
  });
  if (book.length % 2) book.push(WriteToUsPage);
  return [...storyPages, InvitePage, MapPage, CelebratePage, ...book];
}

// Spread with the map (left page) and the countdown (right page).
export const mapSpread = (pages) => pages.indexOf(MapPage) / 2 + 1;

// Index (in `pages`) of the invitation page with the date and place.
export const invitePage = (pages) => pages.indexOf(InvitePage);

// Pages ask the book to roll to the map spread.
export const goToMap = () => window.dispatchEvent(new Event("goto:map"));
