// Makes parts of a painting move gently: hair and capes in the breeze, the sea, clouds,
// candle flames. The picture is bent a little, softly, inside ovals; nothing is cut out.
// A part: [x, y, rx, ry, dx, dy, speed, phase, wave]
//   x, y, rx, ry  the oval (middle and radii), as shares of the picture's width / height
//   dx, dy        how far it moves, the same way; most in the middle, nothing at the rim
//   speed         radians a second; phase: so that parts do not move in step
//   wave          waves over the picture's height (0: the part moves as one)
// One small WebGL canvas does all of them. Without WebGL the picture just stays still.
const MAX = 16;
const VERT = "attribute vec2 p; varying vec2 v; void main() { v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }";
const FRAG = `precision highp float;
varying vec2 v; uniform sampler2D img; uniform float t;
uniform vec4 oval[${MAX}]; uniform vec4 move[${MAX}]; uniform float wave[${MAX}];
void main() {
  vec2 d = vec2(0.);
  for (int i = 0; i < ${MAX}; i++) {
    float f = 1. - smoothstep(0., 1., length((v - oval[i].xy) / oval[i].zw));
    float a = move[i].z * t + move[i].w - wave[i] * (v.y - oval[i].y) * 6.2832;
    d += f * move[i].xy * vec2(sin(a) + .3 * sin(a * 2.3 + 1.), cos(a * .9));
  }
  vec2 rim = smoothstep(vec2(0.), vec2(.03), v) * smoothstep(vec2(0.), vec2(.03), 1. - v);
  gl_FragColor = texture2D(img, v - d * rim.x * rim.y);
}`;

let gl; // undefined: not tried yet, null: not possible
let at; // where the uniforms are
let textures = new Map();

function start() {
  gl = null;
  const cv = document.createElement("canvas");
  const g = cv.getContext("webgl", { alpha: true, antialias: false, depth: false });
  if (!g) return;
  const prog = g.createProgram();
  for (const [type, text] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]]) {
    const s = g.createShader(type);
    g.shaderSource(s, text);
    g.compileShader(s);
    g.attachShader(prog, s);
  }
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
  const p = g.getAttribLocation(prog, "p");
  g.enableVertexAttribArray(p);
  g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  at = Object.fromEntries(["t", "oval", "move", "wave"].map((n) => [n, g.getUniformLocation(prog, n)]));
  cv.addEventListener("webglcontextlost", () => { gl = null; textures = new Map(); }); // pictures stay still from then on
  gl = g;
}

function texture(src) {
  let tx = textures.get(src);
  if (tx) return gl.bindTexture(gl.TEXTURE_2D, tx);
  tx = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  textures.set(src, tx);
}

// draws the picture `src` (a canvas) as it is at time s (seconds) into the 2D canvas
// `out`, at its size; false when it cannot
export function drawAlive(out, src, parts, s) {
  if (gl === undefined) start();
  if (!gl || gl.isContextLost()) return false;
  const w = out.width, h = out.height, cv = gl.canvas;
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  texture(src);
  const oval = new Float32Array(MAX * 4).fill(9), move = new Float32Array(MAX * 4), wave = new Float32Array(MAX);
  parts.slice(0, MAX).forEach((p, i) => {
    oval.set(p.slice(0, 4), i * 4);
    move.set(p.slice(4, 8), i * 4);
    wave[i] = p[8] ?? 0;
  });
  gl.uniform1f(at.t, s % 3600);
  gl.uniform4fv(at.oval, oval);
  gl.uniform4fv(at.move, move);
  gl.uniform1fv(at.wave, wave);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const g = out.getContext("2d");
  g.clearRect(0, 0, w, h);
  g.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
  return true;
}

export function forget(src) {
  if (gl && textures.has(src)) gl.deleteTexture(textures.get(src));
  textures.delete(src);
}
