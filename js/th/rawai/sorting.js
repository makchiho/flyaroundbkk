// What those do who squat round the catch: one hand after the other picks a fish from the heap and lays it into a basket at the side.
import { ACTS } from '../folk/acts.js';
import { AT, mix, ss } from '../folk/pose.js';
const to = (P, name, k, ...v) => v.forEach((x, j) => (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
ACTS['sort the catch'] = (P, k, t, w) => {
  ACTS.squat(P, k, t, w);
  const T = t * 0.42 + (w.seed ?? 0) * 9;
  let look = 0;
  for (const [s, off] of [
    ['L', 0],
    ['R', 0.5],
  ]) {
    const f = (T + off) % 1,
      aside = ss(0.3, 0.55, f) * (1 - ss(0.75, 1, f)), // over the basket, and back to the heap
      up = Math.sin(Math.PI * ss(0.28, 0.58, f)) * 0.1; // prettier-ignore
    to(P, 'hand' + s, k, 0.05 + 0.27 * aside, -0.36 + 0.06 * aside + up, 0.42 - 0.12 * aside);
    look += (s === 'L' ? 1 : -1) * aside;
  }
  to(P, 'head', k, 0.44, 0, 0.12 * look);
};
