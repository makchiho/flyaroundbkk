// Who is where: a pure function of place, clock and weather, so that two players side by side meet the same people. Runs in Node too.
//
//   regionOf(lon, lat)             'bangkok' | 'central' | 'north' | 'isan' | 'east' | 'west' | 'south'
//   crowdOf(spot, now)             { busy: how full it is, 1 = as built; roles: [[role, share], ...] adding up to 1 }
//   roleOf(spot, now, roll)        one of these roles, roll 0..1
//   sceneOf(spot, now, square)     what goes on at a place where something can: the name of a scene (scenes.js) or null
//
//   spot  { region, kind: a name of KIND in js/land, town: 0 fields .. 1 inner city, near: 'sea' | 'river' | '', high: metres above the sea,
//           at: 'street' | 'market' | 'temple' | 'school' | 'station' | 'pier' | 'park' | 'site' | 'beach' | 'field' | 'village' | 'junction' }
//   now   { hour, month 1..12, weekday 0 = Sunday, wx: 'clear' | 'hot' | 'rain' | 'storm' }
import { dice } from '../../play/online/clock.js';

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
/** 1 between the hours a and b, coming and going within `soft` hours, also past midnight */
export const between = (h, a, b, soft = 0.7) => {
  if (b < a) b += 24;
  const one = (x) => ss(a - soft, a + soft, x) * (1 - ss(b - soft, b + soft, x));
  return Math.max(one(h), one(h + 24), one(h - 24));
};

// Good to some twenty kilometres, which is all that dress and dialect need.
export function regionOf(lon, lat) {
  if (lon > 100.32 && lon < 100.94 && lat > 13.48 && lat < 13.96) return 'bangkok';
  if (lat < 11.1 || (lat < 11.7 && lon < 99.5)) return lon > 101.8 ? 'east' : 'south';
  if (lat > 14.3 && lon > 101.25) return 'isan';
  if (lat > 16.4 && lon < 101.25) return 'north';
  if (lon > 100.85 && lat < 14.3) return 'east';
  if (lon < 99.9) return 'west';
  return 'central';
}
/** the regions as the lines of speech know them */
export const speech = (region) => (region === 'east' || region === 'west' || region === 'bangkok' ? 'central' : region);

const COOL = (m) => m >= 11 || m <= 2;
const WET = (m) => m >= 6 && m <= 10;
// the south-west monsoon shuts the Andaman side when the Gulf is at its best, and the other way about
export const calm = (lon, month) => (lon < 99.2 ? !(month >= 5 && month <= 10) : !(month >= 10 && month <= 12));

// role -> how many of them there are, for a place and an hour. s = spot, n = now, work = a working day
const ROLES = {
  walker: (s) => 0.5 + 0.7 * s.town,
  office: (s, n, work) =>
    (s.region === 'bangkok' ? 1.6 : 0.4) *
    s.town *
    (work ? between(n.hour, 7, 9) + between(n.hour, 12, 13, 0.4) + between(n.hour, 17, 19) : 0.05),
  school: (s, n, work) =>
    work && !holiday(n) ? (s.at === 'school' ? 6 : 0.6) * (between(n.hour, 6.8, 7.8, 0.4) + between(n.hour, 15.6, 17, 0.4)) : 0,
  campus: (s, n) => 0.35 * s.town * between(n.hour, 9, 20),
  market: (s, n) => (s.at === 'market' ? 3 : 0.15) * between(n.hour, 4, 19),
  cook: (s, n) => (s.at === 'market' ? 1.2 : 0.25 * s.town) * between(n.hour, 6, 23),
  monk: (s, n) => (s.at === 'temple' ? 1.4 * between(n.hour, 6, 20) : 0) + 0.35 * between(n.hour, 5.6, 7.2, 0.3),
  win: (s, n) => 0.22 * s.town * between(n.hour, 6, 22),
  tuk: (s, n) => (s.region === 'bangkok' || s.region === 'north' ? 0.12 : 0.04) * s.town * between(n.hour, 8, 23),
  guard: (s) => 0.1 * s.town,
  sweeper: (s, n) => 0.25 * s.town * between(n.hour, 4, 8),
  lottery: (s, n) => 0.1 * s.town * between(n.hour, 8, 18),
  flower: (s, n) => (s.at === 'temple' ? 0.6 : 0.05) * between(n.hour, 6, 20),
  tourist: (s, n) =>
    ({ bangkok: 0.35, south: 0.5, north: 0.25 }[s.region] ?? 0.06) *
    (s.at === 'temple' || s.at === 'beach' ? 3 : 1) * (COOL(n.month) ? 1.5 : 0.8) * between(n.hour, 8, 23), // prettier-ignore
  runner: (s, n) => (s.at === 'park' ? 4 : 0.06) * (between(n.hour, 5, 7.5) + 0.8 * between(n.hour, 17, 19.5)),
  farmer: (s, n) =>
    (s.at === 'field' ? 6 : s.town < 0.2 ? 0.8 : 0) * between(n.hour, 5.5, 17.5) * (1 - 0.6 * between(n.hour, 11.5, 14)),
  fisher: (s, n) => (s.near === 'sea' && s.region !== 'bangkok' ? (s.at === 'pier' ? 4 : 0.7) : 0) * between(n.hour, 4, 18),
  hill: (s) => (s.region === 'north' && s.high > 750 ? (s.at === 'temple' ? 0.5 : 1.5) : 0),
  beach: (s, n) => (s.at === 'beach' ? 5 * between(n.hour, 8, 18.5) : 0),
  staff: (s, n) => (s.at === 'station' || s.at === 'pier' ? 0.8 * between(n.hour, 5, 24) : 0),
  builder: (s, n) => (s.at === 'site' ? 6 : 0.04) * between(n.hour, 7.5, 17.5),
  keeper: (s) => (s.at === 'village' ? 1.6 : 0.4 * (1 - s.town)),
};
export const roles = Object.keys(ROLES);
// the long holidays: the end of March to the middle of May, and most of October
export const holiday = (n) => n.month === 4 || (n.month === 5 && (n.day ?? 1) < 15) || (n.month === 10 && (n.day ?? 1) > 10);

/** how full a street is through the day: empty before dawn, thin in the heat of the afternoon, fullest after sunset */
export const tide = (h, town) => {
  const day = 0.08 + 0.75 * between(h, 6, 21.5, 1.2) - 0.22 * between(h, 13, 15.5, 1) + 0.4 * between(h, 17, 21, 1);
  const village = 0.04 + 0.8 * between(h, 5.5, 19.5, 0.8) - 0.4 * between(h, 11.5, 15, 1);
  return village + (day - village) * town + 0.12 * town * between(h, 21, 1.5, 1);
};
export function crowdOf(spot, now) {
  const s = { town: 0.5, near: '', high: 0, at: 'street', region: 'central', ...spot },
    work = now.weekday > 0 && now.weekday < 6,
    list = [];
  let sum = 0;
  for (const r of roles) {
    const w = ROLES[r](s, now, work);
    if (w > 0.002) (list.push([r, w]), (sum += w));
  }
  for (const q of list) q[1] /= sum;
  // rain empties the pavement but not the awnings; those are filled by mind.js
  const wet = now.wx === 'storm' ? 0.25 : now.wx === 'rain' ? 0.5 : now.wx === 'hot' ? 0.85 : 1;
  return { busy: tide(now.hour, s.town) * wet, roles: list };
}
export function roleOf(spot, now, roll) {
  const { roles: list } = crowdOf(spot, now);
  for (const [r, w] of list) if ((roll -= w) <= 0) return r;
  return 'walker';
}

// a village, or a small town round its temple, school or market
const small = (s) => s.at === 'village' || (s.town < 0.6 && ['temple', 'school', 'market', 'junction', 'street'].includes(s.at));
// scene -> how likely it is at a place that suits it (0..1), and for how many hours it stays
const SCENES = {
  noodles: [
    3,
    (s, n) =>
      s.at === 'street' || s.at === 'market' ? (s.at === 'market' ? 0.45 : 0.1 + 0.16 * s.town) * between(n.hour, 10, 23) : 0,
  ],
  alms: [
    1,
    (s, n) =>
      s.at === 'temple' || s.at === 'village' || s.at === 'street'
        ? (s.at === 'temple' ? 0.6 : s.at === 'village' ? 0.4 : 0.25) * between(n.hour, 5.8, 7, 0.25)
        : 0,
  ],
  // before school and after it, over a street that cars use and that is not too wide
  crossing: [
    1,
    (s, n) =>
      (s.at === 'school' || (s.at === 'street' && s.town > 0.3)) &&
      s.half > 2.5 &&
      s.half < 7.5 &&
      n.weekday > 0 &&
      n.weekday < 6 &&
      !holiday(n)
        ? (s.at === 'school' ? 0.45 : 0.06) * (between(n.hour, 6.9, 7.9, 0.2) + between(n.hour, 15.6, 16.8, 0.2))
        : 0,
  ],
  chess: [3, (s, n) => (s.at === 'street' || s.at === 'park' ? 0.08 * between(n.hour, 9, 20) : 0)],
  rank: [6, (s, n) => (s.at === 'street' ? 0.14 * s.town * between(n.hour, 6, 22) : 0)],
  gate: [
    1,
    (s, n) => (s.at === 'school' && n.weekday > 0 && n.weekday < 6 && !holiday(n) ? between(n.hour, 15.7, 16.8, 0.3) : 0),
  ],
  nets: [
    4,
    (s, n) =>
      s.near === 'sea' && (s.at === 'pier' || s.at === 'village' || s.at === 'beach') ? 0.5 * between(n.hour, 7, 17) : 0,
  ],
  planting: [4, (s, n) => (s.at === 'field' && n.month >= 6 && n.month <= 8 ? 0.35 * between(n.hour, 6, 17) * noon(n) : 0)],
  harvest: [4, (s, n) => (s.at === 'field' && (n.month >= 11 || n.month === 1) ? 0.35 * between(n.hour, 6.5, 17) * noon(n) : 0)],
  hoeing: [2, (s, n) => (s.at === 'field' ? 0.3 * (between(n.hour, 5.8, 9, 0.5) + between(n.hour, 15.8, 18.4, 0.5)) : 0)],
  stove: [
    2,
    (s, n) => (s.at === 'village' && s.town > 0.06 ? 0.3 * (between(n.hour, 5.5, 8, 0.5) + between(n.hour, 16, 19, 0.5)) : 0),
  ],
  hammock: [4, (s, n) => (s.at === 'village' ? 0.32 * between(n.hour, 10.5, 16, 0.7) : 0)],
  // the ordinary day outside the big city: few, but always somebody
  sweeping: [
    1,
    (s, n) => (small(s) && s.town > 0.03 ? 0.4 * between(n.hour, 6, 10, 0.5) + 0.25 * between(n.hour, 15.5, 18.5, 0.5) : 0),
  ],
  bench: [2, (s, n) => (small(s) && s.town > 0.03 ? 0.4 * between(n.hour, 8, 20.5, 0.6) : 0)],
  stopped: [1, (s, n) => (small(s) ? 0.2 * between(n.hour, 6.5, 20) + (s.town < 0.06 ? 0.2 * between(n.hour, 16.5, 20) : 0) : 0)], // the way home from the fields
  doorway: [2, (s, n) => ((s.at === 'street' || s.at === 'market') && s.town < 0.8 ? 0.45 * between(n.hour, 7.5, 20.5) : 0)],
  homeward: [
    1,
    (s, n) =>
      (s.at === 'street' || s.at === 'village' || s.at === 'school') &&
      s.town < 0.8 &&
      s.half > 1 &&
      n.weekday > 0 &&
      n.weekday < 6 &&
      !holiday(n)
        ? 0.35 * between(n.hour, 15.4, 16.7, 0.15)
        : 0,
  ],
  stroll: [2, (s, n) => (s.at === 'beach' ? 0.45 * (between(n.hour, 6, 10) + between(n.hour, 15.5, 19)) : 0)],
  picnic: [3, (s, n) => (s.at === 'beach' ? 0.3 * between(n.hour, 9.5, 18.5) : 0)],
  massage: [3, (s, n) => (s.at === 'beach' ? 0.18 * between(n.hour, 10, 18) : 0)],
  rods: [
    2,
    (s, n) =>
      (s.at === 'beach' || s.at === 'pier') && (s.near === 'sea' || s.near === 'river')
        ? 0.3 * between(n.hour, 16.5, 20.5) + 0.12 * between(n.hour, 5.5, 8)
        : 0,
  ],
  yard: [
    1,
    (s, n) =>
      s.at === 'school' && n.weekday > 0 && n.weekday < 6 && !holiday(n)
        ? 0.7 * (between(n.hour, 7.2, 8, 0.2) + between(n.hour, 11.6, 12.8, 0.2) + between(n.hour, 14.6, 15.6, 0.2))
        : 0,
  ],
  tea: [3, (s, n) => (s.region === 'north' && s.high > 750 && s.at === 'village' ? 0.6 * between(n.hour, 6, 18) : 0)],
  weaving: [
    4,
    (s, n) => ((s.region === 'north' || s.region === 'isan') && s.at === 'village' ? 0.25 * between(n.hour, 8, 17) : 0),
  ],
  dance: [3, (s, n) => (s.at === 'temple' ? 0.35 * between(n.hour, 18, 22) * (COOL(n.month) ? 1 : 0.4) : 0)],
  drums: [2, (s, n) => (s.region === 'isan' && s.at === 'temple' && !WET(n.month) ? 0.3 * between(n.hour, 9, 18) : 0)],
  football: [
    2,
    (s, n) => (s.at === 'school' || s.at === 'village' || s.at === 'park' ? 0.45 * between(n.hour, 16.5, 18.5, 0.4) : 0),
  ],
  takraw: [2, (s, n) => (s.at === 'park' || s.at === 'site' || s.at === 'village' ? 0.25 * between(n.hour, 16.5, 19, 0.4) : 0)],
  building: [8, (s, n) => (s.at === 'site' && n.weekday > 0 ? 0.9 * between(n.hour, 8, 17, 0.3) : 0)],
  officer: [2, (s, n) => (s.at === 'junction' && s.town > 0.5 ? 0.6 * (between(n.hour, 6.5, 9) + between(n.hour, 16, 19)) : 0)],
  musician: [2, (s, n) => ((s.at === 'street' || s.at === 'market') && s.town > 0.5 ? 0.05 * between(n.hour, 17, 23) : 0)],
  birds: [2, (s, n) => (s.region === 'south' && (s.at === 'village' || s.at === 'street') ? 0.3 * between(n.hour, 6.5, 10) : 0)],
  sunning: [3, (s, n) => (s.at === 'beach' && calmHere(s, n) ? 0.8 * between(n.hour, 8.5, 18) : 0)],
  surf: [3, (s, n) => (s.at === 'beach' && s.region === 'south' && !calmHere(s, n) ? 0.6 * between(n.hour, 7, 17.5) : 0)],
  dive: [3, (s, n) => (s.at === 'pier' && s.near === 'sea' && calmHere(s, n) ? 0.4 * between(n.hour, 7, 10) : 0)],
  exercise: [1, (s, n) => (s.at === 'park' ? 0.8 * (between(n.hour, 5.5, 7.2, 0.3) + between(n.hour, 17.5, 19, 0.3)) : 0)],
};
const noon = (n) => 1 - 0.85 * between(n.hour, 11.5, 13, 0.3);
const calmHere = (s, n) => calm(s.lon ?? 100, n.month);
const DRY = new Set([
  'crossing',
  'alms',
  'chess',
  'football',
  'takraw',
  'planting',
  'harvest',
  'hoeing',
  'sweeping',
  'stroll',
  'picnic',
  'massage',
  'rods',
  'yard',
  'dance',
  'drums',
  'musician',
  'birds',
  'sunning',
  'exercise',
]);
export const scenes = Object.keys(SCENES);
/** square: [a, b], whole numbers that name the place. The choice holds for some hours and then may change. */
export function sceneOf(spot, now, square, day = 0, not = null) {
  const s = { town: 0.5, near: '', high: 0, at: 'street', region: 'central', half: 3.5, ...spot },
    fit = [];
  let none = 1;
  for (let k = 0; k < scenes.length; k++) {
    if (not?.has(scenes[k])) continue; // there is no room for it
    const [stay, how] = SCENES[scenes[k]];
    let p = how(s, now);
    if (!(p > 0)) continue;
    if (now.wx === 'storm' || (now.wx === 'rain' && DRY.has(scenes[k]))) p *= now.wx === 'storm' ? 0.05 : 0.15;
    // each has its own roll, which stays the same while it lasts: the scene appears when its hour has come and goes when it is over
    const roll = dice(k + 1, square[0], square[1], day, Math.floor(now.hour / stay));
    if (roll < p) fit.push([scenes[k], roll / p]);
    none *= 1 - p;
  }
  fit.sort((a, b) => a[1] - b[1]);
  return fit.length ? fit[0][0] : null;
}
