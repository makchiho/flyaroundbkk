// When the ghosts go through the lanes: three days in June or July. Every year the spirit medium of the town chooses them; nobody can work that out.
// Guessed: the weekend after the new moon that falls between 5 June and 4 July. That meets 2018, 2022, 2023 and 2025 as they were announced. No three.js: the traffic asks too.
import { dayOf, heavens } from '../../sky/almanac.js';
import { clock } from '../../play/online/clock.js';
const years = new Map();
/** the Saturday of the feast, in days since 2000 (that began on a Saturday) */
export function saturday(year) {
  if (!years.has(year)) {
    let least = 2, dark = 0; // prettier-ignore
    for (let d = dayOf(year, 6, 5); d <= dayOf(year, 7, 4); d++) {
      const { full } = heavens(17.27, 101.15, d, 12);
      if (full < least) [least, dark] = [full, d];
    }
    years.set(year, dark + 1 + (((-(dark + 1 - dayOf(2000, 1, 1)) % 7) + 7) % 7));
  }
  return years.get(year);
}
/** for tests and pictures: true or false whatever the day, null: by the calendar */
export const force = { on: null };
/** day: as js/sky/almanac.js counts them; left out: the day it really is */
export function feast(day = today()) {
  if (force.on !== null) return force.on;
  return Math.abs(day - saturday(yearOf(day))) <= 1;
}
/** the Saturday of the feast that comes next or is going on */
export function next(day = today()) {
  const s = saturday(yearOf(day));
  return s + 1 >= day ? s : saturday(yearOf(day) + 1);
}
const today = () => (({ year, month, day }) => dayOf(year, month, day))(clock.date());
const yearOf = (day) => new Date(Date.UTC(2000, 0, 1) + day * 864e5).getUTCFullYear();
