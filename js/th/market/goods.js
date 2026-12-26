// What Thai markets sell: fruit, greens, fish, pastes, eggs, flowers, sweets, each in its basket, tray, bowl or sack.
//   good(g, name, R, seed)          the thing itself, heaped within R metres round 0, 0, 0
//   lot(g, name, R, seed)           the same in what it is sold in; drawn once for each seed (0..2) and level, then only copied
//   THEMES                          which things lie side by side on one stall
// Close by every fruit is a body of its own with a smooth skin; from some metres off fewer and larger ones; from afar a dab of colour.
import { Shape } from '../kit/mesh.js';
import { dice } from '../kit/ruins.js';
const { sin, cos, PI, sqrt, max, min, round, floor, abs } = Math;
// ---- colours ----
const part = (c, k) => (c >> k) & 255;
export const shade = (c, k) => [16, 8, 0].reduce((o, s) => o | (max(0, min(255, round(part(c, s) * k))) << s), 0);
const vary = (c, r, k = 0.16) => shade(c, 1 - k / 2 + k * r());
// ---- small bodies ----
/** a round thing seen from above: the upper two thirds of an ellipsoid with its middle at x, y, z; n sides, m rings */
export function pip(g, x, y, z, a, b = a, c = a, n = 7, m = 3, low = -0.55) {
  let before = 0;
  for (let j = 0; j < m; j++) {
    const t = low + ((PI / 2 - low) * j) / m, k = cos(t), s = sin(t), base = g.n; // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const q = (i / n) * 2 * PI, u = cos(q) * k, w = sin(q) * k; // prettier-ignore
      g.v(
        [x + u * a, y + s * b, z + w * c],
        [u / a, s / b, w / c],
        q * a,
        s * b,
        undefined,
        0.62 + 0.38 * max(0, (s + 0.4) / 1.4),
      );
    }
    if (j) for (let i = 0; i < n; i++) (g.face(before + i, base + i + 1, before + i + 1), g.face(before + i, base + i, base + i + 1)); // prettier-ignore
    before = base;
  }
  const top = g.v([x, y + b, z], [0, 1, 0], 0, b);
  for (let i = 0; i < n; i++) g.face(before + i, top, before + i + 1);
  return g;
}
/** a leaf from its stalk at 0, 0, 0 out along +z, l long and w wide, that bends by `droop` and is folded along its middle */
export function leaf(g, l, w, { droop = 0.3, fold = 0.25, wave = 0 } = {}) {
  const P = [[0, 0.06], [0.3, 0.8], [0.62, 1], [0.86, 0.6], [1, 0]], o = { E: false }; // prettier-ignore
  for (const s of [1, -1])
    for (let i = 0; i + 1 < P.length; i++) {
      const [[a, p], [b, q]] = [P[i], P[i + 1]],
        Y = (t) => -droop * l * t * t,
        e = (t, k, i) => [(s * k * w) / 2, Y(t) + fold * k * w * 0.5 + wave * w * (i % 2 ? 1 : -1), t * l],
        A = [0, Y(a), a * l], B = [0, Y(b), b * l], C = e(b, q, i + 1), D = e(a, p, i); // prettier-ignore
      q ? (s > 0 ? g.quad(A, D, C, B, o) : g.quad(D, A, B, C, o)) : s > 0 ? g.tri(A, D, B, o) : g.tri(D, A, B, o);
    }
  return g;
}
/** a thin pod or a chilli from 0, 0, 0 along +z, bent sideways */
export function pod(g, l, r, bend = 0.15, up = 0) {
  return g.tube([[0, 0, 0, r * 0.7], [bend * l * 0.35, r * 0.4 + up * l * 0.3, l * 0.45, r], [bend * l, up * l, l, 0]], 3, { caps: false }); // prettier-ignore
}
/** a fruit with ribs or stripes: colours take turns round it */
export function gourd(g, a, b, n, colours, rib = 0, mat = 'glaze') {
  const m = 5;
  for (let i = 0; i < n; i++) {
    g.ink(mat, colours[i % colours.length], { age: 0.05 });
    const at = (u, j) => {
      const q = ((i + u) / n) * 2 * PI, t = -0.75 + ((PI / 2 + 0.75) * j) / m, k = cos(t) * (1 - rib * abs(u - 0.5) * 2), s = sin(t) * (1 - rib * 0.6 * max(0, sin(t)) ** 6); // prettier-ignore
      return [[cos(q) * k * a, s * b + b * 0.68, sin(q) * k * a], [cos(q) * cos(t), sin(t) * (a / b), sin(q) * cos(t)]]; // prettier-ignore
    };
    for (let j = 0; j < m; j++) {
      const [A, B, C, D] = [at(1, j), at(0, j), at(0, j + 1), at(1, j + 1)];
      g.quad(A[0], B[0], C[0], D[0], { N: [A[1], B[1], C[1], D[1]], U: [[0, 0], [1, 0], [1, 1], [0, 1]], E: false }); // prettier-ignore
    }
  }
  return g;
}
/** a fish l long that lies on its side along +z, its back to the right; bent: how far the head is folded down, as short mackerel are in their baskets */
export function fish(g, l, { h = 0.3, back = 0x4a6670, belly = 0xd4d8d6, bent = 0, flat = 0.45 } = {}) {
  const S = [[0, 0.1], [0.14, 0.72], [0.36, 1], [0.6, 0.78], [0.84, 0.2]], T = (h * l) / 2, n = g.close ? 3 : 1, first = PI / 2.3; // prettier-ignore
  const C = S.map(([t]) => [t < 0.3 ? -bent * l * (0.3 - t) * 1.5 : 0, 0, t * l + (t < 0.3 ? bent * l * (0.3 - t) * 0.5 : 0)]);
  for (const [from, to, c] of [
    [0, first, back],
    [first, PI, belly],
  ]) {
    g.ink('glaze', c, { age: 0 });
    const p = (i, q) => { const a = from + ((to - from) * q) / n, R = S[i][1] * T; return [[C[i][0] + cos(a) * R, sin(a) * R * flat + 0.004, C[i][2]], [cos(a), sin(a) / flat, 0]]; }; // prettier-ignore
    for (let i = 0; i + 1 < S.length; i++)
      for (let k = 0; k < n; k++) {
        const [A, B, D, E] = [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)];
        g.quad(B[0], A[0], E[0], D[0], { N: [B[1], A[1], E[1], D[1]], U: [[0, 0], [1, 0], [1, 1], [0, 1]], E: false }); // prettier-ignore
      }
  }
  g.ink('glaze', shade(back, 1.15)).tri([0, 0.006, l * 0.8], [-T * 0.75, 0.004, l], [T * 0.75, 0.004, l], { E: false });
  if (g.close)
    g.ink('plain', 0x15181a).ball(C[1][0] + T * 0.2, T * flat * 0.62, C[1][2] - l * 0.03, l * 0.018, l * 0.008, l * 0.018, 5);
  return g;
}
// places on a heap: n of them within R, h high in the middle: f(x, y, z, turn, i)
export function heap(r, R, n, h, f) {
  for (let i = 0; i < n; i++) {
    const q = sqrt((i + 0.4) / n), a = i * 2.39996 + r() * 0.35, d = q * R * (0.96 + 0.08 * r()); // prettier-ignore
    f(cos(a) * d, h * (1 - q ** 2) * (0.92 + 0.16 * r()), sin(a) * d, (a * 180) / PI, i);
  }
}
// ---- round fruit: s: radius, c: colours (each fruit is one of them, a little lighter or darker), b: height against width, and what else it has ----
const ROUND = {
  orange: { s: 0.036, c: [0xe88418, 0xe07810, 0xd9921c], dot: 0x4a6a24 },
  lime: { s: 0.02, c: [0x5a8a24, 0x6a9a2c, 0x7fa638] },
  mangosteen: { s: 0.029, c: [0x3a1a26, 0x4a1e2c, 0x32161f], b: 0.9, crown: 0x7a8f4a },
  rambutan: { s: 0.025, c: [0xb82a1e, 0xc83a24, 0xa8261e], b: 1.05, hair: 0x9aa038 },
  tomato: { s: 0.027, c: [0xc8301c, 0xd2401e, 0xd86a2a], b: 0.86, crown: 0x4a7a2a },
  apple: { s: 0.036, c: [0xb0221e, 0xc03a2a, 0xa81c22], b: 0.92, dot: 0x4a3020 },
  guava: { s: 0.045, c: [0xa8c060, 0xb4c86c, 0x9ab84e], b: 0.95, dot: 0x6a7a3a, mat: 'plain' },
  longan: { s: 0.014, c: [0xa8843e, 0xb08c46, 0x9a7838], mat: 'plain' },
  lychee: { s: 0.018, c: [0xb8383a, 0xc84a40, 0xa83036], mat: 'plain' },
  onion: { s: 0.024, c: [0x8a3a4a, 0x9a4656, 0x7a3242], b: 0.9, dot: 0xb89a6a },
  shallot: { s: 0.014, c: [0x7e3244, 0x8e4252, 0x6e2a3a], b: 1.1 },
  garlic: { s: 0.02, c: [0xe8e2d4, 0xded6c6, 0xf0ebe0], b: 0.85, dot: 0xb8a888, mat: 'plain' },
  potato: { s: 0.032, c: [0xb8935a, 0xa88450, 0xc4a068], b: 0.75, mat: 'plain' },
  eggplant: { s: 0.021, c: [0x8aa858, 0xa6bc78, 0xc8d4a4], b: 0.9, crown: 0x4a7030 },
  whiteEgg: { s: 0.025, c: [0xe6e4da, 0xdfe6e0, 0xecebe4], b: 1.15, mat: 'plain' },
  marigold: { s: 0.024, c: [0xe88a08, 0xf0a010, 0xe07404], b: 0.7, mat: 'plain' },
  jasmine: { s: 0.008, c: [0xf2f0e4, 0xe8ead8], b: 1.2, mat: 'plain' },
  cockles: { s: 0.02, c: [0xb8a888, 0xa89878, 0x8a7a62], b: 0.7, mat: 'plain' },
  pancake: { s: 0.022, c: [0xe8d8a8, 0xdcc080, 0xc89850], b: 0.6 },
  ball: { s: 0.017, c: [0xc89a5a, 0xb88648, 0xd6ac70] },
  dumpling: { s: 0.026, c: [0xf0eadc, 0xe6dfd0], b: 0.7 },
  sweets: { s: 0.014, c: [0xe8508a, 0x58b060, 0xf0c838, 0xe8e4d8, 0x8a5ac0], b: 0.8 },
};
function rounds(g, k, R, r) {
  const q = ROUND[k], b = q.b ?? 1, mat = q.mat || 'glaze', most = g.close ? 58 : 13; // prettier-ignore
  let s = q.s, n = max(1, floor(1.05 * (R / s) ** 2)); // prettier-ignore
  if (n > most) ((s *= sqrt(n / most) * (g.close ? 1 : 0.92)), (n = most)); // from further off: fewer, larger
  const real = g.close && s < q.s * 1.35, h = R * 0.55, two = { E: false }; // prettier-ignore
  // what lies below shows between the fruit only as shade
  g.ink('plain', shade(q.c[0], 0.6)).round([[R * 0.95, 0], [R * 0.76, h * 0.36], [R * 0.4, h * 0.74], [0, h * 0.86]], 9); // prettier-ignore
  heap(r, R - s * 0.6, n, h, (x, y, z, a, i) => {
    const m = y + s * 0.35, Y = m + s * b; // prettier-ignore
    g.ink(mat, vary(q.c[floor(r() * q.c.length)], r), { age: 0.05 });
    pip(g, x, m, z, s, s * b, s, g.close ? 7 : 5, g.close && s > 0.03 ? 3 : 2);
    if (!real) return;
    if (q.dot) g.ink('plain', q.dot).tri([x - s * 0.16, Y + 0.0008, z + s * 0.1], [x + s * 0.16, Y + 0.0008, z + s * 0.1], [x, Y + 0.0008, z - s * 0.18], two); // prettier-ignore
    if (q.crown) for (let e = 0; e < 4; e++) g.ink('plain', vary(q.crown, r)).at(x, Y, z, a + e * 90, 1, (g) => g.tri([-s * 0.24, 0.001, 0], [s * 0.24, 0.001, 0], [0, -s * 0.1, s * 0.72], two)); // prettier-ignore
    if (q.hair)
      for (let e = 0; e < 7; e++) {
        const t = e * 0.9 + i, u = 0.3 + 0.55 * (e % 2), X = [cos(t) * cos(u), sin(u), sin(t) * cos(u)], w = s * 0.12, p = (f, d) => [x + X[0] * s * f - X[2] * d, m + X[1] * s * b * f, z + X[2] * s * f + X[0] * d]; // prettier-ignore
        g.ink('plain', e % 3 ? 0xc8482a : q.hair).tri(p(1, w), p(1, -w), p(1.5, 0), two);
      }
  });
}
// ---- makers of kinds: each gives f(g, R, r) ----
// bundles of greens that lie across each other, stalks to one side, tied with a band
const greens =
  (stalk, tone, { l = 1.7, w = 0.34, n = 13, white = 0, wave = 0 } = {}) =>
  (g, R, r) => {
    const k = g.close ? 3 : 2, m = g.close ? n : 5; // prettier-ignore
    for (let b = 0; b < k; b++)
      g.at((b - (k - 1) / 2) * R * 0.66, 0.02 + (b % 2) * 0.03, -R * 0.75, (r() - 0.5) * 24, 1, (g) => {
        for (let i = 0; i < m; i++) {
          const x = ((i % 5) - 2) * R * 0.07, y = 0.03 + floor(i / 5) * 0.022; // prettier-ignore
          g.ink('glaze', vary(white && i % 2 ? 0xe8ead0 : stalk, r), { age: 0.05 }).tube([[x, y, 0, R * 0.024], [x * 1.3, y + 0.012, R * l * 0.5, R * 0.018]], 3, { caps: false }); // prettier-ignore
          g.ink('plain', vary(tone, r, 0.3), { age: 0.05 });
          for (const t of g.close ? [0.34, 0.5] : [0.4])
          g.at(x * 1.2, y + 0.012, R * l * t, (r() - 0.5) * 64, 1, (g) => leaf(g.tilt(-14 * r() - 4).roll((r() - 0.5) * 70), R * l * (0.62 - t * 0.3), R * w, { droop: 0.2 + 0.4 * r(), wave })); // prettier-ignore
        }
        if (g.close) g.ink('plain', [0xd84a3a, 0x3a7ac0, 0xe8d060][b % 3]).tube([[-R * 0.19, 0.04, R * 0.22, 0.004], [0, 0.1, R * 0.22, 0.004], [R * 0.19, 0.04, R * 0.22, 0.004]], 3, { caps: false }); // prettier-ignore
      });
  };
// a heap of pods: chillies, beans, roots
const pods =
  (cs, l, w, n, bend = 0.12, stem = 0) =>
  (g, R, r) => {
    g.ink('plain', shade(cs[0], 0.66)).round([[R * 0.92, 0], [R * 0.68, R * 0.2], [R * 0.3, R * 0.37], [0, R * 0.41]], 9); // prettier-ignore
    const k = g.close ? n : round(n * 0.3), W = g.close ? w : w * 1.7; // prettier-ignore
    heap(r, R * 0.84, round(k * 1.3), R * 0.42, (x, y, z) =>
      g.at(x, y + W * 0.6, z, r() * 360, 1, (g) => {
        g.tilt((r() - 0.5) * 34).ink('glaze', vary(cs[floor(r() * cs.length)], r), { age: 0 });
        pod(g.move(0, 0, -l / 2), l * (0.8 + 0.4 * r()), W, bend * (r() < 0.5 ? 1 : -1), 0.03);
        if (stem && g.close) g.ink('plain', stem).tube([[0, 0, 0, W * 0.6], [0, W * 0.6, -l * 0.2, W * 0.25]], 3, { caps: false }); // prettier-ignore
      }),
    );
  };
// laid side by side in layers, each layer shorter: cucumbers, carrots, long roots
const longs =
  (cs, l, w, n, { bend = 0.04, ends = 0, mat = 'glaze', flat = 1 } = {}) =>
  (g, R, r) => {
    const a = g.close ? n : max(3, round(n * 0.6)), W = ((R * 1.7) / a) * 0.52; // prettier-ignore
    for (let L = 0, k = a; L < 3 && k > 0; L++, k -= 2)
      for (let i = 0; i < k; i++)
        g.at((i - (k - 1) / 2) * ((R * 1.7) / a), W * (0.8 + L * 1.5) * flat, 0, (r() - 0.5) * 9, 1, (g) => {
          const h = l * (0.9 + r() * 0.16);
          g.ink(mat, vary(cs[floor(r() * cs.length)], r), { age: 0.05 });
          g.tube([[0, 0, -h / 2, W * 0.35], [bend * l, 0, -h * 0.36, W * 0.9], [0, 0, h * 0.3, W], [-bend * l * 0.5, 0, h * 0.42, W * 0.85], [-bend * l, 0, h / 2, W * 0.3]], g.close ? 6 : 5, { flat, smooth: 1 }); // prettier-ignore
          if (ends)
            g.ink('plain', ends).tube(
              [
                [0, 0, -h / 2, W * 0.38],
                [0, W * 0.4, -h * 0.58, W * 0.2],
              ],
              4,
            );
        });
    void w;
  };
// paste, grain, ground spice: a smooth or a grained cone
const mound =
  (c, { rough = 0, bits = 0, tone = c, mat = 'plain' } = {}) =>
  (g, R, r) => {
    const H = R * 0.62, big = 1 + rough * 0.6; // prettier-ignore
    g.ink(mat, c, { age: 0.05 });
    g.sheet((u, v) => { const a = -u * 2 * PI, q = 1 - v, k = (1 + 0.05 * sin(a * 3 + 1) * big) * 0.97; return [cos(a) * R * q * k, H * (1 - q ** 1.5) * (1 + 0.04 * sin(a * 2)), sin(a) * R * q * k]; }, 11, 4, { wrap: true, E: false }); // prettier-ignore
    if (bits && g.close) heap(r, R * 0.9, bits, H * 0.9, (x, y, z) => g.ink('plain', vary(tone, r, 0.5)).at(x, y + 0.004, z, r() * 360, 1, (g) => pod(g.tilt((r() - 0.5) * 50), R * 0.15, R * 0.024, 0.4))); // prettier-ignore
  };
const fishes = (o, n, l) => (g, R, r) => {
  const k = g.close ? n : max(2, round(n * 0.7));
  for (let i = 0; i < k; i++)
    g.at(((i - (k - 1) / 2) * R * 1.75) / k + l * R * 0.02, 0.012 + 0.006 * (i % 2), -R * l * 0.5 + (r() - 0.5) * R * 0.08, (r() - 0.5) * 10, 1, (g) => fish(g.roll(-8), R * l, { ...o, back: vary(o.back, r, 0.2) })); // prettier-ignore
};
// a few large fruit: three below and one on top; f(g, s, r) draws one of radius about s with its foot at 0
const big = (n, f) => (g, R, r) =>
  [[-0.46, 0, -0.3], [0.46, 0, -0.32], [0, 0, 0.46], [0.02, 0.62, -0.02]].slice(0, n).forEach(([x, y, z]) => g.at(x * R, y * R, z * R, r() * 360, 1, (g) => f(g, R * 0.5, r))); // prettier-ignore
const ringOf = (n) => Array.from({ length: n }, (_, i) => [cos((i / n) * 2 * PI), sin((i / n) * 2 * PI)]);
const pick = (r, list) => list[floor(r() * list.length)];

const MORE = {
  chilli: pods([0xb8180e, 0xc8241a, 0xa81410], 0.055, 0.0045, 90, 0.2, 0x4a7a2a),
  greenChilli: pods([0x3f7a22, 0x558a2a, 0x2f6a1c], 0.06, 0.005, 80, 0.2, 0x6a8a3a),
  mixedChilli: pods([0xc8301a, 0x4a8a2a, 0xd88a1c], 0.06, 0.005, 80, 0.2, 0x4a7a2a),
  driedChilli: pods([0x7a1410, 0x8a1c14, 0x681010], 0.07, 0.006, 90, 0.3),
  bean: pods([0x4a7a30, 0x5a8a3a], 0.17, 0.005, 60, 0.12),
  ginger: pods([0xc8a468, 0xb8945a], 0.09, 0.013, 26, 0.5),
  galangal: pods([0xd8b8a0, 0xc89a86], 0.11, 0.013, 22, 0.4),
  turmeric: pods([0xb8641a, 0xa8581a], 0.06, 0.009, 34, 0.3),
  mussels: pods([0x2a3a2c, 0x3f5a34, 0x24302a], 0.06, 0.014, 46, 0.1),
  lemongrass: longs([0xb8c088, 0xa8b878, 0xc8b8a8], 0.4, 0.012, 9, { bend: 0.01 }),
  cucumber: longs([0x4a7a2e, 0x5f8a3a, 0x6f9a48], 0.19, 0.018, 7, { ends: 0xb8b060 }),
  carrot: longs([0xd8681a, 0xe07820], 0.2, 0.016, 7, { ends: 0x5a7a2a }),
  radish: longs([0xe8e6dc, 0xdedccd], 0.3, 0.028, 5, { ends: 0x8aaa5a }),
  aubergine: longs([0x4a2038, 0x5a2844, 0x3a1a2e], 0.2, 0.022, 6, { ends: 0x5a7a3a }),
  corn: longs([0xe0b840, 0xe8c858, 0xd8ac30], 0.21, 0.024, 5, { ends: 0xa8b870, mat: 'plain' }),
  kale: greens(0x7a9a4a, 0x2f5a24),
  glory: greens(0x8aaa50, 0x3f7a2a, { w: 0.13, n: 20, l: 1.9 }),
  basil: greens(0x6a4a5a, 0x3a5a2a, { w: 0.2, n: 20, l: 1.3 }),
  coriander: greens(0x9ab85a, 0x4a8a2c, { w: 0.24, n: 20, l: 1.2, wave: 0.12 }),
  choi: greens(0xe0e6cc, 0x5a8a34, { w: 0.42, n: 12, l: 1.4, white: 1 }),
  springOnion: greens(0xe4e8d4, 0x4a8a30, { w: 0.05, n: 24, l: 2 }),
  banana(g, R, r) {
    const hands = g.close ? 4 : 2, n = g.close ? 6 : 4; // prettier-ignore
    for (let h = 0; h < hands; h++)
      g.at((h % 2 ? 0.32 : -0.32) * R, h < 2 ? 0 : R * 0.26, ((h & 2) - 1) * R * 0.18, h * 180 + r() * 40 - 20, 1, (g) => {
        const green = r() < 0.3;
        for (let i = 0; i < n; i++) {
          const x = sin((i / (n - 1) - 0.5) * 1.1) * R * 0.6;
          g.ink('glaze', vary(green ? 0x8aa838 : 0xe0b828, r), { age: 0 });
          g.tube([[x * 0.25, R * 0.3, -R * 0.42, R * 0.03], [x * 0.7, R * 0.3, -R * 0.2, R * 0.075], [x, R * 0.2, R * 0.12, R * 0.085], [x * 1.12, R * 0.06, R * 0.42, R * 0.05], [x * 1.14, R * 0.04, R * 0.5, R * 0.014]], 5, { smooth: 1, caps: false }); // prettier-ignore
        }
        g.ink('plain', 0x4a3a1c).ball(0, R * 0.32, -R * 0.45, R * 0.1, R * 0.05, R * 0.06, 6);
      });
  },
  mango(g, R, r) {
    const c = r() < 0.35 ? [0x6a8a3a, 0x7a9a44] : [0xe0a020, 0xe8b030, 0xd8961c], s = R * (g.close ? 0.21 : 0.28); // prettier-ignore
    g.ink('plain', shade(c[0], 0.45)).round([[R * 0.9, 0], [R * 0.6, R * 0.26], [0, R * 0.42]], 9); // prettier-ignore
    heap(r, R * 0.74, g.close ? 15 : 7, R * 0.4, (x, y, z, a, i) =>
      g.at(x, y + s * 0.4, z, a + 70 + r() * 40, 1, (g) => {
        g.ink('glaze', vary(c[i % c.length], r), { age: 0 });
        pip(g, 0, 0, 0, s * 0.72, s * 0.62, s * 1.25, 8, g.close ? 4 : 2);
        pip(g, s * 0.16, -s * 0.03, -s * 0.5, s * 0.6, s * 0.58, s * 0.72, 7, g.close ? 3 : 1);
      }),
    );
  },
  papaya: big(4, (g, s, r) => {
    g.ink('glaze', vary(0xc8882a, r), { age: 0 });
    pip(g, 0, s * 0.55, s * 0.1, s * 0.62, s * 0.6, s * 0.95, 9, 4);
    g.ink('glaze', vary(0x6a8a34, r));
    pip(g, 0, s * 0.56, -s * 0.5, s * 0.45, s * 0.46, s * 0.7, 9, 4);
    g.ink('plain', 0x5a4a2a).tube([[0, s * 0.56, -s * 1.1, s * 0.09], [0, s * 0.6, -s * 1.3, s * 0.07]], 5); // prettier-ignore
  }),
  pomelo: big(4, (g, s, r) => {
    // a little drawn out towards the stalk
    g.ink('plain', vary(0xa8b050, r, 0.2), { age: 0.1 });
    g.round([[s * 0.4, s * 0.02], [s * 0.78, s * 0.3], [s * 0.92, s * 0.75], [s * 0.82, s * 1.2], [s * 0.5, s * 1.58], [s * 0.2, s * 1.74], [0, s * 1.75]], 13); // prettier-ignore
    if (g.close && r() < 0.6) (g.ink('plain', 0x3f6a2a), g.at(0, s * 1.74, 0, r() * 360, 1, (g) => leaf(g, s * 0.8, s * 0.4)));
  }),
  coconut: big(4, (g, s) =>
    g.ink('plain', 0xe4dcc4, { age: 0.1 }).loft(
      [
        [s * 0.62, 0],
        [s * 0.86, s * 0.3],
        [s * 0.9, s * 1.0],
        [s * 0.16, s * 1.65],
        [0, s * 1.68],
      ],
      ringOf(9),
    ),
  ), // young ones, pared to a point // prettier-ignore
  greenCoconut: big(4, (g, s, r) => {
    g.ink('glaze', vary(0x5a8a34, r, 0.25), { age: 0.15 });
    pip(g, 0, s * 0.85, 0, s * 0.88, s * 0.95, s * 0.88, 10, 5, -0.9);
    g.ink('plain', 0x8a6a3a).ball(0, s * 1.78, 0, s * 0.2, s * 0.08, s * 0.2, 6);
  }),
  melon: big(3, (g, s) => gourd(g, s * 0.98, s * 0.92, g.close ? 20 : 10, [0x1f4a22, 0x4a7a3a])),
  cantaloupe: big(4, (g, s, r) => {
    g.ink('plain', vary(0xc8b070, r), { age: 0.1 });
    pip(g, 0, s * 0.8, 0, s * 0.9, s * 0.86, s * 0.9, 11, 5, -0.9);
    g.ink('plain', 0x6a7a3a).tube([[0, s * 1.62, 0, s * 0.06], [0, s * 1.8, 0.0, s * 0.05], [s * 0.2, s * 1.84, 0, s * 0.04]], 4); // prettier-ignore
  }),
  pumpkin: big(3, (g, s) => {
    gourd(g, s * 1.02, s * 0.66, g.close ? 28 : 14, [0x3f5a2c, 0x4f6a34, 0x6a7a44], 0.1, 'plain');
    g.ink('plain', 0x9a8a5a).tube([[0, s * 1.02, 0, s * 0.12], [0, s * 1.3, s * 0.05, s * 0.08]], 5); // prettier-ignore
  }),
  durian: big(3, (g, s, r) => {
    g.ink('scales', vary(0x8a8a3a, r, 0.2), { age: 0.2 });
    g.round(Array.from({ length: 7 }, (_, i) => { const t = -0.9 + ((PI / 2 + 0.9) * i) / 6; return [max(0.001, cos(t) * s * 0.86), s * 0.8 + sin(t) * s * 0.98]; }), 12); // prettier-ignore
    if (g.close)
      for (let j = 0; j < 5; j++)
        for (let i = 0, n = [14, 14, 12, 8, 4][j]; i < n; i++) {
          // thorns
          const t = -0.35 + j * 0.38, a = ((i + (j % 2) / 2) / n) * 2 * PI, k = cos(t), X = [cos(a) * k, sin(t), sin(a) * k], w = s * 0.13; // prettier-ignore
          const p = (e, f, y) => [X[0] * s * 0.86 * f - sin(a) * e, s * 0.8 + X[1] * s * 0.98 * f + y, X[2] * s * 0.86 * f + cos(a) * e], A = p(-w, 0.97, -w * 0.6), B = p(w, 0.97, -w * 0.6), C = p(0, 0.97, w), T = p(0, 1.16, 0), o = { E: false }; // prettier-ignore
          g.ink('plain', vary(0x8a9a3e, r, 0.3))
            .tri(B, A, T, o)
            .tri(C, B, T, o)
            .tri(A, C, T, o);
        }
    g.ink('plain', 0x7a6a3a).tube([[0, s * 1.7, 0, s * 0.09], [0, s * 2.1, 0, s * 0.08]], 6); // prettier-ignore
  }),
  pineapple: big(4, (g, s, r) => {
    g.ink('scales', vary(0xb87a28, r, 0.2), { age: 0.15 }).round([[s * 0.4, 0], [s * 0.56, s * 0.3], [s * 0.56, s * 0.95], [s * 0.36, s * 1.35], [0, s * 1.42]], 11); // prettier-ignore
    const n = g.close ? 13 : 6;
    for (let i = 0; i < n; i++)
      g.ink('plain', vary(0x5a7a48, r, 0.3)).at(0, s * 1.3, 0, i * 138, 1, (g) => leaf(g.tilt(-(82 - (i * 57) / n)), s * 1.05, s * 0.16, { droop: 0.35 })); // prettier-ignore
  }),
  dragon: big(4, (g, s, r) => {
    g.ink('glaze', vary(0xc8286a, r), { age: 0 });
    pip(g, 0, s * 0.62, 0, s * 0.62, s * 0.62, s * 0.86, 9, 4, -0.9);
    for (let i = 0, n = g.close ? 16 : 6; i < n; i++) {
      const a = i * 2.4, t = 0.05 + (i / 16) * 1.2; // prettier-ignore
      g.ink('plain', i % 2 ? 0x8aa84a : 0xd04a7a).at(cos(a) * cos(t) * s * 0.6, s * 0.62 + sin(t) * s * 0.6, sin(a) * cos(t) * s * 0.8, 90 - (a * 180) / PI, 1, (g) => leaf(g.tilt(-30), s * 0.42, s * 0.2, { droop: -0.3 })); // prettier-ignore
    }
  }),
  cabbage: big(4, (g, s, r) => {
    g.ink('plain', vary(0xb8cc88, r), { age: 0 });
    pip(g, 0, s * 0.72, 0, s * 0.8, s * 0.72, s * 0.8, 10, 4, -0.8);
    for (let i = 0; i < 6; i++) // leaves that wrap round it
      g.ink('plain', vary(0x9aba68, r, 0.2)).at(0, s * 0.72, 0, i * 62, 1, (g) => g.sheet((u, v) => { const a = (u - 0.5) * 1.5, t = -0.7 + v * (1.5 + 0.25 * (i % 2)), k = 0.86 + 0.1 * v * v; return [sin(a) * cos(t) * s * k, sin(t) * s * k * 0.92, cos(a) * cos(t) * s * k]; }, 3, 3, { E: false })); // prettier-ignore
  }),
  whiteCabbage: big(4, (g, s, r) =>
    g.at(0, s * 0.5, -s * 0.8, 0, 1, (g) => {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, k = i < 5 ? 1 : 0.7, w = (v, o) => s * o * k * sin(0.35 + v * 2.2); // prettier-ignore
        g.ink('plain', vary(i < 5 ? 0x9abf62 : 0xd0dca0, r, 0.15)).sheet((u, v) => { const b = a + (u - 0.5) * 1.6; return [cos(b) * w(v, 0.46), sin(b) * w(v, 0.46), v * s * 1.75]; }, 2, 4, { E: false }); // prettier-ignore
        g.ink('plain', 0xeef0e0).sheet((u, v) => { const b = a + (u - 0.5) * 0.7; return [cos(b) * w(v, 0.475), sin(b) * w(v, 0.475), v * s * 0.95]; }, 2, 2, { E: false }); // prettier-ignore
      }
    }),
  ),
  mushroom(g, R, r) {
    const s = R * (g.close ? 0.17 : 0.26);
    heap(
      r,
      R * 0.8,
      g.close ? 22 : 9,
      R * 0.3,
      (x, y, z) => (g.ink('plain', vary(0xd8cdb8, r, 0.2)), pip(g, x, y + s * 0.4, z, s, s * 0.5, s, 8, 2, 0)),
    );
  },
  sprouts: mound(0xd8d4b0, { rough: 1, bits: 60, tone: 0xf0eedc }),
  // ---- from the sea ----
  mackerel: fishes({ h: 0.4, back: 0x46626c, belly: 0xd0d6d6, bent: 0.75 }, 3, 1.5), // the small round baskets the town is known for
  bass: fishes({ h: 0.32, back: 0x5a6468, belly: 0xc8ccc8 }, 4, 1.7),
  tilapia: fishes({ h: 0.42, back: 0x4a4a44, belly: 0x9a968a }, 4, 1.5),
  redFish: fishes({ h: 0.38, back: 0xb84a3a, belly: 0xe0a090 }, 4, 1.5),
  driedFish: fishes({ h: 0.5, back: 0x9a6a34, belly: 0xc89a58, flat: 0.16 }, 5, 1.4),
  squid(g, R, r) {
    const n = g.close ? 7 : 4;
    for (let i = 0; i < n; i++)
      g.at((i - (n - 1) / 2) * R * 0.27, 0.025, -R * 0.5, (r() - 0.5) * 22, 1, (g) => {
        g.ink('glaze', vary(0xd8b8b0, r, 0.2), { age: 0 }).tube([[0, 0, 0, 0.004], [0, 0, R * 0.2, R * 0.1], [0, 0, R * 0.7, R * 0.1], [0, 0, R * 0.78, R * 0.05]], 6, { flat: 0.6 }); // prettier-ignore
        g.tri([R * 0.2, 0.004, R * 0.2], [0, 0.01, -R * 0.04], [-R * 0.2, 0.004, R * 0.2], { E: false });
        for (let k = 0; k < (g.close ? 6 : 2); k++) g.ink('glaze', 0xb88a86).tube([[0, 0, R * 0.78, 0.005], [(k - 2.5) * R * 0.05, 0, R, 0.004], [(k - 2.5) * R * 0.08, 0, R * 1.2, 0]], 3, { caps: false }); // prettier-ignore
      });
  },
  prawns(g, R, r) {
    const l = R * (g.close ? 0.5 : 0.7), w = l * 0.12; // prettier-ignore
    g.ink('plain', 0x6a6a62).round([[R * 0.95, 0], [0, R * 0.3]], 9); // prettier-ignore
    heap(r, R * 0.8, g.close ? 30 : 11, R * 0.32, (x, y, z) =>
      g.ink('glaze', vary(pick(r, [0x9aa098, 0xc88a6a, 0x8a948c]), r, 0.3), { age: 0 }).at(
        x,
        y + w,
        z,
        r() * 360,
        1,
        (g) =>
        g.roll((r() - 0.5) * 30).tube([[0, 0, -l * 0.45, w * 0.5], [l * 0.1, 0, -l * 0.2, w], [l * 0.12, 0, l * 0.1, w * 0.85], [0, 0, l * 0.34, w * 0.5], [-l * 0.16, 0, l * 0.42, w * 0.2]], 5, { caps: false }), // prettier-ignore
      ),
    );
  },
  crabs(g, R, r) {
    const s = R * 0.27, o = { caps: false }; // prettier-ignore
    heap(r, R * 0.62, g.close ? 7 : 4, R * 0.16, (x, y, z) =>
      g.at(x, y + 0.02, z, r() * 360, 1, (g) => {
        const c = vary(pick(r, [0x3f5a5a, 0x4a5a48]), r, 0.3);
        g.ink('glaze', c, { age: 0.1 });
        pip(g, 0, 0, 0, s, s * 0.34, s * 0.6, 8, 3, -0.3);
        for (const e of [-1, 1]) {
          g.ink('glaze', e > 0 ? 0x4a6a8a : c);
          g.tube([[e * s * 0.7, 0, s * 0.3, s * 0.1], [e * s * 1.1, s * 0.06, s * 0.55, s * 0.15], [e * s * 0.55, s * 0.08, s * 0.95, s * 0.11], [e * s * 0.2, s * 0.05, s * 0.98, 0]], 4, o); // prettier-ignore
          if (g.close) for (let k = 0; k < 3; k++) g.tube([[e * s * 0.8, 0, -s * 0.1 * k, s * 0.05], [e * s * 1.25, s * 0.1, -s * (0.1 + 0.2 * k), s * 0.04], [e * s * 1.4, -s * 0.12, -s * (0.1 + 0.26 * k), 0]], 3, o); // prettier-ignore
        }
      }),
    );
  },
  ice(g, R, r) {
    g.ink('glaze', 0xdfe8ec, { age: 0 }).round([[R, 0], [R * 0.9, R * 0.12], [0, R * 0.2]], 10); // prettier-ignore
    if (g.close) heap(r, R * 0.9, 40, R * 0.18, (x, y, z) => g.ink('glaze', 0xf0f6f8).at(x, y, z, r() * 360, 1, (g) => g.tilt(r() * 40).box(0, -0.004, 0, 0.022, 0.018, 0.018))); // prettier-ignore
  },
  driedShrimp: mound(0xc86a34, { rough: 1, bits: 90, tone: 0xd8804a }),
  // ---- pastes, spices, grain ----
  redPaste: mound(0x9a2412, { mat: 'glaze' }),
  yellowPaste: mound(0xb87a18, { mat: 'glaze' }),
  greenPaste: mound(0x5a7024, { mat: 'glaze' }),
  brownPaste: mound(0x6a3a1c, { mat: 'glaze' }),
  shrimpPaste: mound(0x5a3040),
  rice: mound(0xe8e2d0),
  brownRice: mound(0xa87a50),
  beans: mound(0x7a8a3a, { rough: 1, bits: 30, tone: 0x5a7a2a }),
  peanuts: mound(0xc89a70, { rough: 1, bits: 50, tone: 0xd8b088 }),
  pepper: mound(0x2a2420, { rough: 1 }),
  // ---- sweets and food ----
  custard(g, R, r) {
    const n = g.close ? 4 : 3, s = (R * 1.3) / n; // prettier-ignore
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n; k++) {
        const c = [0xe8b040, 0x6a9a4a, 0xe8e0d0, 0xc87a9a][(i + floor(r() * 2)) % 4], x = (i - (n - 1) / 2) * s, z = (k - (n - 1) / 2) * s; // prettier-ignore
        g.ink('glaze', c, { age: 0 }).box(x, 0, z, s * 0.86, s * 0.34, s * 0.86).ink('plain', shade(c, 0.8)).box(x, s * 0.34, z, s * 0.8, 0.003, s * 0.8); // prettier-ignore
      }
  },
  stickyRice(g, R, r) {
    const n = g.close ? 5 : 3;
    for (let i = 0; i < n; i++)
      g.at(cos((i / n) * 2 * PI) * R * 0.55, 0, sin((i / n) * 2 * PI) * R * 0.55, r() * 360, 1, (g) => {
        g.ink('plain', 0x3f6a2c)
          .box(0, 0, 0, R * 0.46, 0.012, R * 0.34)
          .ink('plain', 0xf2eee0);
        pip(g, -R * 0.09, 0.01, 0, R * 0.13, R * 0.1, R * 0.14, 7, 2, 0);
        g.ink('glaze', 0xe8a820);
        for (let k = 0; k < 4; k++) g.box(R * 0.1, 0.012 + 0.004 * k, (k - 1.5) * R * 0.065, R * 0.2, R * 0.06, R * 0.05);
      });
  },
  parcels: (g, R, r) =>
    heap(r, R * 0.75, g.close ? 20 : 8, R * 0.34, (x, y, z) =>
      g.ink('plain', vary(0x4a7030, r, 0.35)).at(x, y, z, r() * 360, 1, (g) =>
        g
          .box(0, 0, 0, R * 0.3, R * 0.1, R * 0.17, { top: [0.9, 0.5] })
          .ink('plain', 0xd8c8a0)
          .box(0, R * 0.1, 0, R * 0.05, 0.004, R * 0.1),
      ),
    ), // in banana leaf // prettier-ignore
  skewers(g, R, r) {
    const n = g.close ? 11 : 5;
    for (let i = 0; i < n; i++)
      g.at((i - (n - 1) / 2) * ((R * 1.7) / n), 0.02 + 0.012 * (i % 2), 0, (r() - 0.5) * 8, 1, (g) => {
        g.ink('bamboo').tube([[0, 0, -R * 0.75, 0.0025], [0, 0, R * 0.85, 0.0025]], 3); // prettier-ignore
        g.ink('glaze', vary([0x9a5a24, 0xb87030, 0x8a4a20][i % 3], r, 0.3), { age: 0 });
        for (let k = 0; k < 4; k++) pip(g, 0, 0, -R * 0.5 + k * R * 0.23, R * 0.065, R * 0.055, R * 0.12, 6, 2, -0.6);
      });
  },
  noodles: (g, R, r) =>
    heap(r, R * 0.6, g.close ? 7 : 4, R * 0.2, (x, y, z) => {
      g.ink('plain', vary(0xe8d8a0, r, 0.12));
      for (let k = 0; k < (g.close ? 5 : 2); k++) g.at(x, y + 0.01 * k, z, k * 50, 1, (g) => g.tube(ringOf(8).concat([[1, 0]]).map(([a, b]) => [a * R * (0.26 - k * 0.035), 0.012, b * R * (0.22 - k * 0.03), 0.008]), 4, { caps: false })); // prettier-ignore
    }),
  fried(g, R, r) {
    const s = R * (g.close ? 0.17 : 0.26);
    g.ink('plain', 0x6a4420).round([[R * 0.9, 0], [R * 0.5, R * 0.3], [0, R * 0.4]], 9); // prettier-ignore
    heap(r, R * 0.76, g.close ? 24 : 9, R * 0.4, (x, y, z) => g.ink('plain', vary(pick(r, [0xc88a3a, 0xb87430, 0xd89a48]), r, 0.3)).at(x, y + s * 0.3, z, r() * 360, 1, (g) => pip(g.tilt((r() - 0.5) * 60), 0, 0, 0, s * (0.7 + 0.5 * r()), s * 0.5, s, 6, 2))); // prettier-ignore
  },
  packets(g, R, r) {
    const n = g.close ? 12 : 6;
    for (let i = 0; i < n; i++)
      g.at(((i % 4) - 1.5) * R * 0.42, 0, (floor(i / 4) - 1) * R * 0.5, (r() - 0.5) * 16, 1, (g) => {
        const c = pick(r, [0xd83a2a, 0xe8b020, 0x2a7ab0, 0x3a9a4a, 0xe0508a, 0xe8e4dc, 0x7a3a9a]), w = R * 0.4, h = R * (0.55 + 0.25 * r()); // prettier-ignore
        g.tilt(-14 - 10 * r());
        g.ink('glaze', c, { age: 0 }).loft([[0.5, 0], [0.62, h * 0.25], [0.6, h * 0.7], [0.4, h]], [[w, R * 0.2], [w, -R * 0.2], [-w, -R * 0.2], [-w, R * 0.2]].map(([x, z]) => [x, z * 0.8]), { lid: true }); // prettier-ignore
        if (g.close) g.ink('plain', shade(c, 1.7)).quad([-w * 0.42, h * 0.3, R * 0.102], [w * 0.42, h * 0.3, R * 0.102], [w * 0.42, h * 0.62, R * 0.102], [-w * 0.42, h * 0.62, R * 0.102], { E: false }); // prettier-ignore
      });
  },
  bottles(g, R, r) {
    const n = g.close ? 9 : 5, h = R * 1.25; // prettier-ignore
    for (let i = 0; i < n; i++)
      g.at(((i % 3) - 1) * R * 0.52, 0, (floor(i / 3) - 1) * R * 0.5, r() * 60, 1, (g) => {
        g.ink('glaze', pick(r, [0x5a2a10, 0x8a4a18, 0x2a1810, 0xb8742a]), { age: 0 }).round([[R * 0.19, 0], [R * 0.2, h * 0.08], [R * 0.2, h * 0.6], [R * 0.08, h * 0.78], [R * 0.075, h * 0.92]], 9); // prettier-ignore
        g.ink('plain', [0xe8d8a0, 0xd84a3a, 0xf0ece0][i % 3]).round([[R * 0.204, h * 0.16], [R * 0.204, h * 0.48]], 9); // prettier-ignore
        g.ink('plain', [0xc83a2a, 0xe8c030, 0x3a7a4a][i % 3]).round([[R * 0.088, h * 0.92], [R * 0.088, h], [0, h]], 7); // prettier-ignore
      });
  },
  jars(g, R, r) {
    const n = g.close ? 7 : 4, s = R * 0.29; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * 2 * PI, d = i === n - 1 ? 0 : R * 0.62; // prettier-ignore
      g.at(cos(a) * d, 0, sin(a) * d, 0, 1, (g) => {
        g.ink('glaze', pick(r, [0x9a6a2a, 0xc88a3a, 0x8a2a1a, 0x7a8a3a, 0xd8b060]), { age: 0 }).round([[s * 0.8, 0], [s, s * 0.2], [s, s * 1.5], [s * 0.78, s * 1.75]], 10); // prettier-ignore
        g.ink('plain', [0xc83a2a, 0xe8e4d8, 0xd8a020][i % 3]).round([[s * 0.86, s * 1.72], [s * 0.86, s * 2.05], [0, s * 2.08]], 10); // prettier-ignore
      });
    }
  },
  eggs(g, R, r) {
    // trays of thirty, three high
    const a = g.close ? 6 : 4, b = g.close ? 5 : 3, s = (R * 1.9) / a; // prettier-ignore
    for (let L = 0; L < 3; L++) g.ink('plain', 0x8a8478).box(0, L * R * 0.16, 0, R * 1.9, R * 0.11, R * 1.6);
    for (let i = 0; i < a; i++)
      for (let k = 0; k < b; k++) {
        g.ink('plain', vary(0xcf9e72, r, 0.14));
        pip(g, (i - (a - 1) / 2) * s, R * 0.44, (k - (b - 1) / 2) * s, s * 0.4, s * 0.52, s * 0.4, 7, 3, 0);
      }
  },
  // ---- flowers and cloth ----
  garlands(g, R, r) {
    const n = g.close ? 7 : 4, m = g.close ? 16 : 7, L = R * 0.62; // prettier-ignore
    for (let i = 0; i < n; i++)
      g.at((i - (n - 1) / 2) * ((R * 1.6) / n), 0.015, 0, (r() - 0.5) * 20, 1, (g) => {
        const c = r() < 0.5 ? [0xf0eee0, 0xf0eee0, 0xe8a010] : [0xe89010, 0xf0eee0, 0xb82a3a];
        for (let k = 0; k < m; k++) {
          const a = (k / m) * 2 * PI;
          g.ink('plain', vary(c[k % 3 === 0 ? 2 : k % 2], r, 0.1));
          pip(g, cos(a) * R * 0.1, 0.006 + 0.008 * (i % 2), sin(a) * L - R * 0.1, R * 0.055, R * 0.05, R * 0.07, 5, 2);
        }
        g.ink('plain', 0xc83048);
        pip(g, 0, 0.02, L * 0.98, R * 0.075, R * 0.07, R * 0.1, 6, 2);
        g.ink('plain', 0xf0eee0).tube([[0, 0.01, L, 0.012], [0, 0.005, L * 1.45, 0.006]], 4); // prettier-ignore
      });
  },
  lotus: (g, R, r) =>
    heap(r, R * 0.55, g.close ? 13 : 6, R * 0.5, (x, y, z) => {
      const X = x * 1.5, Z = z * 1.5, Y = R * 1.35 + y, s = R * 0.24; // prettier-ignore
      g.ink('plain', 0x5a7a3a).tube([[x * 0.5, 0, z * 0.5, 0.007], [X, Y, Z, 0.006]], 3, { caps: false }); // prettier-ignore
      g.ink('plain', vary(r() < 0.6 ? 0xe07a9a : 0xe8ecd0, r, 0.15)).push().move(X, Y - s * 0.2, Z).round([[0.004, 0], [s * 0.42, s * 0.35], [s * 0.4, s * 0.8], [s * 0.14, s * 1.4], [0, s * 1.6]], 7).pop(); // prettier-ignore
    }),
  orchids(g, R, r) {
    const n = g.close ? 11 : 5, m = g.close ? 6 : 2; // prettier-ignore
    for (let i = 0; i < n; i++)
      g.at((r() - 0.5) * R * 0.5, 0, (r() - 0.5) * R * 0.5, i * 137, 1, (g) => {
        g.ink('plain', 0x5a7a34).tube([[0, 0, 0, 0.005], [0, R * 1.1, R * 0.25, 0.004], [0, R * 1.7, R * 0.75, 0.003]], 3, { caps: false }); // prettier-ignore
        const c = pick(r, [0x9a2a7a, 0x8a3a9a, 0xe8d8ec]);
        for (let k = 0; k < m; k++) {
          const t = 0.45 + (k * 0.6) / m;
          g.ink('plain', vary(c, r, 0.2)).at(0, R * (0.55 + 1.14 * t), R * (0.06 + 0.7 * t * t), k * 80, 1, (g) => { g.tilt(-20); for (let e = 0; e < 3; e++) leaf(g.turn(120), R * 0.17, R * 0.15); }); // prettier-ignore
        }
      });
  },
  // ---- what visitors take home ----
  hats(g, R, r) {
    // ngob: hats of palm leaf on a frame of bamboo, one in the other
    const o = { E: false };
    for (const [x, z, n] of [[-0.45, -0.3, 5], [0.45, -0.25, 3], [0, 0.45, 4]]) // prettier-ignore
      for (let i = 0; i < n; i++)
        g.ink('bamboo', vary(0xd8b878, r, 0.2), { age: 0.1 }).at(x * R, i * 0.022, z * R, r() * 60, 1, (g) => g.round([[R * 0.62, 0], [R * 0.44, R * 0.1], [R * 0.2, R * 0.3], [R * 0.17, R * 0.42], [0, R * 0.43]], 12, o)); // prettier-ignore
  },
  bowls(g, R, r) {
    // of coconut shell and of celadon
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * 2 * PI, d = i === 6 ? 0 : R * 0.64, n = 1 + floor(r() * 3), s = R * 0.29, c = pick(r, [0x4a2a18, 0x5a3420, 0x7fa890, 0x2a5a8a, 0xe0dccb]); // prettier-ignore
      for (let k = 0; k < n; k++) g.ink('glaze', c, { age: 0 }).at(cos(a) * d, k * s * 0.26, sin(a) * d, 0, 1, (g) => g.round([[s * 0.36, 0], [s * 0.8, s * 0.24], [s, s * 0.62], [s * 0.94, s * 0.62], [s * 0.7, s * 0.24], [0, s * 0.1]], 12)); // prettier-ignore
    }
  },
  soaps(g, R, r) {
    // soap cut into flowers, each in its round box
    for (let i = 0; i < 9; i++)
      g.at(((i % 3) - 1) * R * 0.6, 0, (floor(i / 3) - 1) * R * 0.58, r() * 60, 1, (g) => {
        const c = pick(r, [0xe87aa0, 0xf0c848, 0xb88ad0, 0xf0ece4, 0xe8604a, 0x7ab8d0]), s = R * 0.26; // prettier-ignore
        g.ink('bamboo', 0xc8a468).round([[s, 0], [s, s * 0.5], [s * 0.9, s * 0.5], [s * 0.88, s * 0.1], [0, s * 0.1]], 10); // prettier-ignore
        for (const [n, u, l] of [[6, -18, 0.8], [5, -48, 0.6]]) for (let k = 0; k < (g.close ? n : 3); k++) g.ink('plain', vary(c, r, 0.12)).at(0, s * 0.35, 0, (k * 360) / (g.close ? n : 3), 1, (g) => leaf(g.tilt(u), s * l, s * 0.5, { droop: -0.3 })); // prettier-ignore
      });
  },
  fans(g, R, r) {
    // folding fans, half open, stuck into a rack
    for (let i = 0; i < 5; i++)
      g.at(0, 0, (i - 2) * R * 0.36, 0, 1, (g) => {
        const c = pick(r, [0xd83a4a, 0x2a7a9a, 0xe8b830, 0x8a4aa0, 0xf0e8d8, 0x3a8a5a]), n = 7; // prettier-ignore
        g.tilt(-20);
        for (let k = 0; k < n; k++) {
          const a = 0.35 + (k / n) * 2.44, b = 0.35 + ((k + 1) / n) * 2.44, q = (a, d) => [cos(a) * d, sin(a) * d, (k % 2 ? 1 : -1) * R * 0.03 * (a === b ? 1 : 0)]; // prettier-ignore
          g.ink('cloth', shade(c, k % 2 ? 1 : 0.86)).quad(q(b, R * 0.35), q(a, R * 0.35), q(a, R * 0.92), q(b, R * 0.92), { E: false }).ink('bamboo').tri([0, 0, 0], q(a, R * 0.36), q(b, R * 0.36), { E: false }); // prettier-ignore
        }
      });
  },
  folded(g, R, r) {
    for (let i = 0; i < 4; i++)
      for (let k = 0, h = 3 + floor(r() * 4); k < h; k++)
        g.ink('cloth', pick(r, [0xd84a5a, 0x2a5a9a, 0xe8c040, 0x3a8a6a, 0xe8e4dc, 0x8a4a9a, 0x2a2a34, 0xe88a4a]), { age: 0.05 }).box(((i % 2) - 0.5) * R * 0.95, k * 0.035, (floor(i / 2) - 0.5) * R * 0.95, R * 0.82, 0.033, R * 0.8, { top: [0.97, 0.95] }); // prettier-ignore
  },
};
export const names = [...Object.keys(ROUND), ...Object.keys(MORE)];
export function good(g, name, R, seed = 0) {
  const r = dice(seed * 31 + name.length * 7 + name.charCodeAt(0));
  if (ROUND[name]) rounds(g, name, R, r);
  else if (MORE[name]) MORE[name](g, R, r);
  else throw new Error('no such goods: ' + name);
  return g;
}
// ---- what they lie in: f(g, R, colour) -> [height of its floor, share of its width that the goods may take] ----
const PLASTIC = [0xc83428, 0x2a62a8, 0x2f8a4a, 0xe0b428, 0xe8e6de, 0xd8628a, 0x3aa0a8];
// woven work: the strands k times finer than the matting of walls
export function woven(g, k, prof, seg) {
  const from = g.n;
  g.round(prof, seg);
  for (let i = from * 2; i < g.n * 2; i++) g.W[i] *= k;
  return g;
}
const VESSEL = {
  none: () => [0, 1],
  basket: (g, R) => (woven(g.ink('bamboo', 0xb89458, { age: 0.3 }), 6, [[R * 0.86, 0], [R * 1.02, R * 0.3], [R * 1.05, R * 0.34], [R * 0.98, R * 0.34], [R * 0.84, R * 0.06]], 16), [R * 0.2, 0.92]), // prettier-ignore
  tray: (g, R) => (woven(g.ink('bamboo', 0xc0a060, { age: 0.25 }), 7, [[R * 0.96, 0], [R * 1.08, 0.035], [R * 1.08, 0.055], [R * 1.02, 0.055], [R * 0.98, 0.016], [0, 0.014]], 18), [0.016, 0.98]), // prettier-ignore
  basin: (g, R) => (g.ink('steel', 0xc8ccce, { age: 0.1 }).round([[R * 0.7, 0], [R * 0.98, R * 0.36], [R * 1.08, R * 0.4], [R * 1.08, R * 0.42], [R * 0.95, R * 0.38], [R * 0.68, 0.02]], 18), [R * 0.3, 0.92]), // prettier-ignore
  plate: (g, R, c) => (g.ink('glaze', c, { age: 0.05 }).round([[R * 0.6, 0], [R * 1.05, R * 0.26], [R * 1.05, R * 0.29], [R * 0.98, R * 0.27], [R * 0.58, 0.012], [0, 0.012]], 14), [R * 0.06, 0.88]), // prettier-ignore
  sack: (g, R) => (woven(g.ink('bamboo', 0xd8d2be, { age: 0.2 }), 14, [[R * 0.86, 0], [R * 1.02, R * 0.3], [R * 0.98, R * 1.1], [R * 1.06, R * 1.2], [R * 1.14, R * 1.14], [R * 1.12, R * 1.24], [R * 0.95, R * 1.27], [R * 0.9, R * 1.12]], 14), [R * 1.02, 0.92]), // prettier-ignore
  bucket: (g, R, c) => (g.ink('glaze', c, { age: 0.1 }).round([[R * 0.55, 0], [R * 0.72, R * 1.1], [R * 0.78, R * 1.14], [R * 0.7, R * 1.12], [R * 0.54, R * 0.1]], 13), [R * 0.5, 0.66]), // prettier-ignore
  leaf: (g, R) => (g.ink('plain', 0x3f6a2e, { age: 0.1 }).box(0, 0, 0, R * 2, 0.006, R * 1.8), [0.008, 0.9]), // a piece of banana leaf
  foam(g, R) {
    const w = R * 2.1, d = R * 1.7, h = R * 0.55, t = 0.03; // prettier-ignore
    g.ink('plain', 0xeceae2, { age: 0.2 }).flat([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], 0.02); // prettier-ignore
    for (const s of [-1, 1]) g.box(0, 0, (s * (d - t)) / 2, w, h, t).box((s * (w - t)) / 2, 0, 0, t, h, d - 2 * t);
    return [h * 0.74, 0.84];
  },
  crate(g, R, c) {
    const w = R * 2.05, d = R * 1.75, h = R * 0.5; // prettier-ignore
    g.ink('plain', shade(c, 0.7), { age: 0.25 }).flat([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], 0.01).ink('plain', c); // prettier-ignore
    for (const [x, z, l, t] of [
      [0, d / 2, w, 0],
      [0, -d / 2, w, 0],
      [w / 2, 0, d, 90],
      [-w / 2, 0, d, 90],
    ])
      // prettier-ignore
      g.at(x, 0, z, t, 1, (g) => {
        if (!g.close) return g.box(0, 0, 0, l, h, 0.012);
        const n = round(l / 0.05);
        g.box(0, 0, 0, l, h * 0.22, 0.012).box(0, h * 0.84, 0, l + 0.02, h * 0.16, 0.022, { under: true }).box(0, h * 0.5, 0, l, 0.01, 0.009, { under: true }); // prettier-ignore
        for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * (l - 0.012), h * 0.2, 0, 0.012, h * 0.66, 0.01, { no: 'yY' });
      });
    return [h * 0.72, 0.86];
  },
};
// what is usual for each; anything else comes in baskets, crates, trays and plates
const IN = {
  basket: 'mackerel chilli whiteEgg dumpling fried', crate: 'bottles packets cabbage', bucket: 'lotus orchids', foam: 'bass redFish squid prawns ice', leaf: 'custard skewers pancake',
  none: 'hats bowls fans eggs coconut greenCoconut melon pumpkin durian cantaloupe pomelo pineapple jars folded whiteCabbage kale glory choi basil coriander springOnion lemongrass', plate: 'jasmine',
  tray: 'soaps garlands driedFish stickyRice parcels noodles', sack: 'rice brownRice beans peanuts driedChilli driedShrimp pepper', basin: 'redPaste yellowPaste greenPaste brownPaste shrimpPaste crabs tilapia ball sweets mussels cockles',
}; // prettier-ignore
const HOLDS = Object.fromEntries(Object.entries(IN).flatMap(([v, l]) => l.split(' ').map((n) => [n, v]))),
  ICED = new Set(['bass', 'redFish', 'squid', 'prawns']);
const cache = new Map();
/** goods in their vessel, R: half its width. Worked out once for each name, size, seed and level, and copied from then on */
export function lot(g, name, R = 0.22, seed = 0) {
  if (g.level === 0)
    return g.ink('plain', COLOUR(name), { age: 0.1 }).box(0, 0, 0, R * 1.7, R * 0.5, R * 1.6, { top: 0.7, no: 'xz' }); // a dab of colour on the board // prettier-ignore
  const s = seed % 3,
    size = round(R * 50) / 50,
    key = [name, size, s, g.level].join();
  let m = cache.get(key);
  if (!m) {
    m = new Shape(g.level).solid(false);
    m.age = 0.1;
    const kind = HOLDS[name] || ['basket', 'crate', 'tray', 'plate'][(s + name.length) % 4],
      [y, k] = VESSEL[kind](m, size, PLASTIC[(name.charCodeAt(1) + s * 3) % PLASTIC.length]);
    m.push().move(0, y, 0);
    if (ICED.has(name)) (good(m, 'ice', size * 0.86, s), m.move(0, 0.045, 0));
    good(m, name, size * k, s);
    m.pop();
    cache.set(key, m);
  }
  return g.add(m);
}
const DAB = { hats: 0xd8b878, bowls: 0x6a5a48, soaps: 0xd890a8, fans: 0xc86a5a, mackerel: 0x9aa4a4, bass: 0xb8c0c0, tilapia: 0x5a5850, redFish: 0xc86a5a, driedFish: 0xb0803e, squid: 0xd8c0ba, prawns: 0xb09080, crabs: 0x4a5a52, mussels: 0x2a3a2c, ice: 0xe0e8ec, kale: 0x2f5a24, glory: 0x3f7a2a, basil: 0x3a5a2a, coriander: 0x4a8a2c, choi: 0x8aaa64, springOnion: 0x7aa060, banana: 0xd8b428, mango: 0xe0a420, papaya: 0xc8882a, pomelo: 0xa8b050, coconut: 0xe0d8c0, greenCoconut: 0x5a8a34, melon: 0x2f5a2c, cantaloupe: 0xc8b070, pumpkin: 0x4a6234, durian: 0x8a8a3a, pineapple: 0xa87a30, dragon: 0xc02a68, cabbage: 0xb0c680, whiteCabbage: 0xc0d090, garlands: 0xe8c880, lotus: 0xd87a98, orchids: 0x9a3a8a, folded: 0xb85a6a, packets: 0xd8803a, bottles: 0x5a3014, jars: 0xb8702a, eggs: 0xcf9e72, custard: 0xd8a848, stickyRice: 0xe8d080, parcels: 0x4a7030, skewers: 0x9a5a28, noodles: 0xe8d8a0, fried: 0xc08038, chilli: 0xb01c10, greenChilli: 0x3f7a22, mixedChilli: 0xa85a20, bean: 0x4a7a30, cucumber: 0x5a8438, carrot: 0xd86a1c, radish: 0xe4e2d6, aubergine: 0x4a2038, corn: 0xe0bc48, redPaste: 0x9a2412, yellowPaste: 0xb87a18, greenPaste: 0x5a7024, brownPaste: 0x6a3a1c, shrimpPaste: 0x5a3040, rice: 0xe8e2d0, brownRice: 0xa87a50, beans: 0x7a8a3a, peanuts: 0xc89a70, driedShrimp: 0xc86a34, driedChilli: 0x7a1410, mushroom: 0xd8cdb8 }; // prettier-ignore
export const COLOUR = (n) => ROUND[n]?.c[0] ?? DAB[n] ?? 0xa88a5a;
// ---- what one seller has ----
export const THEMES = {
  veg: ['kale', 'tomato', 'cucumber', 'cabbage', 'glory', 'eggplant', 'carrot', 'springOnion', 'lime', 'choi', 'pumpkin', 'bean', 'whiteCabbage', 'corn', 'aubergine', 'mushroom', 'radish'],
  herbs: ['chilli', 'greenChilli', 'garlic', 'shallot', 'ginger', 'galangal', 'lemongrass', 'basil', 'coriander', 'lime', 'turmeric', 'mixedChilli', 'onion'],
  fruit: ['orange', 'mango', 'mangosteen', 'rambutan', 'banana', 'dragon', 'pineapple', 'guava', 'longan', 'apple', 'papaya', 'melon', 'durian', 'lychee', 'cantaloupe'],
  local: ['pomelo', 'coconut', 'lychee', 'pomelo', 'banana', 'greenCoconut', 'pomelo', 'mango'],
  mackerel: ['mackerel', 'mackerel', 'mackerel', 'mackerel', 'bass'],
  sea: ['bass', 'squid', 'prawns', 'crabs', 'mussels', 'tilapia', 'redFish', 'cockles', 'prawns'],
  dried: ['driedShrimp', 'driedFish', 'driedChilli', 'peanuts', 'driedFish', 'beans', 'rice', 'pepper', 'brownRice'],
  paste: ['redPaste', 'yellowPaste', 'greenPaste', 'shrimpPaste', 'brownPaste', 'jars', 'bottles', 'chilli', 'garlic'],
  eggs: ['eggs', 'whiteEgg', 'eggs', 'potato', 'onion', 'garlic'],
  sweets: ['custard', 'stickyRice', 'parcels', 'sweets', 'dumpling', 'pancake', 'custard', 'packets'],
  food: ['fried', 'skewers', 'noodles', 'parcels', 'ball', 'dumpling', 'fried', 'jars'],
  flowers: ['garlands', 'marigold', 'lotus', 'orchids', 'jasmine', 'garlands', 'marigold'],
  snacks: ['packets', 'bottles', 'jars', 'packets', 'sweets', 'packets'],
  cloth: ['folded', 'folded'],
  gifts: ['hats', 'bowls', 'soaps', 'fans', 'jars', 'hats', 'folded', 'bowls'],
}; // prettier-ignore
