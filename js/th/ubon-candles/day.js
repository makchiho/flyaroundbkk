// When Ubon draws its candles through the town: at the full moon of the eighth month and on the day after it, on which the rains retreat begins.
// Shown here on the evening before, too. Reckoned: the full moon that falls between 4 July and 1 August; that meets 2018 to 2025. No three.js: the traffic asks too.
import { dayOf, heavens } from '../../sky/almanac.js';
import { clock } from '../../play/online/clock.js';
const years = new Map();
/** the day of that full moon, in days since 2000 */
export function moon(year) {
  if (!years.has(year)) {
    let most = -1, best = 0; // prettier-ignore
    for (let d = dayOf(year, 7, 4); d <= dayOf(year, 8, 2); d++) {
      const { full } = heavens(15.23, 104.86, d, 19);
      if (full > most) [most, best] = [full, d];
    }
    years.set(year, best);
  }
  return years.get(year);
}
/** for tests and pictures: true or false whatever the day, null: by the calendar */
export const force = { on: null };
/** day: as js/sky/almanac.js counts them; left out: the day it really is */
export const candles = (day = today()) => force.on ?? Math.abs(day - moon(yearOf(day))) <= 1;
/** the day of the full moon that comes next, or that is being kept */
export function next(day = today()) {
  const s = moon(yearOf(day));
  return s + 1 >= day ? s : moon(yearOf(day) + 1);
}
const today = () => (({ year, month, day }) => dayOf(year, month, day))(clock.date());
const yearOf = (day) => new Date(Date.UTC(2000, 0, 1) + day * 864e5).getUTCFullYear();
