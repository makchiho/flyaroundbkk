// Limestone as a solid body: a number for every point in space, positive inside the rock and about as many metres as it is deep. Walls that lean
// and hang over, the notch the sea has eaten at the foot, ledges, flutes of the rain, curtains of dripstone, caves: all of it is in this one
// sum, so that the shape for the distance, the one near by and the one at arm's length agree, and so do the places where trees can stand.
// Pure sums, no page needed: works in Node and in workers. js/th/karst.js makes parts of a place out of it.
//
//   field(rock) -> { f(x, y, z), top(x, z), inside(x, z), box }
//   rock: { plan: [[x, z], ...]   outline at the foot, metres of the place
//           h                     height of the crown over the zero of the place
//           foot = -4             where the body ends below
//           seed = 1
//           lean = 0.10           metres the wall stands back for each metre it rises, on average (0: upright, below 0: it hangs over)
//           notch = 3, tide = 1.1 how deep the sea has undercut it, and at what height most (notch 0: a rock on dry land)
//           rough = 1             how wild the walls are
//           hollow = 1            how deep the hollows in the walls are
//           ledges = 1            how much they step
//           crags = 0             how far great blades and gullies break up the crown (1 for whole islands)
//           drip = 1              dripstone under what hangs over
//           scallop = 0           dishes with sharp crests between them, as damp air and swash eat them out: at the foot, up to 18 m, metres deep
//           shoulder = 0.6        height at which the wall ends and the round crown begins, as a share of h
//           round = 0.5           how far in the crown goes on rising, as a share of the half width
//           peaks: [[x, z, h, r]] summits of their own: h over the zero, r metres wide; the crown rises to the highest of them
//           relief: { x, z, step, w, rows: [...] }  heights of the crown, known from a survey, instead of the dome
//           cuts: [{ pts: [[x, y, z, r], ...], rough }]           tunnels and caves: tubes taken out of the rock
//           adds: [{ pts: [[x, y, z, r], ...], rough }]           and put on it
//           hangs: [{ pts, rough }]                               put on it last of all: dripstone that hangs in the mouths of caves
//           ways: [{ pts: [[x, y, z], ...], w, up = 5, down = 16 }]   a ledge w wide for a path or a stair whose floor is at y: rock under it, air over it
//           gashes: [{ a: [x, z], b: [x, z], w, h, y = 0 }]       a cleft from a to b, w wide at its floor y and closed h above it: one side
//                                                                 upright (left of the way from a to b), the other leaning against it
//           profile: [[y, back], ...]                             how far the wall stands back at each height, besides all else
//           planes: [{ at: [x, y, z], n: [x, y, z], r }]          what lies in front of the plane within r metres of `at` is split off
//         }
const { min, max, abs, sqrt, floor, hypot, sign } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  smin = (a, b, k) => {
    const h = max(k - abs(a - b), 0) / k;
    return min(a, b) - h * h * k * 0.25;
  };
// ---- noise in space: -1 to 1, a hill and a hollow about every two units ----
const T = new Uint8Array(512);
{
  let s = 20011;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    s = (Math.imul(s, 48271) >>> 0) % 2147483647;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) T[i] = p[i & 255];
}
const GX = [1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, -1, 0, 0],
  GY = [1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, 1, -1, -1],
  GZ = [0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 0, 1, -1];
const slope = (h, x, y, z) => GX[(h &= 15)] * x + GY[h] * y + GZ[h] * z;
export function noise3(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), a = x - i, b = y - j, c = z - k, X = i & 255, Y = j & 255, Z = k & 255,
    u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), w = c * c * c * (c * (c * 6 - 15) + 10),
    A = T[X] + Y, B = T[X + 1] + Y, p = T[A] + Z, q = T[A + 1] + Z, r = T[B] + Z, s = T[B + 1] + Z; // prettier-ignore
  const l0 = slope(T[p], a, b, c), l1 = slope(T[r], a - 1, b, c), l2 = slope(T[q], a, b - 1, c), l3 = slope(T[s], a - 1, b - 1, c),
    m0 = slope(T[p + 1], a, b, c - 1), m1 = slope(T[r + 1], a - 1, b, c - 1), m2 = slope(T[q + 1], a, b - 1, c - 1), m3 = slope(T[s + 1], a - 1, b - 1, c - 1); // prettier-ignore
  const e0 = l0 + (l1 - l0) * u, e1 = l2 + (l3 - l2) * u, e2 = m0 + (m1 - m0) * u, e3 = m2 + (m3 - m2) * u, f0 = e0 + (e1 - e0) * v, f1 = e2 + (e3 - e2) * v; // prettier-ignore
  return f0 + (f1 - f0) * w;
}
// Slabs: the rock breaks along joints into tall blocks, each a little further back than its neighbour and with a face of its own. -> about -1 to 1
const DX = Float32Array.from({ length: 256 }, (_, i) => ((T[i] * 7 + 3) % 256) / 255),
  DY = Float32Array.from({ length: 256 }, (_, i) => ((T[i] * 31 + 90) % 256) / 255),
  DZ = Float32Array.from({ length: 256 }, (_, i) => ((T[i] * 57 + 11) % 256) / 255);
export function slab(x, y, z) {
  const i = floor(x - 0.5), j = floor(y - 0.5), k = floor(z - 0.5); // prettier-ignore
  let best = 1e9, h = 0; // prettier-ignore
  for (let c = 0; c < 2; c++)
    for (let b = 0; b < 2; b++)
      for (let a = 0; a < 2; a++) {
        const n = T[T[T[(i + a) & 255] + ((j + b) & 255)] + ((k + c) & 255)], u = x - i - a - 0.2 - 0.6 * DX[n], v = y - j - b - 0.2 - 0.6 * DY[n], w = z - k - c - 0.2 - 0.6 * DZ[n], d = u * u + v * v + w * w; // prettier-ignore
        if (d < best)
          ((best = d), (h = DY[n] * 1.2 - 0.6 + (DX[n] - 0.5) * 1.5 * u + (DZ[n] - 0.5) * 1.5 * w + (DX[n] - 0.4) * 0.9 * v));
      }
  return h;
}
// metres to the outline, positive inside
export function within(P, x, z) {
  let near = 1e18,
    on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ax = P[j][0], az = P[j][1], dx = P[i][0] - ax, dz = P[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), u = ax + dx * t - x, v = az + dz * t - z; // prettier-ignore
    near = min(near, u * u + v * v);
    if (az > z !== P[i][1] > z && x < ax + ((z - az) / dz) * dx) on = !on;
  }
  return on ? sqrt(near) : -sqrt(near);
}
// a map of numbers seen from above, read with straight lines in between
class Sheet {
  constructor(x0, z0, x1, z1, step) {
    this.x = x0;
    this.z = z0;
    this.k = 1 / step;
    this.step = step;
    this.w = floor((x1 - x0) / step) + 2;
    this.h = floor((z1 - z0) / step) + 2;
    this.a = new Float32Array(this.w * this.h);
  }
  // filled row by row, with a breath in between
  *fill(f) {
    for (let j = 0, q = 0; j < this.h; j++) {
      for (let i = 0; i < this.w; i++) this.a[q++] = f(this.x + i * this.step, this.z + j * this.step);
      if (j % 3 === 2) yield;
    }
    return this;
  }
  blur(times) {
    const { w, h } = this;
    for (; times > 0; times--)
      for (const [s, n, o, m] of [
        [1, w, w, h],
        [w, h, 1, w],
      ])
        for (let j = 0; j < m; j++) {
          let a = this.a[j * o];
          for (let i = 1; i + 1 < n; i++) {
            const q = j * o + i * s,
              b = this.a[q];
            this.a[q] = a * 0.25 + b * 0.5 + this.a[q + s] * 0.25;
            a = b;
          }
        }
    return this;
  }
  at(x, z) {
    const { a, w } = this,
      u = clamp((x - this.x) * this.k, 0, w - 1.001),
      v = clamp((z - this.z) * this.k, 0, this.h - 1.001),
      i = u | 0,
      j = v | 0,
      s = u - i,
      t = v - j,
      q = j * w + i;
    return (a[q] * (1 - s) + a[q + 1] * s) * (1 - t) + (a[q + w] * (1 - s) + a[q + w + 1] * s) * t;
  }
}
// metres from a tube along points with radii, negative inside
const tube = (pts) => {
  const n = pts.length,
    lo = [0, 1, 2].map((k) => min(...pts.map((p) => p[k] - p[3]))),
    hi = [0, 1, 2].map((k) => max(...pts.map((p) => p[k] + p[3])));
  const far = (x, y, z) => hypot(max(lo[0] - x, 0, x - hi[0]), max(lo[1] - y, 0, y - hi[1]), max(lo[2] - z, 0, z - hi[2]));
  return (x, y, z) => {
    const e = far(x, y, z);
    if (e > 12) return e;
    let d = 1e9;
    for (let i = 0; i < max(1, n - 1); i++) {
      const a = pts[i], b = pts[min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2],
        t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)); // prettier-ignore
      d = min(d, hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - a[3] - (b[3] - a[3]) * t);
    }
    return d;
  };
};
// a value from a table [[at, value], ...] with smooth steps in between
const along = (T, x) => {
  let i = 0;
  while (i < T.length - 2 && x > T[i + 1][0]) i++;
  return T[i][1] + (T[i + 1][1] - T[i][1]) * smooth(T[i][0], T[i + 1][0], x);
};
// metres from a cleft with one upright and one leaning side, negative in it
const gash = ({ a, b, w, h, y = 0 }) => {
  const L = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, l = hypot(1, w / h); // prettier-ignore
  return (X, Y, Z) => {
    const s = (X - a[0]) * ux + (Z - a[1]) * uz,
      t = (Z - a[1]) * ux - (X - a[0]) * uz; // to the right of the way
    return max(-t, (t - w * (1 - (Y - y) / h)) / l, -s, s - L, y - Y);
  };
};
// a ledge along points [x, y, z]: how the number v of the rock changes there
const ledge = ({ pts, w, up = 5, down = 16 }) => {
  const M = w / 2 + 12,
    lo = [0, 2].map((k) => min(...pts.map((p) => p[k])) - M),
    hi = [0, 2].map((k) => max(...pts.map((p) => p[k])) + M);
  return (x, y, z, v) => {
    if (x < lo[0] || x > hi[0] || z < lo[1] || z > hi[1]) return v;
    let air = -1e9;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)), d = hypot(x - a[0] - dx * t, z - a[2] - dz * t) - w / 2; // prettier-ignore
      if (d > 12) continue;
      const e = a[1] + (b[1] - a[1]) * t - y; // how far below the floor
      v = max(
        v,
        min(
          0.5 -
            d +
            max(0, e) * 0.3 +
            min(1, max(0, e) / 5) * (3 * noise3(x / 7, y / 26, z / 7) + 1.1 * noise3(x / 2.6, y / 8, z / 2.6)),
          e * 0.8,
          (down - e) * 0.5,
        ),
      );
      air = max(air, min(0.6 - d - e * 0.12, -e * 0.8, up + e));
    }
    return min(v, -air);
  };
};
const KEEP = new Map();
/** The body of a rock. The same rock is worked out once and kept. As a generator: with breaths in between, for the page */
export function* fielding(rock) {
  const key = JSON.stringify(rock);
  if (!KEEP.has(key)) {
    if (KEEP.size > 40) KEEP.delete(KEEP.keys().next().value);
    KEEP.set(key, yield* make(rock));
  }
  return KEEP.get(key);
}
const end = (o) => {
  for (;;) {
    const r = o.next();
    if (r.done) return r.value;
  }
};
export const field = (rock) => end(fielding(rock));
function* make(rock) {
  const { plan, h, foot = -4, seed = 1, lean = 0.1, notch = 3, tide = 1.1, rough = 1, hollow: caved = 1, ledges = 1, crags = 0, drip = 1, scallop = 0, shoulder = 0.6, round = 0.5, peaks = [], relief, cuts = [], adds = [], hangs = [], ways = [], planes = [], gashes = [], profile } = rock; // prettier-ignore
  const xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]), M = 10, x0 = min(...xs) - M, x1 = max(...xs) + M, z0 = min(...zs) - M, z1 = max(...zs) + M, size = max(x1 - x0, z1 - z0); // prettier-ignore
  const S = clamp(h / 62, 0.22, 1.15), // small rocks have small forms
    K = 1 / clamp(h / 45, 0.45, 1),
    o = seed * 17.137;
  const D = (yield* new Sheet(x0, z0, x1, z1, clamp(size / 150, 0.6, 4)).fill((x, z) => within(plan, x, z))).blur(
    size > 60 ? 2 : 1,
  );
  let deep = 0;
  for (const d of D.a) deep = max(deep, d);
  const R = max(3, deep * round),
    crown = (x, z) => {
      const d = D.at(x, z);
      let t;
      if (relief) {
        const u = clamp((x - relief.x) / relief.step, 0, relief.w - 1.001), v = clamp((z - relief.z) / relief.step, 0, relief.rows.length / relief.w - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * relief.w + i, r = relief.rows; // prettier-ignore
        t = (r[q] * (1 - a) + r[q + 1] * a) * (1 - b) + (r[q + relief.w] * (1 - a) + r[q + relief.w + 1] * a) * b;
      } else {
        let H = h;
        if (peaks.length) {
          H = h * shoulder;
          for (const [px, pz, ph, pr] of peaks)
            H = max(H, h * shoulder + (ph - h * shoulder) * (1 - smooth(0, 1, hypot(x - px, z - pz) / pr)));
        }
        const e = clamp(d / R),
          k = sqrt(max(0, 1 - (1 - e) * (1 - e)));
        t = h * shoulder + (H - h * shoulder) * k;
        if (peaks.length) t = min(t, h * shoulder * (0.72 + 0.28 * k) + (H - h * shoulder) * k);
      }
      // a field of humps, blades and pits
      t +=
        S *
        rough *
        (9 * noise3(x / 34 + o, 3.3, z / 34) +
          5 * noise3(x / 13, 7.7 + o, z / 13) +
          2.2 * (1 - 3 * abs(noise3(x / 6, 1.1, z / 6 + o))) +
          (crags && crags * (24 - 75 * abs(noise3(x / 62 + 0.25 * noise3(x / 21, 2.2, z / 21), 5.1 + o, z / 62)))));
      return t;
    },
    C = yield* new Sheet(x0, z0, x1, z1, clamp(size / 170, 0.7, 3)).fill(crown);
  let high = 0;
  for (const t of C.a) high = max(high, t);
  // how far the wall stands back from the outline at this height
  const wall = (x_, y, z_, t) => {
    const x = x_ * K, z = z_ * K; // prettier-ignore
    const low = noise3(x / 52 + o, y / 150, z / 52), bay = noise3(x / 21, (y * K) / 95 + o, z / 21), hollow = noise3(x / 19 + o, (y * K) / 13, z / 19 - o),
      r1 = 1 - 2.2 * abs(noise3(x / 8.5, y / 46 + o, z / 8.5)), r2 = noise3(x / 3.1 + o, y / 9.5, z / 3.1), chip = noise3(x / 2.7, (y * K) / 2.9 + o, z / 2.7); // prettier-ignore
    let w =
      (profile ? along(profile, y) : 0) +
      y * (lean + 0.13 * low * rough) +
      S *
        rough *
        (3.6 * bay +
          4.2 * caved * smooth(0.1, 0.62, hollow) -
          1.5 * min(1, caved) * smooth(0.15, 0.6, -hollow) -
          1.7 * r1 * abs(r1) +
          // (the joints are ragged: chips have come off along them)
          3.4 * slab(x / 15 + 0.12 * r2 + o, y / (27 * S + 3) + 0.1 * chip, z / 15 + 0.11 * chip) +
          1.1 * slab(x / 4.6 + 0.1 * r2, y / (8 * S + 2) + o, z / 4.6) +
          0.5 * r2);
    // brows: below a line across the wall the rock has fallen away, deepest right under the line, where it leaves a flat roof
    if (caved > 0)
      for (let k = 0; k < 5; k++) {
        const a = 8.5 * S * min(1.3, caved) * (noise3(x / 38 + k * 7.7, k * 3.1 + o, z / 38) + 0.06);
        if (a < 0.3) continue;
        const u =
          t * (0.17 * k + 0.13) + 11 * S * noise3(x / 47 + o, k * 5.7, z / 47) + 1.6 * S * noise3(x / 7.5, k + o, z / 7.5) - y;
        if (u < -0.4 || u > 26 * S) continue;
        w += min(a, 6.5 * S) * smooth(-0.35, 0.35, u) * (1 - smooth(2 * S, (12 + 9 * low) * S, u));
      }
    if (ledges > 0)
      for (let k = 1; k < 4; k++) {
        const s = 5.2 * S * ledges * max(0, noise3(x / 33 + k * 9.1, k * 5.3 + o, z / 33) + 0.28);
        if (s < 0.2) continue;
        const l = t * (0.23 * k + 0.04) + 9 * S * noise3(x / 41, k * 3.7 - o, z / 41);
        // flat on top, a lip that hangs over what is below it
        w += s * smooth(l - 0.5, l + 0.9, y) - 0.4 * s * smooth(l - 11 * S, l - 1, y) * (1 - smooth(l - 0.6, l + 0.6, y));
      }
    if (notch > 0 && y < tide + 5)
      w +=
        notch *
        max(0.15, 0.8 + 1.5 * bay + 0.8 * low + 0.25 * r2) *
        smooth(tide - 4.6, tide - 1.3, y) *
        (1 - smooth(tide + 0.7, tide + 2.5 + hollow, y));
    if (scallop && y < 18)
      w +=
        scallop *
        (1 - smooth(9, 18, y)) *
        (2.6 * abs(noise3(x / 5.2 + o, y / 3.6, z / 5.2)) + 1.5 * abs(noise3(x / 2.1, y / 1.7 + o, z / 2.1 + 0.3 * r2)) - 0.9);
    return w;
  };
  const C_ = cuts.map((c) => [tube(c.pts), c.rough ?? 1]),
    A_ = adds.map((c) => [tube(c.pts), c.rough ?? 1]),
    H_ = hangs.map((c) => [tube(c.pts), c.rough ?? 1]),
    G_ = gashes.map(gash),
    W_ = ways.map(ledge),
    P_ = planes.map((p) => ({ ...p, l: hypot(...p.n) }));
  const f = (x, y, z) => {
    const d = D.at(x, z),
      t = C.at(x, z);
    let v;
    if (d < -M + 1) v = d;
    else if (d > 26 + y * 0.35 && t - y > 14) v = min(d - 12, t - y);
    else if (y - t > 14) v = t - y;
    else {
      // what hangs over drips: the underside is drawn down into teeth and curtains
      let q = y;
      if (drip > 0) {
        const c = noise3(x / 3.4 + o, 0.5, z / 3.4), e = noise3(x / 1.35, 4.5 + o, z / 1.35), m = smooth(-0.15, 0.4, noise3(x / 27, y / 30, z / 27 + o)); // prettier-ignore
        q += drip * m * (5.2 * max(0, c - 0.08) * (0.5 + S * 0.5) + 2.6 * max(0, e - 0.12) * smooth(-0.1, 0.3, c));
      }
      v = smin(d - wall(x, q, z, t), (t - q) * 0.75, 3.5 * S);
    }
    for (const [g, k] of A_) {
      const e = g(x, y, z);
      if (e < 8) v = -smin(-v, e + k * 1.3 * noise3(x / 5 + o, y / 9, z / 5), 1.2);
    }
    for (const p of P_) {
      const X = x - p.at[0], Y = y - p.at[1], Z = z - p.at[2]; // prettier-ignore
      if (hypot(X, Y, Z) < p.r) v = min(v, -(X * p.n[0] + Y * p.n[1] + Z * p.n[2]) / p.l + 0.12 * noise3(x / 3, y / 3, z / 3));
    }
    for (const g of G_) {
      const e = g(x, y, z);
      if (e < 6) v = min(v, e + 0.22 * noise3(x / 4, y / 6, z / 4));
    }
    for (const [g, k] of C_) {
      const e = g(x, y, z);
      if (e < 8) {
        const teeth = k * 1.6 * max(0, noise3(x / 1.7, 9.5, z / 1.7) - 0.05);
        v = smin(
          v,
          (teeth ? min(e, g(x, y + teeth * 1.8, z) + 9) : e) +
            k * (0.9 * noise3(x / 4.2, y / 5, z / 4.2) + 0.35 * noise3(x / 1.6, y / 2.4, z / 1.6)),
          0.8,
        );
      }
    }
    for (const g of W_) v = g(x, y, z, v);
    for (const [g, k] of H_) {
      const e = g(x, y, z);
      if (e < 6)
        v = -smin(-v, e + k * (0.7 * noise3(x / 1.9 + o, y / 9, z / 1.9) + 0.25 * noise3(x / 0.8, y / 2.2, z / 0.8)), 1.2);
    }
    return min(v, y - foot);
  };
  return { f, top: (x, z) => C.at(x, z), inside: (x, z) => D.at(x, z), box: [x0, foot, z0, x1, high + 3, z1], S, foot };
}

// ---- its skin ----
/**
 * The skin of the body within a box, in cells of c metres that are counted from the zero of the place, so that boxes side by side meet.
 * The body is asked only right at its skin: a coarse net finds where that goes through, then it is followed from cell to cell.
 * -> { n, P: places, N: normals, I: corners of triangles }; light() adds how open to the sky and how sheltered each corner is
 */
export function skin(F, [x0, y0, z0, x1, y1, z1], c) {
  const { f } = F,
    i0 = Math.round(x0 / c) - 1, j0 = floor(y0 / c) - 1, k0 = Math.round(z0 / c) - 1, nx = Math.round(x1 / c) - i0 + 1, ny = Math.ceil(y1 / c) - j0 + 2, nz = Math.round(z1 / c) - k0 + 1; // prettier-ignore
  const nxy = nx * ny, V = new Float32Array(nxy * nz).fill(NaN), cell = new Int32Array(nxy * nz).fill(-1); // prettier-ignore
  const at = (i, j, k) => (k * ny + j) * nx + i,
    val = (i, j, k) => {
      const q = at(i, j, k),
        v = V[q];
      return v === v ? v : (V[q] = f((i0 + i) * c, (j0 + j) * c, (k0 + k) * c));
    };
  const todo = [];
  const seed = (i, j, k) => {
    if (i >= 0 && j >= 0 && k >= 0 && i + 1 < nx && j + 1 < ny && k + 1 < nz && cell[at(i, j, k)] === -1) (cell[at(i, j, k)] = -2), todo.push(i, j, k); // prettier-ignore
  };
  // from one knot of the net to the next: is the skin in between, and where?
  const B = max(2, min(6, Math.round(4 / c)));
  const along_ = (i, j, k, a, n) => {
    // (one step along: x, y or z)
    const e = val(i, j, k) > 0, x = a === 0 ? 1 : 0, y = a === 1 ? 1 : 0, z = a === 2 ? 1 : 0; // prettier-ignore
    if (val(i + x * n, j + y * n, k + z * n) > 0 === e) return;
    let lo = 0, hi = n; // prettier-ignore
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (val(i + x * m, j + y * m, k + z * m) > 0 === e) lo = m;
      else hi = m;
    }
    // the cells round that edge
    for (let u = -1; u < 1; u++)
      for (let w = -1; w < 1; w++)
        a === 0 ? seed(i + lo, j + u, k + w) : a === 1 ? seed(i + u, j + lo, k + w) : seed(i + u, j + w, k + lo);
  };
  const net = (n, b) => {
    const o = [];
    for (let i = 0; i < n - 1; i += b) o.push(i);
    o.push(n - 1);
    return o;
  };
  const X = net(nx, B), Y = net(ny, B), Z = net(nz, B); // prettier-ignore
  for (let c_ = 0; c_ < Z.length; c_++)
    for (let b = 0; b < Y.length; b++)
      for (let a = 0; a < X.length; a++) {
        if (a + 1 < X.length) along_(X[a], Y[b], Z[c_], 0, X[a + 1] - X[a]);
        if (b + 1 < Y.length) along_(X[a], Y[b], Z[c_], 1, Y[b + 1] - Y[b]);
        if (c_ + 1 < Z.length) along_(X[a], Y[b], Z[c_], 2, Z[c_ + 1] - Z[c_]);
      }
  // a sliver that only just comes in through a side would be missed, and leave a gap between two boxes: the sides are searched closely
  const near = 2.5 * B * c;
  for (const [a, n, U] of [
    [0, nx, Z],
    [2, nz, X],
  ])
    // prettier-ignore
    for (const s of [1, n - 2])
      for (let u = 0; u + 1 < U.length; u++)
        for (let v = 0; v + 1 < Y.length; v++) {
          const get = (g, h) => (a ? val(g, h, s) : val(s, h, g));
          if (min(abs(get(U[u], Y[v])), abs(get(U[u + 1], Y[v])), abs(get(U[u], Y[v + 1])), abs(get(U[u + 1], Y[v + 1]))) > near) continue; // prettier-ignore
          for (let g = U[u]; g < U[u + 1]; g++)
            for (let h = Y[v]; h < Y[v + 1]; h++) {
              const e = get(g, h) > 0;
              if (get(g + 1, h) > 0 !== e || get(g, h + 1) > 0 !== e) for (const t of [s - 1, s]) for (const r of [0, -1]) a ? (seed(g, h + r, t), seed(g + r, h, t)) : (seed(t, h + r, g), seed(t, h, g + r)); // prettier-ignore
            }
        }
  const P = [], N = [], I = [], v = new Float64Array(8); // prettier-ignore
  let n = 0;
  while (todo.length) {
    const k = todo.pop(), j = todo.pop(), i = todo.pop(); // prettier-ignore
    let sx = 0, sy = 0, sz = 0, m = 0, mask = 0; // prettier-ignore
    for (let b = 0; b < 8; b++) if ((v[b] = val(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))) > 0) mask |= 1 << b;
    if (!mask || mask === 255) continue;
    for (let a = 0; a < 8; a++)
      for (let b = 1; b < 8; b <<= 1) {
        if (a & b) continue;
        const d = a | b;
        if (v[a] > 0 === v[d] > 0) continue;
        const t = clamp(v[a] / (v[a] - v[d]), 0.04, 0.96);
        sx += (a & 1) + (b === 1 ? t : 0);
        sy += ((a >> 1) & 1) + (b === 2 ? t : 0);
        sz += (a >> 2) + (b === 4 ? t : 0);
        m++;
      }
    const x = sx / m, y = sy / m, z = sz / m, X = 1 - x, Y = 1 - y, Z = 1 - z; // prettier-ignore
    // how the number falls there, out of the eight corners
    let a = ((v[0] - v[1]) * Y + (v[2] - v[3]) * y) * Z + ((v[4] - v[5]) * Y + (v[6] - v[7]) * y) * z,
      b = ((v[0] - v[2]) * X + (v[1] - v[3]) * x) * Z + ((v[4] - v[6]) * X + (v[5] - v[7]) * x) * z,
      d = ((v[0] - v[4]) * X + (v[1] - v[5]) * x) * Y + ((v[2] - v[6]) * X + (v[3] - v[7]) * x) * y;
    const l = hypot(a, b, d) || 1;
    cell[at(i, j, k)] = n++;
    P.push((i0 + i + x) * c, (j0 + j + y) * c, (k0 + k + z) * c);
    N.push(a / l, b / l, d / l);
    // on through every side whose four corners do not agree
    const side = (q) => (mask & q) !== 0 && (mask & q) !== q;
    if (side(0x55)) seed(i - 1, j, k);
    if (side(0xaa)) seed(i + 1, j, k);
    if (side(0x33)) seed(i, j - 1, k);
    if (side(0xcc)) seed(i, j + 1, k);
    if (side(0x0f)) seed(i, j, k - 1);
    if (side(0xf0)) seed(i, j, k + 1);
  }
  // a quad across every edge that goes through the skin; crumbs that hang in the air are left out
  for (let k = 1; k + 1 < nz; k++)
    for (let j = 1; j + 1 < ny; j++)
      for (let i = 1; i + 1 < nx; i++) {
        const q = at(i, j, k), a = V[q] > 0; // prettier-ignore
        if (cell[q] < 0) continue;
        for (let e = 0; e < 3; e++) {
          const s = e ? (e > 1 ? nxy : nx) : 1,
            u = e ? (e > 1 ? 1 : nxy) : nx,
            w = e ? (e > 1 ? nx : 1) : nxy;
          if (V[q + s] > 0 === a) continue;
          const A = cell[q - u - w], B = cell[q - w], C = cell[q], E = cell[q - u]; // prettier-ignore
          if (A < 0 || B < 0 || C < 0 || E < 0) continue;
          a ? I.push(A, B, C, A, C, E) : I.push(A, C, B, A, E, C);
        }
      }
  return { n, P, N, I: whole(I, n, P, [x0, y0, z0, x1, y1, z1], c) };
}
/** O: how open to the sky, H: how sheltered from the rain each corner of a skin is */
export function light({ f }, m) {
  m.O = [];
  m.H = [];
  for (let i = 0; i < m.n; i++) {
    const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], a = m.N[i * 3], b = m.N[i * 3 + 1], d = m.N[i * 3 + 2]; // prettier-ignore
    // how far the rock stays away along the normal, and what hangs overhead
    const g1 = -f(x + a * 1.6, y + b * 1.6, z + d * 1.6) / 1.6,
      g2 = -f(x + a * 5, y + b * 5 + 1, z + d * 5) / 5,
      u1 = f(x + a * 0.7, y + 3, z + d * 0.7),
      u2 = f(x + a, y + 7.5, z + d),
      u3 = f(x + a * 1.4, y + 15, z + d * 1.4),
      roof = max(smooth(-0.6, 0.7, u1), 0.85 * smooth(-0.8, 1.5, u2), 0.6 * smooth(-1, 2.5, u3));
    m.O.push(clamp(0.16 + 0.42 * clamp(g1) + 0.5 * clamp(g2)) * (1 - 0.35 * roof));
    m.H.push(roof);
  }
  return m;
}
// the triangles without those of small pieces that touch neither the edge of the box nor its floor
function whole(I, n, P, [x0, y0, z0, x1, , z1], c) {
  const up = new Int32Array(n).map((_, i) => i),
    root = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    size = new Int32Array(n),
    held = new Uint8Array(n);
  for (let i = 0; i < I.length; i += 3) {
    const a = root(I[i]);
    up[root(I[i + 1])] = a;
    up[root(I[i + 2])] = a;
  }
  for (let i = 0; i < n; i++) {
    const r = root(i), x = P[i * 3], z = P[i * 3 + 2]; // prettier-ignore
    size[r]++;
    if (x < x0 + c || x > x1 - c || z < z0 + c || z > z1 - c || P[i * 3 + 1] < y0 + 2 * c) held[r] = 1;
  }
  const o = [];
  for (let i = 0; i < I.length; i += 3) {
    const r = root(I[i]);
    if (size[r] > 400 || (held[r] && size[r] > 6)) o.push(I[i], I[i + 1], I[i + 2]);
  }
  return o;
}

// ---- where something can grow ----
/** the number of the same rock in cells of `grain` metres, as it is drawn from afar: without its thin spires, on which a tree would hang in the air */
export function coarse(f, grain, x, y, z) {
  const i = floor(x / grain), j = floor(y / grain), k = floor(z / grain), a = x / grain - i, b = y / grain - j, c = z / grain - k; // prettier-ignore
  let v = 0;
  for (let q = 0; q < 8; q++) {
    const w = (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c);
    if (w > 0.001) v += w * f((i + (q & 1)) * grain, (j + ((q >> 1) & 1)) * grain, (k + (q >> 2)) * grain);
  }
  return v;
}
/** Places to stand on the rock: [[x, y, z, how level 0..1, how far from the edge of the crown], ...], about one every `every` metres */
export function* ledges(F, every, seed = 1, grain = 0) {
  const { f, box } = F,
    out = [];
  let s = seed * 7919 + 13;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  for (let z = box[2]; z < box[5]; z += every, yield)
    for (let x = box[0]; x < box[3]; x += every) {
      const X = x + dice() * every, Z = z + dice() * every, d = F.inside(X, Z); // prettier-ignore
      if (d < -2) continue;
      // down from the sky to the first rock
      let y = F.top(X, Z) + 4, step = 1.1; // prettier-ignore
      while (y > 3 && f(X, y, Z) < 0) y -= max(step, -f(X, y, Z) * 0.45);
      if (y <= 3) continue;
      for (let i = 0, a = y, b = y + step; i < 5; i++) f(X, (a + b) / 2, Z) > 0 ? (y = a = (a + b) / 2) : (b = (a + b) / 2);
      const e = 0.8, gx = f(X + e, y, Z) - f(X - e, y, Z), gy = f(X, y + e, Z) - f(X, y - e, Z), gz = f(X, y, Z + e) - f(X, y, Z - e), l = hypot(gx, gy, gz) || 1; // prettier-ignore
      if (f(X, y - 2.6, Z) < 0 || f(X, y - 5, Z) < -1) continue;
      let sink = 0;
      if (grain) {
        const most = d > 3 ? 3.5 : 1.2;
        while (sink <= most && coarse(f, grain, X, y - sink - 0.8, Z) < (grain - 6) * 0.05) sink += 0.6;
        if (sink > most) continue;
      }
      out.push([X, y - sink, Z, -gy / l, d]);
    }
  return out;
}
/**
 * Down every column of a grid of `every` metres: the roofs that hang free [x, y, z, metres of air below them], where dripstone grows, and the
 * lips, where the rock breaks off under a place one could stand on: [x, y, z, turn outwards in degrees, metres of air below]
 */
export function* edges(F, every, seed = 1, from = 2.5, stout = 0.8) {
  const { f, box } = F, roofs = [], lips = []; // prettier-ignore
  let s = seed * 6007 + 29;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647,
    air = (x, y, z, far) => {
      let a = 0.5;
      while (a < far && y - a > 0 && f(x, y - a, z) < 0) a += 0.8;
      return a;
    };
  for (let z = box[2]; z < box[5]; z += every, yield)
    for (let x = box[0]; x < box[3]; x += every) {
      const X = x + dice() * every, Z = z + dice() * every, d = F.inside(X, Z); // prettier-ignore
      if (d < -8 || d > 16) continue;
      let y = max(from, box[1]), last = f(X, y, Z); // prettier-ignore
      const top = F.top(X, Z) + 3;
      for (; y < top;) {
        const step = min(3.6, max(0.8, abs(last) * 0.45)),
          v = f(X, y + step, Z);
        if (v > 0 !== last > 0) {
          let a = y, b = y + step; // prettier-ignore
          for (let i = 0; i < 5; i++) f(X, (a + b) / 2, Z) > 0 === last > 0 ? (a = (a + b) / 2) : (b = (a + b) / 2);
          const e = 0.6, gx = f(X + e, a, Z) - f(X - e, a, Z), gy = f(X, a + e, Z) - f(X, a - e, Z), gz = f(X, a, Z + e) - f(X, a, Z - e), l = hypot(gx, gy, gz) || 1; // prettier-ignore
          if (v > 0) {
            if (gy / l > 0.55 && f(X, a + 1 + stout, Z) > stout) roofs.push([X, a, Z, air(X, a, Z, 14)]);
          } else if (-gy / l > 0.35) {
            // outwards until the rock is gone
            const w = hypot(gx, gz) || 1, ux = -gx / w, uz = -gz / w; // prettier-ignore
            for (let o = 0.4; o < 3.6; o += 0.4)
              if (f(X + ux * o, a - 0.6 - o * 0.5, Z + uz * o) < 0) {
                const below = air(X + ux * (o + 0.3), a - 0.5 - o * 0.5, Z + uz * (o + 0.3), 12);
                // what is thinner than the grain of the far shape would hang in the air there
                if (below > 3.5 && f(X, a - 1 - stout, Z) > stout) lips.push([X + ux * (o - 0.2), a - o * 0.35, Z + uz * (o - 0.2), (Math.atan2(ux, uz) * 180) / Math.PI, below]); // prettier-ignore
                break;
              }
          }
        }
        last = v;
        y += step;
      }
    }
  return { roofs, lips };
}
