// What the sound makers in this folder share: birds' whistles, rough throats, things in a row, and crowds spread from left to right.
import { TAU, cl, mix, ss, secs, white, filter, sweep, add, addLoop, line, harmonics } from '../dsp.js';
const { sin, cos, pow, min, max, PI } = Math;
const last = (pts) => pts[pts.length - 1][0];
// a bird's syringe: nearly a pure tone along points [[t, hz], ...]; bright: overtones, trill: [hz, depth] a flutter of the pitch
export function whistle(sr, pts, { env = [0.012, 0.03], bright = 0.12, trill, flat = 0.8 } = {}) {
  const sec = last(pts),
    f = line(pts, true),
    e = (t) => ss(0, env[0], t) * ss(sec, sec - env[1], t) * mix(sin(PI * cl(t / sec)), 1, flat);
  return harmonics(
    sec + 0.004,
    sr,
    trill ? (t) => f(t) * (1 + trill[1] * sin(TAU * trill[0] * t)) : f,
    [1, bright, bright * bright * 1.5],
    e,
  );
}
// what a throat of flesh does to a line of points: round corners, and a pitch that is never quite still
const alive = (r, pts, shaky) => {
  const f = line(pts, true),
    wide = min(0.03, last(pts) / 12),
    p = [r() * 7, r() * 7, r() * 7];
  return (t) => {
    let v = 0;
    for (const q of [-1, -0.5, 0, 0.5, 1]) v += f(max(0, t + q * wide));
    return (
      (v / 5) *
      (1 + shaky * (0.5 * sin(TAU * 5.3 * t + p[0]) + 0.35 * sin(TAU * 11.7 * t + p[1]) + 0.3 * sin(TAU * 27.1 * t + p[2])))
    );
  };
};
// a throat: harmonics through resonances. pts: pitch; form: [[hz, sharpness, loudness], ...], hz may be points [[t, hz], ...] when the
// mouth opens and closes; amp: loudness along points; rough: [hz, depth]; shaky: how unsteady the pitch is
export function cry(sr, r, pts, { form, env = [0.02, 0.06], amp, rough, noise = 0.1, top = 30, tilt = 1.1, shaky = 0.012 } = {}) {
  const sec = last(pts),
    H = Array.from({ length: top }, (_, h) => 1 / pow(h + 1, tilt)),
    a = amp ? line(amp) : () => 1,
    beat = r() * 6,
    // the flutter of the folds is no machine either
    flutter = (t) => 0.5 + 0.5 * sin(TAU * rough[0] * t + 1.3 * sin(TAU * rough[0] * 0.23 * t + beat)),
    e = (t) => ss(0, env[0], t) * ss(sec, sec - env[1], t) * a(t) * (rough ? 1 - rough[1] * flutter(t) : 1),
    d = harmonics(sec + 0.01, sr, alive(r, pts, shaky), H, e);
  if (noise) {
    const w = white(d.length, r);
    for (let i = 0; i < d.length; i++) d[i] += w[i] * noise * e(i / sr);
  }
  const o = new Float32Array(d.length);
  for (const [hz, q, g] of form) {
    const at = Array.isArray(hz) && line(hz, true),
      c = Float32Array.from(d);
    add(o, at ? sweep(c, sr, 'band', (i) => at(i / sr), q) : filter(c, sr, 'band', hz, q), 0, g);
  }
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
