// What happens at the ramp, second by second: three rockets rise, the fourth stays where it is, and its builders go into the mud. Then from the beginning.
// All of it follows from the clock, so that everybody in a room sees the same rocket. The crew has long been back behind the rope when a fuse burns.
// No three.js.
const { min, max, floor, exp, hypot } = Math;
export const PERIOD = 810, FIRES = [0, 165, 330, 495], DUD = 495; // prettier-ignore
export const RAMP = [0, -34],
  TENT = [-72, -36],
  HIGH = 11; // the ramp, the crew's tent; HIGH: how far over the ground the nozzle hangs // prettier-ignore
const LEAN = [-0.03, 0, -0.12]; // the ramp leans away from the people
const l = hypot(LEAN[0], 1, LEAN[2]);
export const DIR = [LEAN[0] / l, 1 / l, LEAN[2] / l];
export const BURN = 7,
  PUSH = 26,
  DRAG = 0.3,
  TOP = 16; // seconds of flame, metres a second a second, how soon it slows, when it is lost to the eye // prettier-ignore
/** metres it has climbed t seconds after it left */
export const climb = (t) => (t <= 0 ? 0 : t < BURN ? 0.5 * PUSH * t * t : 0.5 * PUSH * BURN * BURN + ((PUSH * BURN) / DRAG) * (1 - exp(-DRAG * (t - BURN)))); // prettier-ignore
let shift = 0;
/** whoever comes by the card of the map sees the next rocket in 50 s, and after it the one that stays; null: by the clock. at: another second, for pictures */
export const start = (time, at = FIRES[2] - 50) => (shift = time === null ? 0 : at - time);
export const now = (time) => (((time + shift) % PERIOD) + PERIOD) % PERIOD;
const part = (T, a, b) => max(0, min(1, (T - a) / (b - a)));
const ease = (k) => k * k * (3 - 2 * k);
/** the last fire: { since: seconds, dud } */
export function fire(T) {
  let f = FIRES.at(-1) - PERIOD;
  for (const q of FIRES) if (q <= T) f = q;
  return { since: T - f, dud: (f + PERIOD) % PERIOD === DUD };
}
/** the rocket: { way: 0 in the tent .. 1 at the ramp, up: 0 lying .. 1 along the ramp, high: 0 on its foot .. 1 in its place, fly: seconds or -1 } */
export function rocket(T) {
  const { since, dud } = fire(T);
  if (dud && since < 175) return { way: 1 - ease(part(since, 112, 172)), up: 1 - ease(part(since, 98, 108)), high: 1 - ease(part(since, 85, 98)), fly: -1 }; // prettier-ignore
  if (!dud && since < TOP) return { way: 1, up: 1, high: 1, fly: since };
  const to = (FIRES.find((q) => q > T) ?? PERIOD) - T; // seconds until the next one goes
  return { way: ease(part(-to, -140, -80)), up: ease(part(-to, -80, -70)), high: ease(part(-to, -70, -57)), fly: -1 };
}
/** the crew: 0 at the tent .. 1 at the ramp, back: are they on their way home (then nothing is on their shoulders), walk: metres a second */
export function crew(T) {
  const { since, dud } = fire(T), r = rocket(T); // prettier-ignore
  const pace = (k, a, b, t) => (t > a && t < b ? 1 : 0) && k;
  if (dud && since < 175) return since < 90 ? { at: ease(part(since, 35, 85)), back: false, walk: pace(1, 35, 85, since) } : { at: r.way, back: true, walk: pace(1, 112, 172, since) }; // prettier-ignore
  const to = (FIRES.find((q) => q > T) ?? PERIOD) - T;
  if (to > 52) return { at: r.fly >= 0 ? 0 : r.way, back: false, walk: pace(1, 80, 140, to) };
  return { at: 1 - ease(part(-to, -50, -8)), back: true, walk: pace(1, 8, 50, to) };
}
/** those who lost: seconds since they began to run to the mud, or -1; they stay in it until OUT */
export const OUT = 190;
export function losers(T) {
  const { since, dud } = fire(T);
  return dud && since > 14 && since < 14 + OUT ? since - 14 : -1;
}
