// A line that something runs along: a smooth curve through knots, measured in metres from its beginning. Country metres (E, N).
// Pure sums, runs in Node.
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
// index of the last entry not above v
export const below = (a, v) => {
  let i = 0,
    j = a.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    a[m] <= v ? (i = m) : (j = m);
  }
  return i;
};
export class Course {
  // E, N, s: knots and where they lie on the line; h: height there (metres above the sea) or null while it follows the land
  constructor(E, N, s, h = null) {
    this.E = E;
    this.N = N;
    this.s = s;
    this.h = h;
    this.n = E.length;
    this.len = s[this.n - 1];
    // slope of the curve at each knot, by the parabola through its neighbours
    const n = this.n,
      tE = (this.tE = new Float64Array(n)),
      tN = (this.tN = new Float64Array(n));
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1),
        b = Math.min(n - 1, i + 1);
      if (a === i || b === i) {
        const d = s[b] - s[a];
        tE[i] = (E[b] - E[a]) / d;
        tN[i] = (N[b] - N[a]) / d;
        continue;
      }
      const p = s[i] - s[a],
        q = s[b] - s[i],
        u = q / (p + q);
      tE[i] = (u * (E[i] - E[a])) / p + ((1 - u) * (E[b] - E[i])) / q;
      tN[i] = (u * (N[i] - N[a])) / p + ((1 - u) * (N[b] - N[i])) / q;
    }
    this.last = 0;
  }
  static fromKnots(E, N, h) {
    const s = new Float64Array(E.length);
    for (let i = 1; i < s.length; i++) s[i] = s[i - 1] + Math.hypot(E[i] - E[i - 1], N[i] - N[i - 1]);
    return new Course(Float64Array.from(E), Float64Array.from(N), s, h ? Float32Array.from(h) : null);
  }
  // what pipeline/country/transit_rail.py writes: steps in cm, then how many 5 m apart
  static fromFile(at, n, buf) {
    const m = n - 1,
      d = new Int16Array(buf, 0, 2 * m),
      k = new Uint8Array(buf, 4 * m, m),
      E = new Float64Array(n),
      N = new Float64Array(n),
      s = new Float64Array(n);
    let x = at[0],
      y = at[1];
    E[0] = x / 100;
    N[0] = y / 100;
    for (let i = 0; i < m; i++) {
      E[i + 1] = (x += d[i]) / 100;
      N[i + 1] = (y += d[m + i]) / 100;
      s[i + 1] = s[i] + k[i] * 5;
    }
    let h = null;
    if (buf.byteLength >= 5 * m + 2 * n) {
      // heights in decimetres, stored behind the rest
      const v = new DataView(buf, 5 * m);
      h = new Float32Array(n);
      for (let i = 0; i < n; i++) h[i] = v.getInt16(2 * i, true) / 10;
    }
    return new Course(E, N, s, h);
  }
  // The same line, but dead straight from s = a to b, on the line through the points A and B; it swings over there and back within `blend` metres
  straightened(a, b, [E0, N0], [E1, N1], blend) {
    const l = Math.hypot(E1 - E0, N1 - N0),
      u = (E1 - E0) / l,
      v = (N1 - N0) / l,
      E = [],
      N = [],
      S = [],
      H = this.h && [],
      p = [0, 0, 0, 0, 0],
      put = (e, n, s, h) => (E.push(e), N.push(n), S.push(s), H?.push(h)),
      from = a - blend - 10,
      to = b + blend + 10;
    for (let i = 0; i < this.n && this.s[i] < from - 2; i++) put(this.E[i], this.N[i], this.s[i], this.h?.[i]);
    for (let k = 0, n = Math.ceil((to - from) / 10); k <= n; k++) {
      const s = from + ((to - from) * k) / n;
      this.at(s, p);
      const off = ((p[0] - E0) * v - (p[1] - N0) * u) * ease(1 - Math.max(a - s, s - b, 0) / blend);
      put(p[0] - v * off, p[1] + u * off, s, p[4]);
    }
    for (let i = 0; i < this.n; i++) if (this.s[i] > to + 2) put(this.E[i], this.N[i], this.s[i], this.h?.[i]);
    return new Course(Float64Array.from(E), Float64Array.from(N), Float64Array.from(S), H && Float32Array.from(H));
  }
  seg(s) {
    const S = this.s;
    let i = this.last;
    if (!(s >= S[i] && s < S[i + 1])) {
      i += 1;
      if (!(s >= S[i] && s < S[i + 1])) i = below(S, s);
      this.last = i = Math.min(i, this.n - 2);
    }
    return i;
  }
  // out = [E, N, eastward and northward part of the direction, height]. Beyond the ends it runs straight on.
  at(s, out = [0, 0, 0, 0, 0]) {
    if (s <= 0 || s >= this.len) {
      const i = s <= 0 ? 0 : this.n - 1,
        d = s - this.s[i],
        l = Math.hypot(this.tE[i], this.tN[i]);
      out[2] = this.tE[i] / l;
      out[3] = this.tN[i] / l;
      out[0] = this.E[i] + out[2] * d;
      out[1] = this.N[i] + out[3] * d;
      out[4] = this.h ? this.h[i] : 0;
      return out;
    }
    const i = this.seg(s),
      L = this.s[i + 1] - this.s[i],
      t = (s - this.s[i]) / L,
      u = 1 - t,
      h00 = (1 + 2 * t) * u * u,
      h10 = t * u * u * L,
      h01 = t * t * (3 - 2 * t),
      h11 = -t * t * u * L,
      d00 = (-6 * t * u) / L,
      d10 = u * (1 - 3 * t),
      d11 = t * (3 * t - 2);
    out[0] = h00 * this.E[i] + h10 * this.tE[i] + h01 * this.E[i + 1] + h11 * this.tE[i + 1];
    out[1] = h00 * this.N[i] + h10 * this.tN[i] + h01 * this.N[i + 1] + h11 * this.tN[i + 1];
    const x = d00 * (this.E[i] - this.E[i + 1]) + d10 * this.tE[i] + d11 * this.tE[i + 1],
      y = d00 * (this.N[i] - this.N[i + 1]) + d10 * this.tN[i] + d11 * this.tN[i + 1],
      l = Math.hypot(x, y) || 1;
    out[2] = x / l;
    out[3] = y / l;
    out[4] = this.h ? this.h[i] + (this.h[i + 1] - this.h[i]) * ease(t) : 0;
    return out;
  }
  // radius of the curve there, metres, positive to the left; at most 1e5
  bend(s, reach = 20) {
    const a = this.at(s - reach, [0, 0, 0, 0, 0]),
      b = this.at(s + reach, [0, 0, 0, 0, 0]),
      c = a[2] * b[3] - a[3] * b[2];
    return Math.abs(c) < 4e-4 ? 1e5 * (c < 0 ? -1 : 1) : (2 * reach) / Math.asin(Math.max(-1, Math.min(1, c)));
  }
  // the squares it runs through: which stretches lie near a point. Built once, on first use.
  index(size = 500) {
    const g = new Map(),
      p = [0, 0, 0, 0, 0];
    for (let s = 0; s <= this.len; s += 100) {
      this.at(s, p);
      const k = Math.floor(p[0] / size) * 65536 + Math.floor(p[1] / size);
      const q = g.get(k);
      q ? (q[q.length - 1] < s - 150 ? q.push(s, s) : (q[q.length - 1] = s)) : g.set(k, [s, s]);
    }
    return (this.grid = { g, size });
  }
  // stretches [from, to, from, to ...] with something of the line within r of (E, N), joined where they touch
  near(E, N, r) {
    const { g, size } = this.grid || this.index(),
      all = [];
    for (let i = Math.floor((E - r) / size); i <= Math.floor((E + r) / size); i++)
      for (let j = Math.floor((N - r) / size); j <= Math.floor((N + r) / size); j++) {
        const q = g.get(i * 65536 + j);
        if (q) for (let k = 0; k < q.length; k += 2) all.push([q[k] - 100, q[k + 1] + 100]);
      }
    all.sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const [a, b] of all)
      if (out.length && a <= out[out.length - 1] + 50) out[out.length - 1] = Math.max(out[out.length - 1], b);
      else out.push(a, b);
    if (out.length) {
      out[0] = Math.max(0, out[0]);
      out[out.length - 1] = Math.min(this.len, out[out.length - 1]);
    }
    return out;
  }
  // the point of the line nearest to (E, N): [s, metres to the left of the line]; null when further than r
  project(E, N, r = 200) {
    const L = this.near(E, N, r),
      p = [0, 0, 0, 0, 0];
    let best = null,
      bd = r;
    for (let k = 0; k < L.length; k += 2) {
      for (let s = L[k]; s <= L[k + 1]; s += 25) {
        this.at(s, p);
        const d = Math.hypot(p[0] - E, p[1] - N);
        if (d < bd + 15) {
          // slide along the tangent to the foot of the perpendicular
          let q = s;
          for (let i = 0; i < 3; i++) {
            this.at(q, p);
            q += (E - p[0]) * p[2] + (N - p[1]) * p[3];
          }
          q = Math.max(0, Math.min(this.len, q));
          this.at(q, p);
          const off = (N - p[1]) * p[2] - (E - p[0]) * p[3],
            e = Math.hypot(p[0] - E, p[1] - N);
          if (e < bd) {
            bd = e;
            best = [q, off];
          }
        }
      }
    }
    return best;
  }
}
