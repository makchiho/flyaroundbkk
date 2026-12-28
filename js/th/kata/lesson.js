// A lesson before the first wave, for js/th/folk/acts.js: flat on the board and paddling, the chest up, a jump into the stance, balance, and down
// again. All to one beat, the clock of the page: the teacher (`surf lead`) a moment ahead, one of the class always late.
import { ACTS, FIXED } from '../folk/acts.js';
import { AT, mix, slow, ss } from '../folk/pose.js';
const { sin, cos, max, PI } = Math;
export const beat = { t: 0 }; // seconds, set by school.js
const LONG = 14; // seconds for once through
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
function hand(P, s, k, at, dir, palm, out) {
  const m = s === 'L' ? 1 : -1;
  to(P, 'want' + s, k, 1);
  to(P, 'hand' + s, k, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, k, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, k, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, k, out);
  to(P, 'grip' + s, k, 0.1, 0.12, 0.14, 0.16, 0.2);
}
const surf = (lag, clumsy) => (P, k, t, w) => {
  const seed = w.seed ?? 0, q = (((beat.t - lag) % LONG) + LONG) % LONG; // prettier-ignore
  const push = ss(5.2, 5.8, q) * (1 - ss(12.4, 13, q)), up = ss(5.9, 6.6, q) * (1 - ss(11.2, 12.2, q)); // prettier-ignore
  // flat, the eyes ahead
  to(P, 'hip', k, 0, 0.12 + 0.05 * push, -0.04);
  to(P, 'pel', k, 1.45 - 0.1 * push, 0, 0);
  to(P, 'chest', k, -0.22 - 0.42 * push, 0, 0.1 * sin(q * 3.2) * (1 - push));
  to(P, 'head', k, -0.75 + 0.25 * push, 0, 0.1 * slow(t * 0.4 + seed * 9));
  to(P, 'footL', k, 0.08, 0.07, -0.86, -1.35, 0);
  to(P, 'footR', k, -0.08, 0.07, -0.86, -1.35, 0);
  to(P, 'knee', k, 0, 0);
  for (const [s, a] of [
    ['L', 0],
    ['R', PI],
  ]) {
    const c = cos(q * 3.2 + a), d = sin(q * 3.2 + a); // prettier-ignore
    // one arm after the other: forward over the board, back beside it
    hand(P, s, k, [0.27, mix(0.12 + 0.3 * c, -0.14, push), mix(0.1 - 0.13 * max(0, d), 0.24, push)], [mix(0, -0.1, push), mix(0.9 * c, 0.75, push), 0.4], [0, 0.1, 1], 0.5); // prettier-ignore
  }
  if (up <= 0) return;
  // on the feet, side-on, low in the knees, the arms out
  const u = k * up, sway = (0.5 + clumsy) * slow(t * 1.9 + seed * 20), hop = 0.1 * sin(PI * ss(5.9, 6.6, q)); // prettier-ignore
  to(P, 'hip', u, -0.03 + 0.04 * sway, 0.66 + hop - 0.03 * slow(t * 1.1 + seed * 5), 0.03 * sway);
  to(P, 'pel', u, 0.12, 0.05 * sway, 1.05);
  to(P, 'chest', u, 0.32, 0.12 * sway, -0.25);
  to(P, 'head', u, -0.12, 0, -0.85);
  to(P, 'footL', u, 0.0, 0.08 + hop, -0.34, 0, 1.15);
  to(P, 'footR', u, 0.0, 0.08 + hop, 0.32, 0, -0.95);
  to(P, 'knee', u, 0.25, 0.25);
  hand(P, 'L', u, [0.52, -0.03 + 0.2 * sway, 0.16], [0.9, 0.1, 0.35], [0, -1, 0], 0.7);
  hand(P, 'R', u, [0.5, -0.03 - 0.2 * sway, 0.24], [0.8, 0.1, 0.5], [0, -1, 0], 0.7);
};
for (const [name, lag, clumsy] of [['surf lead', -0.9, -0.3], ['surf 1', 0, 0.2], ['surf 2', 0.18, 0.5], ['surf 3', 0.9, 1.6], ['surf 4', 0.1, 0]]) { ACTS[name] = surf(lag, clumsy); FIXED.add(name); } // prettier-ignore
