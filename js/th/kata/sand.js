// Sitting on the ground: a gesture for js/th/folk/acts.js, cross-legged on a mat, turned to a friend or to the sea, a hand behind for support.
// Loaded in the page only (P.here), by whoever puts such guests somewhere. Lengths: a body 1.70 m tall, hands in the space of the chest.
import { ACTS, FIXED } from '../folk/acts.js';
import { AT, mix, slow } from '../folk/pose.js';
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
function hand(P, s, k, at, dir, palm, out) {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = k;
  to(P, 'hand' + s, 1, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, 1, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, 1, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, 1, out);
  to(P, 'grip' + s, k, 0.15, 0.2, 0.22, 0.25, 0.3);
}
// l, r: the friend sits on that side
for (const [name, side] of [
  ['mat sand', 0],
  ['mat sand l', 1],
  ['mat sand r', -1],
]) {
  ACTS[name] = (P, k, t, w) => {
    const sd = w.seed ?? 0,
      turn = side * (0.5 + 0.5 * Math.min(1, Math.max(0, 1.6 * slow(t * 0.11 + sd * 23)))); // to the friend, and out to the sea again
    to(P, 'hip', k, 0, 0.13, -0.1);
    to(P, 'pel', k, -0.12, 0, 0);
    to(P, 'chest', k, 0.12 + 0.03 * slow(t * 0.3 + sd * 11), 0, 0);
    to(P, 'footL', k, -0.1, 0.07, 0.2, -0.5, 0.9);
    to(P, 'footR', k, 0.1, 0.07, 0.3, -0.5, 0.9);
    to(P, 'knee', k, 0.95, 0.95);
    to(P, 'head', k, -0.04, 0.05 * slow(t * 0.5 + sd * 5), 0.75 * turn + 0.15 * slow(t * 0.2 + sd * 9));
    const say = Math.max(0, slow(t * 0.37 + sd * 17)); // a hand that tells something, now and then
    hand(P, 'L', k, [0.2, -0.4, 0.24], [-0.35, -0.2, 0.9], [-0.1, -1, 0], 0.5);
    hand(
      P,
      'R',
      k,
      [0.2, mix(-0.4, -0.2, say), mix(0.24, 0.32, say)],
      [-0.3, mix(-0.2, 0.3, say), 0.9],
      [-0.3, mix(-1, 0.4, say), 0],
      0.45,
    );
  };
  FIXED.add(name);
}
