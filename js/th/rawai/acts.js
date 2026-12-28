// Somebody who fishes from a pier: the rod before the body in both hands, the eyes on the line, now and then a turn of the reel.
// A gesture for js/th/folk/acts.js; the rod itself is a thing of the place (anglers.js).
import { ACTS, FIXED } from '../folk/acts.js';
import { AT, mix, slow } from '../folk/pose.js';
const { max, sin, cos } = Math;
const to = (P, name, k, ...v) => v.forEach((x, j) => (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
ACTS.angle = (P, k, t, w) => {
  const s0 = (w.seed ?? 0) * 25, turns = max(0, slow(t * 0.3 + s0)) * 0.035; // prettier-ignore
  // the left hand carries the rod, the right one is at the reel behind it
  for (const [s, m, x, y, z] of [
    ['L', 1, 0.0, -0.1, 0.42],
    ['R', -1, 0.05 + turns * sin(t * 7), -0.24 + turns * cos(t * 7), 0.24],
  ]) {
    P[AT['want' + s]] = k;
    to(P, 'hand' + s, 1, x * m, y, z);
    to(P, 'dir' + s, 1, -0.5 * m, 0.3, 0.8);
    to(P, 'palm' + s, 1, -0.7 * m, 0.4, -0.2);
    to(P, 'out' + s, 1, 0.35);
    to(P, 'grip' + s, k, 0.8, 0.9, 0.95, 1, 1);
  }
  to(P, 'head', k, 0.16 + 0.05 * slow(t * 0.3 + s0), 0.03 * slow(t * 0.4), 0.2 * slow(t * 0.17 + s0));
};
FIXED.add('angle');
