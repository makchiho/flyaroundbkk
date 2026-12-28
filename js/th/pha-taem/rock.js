// The cliff of Pha Taem as sums: for the ground (`relief` in place.js), for the wall with its roof of rock, and for whoever walks below it.
// The line of the edge, the path along its foot and the painted places are the open map's; the heights on top and down the slope the open
// survey's, which knows one point in some 30 m and makes a hillside of the cliff. Guessed: how high the wall stands, every bed and roof of it,
// and the way back up at its eastern end.
//   x east, z south, metres of the place; 0 is 200 m above the sea. s metres along the edge from the west, d metres out from it (minus: on top)
import { noise as wave, hash, clamp, smooth, mix } from '../../land/noise.js';
const noise = (x, y, k) => 0.5 + 0.5 * wave(x, y, k);
const { hypot, max, min, floor, abs, sin, PI, round } = Math;
const POINTS = [[-208, 0], [-172, 24], [-145, 42], [-118, 52], [-93, 46], [-60, 33], [-29, 21], [12, -4], [55, -30], [82, -49], [110, -68], [150, -97], [189, -120], [228, -144], [266, -162], [305, -181], [345, -196], [400, -213], [440, -226]]; // prettier-ignore
// s, the land 45 m behind the edge, the edge, the foot of the wall, the land 45 m below it
const HIGH = [[0, -2.5, -4, -7, -14], [43, -2.5, -4.4, -7.5, -14], [76, -2.6, -5, -11, -23], [105, -2.6, -4.6, -20, -43], [130, -2.6, -3.6, -26.4, -50], [166, -1, -2.6, -27.6, -50], [199, 1, -1.2, -27.4, -51], [247, 3, 0.4, -26, -49], [297, 4, 1, -25, -48], [330, 5, 1.6, -24.4, -47], [364, 5, 2.6, -23.4, -45], [413, 8, 6, -21, -43], [459, 17, 12, -17, -42], [505, 23, 17, -12.6, -41], [547, 24, 18.6, -10.4, -40], [590, 24, 19.6, -8, -37], [618, 25, 20, -1, -35], [640, 25, 20.6, 12.6, -34], [660, 26, 22, 20, -34], [690, 29, 25, 23.6, -34], [732, 31, 26, 24, -35]]; // prettier-ignore
// ---- the edge, a point a metre ----
const curve = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const EDGE = (() => {
  const L = [], n = POINTS.length, p = (i, k) => POINTS[clamp(i, 0, n - 1)][k]; // prettier-ignore
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < 60; j++) L.push([0, 1].map((k) => curve(p(i - 1, k), p(i, k), p(i + 1, k), p(i + 2, k), j / 60))); // prettier-ignore
  L.push(POINTS[n - 1]);
  const run = [0];
  for (let i = 1; i < L.length; i++) run.push(run[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const long = floor(run.at(-1)), Q = []; // prettier-ignore
  for (let s = 0, i = 0; s <= long; s++) {
    while (i + 2 < L.length && run[i + 1] < s) i++;
    const f = (s - run[i]) / (run[i + 1] - run[i]);
    Q.push([mix(L[i][0], L[i + 1][0], f), mix(L[i][1], L[i + 1][1], f)]);
  }
  return Q.map(([x, z], i) => { const a = Q[max(0, i - 6)], b = Q[min(long, i + 6)], l = hypot(b[0] - a[0], b[1] - a[1]); return [x, z, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // prettier-ignore
})();
export const LONG = EDGE.length - 1;
/** s metres along the edge, d metres out from it: [x, z, outward x, outward z] */
export function at(s, d = 0) {
  s = clamp(s, 0, LONG - 0.001);
  const i = floor(s), f = s - i, a = EDGE[i], b = EDGE[i + 1], q = [0, 1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f); // prettier-ignore
  return [q[0] + q[2] * d, q[1] + q[3] * d, q[2], q[3]];
}
const spot = { s: 0, d: 0 };
/** and back: where along the edge and how far out x, z lies. The same object every time */
export function along(x, z) {
  let best = 1e18, k = 0; // prettier-ignore
  const far = (i) => (EDGE[i][0] - x) ** 2 + (EDGE[i][1] - z) ** 2;
  for (let i = 0; i <= LONG; i += 12) { const q = far(i); if (q < best) ((best = q), (k = i)); } // prettier-ignore
  for (let i = max(0, k - 11), e = min(LONG, k + 11); i <= e; i++) { const q = far(i); if (q < best) ((best = q), (k = i)); } // prettier-ignore
  const [a, b, u, v] = EDGE[k];
  spot.d = (x - a) * u + (z - b) * v;
  spot.s = clamp(k + (x - a) * v - (z - b) * u, 0, LONG);
  if (k === 0 || k === LONG) spot.d = (spot.d < 0 ? -1 : 1) * Math.sqrt(best);
  return spot;
}
const rows = { s: NaN, back: 0, rim: 0, foot: 0, low: 0 };
/** the four heights at s: { back, rim, foot, low }. The same object every time */
export function high(s) {
  if (rows.s === s) return rows;
  let i = 0;
  while (i + 2 < HIGH.length && HIGH[i + 1][0] < s) i++;
  const a = HIGH[i], b = HIGH[i + 1], f = clamp((s - a[0]) / (b[0] - a[0]), 0, 1), k = 0.5 * f + 0.5 * f * f * (3 - 2 * f); // prettier-ignore
  rows.s = s;
  rows.back = mix(a[1], b[1], k);
  rows.rim = mix(a[2], b[2], k) + 0.5 * wave(s / 31, 1, 201);
  rows.foot = mix(a[3], b[3], k) + 0.35 * wave(s / 17, 2, 202);
  rows.low = mix(a[4], b[4], k);
  return rows;
}
/** where the wall itself begins and ends */
export const WEST = 96, EAST = 668; // prettier-ignore
/** the painted stretches: [from, to] in metres along the edge. The first two are where the map has its first and second group */
export const PAINTED = [[219, 243], [326, 350], [476, 556]]; // prettier-ignore
/** how much a stretch belongs to a painted one: there the wall is smooth and stands under a deep roof */
export const smoothed = (s) => PAINTED.reduce((k, [a, b]) => max(k, smooth(a - 9, a - 1, s) * smooth(b + 9, b + 1, s)), 0);

// ---- the wall ----
/** the nose of rock one stands on when one arrives: from it the wall is seen running east */
export const NOSE = 152;
const bay = (s) =>
  2.6 * wave(s / 37, 3, 203) +
  1.2 * wave(s / 13, 4, 204) -
  1 +
  7.5 * Math.exp(-(((s - NOSE) / 9) ** 2)) -
  1.6 * Math.exp(-(((s - NOSE - 24) / 12) ** 2));
// the edge itself has lost blocks of a few metres, with sharp corners
const bite = (s) => { const q = s / 4.6 + 0.25 * wave(s / 9, 6, 232), i = floor(q), f = q - i, a = hash(i, 233), b = hash(i + 1, 233), cut = (v) => -2.3 * max(0, v - 0.5) - 0.5 * v; return mix(cut(a), cut(b), smooth(0.93, 1, f)); }; // prettier-ignore
// every 9 to 20 m a joint; what lies between two of them has lost a block here and there
const block = (s, y) => {
  const q = s / 13 + 0.35 * wave(y / 9, 3, 205), i = floor(q), f = q - i, r = floor((y + 60) / 5.5 + 1.2 * noise(i, 3, 206)), lost = noise(i * 7.7, r * 5.3, 207); // prettier-ignore
  return -0.7 * smooth(0.06, 0, min(f, 1 - f)) * noise(y / 5, i, 208) - 1.2 * smooth(0.5, 0.6, lost) * smooth(0.02, 0.08, min(f, 1 - f)); // prettier-ignore
};
// clefts from the edge down, where a tree has found hold: [s, half its width, metres deep]
export const CLEFTS = [[141, 3, 3], [196, 3.4, 4], [283, 4, 4.6], [306, 2.4, 2.6], [392, 4.4, 5], [441, 3, 3.4], [588, 4, 4.4], [628, 3, 3]]; // prettier-ignore
const cleft = (s) => CLEFTS.reduce((c, [a, w, d]) => max(c, d * smooth(w, 0.5, abs(s - a) + 0.8 * wave(s / 2.1, a, 209))), 0);
/** how high the painted wall reaches before the roof juts out, metres over the foot */
export const brow = (s) => (4.6 + 0.7 * wave(s / 21, 5, 210)) * min(1, tall(s) / 13);
/** the height of the wall */
export const tall = (s) => { const q = high(s); return max(0.5, q.rim - q.foot); }; // prettier-ignore
/** how far the roof juts out over it */
export const roof = (s) => {
  const k = smoothed(s), t = min(1, tall(s) / 15); // prettier-ignore
  return t * mix(0.9 + 3.2 * smooth(0.3, 0.75, noise(s / 24, 6, 211)), 3.6 + 0.7 * wave(s / 15, 7, 212), k);
};
// the wall over its brow: share of the way up, how much of the roof is left there, and of its own
const UP = [[0, 1, 0], [0.09, 1.05, 0.3], [0.3, 0.92, 0.1], [0.36, 0.55, -0.9], [0.42, 0.5, -1.2], [0.47, 0.75, 0.2], [0.66, 0.62, 0.1], [0.71, 0.4, -0.7], [0.76, 0.45, -0.5], [0.8, 0.55, 0.5], [0.93, 0.45, 0.2], [1, 0.25, -0.5]]; // prettier-ignore
/** how far the wall stands out from the edge at s, y */
export function wall(s, y) {
  const { foot } = high(s), H = tall(s), b = brow(s), h = y - foot, k = smoothed(s), R = roof(s), ends = smooth(WEST - 2, WEST + 16, s) * smooth(EAST, EAST - 26, s); // prettier-ignore
  const shape = bay(s);
  if (h <= b) {
    // the wall by the path: a worn foot, then smooth and nearly upright
    const t = max(0, h);
    return shape + 0.75 * smooth(0.55, 0, t) + 0.06 * t + (1 - k) * (0.7 * (noise(s / 3.9, y / 6, 213) - 0.5) + 0.5 * block(s, y)) + 0.2 * wave(s / 6, y / 4, 214) + 0.08 * wave(s / 1.7, y / 0.8, 215) + 0.1 * smooth(0.1, 0.5, wave(s / 5, (y + 0.3 * wave(s / 9, 2, 234)) / 0.55, 235)); // prettier-ignore
  }
  const t = clamp((h - b) / max(1, H - b), 0, 1);
  let i = 0;
  while (i + 2 < UP.length && UP[i + 1][0] < t) i++;
  const A = UP[i], B = UP[i + 1], f = smooth(A[0], B[0], t), bed = y + 1.3 * noise(s / 47, 8, 216); // prettier-ignore
  return (
    shape + R * mix(A[1], B[1], f) +
    ends * (mix(A[2], B[2], f) + block(s, y) + 0.8 * (noise(bed / 1.15, 4.2, 217) - 0.5) + 1.1 * (noise(s / 4.1, y / 9, 218) - 0.5) + 0.4 * (noise(s / 1.3, y / 1.5, 219) - 0.5) - cleft(s) * smooth(0.05, 0.4, t)) +
    (0.9 * wave(s / 9, 9, 220) + bite(s)) * smooth(0.74, 0.8, t) * ends
  ); // prettier-ignore
}
/** the pavement of rock on top, d out from the edge (minus) */
export function lid(s, d) {
  const { rim, back } = high(s), [x, z] = at(s, d), k = clamp(-d / 45, 0, 1); // prettier-ignore
  // it lies in broad steps a hand or two high, as sandstone does
  const swell = 0.5 * wave(x / 19, z / 19, 221) + 0.22 * wave(x / 6, z / 6, 222), q = (rim + swell) / 0.34, i = floor(q); // prettier-ignore
  return mix(rim + swell, (i + smooth(0.42, 0.62, q - i)) * 0.34, 0.75) + (back - rim) * k * k + 0.05 * wave(x / 1.7, z / 1.7, 223); // prettier-ignore
}

// ---- the path ----
// from the top down to the western end of the wall, along its foot, and up again at the eastern end: x, z, height
const DOWN = [[-143, 15, -4.6], [-150, 26, -6.6], [-146, 41, -10.2], [-150, 57, -14.4], [-170, 65, -17], [-181, 71, -19.2], [-172, 79, -21.4], [-150, 80, -23], [-134, 72, -22.6]]; // prettier-ignore
const FOOT = (s) => bay(s) + 2.7 + 0.4 * sin(s / 11) + 0.3 * wave(s / 9, 1, 224);
const BACK = [[602, 5, -6.4], [620, 10, -1.6], [640, 16, 3.4], [659, 17, 8.2], [669, 11, 11.4], [664, 4.5, 14.2], [656, 3, 16.6], [659, -4, 19.2], [651, -13, 20.6], [638, -20, 21.7]]; // prettier-ignore
export const TRAIL = (() => {
  const L = DOWN.map((p) => [...p]);
  for (let s = 108; s <= 594; s += 6) L.push([...at(s, FOOT(s)).slice(0, 2), high(s).foot + 0.1]);
  for (const [s, d, y] of BACK) L.push([...at(s, d).slice(0, 2), y]);
  // even steps of a metre and a half, corners worn off
  const run = [0];
  for (let i = 1; i < L.length; i++) run.push(run[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const n = round(run.at(-1) / 1.5), Q = []; // prettier-ignore
  for (let k = 0, i = 0; k <= n; k++) {
    const s = (k * run.at(-1)) / n;
    while (i + 2 < L.length && run[i + 1] < s) i++;
    const f = (s - run[i]) / (run[i + 1] - run[i]);
    Q.push([0, 1, 2].map((m) => mix(L[i][m], L[i + 1][m], f)));
  }
  return Q.map((p, i) => { const o = [0, 0, 0], r = min(3, i, n - i); for (let j = -r; j <= r; j++) for (let m = 0; m < 3; m++) o[m] += Q[i + j][m] / (2 * r + 1); return o; }); // prettier-ignore
})();
// squares of 8 m, so that the nearest step of the path is soon found
const near = new Map();
TRAIL.forEach(([x, z], i) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (floor(x / 8) + a) * 4096 + floor(z / 8) + b; (near.get(k) ?? near.set(k, new Set()).get(k)).add(i); } }); // prettier-ignore
/** metres to the middle of the path (99: far) and its height there. The same object every time */
const foot = { d: 99, y: 0 };
export function trod(x, z) {
  foot.d = 99;
  const S = near.get(floor(x / 8) * 4096 + floor(z / 8));
  if (S)
    for (const i of S) {
      const a = TRAIL[i], b = TRAIL[i + 1]; // prettier-ignore
      if (!b) continue;
      const u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v), 0, 1), d = hypot(x - a[0] - u * t, z - a[1] - v * t); // prettier-ignore
      if (d < foot.d) ((foot.d = d), (foot.y = mix(a[2], b[2], t)));
    }
  return foot;
}

// ---- the ground ----
export const box = [-270, -330, 520, 170];
/** how much of the ground is this file's, 0 to 1 */
export function part(x, z) {
  if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) return 0;
  const { s, d } = along(x, z);
  return smooth(0, 46, s) * smooth(LONG, LONG - 40, s) * (d < 0 ? smooth(64, 40, -d) : smooth(66, 46, d));
}
export function height(x, z, fine = false) {
  const { s, d } = along(x, z), { rim, foot, low } = high(s), k = smooth(3, 14, rim - foot); // prettier-ignore
  // under the rock's own mesh the ground falls from the top to the foot; where there is no wall it is a slope
  const a = mix(-24, -14, k), b = mix(9, -6.5, k), up = lid(s, min(d, 0)) - 0.3 * smooth(-15, -13, d) * k; // prettier-ignore
  const t = clamp((d - 5) / 41, 0, 1), down = mix(foot, low, 0.72 * t + 0.28 * t * t) + (0.9 * wave(x / 11, z / 11, 225) + 0.35 * wave(x / 3.7, z / 3.7, 226)) * smooth(4, 14, d); // prettier-ignore
  let h = d > 46 ? low - 0.42 * (d - 46) : mix(up, down, smooth(a, b, d));
  const w = trod(x, z);
  h = mix(h, w.y, smooth(s > 612 ? 7 : 3.4, 1.1, w.d)); // cut into the steep slope in the east
  return h + (fine ? 0.05 * wave(x / 1.1, z / 1.1, 227) * smooth(0.7, 2, w.d) : 0);
}
export const water = () => -1e4;
export const shoulder = () => 0;
export const sand = () => 0;
/** what covers it: 13 rock, 7 bare earth, 3 grass, 1 forest */
export function kind(x, z) {
  if (trod(x, z).d < 1.2) return 7;
  const { d } = along(x, z), g = wave(x / 15, z / 15, 228) + 0.4 * wave(x / 4, z / 4, 229); // prettier-ignore
  if (d < 0) return d > -26 + 9 * g ? 13 : g > 0.3 ? 3 : 1;
  return 1;
}
export function tint(x, z) {
  const k = kind(x, z), g = 0.88 + 0.2 * noise(x / 11, z / 11, 230) + 0.1 * noise(x / 3, z / 3, 231); // prettier-ignore
  return (k === 13 ? [122, 112, 98] : k === 3 ? [132, 120, 66] : k === 7 ? [150, 116, 82] : [50, 64, 34]).map((c) => c * g);
}
