// The way of the procession on Luang Road: down the side of the temple and back along the other. No three.js.
const { hypot, atan2, PI, sin, cos, floor, min } = Math;
// the middle of the road, from north to south, after the open map; it is 14 m wide
const MID = [[80.5, -45.6], [72.2, -19.9], [53.9, 34.5], [46.4, 59.5]]; // prettier-ignore
const long = MID.slice(1).map((p, i) => hypot(p[0] - MID[i][0], p[1] - MID[i][1]));
/** how long that piece of road is */
export const LONG = long.reduce((a, b) => a + b, 0);
/** s metres from its north end, d metres to the right of whoever goes south (that is west, where the temple is) -> x, z, the turn of whoever goes south */
export function road(s, d = 0) {
  let i = 0;
  while (i < long.length - 1 && s > long[i]) s -= long[i++];
  const [a, b] = [MID[i], MID[i + 1]], u = (b[0] - a[0]) / long[i], v = (b[1] - a[1]) / long[i]; // prettier-ignore
  return [a[0] + u * s - v * d, a[1] + v * s + u * d, (atan2(u, v) * 180) / PI];
}
// the ring: 3.3 m from the middle; before the turn they swing out to 4.9 m; more, and a corner of the wagon would go over the kerb
const SIDE = 3.3, WIDE = 4.9, P = []; // prettier-ignore
const swing = (u) => u * u * (3 - 2 * u), off = (s) => SIDE + (WIDE - SIDE) * swing(1 - min(1, min(s, LONG - s) / 22)); // prettier-ignore
for (let s = 0; s <= LONG; s += 2) P.push(road(s, off(s)));
for (let i = 1; i < 12; i++) P.push(road(LONG + WIDE * sin((i / 12) * PI), WIDE * cos((i / 12) * PI)));
for (let s = LONG; s >= 0; s -= 2) P.push(road(s, -off(s)));
for (let i = 1; i < 12; i++) P.push(road(-WIDE * sin((i / 12) * PI), -WIDE * cos((i / 12) * PI)));
const step = P.map((p, i) => hypot(P[(i + 1) % P.length][0] - p[0], P[(i + 1) % P.length][1] - p[1])), sum = [0]; // prettier-ignore
for (const l of step) sum.push(sum.at(-1) + l);
/** once round */
export const L = sum.at(-1);
function on(s) {
  s = ((s % L) + L) % L;
  let a = 0, b = step.length; // prettier-ignore
  while (b - a > 1) {
    const m = (a + b) >> 1;
    sum[m] <= s ? (a = m) : (b = m);
  }
  const p = P[a], q = P[(a + 1) % P.length], k = (s - sum[a]) / step[a]; // prettier-ignore
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
}
/** s metres along the ring, d metres to the left -> x, z, the turn of whoever goes there */
export function lane(s, d = 0) {
  const p = on(s), a = on(s - 1), b = on(s + 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
  return [p[0] + v * d, p[1] - u * d, (atan2(u, v) * 180) / PI];
}
/** something stiff between two points of the ring -> its middle and its turn */
export function between(s, t) {
  const a = on(s), b = on(t); // prettier-ignore
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI, hypot(b[0] - a[0], b[1] - a[1])];
}
// ---- the time ----
export const PACE = 0.42,
  ROUND = 54,
  GO = 38; // so long they go, then they stand and dance on the spot // prettier-ignore
let moved = 0;
export const raw = (time) => {
  const c = floor(time / ROUND), f = time - c * ROUND; // prettier-ignore
  return [(c * GO + min(f, GO)) * PACE, f];
};
/** how far the first wagon has come, and how far into the round it is, in seconds */
export const head = (time) => (([s, f]) => [(((s + moved) % L) + L) % L, f])(raw(time));
/** from now on it is at s */
export const set = (time, s) => (moved = s === null ? 0 : s - raw(time)[0]);
