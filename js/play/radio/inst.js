// The band: every function makes one note (or, for voices, one breath) as a Float32Array. All are brought to about the same loudness in
// the end (LEVEL, measured by tools/sound/band.mjs), so that a mix is a matter of taste and not of arithmetic.
import { TAU, cl, mix, hz, secs, white, filter, Biquad, sweep, add, drive, modes, fade } from '../../sound/dsp.js';
import { sing, talk } from '../../sound/voice.js';
import { whistle } from '../../sound/bank/tools.js';
import { air } from './air.js';
const { sin, cos, exp, pow, min, max, floor, PI, abs, tanh } = Math;

// ---- waves in tables: one table for every three semitones, with the resonances of the body in it and nothing above the sample rate ----
const tables = new Map();
const N = 2048;
function table(name, f, sr) {
  const band = Math.round((12 * Math.log2(f / 440)) / 3),
    key = `${name} ${band} ${sr}`;
  let t = tables.get(key);
  if (t) return t;
  const f0 = 440 * pow(2, (band * 3) / 12),
    top = min(80, floor((sr * 0.42) / (f0 * 1.1))),
    amp = WAVES[name];
  t = new Float32Array(N + 1);
  let p = 0;
  for (let h = 1; h <= max(1, top); h++) {
    const a = amp(h, h * f0) * (h > top * 0.8 ? 0.5 : 1);
    if (abs(a) < 1e-5) continue;
    // the sine by recursion
    const w = (TAU * h) / N,
      c = 2 * cos(w),
      ph = (h * h * 2.4) % TAU; // spread phases: no needle in the wave
    let s1 = sin(ph - w),
      s = sin(ph);
    for (let i = 0; i <= N; i++) {
      t[i] += s * a;
      const s2 = c * s - s1;
      s1 = s;
      s = s2;
    }
  }
  for (let i = 0; i < N; i++) p = max(p, abs(t[i]));
  for (let i = 0; i <= N; i++) t[i] /= p;
  tables.set(key, t);
  return t;
}
const bump = (f, at, wide, g = 1) => g * exp(-(((f - at) / wide) ** 2));
const WAVES = {
  saw: (h) => 1 / h,
  mellow: (h) => 1 / pow(h, 1.7),
  square: (h) => (h % 2 ? 1 / h : 0.04 / h),
  // free reeds of brass in bamboo: many strong partials, the high ones from a little box
  khaen: (h, f) =>
    ((h % 2 ? 1 : 0.72) / pow(h, 0.72)) * (0.35 + bump(f, 1500, 900, 0.8) + bump(f, 3200, 900, 0.35)) * exp(-f / 5200),
  accordion: (h, f) => (1 / pow(h, 0.85)) * (0.5 + bump(f, 1200, 700, 0.5)) * exp(-f / 3800),
  melodica: (h, f) => ((h % 2 ? 1 : 0.5) / pow(h, 0.95)) * exp(-f / 3400),
  // four small reeds of palm leaf: hardly any ground note, a crowd of partials about 1 and 2.6 kHz
  pi: (h, f) => (h === 1 ? 0.4 : 1) * (0.12 + bump(f, 1150, 480, 1) + bump(f, 2600, 700, 0.55)) * exp(-f / 6500),
  // a coconut shell and two strings
  fiddle: (h, f) =>
    (1 / pow(h, 0.9)) * (0.3 + bump(f, 620, 260, 0.9) + bump(f, 1500, 500, 0.7) + bump(f, 2900, 700, 0.4)) * exp(-f / 5200),
  violin: (h, f) =>
    (1 / h) * (0.35 + bump(f, 480, 160, 0.6) + bump(f, 1150, 400, 0.7) + bump(f, 2800, 700, 0.8)) * exp(-f / 6000),
  organ: (h) => ({ 1: 0.8, 2: 1, 3: 0.75, 4: 0.5, 6: 0.22, 8: 0.25 })[h] || 0,
  bubble: (h) => ({ 1: 1, 2: 0.9, 3: 0.35, 4: 0.12 })[h] || 0,
  flute: (h) => ({ 1: 1, 2: 0.32, 3: 0.13, 4: 0.05 })[h] || 0,
  bass: (h) => (1 / pow(h, 1.15)) * (1 - 0.6 * abs(cos(PI * h * 0.13))),
};
// envelope as a function of seconds: attack, fall to a level, and letting go when the note ends
const env =
  (d, a, fall = 0.2, level = 1, rel = 0.05) =>
  (t) => {
    const v = t < a ? t / a : level + (1 - level) * exp(-(t - a) / fall);
    return t > d ? v * max(0, 1 - (t - d) / rel) ** 2 : v;
  };
// a wave from a table along a pitch and a loudness; both are asked every 32 samples
function osc(out, sr, name, f, e, phase = 0) {
  const fixed = typeof f === 'number',
    T = table(name, fixed ? f : f(0.05), sr),
    n = out.length;
  let p = phase * N,
    f0 = fixed ? f : f(0),
    e0 = e(0);
  for (let i = 0; i < n; i += 32) {
    const t = (i + 32) / sr,
      f1 = fixed ? f : f(t),
      e1 = e(t),
      m = min(32, n - i),
      df = ((f1 - f0) * N) / sr / 32,
      de = (e1 - e0) / 32;
    let dp = (f0 * N) / sr,
      a = e0;
    for (let j = 0; j < m; j++) {
      const k = p | 0;
      out[i + j] += (T[k] + (T[k + 1] - T[k]) * (p - k)) * a;
      p += dp;
      if (p >= N) p -= N;
      dp += df;
      a += de;
    }
    f0 = f1;
    e0 = e1;
  }
  return out;
}
// a pitch that slides into its note and starts to tremble once it lies still
const bend =
  (f, { from = 0, slide = 0.03, vib = 0, rate = 5.5, late = 0.2, ph = 0 } = {}) =>
  (t) =>
    f * pow(2, (from * exp(-t / slide) + vib * cl((t - late) / 0.3) * sin(TAU * rate * t + ph)) / 12);
const cents = (c) => pow(2, c / 1200);

// ---- plucked ----
// a string: noise goes round and round and grows duller. bright 0..1, ring: seconds to -60 dB, pos: where it is plucked
function string(sr, r, f, d, { bright = 0.6, ring = 2, pos = 0.17, pick = 0.5, mute = 0.05 } = {}) {
  const n = Math.ceil((d + mute) * sr),
    out = new Float32Array(n),
    s = mix(0.5, 0.08, bright), // of the filter in the loop: how much of the sample before
    P = sr / f - s,
    M = floor(P - 0.2),
    fr = P - M,
    ap = (1 - fr) / (1 + fr),
    g = pow(10, -3 / (f * ring)),
    line = new Float32Array(M),
    w = white(M, r);
  // the pluck: noise, rounded by the finger, without the partials that have a knot where it plucks
  let lp = 0;
  for (let i = 0; i < M; i++) {
    lp += (w[i] - lp) * mix(0.25, 1, pick);
    line[i] = lp;
  }
  const k = max(1, floor(M * pos)),
    ex = line.map((v, i) => v - line[(i + M - k) % M]);
  let mean = 0;
  for (let i = 0; i < M; i++) mean += ex[i] / M;
  for (let i = 0; i < M; i++) line[i] = ex[i] - mean;
  let j = 0,
    x1 = 0,
    a1 = 0,
    y1 = 0;
  for (let i = 0; i < n; i++) {
    const x = line[j];
    out[i] = x;
    const lo = g * ((1 - s) * x + s * x1);
    x1 = x;
    // the part of a sample that is left over, by an all-pass
    const y = ap * (lo - y1) + a1;
    a1 = lo;
    y1 = y;
    line[j] = y;
    if (++j === M) j = 0;
  }
  const a = min(n, floor(0.0008 * sr));
  for (let i = 0; i < a; i++) out[i] *= i / a;
  return fade(out, 0, mute * sr);
}
const body = (d, sr, list) => {
  for (const [f, q, g] of list) filter(d, sr, 'peak', f, q, g);
  return d;
};
// two sines, one bending the other: bells, electric pianos
function fm(sr, f, d, { ratio = 1, index = 1, fall = 0.4, ring = 2, a = 0.002, rel = 0.08, level = 0 }) {
  const out = secs(d + rel, sr),
    w = (TAU * f) / sr,
    e = env(d, a, ring, level, rel);
  let p = 0,
    k = 0;
  for (let i = 0; i < out.length; i++) {
    if (!(i & 15)) k = index * (0.12 + 0.88 * exp(-i / sr / fall));
    p += w;
    out[i] = sin(p + k * sin(p * ratio)) * e(i / sr);
  }
  return out;
}

export const BAND = {
  // ---- of the country ----
  // phin: a lute of three steel strings on a small solid body, played through an amplifier
  phin(sr, r, { f, d, v }) {
    const o = string(sr, r, f, max(d, 0.12), { bright: 0.72 + 0.2 * v, ring: 1.6, pos: 0.12, pick: 0.8, mute: 0.04 });
    body(o, sr, [[900, 1.2, 4], [2300, 1.4, 5]]); // prettier-ignore
    return filter(drive(o, 1.4), sr, 'low', 5200, 0.8);
  },
  // khaen: whole chords in one breath; e.also are the other pipes, in semitones
  khaen(sr, r, { f, d, v, also = [], from = 0 }) {
    const o = secs(d + 0.05, sr),
      ph = r() * 6,
      e0 = env(d, 0.018, 0.2, 0.86, 0.045),
      e = (t) => e0(t) * (0.92 + 0.08 * sin(TAU * 6.2 * t + ph)) * (0.6 + 0.4 * v);
    osc(o, sr, 'khaen', bend(f, { from, slide: 0.02 }), e, r());
    for (const s of also) osc(o, sr, 'khaen', f * pow(2, s / 12) * cents(r.to(-4, 4)), (t) => e(t) * 0.55, r());
    const w = white(o.length, r);
    for (let i = 0; i < w.length; i++) w[i] *= 0.02 * e0(i / sr);
    return add(o, filter(w, sr, 'band', 3000, 0.7));
  },
  // ranat ek: bars of hard wood over a boat, two sticks an octave apart
  ranat(sr, r, { f, d, v, wide = 1 }) {
    const one = (q, g) => [[q, 0.55 * pow(440 / q, 0.5), g], [q * 2.72, 0.16, 0.34 * v * g], [q * 5.1, 0.06, 0.25 * v * g], [q * 1.004, 0.3, 0.3 * g]], // prettier-ignore
      o = modes(min(d + 0.45, 0.9), sr, [...one(f, 1), ...(wide ? one(f / 2, 0.85) : [])]),
      w = white(floor(0.006 * sr), r);
    return add(o, filter(fade(w, 2, w.length - 2), sr, 'band', 2600, 0.8), 0, 0.3 * v);
  },
  // ranat thum: lower, soft sticks
  thum(sr, r, { f, d, v }) {
    return modes(min(d + 0.6, 1.2), sr, [[f, 0.8, 1], [f * 2.7, 0.18, 0.18 * v], [f * 1.006, 0.5, 0.3]], 0.002); // prettier-ignore
  },
  // khong wong: gongs with a boss, tuned with wax; each beats a little with itself
  khong(sr, r, { f, d, v }) {
    return modes(2.2, sr, [[f, 1.9, 1], [f * 1.003, 1.7, 0.45], [f * 2.005, 0.9, 0.42], [f * 2.71, 0.6, 0.2 * v], [f * 3.62, 0.35, 0.16 * v], [f * 5.2, 0.16, 0.12 * v]], 0.0015); // prettier-ignore
  },
  khim(sr, r, { f, d, v }) {
    // a dulcimer: pairs of strings under bamboo hammers, left to ring
    const a = string(sr, r, f, 1.6, { bright: 0.62, ring: 2.4, pos: 0.1, pick: 0.6 }),
      b = string(sr, r, f * cents(5), 1.6, { bright: 0.62, ring: 2.2, pos: 0.1, pick: 0.6 });
    return add(a, b);
  },
  pi(sr, r, { f, d, v, from = 0, vib = 0.35 }) {
    const o = secs(d + 0.05, sr),
      e = env(d, 0.03, 0.3, 0.9, 0.045);
    osc(o, sr, 'pi', bend(f, { from, slide: 0.045, vib, rate: 5.8, ph: r() * 6 }), (t) => e(t) * (0.7 + 0.3 * v));
    return o;
  },
  saw(sr, r, { f, d, v, from = 0, vib = 0.3 }) {
    const o = secs(d + 0.07, sr),
      e = env(d, 0.06, 0.3, 0.92, 0.065),
      w = white(o.length, r);
    osc(o, sr, 'fiddle', bend(f, { from, slide: 0.05, vib, rate: 5.4, ph: r() * 6 }), e);
    for (let i = 0; i < w.length; i++) w[i] *= 0.05 * e(i / sr); // the bow
    return add(o, filter(w, sr, 'band', 2400, 0.8));
  },
  // salo of the north: half a coconut on a long neck, held upright and bowed. Thin and a little hoarse, the hand slides more than it trembles
  salo(sr, r, { f, d, v, from = 0, vib = 0.16 }) {
    const o = secs(d + 0.09, sr),
      e0 = env(d, 0.09, 0.5, 0.85, 0.08),
      ph = r() * 6,
      // the bow is never quite even
      e = (t) => e0(t) * (0.55 + 0.45 * v) * (0.9 + 0.07 * sin(TAU * 2.3 * t + ph) + 0.03 * sin(TAU * 7.1 * t)),
      w = white(o.length, r);
    osc(o, sr, 'fiddle', bend(f, { from, slide: 0.075, vib, rate: 4.9, late: 0.35, ph }), e);
    // where the bow bites there is more hair than tone
    for (let i = 0; i < w.length; i++) w[i] *= (0.055 + 0.16 * exp(-i / sr / 0.03)) * e(i / sr);
    return filter(add(o, filter(w, sr, 'band', 2100, 0.7)), sr, 'peak', 1050, 1.6, 5);
  },
  // sueng: four strings of steel in two pairs over a flat body of one piece of teak, struck with a chip of horn; no two of a pair agree
  sueng(sr, r, { f, d, v }) {
    const how = { bright: 0.5 + 0.2 * v, ring: 1.1, pos: 0.14, pick: 0.75, mute: 0.05 },
      a = string(sr, r, f * cents(-4), max(d, 0.5), how),
      b = string(sr, r, f * cents(5), max(d, 0.5), how),
      n = white(floor(0.012 * sr), r);
    for (let i = 0; i < n.length; i++) n[i] *= exp(-i / sr / 0.003);
    add(a, b, 0.004 * sr, 0.8);
    add(a, filter(n, sr, 'band', 1900, 1), 0, 0.12 * v); // the chip on the wood
    return body(a, sr, [[310, 1.6, 5], [760, 1.5, 4], [2600, 1.2, 2]]); // prettier-ignore
  },
  violin(sr, r, { f, d, v, from = 0, vib = 0.28 }) {
    const o = secs(d + 0.07, sr),
      e = env(d, 0.05, 0.3, 0.95, 0.065);
    return osc(o, sr, 'violin', bend(f, { from, slide: 0.045, vib, rate: 5.7, ph: r() * 6 }), e);
  },
  khlui(sr, r, { f, d, v, from = 0 }) {
    // a bamboo flute
    const o = secs(d + 0.07, sr),
      e = env(d, 0.045, 0.3, 0.9, 0.06),
      w = white(o.length, r);
    osc(o, sr, 'flute', bend(f, { from, slide: 0.05, vib: 0.22, rate: 5, ph: r() * 6 }), e);
    for (let i = 0; i < w.length; i++) w[i] *= 0.16 * e(i / sr) * (1 + 2 * exp(-i / sr / 0.03));
    return add(o, filter(w, sr, 'band', min(f * 2, 5000), 2.5));
  },
  // ---- from anywhere ----
  guitar(sr, r, { f, d, v }) {
    const o = string(sr, r, f, d, { bright: 0.45 + 0.3 * v, ring: 2.8, pos: 0.2, pick: 0.45 });
    return body(o, sr, [[110, 1.5, 4], [220, 1.5, 3]]); // prettier-ignore
  },
  // clean electric guitar, damped: for skank and cutting; the whole chord in e.also, strummed
  cut(sr, r, { f, d, v, also = [], up = 0 }) {
    const o = secs(d + 0.06, sr),
      all = [0, ...also];
    all.forEach((s, i) => add(o, string(sr, r, f * pow(2, s / 12), d, { bright: 0.55 + 0.25 * v, ring: 1.1, pos: 0.12, pick: 0.75, mute: 0.03 }), (up ? all.length - 1 - i : i) * 0.0045 * sr, 0.6)); // prettier-ignore
    filter(o, sr, 'high', 240, 0.6);
    return filter(o, sr, 'peak', 2100, 0.9, 4);
  },
  lead(sr, r, { f, d, v, from = 0 }) {
    // an electric guitar with a tired valve
    const o = secs(d + 0.06, sr),
      e = env(d, 0.006, 1.2, 0.35, 0.05);
    osc(o, sr, 'saw', bend(f, { from, slide: 0.05, vib: 0.25, rate: 5.2 }), e);
    drive(filter(o, sr, 'low', 2600, 0.7), 2.4);
    return filter(o, sr, 'low', 3600, 0.9);
  },
  bass(sr, r, { f, d, v }) {
    const o = secs(d + 0.05, sr),
      e = env(d, 0.004, 0.7, 0.35, 0.045);
    osc(o, sr, 'bass', f, e);
    sweep(o, sr, 'low', (t) => 260 + (500 + 1500 * v) * exp(-t / sr / 0.12) + f * 2, 0.8);
    return drive(o, 1.3);
  },
  slap(sr, r, { f, d, v, pop = 0 }) {
    const o = string(sr, r, f, d, { bright: pop ? 0.85 : 0.7, ring: 2, pos: pop ? 0.08 : 0.3, pick: pop ? 1 : 0.6, mute: 0.03 });
    osc(o, sr, 'mellow', f, (t) => 0.55 * env(d, 0.003, 0.5, 0.3, 0.03)(t));
    filter(o, sr, 'peak', 700, 0.8, -5);
    return drive(filter(o, sr, 'low', 4500, 0.7), 1.3);
  },
  sub(sr, r, { f, d, v }) {
    const o = secs(d + 0.05, sr);
    osc(o, sr, 'mellow', f, env(d, 0.008, 1, 0.5, 0.045));
    return filter(drive(o, 1.6), sr, 'low', 700, 0.7);
  },
  // electric piano: a tine and a bar, the hammer heard a little more when hit hard
  epiano(sr, r, { f, d, v }) {
    const o = fm(sr, f, d, { ratio: 1, index: 0.5 + 1.1 * v, fall: 0.5, ring: 1.6, rel: 0.12, level: 0.06 }),
      t = fm(sr, f, min(d, 0.5), { ratio: 14, index: 0.5 * v, fall: 0.06, ring: 0.18 });
    return add(o, t, 0, 0.25 * v);
  },
  bell(sr, r, { f, d, v }) {
    return fm(sr, f, max(d, 0.6), { ratio: 3.5, index: 1.4 * v, fall: 0.5, ring: 0.7, rel: 0.5 });
  },
  organ(sr, r, { f, d, v, kind = 'organ' }) {
    const o = secs(d + 0.02, sr),
      e = env(d, 0.004, 1, 1, 0.018),
      ph = r() * 6;
    // the horn that turns in its box: pitch and loudness swing together
    return osc(
      o,
      sr,
      kind,
      bend(f, { vib: 0.13, late: 0, rate: 6.3, ph }),
      (t) => e(t) * (1 - 0.12 * sin(TAU * 6.3 * t + ph)),
      r(),
    );
  },
  accordion(sr, r, { f, d, v }) {
    const o = secs(d + 0.05, sr),
      e = env(d, 0.03, 0.4, 0.9, 0.045);
    for (const c of [-9, 0, 10]) osc(o, sr, 'accordion', f * cents(c), e, r());
    return o;
  },
  melodica(sr, r, { f, d, v, from = 0 }) {
    return osc(
      secs(d + 0.05, sr),
      sr,
      'melodica',
      bend(f, { from, slide: 0.03, vib: 0.18, rate: 4.8 }),
      env(d, 0.03, 0.4, 0.88, 0.045),
    );
  },
  // three players in one: trumpet, trombone, saxophone
  brass(sr, r, { f, d, v, fall = 0 }) {
    const o = secs(d + 0.09, sr),
      e = env(d, 0.028, 0.18, 0.72, 0.08);
    for (const c of [-7, 2, 8]) osc(o, sr, 'saw', bend(f * cents(c), { from: -0.7, slide: 0.022, vib: 0.12, rate: 5.4, late: 0.3, ph: r() * 6 }), (t) => e(t) * (fall ? cl((d - t) / d + 0.4) : 1), r()); // prettier-ignore
    sweep(o, sr, 'low', (i) => f * 1.5 + (700 + 3400 * v) * (0.55 + 0.45 * exp(-i / sr / 0.16)) * cl(i / sr / 0.03 + 0.15), 0.9);
    return o;
  },
  sax(sr, r, { f, d, v, from = 0 }) {
    const o = secs(d + 0.07, sr),
      e = env(d, 0.035, 0.3, 0.85, 0.065),
      w = white(o.length, r);
    osc(o, sr, 'saw', bend(f, { from: from || -0.6, slide: 0.03, vib: 0.3, rate: 5, ph: r() * 6 }), e);
    for (let i = 0; i < w.length; i++) o[i] += w[i] * 0.05 * e(i / sr);
    body(filter(o, sr, 'low', 1500 + 1800 * v, 0.8), sr, [[650, 1.4, 5], [1500, 1.8, 5], [2500, 2, 3]]); // prettier-ignore
    return o;
  },
  // a: how long they take to come, and to go if that is long
  strings(sr, r, { f, d, v, a = 0.12 }) {
    const rel = max(0.29, a * 0.8),
      o = secs(d + rel + 0.01, sr),
      e = env(d, min(a, d / 2), 1, 1, rel);
    for (const c of [-11, -4, 5, 12]) osc(o, sr, 'saw', bend(f * cents(c), { vib: 0.1, rate: 5 + r(), ph: r() * 6 }), e, r());
    return filter(o, sr, 'low', 1900 + 1500 * v, 0.6);
  },
  pad(sr, r, { f, d, v, a = 0.5 }) {
    const rel = max(0.58, a),
      o = secs(d + rel + 0.02, sr),
      e = env(d, min(a, d / 2), 1, 1, rel);
    for (const c of [-8, 0, 7]) osc(o, sr, 'mellow', f * cents(c), e, r());
    osc(o, sr, 'saw', f * cents(3), (t) => e(t) * 0.25, r());
    return filter(o, sr, 'low', 900 + 900 * v, 0.6);
  },
  synth(sr, r, { f, d, v, from = 0 }) {
    const o = secs(d + 0.08, sr),
      e = env(d, 0.012, 0.4, 0.7, 0.075);
    osc(o, sr, 'square', bend(f, { from, vib: 0.18, rate: 5.6 }), e);
    osc(o, sr, 'saw', bend(f * cents(9), { from, vib: 0.18, rate: 5.6 }), e, 0.3);
    return filter(o, sr, 'low', 2800, 0.8);
  },
  // ---- throats: e.notes is the whole breath, midi pitches ----
  woman: (sr, r, e) => throat(sr, r, e, 'woman', { soft: 0.45, vibrato: 0.32 }),
  man: (sr, r, e) => throat(sr, r, e, 'man', { soft: 0.42, vibrato: 0.28 }),
  // somebody at the microphone of the station: near, even, a little too loud. phone: calls in from the road
  talk(sr, r, { d, who = 'woman', mood = 0.6, pace = 1, phone = 0, base, soft = 0.25 }) {
    const o = talk(sr, r, { sec: d, who, mood, pace, base, soft });
    filter(o, sr, 'high', phone ? 420 : 130, 0.8);
    if (phone) filter(filter(o, sr, 'low', 2900, 0.9), sr, 'peak', 1500, 1, 6);
    else filter(o, sr, 'highshelf', 3800, 0.7, 6);
    return drive(o, phone ? 5 : 2.2);
  },
  // ---- of the forest ----
  air: (sr, r, e) => air(sr, e),
  // one note of a gibbon: 'oo' a hoot, 'wa' long and rising, 'whoop' leaps and stays, 'sigh' falls, 'he' the quick turns of the male
  gibbon(sr, r, { f, d, kind = 'oo' }) {
    const w = (pts, env, bright = 0.13) => whistle(sr, pts.map(([t, q]) => [t * d, f * q]), { env, bright }); // prettier-ignore
    if (kind === 'wa') return w([[0, 0.94], [0.45, 1.06], [1, 1.27]], [0.12, 0.2]); // prettier-ignore
    if (kind === 'whoop') return w([[0, 1], [0.55, 1.55], [1, 1.68]], [0.09, 0.16], 0.16); // prettier-ignore
    if (kind === 'sigh') return w([[0, 1.62], [0.2, 1.6], [1, 1.05]], [0.06, 0.4], 0.1); // prettier-ignore
    if (kind === 'he') return w([[0, 1], [0.18, 1.5], [0.3, 1.12], [0.48, 1.56], [0.62, 1.15], [1, 0.98]], [0.05, 0.22], 0.2); // prettier-ignore
    return w([[0, 0.96], [0.5, 1.03], [1, 0.97]], [0.05, 0.1]); // prettier-ignore
  },
  // people behind: softer, twice, a little apart
  choir(sr, r, e) {
    const a = throat(sr, r, e, 'woman', { soft: 0.75, vibrato: 0.2, size: 0.97 }),
      b = throat(sr, r, e, 'woman', { soft: 0.7, vibrato: 0.2, size: 1.05 });
    return add(a, b, 0.017 * sr, 0.9);
  },
};
function throat(sr, r, e, who, o) {
  const notes = e.notes.map((n) => ({ ...n, f: hz(n.m), from: n.slide ? hz(n.m + n.slide) : 0 })),
    d = sing(sr, r, notes, {
      who,
      sec: e.d + 0.25,
      ...o,
      turn: e.turn ?? 0,
      ...(e.soft !== undefined ? { soft: e.soft } : {}),
      vibrato: e.vib ?? o.vibrato,
    });
  filter(d, sr, 'high', who === 'man' ? 90 : 150, 0.7);
  return filter(d, sr, 'highshelf', 4500, 0.7, 3);
}
/* prettier-ignore */
export const LEVEL = { phin: 0.24, khaen: 0.39, ranat: 0.21, thum: 0.27, khong: 0.18, khim: 0.28, pi: 0.33, saw: 0.29, salo: 0.28, sueng: 0.27, violin: 0.31, khlui: 0.28, guitar: 0.31, cut: 0.45, lead: 0.23, bass: 0.32, slap: 0.31, sub: 0.29, epiano: 0.26, bell: 0.21, organ: 0.29, accordion: 0.13, melodica: 0.32, brass: 0.21, sax: 0.25, strings: 0.16, pad: 0.1, synth: 0.23, woman: 0.11, man: 0.098, choir: 0.077, gibbon: 0.2, air: 1,
  kick: 0.38, boom: 0.34, thud: 0.44, snare: 0.31, gated: 0.34, dusty: 0.6, rim: 0.7, clap: 0.9, hat: 0.55, open: 0.31, ride: 0.23, crash: 0.21, tom: 0.43, shaker: 0.6, tambourine: 0.5, cowbell: 0.44, conga: 0.5, timbale: 0.45, ching: 0.29, chap: 0.8, chab: 0.29, krap: 0.7, mong: 0.18, long: 0.43, taphon: 0.39, thap: 0.48, rammana: 0.48, pip: 0.21, cup: 0.5, whoosh: 0.39, crackle: 3 };
