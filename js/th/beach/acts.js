// What people do on a beach and nowhere else: gestures for js/th/folk/acts.js, a scene for js/th/folk/scenes.js. Loaded by life.js when somebody
// comes near. Lengths as there: a body 1.70 m tall, hands in the space of the chest.
import { ACTS, FIXED } from '../folk/acts.js';
import { SCENES } from '../folk/scenes.js';
import { AT, mix, slow } from '../folk/pose.js';
const { sin, cos, max, PI } = Math;
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const FLAT = [0.1, 0.12, 0.12, 0.15, 0.2];
function hand(P, s, k, at, dir, palm, out = 0.4, grip = FLAT) {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = k;
  to(P, 'hand' + s, 1, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, 1, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, 1, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, 1, out);
  to(P, 'grip' + s, k, ...grip);
}
// half lying on a lounger whose back is up, the feet towards the sea (models/beach.js: the seat 0.40 high, its back from z -0.56)
ACTS.lounge = (P, k, t, w) => {
  const s = 0.02 * slow(t * 0.5 + (w.seed ?? 0) * 9);
  to(P, 'hip', k, 0, 0.5, -0.42);
  to(P, 'pel', k, -0.72, 0, 0);
  to(P, 'chest', k, 0.02, 0, 0);
  to(P, 'head', k, 0.22, 8 * s, 0.3 * slow(t * 0.13 + (w.seed ?? 0) * 20));
  to(P, 'footL', k, 0.1, 0.49, 0.42, -0.35, 0.3);
  to(P, 'footR', k, -0.1, 0.49, 0.42, -0.35, 0.3);
  to(P, 'knee', k, 0.1, 0.1);
  hand(P, 'L', k, [0.2, -0.38, 0.12], [-0.3, -0.9, 0.2], [-0.3, 0, -1], 0.45);
  hand(P, 'R', k, [0.05, -0.27, 0.15], [-0.9, -0.3, 0], [0, 0, -1], 0.55);
};
// on the back on a towel, one knee up, a hand on the belly; the hip lies in the middle, the feet at +z
ACTS.sun = (P, k, t, w) => {
  const up = (w.seed ?? 0) % 0.5 < 0.25 ? 1 : 0;
  to(P, 'hip', k, 0, 0.11, -0.02);
  to(P, 'pel', k, -1.5, 0, 0);
  to(P, 'chest', k, 0.04, 0, 0);
  to(P, 'head', k, 0.16, 0, 0.35 * slow(t * 0.09 + (w.seed ?? 0) * 30));
  to(P, 'footL', k, 0.1, 0.05, up ? 0.5 : 0.84, up ? 0 : -1.1, 0.3);
  to(P, 'footR', k, -0.1, 0.05, 0.84, -1.1, 0.35);
  to(P, 'knee', k, 0.1, 0.1);
  hand(P, 'L', k, [0.27, -0.42, -0.02], [0, -1, 0], [0, 0, -1], 0.4);
  hand(P, 'R', k, [0.02, -0.3, 0.13], [-0.9, -0.3, 0], [0, 0, -1], 0.55);
};
// sitting on the towel, the knees drawn up, looking at the sea
ACTS.perch = (P, k, t, w) => {
  to(P, 'hip', k, 0, 0.13, -0.3);
  to(P, 'pel', k, -0.12, 0, 0);
  to(P, 'chest', k, 0.3, 0, 0);
  to(P, 'head', k, -0.12, 0, 0.5 * slow(t * 0.12 + (w.seed ?? 0) * 25));
  to(P, 'footL', k, 0.13, 0.06, 0.22, 0, 0.25);
  to(P, 'footR', k, -0.13, 0.06, 0.26, 0, 0.25);
  to(P, 'knee', k, 0.15, 0.15);
  hand(P, 'L', k, [0.12, -0.2, 0.42], [-0.8, -0.3, 0.4], [0, -0.6, -0.8], 0.6);
  hand(P, 'R', k, [0.12, -0.2, 0.42], [-0.8, -0.3, 0.4], [0, -0.6, -0.8], 0.6);
};
// up to the chest in the sea: the arms play on the water
ACTS.wade = (P, k, t, w) => {
  const a = t * 0.9 + (w.seed ?? 0) * 40,
    s = sin(a),
    c = cos(a * 0.83);
  to(P, 'hip', k, 0.03 * s, 0.86 + 0.025 * sin(t * 1.1), 0);
  to(P, 'pel', k, 0, 0.03 * s, 0.12 * c);
  to(P, 'head', k, 0.05, 0.05 * c, 0.4 * slow(t * 0.25));
  to(P, 'footL', k, 0.16, 0.08, 0.05, 0, 0.3);
  to(P, 'footR', k, -0.16, 0.08, -0.05, 0, 0.3);
  hand(P, 'L', k, [0.4 + 0.08 * s, -0.12 + 0.03 * c, 0.24 + 0.1 * c], [0.7, -0.1, 0.6], [0, -1, 0.1], 0.6);
  hand(P, 'R', k, [0.4 - 0.08 * s, -0.12 + 0.03 * s, 0.24 - 0.1 * c], [0.7, -0.1, 0.6], [0, -1, 0.1], 0.6);
};
// breaststroke; the feet of the body are at the height of the water, so that only head and shoulders are over it
ACTS.swim = (P, k, t, w) => {
  const f = (t * 0.55 + (w.seed ?? 0)) % 1,
    open = max(0, sin(f * 2 * PI)), // the arms part and pull
    kick = max(0, sin((f - 0.35) * 2 * PI));
  to(P, 'hip', k, 0, 0.0 + 0.03 * open, -0.25);
  to(P, 'pel', k, 1.32 - 0.12 * open, 0, 0);
  to(P, 'chest', k, -0.1, 0, 0);
  to(P, 'head', k, -0.95, 0, 0);
  to(P, 'footL', k, 0.1 + 0.2 * kick, -0.12 - 0.04 * kick, -1.02 + 0.3 * kick, 1.2, 0.5);
  to(P, 'footR', k, -0.1 - 0.2 * kick, -0.12 - 0.04 * kick, -1.02 + 0.3 * kick, 1.2, 0.5);
  to(P, 'knee', k, kick, kick);
  hand(P, 'L', k, [0.08 + 0.32 * open, 0.42 - 0.34 * open, 0.1], [0.3 * open, 1, 0], [0.3, 0, 1], 0.6);
  hand(P, 'R', k, [0.08 + 0.32 * open, 0.42 - 0.34 * open, 0.1], [0.3 * open, 1, 0], [0.3, 0, 1], 0.6);
};
for (const name of ['lounge', 'sun', 'perch', 'wade', 'swim']) FIXED.add(name);
// football on the wet sand towards evening, barefoot, two shirts against three without a goal
SCENES.sandball = (r) => ({
  people: Array.from({ length: 6 }, (_, i) => ({ x: 3.6 * sin(i * 2.4), z: 6 * cos(i * 2.1), yaw: r() * 2 * PI, role: 'beach', act: null, play: i, wear: { trunk: 'tee', arm: 'tee', foot: 'bare', gear: 0, hat: 0, top: i & 1 ? 0xf0ede4 : [0x2f68c0, 0xe08a20, 0x2a8a5a][i >> 1] } })),
  things: [{ name: 'football', x: 0.4, z: 0.3, y: 0.11, ball: 'pitch' }],
  wide: 5,
  deep: 8,
}); // prettier-ignore
