// What the people of the Andaman coast do and nobody else does: gestures for js/th/folk/acts.js, a scene for js/th/folk/scenes.js.
// Loaded by andaman-life.js when somebody comes near. Lengths as there: a body 1.70 m tall, hands in the space of the chest.
import { ACTS, FIXED } from './folk/acts.js';
import { SCENES } from './folk/scenes.js';
import { AT, mix, slow, ss } from './folk/pose.js';
const { sin, cos, PI } = Math;
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const FIST = [0.7, 0.8, 0.85, 0.85, 0.85],
  HOLD = [0.3, 0.55, 0.6, 0.6, 0.6];
function hand(P, s, k, at, dir, palm, grip, out = 0.3) {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = k;
  to(P, 'hand' + s, 1, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, 1, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, 1, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, 1, out);
  to(P, 'grip' + s, k, ...grip);
}
// one hold after the other: the left hand goes up with the right foot. c runs 0..1 through both; a limb moves for a third of it and hangs on for the rest
const reach = (c) => ((c -= Math.floor(c)), c < 0.3 ? ss(0, 0.3, c) : 1 - (c - 0.3) / 0.7);
ACTS.climb = (P, k, t, w) => {
  const c = t * 0.3 + (w.seed ?? 0),
    a = reach(c),
    b = reach(c + 0.5),
    side = a - b;
  to(P, 'hip', k, 0.05 * side, 0.84, -0.04);
  to(P, 'pel', k, 0.06, 0.12 * side, 0.18 * side);
  to(P, 'chest', k, -0.04, -0.08 * side, -0.12 * side);
  to(P, 'head', k, -0.42, 0, 0.35 * side);
  to(P, 'footL', k, 0.2, 0.12 + 0.36 * b, 0.27, -0.25, 0.6);
  to(P, 'footR', k, -0.2, 0.12 + 0.36 * a, 0.27, -0.25, 0.6);
  to(P, 'knee', k, 0.75, 0.75);
  hand(P, 'L', k, [0.2, 0.08 + 0.38 * a, 0.33 - 0.05 * a], [-0.1, 0.95, 0.25], [0, 0.1, 1], HOLD, 0.45);
  hand(P, 'R', k, [0.2, 0.08 + 0.38 * b, 0.33 - 0.05 * b], [-0.1, 0.95, 0.25], [0, 0.1, 1], HOLD, 0.45);
};
// sitting in the harness, feet against the wall, both hands at the rope
ACTS.hang = (P, k, t) => {
  const s = 0.03 * slow(t * 0.8);
  to(P, 'hip', k, 0, 0.72, -0.18);
  to(P, 'pel', k, -0.3, s, s);
  to(P, 'chest', k, -0.12, 0, null);
  to(P, 'head', k, 0.25, 0, 0.3 * slow(t * 0.3));
  to(P, 'footL', k, 0.17, 0.42, 0.33, 0.9, 0.25);
  to(P, 'footR', k, -0.17, 0.5, 0.33, 0.9, 0.25);
  to(P, 'knee', k, 0.35, 0.35);
  hand(P, 'L', k, [0.03, 0.12, 0.3], [-0.4, 0.75, 0.3], [-0.8, 0, 0.3], FIST, 0.3);
  hand(P, 'R', k, [0.04, -0.12, 0.3], [-0.4, 0.75, 0.3], [-0.8, 0, 0.3], FIST, 0.3);
};
// holding the rope for somebody above: leans back, looks up, takes in slack hand over hand
ACTS.belay = (P, k, t, w) => {
  const u = sin(t * 1.5 + (w.seed ?? 0) * 9) * ss(-0.2, 0.3, slow(t * 0.35));
  to(P, 'hip', k, 0, 0.88, -0.05);
  to(P, 'chest', k, -0.1, 0, 0);
  to(P, 'head', k, -0.78, 0, 0.08 * slow(t * 0.4));
  to(P, 'footL', k, 0.13, 0.08, 0.14, 0, 0.2);
  to(P, 'footR', k, -0.13, 0.08, -0.1, 0, 0.3);
  hand(P, 'L', k, [0.02, -0.12 + 0.09 * u, 0.33], [-0.3, 0.6, 0.7], [-0.8, 0, 0.2], FIST, 0.35);
  hand(P, 'R', k, [0.12, -0.38 - 0.06 * u, 0.24], [-0.3, -0.3, 0.8], [-0.7, 0.2, 0], FIST, 0.35);
};
for (const name of ['climb', 'hang', 'belay']) FIXED.add(name);
// barefoot in the shirts of their clubs; the goals stand on the raft already
SCENES.raft = (r) => ({
  people: Array.from({ length: 9 }, (_, i) => ({
    x: 3.6 * sin(i * 2.4), z: 6 * cos(i * 2.1), yaw: r() * 2 * PI, role: 'school', act: null, play: i,
    wear: { trunk: 'tee', arm: 'tee', collar: 0, leg: 'brief', skirt: 'seat', foot: 'bare', gear: 0, hat: 0, wear: 0, patTop: 0, patLow: 0, top: i & 1 ? 0xd23a2c : [0xf0c030, 0x2f68c0, 0xf0ede4][(i >> 1) % 3], low: [0x23262e, 0x2f4a7a, 0x6a2a2a][i % 3] },
  })),
  things: [{ name: 'football', x: 0.4, z: 0.3, y: 0.11, ball: 'pitch' }],
  wide: 6,
  deep: 9,
}); // prettier-ignore
