// What stands by the road, when a vehicle hits it (hit.*) and when it comes down again (fall.*). Which is played when: ../crash.js.
// All are made for a thing of about eight kilos; heavier ones are played lower. Entries as in wild.js.
import { ss, secs, white, pink, filter, shape, add, modes, harmonics, drive } from '../dsp.js';
const { exp, max } = Math,
  puff = (sr, r, sec, type, f, q, fall, rise = 0.001) =>
    shape(filter(white(sec * sr, r), sr, type, f, q), (t) => ss(0, rise, t) * exp(-t * fall), sr),
  thud = (sr, f, sec) => harmonics(sec, sr, (t) => f * (1 + 0.6 * exp(-t * 50)), [1, 0.3, 0.1], (t) => ss(0, 0.002, t) * exp((-6 * t) / sec)), // prettier-ignore
  // each part of a thing rings a little beside what the drawing says
  rings = (sr, r, sec, list, off = 0.06) => modes(sec, sr, list.map(([f, len, a]) => [f * r.to(1 - off, 1 + off), len * r.to(0.7, 1.2), a * r.to(0.6, 1.1)]), 0.0004); // prettier-ignore

// one touch of each stuff: v 0..1 how hard; hard ones are brighter, not only louder
const TOUCH = {
  // hollow and dead: a cone, a bin, a stool
  plastic: (sr, r, v) =>
    add(
      rings(sr, r, 0.3, [[230, 0.07, 0.5], [420, 0.07, 0.6], [760, 0.055, 0.8], [1240, 0.04, 0.9 * v], [2150, 0.028, 0.9 * v], [3300, 0.018, 0.6 * v]], 0.12), // prettier-ignore
      puff(sr, r, 0.06, 'band', 900 + 1900 * v, 0.6, 70),
      0,
      1.6 * v,
    ),
  wood: (sr, r, v) =>
    add(
      rings(sr, r, 0.3, [[175, 0.07, 0.55], [410, 0.06, 0.8], [780, 0.05, 0.9], [1420, 0.036, 0.9], [2500, 0.024, 0.8 * v], [3900, 0.015, 0.5 * v]], 0.1), // prettier-ignore
      puff(sr, r, 0.05, 'low', 1500 + 4500 * v, 0.7, 100),
      0,
      1.5 * v,
    ),
  // a sheet of steel on a post: the parts of a plate lie close and out of tune
  metal: (sr, r, v) =>
    add(
      rings(sr, r, 1, [[215, 0.3, 0.8], [387, 0.42, 0.8], [655, 0.36, 0.7], [921, 0.3, 0.6], [1370, 0.26, 0.5], [1985, 0.2, 0.45 * v], [2840, 0.15, 0.4 * v], [4120, 0.1, 0.3 * v]], 0.09), // prettier-ignore
      puff(sr, r, 0.05, 'band', 3200, 0.5, 110),
      0,
      0.8 * v,
    ),
  // a pot: a short high ring, then it is in pieces
  clay: (sr, r, v) => {
    const d = rings(
      sr,
      r,
      0.8,
      [
        [430, 0.04, 0.4],
        [980, 0.05, 0.8],
        [1750, 0.04, 0.6],
        [3100, 0.03, 0.4],
      ],
      0.12,
    );
    add(d, puff(sr, r, 0.07, 'band', 2300, 0.5, 80), 0, 0.8);
    for (let i = 0, n = 6 + 16 * v; i < n; i++)
      add(d, rings(sr, r, 0.07, [[r.to(1500, 4200), 0.02, 0.6], [r.to(4000, 7000), 0.012, 0.35]]), (0.02 + 0.5 * r() ** 2) * sr, r.to(0.08, 0.4)); // prettier-ignore
    return d;
  },
};
// how a thing breaks when a car drives into it: the blow, and what comes off it in the tenths after
function blow(sr, r, stuff, { low, bits, sec, late, hard = 1.4 }) {
  const d = secs(sec, sr);
  add(d, thud(sr, low * r.to(0.9, 1.1), 0.2), 0, 0.7);
  add(d, TOUCH[stuff](sr, r, 1), 0.001 * sr, 1.2);
  for (let i = 0; i < bits; i++) add(d, TOUCH[stuff](sr, r, r.to(0.2, 0.8)), (0.015 + late * r() ** 1.6) * sr, r.to(0.1, 0.5));
  return drive(d, hard);
}
// and how it lands: hops that grow shorter and softer, as with everything that falls
function hops(sr, r, stuff, { sec, gap, keep, n }) {
  const d = secs(sec, sr);
  let t = 0;
  for (let i = 0, v = 1; i < n && t < sec - 0.12; i++, v *= keep * r.to(0.85, 1.1)) {
    add(d, TOUCH[stuff](sr, r, v), t * sr, max(0.05, v));
    // one end first, then the other
    if (r() < 0.7) add(d, TOUCH[stuff](sr, r, v * 0.7), (t + r.to(0.02, 0.05)) * sr, 0.5 * v);
    t += gap * v * r.to(0.8, 1.15);
  }
  return d;
}
const soft = (sr, r, f, sec, fall) =>
  shape(filter(pink(sec * sr, r), sr, 'band', f, 0.5), (t) => ss(0, 0.008, t) * exp(-t * fall), sr);
export const knocks = {
  'hit.plastic': { n: 4, level: -23, ref: 4, reach: 110, make: (sr, r) => blow(sr, r, 'plastic', { low: 105, bits: 4, sec: 0.5, late: 0.14 }) }, // prettier-ignore
  'hit.wood': { n: 4, level: -21, ref: 4, reach: 130, make: (sr, r) => blow(sr, r, 'wood', { low: 88, bits: 12, sec: 0.8, late: 0.34, hard: 1.8 }) }, // prettier-ignore
  'hit.metal': { n: 4, level: -21, ref: 4, reach: 160, make: (sr, r) => blow(sr, r, 'metal', { low: 80, bits: 5, sec: 1.2, late: 0.25, hard: 1.8 }) }, // prettier-ignore
  'hit.clay': { n: 3, level: -22, ref: 4, reach: 110, make: (sr, r) => blow(sr, r, 'clay', { low: 95, bits: 2, sec: 1, late: 0.12 }) }, // prettier-ignore
  // an awning, a sack, washing: air pressed out, and the cloth that slaps
  'hit.cloth': { n: 3, level: -28, ref: 4, reach: 60, make: (sr, r) => add(add(soft(sr, r, 700, 0.5, 14), thud(sr, 75, 0.16), 0, 0.6), puff(sr, r, 0.1, 'band', 1900, 0.6, 60), r.to(0.05, 0.12) * sr, 0.5) }, // prettier-ignore
  // twigs that break in a rush of leaves
  'hit.leaves': { n: 3, level: -26, ref: 4, reach: 80, make(sr, r) {
    const d = soft(sr, r, 3400, 0.8, 7);
    for (let i = 0; i < 26; i++) add(d, puff(sr, r, 0.02, 'band', r.to(1200, 4800), 1.2, 320, 0.0004), 0.4 * r() ** 1.5 * sr, r.to(0.2, 0.9));
    return add(d, thud(sr, 90, 0.14), 0, 0.4);
  } }, // prettier-ignore
  'fall.plastic': { n: 4, level: -30, ref: 3, reach: 60, make: (sr, r) => hops(sr, r, 'plastic', { sec: 1, gap: 0.24, keep: 0.62, n: 6 }) }, // prettier-ignore
  'fall.wood': { n: 4, level: -29, ref: 3, reach: 70, make: (sr, r) => hops(sr, r, 'wood', { sec: 0.8, gap: 0.17, keep: 0.5, n: 5 }) }, // prettier-ignore
  'fall.metal': { n: 4, level: -28, ref: 3, reach: 90, make: (sr, r) => hops(sr, r, 'metal', { sec: 1.4, gap: 0.2, keep: 0.68, n: 9 }) }, // prettier-ignore
};
