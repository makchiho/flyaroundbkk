// Houses for the guardian spirits, a tree held in honour, offerings; salas under tiled gables. Front is +z, towards the road.
import { M, rnd, print, sign, heap, garland, tube } from './parts.js';
export const CONC = 0xb3aea2,
  GOLD = 0xd9a441;
const TAU = Math.PI * 2;
// a Thai roof: gables one behind and above the other, steep over a flatter skirt, gilded edges, a hook at each end of the ridge
export function thaiRoof(f, l, w, y, h, { tiers = 2, tile = 0xb5442a, edge = 0x1f6a3f, rim = GOLD, along = 'x' } = {}) {
  const fine = Math.max(1, 3.6 / l); // the tiles of a small roof are small
  f.push().move(0, y, 0);
  if (along === 'z') f.turn(Math.PI / 2);
  for (let t = 0; t < tiers; t++) {
    const L = l * (1 - t * 0.24),
      up = t * h * 0.17,
      W = w * (1 - t * 0.06);
    for (const s of [-1, 1]) {
      const a = [W * 0.5 * s, up],
        b = [W * 0.26 * s, h * 0.42 + up],
        c = [0, h + up],
        dip = (u, v) => [0, -0.05 * h * Math.sin(v * Math.PI), 0];
      for (const [p, q, col] of [[a, b, edge], [b, c, tile]]) {
        f.ink(col, M.tile).sheet([(-L / 2) * s, p[1], p[0]], [(L / 2) * s, p[1], p[0]], [(L / 2) * s, q[1], q[0]], [(-L / 2) * s, q[1], q[0]], 1, 3, dip, col === edge ? [0, 0, L * fine, 0.42 * h * fine] : [0, 0.29, L * fine, 0.29 + 0.75 * h * fine]);
      }
      for (const e of [-1, 1]) {
        const x = (e * L) / 2,
          half = (p, q) => [x, (p[1] + q[1]) / 2 - 0.03 * h, (p[0] + q[0]) / 2];
        f.ink(rim, M.gold).tube([[x, a[1], a[0]], half(a, b), [x, b[1], b[0]], half(b, c), [x, c[1], c[0]]], h * 0.035, 5);
        f.tube([[x, a[1], a[0]], [x, a[1] + h * 0.06, a[0] + s * h * 0.1], [x, a[1] + h * 0.2, a[0] + s * h * 0.12]], [h * 0.03, h * 0.028, h * 0.006], 5);
      }
    }
    for (const e of [-1, 1]) {
      const x = (e * L) / 2 - e * 0.02,
        g = [[x, up, -W * 0.46], [x, up, W * 0.46], [x, h * 0.4 + up, W * 0.24], [x, h * 0.94 + up, 0], [x, h * 0.4 + up, -W * 0.24]];
      f.ink(0x8a1f1c, M.paint);
      for (let i = 1; i + 1 < g.length; i++) f.tri(...(e > 0 ? [g[0], g[i + 1], g[i]] : [g[0], g[i], g[i + 1]]));
      const X = (e * L) / 2;
      // the finial: a slender neck that sways out, back and up to a point
      const K = [[0, 1], [0.045, 1.1], [0.07, 1.2], [0.06, 1.3], [0.015, 1.4], [-0.02, 1.47], [-0.01, 1.55], [0.035, 1.62], [0.075, 1.68]];
      f.ink(rim, M.gold).tube(K.map(([a, b]) => [X + e * h * a, h * b + up, 0]), [0.036, 0.04, 0.043, 0.036, 0.028, 0.024, 0.02, 0.013, 0.003].map((v) => v * h), 7);
      // gilded scrolls on the gable, a lotus bud in their middle
      if (t === 0 && f.q < 2 && W > 0.3) {
        const G = X - e * 0.02 + e * h * 0.012,
          P = (a, b) => [G, up + h * b, W * a];
        f.tube([P(-0.4, 0.05), P(0.4, 0.05)], h * 0.012, 5);
        f.push().move(...P(0, 0.12)).size(0.35, 1, 1).lathe([[0, 0], [0.05, 0.05], [0.06, 0.11], [0.035, 0.2], [0, 0.32]].map(([a, b]) => [a * h, b * h]), 9).pop();
        for (const s of [-1, 1]) {
          const curl = (z, y, r, w, n0) => f.tube(Array.from({ length: 12 }, (_, i) => { const a = n0 + i * 0.52, q = r * (1 - i / 14); return P(s * (z + (Math.cos(a) * q * h) / W), y + Math.sin(a) * q); }), Array.from({ length: 12 }, (_, i) => w * h * (1 - i / 16)), 5);
          curl(0.13, 0.2, 0.085, 0.013, -1.6);
          curl(0.24, 0.15, 0.062, 0.011, -1.6);
          curl(0.325, 0.12, 0.04, 0.009, -1.6);
          curl(0.08, 0.42, 0.06, 0.01, -1.2);
        }
        f.push().move(...P(0, 0.6)).size(0.35, 1, 1).ball(0, 0, 0, h * 0.03, h * 0.05, h * 0.03, 8).pop();
      }
    }
  }
  return f.pop();
} // prettier-ignore
// red soda with its label and its straw
function soda(f, x, y, z, s = 1) {
  const P = [[0.024, 0], [0.028, 0.006], [0.0285, 0.03], [0.026, 0.05], [0.0285, 0.075], [0.028, 0.105], [0.019, 0.14], [0.0125, 0.16], [0.0115, 0.186]].map((a) => [a[0] * s, a[1] * s]);
  f.ink(0xd01424, M.liquid).lathe(P, 14, x, y, z);
  if (f.q > 0) return f.ink(0xf4f4f0, M.plastic).rod([x, y + 0.17 * s, z], [x + 0.018 * s, y + 0.27 * s, z], 0.004 * s, undefined, 4);
  f.ink(0xf4efe0, M.card).lathe([[0.0292 * s, 0.07 * s], [0.0292 * s, 0.1 * s]], 14, x, y, z).ink(0x1f5aa8, M.card).lathe([[0.0296 * s, 0.08 * s], [0.0296 * s, 0.09 * s]], 14, x, y, z);
  f.ink(0xe9e8e2, M.sheen).lathe([[0.0125 * s, 0.183 * s], [0.0145 * s, 0.187 * s], [0.0135 * s, 0.193 * s], [0.009 * s, 0.193 * s]], 10, x, y, z);
  // a striped straw with its bend
  const T = [[0, 0.12], [0.006, 0.225], [0.014, 0.245], [0.034, 0.262]];
  f.ink(0xf4f4f0, M.plastic).tube(T.map(([a, b]) => [x + a * s, y + b * s, z]), 0.0036 * s, 6);
  for (const k of [0.2, 0.215, 0.23]) f.ink(0xe0303a, M.plastic).lathe([[0.0041 * s, k * s], [0.0041 * s, (k + 0.007) * s]], 6, x + 0.0055 * s, y, z);
} // prettier-ignore
// what people bring: incense in its pot, red soda, fruit, candles, betel, a glass of water, small dancers
function offerings(f, y, z, l, seed = 1) {
  const R = rnd(seed);
  f.ink(0x2f5f9a, M.sheen).lathe([[0.03, 0], [0.036, 0.006], [0.054, 0.028], [0.057, 0.045], [0.05, 0.066], [0.055, 0.074], [0.049, 0.074], [0.046, 0.06]], 20, 0, y, z);
  f.ink(0xe9e2cc, M.sheen).lathe([[0.0575, 0.04], [0.0575, 0.046]], 20, 0, y, z);
  f.ink(0xc9bda4, M.grain).lathe([[0.047, 0.062], [0.03, 0.069], [0, 0.072]], 14, 0, y, z);
  for (let i = 0; i < 14; i++) {
    const a = R() * TAU,
      r = 0.006 + R() * 0.032,
      x = Math.cos(a) * r,
      q = Math.sin(a) * r,
      h = R.in(0.11, 0.2),
      P = (t) => [x * (1 + 0.6 * t), y + 0.062 + (h - 0.062) * t, z + q * (1 + 0.6 * t)],
      m = R.in(0.3, 0.95);
    f.ink(0xa8281c, M.wood).rod(P(0), P(0.35), 0.0014, undefined, 3);
    f.ink([0x8a6a42, 0x7a5a3a, 0x9a4a2a][i % 3], M.earth).rod(P(0.35), P(0.35 + 0.65 * m), 0.0017, undefined, 4);
    if (i % 3 === 0) f.ink(0xffffff, M.ember).ball(...P(0.36 + 0.65 * m), 0.0034, 0.0045, 0.0034, 5);
    else if (i % 3 === 1) f.ink(0xb9b4aa, M.earth).tube([P(0.35 + 0.65 * m), P(0.35 + 0.65 * m + 0.12).map((v, k) => v + (k ? 0 : 0.006)), P(0.35 + 0.65 * m + 0.16).map((v, k) => v + (k ? 0 : 0.016))], 0.0014, 4);
  }
  for (let i = 0; i < 3; i++) soda(f, -l * 0.36 + i * 0.07, y, z + R.in(-0.02, 0.03), 0.92);
  // a tray on a foot: oranges, a hand of bananas, a dragon fruit
  const px = l * 0.27;
  f.ink(GOLD, M.gold).lathe([[0.045, 0], [0.04, 0.006], [0.016, 0.014], [0.018, 0.03], [0.07, 0.042], [0.088, 0.054], [0.084, 0.054], [0.06, 0.046], [0, 0.044]], 22, px, y, z);
  if (f.q > 1) f.ink(0xe88a1c, M.fruit).ball(px, y + 0.075, z, 0.06, 0.04, 0.05, 6);
  else {
    for (const [u, v, w] of [[-0.036, 0.02, 0], [0.012, 0.034, 0], [-0.012, -0.022, 0], [-0.012, 0.012, 0.034]]) f.ink(R.pick([0xf08a1c, 0xe87a14]), M.fruit).ball(px + u, y + 0.07 + w, z + v, 0.0245, 0.0225, 0.0245, 13).ink(0x3f6f2c, M.leaf).disc(px + u, y + 0.0928 + w, z + v, 0.005, 0, 5, 'y');
    for (let i = 0; i < 5; i++) f.ink(0xe9bf2c, M.fruit).tube([[px + 0.028, y + 0.115, z - 0.03 + i * 0.004], [px + 0.052, y + 0.1, z - 0.046 + i * 0.018], [px + 0.062, y + 0.07, z - 0.054 + i * 0.023], [px + 0.05, y + 0.052, z - 0.05 + i * 0.022]], [0.004, 0.0095, 0.0095, 0.003], 8);
    f.ink(0xd8306a, M.fruit).ball(px + 0.006, y + 0.078, z - 0.052, 0.03, 0.027, 0.026, 12);
    for (let i = 0; i < 9; i++) { const a = i * 2.4; f.ink(0x7fae3c, M.leaf).tri([px + 0.006 + Math.cos(a) * 0.024, y + 0.066 + (i % 3) * 0.013, z - 0.052 + Math.sin(a) * 0.022], [px + 0.006 + Math.cos(a + 0.4) * 0.024, y + 0.066 + (i % 3) * 0.013, z - 0.052 + Math.sin(a + 0.4) * 0.022], [px + 0.006 + Math.cos(a + 0.2) * 0.038, y + 0.084 + (i % 3) * 0.013, z - 0.052 + Math.sin(a + 0.2) * 0.035]); }
  }
  // candles, burnt down unevenly, with their wax; a glass of water
  for (const [x, h] of [[-0.09, 0.075], [0.09, 0.055]]) {
    f.ink(0xf0dfa0, M.fruit).lathe([[0.017, 0], [0.012, 0.004], [0.0078, 0.008], [0.0078, h], [0.006, h + 0.002], [0, h - 0.002]], 9, x, y, z + 0.035);
    f.rod([x + 0.007, y + h, z + 0.036], [x + 0.0085, y + h * 0.45, z + 0.037], 0.0025, 0.0035, 5);
    f.ink(0x1a1512, M.dark).rod([x, y + h - 0.002, z + 0.035], [x + 0.002, y + h + 0.008, z + 0.035], 0.0011, undefined, 3);
  }
  if (f.q < 1) f.ink(0xd8e6e6, M.glass).lathe([[0.017, 0], [0.021, 0.055]], 14, l * 0.13, y, z + 0.06).ink(0xb9d0d0, M.liquid).lathe([[0.016, 0.003], [0.019, 0.042], [0, 0.042]], 12, l * 0.13, y, z + 0.06);
  // two dancers with their crowns, arms bent as in the dance
  for (const [x, c, d] of [[-l * 0.44, 0xd8a03a, 1], [l * 0.42, 0xc0341a, -1]]) {
    f.ink(c, M.paint).lathe([[0.021, 0], [0.022, 0.004], [0.016, 0.03], [0.0145, 0.052], [0.0085, 0.07], [0.0135, 0.092], [0.011, 0.104], [0.004, 0.11]], 12, x, y, z - 0.04);
    f.ink(GOLD, M.gold).lathe([[0.0148, 0.05], [0.0152, 0.056], [0.011, 0.064]], 12, x, y, z - 0.04).lathe([[0.0125, 0.098], [0.0165, 0.102], [0.0045, 0.108]], 12, x, y, z - 0.04);
    if (f.q < 1) for (const s of [-1, 1]) f.ink(0xe0b48a, M.paint).tube([[x + s * 0.012, y + 0.1, z - 0.04], [x + s * 0.03, y + 0.082 + (s === d ? 0.02 : -0.004), z - 0.034], [x + s * 0.024, y + 0.1 + (s === d ? 0.03 : 0), z - 0.022]], [0.0042, 0.0034, 0.0024], 6);
    f.ink(0xe0b48a, M.paint).ball(x, y + 0.122, z - 0.04, 0.0105, 0.0135, 0.0105, 10);
    f.ink(GOLD, M.gold).lathe([[0.0115, 0.128], [0.009, 0.137], [0.0095, 0.139], [0.005, 0.15], [0.0012, 0.18]], 10, x, y, z - 0.04);
  }
} // prettier-ignore
// a small stone elephant with a cloth over its back
const elephant = (f, x, y, z, a, s, col = 0xd8d4c8) =>
  f.at(x, y, z, a, () => {
    f.size(s);
    f.ink(col, M.sheen).hull([[-0.34, 0.46, 0.02, 0.03], [-0.32, 0.45, 0.09, 0.1], [-0.24, 0.44, 0.14, 0.16], [-0.08, 0.42, 0.16, 0.175], [0.1, 0.43, 0.15, 0.17], [0.2, 0.47, 0.115, 0.14], [0.27, 0.52, 0.07, 0.1]], 13);
    for (const [u, k] of [[-0.21, -0.02], [0.13, 0.02]]) for (const v of [-0.085, 0.085]) f.tube([[u, 0.42, v * 0.9], [u + k * 0.4, 0.22, v], [u + k, 0.05, v], [u + k, 0, v]], [0.078, 0.058, 0.05, 0.062], 9);
    f.hull([[0.2, 0.58, 0.06, 0.07], [0.26, 0.6, 0.11, 0.125], [0.34, 0.6, 0.115, 0.13], [0.41, 0.56, 0.085, 0.1], [0.45, 0.52, 0.05, 0.065]], 12);
    f.tube([[0.41, 0.54, 0], [0.49, 0.44, 0], [0.52, 0.3, 0], [0.525, 0.17, 0], [0.56, 0.1, 0], [0.61, 0.11, 0]], [0.062, 0.052, 0.04, 0.031, 0.026, 0.02], 9);
    f.tube([[-0.33, 0.52, 0], [-0.38, 0.42, 0.01], [-0.385, 0.26, 0.02]], [0.014, 0.01, 0.012], 5);
    for (const v of [-1, 1]) {
      f.ink(col, M.sheen).push().move(0.27, 0.6, v * 0.105).turn(v * 0.5).ball(-0.06, -0.03, v * 0.02, 0.1, 0.13, 0.016, 11).pop();
      f.ink(0xf4efe0, M.sheen).tube([[0.42, 0.49, v * 0.055], [0.49, 0.43, v * 0.07], [0.54, 0.44, v * 0.065]], [0.014, 0.01, 0.003], 6);
      f.ink(0x17191b, M.sheen).ball(0.395, 0.62, v * 0.088, 0.009, 0.012, 0.006, 6);
    }
    f.ink(0xb3201a, M.cloth);
    const over = (d) => (u, v) => { const t = (u - 0.5) * 3.7; return [-0.2 + v * 0.27, 0.425 + Math.cos(t) * (0.178 + d), Math.sin(t) * (0.162 + d)]; };
    f.sheet([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 14, 3, over(0.008), [0, 0, 0.5, 0.3]);
    f.ink(GOLD, M.gold);
    for (const v of [0.02, 0.98]) f.tube(Array.from({ length: 11 }, (_, i) => over(0.01)(i / 10, v)), 0.009, 5);
  }); // prettier-ignore
// a length of bright cloth wound round a trunk or a pillar and knotted in front; R(y) half the trunk's width there, ry its depth
function wound(f, y, h, R, col, seed, { ry = 1, knot = 0, tails = 0.6 } = {}) {
  const D = rnd(seed),
    ph = D() * 6,
    turn = knot,
    k = h / 0.17, // folds as deep as the cloth is broad
    at = (u, v) => {
      const a = u * TAU,
        w = y + v * h + h * 0.13 * Math.sin(a * 2 + ph) + h * 0.07 * Math.sin(a * 5 + ph * 2),
        full = 0.006 + k * 0.03 * Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) ** 0.6, // it bulges between its edges
        fold = k * 0.011 * Math.sin(v * 13 + Math.sin(a * 2 + ph) * 1.6 + a) + k * 0.005 * Math.sin(a * 17 + v * 5 + ph),
        r = R(w) + full + fold;
      return [Math.sin(a) * r, w, Math.cos(a) * r * ry];
    };
  f.ink(col, M.cloth).sheet([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 40, 7, at, [0, 0, 3.4, h]);
  if (f.q > 1) return f;
  const [kx, ky, kz] = at(turn / TAU, 0.5);
  f.push().move(kx, ky, kz).turn(turn);
  f.ball(0, 0, 0.02 * k, h * 0.2, h * 0.27, 0.05 * k, 9);
  f.ball(h * 0.13, -h * 0.05, 0.03 * k, h * 0.13, h * 0.17, 0.035 * k, 7);
  for (const s of [-1, 1]) {
    // what is left over hangs down
    const l = tails * D.in(0.75, 1.1), w = h * 0.42, x = s * h * 0.12;
    f.hang((_, py) => Math.min(1, Math.max(0, (ky - py) / l)) * 0.8, () => f.sheet([x + s * l * 0.16 - w / 2, -l, 0.07 * k], [x + s * l * 0.16 + w / 2, -l + s * w * 0.3, 0.07 * k], [x + w * 0.3, 0, 0.03], [x - w * 0.3, 0, 0.03], 3, 7, (u, v) => [0.012 * Math.sin(v * 7 + s), 0, 0.022 * Math.sin(v * 9 + s * 2) * (1 - v) + 0.014 * Math.sin(u * 8)]));
  }
  return f.pop();
} // prettier-ignore
export const SHRINES = {
  // the house for the guardian of the place, on its one pillar, dressed for the day
  spirit: (f) => {
    f.ink(0x8a8f8c, M.sheen).box(0, 0, 0, 1.3, 0.16, 1.3, { r: 0.02 }).ink(0x9a9f9c, M.sheen).box(0, 0.16, 0, 0.9, 0.1, 0.9, { r: 0.02 });
    f.ink(0xf0ece0, M.sheen).lathe([[0.17, 0.26], [0.19, 0.32], [0.11, 0.4], [0.09, 0.62], [0.13, 0.7], [0.09, 0.78], [0.12, 0.98], [0.24, 1.1]], 16);
    f.ink(GOLD, M.gold);
    for (const y of [0.33, 0.7, 0.99]) f.lathe([[0.1, 0], [0.16, 0.012], [0.16, 0.03], [0.1, 0.045]], 16, 0, y, 0);
    f.ink(0xf0ece0, M.sheen).box(0, 1.1, 0, 0.92, 0.07, 0.86, { r: 0.012 }).ink(0xb3201a, M.paint).box(0, 1.17, 0, 0.86, 0.02, 0.8);
    f.ink(GOLD, M.gold).box(0, 1.27, -0.4, 0.86, 0.014, 0.014);
    for (const s of [-1, 1]) {
      f.box(0, 1.19, s * 0.4, 0.86, 0.014, 0.014).box(s * 0.43, 1.27, 0, 0.014, 0.014, 0.8);
      for (let i = 0; i < 7; i++) f.lathe([[0.008, 0], [0.013, 0.03], [0.008, 0.08]], 6, s * 0.43, 1.19, -0.39 + i * 0.13);
    }
    // the hall
    f.ink(0xf4f0e4, M.sheen).box(0, 1.19, -0.08, 0.44, 0.34, 0.36).ink(0x7a1c12, M.dark).box(0, 1.2, 0.102, 0.17, 0.26, 0.006, { sides: 1 });
    f.ink(GOLD, M.gold).box(0, 1.19, -0.08, 0.47, 0.03, 0.39).box(0, 1.5, -0.08, 0.47, 0.03, 0.39);
    for (const x of [-0.24, 0.24]) for (const z of [-0.28, 0.12, 0.24]) f.lathe([[0.018, 0], [0.013, 0.02], [0.013, 0.31], [0.02, 0.34]], 8, x, 1.19, z);
    for (const x of [-0.13, 0.13]) f.plate([[x - 0.035, 1.22], [x + 0.035, 1.22], [x + 0.035, 1.4], [x, 1.46], [x - 0.035, 1.4]], 0.104, 0.008);
    f.push().move(0, 0, -0.03);
    thaiRoof(f, 0.66, 0.68, 1.53, 0.34, { tiers: 3, tile: 0xb5381c });
    thaiRoof(f, 0.74, 0.44, 1.53, 0.3, { along: 'z', tile: 0xb5381c });
    f.ink(GOLD, M.gold).lathe([[0.1, 1.84], [0.07, 1.92], [0.085, 1.94], [0.05, 2.02], [0.06, 2.04], [0.03, 2.14], [0.035, 2.16], [0.008, 2.36], [0, 2.44]], 12);
    f.pop();
    f.lamp(0, 1.5, 0.3, 0.7);
    if (f.q > 2) return;
    offerings(f, 1.19, 0.31, 0.8, 3);
    garland(f, -0.24, 1.52, 0.27, 0.13, 0.22, { r: 0.012 });
    garland(f, 0.24, 1.52, 0.27, 0.13, 0.22, { r: 0.012, col: 0xf4f1e4 });
    // marigolds in swags along the ledge, long ones over its corners
    for (const [x0, x1, c] of [[-0.44, 0, 0xf0a412], [0, 0.44, 0xf7c51e]])
      f.hang((_, y) => (1.17 - y) * 3, () => f.ink(c, M.flower).tube(Array.from({ length: 9 }, (_, i) => [x0 + ((x1 - x0) * i) / 8, 1.165 - 0.13 * Math.sin((i / 8) * Math.PI), 0.445]), 0.015, 7));
    garland(f, -0.42, 1.18, 0.455, 0.09, 0.3, { r: 0.013, col: 0xf4f1e4 });
    garland(f, 0.42, 1.18, 0.455, 0.1, 0.36, { r: 0.015, col: 0xe8741c });
    // bright cloths round the pillar
    [[0.735, 0x38a852], [0.8, 0xf2c21c], [0.865, 0xe9437a]].forEach(([y, c], i) => wound(f, y, 0.075, () => 0.1, c, i + 3, { knot: [-0.5, 0.35, 0][i], tails: 0.3 }));
    elephant(f, -0.48, 0.16, 0.5, -1.2, 0.42);
    elephant(f, 0.48, 0.16, 0.5, -1.9, 0.42);
  }, // prettier-ignore
  // the old wooden kind on four legs, for the elders of the land; it often stands beside the other
  spiritOld: (f) => {
    const W = 0x7a4a24;
    f.ink(CONC, M.concrete).box(0, 0, 0, 1.25, 0.1, 1.15, { r: 0.02 }).ink(W, M.wood);
    for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) f.box(x, 0.1, z, 0.06, 0.86, 0.06);
    f.box(0, 0.94, 0.06, 0.98, 0.045, 0.92).box(0, 0.99, -0.12, 0.62, 0.4, 0.44);
    f.ink(0x23160c, M.dark).box(0, 1.01, 0.103, 0.24, 0.3, 0.006, { sides: 1 }).ink(W, M.wood);
    for (let i = 0; i < 8; i++) f.box(-0.46 + i * 0.131, 0.985, 0.5, 0.016, 0.13, 0.016);
    f.box(0, 1.11, 0.5, 0.96, 0.02, 0.025).box(-0.47, 1.11, 0.12, 0.02, 0.02, 0.76).box(0.47, 1.11, 0.12, 0.02, 0.02, 0.76);
    f.push().move(0, 0, -0.06);
    thaiRoof(f, 0.92, 0.92, 1.39, 0.42, { tile: 0x8a4a24, edge: 0x7a3f1e, rim: 0x9a6b3c });
    f.pop();
    offerings(f, 0.985, 0.34, 0.76, 8);
    garland(f, -0.3, 1.38, 0.4, 0.13, 0.2, { r: 0.012, col: 0xf4f1e4 });
    garland(f, 0.3, 1.38, 0.4, 0.13, 0.2, { r: 0.012 });
    // the little ladder
    f.ink(W, M.wood);
    for (const x of [-0.02, 0.18]) f.rod([x, 0.1, 0.72], [x, 0.95, 0.5], 0.018, undefined, 5);
    for (let i = 0; i < 5; i++) f.rod([-0.02, 0.24 + i * 0.16, 0.685 - i * 0.04], [0.18, 0.24 + i * 0.16, 0.685 - i * 0.04], 0.011, undefined, 4);
    f.lamp(0, 1.4, 0.4, 0.5);
  }, // prettier-ignore
  // an old fig tree held in honour: cloths of many colours round its trunk, a small altar between the roots
  treeShrine: (f) => {
    const R = rnd(17),
      BARK = 0x6a5c4a;
    f.ink(BARK, M.bark).lathe([[0.95, 0], [0.62, 0.35], [0.5, 1.0], [0.46, 2.2], [0.56, 3.0]], 15, 0, 0, 0, { ry: 0.86 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + R() * 0.3,
        c = Math.cos(a),
        s = Math.sin(a);
      f.tube([[c * 0.4, 0.9, s * 0.35], [c * 0.75, 0.3, s * 0.7], [c * 1.2, 0.06, s * 1.1], [c * R.in(1.5, 2.2), -0.05, s * R.in(1.4, 2)]], [0.14, 0.15, 0.1, 0.03], 7);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.3,
        l = R.in(2.2, 3.4),
        c = Math.cos(a) * l,
        s = Math.sin(a) * l,
        h = R.in(4.6, 6.2);
      f.ink(BARK, M.bark).tube([[c * 0.08, 2.4, s * 0.08], [c * 0.35, 3.6, s * 0.35], [c * 0.75, h - 0.7, s * 0.75], [c, h, s]], [0.3, 0.2, 0.12, 0.04], 7);
      // roots that hang from the boughs
      f.ink(0x7a6a54, M.bark);
      for (let k = 0; k < 7; k++) {
        const t = R.in(0.4, 0.95),
          e = t < 0.75 ? (t - 0.35) / 0.4 : (t - 0.75) / 0.25,
          top = t < 0.75 ? 3.6 + (h - 4.3) * e : h - 0.7 + 0.7 * e,
          x = c * t + R.in(-0.05, 0.05),
          z = s * t + R.in(-0.05, 0.05),
          low = R.in(1.9, top - 0.6);
        f.hang((_, y) => Math.max(0, (top - y) / 3) * 0.25, () => f.tube([[x, top, z], [x + R.in(-0.04, 0.04), (top * 2 + low) / 3, z + R.in(-0.04, 0.04)], [x + R.in(-0.05, 0.05), (top + low * 2) / 3, z], [x + R.in(-0.06, 0.06), low, z]], [0.016, 0.012, 0.009, 0.003], 5));
      }
      for (let k = 0; k < (f.q > 2 ? 1 : 6); k++) {
        const w = k * 1.05 + i,
          o = k ? R.in(0.55, 1.0) : 0,
          r = f.q > 2 ? 1.4 : R.in(0.55, 0.85);
        f.ink([0x3f7030, 0x4a8038, 0x35602a][k % 3], M.crown).ball(c + Math.cos(w) * o, h + 0.05 + R.in(-0.3, 0.35), s + Math.sin(w) * o, r, r * 0.68, r, 9);
      }
      f.ink(0, M.leaf).leaves(c, h + 0.05, s, 1.6, 0.92, 1.6, 420, 0.23, [0x35602a, 0x42732f, 0x2c5226, 0x55853a], i + 3, 0.6);
    }
    for (let k = 0; k < (f.q > 2 ? 1 : 9); k++) {
      const w = k * 2.4,
        o = k ? R.in(0.7, 1.6) : 0,
        r = f.q > 2 ? 1.8 : R.in(0.65, 1.0);
      f.ink([0x3f7030, 0x4a8038, 0x427236][k % 3], M.crown).ball(Math.cos(w) * o, 6.6 + R.in(-0.4, 0.55), Math.sin(w) * o, r, r * 0.7, r, 9);
    }
    f.ink(0, M.leaf).leaves(0, 6.65, 0, 2.25, 1.1, 2.25, 620, 0.23, [0x35602a, 0x42732f, 0x4c7d36], 31, 0.6);
    [0x38a852, 0xf2c21c, 0xe9437a, 0xf4f1e4, 0xe8741c, 0x2f9fd6, 0xe9437a].forEach((c, i) =>
      wound(f, 0.98 + i * 0.125, 0.17, (y) => (y < 1 ? 0.5 : 0.505 - (y - 1) * 0.034), c, i + 11, { ry: 0.86, knot: [0.1, -0.35, 0.3, -0.1, 0.45, -0.25, 0.08][i], tails: [0.5, 0.6, 0.75, 0.6, 0.85, 0.7, 0.95][i] }));
    f.at(0, 0, 1.15, 0, () => {
      f.ink(0xb3201a, M.cloth).box(0, 0, 0, 0.95, 0.46, 0.46, { r: 0.01 }).ink(GOLD, M.gold).box(0, 0.46, 0, 0.99, 0.02, 0.5);
      offerings(f, 0.48, 0.08, 0.9, 5);
      for (const [x0, x1, c] of [[-0.46, 0, 0xf0a412], [0, 0.46, 0xf7c51e]])
        f.hang((_, y) => (0.45 - y) * 2, () => f.ink(c, M.flower).tube(Array.from({ length: 9 }, (_, i) => [x0 + ((x1 - x0) * i) / 8, 0.45 - 0.13 * Math.sin((i / 8) * Math.PI), 0.245]), 0.016, 7));
      garland(f, 0, 0.45, 0.26, 0.09, 0.24, { r: 0.013, col: 0xf4f1e4 });
    });
    elephant(f, -0.95, 0, 1.3, -1.3, 0.75);
    elephant(f, 0.95, 0, 1.3, -1.8, 0.75);
  }, // prettier-ignore
  // the sala of the villages: posts, benches with backs, a tiled gable, the name on the beam
  sala: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0, 4.2, 0.18, 2.6, { r: 0.02 }).ink(0xf0ece0, M.paint);
    for (const x of [-1.85, 1.85]) for (const z of [-1.1, 1.1]) f.box(x, 0.18, z, 0.2, 2.3, 0.2, { r: 0.015 });
    for (const s of [-1, 1]) f.box(0, 2.3, s * 1.1, 3.9, 0.24, 0.16).box(s * 1.85, 2.3, 0, 0.16, 0.24, 2.2);
    f.ink(0x9a6b3c, M.wood).box(0, 0.58, -0.88, 3.4, 0.05, 0.4).box(0, 0.9, -1.08, 3.5, 0.12, 0.04).box(0, 1.12, -1.08, 3.5, 0.12, 0.04);
    for (const s of [-1, 1]) f.box(s * 1.6, 0.58, 0.05, 0.4, 0.05, 1.5).box(s * 1.82, 0.95, 0, 0.04, 0.14, 1.9);
    f.ink(CONC, M.concrete);
    for (const x of [-1.4, 0, 1.4]) f.box(x, 0.18, -0.88, 0.14, 0.4, 0.34);
    thaiRoof(f, 4.8, 3.4, 2.54, 1.15, { tiers: 1, tile: 0xa8481e, edge: 0xa8481e, rim: 0xe9e2c8 });
    sign(f, 0, 2.42, 1.19, 2.6, 0.26, 2);
    print(f, -1.2, 1.55, -1.02, 0.42, 0.63, 2, 'menu', 15);
    tube(f, 0, 2.28, 0, 1.1, 2.2);
  }, // prettier-ignore
  // gate over the lane into a village: two pillars, a beam with the name, small roofs; 8.4 m clear
  gate: (f) => {
    for (const s of [-1, 1]) {
      f.push().move(s * 4.7, 0, 0);
      f.ink(0xf0ece0, M.paint).box(0, 0, 0, 1.1, 0.5, 1.1, { r: 0.03 }).box(0, 0.5, 0, 0.8, 4.6, 0.8, { r: 0.03 }).box(0, 5.1, 0, 1.05, 0.2, 1.05, { r: 0.03 });
      f.ink(0xb3201a, M.paint).box(0, 0.9, 0.405, 0.5, 2.9, 0.012, { sides: 1 }).ink(GOLD, M.gold).box(0, 0.86, 0.41, 0.56, 0.04, 0.014).box(0, 3.8, 0.41, 0.56, 0.04, 0.014);
      f.lathe([[0.02, 1.9], [0.16, 2.1], [0.2, 2.35], [0.16, 2.6], [0.02, 2.8]], 6, 0, 0, 0.36, { ry: 0.3 });
      thaiRoof(f, 1.5, 1.5, 5.3, 0.75, { tile: 0xb5381c });
      f.pop();
    }
    f.ink(0xf0ece0, M.paint).box(0, 5.25, 0, 8.7, 1.0, 0.34, { r: 0.03 }).ink(GOLD, M.gold).box(0, 5.2, 0, 8.7, 0.08, 0.4).box(0, 6.22, 0, 8.7, 0.08, 0.4);
    sign(f, 0, 5.75, 0.176, 3.5, 0.86, 2, 'strip');
    sign(f, 0, 5.75, -0.176, 3.5, 0.86, 3, 'strip');
    thaiRoof(f, 5.0, 1.3, 6.3, 0.7, { tile: 0xb5381c });
  }, // prettier-ignore
};
