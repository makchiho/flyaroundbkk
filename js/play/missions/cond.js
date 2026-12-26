// Conditions, as data: every key has to hold. { hour: [18, 6], sky: ['rain', 'storm'], by: 'scooter', flag: 'kind', done: 'bkk/stool' }
import { fits } from './rides.js';
const list = (a) => (Array.isArray(a) ? a : [a]);
/** Is the hour between a and b, over midnight if need be? */
export const between = (h, [a, b]) => (a <= b ? h >= a && h <= b : h >= a || h <= b);
const KEYS = {
  hour: (c, v) => between(c.W.hour, v),
  sky: (c, v) => list(v).includes(c.W.sky),
  by: (c, v) => fits(v, c.W.me.ride),
  speed: (c, [a, b]) => c.W.me.v * 3.6 >= a && c.W.me.v * 3.6 <= b, // km/h
  damage: (c, v) => (c.W.me.ride?.damage ?? 0) <= v,
  near: (c, [place, r]) => {
    const p = c.W.at(place);
    return Math.hypot(p.E - c.W.me.E, p.N - c.W.me.N) <= r;
  },
  with: (c, v) => list(v).every((w) => c.along?.has(w)),
  crew: (c, [a, b]) => (c.W.crew?.length ?? 0) + 1 >= a && (c.W.crew?.length ?? 0) + 1 <= b,
  auto: (c, v) => !!c.W.me.auto === v, // the tuk-tuk flies by itself
  // something the player said or did, in this mission or for good
  flag: (c, v) =>
    typeof v === 'string'
      ? !!(c.vars?.[v] ?? c.book?.flags[v])
      : Object.entries(v).every(([k, w]) => (c.vars?.[k] ?? c.book?.flags[k]) === w),
  done: (c, v) => list(v).every((id) => c.book?.done[id]),
  lines: (c, v) => (c.book?.lines?.() ?? 0) >= v, // how many of the four railway lines are finished
  returned: (c, v) => (c.book?.returned?.() ?? 0) >= v, // how many things have gone home
  any: (c, v) => v.some((q) => holds(q, c)),
  not: (c, v) => !holds(v, c),
};
export const CONDITIONS = Object.keys(KEYS);
export function holds(cond, c) {
  if (!cond) return true;
  if (typeof cond === 'function') return !!cond(c);
  for (const k in cond) if (!KEYS[k](c, cond[k])) return false;
  return true;
}
