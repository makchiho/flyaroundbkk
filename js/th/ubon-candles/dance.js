// How those move who go with the candles of Ubon: hands of the dancers slow and bent back, a drum before the belly, a rope over the hip. All of it
// follows from the clock, so that all players see the same step.
import { ACTS, FIXED, PROP } from '../folk/acts.js';
import { dressFor, read, redress } from '../folk/cast.js';
import { AT, mix, ss } from '../folk/pose.js';
const { sin, max, PI } = Math,
  TAU = 2 * PI, BEAT = 1.24; // prettier-ignore
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const hand = (P, s, k, at, dir, palm, grip) => {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = max(P[AT['want' + s]], k);
  to(P, 'hand' + s, k, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, k, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, k, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, k, 0.5);
  to(P, 'grip' + s, k, ...grip);
};
// two steps to a beat, v metres a second; the foot that stands goes back as fast as the body goes on
function steps(P, k, t, v, lift, lean = 0) {
  const air = 0.4, s = (v * BEAT * (1 - air)) / 2; // prettier-ignore
  for (const [i, m] of [['L', 1], ['R', -1]]) {
    const f = (((t / BEAT + (m > 0 ? 0 : 0.5)) % 1) + 1) % 1, up = f < air ? sin((f / air) * PI) : 0; // prettier-ignore
    to(P, 'foot' + i, k, 0.1 * m, 0.08 + lift * up, (f < air ? mix(-s, s, ss(0, 1, f / air)) : mix(s, -s, (f - air) / (1 - air))) - lean, -0.25 * up, 0.25); // prettier-ignore
  }
} // prettier-ignore
const fon = (v) => (P, k, t) => {
  ACTS.dance(P, k, t);
  steps(P, k, t, v, v ? 0.07 : 0.05);
};
const drum = (v) => (P, k, t, w) => {
  steps(P, k, t, v, 0.06);
  ACTS.drum(P, k, t, w);
};
// both hands on the rope beside the hip, the weight forward; while they stand they hold it and look about. m: 1 the rope is on their left, -1 on their right
const rope = (m) => (v) => (P, k, t, w) => {
  const a = sin((t / BEAT) * TAU), go = v ? 1 : 0; // prettier-ignore
  steps(P, k, t, v, v ? 0.05 : 0, 0.08 * go);
  to(P, 'hip', k, 0.02 * a * go, 0.86, 0.02 * go);
  to(P, 'chest', k, 0.05 + 0.17 * go, 0.3 * m, 0.03 * a * go);
  // the outer hand reaches across to the front, the inner one holds behind it
  const [out, inn] = m > 0 ? ['R', 'L'] : ['L', 'R']; // prettier-ignore
  hand(P, out, k, [-0.22, -0.4, 0.4], [-0.5, -0.25, 0.8], [-0.3, -0.9, 0], [0.9, 0.9, 0.9, 0.9, 0.8]);
  hand(P, inn, k, [0.25, -0.42, 0.1], [0.1, -0.35, 0.9], [-0.9, -0.2, 0], [0.9, 0.9, 0.9, 0.9, 0.8]);
  to(P, 'head', k, 0.04 - 0.1 * go, 0.25 * sin(t * 0.4 + (w.seed ?? 0) * 9), 0);
};
// both hands flat against the back of the wagon
const push = (v) => (P, k, t) => {
  const a = sin((t / BEAT) * TAU), go = v ? 1 : 0; // prettier-ignore
  steps(P, k, t, v, v ? 0.05 : 0, 0.08 * go);
  to(P, 'hip', k, 0.02 * a * go, 0.84, -0.04 - 0.1 * go);
  to(P, 'chest', k, 0.12 + 0.24 * go, 0, 0.03 * a * go);
  for (const m of ['L', 'R']) hand(P, m, k, [m === 'L' ? -0.02 : 0.02, -0.12 + 0.05 * go, 0.46], [0, 1, 0.3], [0, 0, 1], [0.1, 0.1, 0.1, 0.1, 0.2]); // prettier-ignore
  to(P, 'head', k, -0.05 - 0.2 * go, 0, 0);
};
for (const [name, f, prop] of [['candle fon', fon], ['candle drum', drum, PROP.drum], ['candle ropeL', rope(1)], ['candle ropeR', rope(-1)], ['candle push', push]])
  for (const [way, v] of [[' go', 0.42], [' stand', 0]]) {
    ACTS[name + way] = f(v);
    FIXED.add(name + way);
    if (prop) PROP[name + way] = prop;
  } // prettier-ignore

// what each of the five groups wears: blouse, skirt; and the shirts of those on the rope. The doubles in index.js wear the same
const CLOTH = [[0xf0e2c0, 0x7a1f4a], [0xf4e8d0, 0x9a4a1c], [0xece4d0, 0x1f5f4a], [0xeee2d8, 0x4a2060], [0xf0e0b8, 0x8a2420]]; // prettier-ignore
const SHIRTS = [0x44567c, 0x8a3a3a, 0xc8b890, 0x3f6a5a, 0xb07a3a, 0x5a4a6a];
/** who walks there: kind, which group, which of them. The dancers wear a blouse with sleeves and a tube skirt to the ankle, those on the rope working clothes */
export function look(kind, i, j) {
  // few different bodies: every one is sewn for itself, and until then they stand without their pose
  const like = kind === 'fon' ? 8 + i * 3 + (j % 3) : j % 4, seed = (like + 0.5) / 24; // prettier-ignore
  let s = (like + 3) * 7919, row; // prettier-ignore
  const r = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
  for (let k = 0; k < 5; k++) r();
  if (kind === 'drum') return { role: 'drummer', seed, colour: [0.45, 0.05, 0.02] };
  if (kind === 'rope' || kind === 'push')
    return {
      role: 'farmer',
      seed,
      row: redress(dressFor(r, 'farmer', 'stand'), { hat: 0, gear: 0, wear: 0, top: SHIRTS[(i * 3 + j) % 6] }),
    };
  do row = dressFor(r, 'weaver', 'stand');
  while (read(row).fem < 0.5);
  return { role: 'dancer', seed, row: redress(row, { hair: 'bun', trunk: 'blouse', arm: 'long', collar: 0, leg: 'bare', skirt: 'sarong', foot: 'bare', gear: 0, hat: 0, wear: 0, top: CLOTH[i][0], low: CLOTH[i][1], trim: 0xe0b850, patTop: 0, patLow: 11 }) }; // prettier-ignore
}
