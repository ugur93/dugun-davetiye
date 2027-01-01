// The table the book lies on: plain dark wood with a soft vignette, or an
// optional looping video (WEDDING.backgroundVideo).
// The opening: the closed book lies alone on a painted fairy-tale table (WEDDING.room). The
// real book, lying exactly over the painted one, opens there without moving. To read a
// page the camera leans over: `.camera` moves together with the book (useCamera, room.js).
import { useEffect, useState } from "react";
import { WEDDING } from "../content.js";
import { isTall, useRoom } from "../room.js";
import PaintedBook from "./PaintedBook.jsx";

// Resolves once the table video can play (or there is no video to wait for).
let resolveBg;
export const bgReady = new Promise((r) => (resolveBg = r));

// Prefer the portrait video on phones, falling back to the other one.
function pickVideos() {
  const v = WEDDING.backgroundVideo;
  if (!v) return [];
  const tall = matchMedia("(max-aspect-ratio: 4/5)").matches;
  return (tall ? [v.tall, v.wide] : [v.wide, v.tall]).filter(Boolean);
}

// Fixed (not random) so the layout is the same on every visit.
const LIGHTS = [[6, 12, 70, 0], [88, 8, 90, 1.5], [93, 46, 60, 3], [4, 62, 80, 2], [16, 90, 66, 4], [80, 86, 84, .8], [48, 4, 50, 2.6], [70, 22, 40, 3.6]];
const PETALS = [[8, 17, 0], [22, 21, -6], [37, 19, -12], [55, 23, -3], [68, 18, -9], [83, 22, -15], [93, 20, -2], [45, 25, -18], [14, 24, -20], [76, 26, -22]];

const place = ([x, y, w, h]) => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
const url = (f) => import.meta.env.BASE_URL + f;

// The place: the book lies on the painted table, seen from above. The vines grow in the corners
// of the screen, whatever its shape, and slip out of view as the camera leans in.
function Room({ stage, still, landed, spread, onGone }) {
  const { room, view } = useRoom();
  useEffect(() => {
    if (!room) return onGone();
    // the start waits for the picture and the book on its table
    Promise.all([room.src, room.book.src, WEDDING.room.vine].filter(Boolean).map((f) => new Promise((ok, no) => Object.assign(new Image(), { onload: ok, onerror: no, src: url(f) }))))
      .catch(onGone).then(resolveBg);
  }, []);
  if (!room) return null;
  const [fx, fy] = view.focus;
  const where = { "--ar": room.ar, "--zoom": view.zoom, "--fx": `${fx}%`, "--fy": `${fy}%`, "--mx": `${50 - fx}%`, "--my": `${50 - fy}%` };
  // painted on the wood, so the book lies over them
  const vines = WEDDING.room.vine && ["tl", "tr", "bl", "br"].map((c) => <img key={c} className={`vine ${c}`} src={url(WEDDING.room.vine)} alt="" />);
  return (
    <>
    <div className="camera wood"><div className="scenery" style={{ ...where, backgroundImage: `url(${url(room.src)})` }} /></div>
    {vines}
    <div className="camera"><div className="scenery" style={where}>
      <PaintedBook src={url(room.book.src)} plate={room.book.plate} style={place(room.book.box)} stage={stage} gone={stage === "table" && (still || spread > 1)} />
    </div></div>
    </>
  );
}

// stage: "card" (loading), "room" (the closed book on the table, waiting to be opened), "table" (the real book has taken the painted one's place and is read there)
// still: a page is being read; landed: the real book is shown; spread: the open pages
export default function Background({ stage = "table", light, still, landed, spread }) {
  const [mood, setMood] = useState(light);
  if (light && light !== mood) setMood(light); // while pages roll past, the light stays
  const [hasRoom, setHasRoom] = useState(true); // false: its picture is missing, the table photo is used
  const [videos] = useState(pickVideos);
  const [videoIndex, setVideoIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const videoSrc = videos[videoIndex];
  useEffect(() => {
    if (!videoSrc && !hasRoom) resolveBg();
  }, [videoSrc]);
  return (
    <div className={`room st-${stage}${hasRoom ? "" : " no-room"}${still && spread ? " reading" : ""}${videoReady ? " has-video" : ""}`} aria-hidden="true">
      {hasRoom && <Room stage={stage} still={still} landed={landed} spread={spread} onGone={() => setHasRoom(false)} />}
      {!hasRoom && <div className="tabletop" style={{ backgroundImage: `url(${url(isTall() ? "resimler/masa-dikey.jpg" : "resimler/masa.jpg")})` }} />}
      {["lake", "garden", "sea", "royal", "night"].map((m) => <div key={m} className={`mood ${m}${mood === m || (m === "garden" && mood === "meadow") ? " on" : ""}`} />)}
      <div className="bokeh">
        {LIGHTS.map(([x, y, size, delay], i) => (
          <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
      </div>
      <div className="petals">
        {PETALS.map(([x, dur, delay], i) => (
          <i key={i} style={{ left: `${x}%`, animationDuration: `${dur}s, ${3 + (i % 3)}s`, animationDelay: `${delay}s, 0s`, scale: `${0.7 + (i % 4) * 0.12}` }} />
        ))}
      </div>
      {videoSrc && (
        <video
          key={videoSrc}
          className="bg-video"
          src={import.meta.env.BASE_URL + videoSrc}
          poster={import.meta.env.BASE_URL + videoSrc.replace(/\.mp4$/, "-poster.jpg")}
          autoPlay muted loop playsInline preload="auto"
          onCanPlay={() => {
            setVideoReady(true);
            resolveBg();
          }}
          onError={() => setVideoIndex((i) => i + 1)}
        />
      )}
    </div>
  );
}
