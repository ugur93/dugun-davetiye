"""Makes the story's background sounds (public/ses/*.m4a) from scratch, so they are free to use.
usage: python tools/sounds.py [tonic pitch class 0-11, to fit the song]   needs numpy and ffmpeg
Loops are circular; each file carries PAD seconds of the loop on both ends, because m4a adds
silence at its ends: src/sound.js loops inside (LOOP_PAD there must match)."""
import subprocess, sys, numpy as np
SR, PAD = 44100, .25
rng = np.random.default_rng(7)
TONIC = int(sys.argv[1]) if len(sys.argv) > 1 else 0
def noise(L, lo, hi, tilt=0.):
    n = int(L * SR); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    shape = 1 / (1 + (lo / f) ** 4) / (1 + (f / hi) ** 4) * f ** tilt
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * shape, n); return x / x.std()
def add(x, s, at, g=1.):
    i = (int(at * SR) + np.arange(len(s))) % len(x); np.add.at(x, i, s * g)
def slow(L, cycles, depth, ph=0): # circular swell
    t = np.arange(int(L * SR)) / (L * SR); return 1 + depth * np.sin(2 * np.pi * (cycles * t + ph))
def echo(x, wet=.35): # circular, soft room
    n = len(x); ir = np.zeros(n); m = int(1.1 * SR)
    ir[:m] = rng.standard_normal(m) * np.exp(-np.arange(m) / SR * 5.5); ir /= np.sqrt((ir ** 2).sum())
    return x + wet * np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir), n)
def chirp(f0, f1, d, wob=0):
    t = np.arange(int(d * SR)) / SR; f = f0 + (f1 - f0) * (t / d) + wob * np.sin(2 * np.pi * 28 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 1.5
def birds(L, songs):
    x = np.zeros(int(L * SR))
    for _ in range(songs):
        at, g, base = rng.uniform(0, L), rng.uniform(.25, 1), rng.uniform(2700, 4300); kind = rng.integers(3)
        for k in range(rng.integers(2, 6)):
            if kind == 0: s, gap = chirp(base * 1.25, base, .09), .15
            elif kind == 1: s, gap = chirp(base, base * 1.18, .13, 160), .2
            else: s, gap = chirp(base * rng.uniform(.9, 1.2), base * rng.uniform(.9, 1.2), .07), .11
            add(x, s, at + k * gap, g * .8)
    return echo(x, .5)
def save(name, x, peak, loop=True):
    x = x / np.abs(x).max() * peak
    if loop: p = int(PAD * SR); x = np.concatenate([x[-p:], x, x[:p]])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "56k", f"public/ses/{name}.m4a"],
                   input=(x * 32767).astype("<i2").tobytes(), check=True)
# fire: a low breath and crackles
L = 11; x = noise(L, 60, 320, -.5) * slow(L, 3, .25) * slow(L, 7, .15, .3) * .1 + noise(L, 500, 2500) * .012
for _ in range(150):
    d = rng.uniform(.004, .03); m = int(d * 6 * SR); s = rng.standard_normal(m) * np.exp(-np.arange(m) / SR / d)
    s = np.convolve(s, np.ones(rng.integers(2, 9)) / 3, "same"); add(x, s, rng.uniform(0, L), .05 + .5 * rng.random() ** 5)
save("ates", x, .8)
# the lake: lapping water, a few birds, a frog now and then
L = 14; x = noise(L, 250, 1100) * np.clip(slow(L, 5, .7) - .5, 0, 2) * .035 + noise(L, 900, 2600) * np.clip(slow(L, 8, .8, .4) - .8, 0, 2) * .02 + birds(L, 5) * .10
for at in (4.1, 4.5, 10.6):
    t = np.arange(int(.22 * SR)) / SR; s = np.sign(np.sin(2 * np.pi * 38 * t)) * np.sin(2 * np.pi * (520 + 160 * t / .22) * t) * np.sin(np.pi * t / .22)
    add(x, np.convolve(s, np.ones(12) / 12, "same"), at, .07)
save("gol", x, .6)
# the garden: birds in a light breeze
L = 13; save("bahce", birds(L, 13) * .3 + noise(L, 200, 900, -.3) * slow(L, 2, .5) * .02, .6)
# the sea
L = 14; t = np.arange(int(L * SR)) / (L * SR); sw = (.5 + .5 * np.sin(2 * np.pi * 2 * t)) ** 2.2
x = noise(L, 80, 700, -.5) * (.35 + sw) * .1 + noise(L, 900, 5200, -.3) * np.roll(sw, int(.5 * SR)) ** 1.6 * .09
save("deniz", x, .8)
# a summer evening: crickets
L = 12; x = noise(L, 150, 700, -.4) * .012; tt = np.arange(int(L * SR)) / SR
for f, rate, g, ph in ((4150, 1.5, .5, 0), (4550, 1.25, .3, .4), (3900, 1.75, .22, .7)):
    gate = np.clip(np.sin(2 * np.pi * (rate * tt + ph)) * 4, 0, 1) * (.5 + .5 * np.sin(2 * np.pi * 27 * tt)) ** 2
    x += np.sin(2 * np.pi * f * tt) * gate * g * .12
save("gece", echo(x, .3), .5)
# little bells, tonic / fifth only so they fit under the song
def bells(notes, gap, L):
    x = np.zeros(int(L * SR))
    for k, n in enumerate(notes):
        f = 261.63 * 2 ** ((TONIC + n) / 12); m = int(2.6 * SR); t = np.arange(m) / SR
        s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.2), (2.76, .35, 5), (5.4, .15, 9), (2, .25, 3)))
        i = int((.02 + k * gap) * SR); e = min(len(x), i + m); x[i:e] += (s * np.minimum(1, t / .003))[:e - i] * (.75 + .25 * k / len(notes))
    x[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR)); return x
save("canlar", bells([12, 19, 24, 31, 36], .16, 3.6), .6, False)
save("fener", bells([24, 31], .09, 2.2), .5, False)
