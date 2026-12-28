// Somebody who flies a kite: both hands on the string before the breast, now and then a tug, the eyes high up. A gesture for js/th/folk/acts.js.
import { ACTS, FIXED } from '../folk/acts.js';
import { AT, mix, slow } from '../folk/pose.js';
const { max, sin } = Math;
const to = (P, name, k, ...v) => v.forEach((x, j) => (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
ACTS.kite = (P, k, t, w) => {
  const pull = max(0, sin(t * 2.1 + (w.seed ?? 0) * 30)) * max(0, slow(t * 0.35 + (w.seed ?? 0) * 12));
  // left hand in front, on the taut string, the right one takes it in behind
  for (const [s, m, x, y, z] of [
    ['L', 1, 0.04, 0.02 - 0.03 * pull, 0.42 - 0.12 * pull],
    ['R', -1, 0.1, -0.12 - 0.05 * pull, 0.26 - 0.1 * pull],
  ]) {
    P[AT['want' + s]] = k;
    to(P, 'hand' + s, 1, x * m, y, z);
    to(P, 'dir' + s, 1, -0.55 * m, 0.45, 0.7);
    to(P, 'palm' + s, 1, -0.7 * m, -0.2, -0.4);
    to(P, 'out' + s, 1, 0.4);
    to(P, 'grip' + s, k, 0.8, 0.9, 0.95, 1, 1);
  }
  to(P, 'head', k, -0.42, 0.04 * slow(t * 0.4), 0.18 * slow(t * 0.3 + (w.seed ?? 0) * 7));
  to(P, 'chest', k, -0.06 - 0.05 * pull, 0, 0);
};
// down on one's heels at a sandcastle, for as long as it takes: both hands pat the sand
ACTS.build = (P, k, t, w) => {
  ACTS.squat(P, k, t, w);
  for (const [s, a] of [['L', 0], ['R', 2.2]]) P[AT['hand' + s] + 1] -= 0.05 + 0.05 * sin(t * 2.6 + a + (w.seed ?? 0) * 20) * max(0, slow(t * 0.4 + a)); // prettier-ignore
};
for (const name of ['kite', 'build']) FIXED.add(name);
