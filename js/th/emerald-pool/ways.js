// Where things lie at the Emerald Pool, in metres of the place: outlines and ways after the open map, the stream worked out. Pure sums.
import { curve } from '../kit/mesh.js';
const { sin, cos, atan2, hypot, PI, floor } = Math;
export const MID = [1, 10]; // the pool is star-shaped seen from here
const OUTLINE = [[21.1, 3.2], [17.3, -2.5], [12.7, -5], [6.9, -1.8], [1.5, -3.4], [-8.2, -0.3], [-15, 9.6], [-10.4, 18.1], [0, 26.4], [7.1, 26.4], [11.2, 23.1], [11.2, 14.5], [14.5, 8.2]]; // prettier-ignore
export const KAEW = [[-169.7, 12.3], [-175.8, 22.2], [-175.4, 30], [-166, 33.5], [-146.6, 36.2], [-134.7, 35.7], [-129, 29], [-124.3, 25], [-122.5, 13.8], [-140.2, 5], [-154.8, 6.4], [-167, 3.6], [-174.9, 5.4]]; // prettier-ignore
// radius by angle, worked out once: N directions round a middle
const N = 180;
function star(line, [mx, mz]) {
  const L = curve(line, 8, true), R = new Array(N).fill(0); // prettier-ignore
  for (let k = 0; k < N; k++) {
    const a = (k / N) * 2 * PI, u = [sin(a), cos(a)]; // prettier-ignore
    for (let i = 0; i < L.length; i++) {
      const p = L[i], q = L[(i + 1) % L.length], e = [q[0] - p[0], q[1] - p[1]], w = [p[0] - mx, p[1] - mz], d = u[0] * e[1] - u[1] * e[0]; // prettier-ignore
      if (Math.abs(d) < 1e-9) continue;
      const r = (w[0] * e[1] - w[1] * e[0]) / d, t = (w[0] * u[1] - w[1] * u[0]) / d; // prettier-ignore
      if (r > 0 && t >= 0 && t <= 1) R[k] = Math.max(R[k], r);
    }
  }
  return (a) => {
    const f = ((((a / (2 * PI)) % 1) + 1) % 1) * N, i = floor(f), t = f - i; // prettier-ignore
    return R[i % N] + (R[(i + 1) % N] - R[i % N]) * t;
  };
}
const make = (line, mid) => {
  // the shore between the points of the map is not smooth: small lobes, the same for the water and the rock
  const S = star(line, mid), R = (a) => S(a) + 0.16 * sin(a * 13 + 1) + 0.11 * sin(a * 21 + 2 * sin(a * 3)) + 0.06 * sin(a * 37); // prettier-ignore
  return {
    mid,
    R,
    /** a: the direction seen from its middle (0 = +z, a quarter turn = +x); out: metres beyond the shore; r: share of the way to it */
    at: (a, out = 0, r = 1) => [mid[0] + sin(a) * (R(a) * r + out), mid[1] + cos(a) * (R(a) * r + out)],
    ring: (n, out = 0, r = 1) => Array.from({ length: n }, (_, k) => [mid[0] + sin((k / n) * 2 * PI) * (R((k / n) * 2 * PI) * r + out), mid[1] + cos((k / n) * 2 * PI) * (R((k / n) * 2 * PI) * r + out)]), // prettier-ignore
    /** metres outside the shore, less than 0 in the water */
    off: (x, z) => hypot(x - mid[0], z - mid[1]) - R(atan2(x - mid[0], z - mid[1])),
  };
};
export const POOL = make(OUTLINE, MID);
export const GLASS = { ...make(KAEW, [-150, 20]), y: -3.1 }; // the crystal pool, further down
export const SILL = atan2(-11.4, 8.4); // the direction in which the pool brims over
/** the stream from the last basin of the sill down to the crystal pool: [x, z, height of its bed] */
export const STREAM = [[-19.6, 25, -1.62], [-25, 28.4, -1.68], [-34, 30.6, -1.75], [-46, 31.5, -1.85], [-60, 29.4, -2.05], [-74, 31, -2.3], [-88, 28.8, -2.6], [-102, 30.6, -2.9], [-113, 27.4, -3.2], [-121.2, 25.6, -3.32]]; // prettier-ignore
/** the boardwalk: from the visitors' centre to the pool and along its shore. [x, z, height of the ground there] */
export const WAY = [[-138, -55, 6.2], [-114, -55, 4.6], [-107, -50, 4.1], [-94, -35, 2.9], [-80, -19, 1.9], [-68, -9.5, 1.2], [-57, -2.4, 0.7], [-48, 1.6, 0.4], [-40, 3, 0.25], [-29, 2.6, 0.15], [-22.6, 3.6, 0.12], [-19.2, 8.5, 0.12], [-17.2, 14, 0.05], [-13.4, 20.4, -0.1], [-8.6, 26.2, 0.05], [-4.7, 31, 0.12]]; // prettier-ignore
/** trodden earth: to the crystal pool, and the round through the wood that goes on to the blue spring */
export const EARTH = [
  [[-57, -2.4, 0.7], [-70, 5, 0.2], [-83, 11, -0.6], [-98, 13.4, -1.5], [-112, 14, -2.2], [-117, 17, -2.6]],
  [[-57, -2.4, 0.7], [-42, -10, 1.2], [-27, -17.6, 1.6], [-8, -21, 1.6], [14, -26, 1.4], [30, -31, 1.2], [37, -40, 1.2], [50, -47, 1.4], [72, -42, 1.6], [88, -33.5, 1.6], [106, -30.5, 1.8], [124, -29, 2]],
]; // prettier-ignore
/** what a line of [x, z, y] is like every so many metres */
export function every(line, step) {
  const L = curve(line, 6), Q = [L[0]]; // prettier-ignore
  let left = step;
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    let s = left;
    for (; s <= l; s += step) Q.push(a.map((v, k) => v + ((b[k] - v) * s) / l));
    left = s - l;
  }
  return Q;
}
/** a band w metres to either side of a line, as an outline */
export function band(line, w, step = 8) {
  const Q = every(line, step), side = (s) => Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * w * s, p[1] + ((b[0] - a[0]) / l) * w * s]; }); // prettier-ignore
  return [...side(1), ...side(-1).reverse()];
}
