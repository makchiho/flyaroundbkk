// How those move who came for the rockets: they follow them with their eyes, carry them out on their shoulders, sit in the mud and throw it about. In the page only.
import { clock } from '../../play/online/clock.js';
import { ACTS, FIXED } from '../folk/acts.js';
import { dressFor, read, redress } from '../folk/cast.js';
import { AT, mix, ss } from '../folk/pose.js';
import { climb, fire, losers, now } from './times.js';
export { look } from '../ubon-candles/dance.js';
const { sin, atan2, max, min } = Math;
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const hand = (P, s, k, at, dir, palm, grip = [0.2, 0.2, 0.2, 0.2, 0.2]) => {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = max(P[AT['want' + s]], k);
  to(P, 'hand' + s, k, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, k, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, k, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, k, 0.5);
  to(P, 'grip' + s, k, ...grip);
};
/** the head goes up with the rocket; one holds a hand over the eyes; when it is high up arms fly up too */
ACTS['rocket watch'] = (P, k, t, w) => {
  const T = clock.time(), { since, dud } = fire(now(T)), seed = w.seed ?? 0.5; // prettier-ignore
  const up = dud
    ? 0
    : min(1.02, atan2(climb(max(0, since - 0.25 - 0.4 * seed)), 105)) * (1 - ss(15 + 9 * seed, 19 + 9 * seed, since));
  to(P, 'head', k, 0.02 - 0.72 * up, 0.12 * sin(T * 0.4 + seed * 9) * (1 - up), 0);
  to(P, 'chest', k, -0.24 * up, null, null);
  if (seed > 0.45) hand(P, 'R', k * ss(0.35, 0.7, up), [0.07, 0.3, 0.17], [-0.85, 0.3, 0.1], [0, -0.9, 0.3]);
  // cheers: for the one that rises, and louder for the one that does not
  const joy = dud ? ss(9 + 2 * seed, 10 + 2 * seed, since) * (1 - ss(20 + 5 * seed, 23 + 5 * seed, since)) : ss(7 + 2 * seed, 8 + 2 * seed, since) * (1 - ss(12 + 3 * seed, 14 + 3 * seed, since)); // prettier-ignore
  const b = sin(T * 8 + seed * 20);
  if (joy > 0.01) for (const s of seed > 0.45 ? ['L'] : ['L', 'R']) hand(P, s, k * joy, [0.26, 0.42 + 0.06 * b, 0.1], [0.15, 0.95, 0.1], [0, 0, 1], [0.7, 0.7, 0.7, 0.7, 0.6]); // prettier-ignore
};
// a pole on the shoulder, a hand on it from below; the legs walk as they do
ACTS['rocket carry'] = (P, k) => {
  hand(P, 'R', k, [-0.02, 0.1, 0.16], [0.1, 0.9, -0.2], [-0.3, 0.2, 0.9], [0.8, 0.8, 0.8, 0.8, 0.6]);
  to(P, 'head', k, 0, 0.12, 0);
};
// with empty hands: to the mud at a run, arms up for the leap; and home from the ramp
ACTS['rocket run'] = (P, k) => {
  const s = mud(), up = s >= 0 && s < 9 ? ss(6.8, 8, s) : 0; // prettier-ignore
  to(P, 'head', k, -0.06 - 0.12 * up, null, null);
  if (up > 0.01)
    for (const h of ['L', 'R']) hand(P, h, k * up, [0.3, 0.44, 0.08], [0.25, 0.92, 0.1], [0, 0, 1], [0.1, 0.1, 0.1, 0.1, 0.1]);
};
// in the mud up to the hips: they sit, lean back and laugh, and now and then a handful flies
ACTS['rocket mud'] = (P, k, t, w) => {
  const T = clock.time(), seed = w.seed ?? 0.5, c = (T * 0.31 + seed * 7) % 1, up = ss(0.1, 0.3, c) * (1 - ss(0.42, 0.75, c)), l = sin(T * 6 + seed * 30); // prettier-ignore
  to(P, 'hip', k, 0, 0.2, -0.16);
  to(P, 'pel', k, -0.12, 0, 0);
  to(P, 'chest', k, -0.02 + 0.03 * l - 0.12 * up, 0.12 * sin(T * 0.7 + seed * 9), 0);
  to(P, 'footL', k, 0.2, 0.09, 0.5, -0.5, 0.25);
  to(P, 'footR', k, -0.22, 0.09, 0.62, -0.6, 0.25);
  for (const [s, m] of [['L', 0], ['R', 1]]) hand(P, s, k, [0.3 - 0.06 * up, mix(-0.42, 0.34 - 0.1 * m, up), mix(0.16, 0.24, up)], [0.2, mix(-0.5, 0.95, up), 0.3], [0, mix(-0.9, 0.2, up), 0.5]); // prettier-ignore
  to(P, 'head', k, -0.12 - 0.1 * up + 0.04 * l, 0.3 * sin(T * 0.5 + seed * 12), 0);
};
for (const a of ['rocket watch', 'rocket mud']) FIXED.add(a);
/** who built the rocket that stayed: four men in the shirts of their village; muddy: how they look once they have been in it */
export function builder(i, muddy) {
  let s = (i + 11) * 7919;
  const r = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
  for (let k = 0; k < 5; k++) r();
  let plain = dressFor(r, 'farmer', 'stand');
  for (let k = 0; k < 12 && read(plain).fem > 0.5; k++) plain = dressFor(r, 'farmer', 'stand');
  const row = redress(plain, { hat: 0, gear: 0, wear: 0, foot: 'bare', top: muddy ? 0x4a3220 : 0x2c426e, low: muddy ? 0x3e2a1a : 0x33363f, ...(muddy ? { patTop: 0 } : {}) }); // prettier-ignore
  return { role: 'farmer', seed: (i + 0.5) / 4, row };
}
export const mud = () => losers(now(clock.time()));
