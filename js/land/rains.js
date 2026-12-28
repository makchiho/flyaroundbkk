// How green the land is, 0 as in the picture from space, taken in the dry season, to 1 at the height of the rains: by what has fallen in the last two
// months where the eye is (the months of js/sky/climate.js). So Isan greens from June on, and Samui in November, when the north turns brown.
import { climate } from '../sky/climate.js';
import { dayOf } from '../sky/almanac.js';
import { smooth } from './noise.js';
const wet = (E, N, day) => climate(E, N, day, 12, 0).season.wet;
export const green = (E, N, day) =>
  smooth(0.22, 0.58, 0.25 * wet(E, N, day) + 0.45 * wet(E, N, day - 25) + 0.3 * wet(E, N, day - 55));
let last = '',
  value = 0;
/** the same for a date { year, month, day }, worked out anew every five kilometres and every day only */
export function greenness(E, N, { year, month, day }) {
  const k = `${Math.round(E / 5000)} ${Math.round(N / 5000)} ${year} ${month} ${day}`;
  if (k !== last) {
    last = k;
    value = green(E, N, dayOf(year, month, day));
  }
  return value;
}
