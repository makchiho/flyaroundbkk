// The echo of places, made of dying noise and the first few reflections; and which of them surrounds the ear. Runs in Node as well.
import { cl, mix, ss, dice, hash, white, filter, sweep, shape, add, secs, gain } from './dsp.js';
const { exp, sqrt, pow, floor, max, min } = Math;
// long: seconds until low, middle and high notes have died away; first: [seconds, loudness] of single reflections; rise: how slowly it
// builds up (leaves and trunks scatter, walls answer at once); wet: how much of it one hears
/* prettier-ignore */
export const ROOMS = {
  room:   { long: [0.45, 0.4, 0.28], first: [[0.006, 0.6], [0.011, 0.5], [0.017, 0.4], [0.026, 0.3]], rise: 0.004, wet: 0.35 },
  hall:   { long: [2.6, 2.3, 1.2], first: [[0.019, 0.4], [0.031, 0.35], [0.047, 0.3], [0.068, 0.25]], rise: 0.03, wet: 0.5 }, // of a temple: wood and plaster
  soi:    { long: [0.7, 0.8, 0.5], first: [[0.014, 0.7], [0.028, 0.5], [0.043, 0.4], [0.057, 0.3], [0.072, 0.22], [0.1, 0.16]], rise: 0.006, wet: 0.28 },
  street: { long: [1.5, 1.6, 0.8], first: [[0.045, 0.45], [0.092, 0.3], [0.137, 0.24], [0.19, 0.16]], rise: 0.05, wet: 0.2 },
  under:  { long: [1.5, 1.3, 0.6], first: [[0.022, 0.6], [0.045, 0.45], [0.066, 0.3]], rise: 0.015, wet: 0.4 }, // below a viaduct
  tunnel: { long: [3.2, 2.6, 1.1], first: [[0.017, 0.5], [0.034, 0.45], [0.052, 0.4], [0.07, 0.35]], rise: 0.02, wet: 0.6 },
  cave:   { long: [3.8, 3, 1.3], first: [[0.03, 0.4], [0.071, 0.35], [0.12, 0.3]], rise: 0.05, wet: 0.6 },
  forest: { long: [0.8, 1.1, 0.7], first: [], rise: 0.11, wet: 0.2 },
  valley: { long: [1.6, 1.8, 0.6], first: [[0.42, 0.5], [0.61, 0.4], [0.93, 0.3], [1.4, 0.2]], rise: 0.2, wet: 0.16, smear: 0.07 },
};
export function echo(name, sr, small = false) {
  const R = ROOMS[name],
    T = R.long.map((t) => (small ? min(t, 1.1) : t)),
    sec = max(...T) * 0.8 + (R.first.length ? R.first[R.first.length - 1][0] : 0);
  return [0, 1].map((c) => {
    const r = dice(hash(name, c)),
      o = secs(sec, sr);
    // three bands, each dying at its own pace
    [['low', 320], ['band', 1300], ['high', 3600]].forEach(([type, f], i) => {
      const d = filter(white(o.length, r), sr, type, f, i === 1 ? 0.4 : 0.6),
        a = [0.8, 1, 0.3][i];
      shape(d, (t) => a * (1 - exp(-t / R.rise)) * exp((-6.9 * t) / T[i]), sr);
      add(o, d);
    });
    for (const [t, a] of R.first) {
      const at = t * r.to(0.93, 1.07);
      if (R.smear) {
        const d = filter(white(R.smear * 4 * sr, r), sr, 'low', 1100);
        add(o, shape(d, (q) => (q / R.smear) * exp(-q / R.smear), sr), at * sr, a * 0.5);
      } else {
        const d = filter(white(0.004 * sr, r), sr, 'low', 5200);
        add(o, shape(d, (q) => exp(-q * 900), sr), at * sr, a * 2.6);
      }
    }
    shape(o, (t) => ss(sec, sec * 0.8, t), sr);
    let e = 0;
    for (const v of o) e += v * v;
    return gain(o, 1 / sqrt(e));
  });
}
// What is around: walls = how far the nearest wall is in some directions (metres; Infinity: none), roof = how high the ceiling is,
// kind = 'forest' or other, relief = how many metres the land rises and falls within a kilometre, above = height above the ground
export function surroundings({ walls = [], roof = Infinity, forest = 0, relief = 0, above = 2, town = 0 }) {
  if (above > 60) return null;
  const n = walls.length || 1,
    near = walls.filter((d) => d < 11).length / n,
    some = walls.filter((d) => d < 45).length / n,
    mean = walls.reduce((s, d) => s + min(d, 60), 0) / n;
  if (roof < 16) {
    if (some > 0.7) return mean < 4.5 ? 'room' : mean < 30 ? 'hall' : 'under';
    return 'under';
  }
  if (near > 0.45) return 'soi';
  if (some > 0.45) return 'street';
  if (forest > 0.5) return relief > 260 ? 'valley' : 'forest';
  if (relief > 160) return 'valley';
  // nothing is known of the walls yet: the density of the houses has to do
  if (!walls.some((d) => d < Infinity) && town > 0.6) return 'street';
  return null;
}

// ---- thunder ----
// The channel is a crooked line, kilometres long. Every bend of it cracks at the same instant, and what we hear is only that some of them
// are nearer than others: so it is computed, from a random walk between cloud and ground, dist metres away.
export function thunder(sr, r, dist, power = 0.7) {
  const c = 343,
    top = r.to(3500, 6000),
    walk = (x, y, z, to, n, a, wander, out) => {
      for (let i = 0; i < n; i++) {
        const q = 1 / (n - i);
        x += (to[0] - x) * q + r.to(-1, 1) * wander;
        y += (to[1] - y) * q + r.to(-1, 1) * wander;
        z += (to[2] - z) * q;
        out.push([x, y, z, a]);
      }
      return out;
    },
    ground = [dist, 0, 0],
    phase = r.to(0, 6.28),
    spread = r.to(-1, 1) * 2600,
    line = walk(dist + r.to(-1500, 1500), spread, top, ground, 520, 1, 34, []);
  for (let b = 0; b < 5; b++) {
    const p = line[floor(r.to(0.1, 0.7) * line.length)];
    walk(p[0], p[1], p[2], [p[0] + r.to(-1800, 1800), p[1] + r.to(-1800, 1800), max(200, p[2] - r.to(500, 2200))], 130, 0.35, 30, line);
  }
  const D = line.map(([x, y, z]) => Math.hypot(x, y, z)),
    first = min(...D),
    sec = min(15, (max(...D) - first) / c + 2.2),
    n = floor(sec * sr),
    // three distances of dullness: the air swallows the high notes first
    cut = [0, 900, 2600].map((d) => 95 + 7800 * exp(-(first + d) / 800)),
    out = [secs(sec, sr), secs(sec, sr)];
  for (let q = 0; q < 3; q++) {
    const L = secs(sec, sr),
      R = secs(sec, sr);
    line.forEach(([x, y, , a], i) => {
      const e = D[i] - first;
      if ((e < 500 ? 0 : e < 1900 ? 1 : 2) !== q) return;
      const at = (e / c + 0.02) * sr,
        // stretches of the channel that lie across the line of sight clap, the others only mutter
        clap = 0.25 + 1.5 * pow(0.5 + 0.5 * Math.sin(i * 0.071 + phase) * Math.sin(i * 0.017 + 2 * phase), 3),
        g = a * r.to(0.3, 1.2) * r.sign() * clap * pow(first / D[i], 1.5) * exp(-e / 2100),
        p = 0.5 + 0.45 * (y / D[i]),
        len = r.to(0.005, 0.016) * sr;
      // each crack: up at once, down in a line, up again
      for (let j = 0; j < len; j++) {
        const k = floor(at + j);
        if (k >= n) break;
        const v = g * (1 - (2 * j) / len);
        L[k] += v * (1 - p);
        R[k] += v * p;
      }
    });
    [L, R].forEach((d, ch) => {
      filter(filter(d, sr, 'low', cut[q], 0.6), sr, 'low', cut[q] * 1.6, 0.6);
      add(out[ch], d);
    });
  }
  // hills and houses give some of it back
  return out.map((d, ch) => {
    const w = secs(sec, sr);
    for (let i = 0; i < 26; i++) add(w, d, r.to(0.05, 1) ** 1.3 * 2.6 * sr, 0.16 * exp(-i / 14) * r.sign());
    filter(w, sr, 'low', 300 + 900 * exp(-dist / 1500));
    add(d, w);
    return shape(filter(d, sr, 'high', 24), (t) => power * ss(sec, sec * 0.72, t), sr);
  });
}
