// The table the book lies on: plain dark wood with a soft vignette, or an
// optional looping video (WEDDING.backgroundVideo).
// The opening: while the lily card is read the room is dark (stage "card"); then a
// warm glow flares and the camera glides in over the room onto the table (stage
// "room"). The room is WEDDING.room (a picture with a fireplace, and a looping video
// of the fire laid over it), or the table photo when that picture is not there.
import { useEffect, useState } from "react";
import { WEDDING } from "../content.js";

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

// the room picture (portrait on phones), or null when there is none
function pickRoom() {
  const r = WEDDING.room;
  if (!r) return null;
  const tall = matchMedia("(max-aspect-ratio: 1/1)").matches;
  const v = tall && r.tall ? r.tall : r.wide;
  return v ? { ...r, ...v } : null;
}
const TABLE = (tall) => ({ src: tall ? "resimler/masa-dikey.jpg" : "resimler/masa.jpg", ar: tall ? 9 / 16 : 16 / 9, zoom: 1.14, focus: [50, 55] });

function Scenery({ stage }) {
  const [room, setRoom] = useState(() => pickRoom());
  const [table] = useState(() => TABLE(matchMedia("(max-aspect-ratio: 1/1)").matches));
  const [fire, setFire] = useState(false);
  useEffect(() => {
    if (!room) return;
    const i = new Image();
    i.onload = resolveBg; // the card waits for the room, so it is there when the dark lifts
    i.onerror = () => { setRoom(null); resolveBg(); }; // not there: the table photo
    i.src = import.meta.env.BASE_URL + room.src;
  }, [room]);
  const s = room || table;
  const [fx, fy] = s.focus;
  return (
    <div
      className={`scenery st-${stage}`}
      style={{ "--ar": s.ar, "--zoom": s.zoom, "--fx": `${fx}%`, "--fy": `${fy}%`, backgroundImage: `url(${import.meta.env.BASE_URL + s.src})` }}>
      {room?.fire && (
        <video
          className={`fire-video${fire ? " on" : ""}`}
          style={{ left: `${room.fire.box[0]}%`, top: `${room.fire.box[1]}%`, width: `${room.fire.box[2]}%`, height: `${room.fire.box[3]}%` }}
          src={import.meta.env.BASE_URL + room.fire.video}
          autoPlay muted loop playsInline preload="auto"
          onCanPlay={() => setFire(true)}
          onError={() => setFire(false)}
        />
      )}
      {/* the fire's light flickering over the room */}
      <div
        className="fireglow"
        style={room?.fire && { left: "-10%", right: "-10%", top: `${room.fire.box[1] - 22}%`, height: "75%" }}
      />
    </div>
  );
}

export default function Background({ stage = "room" }) {
  // "card" → "room" plays the flare and the glide in; a page opened straight on the book starts in the room
  const [entering, setEntering] = useState(false);
  const [was, setWas] = useState(stage);
  if (was !== stage) { setWas(stage); if (was === "card") setEntering(true); }
  const [videos] = useState(pickVideos);
  const [videoIndex, setVideoIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const videoSrc = videos[videoIndex];
  useEffect(() => {
    if (!videoSrc && !WEDDING.room) resolveBg();
  }, [videoSrc]);
  return (
    <div className={`room st-${stage}${entering ? " entering" : ""}${videoReady ? " has-video" : ""}`} aria-hidden="true">
      <Scenery stage={stage} />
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
