// What the craftsmen of the north lay out in the evening, each on a table 1.95 by 0.8 metres whose top is y = 0, its front towards +z.
// Behind every table stands a rail 1.3 metres over it (RAIL) from which things hang.
import { COPY } from '../kit/mats.js';
import { lantern } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { hanging, spread } from '../market/stalls.js';
const { sin, cos, PI } = Math;
export const RAIL = 1.3, BACK = -0.44; // prettier-ignore
const PAPER = [0xf6e2b4, 0xe8a04a, 0xd85a3a, 0xf0e8d8, 0xe08ab0, 0x8ab45a, 0x6a9ac8];
const plain = { E: false };
/** a parasol of painted paper on ribs of bamboo, open, r wide, its stick along y from 0 down */
function umbrella(g, r, c, trim) {
  const n = g.sides(18, 8), h = r * 0.36; // prettier-ignore
  g.ink('cloth', c, { p: 0.01 }).round([[r, -h], [r * 0.8, -h * 0.72]], n).ink('cloth', trim).round([[r * 0.8, -h * 0.72], [r * 0.68, -h * 0.58]], n).ink('cloth', c).round([[r * 0.68, -h * 0.58], [r * 0.3, -h * 0.18], [0, 0]], n); // prettier-ignore
  g.ink('bamboo', 0xb08a50).round([[r * 0.3, -h * 0.3], [r * 0.98, -h * 1.02]].reverse(), n).tube([[0, 0.05, 0, 0.012], [0, -r * 1.25, 0, 0.012]], 5); // prettier-ignore
  if (!g.close) return g;
  // a spray of flowers on one side
  for (let i = 0; i < 9; i++) {
    const a = i * 0.32 - 1.2, q = r * (0.42 + 0.13 * sin(i * 2.6)); // prettier-ignore
    g.ink('plain', [0xf4f0e4, 0xe8b830, 0xd8486a][i % 3]).ball(
      sin(a) * q,
      -h * (q / r) ** 1.4 + 0.006,
      cos(a) * q,
      0.034,
      0.01,
      0.034,
      7,
    );
  }
  return g;
}
const bowl = (g, r, h, n = 14) => g.round([[r * 0.42, 0], [r * 0.5, h * 0.1], [r * 0.9, h * 0.55], [r, h], [r * 0.95, h], [r * 0.8, h * 0.55], [0, h * 0.16]], g.close ? n + 6 : 9); // prettier-ignore
/** an elephant carved from one block, h high, looking towards +x */
function elephant(g, h, c) {
  const u = h / 1.3;
  g.ink('teak', c, { q: 0.4, age: 0.1 }).ball(0, 0.78 * u, 0, 0.62 * u, 0.42 * u, 0.38 * u, g.close ? 14 : 8).ball(0.66 * u, 0.98 * u, 0, 0.3 * u, 0.3 * u, 0.24 * u, g.close ? 12 : 7); // prettier-ignore
  for (const x of [-0.36, 0.36]) for (const z of [-0.2, 0.2]) g.tube([[x * u, 0, z * u, 0.13 * u], [x * u, 0.6 * u, z * u, 0.15 * u]], 7); // prettier-ignore
  g.tube([[0.88 * u, 0.98 * u, 0, 0.12 * u], [1.05 * u, 0.6 * u, 0, 0.085 * u], [1.1 * u, 0.3 * u, 0, 0.06 * u], [1.24 * u, 0.24 * u, 0, 0.045 * u]], 7, { smooth: g.close ? 2 : 0 }); // prettier-ignore
  for (const s of [-1, 1]) g.at(0.55 * u, 1 * u, s * 0.24 * u, s * 25, 1, (g) => g.ball(-0.08 * u, -0.06 * u, s * 0.03 * u, 0.2 * u, 0.26 * u, 0.04 * u, 8)); // prettier-ignore
  return g;
}
/** a small picture of the north, w by h, its lower middle at 0 */
function picture(g, w, h, k) {
  const q = (c, z, ...p) => g.ink('plain', c, { age: 0 }).quad(...p.map(([x, y]) => [x * w, y * h, z]), plain);
  const [sky, hill, near] = [[0xe8a870, 0x5a6a8a, 0x2f4a3a], [0x9ac0d8, 0x4a7a5a, 0x7a9a3a], [0x2a3050, 0x1c2438, 0x101820], [0xf0dcb8, 0xb87a5a, 0x7a3a2a]][k % 4]; // prettier-ignore
  g.ink('teak', 0x3a2618).box(0, 0, -0.012, w * 1.08, h * 1.06, 0.02);
  g.move(0, h * 0.03, 0);
  q(sky, 0.002, [-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]);
  q(hill, 0.004, [-0.5, 0.2], [0.5, 0.2], [0.24, 0.62], [-0.2, 0.44]);
  q(near, 0.006, [-0.5, 0], [0.5, 0], [0.5, 0.26], [-0.5, 0.2]);
  if (k % 4 === 2)
    for (let i = 0; i < 9; i++) q(0xffc860, 0.007, [-0.4 + ((i * 37) % 80) / 100, 0.4 + ((i * 23) % 50) / 100], [-0.36 + ((i * 37) % 80) / 100, 0.4 + ((i * 23) % 50) / 100], [-0.36 + ((i * 37) % 80) / 100, 0.45 + ((i * 23) % 50) / 100], [-0.4 + ((i * 37) % 80) / 100, 0.45 + ((i * 23) % 50) / 100]); // prettier-ignore
  else q(0xe0b040, 0.007, [-0.08, 0.2], [0.08, 0.2], [0.012, 0.72], [-0.012, 0.72]);
  return g;
}
const WEAVE = [0x27406a, 0x8a2a3a, 0x2f5a4a, 0xc88a3a, 0x5a3a6a, 0x1f2a3c, 0xb8483a];
/** cloth of the hill weavers over a rail l long */
function scarves(g, l, seed) {
  const r = dice(seed * 7 + 3), n = 7; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * l, w = (l / n) * 0.46, h = 0.62 + 0.24 * r(), c = WEAVE[(i + seed) % WEAVE.length]; // prettier-ignore
    const strip = (y0, y1, c, z) => g.ink('cloth', c).quad([x - w, y0, z], [x + w, y0, z], [x + w, y1, z], [x - w, y1, z], plain);
    strip(-h, 0, c, 0.02);
    if (g.close) for (const [a, k] of [[0.08, 3], [0.14, 4], [0.24, 5], [0.5, 3]]) strip(-h + a, -h + a + 0.028, WEAVE[(i + k) % WEAVE.length], 0.024); // prettier-ignore
  }
  return g;
}
const MAKE = {
  lanterns(g) {
    for (let i = 0; i < 7; i++) {
      const x = -0.84 + i * 0.28, y = RAIL - 0.02 - (i % 2) * 0.24; // prettier-ignore
      g.ink('plain', 0x4a4038).tube([[x, RAIL, BACK, 0.003], [x, RAIL - 0.01, BACK + 0.06, 0.003], [x, y, BACK + 0.06, 0.003]], 3); // prettier-ignore
      g.at(x, y, BACK + 0.06, 0, 1, (g) => lantern(g, 0.21 + 0.03 * (i % 3), PAPER[i % PAPER.length]));
    }
    // small ones on two rods of bamboo over the table
    g.ink('bamboo', 0xa8905a);
    for (const z of [-0.12, 0.2]) {
      g.tube([[-0.93, 0.47, z, 0.009], [0.93, 0.47, z, 0.009]], 5); // prettier-ignore
      for (const s of [-1, 1]) g.tube([[s * 0.9, 0, z - 0.07, 0.009], [s * 0.9, 0.5, z + 0.01, 0.008]], 5).tube([[s * 0.9, 0, z + 0.07, 0.009], [s * 0.9, 0.5, z - 0.01, 0.008]], 5); // prettier-ignore
    }
    for (let i = 0; i < 6; i++) g.at(-0.75 + i * 0.3, 0.468, i % 2 ? 0.2 : -0.12, 0, 1, (g) => lantern(g, 0.19, PAPER[(i * 3 + 1) % PAPER.length])); // prettier-ignore
  },
  umbrellas(g) {
    const C = [0xc8382c, 0xe0a82c, 0x2f6a8a, 0xd87a9a, 0x3a7a4a]; // prettier-ignore
    [[-0.62, 0.52, -0.12, 0.42, 38], [0.1, 0.62, -0.16, 0.46, 30], [0.72, 0.44, -0.1, 0.36, 44]].forEach(([x, y, z, r, t], i) => g.at(x, y, z, 0, 1, (g) => umbrella(g.tilt(t), r, C[i], C[(i + 2) % 5]))); // prettier-ignore
    [-0.5, 0.35].forEach((x, i) => g.at(x, RAIL + 0.28, BACK, 0, 1, (g) => umbrella(g.tilt(62), 0.4, C[3 + i], 0xf0e4c8)));
    for (let i = 0; i < 6; i++) g.ink('cloth', C[i % 5]).tube([[-0.8 + i * 0.32, 0.03, 0.24, 0.012], [-0.72 + i * 0.32, 0.03, 0.34, 0.03], [-0.62 + i * 0.32, 0.03, 0.3, 0.008]], 6); // prettier-ignore
  },
  // bowls for offerings, boxes, cups on a foot, bangles; no two stalls of a street lay out the same (v)
  silver(g, P, i, v = 0) {
    const r = dice(v * 37 + 11), metal = (gold) => g.ink(gold ? 'gold' : 'steel', gold ? undefined : [0xe4e6ea, 0xd6d9de, 0xeceef0][(r() * 3) | 0], { age: 0.05 + 0.12 * r() }); // prettier-ignore
    for (let k = 0; k < 18; k++) {
      const x = -0.86 + (k % 9) * 0.215 + 0.03 * (r() - 0.5), z = k < 9 ? 0.27 : 0.05 + 0.03 * (r() - 0.5), what = r(), q = 0.055 + 0.04 * r(); // prettier-ignore
      metal(r() < 0.14).at(x, 0, z, 0, 1, (g) => {
        const n = g.sides(16, 8);
        if (what < 0.42) bowl(g, q, q * (0.8 + 0.4 * r()));
        else if (what < 0.62) g.round([[q * 0.8, 0], [q * 0.85, q * 0.7], [q * 0.8, q * 0.75], [q * 0.4, q * 1.15], [q * 0.12, q * 1.25], [0, q * 1.5]], n); // prettier-ignore
        else if (what < 0.8) g.round([[q * 0.6, 0], [q * 0.2, q * 0.25], [q * 0.2, q * 0.7], [q * 0.85, q * 1.2], [q, q * 1.8], [q * 0.92, q * 1.8], [0, q * 1.1]], n); // prettier-ignore
        else for (let b = 0; b < 3; b++) g.round([[0.036, b * 0.013], [0.04, b * 0.013 + 0.006], [0.036, b * 0.013 + 0.012], [0.031, b * 0.013 + 0.006]], n); // prettier-ignore
      });
    }
    // chased plates on stands behind them, a hand's length across or two
    for (let k = 0; k < 5; k++) {
      const R = 0.1 + 0.055 * r();
      metal(false).at(-0.76 + k * 0.38 + 0.06 * (r() - 0.5), R + 0.02, -0.26, 0, 1, (g) => { g.tilt(76).round([[1, 0], [0.95, 0.07], [0.65, 0.01], [0.6, 0.06], [0.25, 0.02], [0.2, 0.08], [0, 0.09]].map(([a, b]) => [a * R, b * R]), g.sides(22, 9)); if (g.close) for (let b = 0; b < 12; b++) g.ball(sin((b * PI) / 6) * 0.79 * R, 0.05 * R, cos((b * PI) / 6) * 0.79 * R, 0.09 * R, 0.05 * R, 0.09 * R, 6); }); // prettier-ignore
    }
    // from the rail: dippers for water, a good span long, neck rings, fine chains
    for (let k = 0; k < 11; k++) {
      const x = -0.85 + k * 0.17, what = (k * 5 + v * 3) % 7; // prettier-ignore
      metal(false).at(x, RAIL, BACK + 0.025, 0, 1, (g) => {
        if (what < 3) {
          const l = 0.19 + 0.05 * r();
          g.tube([[0, 0.01, -0.02, 0.003], [0, -0.02, 0.012, 0.005], [0, -l + 0.03, 0.004, 0.0045]], 5).at(0, -l, 0.012, 0, 1, (g) => g.tilt(78).round([[0, -0.026], [0.024, -0.02], [0.04, 0], [0.037, 0], [0, -0.018]], g.sides(12, 7))); // prettier-ignore
        } else if (what < 5) {
          const R = 0.07 + 0.012 * r(), L = Array.from({ length: g.close ? 19 : 13 }, (_, b, n = g.close ? 18 : 12) => { const a = 0.35 + (b / n) * 5.58; return [sin(a) * R, -R + cos(a) * R, 0.008, 0.004 + 0.003 * sin((b / n) * PI)]; }); // prettier-ignore
          g.tube(L, 5);
        } else for (const w of [0.03, 0.045]) g.tube(Array.from({ length: 7 }, (_, b) => { const u = b / 3 - 1; return [w * u, -(w * 4.2) * (1 - u ** 4), 0.01, 0.0028]; }), 4); // prettier-ignore
      });
    }
  },
  lacquer(g) {
    // black and red with gold: bowls, boxes with lids, a tray on edge
    for (let i = 0; i < 10; i++) g.at(-0.8 + (i % 5) * 0.4, 0, i < 5 ? 0.2 : -0.1, 0, 1, (g) => { const c = i % 3 ? 0x1c1210 : 0x9a1c14, r = 0.11 + 0.02 * (i % 3); if (i % 2) return bowl(g.ink('glaze', c), r, 0.11); g.ink('glaze', c).round([[r, 0], [r, 0.1], [r * 0.7, 0.16], [0.02, 0.18], [0, 0.21]], g.sides(18, 9)).ink('gold').round([[r * 1.02, 0.07], [r * 1.02, 0.09]], g.sides(18, 9)); }); // prettier-ignore
    g.at(0, RAIL, BACK, 0, 1, (g) => scarves(g, 1.7, 2));
  },
  ceramics(g) {
    const C = [0x9ab494, 0x8aa88a, 0x6a8a9a, 0xb8c4a8, 0x4a6a7a]; // prettier-ignore
    for (let i = 0; i < 15; i++) g.ink('glaze', C[(i * 2) % 5]).at(-0.82 + (i % 5) * 0.41, 0, 0.24 - ((i / 5) | 0) * 0.27, 0, 1, (g) => i % 3 === 2 ? g.round([[0.06, 0], [0.11, 0.1], [0.1, 0.2], [0.04, 0.27], [0.055, 0.32], [0.045, 0.32]], g.close ? 18 : 9) : [0, 1, 2].slice(0, 1 + (i % 3)).forEach((k) => g.at(0, k * 0.035, 0, 0, 1, (g) => bowl(g, 0.12, 0.07)))); // prettier-ignore
  },
  paintings(g) {
    [[-0.68, 0.46, 0.4], [-0.12, 0.6, 0.5], [0.56, 0.52, 0.38]].forEach(([x, w, h], i) => g.at(x, 0.01, -0.16, 0, 1, (g) => picture(g.tilt(-12), w, h, i))); // prettier-ignore
    [[-0.6, 0.62, 0.5], [0.12, 0.5, 0.56], [0.7, 0.44, 0.44]].forEach(([x, w, h], i) => g.at(x, RAIL - h - 0.02, BACK + 0.03, 0, 1, (g) => picture(g, w, h, i + 1))); // prettier-ignore
    for (let i = 0; i < 8; i++) g.at(-0.8 + i * 0.23, 0.005, 0.24, 0, 1, (g) => picture(g.tilt(-84), 0.19, 0.14, i));
  },
  wood(g) {
    [0.42, 0.34, 0.27, 0.21, 0.16, 0.12].reduce((x, h, i) => (g.at(x + h * 0.4, 0, -0.1, 0, 1, (g) => elephant(g, h, i % 2 ? 0x8a5a30 : 0x6a4022)), x + h * 1.05 + 0.04), -0.92); // prettier-ignore
    for (let i = 0; i < 9; i++) g.ink('teak', [0xa87a44, 0x7a4a28, 0xc09a60][i % 3], { q: 0.5 }).at(-0.82 + i * 0.205, 0, 0.24, 0, 1, (g) => bowl(g, 0.085, 0.05 + 0.02 * (i % 2))); // prettier-ignore
  },
  textiles(g) {
    g.at(0, RAIL, BACK, 0, 1, (g) => scarves(g, 1.85, 0));
    // folded pieces in piles
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4 + (i % 3); k++) g.ink('cloth', WEAVE[(i * 2 + k) % WEAVE.length]).box(-0.78 + i * 0.31, k * 0.042, 0.1 + 0.02 * sin(i * 3 + k), 0.27, 0.038, 0.4); // prettier-ignore
  },
  bags(g, P, i) {
    g.at(0, RAIL, BACK + 0.04, 0, 1, (g) => hanging(g, 1.85, 'bags', i)).at(0, RAIL - 0.5, BACK + 0.06, 0, 1, (g) =>
      hanging(g, 1.85, 'bags', i + 3),
    );
    spread(g, 'gifts', 1.9, 0.74, i, { R: 0.18, tags: P });
  },
  trousers(g, P, i) {
    g.at(0, RAIL + 0.03, BACK + 0.05, 0, 1, (g) => hanging(g, 1.9, 'shirts', i));
    spread(g, 'cloth', 1.9, 0.74, i, { R: 0.18, tags: P });
  },
};
const food = (theme) => (g, P, i) => spread(g, theme, 1.9, 0.76, i + 2, { R: 0.19, step: 0.04, tags: P });
for (const k of ['sweets', 'food', 'snacks', 'fruit', 'flowers', 'gifts']) MAKE[k] = food(k);
/** of these there are so many different tables */
export const VARIANTS = { silver: 3 };
/** kinds: what a row of stalls may sell; dab: its colour from afar; cloth: over its table */
export const KINDS = {
  lanterns: { dab: 0xe8b060, cloth: 0x3a2420, lit: 0xffbe78 }, umbrellas: { dab: 0xd0603a, cloth: 0xe0d8c4 }, silver: { dab: 0xc8ccd0, cloth: 0x2a1c3a, lit: 0xfff0dc },
  lacquer: { dab: 0x7a2018, cloth: 0xc8a860 }, ceramics: { dab: 0x9ab494, cloth: 0x6a5038 }, paintings: { dab: 0x9a8a70, cloth: 0x2a2a2c }, wood: { dab: 0x8a5a30, cloth: 0xb8a078 },
  textiles: { dab: 0x3a4a70, cloth: 0x7a2030 }, bags: { dab: 0xa07a50, cloth: 0x2f5a4a }, trousers: { dab: 0x5a7a9a, cloth: 0xb8b4a4 },
  sweets: { dab: 0xd8a860, cloth: 0xd8d2c0 }, food: { dab: 0xa8622c, cloth: 0xc8483a, hot: true }, snacks: { dab: 0xc87a4a, cloth: 0x3f8a5a }, fruit: { dab: 0xd8902c, cloth: 0x3f8a5a }, flowers: { dab: 0xd87a90, cloth: 0xe8e2d4 }, gifts: { dab: 0xb89a70, cloth: 0x5a7a9a },
}; // prettier-ignore
/** all that lies on a table and hangs over it */
export function wares(P, g, is, i, v = 0) {
  if (!g.fine) return g.ink('plain', KINDS[is].dab).box(0, 0, 0, 1.8, 0.14, 0.7, { no: 'y' });
  g.solid(false);
  MAKE[is](g, P, i, v);
  return g;
}
/** table, cloth in the colour of its copy, the rail behind it; y = 0 is the street */
export function stall(g) {
  const W = 1.95, h = 0.78, top = h + RAIL, D = 0.4; // prettier-ignore
  g.ink('cloth', COPY, { p: 0.02 });
  if (!g.fine) return g.box(0, 0.06, 0, W, h - 0.08, 2 * D);
  g.box(0, h - 0.03, 0, W, 0.03, 2 * D);
  // the cloth hangs in folds down to the street
  g.solid(false);
  const n = g.close ? 16 : 6, z = (i) => D + 0.012 + 0.014 * (i % 2); // prettier-ignore
  for (let i = 0; i < n; i++) { const a = -W / 2 + (i * W) / n, b = a + W / n; g.quad([a, 0.06, z(i)], [b, 0.06, z(i + 1)], [b, h, D], [a, h, D], plain); } // prettier-ignore
  for (const s of [-1, 1])
    g.quad([(s * W) / 2, 0.06, s * D], [(s * W) / 2, 0.06, -s * D], [(s * W) / 2, h, -s * D], [(s * W) / 2, h, s * D], plain);
  g.solid(true).ink('steel', 0x8a8e90, { age: 0.4 });
  for (const s of [-1, 1]) g.box((s * W) / 2, 0, BACK, 0.03, top, 0.03, { no: 'Y' });
  g.solid(false).beam([-W / 2, top, BACK], [W / 2, top, BACK], 0.026, 0.026);
  return g;
}
/** what lights a stall: taken down first when it is packed away */
export function lamps(g) {
  if (!g.fine) return;
  const top = 0.78 + RAIL;
  g.solid(false);
  // a bent arm over the goods with a bare bulb at either end
  for (const s of [-1, 1]) {
    g.ink('steel', 0x8a8e90).tube([[s * 0.6, top, BACK, 0.009], [s * 0.6, top + 0.12, BACK + 0.2, 0.009], [s * 0.6, top + 0.04, BACK + 0.42, 0.009]], 4, { smooth: g.close ? 2 : 0 }); // prettier-ignore
    g.ink('plain', 0x1a1a1a).box(s * 0.6, top - 0.04, BACK + 0.42, 0.035, 0.07, 0.035).ink('lamp', 0xffe2b0).ball(s * 0.6, top - 0.08, BACK + 0.42, 0.04, 0.05, 0.04, g.close ? 12 : 6); // prettier-ignore
  }
}
/** four posts and a canvas over one stall, in the colour of its copy */
export function canopy(g) {
  const w = 1.12, d = 0.95, h = 2.42, n = g.fine ? 4 : 1; // prettier-ignore
  if (g.fine) { g.ink('steel', 0xa8acac, { age: 0.4 }); for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * (w - 0.04), 0, z * (d - 0.04), 0.03, h, 0.03, { no: 'Y' }); } // prettier-ignore
  g.solid(false).ink('cloth', COPY, { age: 0.2 });
  const y = (u) => h + 0.55 * (1 - u) ** 1.25;
  for (const [ax, az, bx, bz] of [
    [-1, 1, 1, 1],
    [1, 1, 1, -1],
    [1, -1, -1, -1],
    [-1, -1, -1, 1],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const u = i / n, v = (i + 1) / n, p = (x, z, t) => [x * w * t, y(t), z * d * t]; // prettier-ignore
      g.quad(p(ax, az, v), p(bx, bz, v), p(bx, bz, u), p(ax, az, u), plain);
      if (i === n - 1 && g.fine) g.quad([ax * w, h - 0.16, az * d], [bx * w, h - 0.16, bz * d], [bx * w, h, bz * d], [ax * w, h, az * d], plain);
    }
}
/** a reclining chair for whoever has walked enough, its foot towards +z, and the low stool of the masseuse before it */
export function recliner(g) {
  g.ink('teak', 0x7a5232, { q: 0.6, age: 0.3 });
  if (!g.fine)
    return g
      .box(0, 0.3, 0.1, 0.62, 0.1, 1.1)
      .quad([-0.31, 0.38, -0.4], [0.31, 0.38, -0.4], [0.31, 1.02, -0.8], [-0.31, 1.02, -0.8]);
  for (const s of [-1, 1]) {
    g.beam([s * 0.3, 0, 0.35], [s * 0.3, 1.02, -0.8], 0.04, 0.05).beam([s * 0.3, 0, -0.62], [s * 0.3, 0.42, 0.12], 0.04, 0.05);
    g.box(s * 0.36, 0.6, -0.16, 0.07, 0.03, 0.62);
  }
  g.ink('cloth', COPY).quad([-0.28, 0.42, 0.1], [0.28, 0.42, 0.1], [0.28, 0.36, -0.36], [-0.28, 0.36, -0.36], plain).quad([-0.28, 0.36, -0.36], [0.28, 0.36, -0.36], [0.28, 1.0, -0.78], [-0.28, 1.0, -0.78], plain); // prettier-ignore
  g.ink('cloth', 0xf0e8d8).box(0, 0.9, -0.7, 0.4, 0.1, 0.12).box(0, 0.27, 0.72, 0.42, 0.14, 0.34).ink('teak', 0x5a3a22).box(0, 0, 0.72, 0.4, 0.27, 0.32).box(0, 0, 1.28, 0.34, 0.24, 0.28); // prettier-ignore
  return g;
}
/** before a player of the north who sits on the ground at 0, 0, 0 and looks along +z. k: 0 a lute with a pear-shaped body, 1 a fiddle with a coconut, 2 a pair of drums */
export function instrument(g, k) {
  g.solid(false);
  if (k === 0) {
    g.ink('teak', 0x9a6236, { q: 0.3 }).at(-0.12, 0.42, 0.26, 0, 1, (g) => g.tilt(70).round([[0.17, 0], [0.18, 0.04], [0.16, 0.07]], g.sides(16, 9)).ink('plain', 0xc89c62, { age: 0.3 }).round([[0.16, 0.07], [0, 0.073]], g.sides(16, 9)).ink('plain', 0x2a1a10).round([[0.035, 0.074], [0, 0.076]], g.sides(12, 7))); // prettier-ignore
    g.beam([0.02, 0.44, 0.27], [0.52, 0.7, 0.2], 0.04, 0.035).ink('gold').box(0.53, 0.68, 0.19, 0.06, 0.09, 0.03);
  } else if (k === 1) {
    g.ink('teak', 0x6a4426).ball(0, 0.16, 0.36, 0.1, 0.11, 0.09, g.sides(12, 7)).tube([[0, 0.02, 0.36, 0.014], [0.02, 1.02, 0.3, 0.012]], 6); // prettier-ignore
    g.ink('bamboo').tube(
      [
        [-0.36, 0.34, 0.42, 0.008],
        [0.3, 0.36, 0.4, 0.008],
      ],
      4,
    );
  } else {
    for (const [x, r, l] of [[-0.2, 0.15, 0.62], [0.22, 0.12, 0.5]]) g.ink('teak', 0x7a3a22).at(x, 0.16, 0.42, 88, 1, (g) => g.tilt(90).round([[r * 0.8, -l / 2], [r, 0], [r * 0.8, l / 2]], g.sides(16, 8)).ink('plain', 0xe0d2b4).round([[r * 0.8, l / 2], [0, l / 2 + 0.004]], g.sides(16, 8))); // prettier-ignore
  }
  return g;
}
