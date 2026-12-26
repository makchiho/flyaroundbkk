// Small tools for making sound out of numbers. Plain arithmetic, no Web Audio: runs in a worker, in an audio worklet and in Node alike.
// Signals are Float32Arrays, times seconds, frequencies hertz, sr the sample rate.
const { sin, cos, exp, log, max, min, PI, sqrt, pow, abs, floor, tanh } = Math;
export const TAU = 2 * PI,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x)),
  db = (x) => pow(10, x / 20),
  hz = (midi) => 440 * pow(2, (midi - 69) / 12);

// ---- chance that comes out the same every time ----
export function dice(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const r = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r();
  r.to = (a, b) => a + r() * (b - a);
  r.int = (a, b) => a + floor(r() * (b - a + 1)); // both ends included
  r.pick = (list) => list[floor(r() * list.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  r.is = (p) => r() < p;
  // pick by weight from [[thing, weight], ...]
  r.weigh = (list) => {
    let t = r() * list.reduce((n, q) => n + q[1], 0);
    for (const q of list) if ((t -= q[1]) <= 0) return q[0];
    return list[list.length - 1][0];
  };
  r.shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return r;
}
export const hash = (...n) => {
  let h = 2166136261;
  for (const q of n) for (const c of String(q)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

// ---- noise ----
export function white(n, r) {
  const d = new Float32Array(n);
  let s = (r() * 4294967296) | 0 || 7; // a quick generator of its own, a call for every sample would cost more than the filter behind it
  for (let i = 0; i < n; i++) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    d[i] = s / 2147483648;
  }
  return d;
}
export function pink(n, r) {
  const d = white(n, r);
  let a = 0,
    b = 0,
    c = 0;
  for (let i = 0; i < n; i++) {
    const w = d[i];
    a = 0.99765 * a + w * 0.099046;
    b = 0.963 * b + w * 0.2965164;
    c = 0.57 * c + w * 1.0526913;
    d[i] = (a + b + c + w * 0.1848) * 0.2;
  }
  return d;
}
export function brown(n, r, low = 12) {
  const d = white(n, r),
    k = 1 - low / 24000;
  let a = 0;
  for (let i = 0; i < n; i++) {
    a = a * k + d[i] * 0.03;
    d[i] = a * 2.2;
  }
  return d;
}

// ---- filters ----
// coefficients of the usual second-order filters: [b0, b1, b2, a1, a2]
export function design(type, f, q, sr, gain = 0) {
  const w = TAU * cl(f / sr, 0.0001, 0.49),
    c = cos(w),
    s = sin(w),
    al = s / (2 * q),
    A = pow(10, gain / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'low') [b0, b1, b2, a0, a1, a2] = [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al];
  else if (type === 'high') [b0, b1, b2, a0, a1, a2] = [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al];
  else if (type === 'band') [b0, b1, b2, a0, a1, a2] = [al, 0, -al, 1 + al, -2 * c, 1 - al];
  else if (type === 'notch') [b0, b1, b2, a0, a1, a2] = [1, -2 * c, 1, 1 + al, -2 * c, 1 - al];
  else if (type === 'all') [b0, b1, b2, a0, a1, a2] = [1 - al, -2 * c, 1 + al, 1 + al, -2 * c, 1 - al];
  else if (type === 'peak') [b0, b1, b2, a0, a1, a2] = [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A];
  else {
    const r = 2 * sqrt(A) * al,
      m = type === 'lowshelf' ? 1 : -1; // else highshelf
    b0 = A * (A + 1 - m * (A - 1) * c + r);
    b1 = m * 2 * A * (A - 1 - m * (A + 1) * c);
    b2 = A * (A + 1 - m * (A - 1) * c - r);
    a0 = A + 1 + m * (A - 1) * c + r;
    a1 = -m * 2 * (A - 1 + m * (A + 1) * c);
    a2 = A + 1 + m * (A - 1) * c - r;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
// a filter that keeps its state from one block to the next
export class Biquad {
  constructor(type, f, q, sr, gain) {
    this.x = this.y = 0;
    this.sr = sr;
    this.set(type, f, q, gain);
  }
  set(type, f, q, gain) {
    this.c = design(type, f, q, this.sr, gain);
    return this;
  }
  run(d, from = 0, to = d.length) {
    const [b0, b1, b2, a1, a2] = this.c;
    let { x, y } = this;
    for (let i = from; i < to; i++) {
      const v = d[i],
        o = b0 * v + x;
      x = b1 * v - a1 * o + y;
      y = b2 * v - a2 * o;
      d[i] = o;
    }
    this.x = abs(x) < 1e-20 ? 0 : x;
    this.y = abs(y) < 1e-20 ? 0 : y;
    return d;
  }
}
export const filter = (d, sr, type, f, q = 0.707, gain) => new Biquad(type, f, q, sr, gain).run(d);
// a loop goes through the filter twice, so that its end runs into its beginning
export const filterLoop = (d, sr, type, f, q = 0.707, gain) => {
  const b = new Biquad(type, f, q, sr, gain);
  b.run(Float32Array.from(d.subarray(max(0, d.length - sr))));
  return b.run(d);
};
// a state-variable filter whose corner may move: f(i) is asked every 32 samples
export function sweep(d, sr, type, f, q = 0.707) {
  let a = 0,
    b = 0,
    g = 0;
  const k = 1 / q;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 31)) g = Math.tan(PI * cl(f(i) / sr, 0.0002, 0.49));
    const v0 = d[i],
      a1 = 1 / (1 + g * (g + k)),
      v3 = v0 - b,
      v1 = a1 * (a + g * v3),
      v2 = b + g * v1;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    d[i] = type === 'low' ? v2 : type === 'band' ? v1 * k : v0 - k * v1 - v2;
  }
  return d;
}

// ---- shaping whole signals ----
export const secs = (s, sr) => new Float32Array(Math.ceil(s * sr));
export function gain(d, g) {
  for (let i = 0; i < d.length; i++) d[i] *= g;
  return d;
}
export function shape(d, f, sr) {
  for (let i = 0; i < d.length; i++) d[i] *= f(i / sr);
  return d;
}
// the same for a loudness that changes slowly: asked every 64 samples
export function slow(d, f, sr) {
  let a = f(0);
  for (let i = 0; i < d.length; i += 64) {
    const b = f((i + 64) / sr),
      s = (b - a) / 64,
      n = min(64, d.length - i);
    for (let j = 0; j < n; j++) d[i + j] *= a + s * j;
    a = b;
  }
  return d;
}
export function add(d, s, at = 0, g = 1) {
  at = at | 0;
  for (let i = max(0, -at), n = min(s.length, d.length - at); i < n; i++) d[at + i] += s[i] * g;
  return d;
}
// the same into a loop: what runs over the end goes on at the beginning
export function addLoop(d, s, at = 0, g = 1) {
  const n = d.length;
  let j = (((at | 0) % n) + n) % n;
  for (let i = 0; i < s.length; i++) {
    d[j] += s[i] * g;
    if (++j === n) j = 0;
  }
  return d;
}
export function drive(d, k) {
  const m = 1 / tanh(k);
  for (let i = 0; i < d.length; i++) d[i] = tanh(d[i] * k) * m;
  return d;
}
export function fade(d, a, b) {
  const n = d.length;
  a = min(a | 0, n);
  b = min(b | 0, n);
  for (let i = 0; i < a; i++) d[i] *= i / a;
  for (let i = 0; i < b; i++) d[n - 1 - i] *= i / b;
  return d;
}
// folds the last m samples over the first and gives back the shorter signal: a loop without a seam (for noise-like sounds)
export function seam(d, m) {
  const n = d.length - m,
    o = d.slice(0, n);
  for (let i = 0; i < m; i++) {
    const k = i / m;
    o[i] = d[i] * sqrt(k) + d[n + i] * sqrt(1 - k);
  }
  return o;
}
export const peak = (...ch) => {
  let p = 0;
  for (const d of ch) for (let i = 0; i < d.length; i++) p = max(p, abs(d[i]));
  return p;
};
export const rms = (...ch) => {
  let s = 0,
    n = 0;
  for (const d of ch) {
    for (let i = 0; i < d.length; i++) s += d[i] * d[i];
    n += d.length;
  }
  return sqrt(s / max(n, 1));
};
export function unDC(d) {
  let m = 0;
  for (let i = 0; i < d.length; i++) m += d[i];
  m /= d.length || 1;
  for (let i = 0; i < d.length; i++) d[i] -= m;
  return d;
}

// ---- sources ----
// a line through points [[time, value], ...]; `bend` 'exp' for pitches
export function line(points, geometric = false) {
  let k = 0;
  return (t) => {
    if (k && t < points[k][0]) k = 0;
    while (k < points.length - 2 && t >= points[k + 1][0]) k++;
    if (points.length < 2) return points[0][1];
    const [t0, a] = points[k],
      [t1, b] = points[k + 1],
      q = cl((t - t0) / (t1 - t0 || 1));
    return geometric ? a * pow(b / a, q) : a + (b - a) * q;
  };
}
// a sum of harmonics with a moving pitch; amp(h) of each, f(t) hertz, env(t)
export function harmonics(sec, sr, f, amps, env = () => 1, phase = 0) {
  const d = secs(sec, sr),
    n = d.length,
    H = amps.length;
  let p = phase,
    e0 = env(0),
    f0 = f(0);
  for (let i = 0; i < n; i += 32) {
    const t = (i + 32) / sr,
      e1 = env(t),
      f1 = f(t),
      m = min(32, n - i);
    for (let j = 0; j < m; j++) {
      const q = j / 32,
        fr = f0 + (f1 - f0) * q;
      p += fr / sr;
      if (p > 1e6) p -= 1e6;
      const c = 2 * cos(TAU * p);
      // the sines of the whole series by recursion
      let s1 = 0,
        s = sin(TAU * p),
        o = 0;
      for (let h = 0; h < H; h++) {
        if ((h + 1) * fr > sr * 0.45) break;
        o += s * amps[h];
        const s2 = c * s - s1;
        s1 = s;
        s = s2;
      }
      d[i + j] = o * (e0 + (e1 - e0) * q);
    }
    e0 = e1;
    f0 = f1;
  }
  return d;
}
// struck things: a handful of dying sines, [hertz, seconds to -60 dB, loudness]
export function modes(sec, sr, list, soft = 0) {
  const d = secs(sec, sr);
  for (const [f, t60, a, at = 0] of list) {
    if (f > sr * 0.45) continue;
    const w = (TAU * f) / sr,
      c = 2 * cos(w) * exp(-6.908 / (t60 * sr)),
      r2 = exp(-13.816 / (t60 * sr)),
      o = floor(at * sr),
      n = min(d.length, o + floor(t60 * sr * 1.3));
    let y1 = 0,
      y2 = -a * sin(w); // starts at a zero crossing: no click
    for (let i = o; i < n; i++) {
      const y = c * y1 - r2 * y2;
      y2 = y1;
      y1 = y;
      d[i] += soft ? y * (1 - exp(-(i - o) / (soft * sr))) : y;
    }
  }
  return d;
}
// how loud it is to the ear, roughly LUFS (one block over the whole signal; ITU 1770 weighting by two filters)
export function loudness(ch, sr) {
  let s = 0;
  for (const c of ch) {
    const d = Float32Array.from(c);
    filter(d, sr, 'highshelf', 1682, 0.707, 4);
    filter(d, sr, 'high', 38, 0.5);
    let q = 0;
    for (let i = 0; i < d.length; i++) q += d[i] * d[i];
    s += q / d.length;
  }
  return -0.691 + (10 * log(s + 1e-12)) / Math.LN10;
}
