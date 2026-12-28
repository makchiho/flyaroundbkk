// The falls of Thi Lo Su, in the metres of the place: x north along the wall, z east, towards whoever looks at it. The brook comes through a gap in the
// ridge and goes down some hundred metres (Copernicus heights). Three groups, as Thai Wikipedia tells them: to the left the broadest, in terraces;
// in the middle a sheer wall nearly as high; to the right many thin streams over a lower one. Nobody has surveyed them: the single falls are worked out.
//   the fields of a step: js/th/erawan-falls/steps.js; dense: corners to the metre [far, near, close]; seeds: which stream runs dry first (0 never, 1 first)
import { out, outlet, shore } from '../erawan-falls/steps.js';
export { out, outlet, shore };
const { hypot, min, max } = Math;
const D = [0.42, 0.42, 0.8],
  LOW = [0.7, 0.62, 1];
// prettier-ignore
export const STEPS = [
  // the pools before the wall
  { id: 'basin', group: 0, at: [-14, 84], turn: 0, y: -12, drop: 5, w: 34, pool: [20, 10, 9], veils: [[0.08, 0.3], [0.38, 0.66], [0.74, 0.9]], seeds: [0.6, 0, 0.75], form: 'step', fed: 'pool', dense: LOW },
  { id: 'terrace', group: 0, at: [-10, 49], turn: 0, y: -7, drop: 7, w: 48, pool: [27, 18, 16], veils: [[0.06, 0.2], [0.26, 0.46], [0.52, 0.72], [0.8, 0.93]], seeds: [0.8, 0, 0.3, 0.65], form: 'curtain', front: 32.6, fed: 'pool', dense: LOW },
  { id: 'lagoon', group: 0, at: [4, 13], turn: 0, y: 0, drop: 8, w: 52, pool: [33, 18, 16], veils: [[0.1, 0.22], [0.3, 0.42], [0.5, 0.7], [0.8, 0.92]], seeds: [0.7, 0.35, 0, 0.8], form: 'domes', front: 33.6, fed: 'stream', dense: LOW },
  // left: the great stair
  { id: 'left-1', group: 1, at: [-62, 8], turn: 8, y: 1.2, drop: 12, w: 66, pool: [26, 10, 9], veils: [[0.05, 0.2], [0.23, 0.44], [0.47, 0.7], [0.73, 0.84], [0.87, 0.96]], seeds: [0.8, 0.25, 0, 0.5, 0.9], form: 'cliff', fed: 'stream', dense: D },
  { id: 'left-2', group: 1, at: [-80, -17], turn: 22, y: 13.2, drop: 21, w: 54, pool: [24, 7, 6.4], veils: [[0.04, 0.12], [0.17, 0.36], [0.39, 0.66], [0.7, 0.88]], seeds: [0.9, 0.4, 0, 0.3], form: 'wall', heads: false, fed: 'stream', dense: D },
  { id: 'left-3', group: 1, at: [-85, -47], turn: 10, y: 34.2, drop: 16, w: 72, pool: [31, 7, 6.4], veils: [[0.05, 0.12], [0.18, 0.36], [0.4, 0.66], [0.69, 0.82], [0.88, 0.95]], seeds: [0.9, 0.45, 0, 0.35, 0.7], form: 'cliff', fed: 'stream', dense: D },
  { id: 'left-4', group: 1, at: [-108, -73], turn: 28, y: 50.2, drop: 22, w: 48, pool: [21, 7, 6.4], veils: [[0.07, 0.24], [0.28, 0.58], [0.62, 0.78], [0.84, 0.92]], seeds: [0.6, 0, 0.3, 0.8], form: 'wall', heads: false, fed: 'stream', dense: D },
  { id: 'left-5', group: 1, at: [-111, -104], turn: 15, y: 72.2, drop: 24, w: 54, pool: [23, 7, 6.4], veils: [[0.1, 0.2], [0.26, 0.38], [0.42, 0.68], [0.73, 0.86]], seeds: [0.75, 0.5, 0, 0.35], form: 'wall', heads: false, fed: 'stream', dense: D },
  // the middle: a talus, then the sheer wall
  { id: 'middle-1', group: 2, at: [12, -13], turn: 2, y: 8.2, drop: 16, w: 60, pool: [26, 7, 6.4], veils: [[0.05, 0.17], [0.21, 0.44], [0.47, 0.72], [0.76, 0.9]], seeds: [0.85, 0.2, 0, 0.55], form: 'cliff', fed: 'stream', dense: D },
  { id: 'middle-2', group: 2, at: [14, -41], turn: 2, y: 24.2, drop: 70, w: 86, pool: [31, 7, 6.4], veils: [[0.12, 0.18], [0.23, 0.33], [0.36, 0.6], [0.63, 0.72], [0.77, 0.82]], seeds: [0.8, 0.4, 0, 0.25, 0.7], form: 'wall', heads: false, ragged: 9, fed: 'stream', dense: [0.34, 0.36, 0.6] },
  // right: many streams over the lower wall
  { id: 'right-1', group: 3, at: [114, 40], turn: -18, y: 7.6, drop: 14, w: 58, pool: [24, 9, 8], veils: [[0.05, 0.13], [0.16, 0.29], [0.33, 0.39], [0.42, 0.6], [0.63, 0.71], [0.75, 0.88], [0.91, 0.96]], seeds: [0.9, 0.35, 0.7, 0, 0.6, 0.4, 0.95], form: 'cliff', fed: 'stream', dense: D },
  { id: 'right-2', group: 3, at: [126, 9], turn: -14, y: 21.6, drop: 37, w: 86, pool: [36, 7.5, 6.8], veils: [[0.1, 0.14], [0.17, 0.25], [0.28, 0.31], [0.34, 0.46], [0.48, 0.52], [0.55, 0.64], [0.67, 0.7], [0.73, 0.83], [0.86, 0.9]], seeds: [0.9, 0.35, 0.75, 0, 0.6, 0.2, 0.85, 0.45, 0.95], form: 'wall', heads: false, ragged: 8, fed: 'stream', dense: D },
];
// both ends sink into the wooded slope, and no edge runs level
for (const q of STEPS) ((q.ends = -q.drop * 0.95), (q.ragged ??= q.group ? 5 : 1.6));
export const step = (id) => STEPS.find((q) => q.id === id);
const near = (q, z) => out(q, 0, outlet(q) + z),
  over = (q, z = -14, x = 0) => out(q, x, z);
/** where brooks run between them, from above to below: [line, the step out of whose pool it comes, the step over whose lip it goes] */
// prettier-ignore
export const BROOK = [
  [[over(step('left-1'), 0)], 'left-1', 'terrace'],
  [[], 'right-1', 'terrace'],
  [[near(step('basin'), 4), [-19, 116], [-15, 138], [-19, 160], [-24, 182], [-26, 205], [-29, 232], [-48, 256], [-72, 276]], 'basin', null],
];
BROOK[0][0] = [near(step('left-1'), 4), [-50, 36], [-42, 44]];
BROOK[1][0] = [near(step('right-1'), 4), [84, 62], [66, 56], [48, 52], [36, 50]];
/** the last of the trail, from the shelter of the open map to the platform: [x, z, height of the way] */
// prettier-ignore
export const TRAIL = [
  [[-262, 440, -7], [-232, 418, -9.5], [-200, 398, -11.5], [-152, 378, -15], [-112, 350, -17.5], [-76, 326, -18.3], [-40, 296, -17.8], [-10, 254, -18.4], [10, 204, -17.6], [22, 164, -15.6], [33, 132, -10.4], [42, 110, -4], [50, 94, 1], [54, 83, 2.6]],
  // down to the water of the terrace
  [[31, 139, -11.7], [27, 122, -10], [25, 106, -8.3], [23, 92, -6.7], [24, 78, -6.5], [23.5, 69, -6.4]],
];
export const DECK = { x: 54, z: 78, y: 2.6, turn: 28, w: 9, d: 5.4 }; // a platform of boards: it looks towards the gap between left and middle
/** what the land has to do */
export function pads() {
  const P = [], r = (p) => p.map((v) => +v.toFixed(1)), box = (q, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((p) => r(out(q, ...p))); // prettier-ignore
  const add = (poly, y, soft, o) => P.push({ poly, y: +y.toFixed(2), soft, ...o });
  // the brook of the map stays out: ours is drawn here
  P.push({ poly: [[-230, -170], [190, -170], [190, 300], [-230, 300]], y: 900, soft: 0.1, cap: true, dry: true }); // prettier-ignore
  // from above to below, so that a lower seat never cuts into the foot of the one over it
  const S = [...STEPS].sort((a, b) => b.y - a.y);
  // the shoulders of the hill on both sides and behind: the rock would stand there like a plate
  for (const q of S) if (q.group) add(box(q, -q.w * 0.5, q.w * 0.5, q.drop > 30 || q.id === 'left-5' ? -44 : -27, -9), q.y + q.drop + 0.3, 9 + q.drop * 0.42); // prettier-ignore
  // behind the face of a step, under its top: the old ridge would look out there
  for (const q of S) add(box(q, -q.w * 0.8, q.w * 0.8, -6, 1), q.y + q.drop * 0.3, 1.5);
  // what the squeezed hill would leave standing between the groups, and the bank before the platform
  // prettier-ignore
  for (const [poly, y, soft] of [
    [[[44, -14], [62, -14], [70, 26], [44, 26]], 9, 8],
    [[[20, 32], [74, 32], [82, 62], [58, 70], [20, 68]], -2.6, 7],
    [[[86, 56], [146, 50], [150, 76], [88, 78]], 5.4, 9],
  ]) add(poly, y, soft, { soil: 3 });
  for (const q of S) {
    const end = outlet(q), W = q.w * (q.group ? 0.6 : 0.8); // prettier-ignore
    add(box(q, -W, W, 1, q.front ? end - 0.4 : end + 3), q.y + 0.35, q.front ? 6 : 9);
  }
  for (const q of S) {
    const end = outlet(q), F = q.w * (q.group ? 0.58 : 0.8), W = q.w * 0.8; // prettier-ignore
    add(box(q, -F, F, 0.5, q.front ? end - 0.4 : end + 1.5), q.y + 0.18, q.front ? 1.6 : 2.5);
    add(Array.from({ length: 14 }, (_, i) => r(out(q, ...shore(q, i / 14, 0.97)))), q.y - 1.5, 1, { pool: q.y }); // prettier-ignore
    add(
      box(q, -(q.group ? q.w * 0.56 : W + 2), q.group ? q.w * 0.56 : W + 2, -15, q.drop > 3 ? -5.5 : -3.2),
      q.y + q.drop + (q.fed === 'pool' ? 0.1 : 0.34),
      2,
    );
    if (q.fed === 'pool') add(box(q, -q.w * 0.46, q.w * 0.46, -2.6, -0.3), q.y + q.drop - 0.3, 0.8);
    else {
      const a = (q.veils[0][0] - 0.5) * q.w, b = (q.veils.at(-1)[1] - 0.5) * q.w, m = (a + b) / 2, t = (b - a) * 0.14; // prettier-ignore
      add([[a, -2], [b, -2], [b, -5], [m + t + 0.6, -12], [m + t, -14.5], [m - t, -14.5], [m - t - 0.6, -12], [a, -5]].map((p) => r(out(q, ...p))), q.y + q.drop - 0.2, 1.3); // prettier-ignore
    }
  }
  // the beds of the brooks
  for (const [line, from, to] of BROOK) {
    const a = step(from).y - 0.4, b = to ? step(to).y + step(to).drop + 0.15 : -26, n = line.length; // prettier-ignore
    for (let k = 0; k + 1 < n; k++) {
      const y = a + ((b - a) * (k + 0.5)) / (n - 1);
      add(strip([line[k], line[k + 1]], 3.4, 0.6), y, 5);
    }
  }
  // the way, a metre and a half of level ground on both sides
  for (const L of TRAIL)
    for (let i = 0; i + 1 < L.length; i++) {
      const [x, z, h] = L[i], [u, v, m] = L[i + 1], n = Math.ceil(hypot(u - x, v - z) / 4), at = (t) => [x + (u - x) * t, z + (v - z) * t]; // prettier-ignore
      for (let k = 0; k < n; k++) add(strip([at(k / n), at((k + 1) / n)], 1.5, 0.2), h + ((m - h) * (k + 0.5)) / n, 4.5);
    }
  add(turned(DECK, 1.2), DECK.y - 0.25, 7);
  P.push({ x: -262, z: 440, r: 6.5, y: -7, soft: 7 });
  return P;
}
const turned = ({ x, z, turn, w, d }, more) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const s = Math.sin((turn * Math.PI) / 180), c = Math.cos((turn * Math.PI) / 180), u = a * (w / 2 + more), v = b * (d / 2 + more); return [+(x + u * c + v * s).toFixed(1), +(z - u * s + v * c).toFixed(1)]; }); // prettier-ignore
/** a strip w metres to either side of a line, `on` metres longer at both ends */
export function strip(line, w, on = 0) {
  const side = (s) =>
    line.map(([x, z], i) => {
      const [a, b] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, k = i ? (i === line.length - 1 ? on : 0) : -on; // prettier-ignore
      return [+(x + s * w * v + u * k).toFixed(1), +(z - s * w * u + v * k).toFixed(1)];
    });
  return [...side(1), ...side(-1).reverse()];
}
/** where nothing of the land's own grows */
export function clear() {
  const pool = (q) => { const W = q.w * (q.group ? 0.6 : 0.82), L = outlet(q) + 2; return [[-W, -7], [W, -7], [W, L], [-W, L]].map((p) => out(q, ...p).map((v) => +v.toFixed(1))); }; // prettier-ignore
  return [
    ...STEPS.map(pool),
    ...BROOK.map(([l]) => strip(l, 3.4)),
    ...TRAIL.map((l) => strip(l.map(([x, z]) => [x, z]), 1.7)), // prettier-ignore
    turned(DECK, 2),
    // the view from the platform: the forest opens towards the falls
    [[50, 78], [26, 88], [8, 98], [-30, 100], [-46, 60], [-34, 30], [40, 30], [64, 48], [124, 58], [118, 84], [66, 80]], // prettier-ignore
    [[-270, 432], [-254, 432], [-254, 448], [-270, 448]], // prettier-ignore
  ];
}
