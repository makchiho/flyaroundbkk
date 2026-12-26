// What the sound makers in this folder share: birds' whistles, rough throats, things in a row, and crowds spread from left to right.
import { TAU, cl, mix, ss, secs, white, filter, add, addLoop, line, harmonics } from '../dsp.js';
const { sin, cos, pow, PI } = Math;
const last = (pts) => pts[pts.length - 1][0];
// a bird's syringe: nearly a pure tone along points [[t, hz], ...]; bright: overtones, trill: [hz, depth] a flutter of the pitch
export function whistle(sr, pts, { env = [0.012, 0.03], bright = 0.12, trill, flat = 0.8 } = {}) {
  const sec = last(pts),
    f = line(pts, true),
    e = (t) => ss(0, env[0], t) * ss(sec, sec - env[1], t) * mix(sin(PI * cl(t / sec)), 1, flat);
  return harmonics(sec + 0.004, sr, trill ? (t) => f(t) * (1 + trill[1] * sin(TAU * trill[0] * t)) : f, [1, bright, bright * bright * 1.5], e);
}
// a throat: harmonics through resonances. pts: pitch; form: [[hz, sharpness, loudness], ...]; amp: loudness along points; rough: [hz, depth]
export function cry(sr, r, pts, { form, env = [0.02, 0.06], amp, rough, noise = 0.1, top = 30, tilt = 1.1 } = {}) {
  const sec = last(pts),
    H = Array.from({ length: top }, (_, h) => 1 / pow(h + 1, tilt)),
    a = amp ? line(amp) : () => 1,
    e = (t) => ss(0, env[0], t) * ss(sec, sec - env[1], t) * a(t) * (rough ? 1 - rough[1] * (0.5 + 0.5 * sin(TAU * rough[0] * t)) : 1),
    d = harmonics(sec + 0.01, sr, line(pts, true), H, e);
  if (noise) {
    const w = white(d.length, r);
    for (let i = 0; i < d.length; i++) d[i] += w[i] * noise * e(i / sr);
  }
  const o = new Float32Array(d.length);
  for (const [hz, q, g] of form) add(o, filter(Float32Array.from(d), sr, 'band', hz, q), 0, g);
  return o;
}
// [[when, sound, loudness], ...] one after the other or over each other
export function series(sr, sec, list) {
  const d = secs(sec, sr);
  for (const [t, s, g = 1] of list) add(d, s, t * sr, g);
  return d;
}
// n singers stand from left to right round a loop of `sec` seconds: f(k, put), put(sound, when, loudness)
export function round(sr, sec, n, f) {
  const L = secs(sec, sr),
    R = secs(sec, sr);
  for (let k = 0; k < n; k++) {
    // every other one on the other side, so that neighbours in the list are far apart
    const p = (((k * 0.618) % 1) + 0.5 / n) % 1,
      gl = cos((p * PI) / 2),
      gr = sin((p * PI) / 2);
    f(k, (s, t, g = 1) => {
      addLoop(L, s, t * sr, g * gl);
      addLoop(R, s, (t + (0.5 - p) * 0.0006) * sr, g * gr);
    });
  }
  return [L, R];
}
