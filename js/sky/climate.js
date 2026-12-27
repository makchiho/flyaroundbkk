// The weather of Thailand: a pure function of place, date, hour and the shared clock (js/play/online/clock.js), so that two players side by
// side stand in the same rain. No three.js, no state: runs in workers and Node too.
//
//   climate(E, N, day, hour, sec)  -> what the air is like at a place, see the end of this file
//   stormsNear(E, N, day, hour, sec, reach)  -> the storms within reach, each with its place, size and age
//   townLight(E, N)  -> how much the lamps of towns light the sky there; towns(E, N)  -> which towns do so, and from where
//
// E, N: country metres. day: days since 1 January 2000, hour: the clock in Thailand (js/sky/almanac.js); they set the season and the time of
// day. sec: seconds of the shared clock, by which storms wander and grow.
import { dice } from '../play/online/clock.js';
import { yearAt } from './almanac.js';
const { min, max, hypot, exp, floor, sin, cos, PI } = Math;
const sat = (x) => max(0, min(1, x)),
  ss = (a, b, x) => ((x = sat((x - a) / (b - a))), x * x * (3 - 2 * x)),
  mix = (a, b, t) => a + (b - a) * t;

/** longitude and latitude of a place, to about a kilometre */
export function lonLat(E, N) {
  const e = E + 165500, // metres from the middle of the map's zone, 99 degrees east
    n = N + 1520000;
  let lat = n / 110590;
  // northings creep up away from the middle
  for (let i = 0; i < 2; i++) lat = (n - (e * e * Math.tan((lat * PI) / 180)) / 12.756e6) / 110590;
  return [99 + e / (111320 * 0.9996 * cos((lat * PI) / 180)), lat];
}

// ---- regions ----
// The backbone of the peninsula, which parts the weather of the Andaman side from that of the Gulf: [latitude, longitude]
const SPINE = [
  [5.6, 100.9],
  [6.6, 100.15],
  [7.5, 99.85],
  [8.4, 99.65],
  [8.9, 98.95],
  [9.8, 98.72],
  [10.8, 98.95],
  [12, 99.4],
];
const spine = (lat) => {
  let i = 1;
  while (i < SPINE.length - 1 && lat > SPINE[i][0]) i++;
  const [a, x] = SPINE[i - 1],
    [b, y] = SPINE[i];
  return mix(x, y, sat((lat - a) / (b - a)));
};
// Month by month, January first. wet: how likely and heavy the rain is. haze: dust, exhaust and damp. smoke: burning fields and forests.
// mist: how often fog fills the low places before dawn. pour: how much of the rain falls from single thunderstorms instead of grey skies
/* prettier-ignore */
const REGIONS = {
  north: {
    wet:   [.03, .04, .09, .24, .62, .55, .66, .86, .80, .42, .13, .05],
    haze:  [.30, .45, .60, .50, .22, .12, .10, .08, .10, .14, .18, .24],
    smoke: [.08, .45, 1.0, .75, .08, 0, 0, 0, 0, 0, 0, .03],
    mist:  [1.0, .75, .30, .12, .20, .32, .42, .48, .60, .80, .95, 1.0],
    pour:  [1, 1, 1, 1, .85, .65, .55, .55, .65, .75, .8, .9],
  },
  isan: {
    wet:   [.02, .06, .13, .28, .62, .62, .66, .84, .86, .38, .06, .02],
    haze:  [.34, .44, .50, .42, .22, .12, .10, .09, .10, .16, .22, .30],
    smoke: [.10, .30, .45, .30, .05, 0, 0, 0, 0, 0, .02, .06],
    mist:  [.85, .55, .20, .08, .15, .25, .32, .36, .45, .70, .85, .95],
    pour:  [1, 1, 1, 1, .85, .7, .65, .6, .65, .75, .8, .9],
  },
  central: {
    wet:   [.03, .08, .13, .24, .60, .52, .56, .66, .92, .70, .16, .04],
    haze:  [.52, .52, .42, .36, .22, .16, .13, .13, .14, .22, .36, .46],
    smoke: [.05, .08, .08, .05, 0, 0, 0, 0, 0, 0, 0, .04],
    mist:  [.45, .30, .08, .02, .02, .02, .03, .04, .08, .22, .35, .45],
    pour:  [1, 1, 1, 1, .9, .8, .75, .7, .7, .75, .8, .9],
  },
  east: {
    wet:   [.10, .14, .22, .36, .80, .95, .97, .97, .92, .62, .16, .06],
    haze:  [.40, .40, .36, .30, .20, .16, .14, .14, .16, .20, .30, .38],
    smoke: [.02, .03, .03, .02, 0, 0, 0, 0, 0, 0, 0, .01],
    mist:  [.40, .32, .22, .16, .18, .22, .25, .25, .26, .30, .32, .38],
    pour:  [1, 1, 1, .9, .6, .45, .4, .4, .5, .7, .9, 1],
  },
  andaman: {
    wet:   [.12, .10, .22, .50, .88, .82, .84, .88, .98, .90, .52, .22],
    haze:  [.20, .24, .28, .28, .24, .22, .20, .20, .18, .18, .18, .20],
    smoke: [0, 0, 0, 0, 0, 0, 0, .02, .05, .03, 0, 0],
    mist:  [.35, .35, .35, .32, .32, .32, .32, .32, .34, .36, .36, .36],
    pour:  [1, 1, 1, .9, .55, .45, .45, .45, .5, .6, .8, .9],
  },
  gulf: {
    wet:   [.50, .22, .16, .22, .38, .30, .32, .38, .45, .78, .98, .88],
    haze:  [.18, .22, .26, .28, .24, .22, .22, .22, .20, .18, .18, .18],
    smoke: [0, 0, 0, 0, 0, 0, 0, .02, .05, .03, 0, 0],
    mist:  [.40, .42, .42, .36, .36, .38, .38, .38, .38, .38, .36, .36],
    pour:  [.4, .7, .9, 1, .95, .95, .95, .95, .9, .6, .35, .3],
  },
};
const KEYS = ['wet', 'haze', 'smoke', 'mist', 'pour'],
  NAMES = Object.keys(REGIONS);
// the share of each region in a place
function shares(lon, lat) {
  const south = 1 - ss(11.2, 12.4, lat),
    west = ss(0.22, -0.22, lon - spine(lat)),
    north = ss(16.2, 17.6, lat) * (1 - ss(101.0, 101.9, lon)),
    isan = ss(13.9, 14.6, lat) * ss(101.0, 101.9, lon),
    east = (1 - ss(13.1, 13.9, lat)) * ss(101.3, 102.1, lon) * (1 - south),
    rest = 1 - south;
  return [
    rest * north,
    rest * isan * (1 - north),
    rest * (1 - north) * (1 - isan) * (1 - east),
    rest * east,
    south * west,
    south * (1 - west),
  ];
}
const month = (list, m) => {
  const i = floor(m),
    t = m - i;
  return mix(list[(i + 12) % 12], list[(i + 13) % 12], t * t * (3 - 2 * t));
};
let memo = new Map();
// the season of a place: the figures above, blended
function season(E, N, day) {
  const key = (floor(E / 2000) + 5000) * 1e4 + floor(N / 2000) + 5000 + day * 1e9,
    had = memo.get(key);
  if (had) return had;
  const [lon, lat] = lonLat(E, N),
    w = shares(lon, lat),
    m = yearAt(day) * 12 - 0.5, // the figures stand for the middle of a month
    o = { lon, lat, m, south: w[4] + w[5], andaman: w[4], gulf: w[5], central: w[2], north: w[0], isan: w[1], east: w[3] };
  for (const k of KEYS) o[k] = NAMES.reduce((s, r, i) => s + (w[i] && w[i] * month(REGIONS[r][k], m)), 0);
  if (memo.size > 400) memo = new Map();
  memo.set(key, o);
  return o;
}

// ---- chance ----
// a soft field of chance over the country and through time, 0..1, evenly spread; the same for everybody
function field(seed, x, y, t) {
  const i = floor(x),
    j = floor(y),
    k = floor(t),
    f = x - i,
    g = y - j,
    h = t - k,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    w = h * h * (3 - 2 * h);
  let s = 0;
  for (let q = 0; q < 8; q++) {
    const a = q & 1,
      b = (q >> 1) & 1,
      c = q >> 2;
    s += dice(seed, i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return ss(0.12, 0.88, s); // the middle comes up too often in a mean of eight
}

// ---- storms ----
// The country is cut into squares; in each, one storm after another is born, wanders with the wind of the upper air, rains out and dies.
const SQUARE = 27000,
  LIFE = 2700; // seconds from the first tower to the last shred
// how strongly the hour drives storms: over land the afternoon and evening, off the coasts the end of the night as well
const driven = (h, sea) => {
  const land = ss(12.2, 15.6, h) * (1 - ss(20.5, 24, h)) + 0.55 * (1 - ss(0, 2.5, h)),
    off = 0.55 * (1 - ss(7, 10, h)) + 0.55 * ss(20, 23, h);
  return 0.1 + 0.9 * max(land, sea * max(0.5, off));
};
// the wind that carries storms, metres a second east and north
function steering(m) {
  const wet = ss(3.6, 5, m) * (1 - ss(9, 10.3, m)), // May to October: from the south-west
    cold = 1 - ss(1.2, 2.6, m) + ss(9.4, 10.8, m); // November to February: from the north-east
  return [1.5 + 8.5 * wet - 9.5 * cold, 2.5 + 4 * wet - 6.5 * cold];
}
/** [{ E, N, r (radius of the rain, m), top (m above the sea), grown (how far the tower is up), rain, anvil, bolts (strokes a minute), lean,
 *  id, k, dist }], nearest first */
export function stormsNear(E, N, day, hour, sec, reach = 90000) {
  const out = [],
    a = floor((E - reach) / SQUARE),
    b = floor((E + reach) / SQUARE),
    c = floor((N - reach) / SQUARE),
    d = floor((N + reach) / SQUARE);
  for (let i = a; i <= b; i++)
    for (let j = c; j <= d; j++) {
      const t = sec / LIFE + dice(11, i, j),
        k = floor(t),
        x = t - k,
        chance = dice(12, i, j, k),
        P = [(i + 0.5) * SQUARE, (j + 0.5) * SQUARE],
        S = season(...P, day);
      if (chance > 1.15 * S.wet + 0.1) continue; // no hour would bring it
      const swing = field(21, P[0] / 3.6e5, P[1] / 3.6e5, day / 1.9 + hour / 45.6), // some days are dry and some are wild
        p = S.wet ** 0.75 * (0.25 + 1.15 * swing) * driven(hour, max(S.andaman, S.gulf, 0.7 * S.east)) * mix(0.62, 1, S.pour),
        alive = ss(chance, chance + 0.22, p);
      if (alive <= 0) continue;
      const [we, wn] = steering(S.m),
        run = (x - 0.5) * LIFE * 1.25,
        big = dice(13, i, j, k) ** 1.4,
        q = {
          E: P[0] + (dice(14, i, j, k) - 0.5) * SQUARE * 0.9 + we * run,
          N: P[1] + (dice(15, i, j, k) - 0.5) * SQUARE * 0.9 + wn * run,
        };
      q.dist = hypot(q.E - E, q.N - N);
      if (q.dist > reach) continue;
      const up = ss(0, 0.3, x),
        gone = 1 - ss(0.78, 1, x);
      q.r = (3400 + 5200 * big) * (0.7 + 0.3 * up);
      q.grown = alive * up * gone;
      q.top = mix(3500, 9800 + 6800 * big, up) * mix(0.75, 1, alive);
      q.rain = alive * ss(0.2, 0.36, x) * (1 - ss(0.66, 0.92, x)) * (0.62 + 0.38 * big);
      q.anvil = ss(0.32, 0.6, x) * ss(0.2, 0.7, big) * alive;
      q.bolts = 14 * q.rain * mix(0.25, 1, S.pour) * (0.4 + big);
      q.lean = [we / 8, wn / 8];
      q.id = dice(16, i, j, k);
      q.k = [i, j, k];
      out.push(q);
    }
  return out.sort((p, q) => p.dist - q.dist);
}

/** The same weather cleared up by k, 0..1: clear air, large clouds, no storm nearer than the horizon. For first visits, see welcome.js */
export function clearUp(air, k) {
  const FAIR = {
      cover: 0,
      sheet: 0,
      rain: 0,
      haze: 0.05,
      smoke: 0,
      mist: 0,
      ahead: 0,
      gust: 0.3,
      high: 0.1,
      cirrus: 0.45,
      cu: 0.6,
    },
    out = { ...air };
  for (const f in FAIR) out[f] = mix(air[f], FAIR[f], k);
  out.storms = air.storms.map((q) => {
    const s = 1 - k * (1 - ss(26000, 36000, q.dist));
    return { ...q, grown: q.grown * s, rain: q.rain * s, bolts: q.bolts * s, anvil: q.anvil * s };
  });
  return out;
}

/** Low mist on ponds and slow rivers, 0..1: calm clear mornings of the cool season north of the Gulf, thickest at a quarter to six to a
 *  quarter to seven, gone by eight. Cloud, rain and wind are left to whoever asks (mist.js) */
export function lowMist(lat, day, hour, lon = 0) {
  const { m } = season(0, 0, day),
    // Cheow Lan lake lies in its ring of rain forest under mist at almost every dawn of the year
    lake = ss(8.85, 8.92, lat) * (1 - ss(9.22, 9.3, lat)) * ss(98.5, 98.56, lon) * (1 - ss(98.84, 98.9, lon));
  return max(
    0.65 * lake * ss(3.5, 5.6, hour) * (1 - ss(7, 8.4, hour)),
    ss(13.9, 14.9, lat) * max(ss(9.4, 10, m), 1 - ss(1.3, 1.9, m)) * ss(3.5, 5.6, hour) * (1 - ss(6.8, 8, hour)),
  );
}

// ---- towns ----
// Longitude, latitude and thousands of people of the towns whose lamps light the sky. Bangkok counts as several, for it is wide.
/* prettier-ignore */
const TOWNS = [
  [100.53, 13.75, 3400], [100.42, 13.72, 1300], [100.62, 13.88, 1700], [100.60, 13.62, 1300], [100.52, 13.87, 900], [100.70, 13.75, 700], [100.27, 13.65, 420],
  [100.62, 14.03, 520], [100.93, 13.18, 420], [100.89, 12.93, 420], [101.28, 12.69, 210], [100.98, 13.38, 230], [101.07, 13.69, 110], [100.56, 14.35, 140],
  [100.06, 13.82, 160], [99.82, 13.54, 90], [100.00, 13.41, 60], [99.53, 14.02, 90], [99.95, 13.10, 50], [99.95, 12.57, 90], [99.80, 11.81, 45], [100.92, 14.53, 110],
  [100.62, 14.80, 90], [100.12, 14.47, 60], [102.10, 14.97, 420], [102.83, 16.44, 380], [102.79, 17.41, 330], [104.86, 15.24, 230], [103.65, 16.05, 95],
  [103.10, 14.99, 75], [103.49, 14.88, 60], [104.33, 15.11, 60], [104.15, 17.16, 95], [104.78, 17.40, 55], [102.75, 17.88, 90], [101.73, 17.49, 45],
  [103.30, 16.18, 80], [103.50, 16.43, 60], [102.03, 15.80, 70], [104.72, 16.54, 60], [104.15, 15.79, 40], [98.99, 18.79, 620], [99.83, 19.91, 150], [99.50, 18.29, 130],
  [100.27, 16.82, 210], [100.13, 15.70, 150], [99.13, 16.88, 60], [98.57, 16.72, 90], [99.52, 16.48, 60], [100.35, 16.44, 50], [100.09, 17.62, 50],
  [100.77, 18.78, 60], [99.90, 19.17, 50], [100.14, 18.14, 45], [99.01, 18.58, 60], [97.97, 19.30, 25], [99.88, 20.43, 40], [101.16, 16.42, 50], [99.82, 17.01, 35],
  [98.39, 7.89, 260], [98.30, 7.90, 90], [100.47, 7.01, 360], [100.60, 7.20, 90], [99.33, 9.14, 170], [100.03, 9.53, 90], [100.00, 9.72, 20], [99.96, 8.43, 160],
  [98.91, 8.07, 85], [99.61, 7.56, 80], [100.07, 7.62, 60], [98.53, 8.45, 25], [98.64, 9.96, 40], [99.18, 10.49, 60], [100.07, 6.62, 45], [101.25, 6.87, 70],
  [101.28, 6.54, 80], [101.82, 6.42, 60], [101.96, 6.02, 60], [102.10, 12.61, 60], [102.52, 12.24, 25], [101.37, 14.05, 40], [102.07, 13.81, 35],
  // over the border
  [102.61, 17.97, 780], [104.75, 16.55, 90], [102.50, 13.65, 90], [100.42, 5.30, 900], [96.16, 16.84, 4800], [97.63, 16.48, 250],
].map(([lon, lat, k]) => {
  const c = cos((lat * PI) / 180);
  return { E: (lon - 99) * 111320 * 0.9996 * c - 165500, N: lat * 110590 - 1520000, k };
});
/** the towns that light the sky of a place, brightest first: { E, N, k (thousands of people), d (metres), glow } */
export const towns = (E, N, most = 6) =>
  TOWNS.map((t) => {
    const d = hypot(t.E - E, t.N - N),
      own = 900 * Math.sqrt(t.k); // how far its streets reach, metres: 2.5 km for 8000 people, 52 km for all of Yangon
    return { ...t, d, own, glow: (t.k / 1700) ** 0.75 / (1 + (d / (6500 + own * 0.25)) ** 2) ** 1.2 };
  })
    .filter((t) => t.glow > 0.0004)
    .sort((a, b) => b.glow - a.glow)
    .slice(0, most);
/** 0 in the dark of the hills .. 1 in the middle of Bangkok */
export const townLight = (E, N) => {
  const s = towns(E, N, 12).reduce((n, t) => n + t.glow, 0);
  return min(1, 1.12 * s ** 0.8);
};

// ---- the air at a place ----
/** All 0..1 unless said otherwise:
 *  cover   how closed the ceiling of rain cloud is overhead    sheet  the part of it that is everywhere, not the skirts of one storm
 *  rain    how hard it rains here
 *  haze    dust, damp and exhaust in the air                 smoke   the brown part of it
 *  cu, cirrus, high   heaps of fair weather, ice cloud, a broken deck at 4 km
 *  mist    fog in the low places                             hill    cloud that hangs on the mountains
 *  heat    how hot the ground is: shimmer over asphalt       sea     salt haze
 *  wind    [east, north] metres a second                     gust    how much it swings
 *  ahead   how near the front of a storm is: 1 at its edge   storms  stormsNear, those within reach */
export function climate(E, N, day, hour, sec) {
  const S = season(E, N, day),
    { m } = S,
    t = day + hour / 24,
    x = E / 1000,
    y = N / 1000,
    sun = max(0, sin(((hour - 6.3) / 12) * PI)),
    monsoon = max(ss(4.2, 5.2, m) * (1 - ss(8.6, 10, m)) * (1 - S.gulf), S.gulf * (ss(9, 9.9, m) + (1 - ss(-0.2, 1, m)))),
    // a grey day: the sheet of cloud of the monsoon, hundreds of kilometres wide, that passes in a day or two
    pulse = field(31, x / 420, y / 420, t / 1.6),
    grey = ss(1.02 - 0.62 * S.wet, 1.3 - 0.62 * S.wet, pulse) * monsoon * (1 - 0.45 * S.pour),
    band = field(32, x / 60 + sec / 9000, y / 60, sec / 5200), // it rains out of it in belts
    storms = stormsNear(E, N, day, hour, sec);
  const sheet = grey * (0.62 + 0.3 * ss(0.3, 0.7, band)),
    [se, sn] = steering(m);
  let rain = grey * ss(0.45, 0.9, band) * 0.42,
    cover = sheet,
    ahead = 0,
    we = se * 0.42,
    wn = sn * 0.42;
  // near the ground the wind drops at night, and in the plains before the rains a warm one blows from the Gulf
  const kite = S.central * ss(1.6, 2.4, m) * (1 - ss(4.2, 5, m)),
    calm = mix(1, 0.3, (1 - sun) * (1 - 0.7 * S.south));
  we = mix(we, 0.6, kite) * calm;
  wn = mix(wn, 4.2, kite) * calm;
  for (const q of storms) {
    if (q.dist > 30000) break;
    const edge = q.dist - q.r,
      in_ = 1 - ss(-700, 250, edge);
    rain = max(rain, in_ * q.rain * mix(0.8, 1, ss(0, -3500, edge)));
    cover = max(cover, (1 - ss(1500, 6500, edge)) * ss(0.25, 0.8, q.grown) * mix(0.9, 1, q.rain));
    // the cool air that falls with the rain rushes out ahead of it
    const out = q.rain * ss(-2500, 200, edge) * (1 - ss(1200, 4200, edge));
    ahead = max(ahead, out);
    const s = (out * 11) / max(q.dist, 1);
    we += (E - q.E) * s;
    wn += (N - q.N) * s;
  }
  // haze: thickest in the morning calm, washed out by rain; smoke comes and goes in waves of days
  const wave = field(33, x / 260, y / 260, t / 2.6),
    dry = 1 - ss(0.25, 0.8, grey),
    smoke = S.smoke * (0.3 + 0.9 * wave),
    haze = sat(
      max(S.haze * (0.45 + 0.8 * field(34, x / 200, y / 200, t / 2.1)) * mix(0.75, 1, ss(12, 7, hour)), smoke) * dry +
        0.55 * rain,
    ),
    // fog needs a clear night, still air and damp ground; it is thickest at sunrise and gone by ten
    night =
      ss(1.5, 5.4, hour) * (1 - ss(7.6, 9.9, hour)) +
      0.35 * ss(23, 24, hour) +
      0.35 * (1 - ss(0, 1.5, hour)) * (hour < 1.5 ? 1 : 0),
    // over the mangroves at the head of Phang Nga bay thin fog lies at almost every dawn, until the sun stands clear of the hills of Krabi
    creeks = ss(18, 9, Math.hypot(x + 224, y + 609)) * ss(3.5, 5.6, hour) * (1 - ss(7.1, 8.6, hour)),
    // most mornings it is thin; on one in three the air stands still, and then it takes the houses on the far bank
    still = field(35, x / 150, y / 150, day / 1.3),
    city = ss(42, 18, Math.hypot(x, y)), // Bangkok is too warm and too dry for that
    mist =
      max(
        sat(S.mist * night * (1 - 0.8 * cover) * (0.45 + 0.35 * still + (1.2 - 0.9 * city) * ss(0.5, 0.72, still))),
        0.4 * creeks * (1 - 0.6 * cover),
      ) *
      (1 - ss(0.1, 0.4, rain)),
    hill = sat(ss(0.25, 0.75, S.wet) * (0.55 + 0.45 * pulse) + 0.7 * grey + 0.5 * cover - 0.35 * (1 - S.wet));
  return {
    cover: sat(cover),
    sheet: sat(sheet),
    rain: sat(rain),
    haze,
    smoke: sat(smoke * dry),
    sea: sat(0.35 + 0.4 * hypot(we, wn) * 0.12),
    cu: sat(
      (0.12 + 0.75 * S.wet) *
        (0.35 + 0.65 * ss(9, 14, hour) * (1 - ss(17, 20.5, hour))) *
        (0.6 + 0.7 * field(36, x / 180, y / 180, t / 0.9)),
    ),
    cirrus: sat(0.15 + 0.85 * field(37, x / 500, y / 500, t / 1.1)),
    high: sat(ss(0.35, 0.95, field(38, x / 300, y / 300, t / 0.8)) * mix(0.6, 1, S.wet)),
    mist,
    hill: hill * (1 - 0.7 * mist),
    heat:
      sat(ss(9.5, 13, hour) * (1 - ss(16, 18, hour)) * (1 - cover) * (0.35 + 0.65 * ss(0.8, 2.5, m) * (1 - ss(4.5, 6, m)))) *
      (1 - ss(0, 0.05, rain)),
    wind: [we, wn],
    gust: sat(0.25 + 0.75 * ahead + 0.4 * rain + 0.25 * sun),
    ahead: sat(ahead),
    storms,
    steer: [se / 1e3, -sn / 1e3], // how the clouds go, km a second east and south
    season: S,
  };
}
