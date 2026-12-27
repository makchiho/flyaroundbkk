// Water, wind and rain. Entries as in wild.js; sr: a dull sound is kept at a lower rate, which halves its memory.
import {
  TAU,
  cl,
  mix,
  ss,
  secs,
  white,
  pink,
  brown,
  filter,
  filterLoop,
  sweep,
  shape,
  slow,
  add,
  addLoop,
  seam,
  modes,
  gain,
} from '../dsp.js';
import { series, round } from './tools.js';
import { thunder } from '../rooms.js';
const { sin, cos, exp, PI, pow, floor, max } = Math,
  both = (f) => [f(0), f(1)];
// a bubble rings at a pitch given by its size, which rises a little as it comes up
function bubble(sr, f, len, up = 0.25) {
  const n = floor(len * 5 * sr),
    d = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    p += (f * (1 + (up * t) / len)) / sr;
    d[i] = sin(TAU * p) * exp(-t / len) * ss(0, 0.0015, t);
  }
  return d;
}
const bubbles = (sr, r, sec, rate, lo, hi, len = 9) =>
  round(sr, sec, 24, (k, put) => {
    // a few sizes each, over and over: nobody can tell, and it is made ten times as fast
    const some = Array.from({ length: 5 }, () => {
      const f = lo * pow(hi / lo, r());
      return [bubble(sr, f, len / f, r.to(0.05, 0.5)), pow(lo / f, 0.35)];
    });
    for (let j = 0, n = (sec * rate) / 24; j < n; j++) {
      const [b, a] = r.pick(some);
      put(b, r() * sec, (pow(r(), 2.2) * 0.9 + 0.03) * a);
    }
  });
// drops landing: a tick, and the short ring of what they land on
const drops = (sr, r, sec, rate, lo, hi, ring, tick) =>
  round(sr, sec, 16, (k, put) => {
    const some = [];
    for (let j = 0; j < 9; j++) {
      const f = lo * pow(hi / lo, r()),
        len = ring * r.to(0.5, 1.5),
        m = floor(len * sr),
        d = new Float32Array(m),
        w = (TAU * f) / sr;
      let q = 0;
      for (let i = 0; i < m; i++) {
        const e = exp((-6 * i) / m) * (i < 12 ? i / 12 : 1);
        q += (r() * 2 - 1 - q) * 0.6;
        d[i] = e * (sin(w * i) * (1 - tick) + (i < 90 ? q * tick * 2 : 0));
      }
      some.push(d);
    }
    for (let j = 0, n = (sec * rate) / 16; j < n; j++) put(r.pick(some), r() * sec, pow(r(), 3) * 0.95 + 0.04);
  });
const bed = (sr, r, sec, make, ...F) =>
  both(() => {
    const d = seam(make((sec + 1.5) * sr, r), 1.5 * sr);
    for (const [t, f, q, g] of F) filterLoop(d, sr, t, f, q, g);
    return d;
  });
// slow waves of loudness that fit the loop: k whole turns of random depth
const breathe = (sr, r, sec, ch, depth, turns = [1, 2, 3, 5]) => {
  const w = turns.map((k) => [k, r() * TAU, depth * r.to(0.4, 1)]);
  ch.forEach((d, c) => slow(d, (t) => w.reduce((g, [k, p, a]) => g * (1 + a * sin((TAU * k * t) / sec + p + c * 0.5)), 1), sr));
  return ch;
};
// one wave on a beach, first to last: it stands up, breaks along its length, runs up the sand, hisses back
function wave(sr, r, sec, big) {
  const crash = sec * r.to(0.22, 0.3);
  return both((c) => {
    const lag = c ? r.to(0.02, 0.3) : 0,
      at = crash + lag,
      low = brown(sec * sr, r, 30),
      mid = pink(sec * sr, r),
      top = white(sec * sr, r);
    filter(low, sr, 'high', 55);
    sweep(low, sr, 'low', (i) => 90 + 260 * big * exp(-(((i / sr - at) / 1.1) ** 2)));
    slow(low, (t) => 0.6 * big * (0.35 * ss(0, at, t) + exp(-(((t - at) / 0.9) ** 2))) * ss(sec, sec * 0.6, t), sr);
    sweep(mid, sr, 'low', (i) => {
      const t = i / sr;
      return 350 + 3300 * ss(at - 1, at + 0.25, t) * mix(1, 0.3, ss(at + 0.3, sec, t));
    });
    slow(
      mid,
      (t) => (0.12 * ss(0, at, t) + ss(at - 0.7, at + 0.15, t) * exp(-max(0, t - at) / (sec * 0.2))) * ss(sec, sec * 0.75, t),
      sr,
    );
    filter(filter(top, sr, 'high', 2600), sr, 'low', 9500);
    // the foam, long after: grains that go out one by one
    slow(top, (t) => 0.2 * ss(at - 0.2, at + 0.9, t) * exp(-max(0, t - at - 0.8) / (sec * 0.24)) * ss(sec, sec * 0.7, t), sr);
    add(low, mid);
    return add(low, top);
  });
}
/* prettier-ignore */
export const air = {
  // ---- water ----
  'water.stream': { loop: true, level: -33, ref: 3, reach: 90, make(sr, r) {
    const b = bubbles(sr, r, 9, 420, 420, 2600), n = bed(sr, r, 9, pink, ['band', 900, 0.5], ['high', 250]);
    return b.map((d, c) => add(gain(d, 0.55), breathe(sr, r, 9, [n[c]], 0.15)[0], 0, 0.55));
  } },
  'water.fall': { loop: true, level: -26, ref: 12, reach: 700, make(sr, r) {
    const n = bed(sr, r, 10, pink, ['high', 60], ['low', 5200, 0.5], ['peak', 420, 0.6, 4]), b = bubbles(sr, r, 10, 260, 160, 900, 7);
    return breathe(sr, r, 10, n.map((d, c) => add(d, b[c], 0, 0.35)), 0.1);
  } },
  // ripples against a jetty, a hull, the wall of a canal
  'water.lap': { loop: true, level: -36, ref: 3, reach: 60, make: (sr, r) => round(sr, 13, 9, (k, put) => {
    for (let j = 0; j < 4; j++) {
      const t = r() * 13, a = r.to(0.4, 1), s = shape(filter(pink(0.9 * sr, r), sr, 'band', r.to(320, 760), 0.8), (q) => ss(0, 0.16, q) * ss(0.85, 0.2, q), sr);
      put(s, t, a * 0.8);
      for (let i = 0; i < 5; i++) { const f = r.to(260, 900); put(bubble(sr, f, 14 / f, 0.4), t + r.to(0.05, 0.6), a * r.to(0.1, 0.5)); }
    }
  }) },
  // the open sea from the shore, without any single wave
  'sea.far': { loop: true, level: -32, sr: 32000, make(sr, r) {
    // the deep part is all of the surf together; above it the hiss of what breaks just now somewhere along the beach, here, then there
    const o = breathe(sr, r, 19, bed(sr, r, 19, pink, ['low', 520, 0.5], ['high', 45]), 0.28, [1, 2, 3, 4, 7]),
      foam = round(sr, 19, 13, (k, put) => {
        const d = r.to(3.5, 6.5), at = d * r.to(0.2, 0.35), f = r.to(1400, 3200), w = filter(filter(pink(d * sr, r), sr, 'high', 380), sr, 'low', f, 0.5);
        put(slow(w, (t) => ss(0, at, t) ** 1.5 * exp(-max(0, t - at) / (d * 0.24)) * ss(d, d * 0.75, t), sr), r() * 19, r.to(0.25, 1));
      });
    return o.map((d, c) => add(gain(d, 0.72), foam[c], 0, 0.62));
  } },
  'sea.wave': { n: 5, level: -25, ref: 14, reach: 420, make: (sr, r, k) => wave(sr, r, r.to(7, 9.5), 0.55 + 0.1 * k) },
  'sea.ripple': { n: 5, level: -30, ref: 10, reach: 260, make: (sr, r) => wave(sr, r, r.to(4.5, 6.5), 0.3) },
  // head under water: the ears close, somewhere bubbles go up
  'water.under': { loop: true, level: -30, sr: 32000, make(sr, r) {
    const n = bed(sr, r, 12, brown, ['low', 260, 0.7], ['high', 35]);
    return breathe(sr, r, 12, bubbles(sr, r, 12, 5, 240, 900, 16).map((d, c) => add(gain(d, 0.35), n[c], 0, 0.8)), 0.25);
  } },
  'splash.small': { n: 4, level: -30, ref: 3, reach: 60, make: (sr, r) => splash(sr, r, 0.5, 0.35) },
  splash: { n: 4, level: -24, ref: 5, reach: 160, make: (sr, r) => splash(sr, r, 1.5, 1) },
  // one stroke of an arm, or a paddle
  'water.stroke': { n: 5, level: -32, ref: 3, reach: 40, make: (sr, r) => {
    const d = shape(sweep(pink(0.7 * sr, r), sr, 'band', (i) => 500 + 900 * sin((PI * i) / (0.7 * sr)), 0.7), (t) => ss(0, 0.2, t) * ss(0.7, 0.25, t), sr);
    for (let i = 0; i < 9; i++) { const f = r.to(350, 1300); add(d, bubble(sr, f, 10 / f, 0.4), r.to(0.1, 0.5) * sr, r.to(0.05, 0.22)); }
    return d;
  } },
  drip: { n: 5, level: -38, ref: 2, reach: 25, make(sr, r) { const f = r.to(700, 1500); return series(sr, 0.25, [[0.001, bubble(sr, f * 1.6, 0.004, 0.1), 0.3], [0.02, bubble(sr, f, 0.022, 0.5)]]); } },

  // ---- wind ----
  'wind.leaves': { loop: true, level: -36, make(sr, r) {
    // a great many small slaps, thicker and thinner
    const n = bed(sr, r, 12, white, ['band', 2900, 0.45], ['high', 800], ['low', 7000]);
    const g = round(sr, 12, 12, (k, put) => {
      for (let j = 0; j < 95; j++) put(shape(filter(white(0.012 * sr, r), sr, 'band', r.to(1500, 6000), 1.2), (t) => exp(-t * 420) * ss(0, 0.0008, t), sr), r() * 12, r() ** 2 * 0.8);
    });
    return breathe(sr, r, 12, n.map((d, c) => add(gain(d, 0.3), g[c], 0, 0.35)), 0.34);
  } },
  'wind.palm': { loop: true, level: -37, make(sr, r) {
    const g = round(sr, 12, 10, (k, put) => {
      for (let j = 0; j < 34; j++) { const t = r() * 12; for (let i = 0, m = r.int(2, 6); i < m; i++) put(shape(filter(white(0.02 * sr, r), sr, 'band', r.to(900, 3600), 2), (q) => exp(-q * 300) * ss(0, 0.001, q), sr), t + i * r.to(0.015, 0.05), r() ** 1.6 * 0.9); }
    });
    return breathe(sr, r, 12, bed(sr, r, 12, white, ['band', 2300, 0.5]).map((d, c) => add(gain(d, 0.16), g[c], 0, 0.5)), 0.36);
  } },
  // on summits and high roofs: a moan that wanders
  'wind.high': { loop: true, level: -32, make(sr, r) {
    return both(() => {
      const sec = 16, d = pink((sec + 2) * sr, r), k = [1, 2, 3, 5].map((q) => [q, r() * TAU]);
      const f = (i) => { const t = (i / sr) * (TAU / sec); return 330 * pow(2, 0.55 * sin(k[0][0] * t + k[0][1]) + 0.35 * sin(k[1][0] * t + k[1][1]) + 0.2 * sin(k[3][0] * t + k[3][1])); };
      const a = sweep(Float32Array.from(d), sr, 'band', f, 3.2), b = sweep(Float32Array.from(d), sr, 'band', (i) => f(i) * 2.3, 6);
      add(a, b, 0, 0.22);
      const w = seam(a, 2 * sr);
      return slow(w, (t) => 0.75 + 0.25 * sin((TAU * 2 * t) / sec + k[2][1]), sr);
    });
  } },
  'wind.low': { loop: true, level: -33, sr: 32000, make: (sr, r) => breathe(sr, r, 14, bed(sr, r, 14, brown, ['low', 300, 0.6], ['high', 40]), 0.3) },
  // rushing past the ears: used with a filter that opens with speed
  rush: { loop: true, level: -28, make: (sr, r) => breathe(sr, r, 8, bed(sr, r, 8, pink, ['high', 120]), 0.07, [3, 5, 8, 13]) },
  bamboo: { n: 5, level: -36, ref: 6, reach: 60, make(sr, r) {
    // two canes rub and knock
    const f = r.to(260, 420), d = shape(filter(white(0.7 * sr, r), sr, 'band', f * 2.2, 14), (t) => (0.5 + 0.5 * sin(TAU * (26 + 30 * t) * t)) ** 6 * sin(PI * cl(t / 0.7)), sr);
    return add(gain(d, 1.2), modes(0.5, sr, [[f, 0.12, 0.6], [f * 2.7, 0.07, 0.4], [f * 5.1, 0.03, 0.2]]), r.to(0.1, 0.3) * sr);
  } },

  // ---- thunder, four distances ----
  'thunder.near': { n: 3, level: -16, sr: 32000, make: (sr, r) => thunder(sr, r, r.to(250, 500)) },
  'thunder.mid': { n: 3, level: -19, sr: 24000, make: (sr, r) => thunder(sr, r, r.to(1100, 1700)) },
  'thunder.far': { n: 3, level: -24, sr: 24000, make: (sr, r) => thunder(sr, r, r.to(3000, 4200)) },
  'thunder.horizon': { n: 3, level: -30, sr: 24000, make: (sr, r) => thunder(sr, r, r.to(7000, 9500)) },

  // ---- rain ----
  'rain.air': { loop: true, level: -31, make: (sr, r) => bed(sr, r, 9, pink, ['high', 1100, 0.5], ['low', 7800, 0.5]) },
  'rain.drops': { loop: true, level: -33, make: (sr, r) => drops(sr, r, 7, 420, 1500, 6000, 0.007, 0.6) },
  'rain.splash': { loop: true, level: -33, make: (sr, r) => drops(sr, r, 8, 110, 480, 2100, 0.024, 0.35) },
  // on leaves it is softer and lower
  'rain.leaves': { loop: true, level: -33, make: (sr, r) => drops(sr, r, 8, 520, 700, 2600, 0.01, 0.8).map((d) => filterLoop(d, sr, 'low', 3800)) },
  // under a tin roof one has to shout
  'rain.roof': { loop: true, level: -27, make(sr, r) {
    const a = drops(sr, r, 9, 620, 380, 2600, 0.03, 0.4), b = bed(sr, r, 9, pink, ['band', 1100, 0.6]);
    return a.map((d, c) => { filterLoop(d, sr, 'peak', 620, 1.4, 5); return filterLoop(add(d, b[c], 0, 0.5), sr, 'low', 6500); });
  } },
};
function splash(sr, r, sec, big) {
  return both(() => {
    const d = shape(
      sweep(pink(sec * sr, r), sr, 'low', (i) => 500 + 6500 * exp((-5 * i) / (sec * sr)), 0.6),
      (t) => ss(0, 0.012, t) * exp(-t / (sec * 0.2)),
      sr,
    );
    if (big > 0.6)
      add(
        d,
        shape(filter(brown(0.5 * sr, r), sr, 'low', 170), (t) => ss(0, 0.01, t) * exp(-t / 0.09), sr),
        0,
        0.5,
      );
    for (let i = 0; i < 40 * sec; i++) {
      const f = 380 * pow(6, r()),
        t = 0.04 + r() ** 1.5 * sec * 0.75;
      add(d, bubble(sr, f, 9 / f, 0.4), t * sr, r() ** 2 * 0.35 * exp(-t / (sec * 0.5)));
    }
    return shape(d, (t) => ss(sec, sec * 0.7, t), sr);
  });
}
