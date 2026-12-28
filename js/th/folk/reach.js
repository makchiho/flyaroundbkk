// The few words acts are written in (acts.js, gestures.js): each changes some numbers of a pose P by a share k, so that everything blends.
import { AT, mix } from './pose.js';

const { sin, acos, hypot, max, min } = Math;
// moves the numbers of one slot towards v by k; null leaves one alone
export const to = (P, name, k, ...v) => {
  const i = AT[name];
  for (let j = 0; j < v.length; j++) if (v[j] !== null) P[i + j] = mix(P[i + j], v[j], k);
};
export const plus = (P, name, k, ...v) => {
  const i = AT[name];
  for (let j = 0; j < v.length; j++) P[i + j] += v[j] * k;
};
export const face = (P, k, smile = null, open = null, brow = null, shut = null, aside = null, down = null) =>
  to(P, 'face', k, smile, open, brow, shut, aside, down);
export const GRIP = { open: [0.1, 0.05, 0.05, 0.08, 0.1], easy: [0.2, 0.25, 0.32, 0.38, 0.42], loose: [0.15, 0.14, 0.2, 0.25, 0.3], fist: [0.8, 0.95, 1, 1, 1], stick: [0.75, 0.7, 0.78, 0.82, 0.85], point: [0.6, 0, 0.9, 0.95, 1], pinch: [0.55, 0.42, 0.5, 0.35, 0.3], phone: [0.35, 0.45, 0.5, 0.52, 0.5], cup: [0.45, 0.5, 0.52, 0.55, 0.55] }; // prettier-ignore
/** the way at P[i] turns towards (x, y, z) by u, at an even pace. In a straight line a palm that looks down would look nowhere on its way up, and
 *  then turn over within one picture; it goes round by the thumb's side instead */
function turnTo(P, i, x, y, z, u) {
  const l = hypot(P[i], P[i + 1], P[i + 2]) || 1,
    m = hypot(x, y, z) || 1;
  let ax = P[i] / l,
    ay = P[i + 1] / l,
    az = P[i + 2] / l;
  const bx = x / m,
    by = y / m,
    bz = z / m;
  let d = ax * bx + ay * by + az * bz;
  if (d < -0.98) {
    // straight about: a hair to the front first
    az += 0.25;
    const n = hypot(ax, ay, az);
    ((ax /= n), (ay /= n), (az /= n));
    d = ax * bx + ay * by + az * bz;
  }
  const a = acos(max(-1, min(1, d)));
  let s = 1 - u,
    t = u;
  if (a > 0.01) ((s = sin((1 - u) * a) / sin(a)), (t = sin(u * a) / sin(a)));
  P[i] = ax * s + bx * t;
  P[i + 1] = ay * s + by * t;
  P[i + 2] = az * s + bz * t;
}
/** a hand: where the wrist goes, where the fingers point, where the palm looks, how it is closed, how far out the elbow. x to the own side */
export function hand(P, s, k, at, dir, palm, grip = 'easy', out = 0.3) {
  const m = s === 'L' ? 1 : -1,
    w = AT['want' + s],
    was = P[w],
    n = was + k * (1 - was);
  if (n < 1e-6) return;
  // a hand that was free starts from where it is wanted, one that was busy moves over: each has its share of the whole, so that neither a
  // gesture that dies away nor one that begins moves the hand all at once
  const u = k / n,
    i = AT['hand' + s];
  P[w] = n;
  for (let j = 0; j < 3; j++) P[i + j] = mix(P[i + j], at[j] * (j ? 1 : m), u);
  turnTo(P, AT['dir' + s], dir[0] * m, dir[1], dir[2], u);
  turnTo(P, AT['palm' + s], palm[0] * m, palm[1], palm[2], u);
  P[AT['out' + s]] = mix(P[AT['out' + s]], out, u);
  to(P, 'grip' + s, k, ...(Array.isArray(grip) ? grip : GRIP[grip]));
}
/** something looked at for a moment, whatever else they look at: k, how far to the left, how far down */
export const glance = (P, k, yaw, down) => {
  const i = AT.glance,
    was = P[i],
    n = was + k * (1 - was);
  if (n < 1e-6) return;
  P[i] = n;
  P[i + 1] = mix(P[i + 1], yaw, k / n);
  P[i + 2] = mix(P[i + 2], down, k / n);
};
