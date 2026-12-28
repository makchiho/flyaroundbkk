// The patterns that surfaces are drawn with: bricks, tiles, gilded foliage, broken porcelain, planks. Each is a square that repeats, worked
// out once as a height and stored as slope (r, g), light and dark (b) and mask (a). Made in a worker (reliefs-worker.js); no pictures are loaded.
const { sin, cos, PI, floor, min, max, abs, hypot, sqrt, exp, atan2, round } = Math,
  TAU = 2 * PI;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  fr = (x) => x - floor(x),
  hash = (a, b = 0, c = 0) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 1234567);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
/** how far the boards of a column of `planks` are shifted, as a share of the tile */
export const planks = (i) => hash(i, 1, 251);
// noise that repeats after p cells
function value(x, y, p, q, s) {
  const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = (a, n) => ((a % n) + n) % n,
    a = hash(w(i, p), w(j, q), s), b = hash(w(i + 1, p), w(j, q), s), c = hash(w(i, p), w(j + 1, q), s), d = hash(w(i + 1, p), w(j + 1, q), s); // prettier-ignore
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
const fbm = (u, v, p, q, oct, s) => {
  let o = 0, a = 0.5, t = 0; // prettier-ignore
  for (let i = 0; i < oct; i++, p *= 2, q *= 2, a *= 0.55) {
    o += a * value(u * p, v * q, p, q, s + i * 17);
    t += a;
  }
  return o / t;
};
// scattered points, one to a cell of p x p: distances to the nearest two, and who it is
function cells(u, v, p, s, jit = 0.8) {
  const x = u * p, y = v * p, i = floor(x), j = floor(y); // prettier-ignore
  let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0; // prettier-ignore
  for (let b = -1; b < 2; b++)
    for (let a = -1; a < 2; a++) {
      const m = (((i + a) % p) + p) % p, n = (((j + b) % p) + p) % p, X = i + a + 0.5 + (hash(m, n, s) - 0.5) * jit - x, Y = j + b + 0.5 + (hash(m, n, s + 1) - 0.5) * jit - y, d = X * X + Y * Y; // prettier-ignore
      if (d < d1) [d2, d1, id, cx, cy] = [d1, d, m * 131 + n, X, Y];
      else if (d < d2) d2 = d;
    }
  return [sqrt(d1), sqrt(d2), id, cx, cy];
}
class Field {
  constructor(n) {
    this.n = n;
    this.h = new Float32Array(n * n); // height, in tiles
    this.t = new Float32Array(n * n); // .5 as it is, 0 black, 1 twice as light
    this.m = new Float32Array(n * n);
  }
  clean() {
    this.h.fill(0);
    this.t.fill(0.5);
    this.m.fill(0);
    return this;
  }
  each(f) {
    const { n, h, t, m } = this;
    for (let j = 0, k = 0; j < n; j++)
      for (let i = 0; i < n; i++, k++) {
        const r = f((i + 0.5) / n, (j + 0.5) / n, k);
        h[k] = r[0];
        t[k] = r[1];
        m[k] = r[2];
      }
    return this;
  }
  // a leaf or stem along points [u, v, radius]: raised H in the middle, with a ridge
  stroke(P, H, lift = 0, tone = 0) {
    const { n, h, t, m } = this;
    for (let s = 0; s + 1 < P.length; s++) {
      const [ax, ay, ar] = P[s], [bx, by, br] = P[s + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9, R = max(ar, br) + 2 / n; // prettier-ignore
      for (let j = floor((min(ay, by) - R) * n); j <= (max(ay, by) + R) * n; j++)
        for (let i = floor((min(ax, bx) - R) * n); i <= (max(ax, bx) + R) * n; i++) {
          const x = (i + 0.5) / n - ax, y = (j + 0.5) / n - ay, q = clamp((x * dx + y * dy) / l2), d = hypot(x - dx * q, y - dy * q), r = ar + (br - ar) * q; // prettier-ignore
          const c = clamp((r - d) * n * 0.8 + 0.5);
          if (c <= 0) continue;
          const k = (((j % n) + n) % n) * n + (((i % n) + n) % n), e = clamp(1 - d / max(r, 1e-4)), y1 = lift + H * (0.72 * sqrt(1 - (1 - e) * (1 - e)) + 0.28 * e); // prettier-ignore
          if (y1 > h[k] || c > m[k]) {
            h[k] = max(h[k], y1 * c);
            t[k] = max(t[k], (0.42 + 0.3 * e + tone) * c);
            m[k] = max(m[k], c);
          }
        }
    }
    return this;
  }
  bytes() {
    const { n, h, t, m } = this, o = new Uint8Array(n * n * 4), b = (x) => clamp(round(x * 255), 0, 255); // prettier-ignore
    for (let j = 0, k = 0; j < n; j++)
      for (let i = 0; i < n; i++, k++) {
        const x = (h[j * n + ((i + 1) % n)] - h[j * n + ((i + n - 1) % n)]) * n * 0.5, y = (h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]) * n * 0.5; // prettier-ignore
        o[k * 4] = b(0.5 + 0.25 * x);
        o[k * 4 + 1] = b(0.5 + 0.25 * y);
        o[k * 4 + 2] = b(t[k]);
        o[k * 4 + 3] = b(m[k]);
      }
    return o;
  }
}
// ---- Thai foliage ----
// one flame: starts at x, y in the direction a, l long, w wide, and bends by c radians on its way to a sharp tip
const flame = (F, x, y, a, l, w, c, H, lift = 0) => {
  const P = [], N = 12; // prettier-ignore
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    P.push([x, y, max(0.0012, w * (0.35 + 0.65 * sin(PI * min(1, t * 1.25 + 0.12))) * (1 - t ** 2.2))]);
    const d = a + c * t ** 1.6 * (t < 0.72 ? 1 : 1 - (t - 0.72) * 2.4); // the tip flicks back
    x += (cos(d) * l) / N;
    y += (sin(d) * l) / N;
  }
  F.stroke(P, H, lift);
};
// a stem that winds in on itself round x, y, with flames along its outer side; s = 1 or -1: which way round
function scroll(F, x, y, r, a0, s, H, turns = 1.55) {
  const P = [], N = 44; // prettier-ignore
  for (let i = 0; i <= N; i++) {
    const t = i / N, q = r * (1 - t) ** 0.8 * 0.92 + r * 0.06, a = a0 + s * t * turns * TAU; // prettier-ignore
    P.push([x + cos(a) * q, y + sin(a) * q, r * (0.085 - 0.03 * t), a, q]);
  }
  for (let i = 1; i < N * 0.86; i += 4) {
    const [px, py, , a, q] = P[i], k = q / r; // prettier-ignore
    flame(F, px, py, a + s * 0.5, r * 0.62 * (0.35 + 0.65 * k), r * 0.13 * (0.45 + 0.55 * k), s * 1.25, H * 0.9, 0);
    if (i % 8 === 1 && k > 0.5) flame(F, px, py, a - s * 2.1, r * 0.3 * k, r * 0.075, s * -1.4, H * 0.7, 0);
  }
  F.stroke(P, H, H * 0.12);
  // heart of the scroll: a bud
  flame(F, P[N][0], P[N][1], P[N][3] + s * 1.9, r * 0.36, r * 0.12, s * 1.7, H, H * 0.1);
  F.stroke([[x, y, r * 0.09], [x + r * 0.01, y, r * 0.09]], H, H * 0.25); // prettier-ignore
}
const flower = (F, x, y, r, n, H, a0 = 0, core = 0.24) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU, w = (r * 1.75) / n; // prettier-ignore
    F.stroke([[x + cos(a) * r * 0.25, y + sin(a) * r * 0.25, w * 0.55], [x + cos(a) * r * 0.62, y + sin(a) * r * 0.62, w], [x + cos(a) * r * 0.98, y + sin(a) * r * 0.98, w * 0.35]], H * 0.8); // prettier-ignore
  }
  F.stroke([[x, y, r * core], [x + 1e-3, y, r * core]], H, H * 0.3); // prettier-ignore
};
// ---- the patterns ----
// rows of blocks: w across, r rows, sh: shift of every other row; -> [distance to the joint in tiles, id, u and v inside the block]
const bond = (u, v, w, r, sh, wob = 0, s = 1) => {
  if (wob) {
    v += (value(u * 8, v * 4, 8, 4, s) - 0.5) * wob;
    u += (value(u * 4, v * 12, 4, 12, s + 5) - 0.5) * wob;
  }
  const j = floor(v * r), y = v * r - j, x0 = u * w + (j & 1 ? sh : 0), i = floor(x0), x = x0 - i, id = hash((((i % w) + w) % w) + 1, (((j % r) + r) % r) + 7, s); // prettier-ignore
  return [min(min(x, 1 - x) / w, min(y, 1 - y) / r), id, x, y, i, j];
};
const stones =
  (w, r, sh, joint, deep, rough, vary, wob, s, soft = 0.02) =>
  (u, v) => {
    const [d, id, x, y] = bond(u, v, w, r, sh, wob, s), n = fbm(u, v, 16, 16, 4, s + 40), c = ss(joint * 0.4, joint * 0.4 + soft, d - (n - 0.5) * wob * 0.6), t = hash((id * 9999) | 0, 5, s); // prettier-ignore
    return [
      deep * c + (n - 0.5) * rough + c * ((t - 0.5) * x + (id - 0.5) * y) * deep * 0.5,
      0.5 + (id - 0.5) * vary + (n - 0.5) * 0.3 * c,
      1 - c,
    ];
  };
const LIST = {
  flat: () => [0, 0.5, 1],
  // plaster as the float left it: soft waves, a few pits and hair cracks
  trowel: (u, v) => {
    const a = fbm(u, v, 3, 3, 4, 3), b = fbm(u, v, 24, 24, 3, 9), [d1, d2] = cells(u + (a - 0.5) * 0.3, v + (b - 0.5) * 0.1, 3, 21, 1), k = ss(0.035, 0.0, d2 - d1) * ss(0.45, 0.62, a); // prettier-ignore
    return [a * 0.02 + b * 0.004 - k * 0.004, 0.5 + (a - 0.5) * 0.5 + (b - 0.5) * 0.35 - k * 0.12, ss(0.62, 0.78, b)];
  },
  // thin old bricks, worn round, no two alike: 4 across a tile of 1.28 m, 16 courses to 1.04 m
  brick: (u, v) => {
    const [d, id, x, y] = bond(u, v, 4, 16, 0.5, 0.012, 11), n = fbm(u, v, 20, 24, 4, 12), n2 = fbm(u, v, 6, 6, 3, 13), gone = id > 0.93 ? 1 : 0; // prettier-ignore
    const c = ss(0.001, 0.0085, d - (n - 0.5) * 0.01) * (1 - 0.75 * gone);
    return [0.0085 * c + (n - 0.5) * 0.012 + (n2 - 0.5) * 0.01 + c * (id - 0.5) * 0.006, 0.47 + (id - 0.5) * 0.42 + (n - 0.5) * 0.35 - 0.12 * (1 - c), 1 - c]; // prettier-ignore
  },
  // laterite: big soft-edged blocks, eaten through with holes and worm channels of every size, crusts of iron between them
  pitted: (u, v) => {
    const [d, id, x, y] = bond(u, v, 4, 7, 0.5, 0.016, 31), n = fbm(u, v, 24, 24, 4, 32), w = fbm(u, v, 9, 9, 3, 35), q = u + (n - 0.5) * 0.045, r = v + (fbm(u, v, 24, 24, 3, 36) - 0.5) * 0.045; // prettier-ignore
    const [a, , ai] = cells(q, r, 26, 33, 1), [b, , bi] = cells(q, r, 62, 34, 1), worm = ss(0.045, 0.012, abs(fbm(q, r, 30, 30, 2, 37) - 0.5)) * ss(0.5, 0.62, w); // prettier-ignore
    const p = max(ss(0.44, 0.2, a / (0.35 + hash(ai, 3, 38))) * (hash(ai, 1, 38) > 0.55 ? 1 : 0), 0.7 * ss(0.4, 0.2, b) * (hash(bi, 2, 38) > 0.45 ? 1 : 0), 0.75 * worm); // prettier-ignore
    const c = ss(0.0, 0.017, d - (n - 0.5) * 0.014 - 0.001);
    return [0.012 * c - 0.006 * p + n * 0.012 + w * 0.01 + c * ((id - 0.5) * x + (hash(id * 9999, 2) - 0.5) * y) * 0.006, 0.52 + (id - 0.5) * 0.4 + (n - 0.5) * 0.5 + (w - 0.5) * 0.35 - p * 0.22, max((1 - c) * 0.9, p * 0.6)]; // prettier-ignore
  },
  // squared sandstone, courses of uneven height, joints as thin as a knife
  ashlar: (u, v) => {
    const R = [0, 0.14, 0.25, 0.4, 0.52, 0.69, 0.8, 1], j = R.findIndex((r, i) => v < R[i + 1]), y = (v - R[j]) / (R[j + 1] - R[j]), w = [3, 4, 3, 5, 3, 4, 4][j], x0 = u * w + hash(j, 3) * 0.9, i = floor(x0), x = x0 - i, id = hash(((i % w) + w) % w, j, 51), n = fbm(u, v, 14, 14, 5, 52), g = fbm(u, v, 5, 60, 2, 53), d = min(min(x, 1 - x) / w, min(y, 1 - y) * (R[j + 1] - R[j])), c = ss(0.0006, 0.005 + 0.008 * hash(id * 999, 1), d); // prettier-ignore
    return [
      0.006 * c + n * 0.012 + c * (id - 0.5) * 0.004 * (x - 0.5),
      0.5 + (id - 0.5) * 0.3 + (n - 0.5) * 0.45 + (g - 0.5) * 0.12,
      1 - c,
    ];
  },
  veins: (u, v) => {
    const w = fbm(u, v, 3, 3, 5, 61), x = fbm(u + w * 0.35, v + w * 0.5, 4, 4, 5, 62), a = 1 - ss(0, 0.045, abs(x - 0.5)), y = fbm(u - w * 0.4, v + 0.2 * w, 7, 7, 4, 64), b = 1 - ss(0, 0.02, abs(y - 0.5)); // prettier-ignore
    return [0, 0.54 - a * 0.16 * ss(0.3, 0.7, w) - b * 0.08 + (w - 0.5) * 0.14, 0];
  },
  terrazzo: (u, v) => {
    const [d1, d2, id] = cells(u, v, 34, 71, 1), r = hash(id, 1, 72), s = 0.12 + 0.3 * hash(id, 2, 72), c = ss(0, 0.08, d2 - d1 - 0.12) * ss(s + 0.12, s, d1 * 0.8); // prettier-ignore
    return [
      0,
      0.5 + c * (r < 0.25 ? -0.3 : r < 0.5 ? 0.22 : r < 0.75 ? -0.1 : 0.08) + (fbm(u, v, 40, 40, 2, 73) - 0.5) * 0.12,
      c * r,
    ];
  },
  // large paving stones, 6 rows of uneven slabs in 4.8 m
  slabs: stones(6, 8, 0.5, 0.0022, 0.0022, 0.002, 0.24, 0.002, 81, 0.0016),
  herring: (u, v) => {
    // brick paving in a herringbone, 8 half bricks across
    const n = 8, x = u * n, y = v * n, i = floor(x), j = floor(y), k = (((i - j) % 4) + 4) % 4, fx = x - i, fy = y - j; // prettier-ignore
    const [a, b, id] = k === 0 ? [fx, fy, hash(((i % n) + n) % n, j, 1)] : k === 1 ? [fx + 1, fy, hash((((i - 1) % n) + n) % n, j, 1)] : k === 2 ? [fy + 1, fx, hash(i, (((j - 1) % n) + n) % n, 2)] : [fy, fx, hash(i, j, 2)]; // prettier-ignore
    const m = fbm(u, v, 24, 24, 3, 91), d = min(min(a, 2 - a), min(b, 1 - b)) / n, c = ss(0.0015, 0.009, d - (m - 0.5) * 0.006); // prettier-ignore
    return [0.0055 * c + m * 0.006 + c * (id - 0.5) * 0.003 * a, 0.5 + (id - 0.5) * 0.36 + (m - 0.5) * 0.3, 1 - c];
  },
  setts: (u, v) => {
    const [d, id, x, y] = bond(u, v, 9, 14, 0.5, 0.012, 101), m = fbm(u, v, 30, 30, 3, 102), r = clamp(1 - hypot(max(0, abs(x - 0.5) * 2 - 0.55), max(0, abs(y - 0.5) * 2 - 0.5)) / 0.55), c = sqrt(r); // prettier-ignore
    return [0.013 * c + m * 0.005, 0.5 + (id - 0.5) * 0.4 + (m - 0.5) * 0.3, 1 - ss(0.12, 0.4, c) * (d > 0 ? 1 : 0)];
  },
  square: (u, v) => stones(8, 8, 0, 0.0025, 0.0025, 0.0012, 0.22, 0, 111, 0.002)(u, v),
  gravel: (u, v) => {
    const [d1, d2, id] = cells(u, v, 30, 121, 1), [e1, , ie] = cells(u + 0.31, v + 0.17, 64, 122, 1), a = ss(0, 0.5, d2 - d1), n = fbm(u, v, 6, 6, 3, 123); // prettier-ignore
    return [
      0.012 * sqrt(a) * (0.5 + 0.5 * hash(id, 4)) + 0.004 * (1 - e1),
      0.36 + 0.4 * hash(id, 3) * a + 0.12 * hash(ie, 3) + (n - 0.5) * 0.2,
      1 - a,
    ];
  },
  grass: (u, v) => {
    // fine blades in tufts, seen from above: those of a tuft bend the same way, more or less, and each rises towards its tip out of the dark
    const n = fbm(u, v, 9, 9, 3, 137), lie = fbm(u, v, 7, 7, 2, 138) * TAU * 2.5; // prettier-ignore
    let h = 0, t = 0.12; // prettier-ignore
    for (let k = 0; k < 5; k++) {
      const p = 31 + k * 5, x = u * p, y = v * p, i0 = floor(x), j0 = floor(y); // prettier-ignore
      for (let j = j0 - 1; j < j0 + 2; j++)
        for (let i = i0 - 1; i < i0 + 2; i++) {
          const I = ((i % p) + p) % p, J = ((j % p) + p) % p, X = x - i - hash(I, J, 133 + k), Y = y - j - hash(I, J, 136 + k); // prettier-ignore
          if (X * X + Y * Y > 0.42) continue;
          const a = lie + (hash(I, J, 130 + k) - 0.5) * 3.4, c = cos(a), s = sin(a), l = (X * c + Y * s) / 1.25 + 0.5; // prettier-ignore
          if (l < 0 || l > 1) continue;
          const id = hash(I, J, 139 + k), w = 0.095 * (1 - 0.8 * l * l), b = 1 - abs(Y * c - X * s + (l - 0.5) ** 2 * (id - 0.5) * 0.9) / w, q = min(1, b * 1.6) * (0.2 + 0.8 * l) * (0.5 + 0.5 * id); // prettier-ignore
          if (b > 0 && q > h) ((h = q), (t = 0.2 + 0.42 * l * (0.55 + 0.45 * id) + 0.08 * b));
        }
    }
    return [h * 0.0085 + n * 0.012, t + (n - 0.5) * 0.2, id2(u, v)];
  },
  rock: (u, v) => {
    // limestone: beds and cracks, runnels cut by rain
    const w = fbm(u, v, 3, 3, 4, 141), n = fbm(u + w * 0.2, v + w * 0.1, 5, 9, 6, 142), [d1, d2, id] = cells(u + (n - 0.5) * 0.25, v + (w - 0.5) * 0.3, 5, 143, 1), k = ss(0.07, 0, d2 - d1), r = abs(fbm(u + w * 0.1, v, 22, 3, 3, 144) - 0.5) * 2, f = fbm(u, v, 40, 40, 3, 145); // prettier-ignore
    return [
      0.05 * n + 0.018 * hash(id, 7) * (d2 - d1) - 0.016 * k + 0.014 * r + 0.004 * f,
      0.28 + 0.5 * n + 0.12 * r - 0.25 * k + (f - 0.5) * 0.25,
      k,
    ];
  },
  // ---- roofs: v runs up the slope ----
  'flat tile': (u, v) => {
    const w = 8, r = 8, y0 = v * r, j = floor(y0), y = y0 - j, x0 = u * w + (j & 1 ? 0.5 : 0), i = floor(x0), x = x0 - i, id = hash(((i % w) + w) % w, ((j % r) + r) % r, 151), n = fbm(u, v, 24, 24, 2, 152), e = min(x, 1 - x), lip = ss(0, 0.07, y), g = ss(0.015, 0.06, e); // prettier-ignore
    return [
      (0.011 * (1 - y) + 0.004) * lip * g + (id - 0.5) * 0.007 * (x - 0.5) + 0.003 * n,
      0.52 + (id - 0.5) * 0.3 - 0.42 * ss(0.74, 1, y) + 0.1 * ss(0.16, 0.05, y) + (n - 0.5) * 0.16, // in the shade of the course above; thin glaze on the lip
      1 - lip * g,
    ];
  },
  scallop: (u, v) => {
    // tails cut round, each row over the gaps of the one below
    const w = 8, r = 10; // prettier-ignore
    let h = 0, t = 0.2, m = 1; // prettier-ignore
    for (let k = 0; k < 2; k++) {
      const j = floor(v * r) + k,
        y = v * r - j + 1,
        x0 = u * w + (((j % 2) + 2) % 2 ? 0.5 : 0),
        i = floor(x0),
        x = x0 - i - 0.5,
        c = 0.52 - 0.5 * sqrt(max(0, 1 - 4 * x * x * 0.98)); // y from the lowest point of the tail
      if (y > c && y < 2) {
        // how far inside its outline and from the joint at its side, as a share of the picture. The outline is three dots wide, or it is a comb
        const f = (y - c) / hypot(r, (1.96 * x * w) / sqrt(max(0.02, 1 - 3.92 * x * x))), side = y > 0.52 ? ((0.5 - abs(x)) * 1.7) / w : 1, d = min(f, side), id = hash((((i % w) + w) % w) + 3, ((j % r) + r) % r, 161), e = ss(0, 0.009, d), on = ss(0, 0.006, f); // prettier-ignore
        h += (0.01 * (2 - y) * 0.6 * e + 0.004 * e - h) * on;
        t += (0.5 + (id - 0.5) * 0.4 - 0.25 * ss(0.75, 1.1, y) - t) * on;
        m += (1 - ss(0.003, 0.01, d) - m) * on;
      }
    }
    return [h, t, m];
  },
  barrel: (u, v) => {
    const w = 8, r = 7, x = fr(u * w), i = floor(u * w), y = fr(v * r), j = floor(v * r), id = hash(i, j, 171), s = x < 0.56 ? sin((x / 0.56) * PI) : -0.35 * sin(((x - 0.56) / 0.44) * PI), lip = ss(0, 0.08, y), n = fbm(u, v, 24, 24, 3, 172); // prettier-ignore
    return [
      0.03 * s + 0.006 * (1 - y) * lip + n * 0.004,
      0.46 + 0.16 * s + (id - 0.5) * 0.32 * (x < 0.56 ? 1 : 0.6) + (n - 0.5) * 0.25 - 0.14 * (1 - lip),
      s < -0.25 ? 0.8 : 1 - lip,
    ];
  },
  shingle: (u, v) => {
    const r = 9, y0 = v * r, j = floor(y0), y = y0 - j, w = 11 + (j % 3) * 2, x0 = u * w + hash(j, 9), i = floor(x0), x = x0 - i, id = hash(((i % w) + w) % w, j, 181), g = fbm(u, v, 90, 6, 3, 182), low = 0.12 * hash(id * 9999, 2), lip = ss(low, low + 0.05, y), e = ss(0.02, 0.07, min(x, 1 - x)); // prettier-ignore
    return [
      (0.013 * (1 - y) + 0.003) * lip * e + g * 0.004 + (id - 0.5) * 0.008 * x,
      0.46 + (id - 0.5) * 0.5 + (g - 0.5) * 0.5 - 0.16 * ss(0.7, 1, y),
      1 - lip * e,
    ];
  },
  ripple: (u, v) => {
    // corrugated sheet, 16 waves to the tile, two sheets with their nails
    const s = sin(u * 16 * TAU), n = fbm(u, v, 4, 5, 4, 191), lap = ss(0.004, 0, abs(fr(v * 1) - 0.5)) * 0.6, nail = (fr(v * 2 + 0.1) - 0.5) ** 2 * 900 + (fr(u * 8 - 0.06) - 0.5) ** 2 * 60 < 0.12 ? 1 : 0; // prettier-ignore
    return [0.0085 * s, 0.5 + 0.07 * s + (n - 0.5) * 0.3 - lap * 0.4 - nail * 0.18, clamp(ss(0.52, 0.75, n) + nail)];
  },
  straw: (u, v) => {
    const w = fbm(u, v, 4, 4, 3, 201), a = value((u + w * 0.05) * 90, v * 7, 90, 7, 202), b = value((u - w * 0.07) * 60, v * 5, 60, 5, 203), r = fr(v * 5 + (value(u * 24, 0, 24, 1, 204) - 0.5) * 0.35); // prettier-ignore
    return [
      0.012 * a + 0.012 * b + 0.02 * (1 - r) * ss(0, 0.06, r),
      0.26 + 0.26 * a + 0.22 * b + 0.12 * (1 - r) + (w - 0.5) * 0.3,
      a,
    ];
  },
  // ---- ornament ----
  // gold leaf: small rosettes pressed into lacquer, the squares of the leaf just to be seen
  pressed: (u, v) => {
    const x = fr(u * 4 + (floor(v * 4) & 1) * 0.5) - 0.5, y = fr(v * 4) - 0.5, r = hypot(x, y), p = 0.34 + 0.08 * cos(atan2(y, x) * 8), h = ss(p + 0.05, p - 0.12, r) * (0.6 + 0.4 * ss(0.12, 0.06, r)), n = fbm(u, v, 6, 6, 4, 211); // prettier-ignore
    return [0.022 * h + 0.012 * n, 0.4 + 0.2 * h + (n - 0.5) * 0.3, h];
  },
  petal: (u, v) => {
    // two petals of the front row to a tile, the tips of the back row between them
    const one = (f, y) => {
      const w = 0.5 * min(1, sqrt(max(1.12 * (1 - y), 0)) * (0.84 + 0.3 * y)); // straight sides, shoulders, a tip
      return w - abs(f);
    };
    const x = fr(u * 2) - 0.5, d = one(x, v / 0.96), b = one(fr(u * 2 + 0.5) - 0.5, (v + 0.02) / 0.98), rib = ss(0.02, 0, abs(x)) * ss(0.9, 0.3, v), in_ = ss(0.05, 0.075, d); // prettier-ignore
    const front = [
        0.1 * sqrt(clamp(d * 3)) * (0.5 + 0.5 * v) + 0.012 * in_ - 0.01 * rib,
        0.42 + 0.22 * ss(0, 0.12, d) - 0.12 * ss(0.05, 0.03, abs(d - 0.06)) + 0.08 * v,
        1,
      ],
      back = [0.03 * sqrt(clamp(b * 3)) - 0.01, 0.2 + 0.16 * ss(0, 0.1, b), 0.6],
      p = ss(0, 0.012, d), q = ss(0, 0.012, b); // prettier-ignore
    return [-0.04, 0.08, 0].map((z, i) => (z + (back[i] - z) * q) * (1 - p) + front[i] * p); // soft outlines, as in `scallop`
  },
  scales: (u, v) => {
    const w = 8, r = 12; // prettier-ignore
    let h = 0, t = 0.2, m = 1; // prettier-ignore
    for (let k = 0; k < 2; k++) {
      const j = floor(v * r) + k, y = v * r - j + 1, x = fr(u * w + (((j % 2) + 2) % 2 ? 0.5 : 0)) - 0.5, c = abs(x) ** 1.5 * 2.2; // prettier-ignore
      if (y > c && y < 2) {
        const f = (y - c) / hypot(r, 3.3 * sqrt(abs(x)) * w),
          on = ss(0, 0.006, f),
          e = ss(0.003, 0.013, f); // soft as in `scallop`; domed, for a keel in the middle of each made strips of flat faces all along a body
        h += (0.03 * e * (1 - y * 0.4) + 0.011 * (1 - 4 * x * x) - h) * on;
        t += (0.4 + 0.25 * e - 0.15 * ss(0.6, 1.2, y) - t) * on;
        m += (1 - ss(0.006, 0.011, f) - m) * on;
      }
    }
    return [h, t, m];
  },
  // broken cups and plates, some with a stroke of blue
  shards: (u, v) => {
    const [d1, d2, id, cx, cy] = cells(u, v, 16, 221, 0.9), r = hash(id, 1, 222), q = hash(id, 2, 222), c = ss(0.03, 0.1, d2 - d1); // prettier-ignore
    return [c * (0.006 + 0.05 * ((r - 0.5) * cx + (q - 0.5) * cy) - 0.01 * (cx * cx + cy * cy)), 0.5 + (r - 0.5) * 0.34, 1 - c];
  },
  mirrors: (u, v) => {
    // diamonds of glass between beads
    const x = (u + v) * 6, y = (u - v) * 6, i = floor(x), j = floor(y), a = min(fr(x), 1 - fr(x)), b = min(fr(y), 1 - fr(y)), k = (((i + j) % 12) + 12) % 12, l = (((i - j) % 12) + 12) % 12, r = hash(k, l, 231), q = hash(k, l, 232), c = ss(0.07, 0.12, min(a, b)); // prettier-ignore
    return [c * ((r - 0.5) * 0.09 * fr(x) + (q - 0.5) * 0.09 * fr(y)) + (1 - c) * 0.012, 0.5 + (r - 0.5) * 0.5 * c, 1 - c];
  },
  mural: (u, v) => {
    // rows of pavilions, trees and people in thin old colours
    const row = floor(v * 3), y = fr(v * 3), x = u * 9, i = floor(x), f = fr(x) - 0.5, id = hash(i, row, 241), n = fbm(u, v, 20, 20, 3, 242), c = fbm(u, v, 60, 60, 2, 243); // prettier-ignore
    let t = 0.42 + (n - 0.5) * 0.4;
    if (id > 0.55) {
      const wall = 0.34, k = clamp((y - wall) / 0.5), w = 0.36 * (1 - k) ** 1.4 + 0.04 * (1 - fr(k * 3)); // prettier-ignore
      if (y < wall && abs(f) < 0.26) t = abs(f) < 0.07 && y < 0.24 ? 0.12 : 0.78;
      else if (y >= wall && y < 0.86 && abs(f) < w) t = fr(k * 3) < 0.12 ? 0.85 : 0.2;
    } else if (hypot(f / 0.46, (y - 0.55) / 0.34) < 0.75 + c * 0.45) t = 0.12 + c * 0.32;
    const p = fr(u * 46) - 0.5, z = hash(floor(u * 46), row, 244); // prettier-ignore
    if (z > 0.55 && y < 0.2 && abs(p) < 0.3 * (1.1 - y * 4)) t = z > 0.8 ? 0.8 : 0.3;
    if (y > 0.96) t = 0.8;
    return [0, t + (c - 0.5) * 0.25, ss(0.6, 0.75, n)];
  },
  // ---- wood ----
  planks: (u, v) => {
    const w = 10, i = floor(u * w), x = fr(u * w), o = hash(i, 1, 251), y = fr(v + o), j = y < 0.5 ? 0 : 1, id = hash(i, j, 252), y1 = y - j * 0.5; // prettier-ignore
    // in metres on the board: a knot in every third one, with the grain parting round it, and two nails at each end
    const kx = (x - 0.3 - 0.4 * hash(i, j, 255)) * 0.16, ky = (y1 - 0.1 - 0.3 * hash(i, j, 256)) * 3.2, has = hash(i, j, 257) < 0.36 ? 1 : 0, d = hypot(kx, ky * 0.55), part = has * exp(-((d / 0.035) ** 2)); // prettier-ignore
    const nail = min(hypot((abs(x - 0.5) - 0.26) * 0.16, (y1 - 0.011) * 3.2), hypot((abs(x - 0.5) - 0.26) * 0.16, (y1 - 0.489) * 3.2)), n = ss(0.0075, 0.004, nail); // prettier-ignore
    const g = fbm(u + (kx > 0 ? -1 : 1) * part * 0.011, v + id, 70, 3, 4, 253), k = fbm(u, v, 20, 2, 3, 254), e = min(min(x, 1 - x) / w, min(y1, 0.5 - y1) * 1.4), c = ss(0.0008, 0.004, e), heart = has * ss(0.016, 0.007, d + (g - 0.5) * 0.006); // prettier-ignore
    return [
      0.005 * c + 0.004 * g + 0.004 * (id - 0.5) * x - 0.0025 * n + 0.0015 * heart,
      0.48 + (id - 0.5) * 0.36 + (g - 0.5) * 0.5 + (k - 0.5) * 0.3 - 0.34 * heart - 0.1 * part - 0.4 * n,
      1 - c,
    ];
  },
  weave: (u, v) => {
    const n = 16, x = u * n, y = v * n, i = floor(x), j = floor(y), over = (i + j) & 1, fx = fr(x) - 0.5, fy = fr(y) - 0.5, id = over ? hash(i, 3) : hash(j, 4), a = over ? fx : fy, b = over ? fy : fx; // prettier-ignore
    return [
      0.02 * (1 - 4 * a * a) * 0.5 + 0.016 * cos(b * PI),
      0.4 + 0.16 * (1 - 4 * a * a) * cos(b * PI * 0.9) + (id - 0.5) * 0.3,
      abs(a) > 0.44 ? 1 : 0,
    ];
  },
};
const id2 = (u, v) => fbm(u, v, 12, 12, 2, 139);
// patterns drawn stroke by stroke
const DRAWN = {
  kanok(F) {
    F.t.fill(0.14);
    // a creeper that winds left and right as it climbs
    scroll(F, 0.27, 0.27, 0.235, -2.4, 1, 0.045);
    scroll(F, 0.77, 0.73, 0.235, 0.74, -1, 0.045);
    scroll(F, 0.77, 0.23, 0.17, 2.2, -1, 0.04, 1.25);
    scroll(F, 0.27, 0.77, 0.17, 0.9, 1, 0.04, 1.25);
    for (const [x, y, a, l, w, c] of [[0.5, 0.5, 1.57, 0.2, 0.034, 0.7], [0.5, 0.5, -1.57, 0.2, 0.034, 0.7], [0.0, 0.02, 1.57, 0.2, 0.034, -0.7], [0.0, 0.02, -1.57, 0.18, 0.034, -0.7], [0.5, 0.5, 0.1, 0.12, 0.022, 0.9], [0.5, 0.5, 3.24, 0.12, 0.022, 0.9], [0, 0.02, 0.1, 0.12, 0.022, 0.9], [0, 0.02, 3.24, 0.12, 0.022, 0.9]]) flame(F, x, y, a, l, w, c, 0.034); // prettier-ignore
    // small flames fill what is left of the ground, as a carver would
    for (let i = 0, n = 0; i < 900 && n < 90; i++) {
      const x = hash(i, 1, 321), y = hash(i, 2, 321), N = F.n, r = 0.036, free = [0, 1, 2, 3, 4, 5, 6, 7].every((k) => !F.m[((((y + r * sin(k * 0.785)) * N) | 0) + N) % N * N + ((((x + r * cos(k * 0.785)) * N) | 0) + N) % N]) && !F.m[((y * N) | 0) * N + ((x * N) | 0)]; // prettier-ignore
      if (!free) continue;
      const a = hash(i, 3, 321) * TAU;
      flame(F, x - cos(a) * 0.03, y - sin(a) * 0.03, a, 0.075, 0.017, hash(i, 4, 321) > 0.5 ? 1.1 : -1.1, 0.026);
      n++;
    }
  },
  diaper(F) {
    // flowers in a lattice of diamonds
    F.t.fill(0.5);
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) flower(F, x, y, 0.13, 8, 0.02, PI / 8); // prettier-ignore
    for (const [x, y] of [[0.75, 0.25], [0.25, 0.75]]) for (let i = 0; i < 4; i++) flame(F, x + cos((i * PI) / 2) * 0.02, y + sin((i * PI) / 2) * 0.02, (i * PI) / 2, 0.11, 0.024, 0, 0.02); // prettier-ignore
    for (const [a, b] of [[[0, 0.5], [0.5, 0]], [[0.5, 0], [1, 0.5]], [[1, 0.5], [0.5, 1]], [[0.5, 1], [0, 0.5]]]) F.stroke([[...a, 0.008], [...b, 0.008]], 0.01); // prettier-ignore
    for (const [x, y] of [[0, 0.5], [0.5, 0]]) flower(F, x, y, 0.05, 6, 0.018); // prettier-ignore
  },
  flowers(F) {
    // stucco of the north: open blossoms among curling leaves and clouds
    F.t.fill(0.3);
    scroll(F, 0.5, 0.5, 0.2, 0.4, 1, 0.05, 1.1);
    scroll(F, 0.02, 0.02, 0.17, 3.5, -1, 0.05, 1.1);
    flower(F, 0.26, 0.24, 0.13, 7, 0.07, 0.2, 0.3);
    flower(F, 0.78, 0.8, 0.12, 6, 0.07, 0.6, 0.3);
    flower(F, 0.8, 0.26, 0.085, 6, 0.06, 0.1, 0.3);
    flower(F, 0.24, 0.76, 0.095, 8, 0.06, 0.3, 0.3);
    for (const [x, y, a, c] of [[0.42, 0.12, 0.3, 1], [0.62, 0.16, 2.2, -1], [0.5, 0.88, 5.2, 1], [0.66, 0.72, 4, -1], [0.1, 0.42, 1.2, 1], [0.93, 0.5, 1.9, -1], [0.92, 0.12, 0.2, 1], [0.38, 0.72, 0.8, -1], [0.12, 0.6, 2.4, 1]]) flame(F, x, y, a, 0.17, 0.045, c * 1.6, 0.05); // prettier-ignore
  },
  khmer(F) {
    // bands: a frieze of rosettes between beads, foliage hanging under it, a row of petals
    F.t.fill(0.3);
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) / 4;
      flower(F, x, 0.86, 0.085, 8, 0.05, 0.2 * i, 0.3);
      F.stroke([[x + 0.125, 0.79, 0.014], [x + 0.125, 0.93, 0.014]], 0.03); // prettier-ignore
      scroll(F, x, 0.55, 0.1, i & 1 ? 2.4 : 0.7, i & 1 ? -1 : 1, 0.05, 1.2);
      flame(F, x + 0.125, 0.68, -PI / 2, 0.24, 0.03, 0.15, 0.04);
      F.stroke([[x, 0.12, 0.085], [x, 0.24, 0.075], [x, 0.31, 0.03], [x, 0.345, 0.004]], 0.05); // prettier-ignore
      F.stroke([[x + 0.125, 0.12, 0.04], [x + 0.125, 0.3, 0.02], [x + 0.125, 0.35, 0.003]], 0.025); // prettier-ignore
    }
    for (const y of [0.985, 0.755, 0.41, 0.385, 0.03]) F.stroke([[-0.02, y, 0.011], [1.02, y, 0.011]], 0.035); // prettier-ignore
    for (let i = 0; i < 24; i++) F.stroke([[(i + 0.5) / 24, 0.732, 0.014], [(i + 0.5) / 24 + 1e-3, 0.732, 0.014]], 0.03); // prettier-ignore
    // worn by a thousand years of rain
    const { n, h, t } = F; // prettier-ignore
    for (let j = 0, k = 0; j < n; j++)
      for (let i = 0; i < n; i++, k++) {
        const w = fbm(i / n, j / n, 9, 9, 4, 301);
        h[k] = h[k] * (0.45 + 0.75 * w) + w * 0.03;
        t[k] = 0.18 + 0.75 * t[k] + (w - 0.5) * 0.4;
      }
  },
  leaves(F) {
    F.t.fill(0.12);
    for (let i = 0; i < 900; i++) {
      const x = hash(i, 1, 311), y = hash(i, 2, 311), a = hash(i, 3, 311) * TAU, l = 0.045 + 0.03 * hash(i, 4, 311), d = i / 900; // prettier-ignore
      F.stroke([[x, y, 0.004], [x + cos(a) * l * 0.5, y + sin(a) * l * 0.5, l * 0.3], [x + cos(a) * l, y + sin(a) * l, 0.002]], 0.016, 0.02 * d, (hash(i, 5) - 0.5) * 0.3 + 0.2 * d - 0.15); // prettier-ignore
    }
  },
};
// one after another on the same three tables: new ones for each were up to sixty megabytes that waited to be cleaned away
let field = null;
/** one pattern as bytes, n x n x 4 */
export function relief(name, n) {
  const F = (field = field?.n === n ? field : new Field(n)).clean();
  if (DRAWN[name]) DRAWN[name](F);
  else if (LIST[name]) F.each(LIST[name]);
  else throw new Error('no relief ' + name);
  return F.bytes();
}
