// Women who pick tea: the gesture for js/th/folk/acts.js, and where they stand. Loaded when somebody comes near.
import { ACTS, FIXED } from '../folk/acts.js';
import { AT, mix, slow, ss } from '../folk/pose.js';
import { country } from '../andaman-life.js';
const { sin, hypot, atan2, PI } = Math;
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const NIP = [0.45, 0.55, 0.75, 0.85, 0.85];
function hand(P, s, k, at) {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = k;
  to(P, 'hand' + s, 1, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, 1, -0.1 * m, -0.35, 0.93);
  to(P, 'palm' + s, 1, -0.3 * m, -0.9, 0);
  to(P, 'out' + s, 1, 0.4);
  to(P, 'grip' + s, k, ...NIP);
}
// both hands run over the table of the bush, each for itself, quick small nips; now and then a handful goes over the shoulder into the basket
ACTS.pick = (P, k, t, w) => {
  const s = w.seed ?? 0, c = (t * 0.11 + s) % 1, back = ss(0.86, 0.92, c) * (1 - ss(0.95, 1, c)); // prettier-ignore
  const nip = (o) => 0.045 * Math.abs(sin(t * 4.6 + o + s * 9)), run = (o) => 0.13 * slow(t * 1.3 + o + s * 5); // prettier-ignore
  to(P, 'hip', k, 0.02 * slow(t * 0.5 + s), 0.9, -0.03);
  to(P, 'pel', k, 0.12, 0, 0);
  to(P, 'chest', k, 0.36 - 0.24 * back, -0.35 * back, 0.05 * slow(t * 0.7 + s));
  to(P, 'head', k, 0.52 - 0.3 * back, 0, 0.16 * slow(t * 0.5 + s * 3));
  to(P, 'footL', k, 0.13, 0.08, 0.05, 0, 0.2);
  to(P, 'footR', k, -0.13, 0.08, -0.05, 0, 0.2);
  hand(P, 'L', k, [0.16 + run(0), -0.34 + nip(0), 0.44 + 0.05 * slow(t * 1.7)]);
  hand(P, 'R', k, [mix(0.14 + run(3), 0.2, back), mix(-0.34 + nip(1.7), 0.2, back), mix(0.45, 0.02, back)]);
};
FIXED.add('pick');
/** n of them side by side in the lane between two rows nearest to x, z; each looks uphill or down at her row */
export function line(P, folk, say, x, z, n, seed) {
  const dx = P.ground(x + 3, z) - P.ground(x - 3, z), dz = P.ground(x, z + 3) - P.ground(x, z - 3), l = hypot(dx, dz) || 1, a = [-dz / l, dx / l]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const s = (i - (n - 1) / 2) * 1.7 + 0.4 * sin(i * 2.7 + seed), up = (i + seed) % 3 ? 1 : -1; // prettier-ignore
    const X = x + a[0] * s, Z = z + a[1] * s; // prettier-ignore
    say({
      ...country(P, X, 0, Z, (atan2(dx * up, dz * up) * 180) / PI),
      y: undefined,
      id: `tea ${seed} ${i}`,
      role: i % 3 === 0 ? 'hill' : 'farmer', // one in three in the striped jacket of the hills
      act: 'pick',
      hat: i % 4 === 3 ? 'sun' : 'ngob',
    });
  }
}
