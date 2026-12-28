// How much water comes down, 0..1: full in the rains, and for months after them, for the mountain gives it back slowly; by April a third of it is left.
import { clock } from '../../play/online/clock.js';
import { green } from '../../land/rains.js';
import { dayOf } from '../../sky/almanac.js';
import { geo } from '../../land/frame.js';
export function water({ lon, lat }, { year, month, day }) {
  const [E, N] = geo(lon, lat), d = dayOf(year, month, day), G = [0, 30, 60, 90, 120].map((k) => green(E, N, d - k)); // prettier-ignore
  return 0.28 + 0.72 * Math.min(1, Math.max(G[0], (1.05 * G.reduce((a, b) => a + b)) / 5));
}
let last = '';
/** keeps fall[0] at the day of the clock */
export function follow(place, fall) {
  const date = clock.date(), k = `${date.year} ${date.month} ${date.day}`; // prettier-ignore
  if (k === last && follow.fall === fall) return;
  last = k;
  follow.fall = fall;
  fall[0] = water(place, date);
}
