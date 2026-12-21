// The table the book lies on: plain dark wood with a soft vignette, or an
// optional looping video (WEDDING.backgroundVideo).
// The opening: the lily card is read in a warm room (WEDDING.room) where the book
// already lies on the table before the fire; then the camera glides to the book and
// looks straight down on the table, where the real book takes its place and opens.
import { useEffect, useState } from "react";
import { WEDDING } from "../content.js";
import { isTall, pickRoom } from "../room.js";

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

// The room: the book lies on the table before the fire; the camera glides to it.
function Room({ onGone }) {
  const [room] = useState(pickRoom);
  const [fire, setFire] = useState(false);
  useEffect(() => {
    if (!room) return onGone();
    // the card waits for the room and the book on its table
    Promise.all([room.src, room.book.src].map((f) => new Promise((ok, no) => Object.assign(new Image(), { onload: ok, onerror: no, src: url(f) }))))
      .catch(onGone).then(resolveBg);
  }, []);
  if (!room) return null;
  const [fx, fy] = room.focus;
  return (
    <div
      className="scenery"
      style={{ "--ar": room.ar, "--zoom": room.zoom, "--fx": `${fx}%`, "--fy": `${fy}%`, "--mx": `${50 - fx}%`, "--my": `${50 - fy}%`, backgroundImage: `url(${url(room.src)})` }}>
      <video
        className={`fire-video${fire ? " on" : ""}`}
        style={place(room.fire.box)}
        src={url(room.fire.video)}
        autoPlay muted loop playsInline preload="auto"
        onCanPlay={() => setFire(true)}
        onError={() => setFire(false)}
      />
      {/* the fire's light flickering over the room */}
      <div className="fireglow" style={{ left: "-10%", right: "-10%", top: `${room.fire.box[1] - 22}%`, height: "75%" }} />
      <img className="book-prop" src={url(room.book.src)} style={place(room.book.box)} alt="" />
    </div>
  );
}

// stage: "card" (the lily card before the room), "room" (gliding to the book on the
// table), "table" (looking straight down on the table, where the real book opens)
export default function Background({ stage = "table" }) {
  const [hasRoom, setHasRoom] = useState(stage !== "table"); // not needed when a page link opens the book at once
  useEffect(() => {
    if (stage !== "table") return;
    const t = setTimeout(() => setHasRoom(false), 2500); // it is hidden by now: stop the fire video
    return () => clearTimeout(t);
  }, [stage]);
  const [videos] = useState(pickVideos);
  const [videoIndex, setVideoIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const videoSrc = videos[videoIndex];
  useEffect(() => {
    if (!videoSrc && !hasRoom) resolveBg();
  }, [videoSrc]);
  return (
    <div className={`room st-${stage}${hasRoom ? "" : " no-room"}${videoReady ? " has-video" : ""}`} aria-hidden="true">
      {hasRoom && <Room onGone={() => setHasRoom(false)} />}
      <div className="tabletop" style={{ backgroundImage: `url(${url(isTall() ? "resimler/masa-dikey.jpg" : "resimler/masa.jpg")})` }}>
        <div className="fireglow" />
      </div>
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
      <div className="veil" />
      <div className="flare" />
    </div>
  );
}
