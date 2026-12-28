// Voices without words: a throat (pulses of breath) and a mouth (eight resonances), moved by tracks of a few numbers every five milliseconds.
// Used for people talking in the melody of Thai, for crowds and televisions, for chanting, and for the singers on the radio.
import { TAU, cl, mix, secs, dice, Biquad, filter, white } from './dsp.js';
const { sin, cos, exp, max, min, PI, pow, floor, round, sqrt, abs } = Math;
// where the resonances lie for the long vowels, in a man's mouth
const VOWEL = {
  a: [800, 1280, 2500],
  i: [290, 2250, 2950],
  u: [330, 780, 2250],
  e: [450, 1980, 2600],
  E: [640, 1720, 2450],
  o: [460, 830, 2400],
  O: [590, 920, 2420],
  U: [340, 1380, 2280], // the unrounded one of 'mue'
  A: [470, 1260, 2380], // 'oe'
  m: [260, 1050, 2200], // humming
};
export const SIZE = { man: 1, woman: 1.16, child: 1.36 };
const STEP = 0.005; // seconds between two rows of the tracks

export class Tracks {
  constructor(sec, f0 = 120) {
    const n = (this.n = Math.ceil(sec / STEP) + 2);
    this.f0 = new Float32Array(n).fill(f0);
    for (const k of ['voice', 'breath', 'hiss']) this[k] = new Float32Array(n);
    this.hissAt = new Float32Array(n).fill(5000);
    this.f1 = new Float32Array(n).fill(500);
    this.f2 = new Float32Array(n).fill(1400);
    this.f3 = new Float32Array(n).fill(2450);
  }
  // values from t0 to t1; v is a number or a function of 0..1
  put(k, t0, t1, v) {
    const a = max(0, round(t0 / STEP)),
      b = min(this.n, round(t1 / STEP));
    for (let i = a; i < b; i++) this[k][i] = typeof v === 'function' ? v((i - a) / max(1, b - a - 1)) : v;
    return this;
  }
  vowel(t0, t1, v, to = v) {
    const a = VOWEL[v],
      b = VOWEL[to];
    ['f1', 'f2', 'f3'].forEach((k, i) => this.put(k, t0, t1, (q) => mix(a[i], b[i], q * q * (3 - 2 * q))));
    return this;
  }
  // nothing in a mouth jumps
  smooth(k, sec) {
    const d = this[k],
      a = exp(-STEP / sec);
    let y = d[0];
    for (let i = 0; i < this.n; i++) d[i] = y = d[i] + (y - d[i]) * a;
    y = d[this.n - 1];
    for (let i = this.n - 1; i >= 0; i--) d[i] = y = d[i] + (y - d[i]) * a;
    return this;
  }
}
// The tracks as sound. size: length of the mouth; soft: 0 pressed .. 1 breathy and dark; rough: how uneven the pulses are
export function speak(T, sr, r, { size = 1, soft = 0.4, rough = 0.012, sec = (T.n - 2) * STEP } = {}) {
  const d = secs(sec, sr),
    n = d.length,
    air = white(n, r),
    per = STEP * sr,
    R = [0, 1, 2, 3, 4, 5, 6, 7].map(() => [0, 0, 0, 0, 0]), // a, b, c, y1, y2
    B = [70 + 40 * soft, 90, 130, 220, 280, 420, 560, 700],
    open = mix(0.5, 0.72, soft),
    tilt = exp((-TAU * mix(5200, 1700, soft)) / sr);
  let ph = 0,
    lp = 0,
    jit = 1,
    gate = 1,
    f0 = 100,
    av = 0,
    ah = 0,
    as = 0,
    dv = 0,
    dh = 0,
    ds = 0,
    df = 0,
    h1 = 0,
    h2 = 0,
    sc = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    if (i % 64 === 0) {
      const t = i / per,
        k = min(T.n - 2, floor(t)),
        q = t - k,
        k2 = min(T.n - 2, floor(t + 64 / per)),
        q2 = t + 64 / per - k2,
        at = (a, k, q) => a[k] + (a[k + 1] - a[k]) * q,
        F = [
          at(T.f1, k, q) * size,
          at(T.f2, k, q) * size,
          at(T.f3, k, q) * size,
          3450 * size,
          4500 * size,
          5600 * size,
          6800 * size,
          8100 * size,
        ];
      // the first resonance never falls below the voice itself
      F[0] = max(F[0], at(T.f0, k, q) * 1.02);
      for (let j = 0; j < R.length; j++) {
        const c = -exp((-TAU * B[j]) / sr),
          b = 2 * exp((-PI * B[j]) / sr) * cos((TAU * min(F[j], sr * 0.46)) / sr);
        R[j][0] = 1 - b - c;
        R[j][1] = b;
        R[j][2] = c;
      }
      f0 = at(T.f0, k, q);
      df = (at(T.f0, k2, q2) - f0) / 64;
      av = at(T.voice, k, q);
      dv = (at(T.voice, k2, q2) - av) / 64;
      ah = at(T.breath, k, q);
      dh = (at(T.breath, k2, q2) - ah) / 64;
      as = at(T.hiss, k, q);
      ds = (at(T.hiss, k2, q2) - as) / 64;
      const w = (TAU * min(at(T.hissAt, k, q), sr * 0.4)) / sr,
        al = sin(w) / 1.6;
      sc = [al / (1 + al), (2 * cos(w)) / (1 + al), (1 - al) / (1 + al)];
    }
    f0 += df;
    av += dv;
    ah += dh;
    as += ds;
    const dt = (f0 * jit) / sr;
    ph += dt;
    if (ph >= 1) {
      ph -= 1;
      jit = 1 + (r() - 0.5) * 2 * rough;
      gate = 1 + (r() - 0.5) * 6 * rough;
    }
    // the flow through the cords, its slope: a hump that ends in a snap; the snap is rounded over two samples against aliasing
    let g = 0;
    if (ph < open) {
      const u = ph / open;
      g = u * (2 - 3 * u);
    }
    const e = (ph - open) / dt;
    if (e >= 0 && e < 1) g -= ((1 - e) * (1 - e)) / 2;
    else if (e < 0 && e > -1) g += ((1 + e) * (1 + e)) / 2;
    lp = g * gate + (lp - g * gate) * tilt;
    const a = air[i];
    let x = lp * av * 1.6 + a * ah * (ph < open ? 0.32 : 0.16);
    for (let j = 0; j < R.length; j++) {
      const q = R[j],
        y = q[0] * x + q[1] * q[3] + q[2] * q[4];
      q[4] = q[3];
      q[3] = y;
      x = y;
    }
    const s = sc[0] * a + sc[1] * h1 - sc[2] * h2;
    h2 = h1;
    h1 = s;
    d[i] = x + s * as * 0.32;
  }
  // A real mouth has more resonances than eight, and the missing ones would lift the top: without this, people talk behind a curtain.
  // Fitted to the long-term spectrum of real speech: against the octave at 500 Hz about -6 dB at 1 kHz, -12 at 2, -16 at 4, -19 at 8.
  filter(d, sr, 'peak', 1170, 1.1, -8);
  return filter(d, sr, 'highshelf', 5000, 0.7, 23 - 8 * soft);
}

// ---- talking ----
// the five tones as semitones from the speaker's middle, start, middle and end of the syllable
const TONES = {
  mid: [0, -0.3, -1],
  low: [-1, -3, -4],
  falling: [3, 3.6, -3],
  high: [1, 1.8, 3.6],
  rising: [-2, -3.8, 1.8],
};
const curve =
  ([a, b, c]) =>
  (q) =>
    q < 0.45 ? mix(a, b, q / 0.45) : mix(b, c, (q - 0.45) / 0.55);
// Somebody talks for about `sec` seconds: phrases of a few syllables in Thai tones, with the little closing syllable that politeness asks
// for. who: man | woman | child; mood: 0 tired .. 1 excited; full: the last word ends with `sec`. -> Float32Array
export function talk(
  sr,
  r,
  { sec = 3, who = 'woman', mood = 0.5, polite = 0.6, base, pace = 1, soft = 0.35, full = false } = {},
) {
  const T = new Tracks(sec + 0.4, 120),
    mid = base || { man: 118, woman: 205, child: 285 }[who] * pow(2, r.to(-2, 2) / 12) * (0.94 + 0.12 * mood),
    wide = 0.7 + 0.6 * mood,
    rate = mix(0.23, 0.165, mood) / pace;
  let t = 0.04,
    left = r.int(4, 9),
    all = left;
  while (t < sec - 0.15) {
    const last = left === 1,
      close = last && r.is(polite),
      long = last ? 1.5 : r.is(0.35) ? 1.25 : 0.85,
      len = min(rate * long * r.to(0.85, 1.15), sec - t),
      tone = close ? (who === 'man' ? 'high' : 'falling') : r.weigh([['mid', 5], ['low', 3], ['falling', 3], ['high', 2.4], ['rising', 2]]), // prettier-ignore
      v = close ? 'a' : r.pick('aaaiueEoOUA'.split('')),
      glide = !close && r.is(0.25) ? r.pick(v === 'i' || v === 'e' ? ['a', 'u'] : ['i', 'i', 'u']) : v,
      onset = r.weigh([['stop', 4], ['breathy', 3], ['nasal', 3], ['s', 1.3], ['ch', 1], ['l', 2]]), // prettier-ignore
      end = close ? (who === 'man' ? 'stop' : '') : r.weigh([['', 4], ['nasal', 3.5], ['stop', 2]]), // prettier-ignore
      sag = 1 - left / all, // the voice sinks through the phrase
      loud = (0.75 + 0.25 * r()) * (last ? 0.8 : 1) * (0.7 + 0.3 * mood);
    let a = t;
    T.vowel(t, t + len, v, glide);
    const c = curve(TONES[tone]);
    T.put('f0', t, t + len, (q) => mid * pow(2, (c(q) * wide - 2.4 * sag) / 12));
    if (onset === 'stop') {
      a += 0.035;
      T.put('hiss', a - 0.008, a + 0.006, 0.18 * r()).put('hissAt', a - 0.01, a + 0.01, r.pick([700, 1800, 3800]));
    } else if (onset === 'breathy') {
      a += 0.085;
      T.put('hiss', a - 0.055, a - 0.043, 0.2 * r()).put('breath', a - 0.05, a + 0.01, 0.9);
      T.put('hissAt', a - 0.06, a - 0.03, r.pick([900, 1900, 3600]));
    } else if (onset === 'nasal') {
      T.vowel(t, t + 0.055, 'm').put('voice', t, t + 0.055, 0.35 * loud);
      a += 0.055;
    } else if (onset === 'l') {
      T.vowel(t, t + 0.045, 'U').put('voice', t, t + 0.045, 0.45 * loud);
      a += 0.045;
    } else {
      const s = onset === 's';
      a += s ? 0.1 : 0.07;
      T.put('hiss', a - (s ? 0.09 : 0.055), a - 0.005, (q) => 0.28 * sin(PI * q) ** 0.5).put(
        'hissAt',
        a - 0.1,
        a,
        s ? 6200 : 3400,
      );
    }
    const stop = t + len - (end === 'stop' ? 0.045 : 0);
    T.put('voice', a, stop, (q) => loud * (last && !end ? 1 - 0.75 * q * q : 1 - 0.25 * q));
    T.put('breath', a, stop, 0.12);
    if (end === 'nasal') {
      T.vowel(t + len * 0.68, t + len, 'm');
      T.put('voice', t + len * 0.7, t + len, 0.4 * loud);
    }
    t += len;
    if (--left === 0) {
      left = all = r.int(3, 10);
      const rest = r.to(0.18, 0.75) * (1.3 - 0.6 * mood);
      // full: up to the end, no silence there
      if (!full || t + rest < sec - 0.5) t += rest;
    }
  }
  for (const [k, s] of [['f0', 0.012], ['f1', 0.011], ['f2', 0.012], ['f3', 0.012], ['voice', 0.006], ['breath', 0.006], ['hiss', 0.003]]) T.smooth(k, s); // prettier-ignore
  return speak(T, sr, r, { size: SIZE[who] * r.to(0.96, 1.04), soft, rough: 0.014, sec });
}

// ---- singing ----
// A line of notes: [{ t, d, f, v, vowel, from }] seconds, seconds, hertz, 0..1, vowel, and the pitch it slides up or down from.
// Vibrato comes in late, as with a trained voice; `turn` adds the quick throat ornaments of Thai country singing.
export function sing(
  sr,
  r,
  notes,
  { who = 'woman', soft = 0.5, vibrato = 0.35, rate = 5.6, turn = 0, glide = 0.045, sec, size = 1 } = {},
) {
  sec ??= max(...notes.map((n) => n.t + n.d)) + 0.25;
  const T = new Tracks(sec, notes[0]?.f || 200),
    wob = r() * 9;
  notes.forEach((n, i) => {
    const next = notes[i + 1],
      tied = next && next.t - (n.t + n.d) < 0.03,
      before = notes[i - 1],
      joined = before && n.t - (before.t + before.d) < 0.03,
      end = n.t + n.d,
      v = n.vowel || 'a',
      orn = turn && n.d > 0.32 && r.is(turn);
    T.put('f0', n.t, end + (tied ? 0 : 0.2), (q) => {
      const t = q * (n.d + (tied ? 0 : 0.2)),
        late = cl((t - 0.22) / 0.35),
        slide = n.from ? pow(n.from / n.f, exp(-t / 0.05)) : joined ? 1 : pow(2, (-0.9 * exp(-t / 0.035)) / 12);
      let st = vibrato * late * sin(TAU * rate * t + wob);
      if (orn) st += 2 * exp(-(((t - n.d * 0.62) / 0.035) ** 2)) - 1.7 * exp(-(((t - n.d * 0.62 - 0.085) / 0.035) ** 2)); // up and under
      return n.f * slide * pow(2, st / 12);
    });
    T.vowel(n.t - (joined ? 0 : 0.05), end + 0.1, v, n.to || v);
    T.put('voice', n.t, end, (q) => n.v * (0.82 + 0.3 * sin(PI * min(1, q * 1.1))) * (tied ? 1 : 1 - 0.35 * q * q));
    T.put('breath', n.t, end, 0.1 + 0.25 * soft);
    if (n.on === 'n' || n.on === 'l') {
      // a soft beginning with the tongue or the lips closed
      T.vowel(n.t - 0.03, n.t + 0.05, n.on === 'n' ? 'm' : 'U');
      T.put('voice', n.t, n.t + 0.05, 0.4 * n.v);
    }
  });
  T.smooth('f0', glide / 3)
    .smooth('voice', 0.016)
    .smooth('breath', 0.02);
  for (const k of ['f1', 'f2', 'f3']) T.smooth(k, 0.022);
  return speak(T, sr, r, { size: SIZE[who] * size, soft, rough: 0.004, sec });
}
