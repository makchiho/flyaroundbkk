// What gathers before a shop, a workshop or a house: pots, stools, buckets, washing, brooms; and what lies about. Front is +z, towards the road.
import { M, TINT, rnd, rect, pick, print, sign, stool, table, jar, bottle, bowl, basket, tray, crate, gas, stain, tuft, bulbs as string, STEEL, WHITE } from './parts.js'; // prettier-ignore
import { shed } from './stalls.js';
// a soft line through a few points
const soft = (f, P) => {
  const n = f.q > 1 ? 1 : f.q ? 2 : 5,
    out = [];
  for (let i = 0; i + 1 < P.length; i++)
    for (let k = 0; k < n; k++) {
      const t = k / n,
        [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
      out.push(b.map((_, j) => b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j])))));
    }
  return [...out, P.at(-1)];
}; // prettier-ignore
const TAU = Math.PI * 2,
  GREENS = [0x2f5a26, 0x3f6f2c, 0x4f8238, 0x6a9a3e],
  TUBS = [0x2f6ea8, 0xc8321e, 0x2f8f5c, 0xe9437a, 0xf2c21c, 0x9ad0d8];
// a pot of clay, glazed ware, a cut oil tin or white foam, with something green in it
function pot(f, x, z, r, h, kind) {
  if (kind === 0) f.ink(0x9a5030, M.earth).lathe([[r * 0.66, 0], [r * 0.92, h * 0.86], [r * 1.06, h * 0.87], [r * 1.06, h], [r * 0.9, h], [r * 0.84, h * 0.84]], 14, x, 0, z);
  else if (kind === 1) f.ink([0x2a4a3a, 0x6a2c18, 0x24406a][Math.round(Math.abs(x) * 10) % 3], M.sheen).lathe([[r * 0.6, 0], [r * 0.98, h * 0.4], [r, h * 0.7], [r * 0.86, h * 0.92], [r * 0.98, h], [r * 0.84, h], [r * 0.8, h * 0.84]], 16, x, 0, z);
  else if (kind === 2) f.ink([0xb9a02a, 0x8a9498, 0x3a7a9a][Math.round(Math.abs(x) * 10) % 3], M.paint).box(x, 0, z, r * 1.7, h, r * 1.7, { r: 0.008 });
  else if (kind === 3) f.ink(0x17191b, M.rubber).lathe([[r * 0.8, 0], [r * 0.96, h * 0.9], [r * 1.03, h], [r * 0.9, h], [r * 0.86, h * 0.86]], 13, x, 0, z);
  else f.ink(0xe4e2d8, M.card).box(x, 0, z, r * 2.8, h, r * 1.7, { r: 0.015, top: 1.04 });
  return f.ink(0x3f2f20, M.earth).disc(x, h * 0.87, z, r * (kind === 2 || kind === 4 ? 0.8 : 0.88), 0, 10, 'y');
} // prettier-ignore
// blades that arch out of one foot: snake plant (stiff), spider lily, pandan (long)
function blades(f, x, y, z, n, h, out, w, cols, seed) {
  const R = rnd(seed),
    m = f.q > 1 ? Math.ceil(n / 3) : f.q ? Math.ceil(n / 1.6) : n;
  f.hang((_, py) => ((py - y) / h) * 0.7, () => {
    for (let i = 0; i < m; i++) {
      const a = i * 2.4 + R() * 0.6,
        c = Math.cos(a),
        s = Math.sin(a),
        H = h * R.in(0.65, 1.1),
        o = out * R.in(0.6, 1.2),
        W = w * (f.q > 1 ? 2 : f.q ? 1.4 : 1),
        P = (t, k) => [x + c * (o * t * t) - s * k * W * (1 - t * 0.55), y + H * (t - 0.32 * (o / h) * t * t), z + s * (o * t * t) + c * k * W * (1 - t * 0.55)],
        N = [c * 0.3, 0.9, s * 0.3];
      f.ink(cols[i % cols.length], M.leaf);
      const T = f.q > 1 ? [0, 1] : [0, 0.5, 1];
      for (let j = 0; j + 1 < T.length; j++) f.quad(P(T[j], -1), P(T[j], 1), P(T[j + 1], 1), P(T[j + 1], -1), [N, N, N, N], [[0, T[j]], [1, T[j]], [1, T[j + 1]], [0, T[j + 1]]]);
    }
  });
  return f;
} // prettier-ignore
const bush = (f, x, y, z, r, h, n, s, cols, seed) => f.leaves(x, y + h, z, r, h, r, n, s, cols, seed, 0.55);
// bucket or washing-up bowl with water or dishes in it
function tub(f, x, z, r, h, col, fill = 0x9aa8a4, y = 0) {
  f.ink(col, M.plastic).lathe([[r * 0.78, 0], [r * 0.98, h * 0.95], [r * 1.06, h * 0.96], [r * 1.06, h], [r * 0.95, h], [r * 0.9, h * 0.6]], 16, x, y, z);
  return f.ink(fill, M.liquid).disc(x, y + h * 0.72, z, r * 0.92, 0, 14, 'y');
} // prettier-ignore
const plates = (f, x, y, z, n, col = 0xe9e6da) => {
  for (let i = 0; i < n; i++) f.ink(i % 3 ? col : 0x9ad0d8, M.sheen).lathe([[0.06, 0], [0.115, 0.016], [0.11, 0.018]], 12, x + 0.006 * Math.sin(i * 5), y + i * 0.013, z + 0.006 * Math.cos(i * 7)); // prettier-ignore
};
const broom = (f, x, z, a, lean = 0.2) => {
  f.push().move(x, 0, z).turn(a).tilt(-lean);
  f.ink(0xb9924e, M.wood).rod([0, 0.36, 0], [0, 1.25, 0], 0.012, undefined, 6);
  f.ink(0xa8894a, M.bark).lathe([[0.13, 0], [0.09, 0.2], [0.025, 0.4]], 9, 0, 0, 0, { ry: 0.35 });
  return f.pop();
}; // prettier-ignore
// a sheet thrown over something l x h x w and tied round with cord, its lower edge loose
function covered(f, l, h, w, y0, col, seed, hump = 0.12) {
  const R = rnd(seed),
    n = f.q > 1 ? 10 : f.q ? 18 : 32,
    rows = [[1, 0], [1.02, 0.12], [0.94, 0.42], [0.97, 0.8], [0.955, 0.96], [0.7, 1.0], [0.32, 1.06], [0, 1.08]], // how far out, how high
    fold = Array.from({ length: n }, () => R.in(-1, 1)),
    P = (i, k) => {
      const a = (i / n) * TAU,
        [o, v] = rows[k],
        c = Math.cos(a),
        s = Math.sin(a),
        q = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2,
        g = fold[i % n] * 0.04 * (k < 5 ? 1 - v * 0.5 : 0.5),
        up = k > 4 ? hump * (Math.sin(c * 2.6 + seed) * (1 - o * 0.6) + 0.55 * Math.sin(c * o * 9 + seed * 2) * Math.cos(s * o * 7 + seed) + 0.25 * fold[i % n]) : k ? 0 : 0.05 * Math.sin(a * 5 + seed);
      return [c * q * ((l / 2) * o + g), y0 + v * h + up, s * q * ((w / 2) * o + g)];
    };
  const mid = (i, k) => {
    const a = P(i - 1 + n, k),
      b = P(i + 1, k),
      c = P(i, Math.max(0, k - 1)),
      d = P(i, Math.min(rows.length - 1, k + 1)),
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
      m = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]],
      q = Math.hypot(...m) || 1;
    return m.map((t) => t / q);
  };
  f.ink(col, M.cloth);
  f.hang((_, y) => (y0 + h * 0.13 - y) * 5, () => {
    for (let k = 0; k + 1 < rows.length; k++)
      for (let i = 0; i < n; i++) f.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), k < 6 ? [mid(i, k), mid(i + 1, k), mid(i + 1, k + 1), mid(i, k + 1)] : null);
  });
  if (f.q > 1) return f;
  f.ink(0xe9c23a, M.plastic);
  const ring = [];
  for (let i = 0; i <= n; i++) {
    const [x, , z] = P(i, 2);
    ring.push([x * 1.012, y0 + h * (0.42 + 0.02 * Math.sin(i)), z * 1.012]);
  }
  f.tube(ring, 0.006, 4);
  for (const x of [-0.24, 0.27]) f.tube([4, 3, 2].map((k) => [x * l, y0 + rows[k][1] * h, (w / 2) * rows[k][0] * 1.03]).concat([[x * l, y0 + h * 0.2, (w / 2) * 1.05]]), 0.005, 4);
  return f;
} // prettier-ignore

// clothes drying on a rack in the sun, each household's own; without a number they have been taken in
const laundry = (own) => (f) => {
  f.ink(STEEL, M.chrome);
  for (const s of [-1, 1]) f.rod([s * 0.85, 0, -0.3], [s * 0.85, 1.5, 0], 0.012, undefined, 6).rod([s * 0.85, 0, 0.3], [s * 0.85, 1.5, 0], 0.012, undefined, 6);
  const lines = [[1.5, 0], [1.12, 0.09], [1.12, -0.09]];
  for (const [y, z] of lines) f.rod([-0.9, y, z], [0.9, y, z], 0.01, undefined, 5);
  if (own === undefined) return;
  const R = rnd([21, 5, 34, 58][own]),
    C = [
      [0xe9e8e2, 0x2f5fa8, 0xd8729a, 0x23262a, 0xf2c21c, 0x7ab0c8, 0xc8321e, 0x6a8a5a, 0xe9e8e2],
      [0xe9e8e2, 0xe9e8e2, 0xd9dde0, 0x23304a, 0x23304a, 0x8a8f94], // school and office
      [0x23262a, 0x4a4f55, 0x6a3a2a, 0x2f4a3a, 0xc9b48a, 0x7a2230], // work
      [0xf0b8c8, 0xf4e6b0, 0x9ad0d8, 0xe9e8e2, 0xb8a0d0, 0xe0703a], // a house full of children
    ][own];
  lines.forEach(([y, z], k) => {
    for (let x = -0.82; x < 0.7; ) {
      const shirt = R.is(0.55),
        w = shirt ? R.in(0.34, 0.44) : R.in(0.22, 0.62),
        h = k ? R.in(0.3, 0.55) : R.in(0.5, 0.72),
        c = R.pick(C),
        a = x,
        b = Math.min(0.88, x + w);
      f.hang((_, py) => ((y - py) / h) * 0.95, () => {
        f.ink(c, M.cloth).sheet([a, y - h, z + 0.012], [b, y - h, z + 0.012], [b, y, z + 0.012], [a, y, z + 0.012], 3, 4, (u, v) => [0, 0, 0.025 * Math.sin(u * 8 + x * 9) * (1 - v)]);
        if (shirt) f.quad([a, y, z + 0.014], [a, y - 0.16, z + 0.014], [a - 0.1, y - 0.22, z + 0.02], [a - 0.12, y - 0.08, z + 0.02]).quad([b, y, z + 0.014], [b + 0.12, y - 0.08, z + 0.02], [b + 0.1, y - 0.22, z + 0.02], [b, y - 0.16, z + 0.014]);
      });
      if (f.q === 0) for (const p of [a + 0.03, b - 0.03]) f.ink(R.pick(TUBS), M.plastic).box(p, y - 0.02, z + 0.012, 0.012, 0.05, 0.03);
      x = b + R.in(0.04, 0.15);
    }
  });
  f.ink(0x9ad0d8, M.plastic).lathe([[0.2, 0], [0.27, 0.24], [0.28, 0.24]], 16, 0.35, 0, 0.42);
}; // prettier-ignore
export const FRONT = {
  // a low table with a white cloth: rice in a silver bowl, food in tied bags, water, lotus buds; for the monks' round in the early morning
  alms: (f) => {
    const R = rnd(23),
      h = 0.6;
    f.ink(0x8f9598, M.steel);
    for (const s of [-1, 1]) for (const t of [-1, 1]) f.rod([s * 0.4, 0, t * 0.17], [s * 0.36, h - 0.03, t * 0.17], 0.012, undefined, 5);
    f.ink(0xf4f1e8, M.cloth).box(0, h - 0.03, 0, 0.92, 0.03, 0.48);
    f.hang((_, y) => (y < h - 0.16 ? 0.5 : 0), () => {
      for (const s of [-1, 1]) f.sheet([-0.46, h - 0.24, s * 0.243], [0.46, h - 0.24, s * 0.243], [0.46, h - 0.002, s * 0.241], [-0.46, h - 0.002, s * 0.241], 6, 2, (u) => [0, 0, s * 0.012 * Math.sin(u * 40)]);
    });
    f.ink(0xccd0d3, M.sheen).lathe([[0.06, 0], [0.065, 0.012], [0.045, 0.03], [0.11, 0.07], [0.14, 0.15], [0.146, 0.152], [0.13, 0.145]], 20, -0.24, h, 0.02);
    f.ink(0xfbf8ee, M.grain).lathe([[0.135, 0.14], [0.09, 0.175], [0, 0.19]], 14, -0.24, h, 0.02);
    f.ink(0xd9dcde, M.chrome).rod([-0.2, h + 0.17, 0.05], [-0.08, h + 0.25, 0.13], 0.006, undefined, 5);
    tray(f, 0.16, h, 0.03, 0.38, 0.3, 0xe9e4d4, M.plastic);
    const food = [0xd8741c, 0x6f9a34, 0xa3401a, 0xe9d8a0, 0x7a4a20, 0xd8a01c];
    food.forEach((c, i) => {
      const x = 0.05 + (i % 3) * 0.11,
        z = -0.035 + ((i / 3) | 0) * 0.125;
      f.ink(c, M.liquid).ball(x, h + 0.07, z, 0.04, 0.036, 0.036, 8).ink(0xf0f2f0, M.plastic).lathe([[0.012, 0.1], [0.02, 0.135], [0.012, 0.137]], 7, x, h, z).ink(0xd8362a, M.plastic).ball(x, h + 0.103, z, 0.012, 0.006, 0.012, 6);
    });
    for (let i = 0; i < 3; i++) f.ink(0xcfe6ee, M.liquid).lathe([[0.024, 0], [0.026, 0.1], [0.011, 0.13]], 9, -0.4 + i * 0.058, h, 0.19).ink(0x3a7fc8, M.plastic).lathe([[0.012, 0.13], [0.012, 0.145], [0, 0.146]], 7, -0.4 + i * 0.058, h, 0.19);
    // three lotus buds with incense and candles, wrapped in a leaf
    for (let i = 0; i < 3; i++) {
      const x = 0.41 + R.in(-0.02, 0.02),
        z = -0.14 + i * 0.05;
      f.ink(0x5f8a3a, M.leaf).rod([x, h + 0.012, z + 0.2], [x, h + 0.03, z], 0.006, undefined, 5);
      f.ink(i === 1 ? 0xf6e4ea : 0xe88ab0, M.flower).ball(x, h + 0.035, z - 0.035, 0.022, 0.022, 0.045, 8);
    }
    // whoever gives takes off their shoes: a mat behind the table, a pair of slippers beside it
    f.ink(0xb58a4a, M.weave).box(0, 0.004, -0.56, 0.9, 0.008, 0.46);
    for (const s of [-1, 1]) f.ink(0x2f5a8a, M.plastic).box(0.6 + s * 0.055, 0.004, -0.5 + s * 0.02, 0.085, 0.02, 0.24, { r: 0.008 });
  }, // prettier-ignore

  // the green before every other door
  pots: (f) => {
    stain(f, 0, 0, 1.9, 0.8, 0x2a241c);
    pot(f, -0.72, 0.02, 0.17, 0.26, 0);
    blades(f, -0.72, 0.22, 0.02, 15, 0.62, 0.12, 0.028, [0x4a6a34, 0x7a9a4a, 0x3a5a2c], 3);
    pot(f, -0.32, -0.06, 0.2, 0.32, 1);
    bush(f, -0.32, 0.26, -0.06, 0.27, 0.34, 70, 0.13, [...GREENS, 0xd81b6a, 0xe0306a], 5);
    pot(f, 0.06, 0.1, 0.13, 0.2, 3);
    bush(f, 0.06, 0.16, 0.1, 0.17, 0.16, 40, 0.09, [0x7a2a4a, 0x9a3a5a, 0x4f8238], 7);
    pot(f, 0.4, -0.04, 0.16, 0.3, 2);
    f.ink(0x6a5c4a, M.bark).tube([[0.4, 0.26, -0.04], [0.43, 0.6, -0.03], [0.38, 0.95, -0.06]], [0.018, 0.014, 0.01], 5);
    bush(f, 0.38, 0.72, -0.06, 0.26, 0.28, 60, 0.11, GREENS, 9);
    pot(f, 0.78, 0.06, 0.15, 0.22, 3);
    blades(f, 0.78, 0.18, 0.06, 18, 0.5, 0.42, 0.016, [0x5f8f34, 0x7ab04a, 0x4f8238], 11);
  }, // prettier-ignore
  // herbs in foam boxes and old tins, on bricks and a plank
  potsHerbs: (f) => {
    stain(f, 0, 0, 1.6, 0.9, 0x2a241c);
    f.ink(0x9a5a40, M.concrete);
    for (const x of [-0.55, 0.55]) f.box(x, 0, -0.16, 0.2, 0.16, 0.1).box(x, 0.16, -0.16, 0.2, 0.08, 0.1);
    f.ink(0x8a7a5a, M.wood).box(0, 0.24, -0.16, 1.5, 0.03, 0.26);
    f.push().move(0, 0.27, -0.16);
    pot(f, -0.42, 0, 0.13, 0.2, 4);
    bush(f, -0.42, 0.14, 0, 0.2, 0.13, 50, 0.06, [0x4f8a34, 0x5f9a3e, 0x7ab04a], 2);
    pot(f, 0.02, 0, 0.1, 0.2, 2);
    bush(f, 0.02, 0.16, 0, 0.13, 0.2, 46, 0.055, [0x3f6f2c, 0x4f8238, 0xc8301c], 4);
    pot(f, 0.42, 0, 0.13, 0.2, 4);
    blades(f, 0.42, 0.16, 0, 34, 0.36, 0.1, 0.006, [0x5f9a3e, 0x7ab04a], 6);
    f.pop();
    pot(f, -0.45, 0.2, 0.14, 0.22, 3);
    blades(f, -0.45, 0.18, 0.2, 20, 0.6, 0.5, 0.012, [0x7a9a4a, 0x6a8a3e], 8);
    pot(f, 0.12, 0.2, 0.17, 0.2, 0);
    bush(f, 0.12, 0.15, 0.2, 0.2, 0.14, 50, 0.08, [0x6a9a3e, 0x4f8238, 0xf2c21c], 10);
    f.ink(0x2f6ea8, M.plastic).lathe([[0.09, 0], [0.1, 0.2], [0.09, 0.22], [0.02, 0.23]], 10, 0.58, 0, 0.2).tube([[0.66, 0.05, 0.2], [0.78, 0.2, 0.2], [0.82, 0.24, 0.2]], [0.018, 0.012, 0.025], 6);
  }, // prettier-ignore
  // two big glazed jars with lotus and papyrus
  potsLotus: (f) => {
    stain(f, 0, 0, 1.5, 1);
    for (const [x, z, s, c] of [[-0.35, 0, 1, 0x3a2418], [0.38, 0.05, 0.86, 0x24382e]]) {
      f.ink(c, M.sheen).lathe([[0.17, 0], [0.31, 0.2], [0.34, 0.38], [0.3, 0.5], [0.34, 0.53], [0.29, 0.53], [0.28, 0.46]].map(([a, b]) => [a * s, b * s]), 20, x, 0, z);
      f.ink(0x1a2a22, M.liquid).disc(x, 0.47 * s, z, 0.285 * s, 0, 16, 'y');
    }
    const R = rnd(4);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        h = 0.62 + (i % 4) * 0.14,
        x = -0.35 + Math.cos(a) * 0.2,
        z = Math.sin(a) * 0.2,
        r = R.in(0.09, 0.14);
      f.ink(0x5f8238, M.plastic).rod([-0.35 + Math.cos(a) * 0.1, 0.46, Math.sin(a) * 0.1], [x, h, z], 0.006, undefined, 4);
      if (i % 4 === 3) f.ink(0xe87aa0, M.flower).ball(x, h + 0.05, z, 0.045, 0.065, 0.045, 8);
      else f.hang(() => 0.35, () => f.push().move(x, h, z).turn(a).tilt(R.in(-0.35, 0.35), R.in(-0.3, 0.3)).ink([0x4f8a4a, 0x5f9a52][i % 2], M.leaf).lathe([[0, 0], [r * 0.6, 0.012], [r, 0.05]].reverse(), 12).pop());
    }
    blades(f, 0.38, 0.38, 0.05, 16, 0.85, 0.35, 0.007, [0x5f8a3a, 0x7a9a4a], 5);
  }, // prettier-ignore
  // where a cook shop washes up: bowls, a rack of plates, a hose, water on the ground
  washing: (f) => {
    stain(f, 0, 0.1, 2.4, 1.6, 0x24211d);
    stain(f, 0.25, 0.42, 1.3, 0.7, 0x1a1c1c, true);
    tub(f, -0.5, 0.12, 0.29, 0.2, TUBS[0], 0xb9c4bc);
    plates(f, -0.56, 0.1, 0.1, 6);
    bowl(f, -0.38, 0.12, 0.2, 0.08);
    tub(f, 0.12, 0.2, 0.27, 0.19, TUBS[1], 0x8a9a94);
    tub(f, 0.66, 0.1, 0.16, 0.28, TUBS[2]);
    f.ink(STEEL, M.chrome).tube([[0.5, 0.28, 0.1], [0.56, 0.46, 0.1], [0.76, 0.46, 0.1], [0.82, 0.28, 0.1]], 0.004, 4);
    // rack
    f.ink(STEEL, M.steel);
    for (const x of [-0.7, 0.3]) for (const z of [-0.42, -0.18]) f.rod([x, 0, z], [x, 0.95, z], 0.012, undefined, 5);
    for (const y of [0.42, 0.9]) {
      for (const z of [-0.42, -0.3, -0.18]) f.rod([-0.7, y, z], [0.3, y, z], 0.007, undefined, 4);
      for (let i = 0; i < 12; i++) f.push().move(-0.62 + i * 0.076, y + 0.115, -0.3).tilt(0, Math.PI / 2 - 0.14).ink(i % 4 ? 0xe9e6da : 0x9ad0a8, M.sheen).lathe([[0, 0], [0.06, 0], [0.11, 0.018]], 12).pop();
    }
    f.ink(0xc6cbcd, M.chrome).lathe([[0.17, 0], [0.18, 0.02], [0.18, 0.24], [0.19, 0.25]], 16, -0.2, 0.95, -0.3).ink(0x2f9a4a, M.plastic);
    const hose = [];
    for (let i = 0; i <= 22; i++) hose.push([0.75 + Math.cos(i * 0.62) * (0.2 + i * 0.004), 0.02 + i * 0.002, -0.2 + Math.sin(i * 0.62) * (0.2 + i * 0.004)]);
    f.tube([...hose, [0.6, 0.02, 0.35], [0.3, 0.02, 0.55]], 0.011, 5);
    stool(f, -0.12, 0.62, 0xc8321e, 0.24);
    f.ink(0x3a9a5a, M.plastic).box(0.42, 0, 0.36, 0.1, 0.17, 0.06, { r: 0.012 });
  }, // prettier-ignore
  // stools in stacks, folded tables leaning together, for the evening
  stools: (f) => {
    for (const [x, z, n, c] of [[-0.55, 0, 7, 0xc8321e], [-0.17, 0.04, 5, 0x2f6ea8], [0.2, -0.02, 6, 0xc8321e]]) {
      f.push().move(x, 0, z).turn(x * 0.6);
      for (let i = 0; i < n; i++) f.push().move(0, i * 0.075, 0), i ? f.ink(i === 3 ? 0xf2c21c : c, M.plastic).box(0, 0.355, 0, 0.29, 0.08, 0.29, { top: 1.03, r: 0.01 }) : stool(f, 0, 0, c), f.pop();
      f.pop();
    }
    for (let i = 0; i < 3; i++) f.push().move(0.72 + i * 0.045, 0, 0).tilt(0, -0.14).ink(0xc3c8ca, M.steel).box(0, 0.02, 0, 0.028, 0.95, 0.62, { r: 0.006 }).ink(0x8f9598, M.steel).box(-0.02, 0.1, 0.2, 0.012, 0.75, 0.02).box(-0.02, 0.1, -0.2, 0.012, 0.75, 0.02).pop();
  }, // prettier-ignore
  laundry: laundry(0),
  laundry2: laundry(1),
  laundry3: laundry(2),
  laundry4: laundry(3),
  laundryRack: laundry(),
  // before a village shop: brooms, a rack of snacks, plastic ware on hooks
  sundries: (f) => {
    f.ink(STEEL, M.steel);
    for (const x of [-0.6, 0.6]) f.rod([x, 0, -0.2], [x, 1.75, -0.2], 0.014, undefined, 5).rod([x, 0, 0.2], [x, 0.7, 0.2], 0.014, undefined, 5);
    for (const y of [1.74, 1.2]) f.rod([-0.62, y, -0.2], [0.62, y, -0.2], 0.01, undefined, 5);
    const R = rnd(6),
      P = [0xe0301c, 0xf2b81c, 0x2f8fd0, 0x3fa84a, 0x8a3ab0, 0xf07a1c, 0xe9437a];
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 9; i += f.q > 1 ? 3 : 1) {
        const x = -0.54 + i * 0.135,
          c = R.pick(P),
          t = 1.72 - r * 0.54;
        f.hang((_, y) => (t - y) * 0.9, () => {
          for (let k = 0; k < 4; k++) f.ink(c, M.plastic).hull([[-0.05, t - 0.1 - k * 0.118, 0.004, 0.05, -0.18], [0, t - 0.1 - k * 0.118, 0.024, 0.054, -0.18], [0.05, t - 0.1 - k * 0.118, 0.004, 0.05, -0.18]].map(([a, ...b]) => [a + x, ...b]), 6, false).ink(0xf4efe0, M.plastic).face(x, t - 0.09 - k * 0.118, -0.153, 0.05, 0.025, 2);
        });
      }
    for (const y of [0.38, 0.68]) f.ink(0xb9bec0, M.steel).box(0, y, 0, 1.2, 0.015, 0.4);
    for (let i = 0; i < 12; i++) f.ink(R.pick(P), M.card).box(-0.5 + (i % 6) * 0.2, 0.7 + (i > 5 ? 0 : 0), i > 5 ? 0.09 : -0.08, 0.16, R.in(0.12, 0.22), 0.13);
    for (let i = 0; i < 5; i++) f.ink(TUBS[i], M.plastic).lathe([[0.08, 0], [0.11, 0.18], [0.115, 0.18]], 11, -0.46 + i * 0.23, 0.4, 0);
    broom(f, 0.72, -0.05, 0.4);
    broom(f, 0.82, 0.02, 0.7, 0.15);
    broom(f, 0.77, -0.16, 0.2, 0.1);
    f.ink(0x3a6fb5, M.plastic).lathe([[0.12, 0], [0.15, 0.26], [0.16, 0.26]], 13, -0.78, 0, 0.1).lathe([[0.11, 0.05], [0.14, 0.3], [0.15, 0.3]], 13, -0.78, 0, 0.1);
  }, // prettier-ignore
  // twenty litres of drinking water each, full and empty
  jugs: (f) => {
    const J = (x, y, z, c = 0xa9d4ea) => f.ink(c, M.liquid).lathe([[0.12, 0], [0.135, 0.02], [0.135, 0.13], [0.128, 0.15], [0.135, 0.17], [0.135, 0.33], [0.11, 0.4], [0.035, 0.43], [0.035, 0.48]], 14, x, y, z).ink(0x2f6ea8, M.plastic).lathe([[0.042, 0.45], [0.042, 0.5], [0, 0.5]], 9, x, y, z);
    f.ink(0x55595b, M.steel).box(0, 0.06, 0, 1.25, 0.02, 0.62);
    for (let i = 0; i < 4; i++) for (const z of [-0.15, 0.15]) J(-0.45 + i * 0.3, 0.08, z, i % 3 ? 0xa9d4ea : 0xc4dfe8);
    for (let i = 0; i < 3; i++) J(-0.42 + i * 0.3, 0.58, -0.14);
    crate(f, 0.95, 0, 0.02, 0xc8321e, 0.1);
    crate(f, 0.95, 0.3, 0.02, 0xc8321e, -0.05);
    for (let i = 0; i < 8 && f.q < 1; i++) bottle(f, 0.77 + (i % 4) * 0.115, 0.34, -0.06 + (i >> 2) * 0.16, 0.034, 0.25, i % 3 ? 0x3a1c0e : 0x4a7a3a, 0xe9e6da);
  }, // prettier-ignore
  // a grandfather's corner: two chairs, a low table with glasses and a radio
  corner: (f) => {
    for (const [x, a, c] of [[-0.55, 0.5, 0x2f6ea8], [0.55, -0.45, 0xe9e6da]]) {
      f.push().move(x, 0, -0.1).turn(a).ink(c, M.plastic);
      for (const s of [-1, 1]) for (const t of [-1, 1]) f.rod([s * 0.24, 0, t * 0.22], [s * 0.2, 0.41, t * 0.19], 0.02, 0.024, 5);
      f.box(0, 0.4, 0, 0.46, 0.035, 0.44, { r: 0.012 });
      for (const s of [-1, 1]) f.tube([[s * 0.22, 0.42, 0.18], [s * 0.26, 0.63, 0.17], [s * 0.26, 0.65, -0.05], [s * 0.23, 0.64, -0.2]], 0.018, 5);
      for (let i = 0; i < 5; i++) f.push().move(-0.16 + i * 0.08, 0.42, -0.2).tilt(-0.2).box(0, 0, 0, 0.05, 0.44, 0.014).pop();
      f.push().move(0, 0.42, -0.2).tilt(-0.2).box(0, 0.42, 0, 0.44, 0.07, 0.02, { r: 0.008 }).pop();
      f.pop();
    }
    table(f, 0, 0.1, 0.5, 0.42, 0.46, false, 0xb9a47a);
    jar(f, -0.1, 0.46, 0.05, 0.032, 0.11, 0xd8741c, 0);
    jar(f, 0.05, 0.46, 0.18, 0.032, 0.11, 0xd8741c, 0);
    f.ink(0x23262a, M.plastic).box(0.13, 0.46, 0.02, 0.2, 0.12, 0.07, { r: 0.01 }).ink(STEEL, M.chrome).rod([0.2, 0.58, 0.01], [0.28, 0.86, 0], 0.003, undefined, 4).disc(0.08, 0.52, 0.056, 0.035, 0, 10);
    f.ink(0xe9e2c8, M.card).push().move(-0.14, 0.462, 0.2).turn(0.3).box(0, 0, 0, 0.2, 0.004, 0.15).pop();
  }, // prettier-ignore
  // a heap of sand with its shovel, some bricks, a bag of cement
  sand: (f) => {
    stain(f, 0, 0, 2.6, 1.9, 0x8a7a5e);
    f.ink(0xa8926a, M.earth).lathe([[1.0, 0], [0.7, 0.18], [0.34, 0.42], [0.1, 0.52], [0, 0.53]], 18, 0, 0, 0, { ry: 0.72 });
    f.push().move(0.2, 0.36, 0.1).tilt(0.5, 0.2).ink(0x6d7274, M.steel).box(0, -0.12, 0, 0.2, 0.26, 0.012, { top: 1.1 }).ink(0xb9924e, M.wood).rod([0, 0.12, 0], [0, 1.05, 0], 0.016, undefined, 6).box(0, 1.03, 0, 0.12, 0.03, 0.03).pop();
    f.ink(0x9a4a30, M.concrete);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 5 - k; i++) f.box(-1.15 + i * 0.13 - 0.1 + k * 0.05, k * 0.062, 0.32 + (k % 2) * 0.02, 0.11, 0.058, 0.22);
    f.ink(0xb9b2a4, M.card).push().move(1.02, 0, -0.1).turn(0.3).hull([[-0.32, 0.08, 0.16, 0.05], [-0.2, 0.09, 0.21, 0.09], [0.2, 0.09, 0.21, 0.09], [0.32, 0.08, 0.16, 0.05]], 9, true, 3).pop();
  }, // prettier-ignore
  // tall cloths on whips before a shop that has something to sell
  whips: (f) => {
    [[-0.6, 0], [0, 5], [0.6, 3]].forEach(([x, i]) => {
      f.ink(0x55595b, M.concrete).box(x, 0, 0, 0.3, 0.06, 0.3, { r: 0.01 });
      f.ink(0xd8d8d4, M.plastic).tube([[x, 0.05, 0], [x, 1.8, 0], [x + 0.06, 2.35, 0], [x + 0.3, 2.62, 0], [x + 0.44, 2.6, 0]], [0.013, 0.011, 0.009, 0.007, 0.005], 5);
      f.ink([TINT, WHITE, TINT][Math.abs(i) % 3], M.cloth);
      f.hang((px, y) => ((px - x) / 0.44) * (1.1 - (y - 0.7) / 2.4), () => f.sheet([x + 0.012, 0.75, 0], [x + 0.4, 0.8, 0], [x + 0.43, 2.55, 0], [x + 0.02, 2.0, 0], 4, 6, (u, v) => [0, 0, 0.05 * Math.sin(v * 7 + u * 3) * u]));
      f.hang((px, y) => ((px - x) / 0.44) * (1.1 - (y - 0.7) / 2.4), () => print(f, x + 0.21, 1.4, 0.022, 0.34, 0.9, 2, 'poster', i));
    });
  }, // prettier-ignore
  // two bamboo poles in tins of concrete and a string of bulbs between them, over the tables of an evening
  bulbs: (f) => {
    for (const s of [-1, 1]) {
      f.ink(0x5a6a72, M.paint).lathe([[0.13, 0], [0.13, 0.3], [0.12, 0.3]], 12, s * 2.6, 0, 0).ink(0x9a958a, M.concrete).disc(s * 2.6, 0.29, 0, 0.12, 0, 10, 'y');
      f.ink(0x6a5636, M.wood).rod([s * 2.6, 0.2, 0], [s * 2.66, 2.75, 0], 0.028, 0.022, 7);
    }
    string(f, [-2.66, 2.7, 0], [2.66, 2.7, 0], 9, 0.34, 0.55);
  }, // prettier-ignore
  // ---- on the poles ----
  // the meters of a dozen households with their bird's nest of wire
  meters: (f) => {
    const R = rnd(31);
    f.ink(0x8a7a5a, M.wood).box(0, 2.55, 0.2, 0.9, 1.0, 0.03);
    for (let i = 0; i < 8; i++) {
      const x = -0.32 + (i % 4) * 0.21,
        y = 2.62 + (i >> 2) * 0.44;
      f.ink(0x9aa0a2, M.paint).box(x, y, 0.265, 0.16, 0.26, 0.1, { r: 0.012 });
      f.push().move(x, y + 0.16, 0.315).tilt(Math.PI / 2).ink(0xe4eaec, M.sheen).lathe([[0.062, 0], [0.058, 0.035], [0, 0.042]], 12).pop();
      f.ink(R.pick([0x17181b, 0x17181b, 0x55595b, 0xb9b4a4]), M.rubber).tube(soft(f, [[x, y, 0.27], [x + R.in(-0.05, 0.05), y - 0.12, 0.3 + R() * 0.08], [x + R.in(-0.2, 0.2), y - R.in(0.15, 0.3), 0.3], [R.in(-0.1, 0.1), 3.7, 0.24], [0, 5.2, 0.14]]), 0.007, 4);
    }
    for (let i = 0; i < 9; i++) f.ink(i % 4 ? 0x17181b : 0x8a3a1c, M.rubber).tube(soft(f, [[R.in(-0.4, 0.4), 3.55, 0.22], [R.in(-0.5, 0.5), R.in(3.7, 4.3), R.in(0.25, 0.42)], [R.in(-0.3, 0.3), R.in(4.2, 5.4), R.in(0.2, 0.36)], [R.in(-0.1, 0.1), 6.6, 0.2]]), 0.008, 4);
  }, // prettier-ignore
  // hanks of cable, boxes, and the ends that somebody will come back for
  nest: (f) => {
    const R = rnd(17);
    for (let h = 0; h < 5; h++) {
      const x = R.in(-0.75, 0.75),
        y = R.in(6.1, 7.2),
        r = R.in(0.18, 0.4),
        z = R.in(0.22, 0.42);
      for (let k = 0; k < (f.q > 1 ? 1 : f.q ? 2 : 4); k++) f.ink(R.is(0.12) ? 0xa8541c : 0x17181b, M.rubber).tube(Array.from({ length: 17 }, (_, i) => [x + Math.cos(i * 0.393) * (r + R.in(-0.03, 0.03)), y + Math.sin(i * 0.393) * (r * 1.25 + k * 0.018), z + k * 0.02 + 0.03 * Math.sin(i + k)]), 0.0085, 4);
    }
    for (let i = 0; i < (f.q > 1 ? 4 : 12); i++) {
      const x = R.in(-1.4, 1.4),
        y = R.in(7.3, 7.95),
        l = R.in(0.5, 2.6);
      f.ink(R.is(0.15) ? 0x24406a : 0x17181b, M.rubber).tube(soft(f, [[x, y, 0.32], [x + R.in(-0.1, 0.1), y - l * 0.4, 0.36], [x + R.in(-0.25, 0.25), y - l * 0.8, 0.34], [x + R.in(-0.35, 0.35), y - l, 0.3 + R() * 0.1]]), 0.007, 4);
    }
    for (const [x, y, w, h] of [[-0.55, 7.3, 0.3, 0.42], [0.62, 7.45, 0.36, 0.26], [0.28, 6.5, 0.24, 0.34]]) f.ink(0x2a2c30, M.plastic).box(x, y, 0.4, w, h, 0.14, { r: 0.015 }).ink(0xd8d4c8, M.card).box(x, y + h * 0.3, 0.473, w * 0.5, h * 0.25, 0.004);
  }, // prettier-ignore
  // notes taped round a pole: rooms to let, lost cats, courses
  notes: (f) => {
    const R = rnd(13);
    for (let i = 0; i < 6; i++) {
      const w = R.in(0.15, 0.21),
        s = i % 3;
      f.push().turn(s === 0 ? 0 : s === 1 ? Math.PI / 2 : -Math.PI / 2).move(R.in(-0.03, 0.03), 1.5 + (i >> 1) * 0.27 + R.in(-0.04, 0.04), s ? 0.163 : 0.137).tilt(0, R.in(-0.09, 0.09));
      f.hang((_, y) => (y < -0.08 ? 0.3 : 0), () => print(f, 0, 0, 0, w, w * 1.4, 2, 'poster', 8 + (i % 8)));
      f.pop();
    }
    for (let i = 0; i < 3; i++) f.ink(0xe9e6da, M.plastic).box(0, 1.42 + i * 0.27, 0, 0.318, 0.018, 0.262);
  }, // prettier-ignore
  // ---- on the ground ----
  leaves: (f) => {
    const R = rnd(41);
    for (let i = 0; i < (f.q ? 34 : 80); i++) {
      const r = Math.sqrt(R()) * 1.5,
        a = R() * TAU,
        s = R.in(0.035, 0.075) * (f.q ? 1.4 : 1);
      f.push().move(Math.cos(a) * r, 0.012, Math.sin(a) * r * 0.55).turn(R() * TAU).tilt(R.in(-0.25, 0.25), R.in(-0.25, 0.25));
      f.ink(R.pick([0x8a5a2a, 0xa8743a, 0x6a4524, 0xb99a4a, 0x7a7a34, 0x9a6a30]), M.leaf).quad([-s, 0.004, 0], [0, 0.012, s * 0.42], [s, 0.004, 0], [0, 0.012, -s * 0.42], null, [[0.5, 0], [1, 0.45], [0.5, 1], [0, 0.45]]);
      f.pop();
    }
  }, // prettier-ignore
  litter: (f) => {
    const R = rnd(47);
    stain(f, 0, 0, 1.3, 0.8);
    for (let i = 0; i < 9; i++) {
      const k = i % 4;
      f.push().move(R.in(-0.7, 0.7), 0, R.in(-0.35, 0.35)).turn(R() * TAU);
      if (k === 0) f.ink(0xd8e4e6, M.plastic).push().move(0, 0.035, 0).tilt(0, Math.PI / 2).lathe([[0.028, -0.055], [0.038, 0.055]], 8).pop().ink(R.pick([0xd83a3a, 0x2f9a4a]), M.plastic).rod([0.05, 0.03, 0], [0.2, 0.006, 0.03], 0.003, undefined, 3);
      else if (k === 1) f.ink(R.pick([0xf0c81c, 0xd8301c, 0x2f8fd0]), M.plastic).sheet([-0.07, 0.012, 0.05], [0.07, 0.012, 0.05], [0.07, 0.012, -0.05], [-0.07, 0.012, -0.05], 3, 2, (u, v) => [0, 0.016 * Math.sin(u * 9 + v * 4 + i), 0]);
      else if (k === 2) f.ink(0xe9e6da, M.card).sheet([-0.09, 0.01, 0.07], [0.09, 0.01, 0.07], [0.09, 0.01, -0.07], [-0.09, 0.01, -0.07], 3, 3, (u, v) => [0, 0.014 * Math.sin(u * 5 + v * 7 + i), 0]);
      else f.hang((_, y) => y * 9, () => f.ink(0xe4ecec, M.plastic).sheet([-0.12, 0.01, 0.09], [0.12, 0.01, 0.09], [0.08, 0.01, -0.1], [-0.08, 0.01, -0.1], 4, 4, (u, v) => [0, 0.05 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.01 * Math.sin(u * 14), 0]));
      f.pop();
    }
    for (let i = 0; i < 12; i++) f.ink(0xd8c8a0, M.card).push().move(R.in(-0.6, 0.6), 0.008, R.in(-0.3, 0.3)).turn(R() * TAU).box(0, 0, 0, 0.03, 0.008, 0.008).pop();
  }, // prettier-ignore
  weeds: (f) => {
    tuft(f, -0.45, 0, 0.25, 34, 0.2);
    tuft(f, 0.1, 0.03, 0.18, 26, 0.28);
    tuft(f, 0.55, -0.02, 0.22, 26, 0.16);
  },
  // oil where cars and scooters stand
  oil: (f) => {
    stain(f, 0, 0, 1.4, 0.9, 0x100f0e);
    stain(f, 0.5, 0.25, 0.6, 0.5, 0x100f0e);
  },
  puddle: (f) => stain(f, 0, 0, 1.9, 0.9, 0x201f1c, true),
  // ---- when they have gone home ----
  // a cart under its sheet, wheels locked together with a chain
  cartShut: (f) => {
    stain(f, 0, 0.1, 1.9, 1.4);
    for (const s of [-1, 1]) {
      f.ink(0x15161a, M.rubber).push().move(0.34, 0.32, s * 0.37).tilt(Math.PI / 2).lathe([[0.27, -0.018], [0.32, -0.012], [0.32, 0.012], [0.27, 0.018]], 18).pop();
      f.ink(STEEL, M.steel);
      for (let i = 0; i < 6; i++) f.rod([0.34, 0.32, s * 0.37], [0.34 + Math.cos(i * 1.05) * 0.27, 0.32 + Math.sin(i * 1.05) * 0.27, s * 0.37], 0.004, undefined, 3);
      f.rod([-0.55, 0.5, s * 0.25], [-0.55, 0.02, s * 0.25], 0.016, undefined, 5);
    }
    covered(f, 1.5, 0.82, 0.74, 0.46, 0x2c5078, 3);
    f.ink(STEEL, M.chrome).tube([[-0.74, 0.76, 0.22], [-0.98, 0.84, 0.22], [-0.98, 0.84, -0.22], [-0.74, 0.76, -0.22]], 0.015, 6);
    // the umbrella, shut, on top; bricks for the wheels; the chain
    f.ink(0xd8d8d4, M.steel).rod([-0.8, 1.42, -0.05], [0.95, 1.46, 0.02], 0.016, undefined, 6).ink(TINT, M.cloth).push().move(0.1, 1.45, 0).tilt(0, -Math.PI / 2).lathe([[0.02, -0.75], [0.075, -0.6], [0.06, 0.2], [0.02, 0.6]], 9).pop();
    f.ink(0x9a4a30, M.concrete).box(0.62, 0, 0.36, 0.2, 0.08, 0.1).box(0.05, 0, 0.36, 0.2, 0.08, 0.1);
    f.ink(STEEL, M.steel).tube([[0.2, 0.3, 0.38], [0.24, 0.14, 0.4], [0.4, 0.1, 0.41], [0.5, 0.2, 0.39]], 0.009, 5);
  }, // prettier-ignore
  // the table of a stand with its things under a sheet
  tableShut: (f) => {
    covered(f, 1.9, 0.78, 0.9, 0.06, 0x56684f, 5, 0.2);
    f.ink(0x9a958a, M.concrete);
    for (const [x, z] of [[-0.6, 0.2], [0.5, -0.1], [0.1, 0.25]]) f.box(x, 0.86, z, 0.19, 0.08, 0.1, { r: 0.008 });
  }, // prettier-ignore
  // a stand under a roof: cloths let down on all sides and tied, the table inside
  shedShut: (f) => {
    shed(f, 3.1, 1.75, 2.05, 2.4, 'thatch');
    const R = rnd(9);
    const drop = (a, b, top, n, col) => {
      for (let i = 0; i < n; i++) {
        const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          [x0, z0] = P(i / n),
          [x1, z1] = P((i + 1.04) / n),
          low = R.in(0.16, 0.42),
          nx = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
          nz = -(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
        f.ink(i % 2 ? col : [0x2f5fa8, 0x3a7a4a, 0xb9a98a][Math.floor(R() * 3)], M.cloth);
        f.hang((_, y) => Math.max(0, (1.1 - y) * 0.7), () => f.sheet([x0, low, z0], [x1, low + 0.03, z1], [x1, top, z1], [x0, top, z0], f.q > 1 ? 2 : 7, f.q > 1 ? 1 : 4, (u, v) => { const w = 0.045 * Math.sin(u * 13 + i * 2) * (1 - v * 0.7); return [nx * w, 0, nz * w]; }));
      }
    };
    drop([-1.55, 0.92], [1.55, 0.92], 2.36, 2, TINT);
    drop([-1.56, -0.88], [-1.56, 0.92], 2.1, 1, TINT);
    drop([1.56, 0.92], [1.56, -0.88], 2.1, 1, TINT);
    drop([1.55, -0.9], [-1.55, -0.9], 2.02, 2, TINT);
    f.ink(0xe9c23a, M.plastic).tube([[-1.6, 0.95, 0.99], [0, 0.88, 1.01], [1.6, 0.95, 0.99]], 0.007, 4);
    f.ink(0x9a958a, M.concrete).box(-0.8, 0, 1.0, 0.19, 0.1, 0.1).box(0.9, 0, 1.0, 0.19, 0.1, 0.1);
  }, // prettier-ignore
};
