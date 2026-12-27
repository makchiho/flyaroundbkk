// The backs of rock as sums, for the stone, the plants and whoever stands on them. Metres of the place: x east, z south, y over its zero.
// Lines and widths follow the outlines of the open map; the heights of the backs, the shape of the heads and every bed of the rock are guessed.
import { noise, hash, clamp, smooth } from '../../land/noise.js';
const { hypot, max, min, sqrt, abs, sign } = Math;
// from the tail to the head: x, z, half the width, height of the back
const LINES = [
  [[-131, -185, 3.4, 15], [-119, -171, 3.8, 16.9], [-102, -153, 4.2, 17.8], [-85, -135, 4.6, 18.3], [-69, -118, 5.2, 18.8], [-53, -100, 6, 19], [-37, -82, 7, 18.9], [-22, -63, 8.6, 18.4], [-5, -46, 11, 17.4], [8, -32, 12, 16], [16, -19, 12, 14.2], [20, -4, 11.5, 11.6]],
  [[-47, -57.5, 3.4, 11.8], [-39, -49, 5.2, 13.2], [-25, -30, 9, 15], [-11, -11, 11.6, 15.8], [2, 9, 13, 15.6], [15, 28, 13.6, 14.2], [25, 40, 13.6, 12.4], [34, 52, 13, 10]],
  [[-165, -174, 2.4, 15], [-151, -154, 3.8, 16.8], [-129, -126, 3.8, 17.1], [-115, -107, 4, 17.5], [-101, -87, 5, 18], [-86, -69, 6.6, 18.4], [-70, -52, 8.6, 18.2], [-54, -34, 9.6, 17.2], [-43, -19, 9.4, 15.6], [-33, -4, 9, 13]],
  [[-180, -368, 7, 8], [-167, -342, 9.6, 11], [-153, -325, 12, 12.6], [-142, -305, 12, 12.4], [-129, -284, 11, 9.6]],
]; // prettier-ignore
const curve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); // prettier-ignore
const ROCKS = LINES.map((P, k) => {
  const L = [], n = P.length; // prettier-ignore
  for (let i = 0; i + 1 < n; i++)
    for (let j = 0; j < 12; j++) L.push([0, 1, 2, 3].map((q) => curve(P[max(0, i - 1)][q], P[i][q], P[i + 1][q], P[min(n - 1, i + 2)][q], j / 12)));
  L.push(P[n - 1]);
  const run = [0];
  for (let i = 1; i < L.length; i++) run.push(run[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  return { L, run, long: run[L.length - 1], k };
}); // prettier-ignore
export const COUNT = ROCKS.length;
export const long = (k) => ROCKS[k].long;
/** the middle line of rock k at s metres from its tail: [x, z, half the width, height, along x, along z] */
export function spine(k, s) {
  const { L, run, long } = ROCKS[k];
  s = clamp(s, 0, long - 0.001);
  let a = 0, b = L.length - 1; // prettier-ignore
  while (b - a > 1) { const m = (a + b) >> 1; if (run[m] <= s) a = m; else b = m; } // prettier-ignore
  const f = (s - run[a]) / (run[b] - run[a]), p = L[max(0, a - 5)], q = L[min(L.length - 1, b + 5)], l = hypot(q[0] - p[0], q[1] - p[1]); // prettier-ignore
  return [0, 1, 2, 3].map((i) => L[a][i] + (L[b][i] - L[a][i]) * f).concat((q[0] - p[0]) / l, (q[1] - p[1]) / l);
}
const HEAD = 15; // metres over which the head rounds off
/** half the width at s, with the head rounded off and the edge worn uneven */
const half = (k, s, side) => {
  const d = long(k) - s, w = spine(k, s)[2]; // prettier-ignore
  const wear = 1.7 * (noise(s / 19, side * 3 + k * 7, 61) - 0.5) + 0.8 * (noise(s / 6.3, side * 3 + k * 7, 62) - 0.5);
  return (w + wear * smooth(2, 10, d)) * (d < HEAD ? sqrt(max(0, 1 - (1 - d / HEAD) ** 2)) : 1);
};
/** a point of the back of rock k: s metres from its tail, c from -1 (left edge) to 1 (right edge) */
export function on(k, s, c) {
  const [x0, z0, , h, u, v] = spine(k, s), w = half(k, s, sign(c)) * c, x = x0 - v * w, z = z0 + u * w; // prettier-ignore
  // e: 0 on the middle line, 1 on the edge, round the head as well
  const a = max(0, 1 - (long(k) - s) / HEAD), e = min(1, sqrt(a * a + c * c * (1 - a * a))); // prettier-ignore
  // the back is domed and worn into long swells; the head bows down
  const y =
    h -
    1.6 * e * e -
    3.4 * (1 - sqrt(1 - e ** 5)) +
    0.75 * (noise(x / 13, z / 13, 5 + k) - 0.5) +
    0.3 * (noise(x / 4, z / 4, 6) - 0.5);
  // hollows where the rain stands, and joints right across
  const pan = smooth(0.62, 0.74, noise(x / 3.1, z / 3.1, 44)) * smooth(0.85, 0.6, e), i = Math.floor(s / 17), cut = s - (i + 0.2 + 0.6 * hash(i, 70 + k)) * 17 - 1.6 * (noise(c * 1.7 + 4, i, 9) - 0.5); // prettier-ignore
  return [x, y - 0.22 * pan - 0.42 * Math.exp(-((cut / 0.42) ** 2)), z];
}
/** a point of the flank: t from -1 (tail, left) over 0 (tip of the head) to 1 (tail, right), y metres under the edge */
export function flank(k, t, y) {
  const R = 9, l = long(k), p = abs(t) * sqrt((l + R) ** 2 - R * R), s = max(0, l - (sqrt(p * p + R * R) - R)), side = sign(t) || 1; // prettier-ignore
  const [x, h, z] = on(k, s, side), [x0, z0, w, , u, v] = spine(k, s); // prettier-ignore
  // outward: across the line, and at the tip along it
  const a = min(1, half(k, s, side) / w), b = sqrt(max(0, 1 - a * a)), ox = -v * side * a + u * b, oz = u * side * a + v * b, q = side * s; // prettier-ignore
  const bed = y + 1.6 * (noise(s / 37, k * 5, 21) - 0.5); // the beds lie almost level
  const out =
    0.7 * smooth(0, 3, y) - // it bulges under the edge,
    0.055 * max(0, y - 3) - // the flank leans back a little,
    2.4 * smooth(10, 18, y) * noise(q / 23, k + 3, 22) + // is hollowed out further down,
    1.5 * (noise(q / 12, y / 15, 23) - 0.5) +
    0.75 * (noise(q / 3.6, y / 9, 24) - 0.5) * smooth(0.6, 4, y) - // fluted by the water,
    0.62 * smooth(0.55, 0.8, noise(bed / 1.5, 3.1, 25)) * smooth(0.5, 2, y); // and softer beds stand back
  return [x + ox * out, h - y, z + oz * out, s];
}
/** outlines a little wider than the rocks, for the trees to keep off */
export const OUTLINES = ROCKS.map((r, k) => {
  const at = (s, c) => { const [x, z, w, , u, v] = spine(k, s), o = (w + 1.5) * c; return [Math.round(x - v * o), Math.round(z + u * o)]; }, n = Math.ceil(r.long / 14), S = Array.from({ length: n + 1 }, (_, i) => (r.long * i) / n); // prettier-ignore
  return [...S.map((s) => at(s, 1)), ...S.reverse().map((s) => at(s, -1))];
}); // prettier-ignore
/** metres from a point to the nearest edge of a rock, negative on one */
export const gap = (x, z) => min(...ROCKS.map((r) => min(...r.L.map((p) => hypot(p[0] - x, p[1] - z) - p[2])))); // prettier-ignore
