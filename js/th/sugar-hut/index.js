// The palm sugar kitchen. From common knowledge: wide iron pans let into a long low stove of clay, fired with palm stalks and wood; a basket ring in
// the pan that keeps the foam in; round cakes that set in small bowls. Guessed: this house, its yard and everything's place in it.
import { hash } from '../../land/noise.js';
import { stilt } from '../kit/houses.js';
import { bench, jar, spiritHouse } from '../kit/parts.js';
import { tube } from '../palm-grove/index.js';
import { STOVE } from './place.js';
export { place } from './place.js';
const { sin, cos } = Math;
const W = 8.6,
  D = 7.2,
  H = 2.75,
  T = 4.7; // the roof: across, deep, eaves, ridge // prettier-ignore
/** a wide pan of iron, its rim at 0 */
function pan(g, colour, full, foam) {
  g.ink('metal', 0x2c2a28, { age: 0.5 }).round([[0.5, -0.02], [0.53, 0], [0.53, 0.015], [0.5, 0.015], [0.44, -0.08], [0.25, -0.2], [0, -0.24]], g.sides(28, 12)); // prettier-ignore
  g.solid(false).ink('glaze', colour, { age: 0.1 }).round([[0.45, -full], [0.2, -full + 0.008], [0, -full + 0.012]], g.sides(24, 10)); // prettier-ignore
  if (g.fine) for (let i = 0; i < foam; i++) { const a = i * 2.4, r = 0.42 * Math.sqrt((i + 0.5) / foam), s = 0.012 + 0.03 * hash(i, 5) ** 2; g.ink('glaze', i % 3 ? 0xdcb878 : 0xcfa460, { age: 0.1 }).ball(r * cos(a), -full + 0.006, r * sin(a), s, s * 0.4, s, 8); } // prettier-ignore
  g.solid(true);
}
export function build(P) {
  P.part('roof', { near: 160, close: 26 }, (g) => {
    g.ink('teak', 0x6e5638, { q: 1, age: 0.7 });
    for (const x of [-W / 2 + 0.4, 0.15, W / 2 - 0.4])
      for (const z of [-D / 2 + 0.4, D / 2 - 0.4]) if (x !== 0.15 || z < 0) g.box(x, -0.3, z, 0.15, H + 0.25, 0.15);
    g.solid(false);
    for (const z of [-D / 2 + 0.4, D / 2 - 0.4]) g.beam([-W / 2, H - 0.1, z], [W / 2, H - 0.1, z], 0.1, 0.13);
    for (const x of [-W / 2 + 0.4, 0.15, W / 2 - 0.4]) { g.beam([x, H - 0.1, -D / 2], [x, H - 0.1, D / 2], 0.09, 0.12).box(x, H, 0, 0.1, T - H - 0.3, 0.1); for (const s of [-1, 1]) g.beam([x, H, s * D / 2], [x, T - 0.25, 0.1 * s], 0.08, 0.1); } // prettier-ignore
    if (g.close) for (const s of [-1, 1]) for (let i = 1; i < 9; i++) { const k = i / 9; g.ink('teak', 0x9a8450, { q: 1, age: 0.5 }).beam([-W / 2, H - 0.02 + (T - H - 0.22) * k, s * (D / 2) * (1 - k)], [W / 2, H - 0.02 + (T - H - 0.22) * k, s * (D / 2) * (1 - k)], 0.035, 0.035); } // prettier-ignore
    // leaves in courses, each over the one below; the ridge stands open a hand's breadth for the smoke
    const n = g.fine ? 5 : 1;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const at = (k, up) => [H - 0.22 + (T - H + 0.1) * k + up, s * (D / 2 + 0.55) * (1 - k * 0.97)];
      const [y0, z0] = at(i / n - (i ? 0.03 : 0), 0.13), [y1, z1] = at((i + 1) / n, 0.04); // prettier-ignore
      const m = g.close ? 26 : g.fine ? 12 : 1;
      const fringe = (u) => 0.05 * sin(u * 60 + i) + 0.04 * sin(u * 23 + 2 * i);
      g.ink('thatch', [0x92805a, 0x857350, 0x9c8a62][i % 3], { age: 0.65 });
      g.sheet((u, v) => { const X = (u - 0.5) * (W + 1.0) * s, q = v; return [X, y0 + (y1 - y0) * q + (1 - q) * fringe(u) * 0.6, z0 + (z1 - z0) * q]; }, m, 1, { E: false, thick: 0.05 }); // prettier-ignore
    } // prettier-ignore
  });
  P.part('stove', { near: 60, close: 14 }, (g) => {
    const { x, z, h, pans } = STOVE;
    g.at(x, 0, z, 0, 1, (g) => {
      // clay, rounded by many hands, black round the mouths
      g.ink('mud', 0x9a6a48, { age: 0.7 }).box(0, -0.1, 0, 5.0, h + 0.04, 1.3, { no: 'Y' });
      const hole = 0.5; // the top is laid round the pans
      for (const s of [-1, 1]) g.box(0, h - 0.1, s * 0.58, 5.0, 0.1, 0.14);
      const edges = [-2.5, ...pans.flatMap((p) => [p - hole, p + hole]), 2.5];
      for (let i = 0; i < edges.length; i += 2)
        g.box((edges[i] + edges[i + 1]) / 2, h - 0.1, 0, edges[i + 1] - edges[i], 0.1, 1.02);
      if (g.fine) for (const p of pans) for (let c = 0; c < 4; c++) { const a = [1, -1, -1, 1][c], b = [1, 1, -1, -1][c]; g.ink('mud', 0x8c6040, { age: 0.8 }).tri(...(a * b > 0 ? [[p + a * 0.51, h, b * 0.51], [p + a * 0.51, h, b * 0.18], [p + a * 0.18, h, b * 0.51]] : [[p + a * 0.51, h, b * 0.51], [p + a * 0.18, h, b * 0.51], [p + a * 0.51, h, b * 0.18]])); } // prettier-ignore
      pans.forEach((p, i) => g.at(p, h + 0.01, 0, 0, 1, (g) => pan(g, [0xe0c48a, 0xb87a34, 0xd2a45c][i], [0.05, 0.1, 0.07][i], [90, 34, 64][i]))); // prettier-ignore
      // the fires, on the side away from who stirs
      g.solid(false);
      for (const [i, p] of pans.entries()) {
        g.ink('plain', 0x1a1512).box(p, -0.02, -0.655, 0.52, 0.42, 0.02);
        g.ink('lamp', 0xff8a30, { p: 1 }).box(p, 0.02, -0.67, 0.4, 0.13 + 0.03 * i, 0.012);
        if (g.fine) for (let k = 0; k < 4; k++) g.ink('bark', [0x5a4632, 0x6e563c][k % 2], { age: 0.4 }).tube([[p - 0.15 + k * 0.1, 0.06, -0.5, 0.035], [p - 0.24 + k * 0.16, 0.05, -1.35 - 0.2 * (k % 2), 0.032]], 6); // prettier-ignore
        g.ink('plain', 0x3a2c22, { age: 0.6 }).box(p, 0.4, -0.655, 0.56, 0.1, 0.014);
      }
      g.solid(true);
    });
  });
  // the ring of bamboo that keeps the foam of the first pan in
  P.part('ring', { near: 30, close: 10, solid: false }, (g) => g.at(STOVE.x + STOVE.pans[0], STOVE.h + 0.02, STOVE.z, 0, 1, (g) => g.ink('bamboo', 0xc0a266, { age: 0.3 }).round([[0.41, -0.05], [0.39, 0.3], [0.4, 0.31], [0.425, -0.05]], g.sides(26, 12)))); // prettier-ignore
  // ---- the table where the sugar sets, and what stands about ----
  P.part('table', { near: 45, close: 12 }, (g) => {
    g.at(2.35, 0, 1.2, 90, 1, (g) => {
      g.ink('teak', 0x8a6a46, { q: 1, age: 0.5 }).box(0, 0.68, 0, 2.9, 0.05, 1.0, { under: true });
      for (const x of [-1.3, 1.3]) for (const z of [-0.4, 0.4]) g.box(x, 0, z, 0.08, 0.68, 0.08);
      g.solid(false);
      if (!g.fine) return;
      for (let i = 0; i < 40; i++) {
        const x = -1.25 + 0.135 * (i % 10),
          z = -0.34 + 0.16 * Math.floor(i / 10);
        g.at(x, 0.73, z, 0, 1, (g) => {
          g.ink('china', 0xe8e4d8).round(
            [
              [0.025, 0],
              [0.052, 0.035],
              [0.056, 0.036],
              [0.05, 0.03],
            ],
            g.sides(12, 6),
          );
          if (hash(i, 8) > 0.12) g.ink('glaze', [0xc8934a, 0xd29e56, 0xbf8a42][i % 3], { age: 0.1 }).round([[0.05, 0.028], [0.03, 0.036], [0, 0.038]], g.sides(12, 6)); // prettier-ignore
        });
      }
      // cakes, turned out and packed in palm leaf
      for (let i = 0; i < 21; i++) g.at(0.42 + 0.15 * (i % 5), 0.73 + 0.04 * Math.floor(i / 15), -0.28 + 0.15 * (Math.floor(i / 5) % 3), 0, 1, (g) => g.ink('sandstone', [0xc89650, 0xd4a45e][i % 2], { age: 0.1 }).round([[0.05, 0], [0.054, 0.012], [0.046, 0.034], [0, 0.04]], 12)); // prettier-ignore
    });
    g.solid(true);
    for (const [x, z, h, c] of [[-3.5, 1.9, 0.85, 0x7a4a34], [-3.6, 0.8, 0.7, 0x5c4a34], [-2.8, 2.5, 0.62, 0x7a4a34]]) g.at(x, 0, z, 0, 1, (g) => jar(g, h, c)); // prettier-ignore
    for (const [x, z] of [[-1.9, 2.5], [-1.45, 2.65], [-1.0, 2.5]]) g.at(x, 0, z, 0, 1, (g) => g.ink('steel', 0xb4babc, { age: 0.3 }).round([[0.17, 0], [0.18, 0.02], [0.18, 0.36], [0.12, 0.43], [0.11, 0.5], [0.135, 0.51], [0.13, 0.55], [0, 0.57]], 18)); // prettier-ignore
    // a rail of tubes upside down over the smoke: it keeps them sweet
    g.solid(false).ink('teak', 0x7a6040, { q: 1, age: 0.6 }).beam([-4.0, 2.05, -3.05], [3.6, 2.05, -3.05], 0.06, 0.06);
    if (g.fine) for (let i = 0; i < 22; i++) g.at(-3.8 + i * 0.33, 2.03, -2.98, i * 40, 1, tube);
  });
  // ---- wood for a week: stalks of palm, logs ----
  P.part('wood', { near: 70, close: 14 }, (g) => {
    for (const [x0, z0, n, m] of [
      [-6.6, -3, 9, 6],
      [5.6, -4.4, 8, 5],
    ]) {
      if (!g.fine) { g.ink('bark', 0x6e5a42, { age: 0.6 }).box(x0, 0, z0, n * 0.17, m * 0.15, 1.3); continue; } // prettier-ignore
      for (let r = 0; r < m; r++) for (let i = 0; i < n - (r % 2); i++) { const s = 0.066 + 0.02 * hash(i, r, 2), x = x0 + (i - (n - 1) / 2 + (r % 2) / 2) * 0.165, o = 0.12 * (hash(i, r) - 0.5); g.ink('bark', [0x6e5a42, 0x7e684a, 0x5c4a36][(i + r) % 3], { age: 0.4 }).tube([[x, 0.08 + r * 0.145, z0 - 0.65 + o, s], [x, 0.08 + r * 0.145, z0 + 0.65 + o, s * 0.95]], g.close ? 8 : 5, { cap: true }); } // prettier-ignore
    }
  });
  P.part('front', { near: 80, close: 18 }, (g) => {
    g.at(-3.1, 0, 5.4, 0, 1, (g) => bench(g, 1.8, 'teak', 0x8a6a46));
    g.at(7.2, 0, 12.6, -20, 1, (g) => {
      g.ink('teak', 0x5c4632, { q: 1, age: 0.6 }).both((g) => g.box(1.05, -0.4, 0, 0.12, 2.35, 0.12));
      P.sign(g.push().move(0, 1.0, 0.08), ['น้ำตาลโตนดแท้', 'PALM SUGAR'], 2.0, 0.85, { back: 0x7a3a1c, ink: 0xf6e6c0 });
      g.pop();
    });
    g.at(9.4, 0, 6.4, -35, 1, (g) => spiritHouse(g, 1.7));
  });
  P.part('house', { near: 200, close: 30, far: 700 }, (g) => g.at(-0.5, 0, -11.4, 0, 1, (g) => stilt(g, { style: 'central', w: 5.4, l: 5, h: 1.9, seed: 4, age: 0.6 }))); // prettier-ignore
  // ---- air, light, sound, people ----
  P.smoke(STOVE.pans.flatMap((p, i) => [0, 1, 2].map((k) => [STOVE.x + p + 0.24 * cos(k * 2.1), STOVE.h + 0.06, STOVE.z + 0.24 * sin(k * 2.1), [0.55, 0.4, 0.5][i], 0]).concat(i === 1 ? [] : [[STOVE.x + p, 0.35, STOVE.z - 1.0, 0.2, 1]]))); // prettier-ignore
  P.lamp(0.15, H - 0.3, 0, 0.6, 0xffc880, { r: 8 });
  for (const p of STOVE.pans) P.lamp(STOVE.x + p, 0.3, STOVE.z - 0.95, 0.32, 0xff8a3c, { r: 3 });
  for (const [k, x, z, h] of [['sugar', -8.4, 4.5, 16], ['sugar', 9.6, -3, 17], ['sugar', -10, -9, 15], ['banana', 6.2, -8.6, 4], ['banana', 7.2, -10, 3.6], ['mango', -7.6, -13.4, 8], ['coconut', 11, -12, 13]]) P.tree(k, x, z, h); // prettier-ignore
  P.sound('fire.kiln', STOVE.x, 0.4, STOVE.z, { r: 16, gain: 0.35 });
  P.sound('birds', 0, 5, 6, { r: 60, gain: 0.5 });
  P.point({ id: 'pans', name: 'The pans', local: 'กระทะเคี่ยวตาล', x: STOVE.x, z: STOVE.z + 1.5, r: 3.4, kind: 'craft', about: { en: 'Three pans, one after the other: the first foams over if nobody watches, the last is stirred until the arm gives up.', th: 'กระทะสามใบ ใบแรกเผลอเมื่อไรฟองล้น ใบสุดท้ายต้องกวนจนแขนล้า' } }); // prettier-ignore
}
