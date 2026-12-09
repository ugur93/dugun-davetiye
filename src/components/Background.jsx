// The table the book lies on: plain dark wood with a soft vignette, or an
// optional looping video (WEDDING.backgroundVideo).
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

export default function Background() {
  const [videos] = useState(pickVideos);
  const [videoIndex, setVideoIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const videoSrc = videos[videoIndex];
  useEffect(() => {
    if (!videoSrc) resolveBg();
  }, [videoSrc]);
  return (
    <div className={`room${videoReady ? " has-video" : ""}`} aria-hidden="true">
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
