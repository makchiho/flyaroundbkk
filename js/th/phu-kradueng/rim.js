// The southern rim of Phu Kradueng at Pha Lom Sak, as one sum for the rock, the trees and whoever stands there. Metres of the place: x east, z south.
// Where the plateau breaks off is read from the open heights, which know one point in some 30 m and round the edge away. The blocks, the beds and how
// far the rock stands out are worked out by rule: no survey and no picture was measured.
import { noise, hash, clamp, smooth } from '../../land/noise.js';
const { floor, hypot, max, min, round } = Math;
const BREAK = [[-600, -520], [-560, -468], [-520, -412], [-480, -360], [-440, -326], [-400, -298], [-360, -262], [-320, -235], [-280, -200], [-240, -172], [-200, -140], [-160, -108], [-120, -85], [-80, -60], [-40, -30], [0, -2], [40, 20], [80, 38], [120, 48], [160, 62], [200, 78], [240, 100], [280, 120], [320, 132], [360, 148], [400, 165], [440, 185], [480, 210], [520, 236]]; // prettier-ignore
const S = 2; // metres between the points of the smoothed line
const L = [];
for (let i = 1; i + 2 < BREAK.length; i++) {
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => BREAK[i + k]), n = round(hypot(c[0] - b[0], c[1] - b[1]) / S); // prettier-ignore
  for (let k = 0; k < n; k++) {
    const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); // prettier-ignore
    L.push([f(0), f(1)]);
  }
}
const RUN = [0];
for (let i = 1; i < L.length; i++) RUN.push(RUN[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
export const LENGTH = RUN[RUN.length - 1];
/** the smoothed line at s metres from its western end: [x, z, outward x, outward z] */
export function line(s) {
  s = clamp(s, 0, LENGTH - 0.01);
  let a = 0, b = L.length - 1; // prettier-ignore
  while (b - a > 1) { const m = (a + b) >> 1; if (RUN[m] <= s) a = m; else b = m; } // prettier-ignore
  const f = (s - RUN[a]) / (RUN[b] - RUN[a]), p = L[max(0, a - 6)], q = L[min(L.length - 1, b + 6)], l = hypot(q[0] - p[0], q[1] - p[1]); // prettier-ignore
  return [L[a][0] + (L[b][0] - L[a][0]) * f, L[a][1] + (L[b][1] - L[a][1]) * f, -(q[1] - p[1]) / l, (q[0] - p[0]) / l];
}
/** the s of the line nearest to a point */
export function nearest(x, z) {
  let best = 0, d = 1e9; // prettier-ignore
  L.forEach((p, i) => { const e = hypot(p[0] - x, p[1] - z); if (e < d) ((d = e), (best = i)); }); // prettier-ignore
  return RUN[best];
}
export const VIEW = nearest(0, 0);
// joints cut the rock into blocks some metres wide; k: which layer
const block = (s, k, wide) => {
  const i = floor(s / wide), t = s / wide - i, a = hash(i, k), b = hash(i + 1, k), c = 0.5 + 0.3 * (hash(i, k + 91) - 0.5); // prettier-ignore
  return a + (b - a) * smooth(c - 0.05, c + 0.05, t);
};
/** how far the edge stands out beyond the line, metres */
export const out = (s) => 9 + 5 * (noise(s / 61, 3.7, 31) - 0.5) + 3.4 * (block(s, 5, 13) - 0.5) + 1.3 * (block(s, 6, 4.3) - 0.5) + 4 * smooth(34, 6, Math.abs(s - VIEW)); // prettier-ignore
/** the point w metres inside the edge (outside: negative): [x, z] */
export function spot(s, w) {
  const [x, z, u, v] = line(s), d = out(s) - w; // prettier-ignore
  return [x + u * d, z + v * d];
}
// beds lie level through the whole mountain: thickness and hardness by depth
export const BED = [0];
for (let i = 0; BED[i] < 90; i++) BED.push(BED[i] + (i ? 0.6 + 3.6 * hash(i, 71) ** 2 : 1.3));
/** how far the face of bed i stands back, y metres under the rim */
export function back(s, y, i) {
  const t = clamp((y - BED[i]) / (BED[i + 1] - BED[i])),
    soft = i ? hash(i, 13) ** 1.8 : 0;
  return max(
    -0.6,
    2.3 * soft * (0.35 + 0.65 * noise(s / 17, i * 1.7, 17)) + // soft beds are hollowed out, hard ones overhang them
      1.7 * (block(s + i * 1.3, 40 + (i >> 1), 5.7) - 0.35) * smooth(0, 4, y) +
      0.7 * (block(s + i * 2.9, 60 + i, 2.6) - 0.5) * smooth(0, 2, y) +
      0.3 * (2 * t - 1) ** 4 + // the edges of each bed are worn round
      y * (0.015 + 0.04 * noise(s / 83, 9.1, 19)),
  );
}
