// What a place sounds like: a pure function of what is around, the hour, the weather and the season. Knows nothing of Web Audio.
//   ambience(w) -> { beds: { name: 0..1 }, calls: { name: calls an hour from one square of ground }, lid: how much the ears are closed }
//   due(name, spec, t, E, N) -> the calls that begin just now round a point of the country, the same for every player
// w: near = shares of the ground within some 200 m { forest, shrub, grass, crop, paddy, town, bare, sand, water, marsh, mangrove, orchard, rock },
//   trees 0..1 (in towns too), town 0..1 density, road 0..1 how loud the nearest roads are, region, hour, weekday, month, rain, wet, wind 0..1,
//   up = height of the ear above the ground, high = of the ground above the sea, sea = metres to the open sea, stream, fall, still = metres
//   to running water, a waterfall, a canal or lake, roof = under a roof 0..1 (cover: which, see roofs.js), park = in a large park of a town, under = head under water, speed = m/s through the air
import { dice } from '../play/online/clock.js';
import { rainOn } from './roofs.js';
const { exp, max, min, floor, hypot, PI, cos } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x));
// 1 at the middle hour, 0 at so many hours before and after; the day is round
const about = (h, mid, wide) => {
  const d = ((h - mid + 36) % 24) - 12;
  return Math.abs(d) >= wide ? 0 : 0.5 + 0.5 * cos((PI * d) / wide);
};
const from = (h, a, b, soft = 0.6) => {
  const d = (((h - a) % 24) + 24) % 24,
    len = (((b - a) % 24) + 24) % 24;
  return ss(0, soft, d) * ss(len + soft, len, d);
};
// north, isan, central, east, west, south: roughly along the watersheds, in country metres
export function region(E, N) {
  if (N < -335000) return 'south';
  if (N > 385000 && E < 90000) return 'north';
  if (E > 105000 && N > 20000) return 'isan';
  if (E > 60000 && N > 120000) return 'isan';
  if (E > 25000 && N < 20000) return 'east';
  if (E < -75000 && N < 250000) return 'west';
  return 'central';
}
// 0..1 how wet and how hot the month is there; on the gulf side of the south the rain comes at the end of the year
export function season(month, where) {
  const wet = where === 'south' ? max(about(month * 2, 21, 7), 0.6 * about(month * 2, 16, 9)) : from(month * 2, 9.5, 20.5, 2);
  return { wet, hot: about(month * 2, 8, 6), cool: about(month * 2, 0.6, 4.5) };
}
// what is heard from the houses of a town, wherever chance puts it
export const HOUSES = /^(tv|fry|aircon|wok|mortar|vendor|broom|gecko\.house|crowd\.school)/;
// Rows of rubber, oil palm and coconut are orchards to the ear, rubber half a forest. Where nobody knows yet what grows there it is open
// country, for that is what most of it is; silence would be the one thing it is not.
function known(near, town) {
  const n = { ...near },
    { rubber = 0, oilpalm = 0, coconut = 0, none = 0 } = near,
    open = none > 0.5 ? none * (1 - 0.8 * town) : 0;
  n.orchard = (n.orchard || 0) + rubber + oilpalm + coconut;
  n.forest = (n.forest || 0) + 0.5 * rubber;
  for (const [k, q] of [
    ['crop', 0.4],
    ['grass', 0.25],
    ['shrub', 0.35],
  ])
    n[k] = (n[k] || 0) + q * open;
  return n;
}
/* prettier-ignore */
export function ambience(w) {
  const { hour: h, near: seen = {}, trees = 0, town = 0, road = 0, rain = 0, wet = 0, wind = 0.25, up = 2, high = 0, sea = 1e9, roof = 0, park = 0, mist = 0, court = 0, region: where = 'central', weekday = 3, month = 5 } = w,
    s = season(month, where),
    n = known(seen, town),
    low = exp(-max(0, up - 2) / 45), // how close to the ground, for small things
    mid = exp(-max(0, up - 2) / 220), // for the noise of a town
    dry = 1 - ss(0.08, 0.55, rain),
    night = from(h, 18.6, 5.4, 0.7), day = 1 - night,
    dawn = about(h, 6, 1.5), noon = from(h, 10, 15, 1.6), dusk = about(h, 18.35, 0.85),
    forest = (n.forest || 0) + 0.7 * (n.mangrove || 0) + 0.3 * (n.orchard || 0) + 0.25 * (n.shrub || 0),
    fields = (n.paddy || 0) + 0.7 * (n.crop || 0) + 0.8 * (n.marsh || 0) + 0.5 * (n.grass || 0),
    green = min(1, forest + fields + trees),
    leafy = min(1, forest + trees),
    village = town * (1 - ss(0.35, 0.75, town)) * 3, // houses with a garden between them
    city = ss(0.3, 0.8, town),
    busy = traffic(h),
    fair = 1 - 0.6 * roof,
    quiet = 0.35 + 0.65 * from(h, 5.5, 23, 1.5),
    // on the high mountains it is cool: no cicadas, few crickets, and none of the birds of the plain
    cool = w.wild ? 1 : ss(1300, 1900, high),
    // in the last hour of the night even the crickets thin out
    small = about(h, 4.9, 1.1);
  const surf = exp(-max(0, sea - 20) / 420) * (0.55 + 0.45 * wind) * exp(-up / 260);
  const beds = {
    // traffic
    // it comes over the roofs everywhere, and it is twice as loud where a street is near
    'city.wash': cl(1.1 * city * busy + 0.25 * village * busy) * (0.35 + 0.65 * mid) * exp(-up / 1500) * (0.5 + 0.5 * ss(0, 0.3, road)) * (1 - 0.4 * park),
    // a village has no murmur of its own, and the hills none at all
    'city.far': cl(town * 1.3 * ss(0.1, 0.5, town) + 0.02) * (0.4 + 0.6 * busy) * ss(3, 40, up + 40 * (1 - city)) * exp(-up / 3500),
    'road.tyres': cl(road) * busy * mid * (1 - 0.35 * wet),
    'road.wet': cl(road) * busy * wet * low,
    // all the birds that are too far away or too many to tell apart, and the insects of the forest that never stop
    'chorus.forest': ss(0.15, 0.7, forest) * cl(1.15 * dawn + 0.3 * day + 0.5 * about(h, 17.6, 1.2)) * dry * exp(-up / 160) * fair,
    'chorus.village': cl(0.35 * village + 0.7 * fields + 0.6 * trees * (1 - 0.6 * city) + 0.5 * (n.orchard || 0)) * (1 - 0.7 * ss(0.3, 0.8, forest)) * cl(1.1 * dawn + 0.22 * day + 0.4 * about(h, 17.8, 1)) * dry * exp(-up / 120) * fair,
    'insect.forest': ss(0.2, 0.8, forest) * (0.4 + 0.6 * max(night, dawn)) * (1 - 0.7 * rain) * exp(-up / 70) * fair,
    // insects and frogs. Cicadas belong to the hot months and the heat of the day, and once more to the last light
    'cicada.noon': leafy * (1 - 0.65 * ss(0.4, 1, forest)) * (0.12 + 0.88 * s.hot) * cl(noon + 0.8 * dusk) * dry * low * fair,
    'cicada.forest': ss(0.25, 0.8, forest) * (0.4 + 0.6 * s.hot) * cl(0.55 * noon + 0.2 * day + 1.1 * dusk) * dry * exp(-up / 90) * fair,
    cricket: cl(0.25 * leafy + 0.9 * green) * night * (1 - 0.8 * ss(0.15, 0.6, rain)) * low * fair * (1 - 0.35 * city) * (1 - 0.5 * small) * (1 - 0.6 * cool),
    'frog.paddy': cl(1.2 * (n.paddy || 0) + (n.marsh || 0) + 0.12 * green) * (0.12 + 0.88 * max(s.wet, wet)) * cl(night + 0.25 * wet) * (1 - 0.4 * rain) * low * fair,
    'frog.bull': cl(green * 1.1) * ss(0.35, 0.95, wet) * cl(night + 0.35) * (1 - 0.45 * rain) * low * fair,
    // wind
    'wind.leaves': leafy * ss(0.1, 0.9, wind) * exp(-up / 60) * fair,
    'wind.palm': cl(1.6 * (n.sand || 0) + (where === 'south' ? 0.7 : 0.25) * (n.orchard || 0)) * ss(0.12, 0.8, wind) * low * fair,
    'wind.high': cl(ss(500, 1700, high) * (1 - 0.75 * forest) + 0.8 * ss(25, 260, up)) * (0.25 + 0.75 * wind) * fair,
    'wind.low': cl(0.03 + 0.95 * wind ** 1.3) * (0.35 + 0.65 * ss(5, 120, up + 60 * (n.water || 0) + 40 * fields)) * (1 - 0.7 * roof),
    // water
    'sea.far': surf, 'sea.swell': surf,
    'water.stream': near(w.stream, 7, 90) * low, 'water.fall': near(w.fall, 18, 900) * exp(-up / 300),
    'water.lap': near(w.still, 6, 60) * low * (0.6 + 0.4 * wind),
    // rain: everywhere in the air; what one hears of the drops is what they land on
    'rain.air': rain ** 0.7 * (0.55 + 0.45 * low) * (1 - 0.55 * roof),
    'rain.drops': rain * exp(-up / 22) * (1 - 0.6 * leafy) * (1 - 0.8 * roof),
    'rain.splash': (0.95 * rain ** 0.6 + 0.2 * max(wet - rain, 0)) * exp(-up / 14) * (1 - 0.7 * forest) * (1 - 0.8 * roof),
    'rain.leaves': rain ** 0.7 * leafy * exp(-up / 40) * (1 - 0.7 * roof),
    ...rainOn(rain, wet, w.cover ?? { over: roof ? 'tin' : null }),
    'water.under': 0, 'reef.crackle': 0,
  };
  const calls = {
    // birds
    'bird.koel': cl(leafy * 1.2) * (0.25 + 0.75 * s.hot) * (1.6 * dawn + 0.3 * day + 0.5 * about(h, 17.5, 1.5) + 0.12 * about(h, 4.4, 1)) * 44,
    'bird.bulbul': cl(leafy * 1.4) * (1.5 * dawn + 0.45 * day) * 90, 'bird.myna': cl(town + fields * 0.5) * (dawn + 0.5 * day + about(h, 18, 0.8)) * 120,
    'bird.sparrow': town * (1.2 * dawn + 0.5 * day) * 170, 'bird.dove': cl(village + 0.4 * fields + 0.3 * city * trees) * (1.1 * dawn + 0.5 * day) * 60,
    'bird.spotted': cl(fields + village * 0.6 + trees * 0.4) * (dawn + 0.5 * day) * 46, 'bird.barbet': cl(leafy) * (1 - 0.5 * forest) * day * (0.4 + 0.6 * noon) * 24,
    'bird.hill': ss(0.3, 0.8, forest) * (dawn + 0.6 * day) * 40, 'bird.forest': ss(0.2, 0.7, forest) * (1.6 * dawn + 0.6 * day) * 100,
    'bird.hornbill': ss(0.75, 1, forest) * day * (where === 'west' || where === 'south' || where === 'central' ? 9 : 4),
    gibbon: ss(0.8, 1, forest) * about(h, 7.4, 1.7) * (where === 'isan' ? 3 : 11), 'cicada.dusk': ss(0.5, 0.9, forest) * about(h, 18.45, 0.55) * 130,
    'bird.nightjar': cl(fields + 0.6 * forest) * night * (1 - city) * 26, 'bird.owl': cl(leafy + 0.3 * fields) * night * 30,
    'bird.rooster': cl(village + 0.25 * fields) * (2.2 * about(h, 5.2, 1.6) + 0.35 * day) * 42, 'bird.hen': village * day * 20, 'bird.duck': cl((n.paddy || 0) + 0.3 * village) * day * 14,
    // whatever lives on walls and under roofs
    'gecko.tokay': cl(village + 0.5 * leafy * (1 - forest) + 0.7 * forest + 0.15 * city * trees) * night * 16, 'gecko.house': cl(town * 1.3) * night * 46, 'frog.tree': cl(green) * night * max(wet, 0.4 * s.wet) * 60,
    'dog.bark': cl(town * 1.2) * (0.45 + 0.7 * night) * 20, 'dog.howl': cl(village + 0.4 * city) * about(h, 1.5, 3.5) * 6, buffalo: cl(fields) * (where === 'isan' || where === 'north' || where === 'south' ? 1 : 0.5) * day * 5, cow: cl(fields) * day * 6,
    // streets
    'horn.far': city * busy * 26 * cl(8 * road), // (people here seldom hoot, and on an island without a road nobody)
     'vendor.truck': village * from(h, 7, 17) * 6 + city * from(h, 8, 17) * 2.5, 'vendor.call': cl(town) * from(h, 6.5, 19) * 9,
    'hand.bell': cl(town) * from(h, 12.5, 17) * 5, 'bamboo.clack': cl(town) * from(h, 19, 23) * 5, broom: cl(village + 0.5 * city) * about(h, 6.4, 1.2) * 40, 'wok.clank': city * from(h, 16.5, 22) * 26 + city * about(h, 12, 1) * 20,
    mortar: cl(town) * cl(about(h, 11.7, 1.8) + about(h, 18, 1.8)) * (where === 'isan' ? 32 : 14), 'talk.woman': cl(town * 1.2) * day * 70, 'talk.man': cl(town * 1.2) * (day + 0.3 * from(h, 18, 22)) * 60, 'laugh.woman': city * from(h, 16, 22) * 16,
    // these go on for a while where they are: a television behind a shutter, a wok, an air conditioner, a schoolyard, an evening service
    tv: cl(town * 1.2) * from(h, 6, 23) * (0.5 + 0.5 * about(h, 19.8, 2.5)) * 26, fry: city * cl(from(h, 16.5, 22) + about(h, 11.8, 1.6) + 0.6 * about(h, 6.8, 1.2)) * 20, aircon: city * 26,
    'crowd.school': (weekday > 0 && weekday < 6 ? 1 : 0) * cl(town * 1.4) * max(about(h, 7.75, 0.35), about(h, 12.2, 0.6), 0.8 * about(h, 15.6, 0.4)) * 7,
    'temple.chant': cl(town * 1.6) * max(about(h, 17.8, 0.75), 0.8 * about(h, 4.8, 0.7)) * 4.5, 'temple.chimes': cl(town * 1.4) * 2.5 * ss(0.12, 0.6, wind),
    'temple.bell': cl(town * 1.6) * max(about(h, 4.2, 0.35), about(h, 17.4, 0.4)) * 22, 'temple.drum': cl(town * 1.6) * max(about(h, 11, 0.25), about(h, 18.6, 0.25), 0.9 * about(h, 5.6, 0.3)) * 16, 'temple.gong': cl(town * 1.6) * about(h, 17.6, 0.5) * 6,
    // far away over the land and the water
    'horn.train': cl(town + fields * 0.6) * (0.35 * day + night) * 1.6, 'horn.boat': near(w.still, 60, 900) * from(h, 6, 20) * 3 + exp(-sea / 900) * day * 2,
    'sea.wave': 0, bamboo: cl(forest * 0.6 + village * 0.3) * ss(0.2, 0.8, wind) * 40, drip: cl(roof + 0.7 * leafy) * cl(wet * 1.2) * (1 - rain) * 90, 'monkey.chatter': ss(0.6, 1, forest) * day * 9,
  };
  const live = min(1, low * 1.3) * (1 - 0.75 * ss(0.15, 0.7, rain));
  for (const k in calls) calls[k] = max(0, calls[k]) * (FAR.has(k) ? mid : live) * (k.startsWith('bird') || k === 'gibbon' ? dry : 1);
  for (const k of PLAIN) calls[k] *= 1 - 0.95 * cool;
  calls['bird.bulbul'] *= 1 - 0.6 * cool;
  for (const k of ['cicada.noon', 'cicada.forest', 'cricket', 'insect.forest']) beds[k] *= 1 - 0.7 * mist;
  for (const k of ['cicada.noon', 'cicada.forest']) beds[k] *= 1 - cool;
  // in the mist birds call seldom and nothing is heard from far, but the trees drip
  for (const k in calls) if (k.startsWith('bird') || FAR.has(k)) calls[k] *= 1 - 0.65 * mist;
  beds['chorus.forest'] *= 1 - 0.6 * mist;
  beds['chorus.village'] *= (1 - 0.6 * mist) * (1 - 0.8 * cool);
  calls.drip = max(calls.drip, 26 * mist * cl(1.6 * leafy) * low);
  // a court that asks for silence: P.sound('still', ...)
  for (const k of ['city.wash', 'city.far', 'road.tyres', 'chorus.village']) beds[k] *= 1 - 0.6 * court;
  if (court) for (const k in calls) if (HOUSES.test(k) || k === 'horn.far') calls[k] *= 1 - 0.9 * court;
  // in a park nobody fries, and no shutter stands open
  if (park) for (const k in calls) if (HOUSES.test(k)) calls[k] *= 1 - 0.9 * park;
  // under water nothing of it is left but the water itself
  if (w.under) { for (const k in beds) beds[k] *= 0.12; for (const k in calls) calls[k] = 0; beds['water.under'] = 1; beds['reef.crackle'] = w.salt ? 1 : 0; }
  // people sleep, and so do most of their noises
  beds['city.wash'] *= 0.55 + 0.45 * quiet;
  // the trees that swell and stop (fields.js): in the heat, loudest in the last light, fewer in the night
  const cicadas = cl(ss(0.15, 0.7, forest) * (0.45 + 0.55 * s.hot) * cl(0.6 * noon + 0.25 * day + 1.1 * dusk + 0.4 * night) * dry * low * fair) * (1 - cool) * (1 - 0.7 * mist);
  // how far the quiet itself is to be heard, and the ear not to reach for more: in the wild, in mist and at the end of the night, in a court
  const calm = max((1 - ss(0.05, 0.35, town)) * max(mist, 0.9 * small, 0.5 * cool), 0.8 * court) * (1 - rain);
  return { beds, calls, cicadas, calm, lid: w.under ? 1 : 0 };
}
const PLAIN = [
  'bird.koel',
  'bird.myna',
  'bird.sparrow',
  'bird.dove',
  'bird.spotted',
  'bird.barbet',
  'gecko.house',
  'gecko.tokay',
];
const FAR = new Set([
  'horn.far',
  'horn.train',
  'horn.boat',
  'temple.bell',
  'temple.drum',
  'temple.gong',
  'gibbon',
  'dog.howl',
  'bird.koel',
]);
const near = (d, r, reach) => (d === undefined || d > reach ? 0 : ss(reach, reach * 0.5, d) * (r / max(r, d)));
// share of the day's traffic that is on the road, 0..1
/* prettier-ignore */
const FLOW = [0.36, 0.26, 0.18, 0.13, 0.12, 0.24, 0.6, 0.95, 1, 0.92, 0.8, 0.78, 0.8, 0.78, 0.8, 0.88, 0.96, 1, 1, 0.96, 0.86, 0.72, 0.6, 0.48];
export const traffic = (h) => {
  const i = floor(((h % 24) + 24) % 24),
    t = h - floor(h);
  return FLOW[i] * (1 - t) + FLOW[(i + 1) % 24] * t;
};

// ---- the echo ----
// What is around: walls = how far the nearest wall is in some directions (metres; Infinity: none), roof = how high the ceiling is,
// lid: that it is a roof and not a bridge, relief = how many metres the land rises and falls within a kilometre, above = height above the ground
export function surroundings({ walls = [], roof = Infinity, lid = false, forest = 0, relief = 0, above = 2, town = 0 }) {
  if (above > 60) return null;
  const n = walls.length || 1,
    near = walls.filter((d) => d < 11).length / n,
    some = walls.filter((d) => d < 45).length / n,
    mean = walls.reduce((s, d) => s + min(d, 60), 0) / n;
  // the hall of a great station is higher than any bridge, but it has walls
  if (roof < 16 || (roof < 40 && some > 0.7)) {
    if (some > 0.7) return mean < (roof < 4.5 ? 16 : 4.5) ? 'room' : mean < (roof < 16 ? 30 : 48) ? 'hall' : 'under';
    return 'under';
  }
  // no street goes through the shed of a station, however high it is
  if (lid) return 'under';
  // trunks stop a ray as walls do, but they answer like leaves
  if (forest > 0.5 && town < 0.3) return relief > 260 ? 'valley' : 'forest';
  if (near > 0.45) return 'soi';
  if (some > 0.45) return 'street';
  if (relief > 160) return 'valley';
  // nothing is known of the walls yet: the density of the houses has to do
  if (!walls.some((d) => d < Infinity) && town > 0.6) return 'street';
  return null;
}

// In a doorway or under a colonnade the rays find now this wall, now that. What has not lasted for a second and a half is not believed, and what
// goes to and fro for longer than four seconds is taken as it comes.   at: seconds; jump: the ear has been put somewhere else
export class Lasting {
  is = undefined;
  asked = undefined;
  tell(what, at, jump = false) {
    if (what === this.is) this.since = undefined;
    else {
      if (this.since === undefined || what !== this.asked) this.from = at;
      this.since ??= at;
      if (jump || this.is === undefined || at - this.from >= 1.5 || at - this.since >= 4)
        ((this.is = what), (this.since = undefined));
    }
    this.asked = what;
    return this.is;
  }
}

// ---- who calls when and where ----
// The country is cut into squares; in every square each kind of call has its own turns of the clock, and chance (the same for everybody)
// says whether it calls in this turn, at which moment and from which spot. side: metres of a square, up: how high above the ground,
// last: seconds it goes on (for loops), g: so much louder than life, or the small things of a town drown in its traffic
/* prettier-ignore */
export const CALLS = {
  'bird.koel': { g: 1.5, side: 260, up: 9 }, 'bird.bulbul': { g: 1.6, side: 90, up: 6 }, 'bird.myna': { g: 1.8, side: 90, up: 6 }, 'bird.sparrow': { g: 2.2, side: 60, up: 5 }, 'bird.dove': { g: 1.8, side: 110, up: 5 }, 'bird.spotted': { g: 1.4, side: 150, up: 7 },
  'bird.barbet': { g: 1.4, side: 200, up: 12 }, 'bird.hill': { g: 1.5, side: 240, up: 16 }, 'bird.forest': { g: 1.7, side: 120, up: 11 }, 'bird.hornbill': { g: 1.4, side: 500, up: 22 }, gibbon: { g: 2, side: 1500, up: 24 }, 'cicada.dusk': { side: 200, up: 8 },
  'bird.nightjar': { side: 240, up: 2 }, 'bird.owl': { side: 220, up: 10 }, 'bird.rooster': { g: 1.3, side: 260, up: 1 }, 'bird.hen': { side: 80, up: 0.3 }, 'bird.duck': { side: 130, up: 0.3 },
  'gecko.tokay': { g: 1.4, side: 130, up: 4 }, 'gecko.house': { g: 2, side: 36, up: 3 }, 'frog.tree': { side: 60, up: 1.5 }, 'dog.bark': { g: 1.7, side: 170, up: 0.5 }, 'dog.howl': { side: 420, up: 0.5 }, buffalo: { side: 260, up: 1.2 }, cow: { side: 300, up: 1.2 },
  'horn.far': { g: 2.2, side: 520, up: 1 }, 'vendor.truck': { g: 1.6, side: 300, up: 2.5 }, 'vendor.call': { g: 1.8, side: 130, up: 1.5 }, 'hand.bell': { g: 1.8, side: 160, up: 1 }, 'bamboo.clack': { g: 1.6, side: 180, up: 1 }, broom: { g: 2.4, side: 60, up: 0 }, 'wok.clank': { g: 2.6, side: 60, up: 1 }, mortar: { g: 2.2, side: 90, up: 1 },
  'talk.woman': { g: 2.4, side: 40, up: 1.5 }, 'talk.man': { g: 2.4, side: 40, up: 1.6 }, 'laugh.woman': { g: 2.4, side: 60, up: 1.5 },
  tv: { g: 3, side: 70, up: 2.5, last: 240 }, fry: { g: 3, side: 80, up: 1, last: 150 }, aircon: { g: 1.8, side: 60, up: 3.5, last: 400 }, 'crowd.school': { g: 1.7, side: 700, up: 1, last: 600 }, 'temple.chant': { g: 1.6, side: 900, up: 3, last: 900 }, 'temple.chimes': { g: 1.8, side: 700, up: 7, last: 600 },
  'temple.bell': { g: 1.5, side: 900, up: 5 }, 'temple.drum': { g: 2.6, side: 900, up: 5 }, 'temple.gong': { g: 1.4, side: 900, up: 3 }, 'horn.train': { g: 1.5, side: 2600, up: 4 }, 'horn.boat': { side: 1200, up: 3 }, bamboo: { side: 90, up: 4 }, drip: { side: 14, up: 1.5 }, 'monkey.chatter': { side: 260, up: 9 },
};
let ids = 0;
for (const k in CALLS) CALLS[k].id = ++ids;
// calls of `name` that begin between the clock's seconds t0 and t1 near E, N (country metres), at so many calls an hour from each square.
// For those that last, all that are going on. -> [{ E, N, up, at, k, key }]
export function due(name, rate, t0, t1, E, N, reach = 1e9) {
  const c = CALLS[name],
    out = [];
  if (!c || rate <= 0) return out;
  // a turn is so long that a square calls at most once in it
  const turn = c.last || max(4, min(120, 1800 / rate)),
    p = min(1, (rate * turn) / 3600) * (c.last ? 8 : 1),
    a = floor(E / c.side),
    b = floor(N / c.side),
    ring = c.side < 100 ? 1 : 1;
  for (let i = a - ring; i <= a + ring; i++)
    for (let j = b - ring; j <= b + ring; j++) {
      const off = dice(c.id, i, j, 1),
        n0 = floor(t0 / turn + off),
        n1 = floor(t1 / turn + off);
      for (let n = n0; n <= n1; n++) {
        // what lasts has its place for good, and is there or not; what calls once comes from anywhere in the square
        const who = c.last ? 0 : n;
        if (dice(c.id, i, j, n, 2) > p) continue;
        const at = c.last ? (n - off) * turn : (n - off + dice(c.id, i, j, n, 3)) * turn;
        if (!c.last && (at < t0 || at >= t1)) continue;
        const e = (i + dice(c.id, i, j, who, 4)) * c.side,
          m = (j + dice(c.id, i, j, who, 5)) * c.side;
        if (hypot(e - E, m - N) > reach) continue;
        out.push({ E: e, N: m, up: c.up, at, k: floor(dice(c.id, i, j, n, 6) * 997), key: `${name},${i},${j}` });
      }
    }
  return out;
}
