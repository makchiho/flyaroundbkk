// Who lives where, for the crowd that js/mod/people.js lays out along the streets: farmers and stall keepers in a village, fishermen by the
// sea, the hill villages in their own dress, and fewer people the fewer houses there are.
//
//   townAt(x, z)     how much of a town it is there: 1 in the middle of Bangkok, 0 in the fields; scene metres
//   locals(E, N)     null in Bangkok, where the crowd is as it always was; else { town, role(r) } with r() a roll 0..1; country metres
import { land, KIND } from '../../land/index.js';
import { toCountry, toScene } from '../../land/frame.js';
import { clock } from '../../play/online/clock.js';
import { regionOf, roleOf } from './who.js';
import * as places from './places.js';

const { sin, cos, hypot, sqrt, round } = Math,
  STEP = 300;
export function townAt(x, z) {
  const [E, N] = toCountry(x, z);
  if (hypot(E, N) < 14000) return 1;
  if (!land.on) return hypot(E, N) < 30000 ? 0.6 : 0.3;
  let n = 0;
  for (let k = 0; k < 16; k++) {
    const d = 25 * sqrt(k * 12);
    if (land.kind(x + sin(k * 2.4) * d, z + cos(k * 2.4) * d) === KIND.town) n++;
  }
  return (n / 16) * 0.75;
}
// pupils belong to the school gate and the runners to the park at their hours; both are put there by company.js
const ELSEWHERE = new Set(['school', 'runner', 'hawker']);
const known = new Map();
export function locals(E, N) {
  if (hypot(E, N) < 24000) return null;
  const e = round(E / STEP) * STEP,
    n = round(N / STEP) * STEP,
    key = e + ' ' + n;
  if (known.has(key)) return known.get(key);
  const [x, z] = toScene(e, n),
    [lon, lat] = places.lonlat(e, n),
    region = regionOf(lon, lat),
    at = places.near(e, n, 260).map((q) => q.kind),
    town = townAt(x, z),
    high = land.on ? land.at(x, z) : 0;
  let near = '';
  if (land.on && high < 8)
    for (let k = 0; k < 16 && !near; k++) {
      const d = k < 8 ? 250 : 600;
      if (land.water(x + sin(k * 0.785) * d, z + cos(k * 0.785) * d) !== null && land.kind(x, z) !== KIND.paddy) near = lat < 13.6 ? 'sea' : 'river';
    } // prettier-ignore
  const spot = { region, lon, high, near, town, at: at.includes('t') ? 'temple' : at.includes('m') ? 'market' : town < 0.3 ? 'village' : 'street' },
    month = clock.date().month,
    role = (r) => {
      // whoever is about at any hour of the day; how many of them is a matter for the shader
      const q = roleOf(spot, { hour: 7 + 12 * r(), month, day: 1, weekday: 3, wx: 'clear' }, r());
      return ELSEWHERE.has(q) ? 'walker' : q;
    }; // prettier-ignore
  if (known.size > 400) known.clear();
  const it = { town, role, spot };
  known.set(key, it);
  return it;
}
