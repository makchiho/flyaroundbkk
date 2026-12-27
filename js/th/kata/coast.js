// The ordinary seaside of Phuket, for any of its beaches: umbrellas in rows with mats, massage under thatch, scooters and boards for hire,
// petrol from bottles, a look-out of the life guards, coconuts, people. Nothing here is a sight; it is what lies between the sights.
import { COPY } from '../kit/mats.js';
import { boat } from '../kit/town.js';
import { stall } from '../kit/houses.js';
import { umbrella, mat, guard } from '../patong/things.js';
import { scooter } from '../patong/grime.js';
import { country, guests } from '../andaman-life.js';
const { sin, cos, PI, floor, atan2, hypot, max, min, abs } = Math;
export const any = (n, k = 0) => { const x = sin(n * 71.7 + k * 143.1) * 43758.5453; return x - floor(x); }; // prettier-ignore
/** x of a line [[z, x], ...] at z */
export const along = (L, z) => { let i = 1; while (i < L.length - 1 && L[i][0] < z) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); }; // prettier-ignore
const COATS = [0xc8402c, 0x2a6ab0, 0xf0b428, 0xe8e4da, 0x2a9a8a, 0x2c2c34, 0xd86a9a, 0x5a8a3a];

/** a pavilion for massage: a deck, four posts, thatch, mats with pillows, curtains tied to the posts, a board with prices. Open to +z */
export function hut(g, P, s = 0) {
  const w = 5.4, d = 4.2, h = 2.5; // prettier-ignore
  g.ink('teak', 0x8a6a48, { age: 0.6 }).box(0, -0.9, 0, w, 1.35, d);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.ink('teak', 0x5c4430, { age: 0.5 }).box(a * (w / 2 - 0.15), 0.45, b * (d / 2 - 0.15), 0.16, h, 0.16, { no: 'yY' }); // prettier-ignore
  // thatch in four slopes, thick at its edge, its underside of bamboo
  const a = w / 2 + 0.7, b = d / 2 + 0.7, y = 0.45 + h - 0.3, t = y + 1.9, r = 0.9; // prettier-ignore
  const E = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], R = [[-r, t, 0], [r, t, 0]]; // prettier-ignore
  const slopes = (k) => { g.quad(E[0], E[1], R[1], R[0]).tri(E[1], E[2], R[1]).quad(E[2], E[3], R[0], R[1]).tri(E[3], E[0], R[0]); if (k) for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4]; g.quad([p[0], y - 0.16, p[2]], [q[0], y - 0.16, q[2]], q, p); } }; // prettier-ignore
  g.ink('thatch', [0x8a7450, 0x94805a][s % 2], { age: 0.6 });
  slopes(true);
  const low = (p) => [p[0], p[1] - 0.15, p[2]];
  g.ink('bamboo', 0xb89a60, { glow: 0.3 }).quad(low(R[0]), low(R[1]), low(E[1]), low(E[0])).tri(low(R[1]), low(E[2]), low(E[1])).quad(low(R[1]), low(R[0]), low(E[3]), low(E[2])).tri(low(R[0]), low(E[0]), low(E[3])); // prettier-ignore
  for (const [i, x] of [-1.6, 0, 1.6].entries()) {
    g.ink('cloth', [0xf0ece0, 0x7ab0a8, 0xe0b070][(i + s) % 3]).box(x, 0.45, -0.1, 0.95, 0.14, 2.1);
    if (g.fine) g.ink('cloth', [0xb85a3a, 0x3a6a7a, 0x8a4a6a][(i + s) % 3], { p: 0.1 }).box(x, 0.59, -0.95, 0.5, 0.12, 0.32).box(x, 0.59, 0.55, 0.97, 0.03, 0.7); // prettier-ignore
  }
  g.ink('cloth', 0xf2eee2, { p: 0.4, glow: 0.5 });
  for (const k of [-1, 1]) for (const e of [-1, 1]) g.at(k * (w / 2 - 0.2), 0.5, e * (d / 2 - 0.2), 0, 1, (g) => g.round([[0.05, 0], [0.15, 0.55], [0.05, 1], [0.22, 1.85]], g.sides(8, 4))); // prettier-ignore
  if (g.fine) g.ink('bamboo', 0xa07a4a).ball(2.2, 0.55, 1.6, 0.16, 0.12, 0.16, 8).ink('lamp', 0xffc880, { glow: 0.7 }).ball(0, y - 0.35, 0, 0.16, 0.2, 0.16, 10); // prettier-ignore
  g.at(0, y - 0.62, d / 2 + 0.1, 0, 1, (g) => P.sign(g, ['นวดไทย · THAI MASSAGE'], 3.4, 0.46, { back: 0x2a5a4a, ink: 0xf8ecc8 })); // prettier-ignore
}
/** petrol by the bottle: a rack in the shade of an umbrella, and the drum with the glass measure and its crank */
export function petrol(g, P) {
  g.ink('teak', 0x8a5a34, { age: 0.7 }).both((g) => g.box(0.62, 0, 0.18, 0.05, 1.25, 0.05).box(0.62, 0, -0.18, 0.05, 1.25, 0.05));
  for (const y of [0.22, 0.72]) {
    g.ink('teak', 0x9a6a40, { age: 0.6 }).box(0, y, 0, 1.3, 0.04, 0.42, { under: true });
    for (let i = 0; i < 6; i++) for (const z of g.fine ? [-0.1, 0.1] : [0]) g.at(-0.5 + i * 0.2, y + 0.04, z, 0, 1, (g) => g.ink('glaze', y > 0.5 ? 0xe8842a : 0xc8a030, { glow: 0.5 }).round([[0.045, 0], [0.045, 0.19], [0.016, 0.27], [0.016, 0.32]], g.sides(7, 4))); // prettier-ignore
  }
  g.at(0, 1.3, 0.18, 0, 1, (g) => P.sign(g, ['เบนซิน 40 · PETROL'], 1.3, 0.34, { back: 0xf0c830, ink: 0xa01c14 }));
  g.at(1.35, 0, 0, 0, 1, (g) => {
    g.ink('iron', 0xb8302a, { age: 0.5 }).round([[0.29, 0], [0.29, 0.44], [0.31, 0.45], [0.29, 0.46], [0.29, 0.88], [0, 0.88]], g.sides(16, 8)); // prettier-ignore
    g.ink('steel').tube([[0.05, 0.88, 0, 0.03], [0.05, 1.25, 0, 0.03]], 6).ink('glaze', 0xe89a4a, { glow: 0.6 }).round([[0.09, 1.25], [0.09, 1.8]], g.sides(10, 5)).ink('steel').round([[0.11, 1.8], [0.11, 1.86], [0, 1.88]], g.sides(10, 5)); // prettier-ignore
    if (g.fine) g.beam([0.05, 1.0, 0], [0.32, 1.08, 0], 0.03).beam([0.32, 1.08, 0], [0.32, 1.22, 0], 0.04).ink('plain', 0x1c1c20).tube([[-0.05, 1.3, 0.05, 0.018], [-0.3, 1.0, 0.2, 0.018], [-0.34, 0.4, 0.26, 0.018], [-0.2, 0.2, 0.34, 0.018]], 5); // prettier-ignore
  });
}
/** a surf board, 2.2 m, standing on its tail, its deck to +z */
export function board(g, colour = COPY) {
  const n = g.fine ? 7 : 3, L = [], R = []; // prettier-ignore
  for (let i = 0; i <= n; i++) { const v = i / n, w = 0.27 * Math.pow(sin(PI * min(0.97, 0.1 + 0.88 * v)), 0.6), z = 0.12 * (v - 0.45) ** 2; L.push([-w, v * 2.2, z]), R.push([w, v * 2.2, z]); } // prettier-ignore
  g.solid(false).ink('glaze', colour, { glow: 0.4 });
  for (let i = 0; i < n; i++) g.quad(L[i], R[i], R[i + 1], L[i + 1]).quad(R[i].with(2, R[i][2] - 0.05), L[i].with(2, L[i][2] - 0.05), L[i + 1].with(2, L[i + 1][2] - 0.05), R[i + 1].with(2, R[i + 1][2] - 0.05)); // prettier-ignore
  if (g.fine) g.ink('glaze', 0xf4f0e6).quad([-0.03, 0.15, 0.02], [0.03, 0.15, 0.02], [0.03, 2.05, 0.055], [-0.03, 2.05, 0.055]);
}
/** a counter for hire in an awning's shade, w wide: sign of two lines */
export function counter(g, P, lines, colour, w = 2.6) {
  g.ink('teak', 0x7a5a3c, { age: 0.5 })
    .box(0, 0, 0, w, 0.95, 0.6)
    .ink('teak', 0xa07a50)
    .box(0, 0.95, 0.02, w + 0.1, 0.05, 0.72);
  g.ink('steel', 0xb0b0ac).both((g) => g.box(w / 2 + 0.1, 0, 0.9, 0.05, 2.35, 0.05).box(w / 2 + 0.1, 0, -0.7, 0.05, 2.6, 0.05));
  const a = w / 2 + 0.3, Q = [[-a, 2.3, 1.2], [a, 2.3, 1.2], [a, 2.65, -0.9], [-a, 2.65, -0.9]]; // prettier-ignore
  g.ink('cloth', colour, { p: 0.1, glow: 0.4 }).quad(...Q).quad(Q[3], Q[2], Q[1], Q[0]).quad([-a, 2.08, 1.21], [a, 2.08, 1.21], Q[1], Q[0]); // prettier-ignore
  g.at(0, 0.18, 0.31, 0, 1, (g) => P.sign(g, lines, w * 0.9, 0.62, { back: 0xf6f0de, ink: 0x1c4a6a }));
}

/** a bar on the sand, 5 m wide, open to +z where the sea is: counter of split bamboo, shelf with bottles, thatch, six stools, poles with strings of bulbs, low tables
 *  with bean bags and a candle in a glass. Its floor at 0; ground(x, z): the sand there */
export const STOOLS = [-2, -1.2, -0.4, 0.4, 1.2, 2].map((x) => [x, 1.95]);
export const TABLES = [[-3.4, 5.6], [0.2, 6.6], [3.7, 5.4]]; // prettier-ignore
export const RUGS = [
  [-2.7, 12.6, 0x1f525a],
  [2.6, 13.1, 0x743020],
]; // mats on the open sand before it, a lantern on each
// how the two on a mat keep company (acts of sand.js): [act, metres to their left and forward from its middle, turn]
const PAIRS = {
  talk: [[' l', -0.55, 0.1, 12], [' r', 0.55, 0.1, -12]],
  lean: [[' lean l', -0.21, 0.1, 0], [' rest r', 0.21, 0.1, 0]],
  back: [[' back', -0.42, 0, 5], [' back', 0.4, 0.06, -7]],
  side: [[' side l', -0.3, 0.15, 0], [' r', 0.8, -0.25, -14]],
}; // prettier-ignore
const WAYS = [
  ['talk', 'lean'],
  ['side', 'back'],
  ['lean', 'side'],
  ['back', 'talk'],
]; // the two mats of a bar
/** the three-cornered cushion under the elbow of who lies on one side */
function cushion(g, x, y, z) {
  const w = 0.24, h = 0.38, d = 0.2, a = [x - w, y, z + d], b = [x + w, y, z + d], c = [x, y + h, z + d], A = [x - w, y, z - d], B = [x + w, y, z - d], C = [x, y + h, z - d]; // prettier-ignore
  g.ink('cloth', 0x86602a, { p: 0.4, glow: 0 }).quad(A, a, c, C).quad(b, B, C, c).ink('cloth', 0x5e2220, { glow: 0 }).tri(a, b, c).tri(B, A, C); // prettier-ignore
}
const BAG = 0.98; // from the middle of a table to who sits at it
const POLES = [[-5.6, 3.2], [-4.6, 8.6], [0, 9.6], [4.8, 8.4], [5.6, 3]]; // prettier-ignore
export function bar(g, P, name, ground = () => 0, lie = -1) {
  const CANE = [0xb8945a, 0xa8844c, 0xc4a468];
  for (const x of [-2.5, 2.5]) for (const z of [-1.5, 1.3]) g.ink('teak', 0x6a4e34, { age: 0.6 }).round([[0.09, -0.9], [0.075, 2.7]], g.sides(7, 4), { at: [x, z] }); // prettier-ignore
  g.ink('teak', 0x7a5230, { age: 0.3 }).box(0, 1.06, 1.12, 5.2, 0.07, 0.62, { under: true });
  g.ink('bamboo', 0xa8844c, { age: 0.3 }).box(0, -0.6, 1.1, 4.9, 1.66, 0.12).box(0, -0.6, -1.5, 5, 2.9, 0.08);
  if (g.fine) for (let i = 0; i < 25; i++) g.ink('bamboo', CANE[i % 3]).box(-2.4 + i * 0.2, -0.4, 1.19, 0.17, 1.4, 0.06, { no: 'yYz' }); // prettier-ignore
  // three shelves of bottles before a warm back wall
  for (const [r, y] of [0.95, 1.4, 1.85].entries()) {
    g.ink('teak', 0x8a6238).box(0, y, -1.32, 4.4, 0.04, 0.26, { under: true });
    if (g.fine) for (let i = 0; i < 17; i++) { const c = [0x2f7a4a, 0xc87a28, 0xe8d8a8, 0x8a2a24, 0x3a78a8, 0xd8a83a][floor(any(i, r + 3) * 6)], h = 0.2 + 0.1 * any(i, r + 9); g.at(-2.05 + i * 0.255, y + 0.04, -1.32, 0, 1, (g) => g.ink('glaze', c, { glow: 0.55 }).round([[0.045, 0], [0.045, h * 0.62], [0.016, h * 0.8], [0.016, h]], g.sides(6, 4))); } // prettier-ignore
  }
  // the roof: two slopes, thick at the edge, in three steps of leaves
  for (const s of [1, -1]) {
    const Z = (t) => s * (2.5 - 2.5 * t), Y = (t) => 2.35 + 1.75 * t; // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const t = i / 3, u = (i + 1) / 3, d = 0.07 * (2 - i), e = 3.35 - 0.06 * i; // prettier-ignore
      const Q = [[-e * s, Y(t) + d, Z(t)], [e * s, Y(t) + d, Z(t)], [e * s, Y(u) + d, Z(u)], [-e * s, Y(u) + d, Z(u)]]; // prettier-ignore
      g.ink('thatch', [0x8a7450, 0x94805a, 0x9c8860][i], { age: 0.6 }).quad(...Q).quad([Q[0][0], Q[0][1] - 0.15, Q[0][2]], [Q[1][0], Q[1][1] - 0.15, Q[1][2]], Q[1], Q[0]); // prettier-ignore
    }
    g.ink('bamboo', 0xb89a60, { glow: 0.35 }).quad([-3.3 * s, 4.08, 0], [3.3 * s, 4.08, 0], [3.3 * s, 2.3, 2.45 * s], [-3.3 * s, 2.3, 2.45 * s]); // prettier-ignore
  }
  for (const s of [1, -1]) g.ink('bamboo', 0x9a7a48, { age: 0.4 }).tri([s * 2.6, 2.4, 2.2 * s], [s * 2.6, 2.4, -2.2 * s], [s * 2.6, 4.0, 0]); // prettier-ignore
  g.at(0, 2.02, 2.36, 0, 1, (g) => P.sign(g, name, 3.6, 0.46, { back: 0x1c4a52, ink: 0xffe6b0 }));
  if (!g.fine) return;
  for (const x of [-1.5, 0, 1.5]) g.ink('lamp', 0xffb860, { glow: 1 }).ball(x, 2.25, 0.7, 0.13, 0.17, 0.13, 8).ink('rope', 0x2a2420).box(x, 2.4, 0.7, 0.015, 1.1, 0.015); // prettier-ignore
  for (const [i, [x, z]] of STOOLS.entries()) {
    const y = ground(x, z);
    g.ink('teak', [0x9a6c42, 0x8a5e38][i % 2]).round([[0.17, y + 0.66], [0.17, y + 0.71], [0, y + 0.71]], g.sides(10, 6), { at: [x, z] }); // prettier-ignore
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.beam([x + a * 0.17, y - 0.1, z + b * 0.17], [x + a * 0.09, y + 0.67, z + b * 0.09], 0.032); // prettier-ignore
  }
  for (const [i, [x, z]] of TABLES.entries()) {
    const y = ground(x, z);
    g.ink('teak', 0x8a6040, { age: 0.3 }).round([[0.36, y + 0.42], [0.36, y + 0.46], [0, y + 0.46]], g.sides(14, 8), { at: [x, z] }).box(x, y - 0.1, z, 0.1, 0.53, 0.1); // prettier-ignore
    g.ink('carpet', [0x743222, 0x1e4a56, 0x7c5a24][i], { glow: 0 }).box(x, y - 0.03, z, 3, 0.05, 2);
    // bean bags, the back away from the table
    for (const [k, e] of [-1, 1].entries())
      g.ink('cloth', [0xa88034, 0x94382c, 0x2c6866][(i + k) % 3], { p: 0.4, glow: 0 })
        .ball(x + e * BAG, y + 0.16, z, 0.46, 0.28, 0.46, g.sides(12, 7))
        .ball(x + e * (BAG + 0.27), y + 0.42, z, 0.2, 0.32, 0.36, g.sides(10, 6));
    g.ink('lamp', 0xffa040, { glow: 1 }).ball(x, y + 0.52, z, 0.045, 0.06, 0.045, 6);
  }
  for (const [k, [x, z, c]] of RUGS.entries()) {
    const y = ground(x, z);
    if (k === lie) cushion(g, x + 0.27, y + 0.025, z + 0.15);
    g.ink('carpet', c, { glow: 0 }).box(x, y - 0.02, z, 2.1, 0.045, 1.5);
    g.ink('iron', 0x2c2a28).box(x, y + 0.03, z - 0.45, 0.13, 0.03, 0.13).box(x, y + 0.25, z - 0.45, 0.13, 0.03, 0.13).ink('lamp', 0xffa848, { glow: 1 }).box(x, y + 0.06, z - 0.45, 0.09, 0.18, 0.09); // prettier-ignore
  }
  // bulbs from the eaves to the poles and from pole to pole
  const top = POLES.map(([x, z]) => [x, ground(x, z) + 2.9, z]);
  for (const [x, y, z] of top) g.ink('teak', 0x8a6c48, { age: 0.5 }).box(x, y - 3.2, z, 0.07, 3.25, 0.07);
  const runs = [[[-3.2, 2.5, 2.4], top[0]], ...top.slice(1).map((q, i) => [top[i], q]), [top[4], [3.2, 2.5, 2.4]], [[-1.6, 2.55, 2.45], top[1]], [[0, 2.55, 2.45], top[2]], [[1.6, 2.55, 2.45], top[3]]]; // prettier-ignore
  for (const [a, b] of runs) {
    const l = hypot(b[0] - a[0], b[2] - a[2]), q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.32 * l * t * (1 - t), a[2] + (b[2] - a[2]) * t]; // prettier-ignore
    g.ink('rope', 0x26221e).tube(Array.from({ length: 7 }, (_, i) => [...q(i / 6), 0.01]), 3); // prettier-ignore
    const n = max(3, Math.round(l / 0.75));
    g.ink('lamp', 0xffc070, { glow: 1 });
    for (let i = 1; i < n; i++) { const [x, y, z] = q(i / n); g.ball(x, y - 0.06, z, 0.045, 0.06, 0.045, 5); } // prettier-ignore
  }
}

/** a low folding chair of wood and canvas, its seat 0.45 high, looking to +z */
function chair(g) {
  g.solid(false).ink('teak', 0xa87c50).both((g) => { g.beam([0.27, 0, 0.26], [0.27, 0.5, -0.24], 0.035).beam([0.27, 0, -0.3], [0.27, 0.46, 0.26], 0.035).beam([0.27, 0.42, -0.2], [0.27, 0.98, -0.42], 0.035); }); // prettier-ignore
  const Q = [[-0.26, 0.45, 0.25], [0.26, 0.45, 0.25], [0.26, 0.42, -0.2], [-0.26, 0.42, -0.2]], R = [Q[3], Q[2], [0.26, 0.96, -0.42], [-0.26, 0.96, -0.42]]; // prettier-ignore
  g.ink('cloth', COPY);
  for (const q of [Q, R]) g.quad(...q).quad(...[...q].reverse());
}
/** One beach that looks to the west. shore: [[z, x of the waterline, x of the end of the sand]], north to south; road: [[z, x]] behind it;
 *  from, to: z of the furnished stretch; gaps: [[z0, z1]] of open sand; boats: [[z, colour]]; surf: boards for hire; bars: [[z, [name]]] on the sand; seed */
export function coast(P, { shore, road, from, to, gaps = [], boats = [], surf = false, bars = [], seed = 1, sea = 0 }) {
  const y = P.ground, SEA = shore.map((r) => [r[0], r[1]]); // prettier-ignore
  // x at d metres before the middle of the road, measured square to it; nothing stands nearer than 7 m
  const kerb = (z, d) => along(road, z) - d * hypot(1, (along(road, z + 8) - along(road, z - 8)) / 16);
  const LAND = []; // the end of the sand, or the verge of the road where the sand runs up to it
  for (let z = shore[0][0]; z <= shore.at(-1)[0]; z += 10) LAND.push([z, min(along(shore.map((r) => [r[0], r[2]]), z), kerb(z, 10))]); // prettier-ignore
  const at = (z, k) => along(SEA, z) + (along(LAND, z) - along(SEA, z)) * k;
  const T = (z) => { const dx = along(SEA, z + 12) - along(SEA, z - 12), l = hypot(dx, 24); return { t: [dx / l, 24 / l], turn: (atan2(-24 / l, dx / l) * 180) / PI }; }; // prettier-ignore
  const open = (z) => gaps.some(([a, b]) => z > a && z < b);
  const shades = [], mats = [], bikes = [], boards = []; // prettier-ignore
  const TINTS = [0xd8402c, 0x2a7ab0, 0xf0b428, 0x3a9a6a, 0xe8e0cc];
  for (let s = 0, z = from; z < to; s++) {
    const { t, turn } = T(z), c = TINTS[(floor(s / 9) + seed) % 5]; // prettier-ignore
    if (!open(z))
      for (const k of [0, 1]) {
        const w = along(LAND, z) - along(SEA, z), X = at(z, 0) + max(13, w * 0.42) + k * 6 + 0.6 * any(s, k), Z = z + (k ? 2.2 : 0) + 0.5 * any(s, 5 + k); // prettier-ignore
        if (any(s * 3 + k, seed) < 0.1 || X > along(LAND, Z) - 3) continue;
        if (bars.some((q) => abs(q[0] - Z) < 8.5)) continue;
        shades.push([X, y(X, Z) - 0.05, Z, 50 * any(s, k * 3), 1, c]);
        for (const e of [-0.6, 0.6]) { const x = X + t[0] * e + 0.4, q = Z + t[1] * e; mats.push([x, y(x, q) + 0.02, q, turn + 5 * (any(s, e) - 0.5), 1, [0xf0e8d4, 0x5aa0c0, 0xe8d090, 0xe0e8e0, 0xd88a6a][(floor(s / 9) + seed) % 5]]); } // prettier-ignore
      }
    z += 4.5 * t[1];
  }
  // groups of things behind the sand, one to every fifty metres, never two alike side by side
  const kinds = surf ? ['boards', 'hut', 'scooters', 'fruit', 'hut', 'petrol', 'boards', 'food'] : ['hut', 'scooters', 'food', 'hut', 'petrol', 'fruit', 'boards', 'food']; // prettier-ignore
  const groups = [];
  for (let z = from + 14, i = 0; z < to - 8; z += 27 + 7 * any(i, seed), i++) groups.push({ z, i, kind: kinds[(i + seed) % 8] });
  for (const q of groups) {
    const { t, turn } = T(q.z), x = min(along(LAND, q.z) + 1.5, kerb(q.z, 10.5)), k = turn + 180; // prettier-ignore
    Object.assign(q, { x, turn, t, y: y(x, q.z) });
    if (q.kind === 'boards') for (let i = 0; i < 9; i++) { const e = (i - 4) * 0.62 + 3.4, X = x + t[0] * e + 1, Z = q.z + t[1] * e; boards.push([X, y(X, Z) - 0.05, Z, turn + 8 * (any(i, q.i) - 0.5), 0.92 + 0.2 * any(i, 3), COATS[(i * 3 + q.i) % 8]]); } // prettier-ignore
    // scooters for hire stand by the road, nose to it
    if (q.kind === 'scooters' || q.kind === 'petrol') for (let i = 0; i < (q.kind === 'petrol' ? 5 : 11); i++) { const e = (i - 5) * 0.86 - (q.kind === 'petrol' ? 5 : 0), Z = q.z + t[1] * e, X = kerb(Z, 7.6 - 0.2 * any(i, 7)); bikes.push([X, y(X, Z) + 0.02, Z, k + 5 * (any(i, q.i) - 0.5) + 12, 1, COATS[(i * 5 + q.i * 3) % 8]]); } // prettier-ignore
  }
  P.copies(
    'umbrellas',
    { near: 100, close: 14, far: 900, cast: true },
    (g) => umbrella(g, 2.5, [COPY, COPY, 0xf2ede0, COPY]),
    shades,
  );
  P.copies('mats', { near: 60, close: 9, far: 420 }, (g) => (g.fine ? mat(g, COPY) : g.ink('cloth', COPY).box(0, 0.05, 0, 0.62, 0.12, 1.7, { no: 'yxXzZ' })), mats); // prettier-ignore
  if (bikes.length) P.copies('scooters', { near: 70, close: 13, far: 420 }, (g) => (g.far ? g.ink('plain', COPY).box(0, 0.25, -0.15, 0.24, 0.6, 1.4, { no: 'y' }) : scooter(g, COPY)), bikes); // prettier-ignore
  if (boards.length) P.copies('boards', { near: 60, close: 10, far: 420 }, (g) => board(g), boards);
  // stretches of a hundred metres and a bit, each one draw
  const n = max(1, Math.round((to - from) / 130));
  for (let s = 0; s < n; s++) {
    const a = from + ((to - from) * s) / n, b = from + ((to - from) * (s + 1)) / n, here = (z) => z >= a && z < b; // prettier-ignore
    P.part('by the sand ' + (s + 1), { near: 120, close: 13 }, function* (g) {
      for (const q of groups.filter((q) => here(q.z))) {
        g.at(q.x, q.y, q.z, q.kind === 'petrol' || q.kind === 'scooters' ? q.turn + 180 : q.turn, 1, (g) => {
          if (q.kind === 'hut') hut(g, P, q.i);
          if (q.kind === 'petrol') g.at(0, 0, 2.5, 0, 1, (g) => petrol(g, P)), g.at(-0.1, 0, 2.2, 0, 1, (g) => umbrella(g, 2.6, [0xc8302a, 0xf0ece0])); // prettier-ignore
          if (q.kind === 'scooters') counter(g, P, ['มอเตอร์ไซค์ให้เช่า', 'SCOOTERS FOR HIRE'], 0x2a7a9a);
          if (q.kind === 'boards') counter(g, P, ['สอนโต้คลื่น · ให้เช่ากระดาน', 'BOARDS & LESSONS'], 0xe0a030);
          if (q.kind === 'fruit' || q.kind === 'food') for (const e of [-1.7, 1.7]) g.at(e, 0, 0, 8 * (e > 0 ? 1 : -1), 1, (g) => stall(g, 2.3, { goods: e > 0 ? 'fruit' : q.kind === 'food' ? 'food' : 'cloth', cover: 'parasol', colour: COATS[(q.i + (e > 0)) % 8], seed: q.i })); // prettier-ignore
        });
        yield;
      }
      const m = (a + b) / 2, { turn } = T(m), x = at(m, 0.36); // prettier-ignore
      if (s % 2 === 0) g.at(x, y(x, m) - 0.1, m, turn, 1, guard);
      for (const e of [-14, 14]) { const z = m + e, X = at(z, 0) + 5; g.at(X, y(X, z), z, turn + 60, 1, (g) => g.ink('steel', 0xe8e8e4).box(0, 0, 0, 0.05, 2.6, 0.05).ink('cloth', 0xd8302a, { p: 0.6 }).quad([0, 2.2, 0], [0.9, 2.2, 0], [0.9, 2.6, 0], [0, 2.6, 0]).quad([0.9, 2.2, 0], [0, 2.2, 0], [0, 2.6, 0], [0.9, 2.6, 0]).ink('cloth', 0xf4c428, { p: 0.6 }).quad([0, 1.8, 0], [0.9, 1.8, 0], [0.9, 2.2, 0], [0, 2.2, 0]).quad([0.9, 1.8, 0], [0, 1.8, 0], [0, 2.2, 0], [0.9, 2.2, 0])); } // prettier-ignore
      for (const [z, colour] of boats.filter((q) => here(q[0]))) {
        const q = T(z), x = at(z, 0) + 1; // prettier-ignore
        g.push().move(x, max(sea, y(x, z)) + 0.15, z).turn(q.turn + 14 * (any(z, 1) - 0.5)).tilt(2.2); // prettier-ignore
        boat(g, 9.5 + any(z, 2) * 1.5, { colour });
        g.pop();
        yield;
      }
    });
  }
  if (bars.length) P.here(() => import('./sand.js').catch((e) => console.error('sand', e.message)));
  // the bars: on the upper sand, open to the sea; the evening meets there
  for (const [i, [z, name]] of bars.entries()) {
    const { turn } = T(z), x = at(z, 0.8), h = y(x, z) + 0.05, r = (turn * PI) / 180; // prettier-ignore
    const out = (u, v) => [x + u * cos(r) + v * sin(r), z - u * sin(r) + v * cos(r)];
    const ways = WAYS[(i + (P.id === 'karon' ? 2 : 0)) % 4];
    P.part('bar ' + (i + 1), { near: 160, close: 14 }, (g) => g.at(x, h, z, turn, 1, (g) => bar(g, P, name, (u, v) => y(...out(u, v)) - h, ways.indexOf('side')))); // prettier-ignore
    const sit = [];
    for (const [k, [u, v]] of STOOLS.entries()) if (k !== 2) { const [X, Z] = out(u, v); sit.push([X, y(X, Z) + 0.71, Z, turn + 180 + 30 * (any(k, i + z) - 0.5)]); } // prettier-ignore
    P.seat(sit, { hours: [15.5, 1.5] });
    const low = [];
    TABLES.forEach(([u, v], k) => { for (const e of k === i % 3 ? [] : [-1, 1]) { const [X, Z] = out(u + e * (BAG - 0.05), v); low.push([X, y(X, Z) + 0.42, Z, turn - e * 90]); } }); // prettier-ignore
    P.seat(low, { hours: [17, 0.5] });
    const [bx, bz] = out(0.6, 0.1);
    P.crowd(bx, bz, 1, 0.2, { turn });
    const [cx, cz] = out(3.9, 3.4);
    P.crowd(cx, cz, 3, 0.8, { turn: turn + 200, hours: [16.5, 1] });
    for (const [u, v, k, w] of [[0, 1.6, 0.9, 2.3], [-3.2, 6.4, 0.38, 2.4], [3.2, 6.2, 0.38, 2.4]]) { const [X, Z] = out(u, v); P.lamp(X, y(X, Z) + w, Z, k, 0xffbc70, { r: 8 }); } // prettier-ignore
    for (const [u, v] of RUGS) { const [X, Z] = out(u, v - 0.45); P.lamp(X, y(X, Z) + 0.3, Z, 0.16, 0xffa848, { r: 4 }); } // prettier-ignore
    // two on each mat, their faces to the sea
    guests(
      P,
      out(0, 8),
      [17, 23.9],
      (folk, say) =>
      RUGS.forEach(([u, v], k) => PAIRS[ways[k]].forEach(([act, du, dv, a], j) => { const [X, Z] = out(u + du, v + dv); say({ ...country(P, X, y(X, Z) + 0.03, Z, turn + a), id: `${P.id} bar ${i} ${k} ${j}`, act: 'mat sand' + act, sit: 0.05, role: 'tourist', wear: { foot: 'bare', hat: 0, gear: 0 } }); })), // prettier-ignore
    );
    P.sound('beach bar', x, h, z, { r: 75 }); // js/sound/beach.js: its radio
    P.sound('market', x, h + 1, z, { r: 45, gain: 0.35 });
  }
  // a walk behind the sand, with coconuts and shade trees on both its sides
  const line = [];
  for (let z = from; z <= to; z += 30) line.push([(min(along(LAND, z) + 5.5, kerb(z, 8)) + kerb(z, 8)) / 2, z]);
  for (let i = 0; i < (to - from) / 9; i++) {
    const z = from + 9 * i + 5 * any(i, seed + 2), a = along(LAND, z) - 2, b = kerb(z, 7), x = a + (b - a) * any(i, seed + 4); // prettier-ignore
    if (b < a || groups.some((q) => hypot(q.x - x, q.z - z) < 5.5) || bikes.some((q) => hypot(q[0] - x, q[2] - z) < 2)) continue;
    const kind = i % 5 === 2 ? 'fig' : i % 5 === 4 ? 'tamarind' : 'coconut';
    P.tree(kind, x, z, kind === 'coconut' ? 9 + 6 * any(i, 8) : 7 + 3 * any(i, 9), { turn: i * 71 });
  }
  P.walk(line, { width: 2.4, perMetre: 0.09 });
  P.walk(line.map(([, z]) => [at(z, 0) + 4, z]), { width: 5, perMetre: 0.1 }); // prettier-ignore
  const seats = [], chairs = []; // prettier-ignore
  for (let z = from + 6, i = 0; z < to; z += 17 + 12 * any(i, 21), i++) {
    const { t, turn } = T(z), m = 1 + floor(any(i, 22) * 4), x = at(z, 0) + 7 + 4 * any(i, 23); // prettier-ignore
    for (let k = 0; k < m; k++) { const X = x + t[0] * k * 0.85, Z = z + t[1] * k * 0.85; const a = turn + 24 * (any(k, i) - 0.5); seats.push([X, y(X, Z) + 0.46, Z, a]); chairs.push([X, y(X, Z), Z, a, 1, TINTS[(i + k) % 5]]); } // prettier-ignore
    if (i % 3 === 0) P.crowd(at(z + 8, 0) + 3, z + 8, 2 + floor(3 * any(i, 25)), 2.5);
  }
  P.seat(seats);
  P.copies('chairs', { near: 45, close: 0, far: 220 }, chair, chairs);
  for (const q of groups) {
    const a = (q.turn * PI) / 180;
    // who sells stands behind the table, at the petrol and the scooters on the side of the sea
    const back = q.kind === 'petrol' || q.kind === 'scooters' ? -1 : 1;
    if (q.kind !== 'hut') P.crowd(q.x - 1.2 * back * sin(a), q.z - 1.2 * back * cos(a), 1, 0.2, { turn: q.turn + (back < 0 ? 180 : 0) }); // prettier-ignore
    if (q.kind !== 'hut')
      P.crowd(q.x + 2 * back * sin(a), q.z + 2 * back * cos(a), 2 + (q.i % 2), 1.4, { turn: q.turn + (back < 0 ? 0 : 180) });
    else P.lamp(q.x, q.y + 2.4, q.z, 0.5, 0xffc880, { r: 6 });
    if (q.kind === 'fruit' || q.kind === 'food' || q.kind === 'boards') P.lamp(q.x, q.y + 2.1, q.z, 0.45, 0xffe0b0, { r: 6 });
  }
  for (let z = from + 40; z < to; z += 110) P.sound('water', at(z, 0), sea + 0.5, z, { r: 70, gain: 0.7 });
}
