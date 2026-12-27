// How the ghosts of Dan Sai go: knees high, hips swinging so that the bells ring, arms up by turns, the long mask thrown from side to side.
// All of it follows from the clock, so that all players see the same step.
import { ACTS, FIXED, PROP } from '../folk/acts.js';
import { dressFor, redress } from '../folk/cast.js';
import { AT, mix, ss } from '../folk/pose.js';
const { sin, cos, max, abs, floor, PI } = Math,
  TAU = 2 * PI, BEAT = 1.24; // prettier-ignore
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const hand = (P, s, k, at, dir, palm, grip) => {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = max(P[AT['want' + s]], k);
  to(P, 'hand' + s, k, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, k, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, k, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, k, 0.6);
  to(P, 'grip' + s, k, ...grip);
};
const go = (v) => (P, k, t, w) => {
  const e = t + (w.seed ?? 0) * 0.12, a = sin((e / BEAT) * TAU), air = 0.42, s = (v * BEAT * (1 - air)) / 2; // prettier-ignore
  for (const [i, m] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const f = (((e / BEAT + (m > 0 ? 0 : 0.5)) % 1) + 1) % 1, up = f < air ? sin((f / air) * PI) : 0; // prettier-ignore
    to(P, 'foot' + i, k, 0.11 * m, 0.08 + 0.2 * up, (f < air ? mix(-s, s, ss(0, 1, f / air)) : mix(s, -s, (f - air) / (1 - air))) + 0.08 * up, -0.35 * up, 0.35); // prettier-ignore
    // one arm up with an open hand, the other out to the side
    const h = ss(-0.5, 0.5, m * a);
    hand(P, i, k, [mix(0.44, 0.36, h), mix(-0.08, 0.36, h), 0.16], [mix(0.8, 0.25, h), mix(-0.1, 0.95, h), 0.25], [0.1, mix(-0.9, 0.1, h), mix(0.2, 0.95, h)], [0.25, 0.1, 0.05, 0.1, 0.2]); // prettier-ignore
  }
  const b = abs(cos((e / BEAT) * TAU));
  to(P, 'hip', k, -0.055 * a, 0.83 + 0.03 * b, 0);
  to(P, 'pel', k, 0, 0.16 * a, 0.16 * a);
  to(P, 'knee', k, 0.35, 0.35);
  to(P, 'chest', k, 0.04 + 0.05 * b, -0.16 * a, -0.12 * a);
  to(P, 'head', k, 0.04, 0.12 * sin((e / BEAT) * PI), 0.3 * sin((e / BEAT) * PI));
};
// eight ways to be dressed: the mask and the rags belong to the act, as the drum belongs to drumming
for (let i = 0; i < 8; i++)
  for (const [name, v] of [['ghost go ', 0.42], ['ghost hop ', 0]]) {
    ACTS[name + i] = go(v);
    FIXED.add(name + i);
    PROP[name + i] = ['ghost ' + (i % 4), 'head', 'rags ' + ((i >> 2) % 2), 'belly'];
  } // prettier-ignore

const CLOTH = [[0xc62a22, 0x2456a0], [0xe9b32c, 0x7c2f86], [0x2a8a56, 0xc62a22], [0xe2701e, 0x1f4a86], [0xd85a8a, 0x2a8a56], [0x2456a0, 0xe9b32c], [0xf0e8d6, 0xc62a22], [0x7c2f86, 0xe2701e]]; // prettier-ignore
/** what ghost i wears under its rags */
export const dress = (i) => {
  let s = (i + 3) * 7919;
  const r = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
  return redress(dressFor(r, 'dancer', 'stand'), { trunk: 'loose', arm: 'long', collar: 0, leg: 'wide', skirt: 'seat', foot: 'bare', gear: 0, hat: 0, wear: 0, patTop: 2 + (i % 3), patLow: 2 + ((i + 1) % 3), top: CLOTH[i % 8][0], low: CLOTH[i % 8][1], trim: CLOTH[(i + 3) % 8][0] }); // prettier-ignore
};
const ROUND = 46,
  GO = 29,
  FAR = 2.6; // seconds of a round, how long of it they go on, how far round // prettier-ignore
/** ghost i of n at a time: a ring that goes on and stands, and while it stands everybody whirls */
export function spot(i, n, time) {
  const c = floor(time / ROUND), f = time - c * ROUND, k = f / GO; // prettier-ignore
  const a = (i / n) * TAU + ((c * FAR) % TAU) + FAR * (k < 1 ? k : 1), r = 3.9 + 0.8 * sin(i * 2.4 + 1); // prettier-ignore
  const spin = (i % 2 ? 1 : -1) * 360 * (1 + (i % 3)) * ss(0, 1, (f - GO - 1 - (i % 4) * 0.4) / 13);
  return { x: r * cos(a), z: r * sin(a), turn: (-a * 180) / PI + spin, act: (f < GO ? 'ghost go ' : 'ghost hop ') + (i % 8) };
}
