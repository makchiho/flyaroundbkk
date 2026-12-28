// When Yasothon sends its rockets up: Friday to Sunday in the middle of May. The town names the days every year; nobody can reckon them out. Taken here: the
// Friday from the 10th to the 16th. That meets 2018 and 2025 as they were announced; in 2026 it was a week earlier. No three.js: the traffic asks too.
import { dayOf } from '../../sky/almanac.js';
import { clock } from '../../play/online/clock.js';
/** the Saturday of the feast, in days since 2000 (that began on a Saturday) */
export function saturday(year) {
  const d = dayOf(year, 5, 11);
  return d + ((7 - ((d - dayOf(2000, 1, 1)) % 7)) % 7);
}
/** for tests and pictures: true or false whatever the day, null: by the calendar */
export const force = { on: null };
/** day: as js/sky/almanac.js counts them; left out: the day it really is */
export const rockets = (day = today()) => force.on ?? Math.abs(day - saturday(yearOf(day))) <= 1;
/** the Saturday of the feast that comes next or is going on */
export function next(day = today()) {
  const s = saturday(yearOf(day));
  return s + 1 >= day ? s : saturday(yearOf(day) + 1);
}
const today = () => (({ year, month, day }) => dayOf(year, month, day))(clock.date());
const yearOf = (day) => new Date(Date.UTC(2000, 0, 1) + day * 864e5).getUTCFullYear();
