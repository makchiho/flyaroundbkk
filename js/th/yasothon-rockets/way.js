// The park's road round the oval field, after the open map, and who is where on it at what second. No three.js.
import { GO, PACE, ROUND } from '../ubon-candles/road.js';
export { GO, PACE, ROUND };
const { hypot, atan2, PI, floor, min } = Math;
// the middle of the road, clockwise seen from above
export const ROAD = [[-91, -115], [86, -134], [90, -124], [111, -27], [126, 26], [108, 40], [34, 99], [0, 126], [-12, 106], [-20, 104], [-28, 104], [-41, 111], [-73, 94], [-87, 86]]; // prettier-ignore
const LONG = ROAD.map((p, i) => ((q) => hypot(q[0] - p[0], q[1] - p[1]))(ROAD[(i + 1) % ROAD.length]));
/** once round */
export const L = LONG.reduce((a, b) => a + b, 0);
function raw(s) {
  s = ((s % L) + L) % L;
  let i = 0;
  while (s > LONG[i] && i < LONG.length - 1) s -= LONG[i++];
  const a = ROAD[i], b = ROAD[(i + 1) % ROAD.length], k = s / LONG[i]; // prettier-ignore
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
// the corners cut, a point for every metre, once and for all: this is asked for every person before every picture
const N = floor(L),
  LINE = Array.from({ length: N }, (_, i) => {
    let x = 0, z = 0; // prettier-ignore
    for (let k = -4; k <= 4; k++) ((p) => ((x += p[0] / 9), (z += p[1] / 9)))(raw((i * L) / N + k * 1.7));
    return [x, z];
  });
export function on(s) {
  const u = ((((s / L) * N) % N) + N) % N, i = floor(u), k = u - i, a = LINE[i % N], b = LINE[(i + 1) % N]; // prettier-ignore
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
/** s metres along the road, d metres to the left -> x, z, the turn of whoever goes there */
export function lane(s, d = 0) {
  const p = on(s), a = on(s - 1.5), b = on(s + 1.5), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
  return [p[0] + v * d, p[1] - u * d, (atan2(u, v) * 180) / PI];
}
/** something stiff between two points of the road -> its middle and its turn */
export function between(s, t) {
  const a = on(s), b = on(t); // prettier-ignore
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI];
}
/** where the first wagon is for whoever comes by the card of the map: just before the arrival, so that all of it still goes past */
const FIRST = LONG.slice(0, 5).reduce((a, b) => a + b, 0) + 62;
const walked = (time) => ((c) => [(c * GO + min(time - c * ROUND, GO)) * PACE, time - c * ROUND])(floor(time / ROUND));
let moved = 0;
/** how far the first wagon has come, and how far into the round of going and standing it is, in seconds */
export const head = (time) => (([s, f]) => [(((s + moved) % L) + L) % L, f])(walked(time));
/** the procession begins its way past the arrival now; null: by the clock again */
export const start = (time) => (moved = time === null ? 0 : FIRST - walked(time)[0]);
