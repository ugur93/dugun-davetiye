// Page-turn and cover sounds from audio files (see WEDDING.sfx). They are
// played through Web Audio so they also work for turns started by buttons,
// and each turn varies the pitch slightly so repeated flips sound natural.
// Without the files the book simply turns silently.
import { WEDDING } from "./content.js";

let ctx = null;
let muted = false;
const buffers = {};

export const setSfxMuted = (m) => { muted = m; ambient(); };

function create() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // on iPhones, be heard like the music also when the ringer is off
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    ctx.onstatechange = () => ambient();
    load();
  }
  return ctx;
}

function audio() {
  const c = create();
  if (c && c.state !== "running") c.resume();
  ambient();
  return c;
}

function load() {
  for (const [name, file] of Object.entries(WEDDING.sfx || {})) {
    if (!file) continue;
    fetch(import.meta.env.BASE_URL + file)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => (buffers[name] = buf))
      .catch(() => {}); // file not added yet
  }
}

function play(name, volume, wait = 0) {
  if (muted) return;
  const c = audio();
  const buf = buffers[name];
  if (!c || !buf) return;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 0.93 + Math.random() * 0.14;
  const g = c.createGain();
  g.gain.value = volume;
  src.connect(g).connect(c.destination);
  src.start(c.currentTime + wait);
}

// The context starts suspended (no sound before a tap) but the files are
// fetched and decoded right away, so the very first cover opening has its sound.
create();

// Call from a tap: browsers only allow sound after a user gesture.
export const unlockSfx = () => audio();

export const pageFlip = (wait) => play("flip", 1.4, wait); // heard over the music
export const coverCreak = () => play("cover", 0.75);
export const royalBells = () => play("bells", 0.4);
export const lanternChime = () => play("lantern", 0.4);

// The story's background sounds, softly under the music: the lake, birds, the
// sea, crickets. One loops at a time and they fade into each other. They start with the
// first tap, like the music, and go quiet with the music button.
const LOOP_PAD = 0.25; // as in tools/sounds.py
const loops = {}; // file → promise of its sound
let want = null, now = null; // the wanted place; what is playing: { key, src, gain }

export function setAmbience(key) {
  if (key === "royal" && want !== "royal" && ctx?.state === "running") royalBells();
  want = key;
  ambient();
}

function ambient() {
  if (!ctx || ctx.state !== "running") return;
  const key = muted ? null : want;
  if ((now?.key ?? null) === key) return;
  const t = ctx.currentTime, old = now;
  const [file, volume] = WEDDING.ambience?.[key] ?? [];
  if (old?.src && old.file === file) { // same sound, another loudness
    now = { ...old, key };
    old.gain.gain.setTargetAtTime(volume, t, 0.8);
    return;
  }
  if (old?.src) {
    old.gain.gain.setTargetAtTime(0, t, 0.5);
    old.src.stop(t + 3);
  }
  now = key ? { key, file } : null;
  if (!file) return;
  const mine = now;
  loops[file] ??= fetch(import.meta.env.BASE_URL + file).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((d) => ctx.decodeAudioData(d));
  loops[file].then((buf) => {
    if (now?.file !== file || now.src) return; // the page was turned meanwhile
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    Object.assign(src, { buffer: buf, loop: true, loopStart: LOOP_PAD, loopEnd: Math.floor(buf.duration - 2 * LOOP_PAD + 0.06) + LOOP_PAD });
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(WEDDING.ambience[now.key][1], ctx.currentTime, 0.9);
    src.connect(gain).connect(ctx.destination);
    src.start(0, LOOP_PAD);
    now = { ...now, src, gain };
  }).catch(() => { delete loops[file]; if (now === mine) now = null; });
}
