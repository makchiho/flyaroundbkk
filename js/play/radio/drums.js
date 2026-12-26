// Things that are struck: the drum kit of a dance band, and the drums, gongs and little cymbals of the country.
import { TAU, cl, secs, white, filter, add, modes, harmonics, drive, fade, shape, sweep } from '../../sound/dsp.js';
const { sin, exp, pow, min, floor, PI } = Math;
const noise = (sr, r, sec, fall, type, f, q = 0.7) => {
  const d = white(floor(sec * sr), r);
  filter(d, sr, type, f, q);
  return shape(d, (t) => exp(-t / fall) * min(1, t / 0.0006), sr);
};
// a skin: the pitch falls as the stroke dies; over: other ways to swing, [ratio, seconds, loudness]
const skin = (sr, f, sec, { drop = 1.5, fast = 0.02, over = [] } = {}) => {
  const d = harmonics(
    sec * 1.1,
    sr,
    (t) => f * (1 + (drop - 1) * exp(-t / fast)),
    [1],
    (t) => exp((-6.9 * t) / sec) * min(1, t / 0.0008),
  );
  return over.length ? add(d, modes(sec, sr, over.map(([k, s, g]) => [f * k, s, g]))) : d; // prettier-ignore
};
// cymbals: a crowd of partials that fit nothing
const METAL = [1, 1.342, 1.62, 1.98, 2.34, 2.51, 2.83, 3.2, 3.62, 4.1];
const plate = (sr, r, f, sec, bright = 0.6) => {
  const w = noise(sr, r, sec, sec / 4.6, 'high', f * 9, 0.6),
    m = modes(sec, sr, METAL.map((k, i) => [f * k * 6, sec * (0.9 - i * 0.05), 0.11])); // prettier-ignore
  return add(w, m, 0, 1 - bright * 0.5);
};
export const DRUMS = {
  kick: (sr, r, { v }) =>
    add(drive(skin(sr, 50, 0.38, { drop: 3.2, fast: 0.022 }), 1.5), noise(sr, r, 0.012, 0.003, 'band', 3200), 0, 0.35 * v),
  boom: (sr) => drive(skin(sr, 44, 0.75, { drop: 2.4, fast: 0.03 }), 1.4),
  // dull and close, as from an old record
  thud: (sr, r) =>
    filter(
      add(drive(skin(sr, 56, 0.24, { drop: 2.2, fast: 0.02 }), 1.8), noise(sr, r, 0.02, 0.005, 'band', 1400), 0, 0.2),
      sr,
      'low',
      2400,
    ),
  snare: (sr, r, { v }) => add(skin(sr, 188, 0.16, { drop: 1.35, fast: 0.012, over: [[1.62, 0.1, 0.4]] }), noise(sr, r, 0.24, 0.05, 'high', 1300), 0, 0.75 + 0.3 * v), // prettier-ignore
  // with the room open for a moment and then shut
  gated(sr, r, { v }) {
    const d = add(skin(sr, 172, 0.2, { drop: 1.4, fast: 0.015 }), noise(sr, r, 0.22, 0.05, 'high', 1000), 0, 0.8),
      w = noise(sr, r, 0.3, 0.4, 'band', 1900, 0.4),
      o = secs(0.32, sr);
    add(o, d);
    return add(o, fade(w, 200, 0.05 * sr), 0.01 * sr, 0.42);
  },
  dusty: (sr, r) =>
    filter(add(skin(sr, 205, 0.12, { drop: 1.3 }), noise(sr, r, 0.17, 0.035, 'band', 1900, 0.5), 0, 1.1), sr, 'low', 5200),
  rim: (sr, r) => add(modes(0.09, sr, [[1720, 0.045, 0.7], [2650, 0.03, 0.4], [820, 0.05, 0.5]]), noise(sr, r, 0.01, 0.003, 'high', 2000), 0, 0.4), // prettier-ignore
  clap(sr, r) {
    const d = secs(0.3, sr);
    for (const [t, g] of [[0, 0.7], [0.011, 0.8], [0.023, 1]]) add(d, noise(sr, r, 0.16, t === 0.023 ? 0.06 : 0.008, 'band', 1300, 0.9), t * sr, g); // prettier-ignore
    return d;
  },
  hat: (sr, r) => plate(sr, r, 700, 0.07, 0.9),
  open: (sr, r) => plate(sr, r, 700, 0.42, 0.8),
  ride: (sr, r) => add(plate(sr, r, 560, 0.9, 0.5), modes(0.7, sr, [[2900, 0.6, 0.2], [4350, 0.4, 0.13]])), // prettier-ignore
  crash: (sr, r) => plate(sr, r, 480, 1.9, 0.85),
  tom: (sr, r, { m = 60 }) =>
    add(skin(sr, 118 * pow(2, (m - 60) / 12), 0.42, { drop: 1.55, fast: 0.04 }), noise(sr, r, 0.03, 0.01, 'band', 900), 0, 0.2),
  shaker: (sr, r) => fade(noise(sr, r, 0.09, 0.03, 'high', 5200), 0.018 * sr, 200),
  tambourine: (sr, r) => plate(sr, r, 1050, 0.16, 0.5),
  cowbell: (sr) => drive(modes(0.3, sr, [[562, 0.22, 0.7], [845, 0.2, 0.6], [1690, 0.09, 0.2], [2540, 0.05, 0.12]]), 1.6), // prettier-ignore
  conga: (sr, r, { m = 60, slap = 0 }) => add(skin(sr, 208 * pow(2, (m - 60) / 12), slap ? 0.09 : 0.26, { drop: 1.12, over: [[1.6, 0.08, 0.25], [2.3, 0.05, 0.14]] }), noise(sr, r, 0.03, slap ? 0.012 : 0.004, 'band', slap ? 2600 : 1200), 0, slap ? 0.9 : 0.25), // prettier-ignore
  timbale: (sr, r, { m = 60 }) => add(skin(sr, 330 * pow(2, (m - 60) / 12), 0.2, { drop: 1.1, over: [[1.5, 0.15, 0.5], [2.4, 0.1, 0.4], [3.4, 0.07, 0.3]] }), noise(sr, r, 0.03, 0.006, 'high', 2500), 0, 0.4), // prettier-ignore
  // ---- of the country ----
  // ching: two small thick cups of bronze; open they ring, 'chap' they are held together
  ching: (sr) => modes(1.6, sr, [[2480, 1.4, 0.5], [2496, 1.2, 0.35], [5310, 0.7, 0.24], [8650, 0.35, 0.12]]), // prettier-ignore
  chap: (sr, r) => add(modes(0.12, sr, [[2420, 0.055, 0.6], [5180, 0.035, 0.35]]), noise(sr, r, 0.02, 0.006, 'high', 4200), 0, 0.3), // prettier-ignore
  chab: (sr, r) => plate(sr, r, 610, 0.5, 0.9), // thin hand cymbals
  krap: (sr, r) => add(modes(0.12, sr, [[1130, 0.05, 0.8], [1890, 0.035, 0.5], [3100, 0.02, 0.3]]), noise(sr, r, 0.008, 0.003, 'high', 2600), 0, 0.4), // prettier-ignore
  mong: (sr, r, { m = 60 }) => { const f = 172 * pow(2, (m - 60) / 12); return modes(2.8, sr, [[f, 2.4, 1], [f * 1.004, 2.1, 0.5], [f * 2.02, 1.1, 0.35], [f * 2.76, 0.6, 0.16], [f * 4.1, 0.3, 0.1]], 0.003); }, // prettier-ignore
  // the long drum of processions: rice paste on the skin makes it deep, the edge is sharp
  long: (sr, r, { edge = 0 }) => edge ? add(skin(sr, 262, 0.1, { drop: 1.05, over: [[1.6, 0.07, 0.5], [2.6, 0.05, 0.4]] }), noise(sr, r, 0.03, 0.008, 'band', 2700), 0, 0.8) : add(skin(sr, 82, 0.5, { drop: 1.25, fast: 0.05, over: [[2.1, 0.12, 0.2]] }), noise(sr, r, 0.02, 0.006, 'band', 700), 0, 0.3), // prettier-ignore
  // taphon and its kin, laid on a stand: 'thum' the deep head, 'ting' and 'pa' the small one
  taphon(sr, r, { tone = 0 }) {
    if (tone === 0) return add(skin(sr, 92, 0.6, { drop: 1.16, fast: 0.06, over: [[2, 0.2, 0.25]] }), noise(sr, r, 0.02, 0.006, 'band', 600), 0, 0.3); // prettier-ignore
    if (tone === 1) return skin(sr, 246, 0.34, { drop: 1.04, over: [[2.0, 0.2, 0.4], [3.01, 0.12, 0.2]] }); // prettier-ignore
    return add(skin(sr, 270, 0.07, { drop: 1.05 }), noise(sr, r, 0.03, 0.01, 'band', 1900), 0, 1);
  },
  // thap of the south: a pair of goblets of wood
  thap(sr, r, { tone = 0, m = 60 }) {
    const k = pow(2, (m - 60) / 12);
    if (tone === 0) return add(skin(sr, 148 * k, 0.32, { drop: 1.1, over: [[1.59, 0.1, 0.2]] }), noise(sr, r, 0.015, 0.004, 'band', 900), 0, 0.3); // prettier-ignore
    if (tone === 1) return add(skin(sr, 390 * k, 0.11, { drop: 1.02, over: [[1.5, 0.08, 0.5], [2.2, 0.06, 0.3]] }), noise(sr, r, 0.02, 0.005, 'high', 2200), 0, 0.5); // prettier-ignore
    return noise(sr, r, 0.05, 0.012, 'band', 1500, 0.8);
  },
  rammana: (sr, r, { tone = 0 }) => add(skin(sr, tone ? 236 : 112, tone ? 0.12 : 0.34, { drop: 1.14, over: [[1.6, 0.08, 0.3]] }), noise(sr, r, 0.03, 0.01, 'band', tone ? 2300 : 1100), 0, tone ? 0.7 : 0.3), // prettier-ignore
  // a spoon against a thick cup
  cup: (sr, r, { m = 60 }) => { const f = 2350 * pow(2, (m - 60) / 12); return add(modes(0.22, sr, [[f, 0.12, 0.6], [f * 1.51, 0.09, 0.4], [f * 2.36, 0.06, 0.22]]), noise(sr, r, 0.006, 0.002, 'high', 3500), 0, 0.3); }, // prettier-ignore
  // of the station, not of the band
  pip: (sr, r, { d = 0.1, m = 60 }) =>
    fade(
      harmonics(d, sr, () => 1000 * pow(2, (m - 60) / 12), [1]),
      0.004 * sr,
      0.004 * sr,
    ),
  whoosh(sr, r, { d = 0.9 }) {
    const w = white(floor(d * sr), r);
    sweep(w, sr, 'band', (i) => 400 + 5200 * sin((PI * i) / w.length) ** 2, 1.4);
    return shape(w, (t) => sin((PI * t) / d) ** 2, sr);
  },
  crackle(sr, r, { d = 4 }) {
    const o = secs(d, sr);
    for (let k = 0; k < d * 9; k++)
      add(o, noise(sr, r, 0.004, 0.0008, 'band', r.to(1500, 5000), 1), r() * (d - 0.01) * sr, r() ** 4 * 1.2 + 0.05);
    const w = white(o.length, r);
    filter(w, sr, 'band', 2600, 0.4);
    return fade(add(o, w, 0, 0.012), 0.02 * sr, 0.02 * sr);
  },
};
