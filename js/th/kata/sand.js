// Sitting on the ground: a gesture for js/th/folk/acts.js, on a mat: cross-legged and talking, leaning back on both
// hands, lying on one side, a head on a shoulder.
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
const seen = (w, t) => 0.18 * slow(t * 0.17 + (w.seed ?? 0) * 21); // the eyes wander over the sea
// leaning back on both hands behind, the legs out in front, one ankle over the other
ACTS['mat sand back'] = (P, k, t, w) => {
  const tap = 0.12 * Math.max(0, Math.sin(t * 3.1)); // a foot to the music, now and then
  to(P, 'hip', k, 0, 0.12, -0.32);
  to(P, 'pel', k, -0.42, 0, 0);
  to(P, 'chest', k, 0.02 + 0.02 * slow(t * 0.4), 0, 0);
  to(P, 'head', k, 0, 0.04, seen(w, t));
  to(P, 'footL', k, 0.05, 0.07, 0.52, 0.25 - tap * Math.max(0, slow(t * 0.21)), 0.25);
  to(P, 'footR', k, -0.02, 0.15, 0.55, 0.2, 0.3);
  to(P, 'knee', k, 0.15, 0.15);
  for (const s of ['L', 'R']) hand(P, s, k, [0.27, -0.45, -0.27], [0.25, -0.35, -0.9], [0, -0.9, 0.35], 0.2);
};
// on one side, propped on the elbow, the head in the hand. The body lies across: head to the own left (l) or right (r)
for (const [name, m] of [
  ['mat sand side l', 1],
  ['mat sand side r', -1],
]) {
  const [low, top] = m > 0 ? ['L', 'R'] : ['R', 'L'];
  ACTS[name] = (P, k, t, w) => {
    to(P, 'hip', k, -0.18 * m, 0.15, 0);
    to(P, 'pel', k, 0, 1.36 * m, 0);
    to(P, 'chest', k, 0.05, 0.42 * m, 0);
    to(P, 'head', k, 0.04, 0.8 * m, seen(w, t));
    to(P, 'foot' + low, k, -0.78 * m, 0.06, 0.06, -0.9, 0.2);
    to(P, 'foot' + top, k, -0.62 * m, 0.13, 0.12, -0.8, 0.2);
    to(P, 'knee', k, 0, 0);
    hand(P, low, k, [0.24, 0.15, 0.07], [-0.3, 0.95, 0], [-0.9, -0.3, 0], 1);
    hand(P, top, k, [0.16, -0.36, 0.16], [-0.3, -0.7, 0.6], [-0.4, -0.3, -0.8], 0.4);
  };
}
// the knees drawn up, leaning to the friend, the head on a shoulder (lean) or inclined to it (rest)
for (const [name, m, far] of [
  ['mat sand lean l', 1, 1],
  ['mat sand lean r', -1, 1],
  ['mat sand rest l', 1, 0],
  ['mat sand rest r', -1, 0],
])
  ACTS[name] = (P, k, t, w) => {
    const near = m > 0 ? 'L' : 'R';
    to(P, 'hip', k, 0, 0.13, -0.24);
    to(P, 'pel', k, -0.1, (far ? 0.12 : 0.02) * m, 0);
    to(P, 'chest', k, 0.24 + 0.015 * slow(t * 0.35), (far ? 0.2 : 0.02) * m, 0);
    to(P, 'head', k, 0.02, (far ? 0.62 : 0.3) * m, seen(w, t) * 0.5);
    to(P, 'footL', k, 0.12, 0.06, 0.26, 0, 0.25);
    to(P, 'footR', k, -0.12, 0.06, 0.3, 0, 0.25);
    to(P, 'knee', k, 0.05, 0.05);
    hand(P, near === 'L' ? 'R' : 'L', k, [0.1, -0.24, 0.4], [-0.8, -0.3, 0.4], [0, -0.7, -0.7], 0.55);
    hand(P, near, k, [0.12, -0.27, 0.38], [-0.7, -0.4, 0.5], [0, -0.7, -0.7], 0.5);
    to(P, 'face', k, 0.35);
  };
for (const n of ['back', 'side l', 'side r', 'lean l', 'lean r', 'rest l', 'rest r']) FIXED.add('mat sand ' + n);
