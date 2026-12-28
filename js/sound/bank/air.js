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
// drops on something that answers: partials() -> [[pitch, seconds, how much], ...] of one place it is hit; tick: the knock itself
const hits = (sr, r, sec, rate, partials, tick, top) =>
  round(sr, sec, 14, (k, put) => {
    const some = Array.from({ length: 7 }, () => {
      const d = modes(0.16, sr, partials());
      gain(d, 0.6);
      return add(
        d,
        filter(
          shape(white(0.012 * sr, r), (t) => exp(-t * 900), sr),
          sr,
          'low',
          top,
          0.6,
        ),
        0,
        tick,
      );
    });
    for (let j = 0, n = (sec * rate) / 14; j < n; j++) put(r.pick(some), r() * sec, pow(r(), 2.6) * 0.93 + 0.05);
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
// The deep part is all of the surf together; above it the hiss of what breaks just now somewhere along the beach, here, then there
function surf(sr, r, sec, n, top) {
  const o = breathe(sr, r, sec, bed(sr, r, sec, pink, ['low', 520, 0.5], ['high', 45]), 0.28, [1, 2, 3, 4, 7]),
    foam = round(sr, sec, n, (k, put) => {
      const d = r.to(3.5, 6.5),
        at = d * r.to(0.2, 0.35),
        w = filter(filter(pink(d * sr, r), sr, 'high', 380), sr, 'low', r.to(1400, top), 0.5);
      put(slow(w, (t) => ss(0, at, t) ** 1.5 * exp(-max(0, t - at) / (d * 0.24)) * ss(d, d * 0.75, t), sr), r() * sec, r.to(0.25, 1));
    });
  return o.map((d, c) => add(gain(d, 0.72), foam[c], 0, 0.62));
}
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
  // a skin of water that runs down rough lime: wide and soft, no roar, small rills in it here and there
  'water.film': { loop: true, level: -33, ref: 9, reach: 160, make(sr, r) {
    const n = bed(sr, r, 11, pink, ['high', 420], ['low', 4300, 0.5], ['peak', 1700, 0.5, 3]), b = bubbles(sr, r, 11, 200, 900, 3400, 6);
    return breathe(sr, r, 11, n.map((d, c) => add(d, b[c], 0, 0.3)), 0.12);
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
  // under the planks of a raft: the lake gurgles between bamboo stems and pats the hollow drums that carry it
  'raft.under': { loop: true, level: -35, ref: 2.5, reach: 45, make: (sr, r) => round(sr, 17, 9, (k, put) => {
    for (let j = 0; j < 5; j++) {
      const t = r() * 17, a = r.to(0.4, 1), s = shape(filter(pink(1.3 * sr, r), sr, 'band', r.to(210, 420), 1.1), (q) => ss(0, 0.35, q) * ss(1.25, 0.4, q), sr);
      put(s, t, a * 0.7);
      for (let i = 0; i < 9; i++) { const f = r.to(170, 520); put(bubble(sr, f, 20 / f, 0.3), t + r.to(0.1, 1.1), a * r.to(0.15, 0.6)); }
      const f = r.to(78, 108);
      put(modes(0.5, sr, [[f, 0.16, 0.8], [f * 1.63, 0.1, 0.45], [f * 2.9, 0.05, 0.25]], 0.012), t + r.to(0, 0.3), a * r.to(0.2, 0.55));
    }
  }) },
  // bamboo that rubs on bamboo as the raft gives, stick and slip
  'raft.creak': { n: 6, level: -39, ref: 2.5, reach: 40, make(sr, r) {
    const d = r.to(0.35, 0.9), o = secs(d + 0.15, sr), up = r.is(0.5) ? 1.5 : 0.7;
    for (let t = 0.01; t < d; ) {
      const q = t / d, v = sin(PI * q) * r.to(0.5, 1);
      add(o, modes(0.03, sr, [[r.to(430, 470), 0.008, v], [r.to(980, 1060), 0.006, 0.7 * v], [r.to(1900, 2100), 0.003, 0.35 * v]], 0.0004), t * sr);
      t += (1 / 46) * up ** (q * 2 - 1) * r.to(0.8, 1.25);
    }
    return o;
  } },
  // a wind pump of the salt pans: sails of cloth that flap, an axle of wood, a chain of small boards that pushes the brine up its trough. Two turns
  'wind.pump': { loop: true, level: -34, ref: 5, reach: 130, make(sr, r) {
    const turn = 6.4, sec = 2 * turn, n = (sec * sr) | 0, o = new Float32Array(n);
    const put = (d, t, a) => { const i = Math.round((((t % sec) + sec) % sec) * sr); for (let k = 0; k < d.length; k++) o[(i + k) % n] += d[k] * a; };
    for (let k = 0; k < 40; k++) { // the boards
      const t = (k / 40) * sec + r.to(-0.02, 0.02), f = r.to(300, 380);
      put(modes(0.12, sr, [[f, 0.03, 0.8], [f * 2.3, 0.016, 0.5], [f * 4.6, 0.008, 0.25]], 0.001), t, r.to(0.25, 0.5));
      for (let b = 0; b < 4; b++) { const q = r.to(300, 900); put(bubble(sr, q, 14 / q, 0.35), t + r.to(0.05, 0.28), r.to(0.08, 0.3)); }
    }
    for (let k = 0; k < 12; k++) // the cloths
      put(shape(filter(white(0.4 * sr, r), sr, 'band', r.to(420, 700), 0.6), (t) => ss(0, 0.12, t) * ss(0.4, 0.15, t) * (0.6 + 0.4 * sin(TAU * 13 * t)), sr), (k / 12) * sec, r.to(0.12, 0.3));
    for (let k = 0; k < 2; k++) for (const [at, up] of [[0.9, 1.3], [4.1, 0.8]]) { // the axle
      const long = r.to(0.5, 0.8);
      for (let t = 0; t < long; t += (1 / 62) * up ** ((t / long) * 2 - 1) * r.to(0.9, 1.1))
        put(modes(0.03, sr, [[r.to(610, 640), 0.009, 0.8], [r.to(1380, 1440), 0.006, 0.6], [2500, 0.003, 0.3]], 0.0004), k * turn + at + t, 0.3 * sin((PI * t) / long));
    }
    return o;
  } },
  // the open sea from the shore, without any single wave. In two layers that always sound together: 19 and 13 s long, so that the two do not fall
  // together again as long as anybody stands there; the shorter one is darker and half as dear
  'sea.far': { loop: true, whole: true, level: -35, sr: 32000, make: (sr, r) => surf(sr, r, 19, 13, 3200) },
  'sea.swell': { loop: true, whole: true, level: -35, sr: 12000, make: (sr, r) => surf(sr, r, 13.1, 8, 2200) },
  'sea.wave': { n: 5, level: -25, ref: 14, reach: 420, make: (sr, r, k) => wave(sr, r, r.to(7, 9.5), 0.55 + 0.1 * k) },
  'sea.ripple': { n: 5, level: -30, ref: 10, reach: 260, make: (sr, r) => wave(sr, r, r.to(4.5, 6.5), 0.3) },
  // head under water: the ears close, somewhere bubbles go up
  'water.under': { loop: true, level: -30, sr: 32000, make(sr, r) {
    const n = bed(sr, r, 12, brown, ['low', 260, 0.7], ['high', 35]);
    return breathe(sr, r, 12, bubbles(sr, r, 12, 5, 240, 900, 16).map((d, c) => add(gain(d, 0.35), n[c], 0, 0.8)), 0.25);
  } },
  // what divers hear on every reef: thousands of pistol shrimps that snap their claws, a crackling like fat in a pan, thick and thin by turns,
  // now and then one near by; and a parrot fish that scrapes at the coral
  'reef.crackle': { loop: true, level: -35, sr: 32000, make(sr, r) {
    const sec = 11, n = sec * sr, o = [new Float32Array(n), new Float32Array(n)];
    const snap = (a, f) => shape(filter(white(0.004 * sr, r), sr, 'band', f, 0.8), (t) => a * exp(-t * 1700), sr);
    for (let i = 0; i < 5200; i++) {
      const u = r(), thick = 0.6 + 0.4 * sin(TAU * (2 * u + 0.2)) * sin(TAU * 5 * u);
      if (r() > thick) continue;
      const near = r() < 0.012, d = snap(near ? r.to(0.5, 1) : 0.03 + 0.16 * r() ** 3, r.to(2200, 7500)), at = (u * n) | 0, side = r();
      for (let c = 0; c < 2; c++) { const g = c ? side : 1 - side; for (let k = 0; k < d.length; k++) o[c][(at + k + c * 9) % n] += d[k] * (0.35 + 0.65 * g); }
    }
    for (let k = 0; k < 4; k++) { // the parrot fish
      const at = r() * n, c = k & 1;
      for (let b = 0; b < 5; b++) { const d = shape(filter(white(0.05 * sr, r), sr, 'band', 2600, 1.2), (t) => 0.1 * sin(PI * t / 0.05), sr); for (let j = 0; j < d.length; j++) o[c][((at + b * 0.13 * sr) | 0) + j < n ? ((at + b * 0.13 * sr) | 0) + j : 0] += d[j]; }
    }
    return o;
  } },
  // a breath let go under water: eight bubbles in a second, close to the ear, and the small ones after them
  'breath.under': { n: 4, level: -33, ref: 1, reach: 8, make(sr, r) {
    const d = secs(1.9, sr);
    let t = 0.02;
    for (let i = 0; i < 8; i++) { const f = r.to(170, 420); add(d, bubble(sr, f, 14 / f, 0.35), t * sr, r.to(0.5, 1)); t += 0.09 + 0.05 * (i % 3); }
    for (let i = 0; i < 40; i++) { const f = r.to(500, 1900); add(d, bubble(sr, f, 9 / f, 0.4), r.to(0.05, 1.5) * sr, r.to(0.04, 0.2)); }
    return d;
  } },
  'splash.small': { n: 4, level: -30, ref: 3, reach: 60, make: (sr, r) => splash(sr, r, 0.5, 0.35) },
  splash: { n: 4, level: -24, ref: 5, reach: 160, make: (sr, r) => splash(sr, r, 1.5, 1) },
  // a paddle: the blade goes in with a small plop, draws a whirl behind it, comes out, and drops run off it while it swings forward
  'paddle.pull': { n: 6, level: -34, ref: 2.5, reach: 40, make: (sr, r) => {
    const d = secs(1.5, sr);
    for (let i = 0; i < 3; i++) { const f = r.to(210, 380); add(d, bubble(sr, f, 16 / f, 0.35), (0.01 + 0.03 * i) * sr, r.to(0.4, 0.9)); }
    add(d, shape(sweep(pink(0.95 * sr, r), sr, 'band', (i) => 380 + 520 * sin((PI * i) / (0.95 * sr)), 0.8), (t) => ss(0, 0.25, t) * ss(0.95, 0.45, t), sr), 0.03 * sr, 0.8);
    for (let i = 0; i < 12; i++) { const f = r.to(300, 900); add(d, bubble(sr, f, 12 / f, 0.4), r.to(0.15, 0.85) * sr, r.to(0.05, 0.25)); }
    for (let i = 0; i < 11; i++) { const f = r.to(1100, 2600); add(d, bubble(sr, f, 10 / f, 0.3), (0.9 + 0.5 * r() ** 1.4) * sr, r.to(0.04, 0.16)); }
    return d;
  } },
  // one stroke of an arm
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
  // wind across the mouths of holes in rock: a breath with hardly a note in it, now from this one, now from that
  'wind.hollow': { loop: true, level: -37, ref: 6, reach: 160, make(sr, r) {
    const sec = 14, n = sec * sr, d = new Float32Array(n);
    for (const [f, q, w] of [[96, 5, 1], [141, 7, 0.8], [188, 8, 0.5], [420, 0.7, 0.35]]) {
      const b = seam(pink((sec + 1) * sr, r), sr), p = r() * TAU, m = r.int(1, 3);
      filterLoop(b, sr, 'band', f, q);
      for (let i = 0; i < n; i++) { const u = (TAU * i) / n; d[i] += w * b[i] * (0.45 + 0.35 * sin(m * u + p) + 0.2 * sin(5 * u + 2 * p)); }
    }
    return d;
  } },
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
    const a = hits(sr, r, 9, 560, () => { const f = r.to(380, 1300); return [[f, r.to(0.012, 0.03), 1], [f * 2.32, 0.014, 0.8], [f * 4.1, 0.008, 0.6]]; }, 0.8, 7000), b = bed(sr, r, 9, pink, ['band', 1500, 0.4], ['peak', 620, 1.4, 4]);
    return a.map((d, c) => filterLoop(add(d, b[c], 0, 0.4), sr, 'high', 200));
  } },
  // the first drops on it, and a thin rain: one hears each, and the sheet that answers
  'rain.plink': { loop: true, level: -34, make: (sr, r) => hits(sr, r, 11, 26, () => { const f = r.to(330, 900); return [[f, r.to(0.02, 0.05), 1], [f * 2.32, 0.022, 0.6], [f * 4.1, 0.012, 0.45], [f * 6.3, 0.006, 0.3]]; }, 0.5, 5200) },
  // the same roofs along the street: no single drop any more, only the roar of all of them, up and down with the gusts
  'rain.roofs': { loop: true, level: -32, sr: 32000, make: (sr, r) => breathe(sr, r, 13, bed(sr, r, 13, pink, ['band', 820, 0.45], ['high', 260], ['low', 2600, 0.6], ['peak', 640, 1.2, 4]), 0.16) },
  // burnt clay or cement: hard and short, with little below
  'rain.tile': { loop: true, level: -32, make(sr, r) {
    const a = hits(sr, r, 9, 340, () => { const f = r.to(1000, 2900); return [[f, 0.005, 1], [f * 1.7, 0.003, 0.6]]; }, 1.1, 6800), b = bed(sr, r, 9, pink, ['band', 1900, 0.5]);
    return a.map((d, c) => add(d, b[c], 0, 0.22));
  } },
  // taut cloth a hand above the head: each drop is a small drum
  'rain.cloth': { loop: true, level: -33, make: (sr, r) => hits(sr, r, 9, 120, () => { const f = r.to(260, 640); return [[f, 0.013, 1], [f * 1.59, 0.009, 0.55], [f * 2.3, 0.006, 0.35]]; }, 0.75, 5200).map((d) => filterLoop(d, sr, 'high', 190)) },
  // steel with a lining below it, and glass in front
  'rain.car': { loop: true, level: -30, make(sr, r) {
    const a = hits(sr, r, 9, 230, () => { const f = r.to(170, 420); return [[f, 0.016, 1], [f * 2.7, 0.006, 0.25]]; }, 0.35, 2600), b = hits(sr, r, 9, 90, () => [[r.to(1700, 3900), 0.003, 1]], 0.8, 6000);
    return a.map((d, c) => filterLoop(add(d, b[c], 0, 0.55), sr, 'high', 130));
  } },
  // what runs off the edge: strings of drops, each into its own puddle, and one thin jet
  'rain.eaves': { loop: true, level: -37, make(sr, r) {
    const a = round(sr, 11, 14, (k, put) => {
      const f = r.to(480, 1500), every = r.to(0.14, 0.6), some = [0, 1, 2, 3].map(() => bubble(sr, f * r.to(0.8, 1.3), r.to(6, 13) / f, 0.4)),
        slap = filter(shape(white(0.02 * sr, r), (t) => exp(-t * 300), sr), sr, 'band', r.to(1800, 3600), 0.8);
      for (let t = r() * every; t < 11; t += every * r.to(0.35, 1.8)) { const g = r.to(0.15, 0.9); put(r.pick(some), t, 0.7 * g); put(slap, max(0, t - 0.004), 0.9 * g); }
    }), b = bubbles(sr, r, 11, 160, 700, 2800);
    return a.map((d, c) => add(d, b[c], 0, 0.22));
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
