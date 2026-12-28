// Which animals live where, and where each of them is at any moment. Everything here is worked out from the square of ground and the common
// clock alone, so that players side by side see the same animals without a message. Pure arithmetic, tested in Node.
//
//   settle(i, j, w)   -> the herds and flocks of one square of SIDE metres of the country
//   plan(herd, w)     finds the places it goes to, on open ground with nothing in between
//   where(herd, m, T, hour, out)   where member m is at T seconds of the clock, and what it does there
//
// w answers questions about the ground, all in country metres: kind(E, N) a name, at(E, N) height, water(E, N) surface or null, town(E, N) 0..1,
// region(E, N), ok(E, N, r) free ground to stand on, free(E, N, E2, N2) nothing in between, wall(E, N) something to lie on -> height or null,
// open(E, N) whether it is more than a gap between walls, month 1..12, sites: [{ kind, E, N, r, n, perch }] (sites.js)
import { hypot } from './sum.js';
import { bathe, bathing, cared, ford } from './bath.js';
import { dice } from '../../play/online/clock.js';
import { seating } from './seats.js';
const { floor, sin, cos, PI, abs, min, max } = Math;
export const SIDE = 128;
const ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
// 1 between two hours of the day, soft at both ends; may run over midnight
export const from = (h, a, b, soft = 0.5) => {
  const d = (((h - a) % 24) + 24) % 24,
    len = (((b - a) % 24) + 24) % 24;
  return ss(0, soft, d) * ss(len + soft, len, d);
};
// ---- who lives where ----
// p: chance that a square has them, from the shares of its ground (s), its region and more; n: how many; r: how far the members stand apart;
// roam: how far they go; turn: seconds from one walk to the next; v: walking speed; sight: metres at which they are still worth drawing;
// where: the ground they stand on; day: what they do by the hour: [[weight(h, x), doing], ...] with x = { rain, hot }
const night = (h) => from(h, 18.8, 5.6),
  noon = (h) => from(h, 10.8, 15, 1),
  dusk = (h) => from(h, 17, 19.2) + from(h, 5, 6.8),
  dry = (x) => ss(0.25, 0.08, x.rain || 0),
  under = (x, seed, brave) => !(x.rain > 0.2) || dice(seed, 71) < brave;
const LAND = [
    'grass',
    'crop',
    'paddy',
    'town',
    'bare',
    'shrub',
    'orchard',
    'rubber',
    'oilpalm',
    'coconut',
    'sand',
    'forest',
    'pave',
    'road',
    'lawn', // a park in the middle of town: no pasture
  ],
  OPEN = ['grass', 'crop', 'paddy', 'bare', 'shrub', 'orchard', 'coconut', 'marsh', 'rubber', 'oilpalm'];
export const KIND = {
  dog: {
    p: (s, x) => (x.site('dog') ? 1 : 0) + 0.25 * s.lawn + 0.75 * ss(0.05, 0.5, s.town) + 0.12 * (s.crop + s.paddy + s.orchard) + 0.25 * s.sand,
    n: [1, 3], r: 2.2, roam: 34, turn: 70, lull: 200, v: 0.95, sight: 130, where: LAND,
    day: [[(h, x) => (0.35 + 1.6 * noon(h) + 0.5 * night(h)) * dry(x), 'sleep'], [(h) => 0.5, 'sit'], [(h) => 0.35, 'stand'], [(h, x) => (0.35 + 0.4 * noon(h)) * dry(x), 'lie'], [() => 0.18, 'scratch'], [(h) => 0.2, 'sniff']],
    seen: (h, x, s) => under(x, s, 0.35), // most of them wait under a roof until the rain is over
    go: (h, x) => 0.22 + 0.4 * dusk(h) + 0.2 * night(h) - 0.12 * noon(h) + 0.5 * (1 - dry(x)),
  },
  cat: { p: (s) => 0.3 * s.lawn + 0.55 * ss(0.1, 0.6, s.town), n: [1, 2], r: 1.2, roam: 16, turn: 110, lull: 260, v: 0.55, sight: 70, where: LAND, high: true,
    day: [[(h) => 0.7 + noon(h), 'sleep'], [() => 0.6, 'sit'], [() => 0.5, 'loaf'], [(h) => 0.2 + 0.4 * night(h), 'stand']], go: (h) => 0.15 + 0.4 * night(h), seen: (h, x, s) => under(x, s, 0) },
  hen: { p: (s) => 0.55 * ss(0.05, 0.3, s.town) * ss(0.95, 0.5, s.dense) + 0.12 * (s.crop + s.orchard), n: [2, 6], r: 1.6, roam: 14, turn: 40, v: 0.35, sight: 60, where: LAND,
    flock: 'hens', day: [[(h) => 1 - night(h), 'peck'], [(h) => 0.3, 'stand'], [(h) => 5 * night(h), 'roost']], go: (h) => 0.7 - 0.7 * night(h), seen: (h, x, s) => under(x, s, 0.3) },
  buffalo: { p: (s, x) => x.site('buffalo') ? 1 : (x.wild ? 0 : 1) * ((0.34 * s.paddy + 0.4 * s.marsh + 0.16 * s.grass) * ({ isan: 1.3, north: 1.1, south: 1.1, east: 0.8, central: 0.7, west: 0.8 }[x.region] || 1)), n: [2, 6], r: 6, roam: 42, turn: 150, v: 0.7, sight: 420,
    where: [...OPEN, 'water'], big: true, day: [[(h) => 1.5 - noon(h) - night(h), 'graze'], [(h) => 0.35, 'stand'], [(h) => 0.3 + 1.2 * noon(h) + 3 * night(h), 'lie']], go: (h) => 0.45 - 0.3 * noon(h) - 0.4 * night(h), bath: (h) => noon(h) },
  cow: { p: (s, x) => (x.wild ? 0 : 1) * (0.12 * s.crop + 0.1 * s.paddy + 0.3 * s.grass + 0.2 * s.coconut + 0.1 * s.shrub), n: [3, 8], r: 6, roam: 45, turn: 130, v: 0.75, sight: 400, where: OPEN, big: true,
    day: [[(h) => 1.6 - 0.8 * noon(h) - night(h), 'graze'], [() => 0.4, 'stand'], [(h) => 0.3 + 0.9 * noon(h) + 3 * night(h), 'lie']], go: (h) => 0.5 - 0.25 * noon(h) - 0.45 * night(h) },
  goat: { p: (s, x) => (x.wild ? 0 : 1) * ((x.region === 'south' ? 0.3 : 0.015) * (s.grass + s.rubber + s.coconut + s.shrub + 0.4 * s.town)), n: [4, 9], r: 3.4, roam: 36, turn: 60, v: 0.8, sight: 220, where: [...OPEN, 'town', 'forest'],
    day: [[(h) => 1.6 - 1.4 * night(h), 'graze'], [() => 0.5, 'stand'], [(h) => 0.2 + noon(h) + 3 * night(h), 'lie']], go: (h) => 0.6 - 0.5 * night(h) },
  elephant: { p: (s, x) => (x.site('elephant') ? 1 : x.big ? (0.014 * s.forest + 0.03 * s.grass) * ss(0.5, 0.8, s.forest + s.grass) : 0), n: [2, 5], r: 9, roam: 48, turn: 170, v: 0.95, sight: 600, where: [...OPEN, 'forest', 'water', 'road'], big: true,
    day: [[() => 1.2, 'eat'], [() => 0.7, 'stand'], [() => 0.5, 'pick'], [(h) => 0.8 * noon(h), 'spray']], go: (h) => 0.45, bath: (h) => 0.6 * from(h, 9.5, 16.5, 1) },
  macaque: { p: (s, x) => (x.site('macaque') ? 1 : 0.05 * s.forest * (x.wild ? 1.6 : 0.5) + 0.12 * s.rock), n: [5, 12], r: 5, roam: 30, turn: 45, v: 0.8, sight: 150, where: [...LAND, 'rock'], high: true,
    day: [[() => 1, 'sit'], [(h) => 0.7 - 0.6 * night(h), 'eat'], [() => 0.4, 'stand'], [(h) => 2 * night(h), 'sit']], go: (h) => 0.55 - 0.5 * night(h) },
  deer: { p: (s, x) => (x.site('deer') ? 0.8 : x.big ? 0.2 * s.grass + 0.05 * s.forest : 0), n: [2, 6], r: 5, roam: 40, turn: 100, v: 0.8, sight: 260, where: [...OPEN, 'forest'], big: true,
    day: [[(h) => 1 + dusk(h), 'graze'], [() => 0.6, 'stand'], [(h) => 1.5 * noon(h), 'lie']], go: (h) => 0.4 },
  gibbon: { p: (s, x) => (x.wild ? 0.22 * s.forest * s.forest : 0), n: [2, 4], r: 6, roam: 50, turn: 50, v: 3.2, sight: 180, where: ['forest'], up: 13, day: [[(h) => 1, 'sit'], [() => 0.4, 'hang']], go: (h) => 0.55 * from(h, 5.8, 17) },
  squirrel: { p: (s) => 0.35 * s.town + 0.8 * s.lawn + 0.3 * s.orchard + 0.2 * s.coconut + 0.15 * s.forest, n: [1, 3], r: 2, roam: 30, turn: 16, v: 1.7, sight: 60, where: LAND, day: [[() => 1, 'sit'], [() => 1, 'stand']], go: (h) => 0.75 * from(h, 5.6, 18.4), wire: true },
  monitor: { p: (s, x) => (x.site('monitor') && s.fresh ? 1 : 0) + ({ central: 0.45, south: 0.3, east: 0.25 }[x.region] ?? 0.1) * ss(0.02, 0.15, s.fresh) * (0.3 + s.town + s.mangrove + s.marsh + s.orchard), n: [1, 2], r: 5, roam: 28, turn: 120, v: 0.45, sight: 110, where: [...LAND, 'marsh', 'mangrove', 'water'], shore: true,
    day: [[(h) => 1 - 0.6 * night(h), 'bask'], [() => 0.4, 'look']], go: (h) => 0.4 * from(h, 7, 18), swim: true },
  frog: { p: (s, x) => 0.85 * s.paddy + 0.8 * s.marsh + 0.2 * s.fresh * s.town, n: [3, 7], r: 3.5, roam: 9, turn: 21, v: 1.4, sight: 26, where: [...OPEN, 'town', 'mangrove'], shore: true, day: [[() => 1, 'stand']], go: (h, x) => (0.15 + 0.4 * night(h)) * (0.5 + x.rain), seen: (h, x) => night(h) + x.rain > 0.2 },
  snake: { p: (s) => 0.10 * (s.paddy + s.forest + s.orchard + s.oilpalm + s.shrub + s.grass), n: [1, 1], r: 0, roam: 40, turn: 240, v: 0.55, sight: 45, where: [...LAND, 'marsh'], day: [[() => 1, 'still']], go: (h) => 0.6, cross: true },
  crab: { p: (s, x) => (x.site('crab') ? 1 : 0) + (x.sea ? 0.95 : 0) * ss(0.02, 0.2, s.sand), n: [6, 14], r: 6, roam: 10, turn: 13, v: 0.75, sight: 22, where: ['sand'], day: [[() => 1, 'stand'], [() => 0.4, 'threat']], go: () => 0.5, sideways: true },
  gecko: { p: (s) => 0.8 * ss(0.05, 0.4, s.town), n: [3, 8], r: 0, roam: 0, turn: 9, v: 0.5, sight: 14, where: LAND, wall: true, day: [[() => 1, 'flat'], [() => 0.2, 'bark']], go: () => 0.5, seen: (h) => night(h) > 0.4 },
  // ---- birds that spend their time on the ground, on roofs and wires, and fly from one to the other ----
  pigeon: { p: (s, x) => 0.4 * s.lawn + 0.4 * ss(0.5, 1, s.dense) + 0.1 * s.town, n: [8, 26], r: 3.2, roam: 46, turn: 100, v: 0.3, sight: 420, where: LAND, flies: 9, day: [[(h) => 1 - night(h), 'peck'], [() => 0.3, 'stand']], go: (h) => 0.5, seen: (h) => night(h) < 0.6 },
  sparrow: { p: (s) => 0.8 * ss(0.05, 0.5, s.town + s.lawn), n: [5, 14], r: 2.2, roam: 26, turn: 33, v: 0.3, sight: 90, where: LAND, flies: 8, day: [[() => 1, 'peck'], [() => 0.4, 'stand']], go: () => 0.7, seen: (h) => night(h) < 0.6 },
  myna: { p: (s) => 0.5 * s.town + 0.9 * s.lawn + 0.5 * (s.grass + s.crop + s.orchard) + 0.3 * s.paddy, n: [2, 6], r: 2.8, roam: 40, turn: 47, v: 0.55, sight: 150, where: LAND, flies: 9, day: [[() => 1, 'peck'], [() => 0.6, 'stand']], go: () => 0.65, seen: (h) => night(h) < 0.6 },
  egret: { p: (s) => 0.75 * s.paddy + 0.6 * s.marsh + 0.35 * s.mangrove + 0.25 * s.fresh, n: [3, 14], r: 9, roam: 60, turn: 140, v: 0.45, sight: 900, where: [...OPEN, 'mangrove', 'water', 'sand', 'lawn'], flies: 7.5, wade: true, day: [[() => 1, 'hunt'], [() => 0.7, 'stand'], [() => 0.4, 'rest']], go: () => 0.4, seen: (h) => night(h) < 0.7 },
  // ---- those that stay in the air ----
  swallow: { p: (s) => 0.35 * s.paddy + 0.3 * s.fresh + 0.2 * s.marsh + 0.45 * s.town, n: [10, 28], air: 'chase', up: [3, 22], sight: 260, seen: (h) => from(h, 6, 18.3) > 0.3 },
  kite: { p: (s, x) => (({ central: 0.22, south: 0.2, east: 0.18 })[x.region] ?? 0) * ss(0.05, 0.3, s.water + s.mangrove + 0.4 * s.marsh), n: [1, 3], air: 'soar', up: [28, 90], sight: 900, seen: (h) => from(h, 7, 17.6) > 0.3 },
  seaeagle: { p: (s, x) => (x.sea ? 0.09 * ss(0.05, 0.3, s.water) * (s.forest + s.rock + s.mangrove + 0.2) * 2 : 0), n: [1, 2], air: 'soar', up: [40, 120], sight: 1200, seen: (h) => from(h, 7, 17.6) > 0.3 },
  hornbill: { p: (s, x) => (x.wild ? 0.14 * s.forest * s.forest : 0), n: [2, 2], air: 'cross', up: [22, 34], sight: 700, seen: (h) => from(h, 6, 18) > 0.3 },
  butterfly: { p: (s) => 0.35 * s.forest + 0.6 * s.lawn + 0.6 * (s.shrub + s.orchard + s.grass) + 0.2 * s.town, n: [3, 9], air: 'flutter', up: [0.3, 1.8], sight: 45, looks: ['butterfly', 'white', 'blue', 'white'], seen: (h, x) => from(h, 7.5, 17.3) > 0.2 && x.rain < 0.1 },
  dragonfly: { p: (s) => 0.7 * (s.paddy + s.marsh) + ss(0.02, 0.2, s.fresh) * 0.6, n: [4, 10], air: 'dart', up: [0.5, 2.2], sight: 40, seen: (h, x) => from(h, 7, 18) > 0.2 && x.rain < 0.1 },
  firefly: { p: (s, x) => (x.site('firefly') ? 1 : 0.75 * s.mangrove + 0.1 * s.marsh + 0.12 * s.forest * (x.wild ? 1 : 0.2)), n: [90, 180], air: 'glow', up: [1.2, 6.5], sight: 260, seen: (h, x) => from(h, 18.9, 4) > 0.3 && x.rain < 0.3 },
  bat: { p: (s) => 0.3 * (s.crop + s.paddy + s.orchard + s.fresh) + 0.2 * s.town, n: [2, 6], air: 'hawk', up: [5, 16], sight: 110, seen: (h, x) => from(h, 18.3, 5.6) > 0.2 && x.rain < 0.3 },
  // ---- in the water ----
  school: { p: (s, x) => (x.site('catfish') ? 1 : ss(0.03, 0.4, s.water) * 0.95), n: [14, 40], swim: true, sight: 55 },
  // v: speed, R: width of the round it swims, deep: metres below the surface, or above the bed when negative
  dolphin: { p: (s, x) => (x.site('dolphin') && s.water > 0.9 ? 0.014 : 0), n: [3, 7], dive: true, v: 2.3, R: 55, deep: [0.5, 1.6], sight: 600 },
  whaleshark: { p: (s, x) => (x.site('whaleshark') && s.water > 0.9 ? 1 : 0), n: [1, 1], dive: true, v: 0.95, R: 32, deep: [1.6, 4], sight: 260 },
  turtle: { p: (s, x) => (x.sea && s.water > 0.7 ? (x.site('turtle') ? 0.5 : x.site('reef') ? 0.22 : 0.01) : 0), n: [1, 2], dive: true, v: 0.42, R: 13, deep: [0.3, 2.6], sight: 90 },
  ray: { p: (s, x) => (x.sea && s.water > 0.6 ? (x.site('reef') ? 0.35 : 0.03) : 0), n: [1, 3], dive: true, v: 0.6, R: 11, deep: [-0.25, -0.5], sight: 70 },
  // (new kinds stand at the end: the number of a kind decides where it lives)
  jelly: { p: (s, x) => (x.sea && s.water > 0.7 ? 0.12 : 0), n: [3, 9], dive: true, v: 0.08, R: 9, deep: [0.3, 2.4], sight: 60 },
  // house swifts: a pack races round the roofs in the morning and before dark
  swift: { p: (s) => 0.42 * ss(0.1, 0.5, s.town) + 0.2 * s.dense, n: [10, 26], air: 'race', up: [7, 30], sight: 320, seen: (h, x) => (from(h, 5.8, 8) > 0.3 || from(h, 16.4, 18.6) > 0.3) && x.rain < 0.4 },
  // half-grown reef sharks: only where sites.js has them
  blacktip: { p: () => 0, n: [3, 5], dive: true, v: 0.75, R: 18, deep: [-0.5, -0.9], sight: 70 },
}; // prettier-ignore
export const names = Object.keys(KIND);
names.forEach((k, i) => (KIND[k].no = i + 1));

// the shares of a square's ground, from a dozen places in it
const POINTS = Array.from({ length: 16 }, (_, k) => [((k % 4) + 0.5) / 4, (floor(k / 4) + 0.5) / 4]);
const ZERO = Object.fromEntries(
  'forest shrub grass crop paddy town bare sand water marsh mangrove orchard rock rubber oilpalm coconut pave road lawn none dense'
    .split(' ')
    .map((k) => [k, 0]),
);
export function shares(i, j, w) {
  const s = { ...ZERO };
  for (const [u, v] of POINTS) {
    const E = (i + u) * SIDE,
      N = (j + v) * SIDE,
      k = (w.cover ?? w.kind)(E, N); // the same whether or not the streets there have been fetched
    if (k === 'pave' || k === 'road') s.town += 1 / 16;
    else s[k] += 1 / 16;
    s.dense += w.town(E, N) / 16;
  }
  return s;
}
export function settle(i, j, w) {
  const s = shares(i, j, w),
    E = (i + 0.5) * SIDE,
    N = (j + 0.5) * SIDE,
    here = w.sites.filter((q) => hypot(q.E - E, q.N - N) < q.r + SIDE * 0.7),
    x = {
      region: w.region(E, N),
      wild: here.some((q) => q.wild),
      big: here.some((q) => q.big),
      sea: w.sea(E, N),
      site: (k) => here.find((q) => q.kind === k),
    },
    out = [];
  s.fresh = x.sea ? 0 : s.water;
  for (const id of names) {
    const K = KIND[id],
      p = K.p(s, x);
    if (p <= 0 || dice(K.no, i, j, 1) >= p) continue;
    const site = x.site(id);
    // a troop of a site keeps to its perches, once: in the square that holds the site
    if (site && site.one && !(floor(site.E / SIDE) === i && floor(site.N / SIDE) === j)) continue;
    // elephants in somebody's care, or at a known salt lick: one herd in two groups, side by side
    if (site && id === 'elephant' && !(floor(site.N / SIDE) === j && (floor(site.E / SIDE) === i || floor(site.E / SIDE) + 1 === i))) continue;
    const seed = floor(dice(K.no, i, j, 2) * 1e6),
      n = (id === 'elephant' && site ? Math.ceil(site.n / 2) : site?.n) ?? floor(K.n[0] + dice(seed, 3) * (K.n[1] - K.n[0] + 1));
    out.push({ id, K: id === 'dog' && site ? { ...K, r: 1.6, sight: 170 } : K, key: `${id},${i},${j}`, seed, n, i, j, E: site?.one ? site.E : (i + dice(seed, 4)) * SIDE, N: site?.one ? site.N : (j + dice(seed, 5)) * SIDE, off: dice(seed, 6), way: null, site, region: x.region, sea: x.sea });
  } // prettier-ignore
  // in the cool months swallows gather at dusk over many a town, and spend the night on its wires; where thousands do it they have a place in sites.js
  const swallows = out.find((h) => h.id === 'swallow');
  if (
    swallows &&
    s.town > 0.45 &&
    dice(swallows.seed, 6) < 0.6 &&
    !w.sites.some((q) => q.kind === 'roost' && hypot(q.E - E, q.N - N) < 900)
  )
    Object.assign(swallows, { throng: 140 + floor(220 * dice(swallows.seed, 9) ** 2), K: { ...swallows.K, sight: 330 } });
  company(out, x, i, j, s);
  for (const q of w.sites) {
    if (floor(q.E / SIDE) === i && floor(q.N / SIDE) === j)
      for (const id of ['turtle', 'whaleshark', 'blacktip']) {
        // one that is always there and keeps to its round
        if (!q[id]) continue;
        const [e, u, a, b, deep, n = 1] = q[id];
        out.push({ id, key: `rock,${i},${j},${id}`, seed: 9103 + i * 31 + j, E: q.E + e, N: q.N + u, n, K: { ...KIND[id], deep }, track: { a, b } }); // prettier-ignore
      }
    if (q.schools && floor(q.E / SIDE) === i && floor(q.N / SIDE) === j)
      q.schools.forEach(([look, n, [e, u, y], a, b, tall, thick, share], k) => {
        const size = { snapper: 0.28, sergeant: 0.17, fusilier: 0.24, barracuda: 0.9 }[look],
          h = { id: 'school', key: `rock,${i},${j},${k}`, seed: 7001 + k * 977 + i * 31 + j, E: q.E + e, N: q.N + u, n };
        out.push({
          ...h,
          K: { ...KIND.school, sight: 60 + max(a, b) },
          fish: { look, size },
          ring: { a, b, y, tall, thick, share },
        });
      });
  }
  return out;
}
// herds that go with others: egrets at the feet of buffalo, several kinds of fish over a reef
function company(out, x, i, j, s) {
  const host = out.find((h) => h.id === 'buffalo');
  if (host && (host.site || !out.some((h) => h.id === 'egret')) && (host.site || dice(host.seed, 7) < 0.8))
    out.push({
      ...host,
      id: 'egret',
      K: { ...KIND.egret, r: 5, sight: 420 },
      key: `egret,${i},${j}${host.site ? ',mire' : ''}`,
      seed: host.seed + 5,
      n: host.site ? 5 : 2 + floor(dice(host.seed, 8) * 4),
      host,
    });
  for (const h of out) if (h.id === 'school') h.fish = fishes(h, x, s);
  const one = out.find((h) => h.id === 'school' && x.site('reef'));
  if (one)
    for (let k = 1; k < 5; k++) {
      const h = {
        ...one,
        key: `${one.key},${k}`,
        seed: one.seed + k * 977,
        E: (i + dice(one.seed, 4, k)) * SIDE,
        N: (j + dice(one.seed, 5, k)) * SIDE,
      };
      h.n = 5 + floor(dice(h.seed, 3) * 34);
      h.fish = fishes(h, x, s);
      out.push(h);
    }
}
// look and size in metres; roam; deep: share of the depth; tight: how far apart they swim; clear: how fast the water swallows them, per metre
const F = (look, size, roam, deep, tight, clear) => ({ look, size, roam, deep, tight, clear });
function fishes(h, x, s) {
  const d = dice(h.seed, 9);
  if (x.site('catfish')) ((h.n = 60), (h.site = x.site('catfish')), (h.E = h.site.E), (h.N = h.site.N));
  if (x.site('catfish')) return F('catfish', 0.62, 5, 0.12, 1, 1.5);
  if (x.site('reef')) {
    const L = [
        ['sergeant', 0.15],
        ['banner', 0.2],
        ['butterflyfish', 0.16],
        ['parrot', 0.42],
        ['fusilier', 0.24],
        ['snapper', 0.28],
        ['damsel', 0.09],
      ],
      [look, size] = L[floor(d * L.length)];
    return F(look, size, look === 'fusilier' ? 16 : 7, look === 'fusilier' ? 0.35 : 0.72, look === 'parrot' ? 1.6 : 1, 0.07);
  }
  if (x.sea) return d < 0.5 ? F('fry', 0.05, 5, 0.3, 0.45, 0.22) : F(d < 0.75 ? 'snapper' : 'sergeant', 0.2, 9, 0.6, 1, 0.22);
  if (s.town > 0.2)
    return d < 0.45 ? F('catfish', 0.45, 8, 0.25, 1, 1.6) : F(d < 0.7 ? 'barb' : 'fry', d < 0.7 ? 0.26 : 0.05, 7, 0.3, 0.8, 1.4);
  return d < 0.5 ? F('barb', 0.24, 7, 0.35, 0.8, 0.8) : F('fry', 0.045, 4, 0.2, 0.45, 0.8);
}

// ---- the places a herd goes to ----
const WAYS = 6;
export function plan(h, w) {
  const job = planning(h, w);
  for (;;) {
    const { done, value } = job.next();
    if (done) return value;
  }
}
// The same bit by bit: in a dense quarter a search takes milliseconds. It rests after every place that was looked at, and the herd has no places until all are found
export function* planning(h, w) {
  const { K, seed } = h,
    ground = new Set(K.where || []);
  // the map often counts a sanctuary to the village beside it; houses and walls are asked for anyway
  if (h.site && h.id === 'elephant' && !h.site.wild) ground.add('town');
  const { mire, spot } = h.site ?? {};
  // some keep to one spot, whatever the ground is called there
  if (spot) for (const k of spot) ground.add(k);
  if (h.host) {
    if (!h.host.way?.length && !(yield* planning(h.host, w))) return false;
    h.way = h.host.way;
    h.bath = null;
    return true;
  }
  const good = (E, N, r) => ground.has(w.kind(E, N)) && w.ok(E, N, r, K);
  if (h.site?.perch?.length) {
    h.way = [];
    h.bath = null;
    return perches(h);
  }
  const way = [];
  let bath = null;
  // the dogs of a temple know where the shade is, beside the hall and under its roof, and look for it all over their square
  const cool = h.site && !spot && h.id === 'dog' && w.shade ? 150 : 0;
  let last = null;
  for (let k = 0, t = 0; t < 40 + cool && k < WAYS; t++) {
    if (t) yield;
    const a = dice(seed, 20, t) * 2 * PI,
      // whoever lives by the water looks for the bank all over its square
      d =
        !last && (cool || (K.shore && t < 30))
          ? (cool ? 45 : 70) * dice(seed, 22, t)
          : (spot ? h.site.r : K.roam) * (last ? 0.35 + 0.65 * dice(seed, 21, t) : 0.02 * t * (1 + dice(seed, 22, t))),
      E = (last ? way[0][0] : h.E) + cos(a) * d,
      N = (last ? way[0][1] : h.N) + sin(a) * d;
    if (t < cool && !w.shade(E, N)) continue;
    if (mire && hypot(E - h.site.E, N - h.site.N) < 14) continue; // that is for the hot hours
    if (!good(E, N, K.big ? 1.6 : 0.35)) continue;
    if (last && cool && t >= cool) break; // rather one place in the shade than six in the sun
    if (K.shore && !last && t < 34 && !w.shore(E, N, 9)) continue;
    // where people pass, not in the gap behind two houses; who finds nothing better takes that
    if (w.open && t < 28 && !w.open(E, N)) continue;
    if (last && !w.free(last[0], last[1], E, N)) continue;
    const high = K.high && w.wall ? w.wall(E, N, seed + t) : null;
    last = [E, N, 0, high];
    if (high) ((last[0] = high.E), (last[1] = high.N), (last[2] = high.h));
    way.push(last);
    if (high) last = [E, N, 0];
    k++;
  }
  if (!way.length) {
    h.way = way;
    return false;
  }
  h.way = way;
  h.ford = cared(h) ? ford(h, w) : null;
  // a wallow or a river near by
  if (mire) bath = [h.site.E, h.site.N, 0, null, mire / K.r];
  else if (K.bath)
    for (let t = 0; t < 24 && !bath; t++) {
      const a = (t / 24) * 2 * PI,
        [E0, N0] = way[0],
        r = 12 + 5 * t,
        E = E0 + cos(a * 5) * r,
        N = N0 + sin(a * 5) * r,
        s = w.water(E, N);
      if (s !== null && s - w.at(E, N) > 0.35 && s - w.at(E, N) < 2.5) bath = [E, N, 0];
    }
  h.bath = bath;
  return true;
}
// whether its places are still free, and the ways between them
export const holds = (h, w) =>
  h.way.every(
    (a, i) =>
      a[3] ||
      (w.ok(a[0], a[1], 0.3, h.K) &&
        (!i || h.way[i - 1][3] || h.K.flies || w.free(h.way[i - 1][0], h.way[i - 1][1], a[0], a[1]))),
  );
// every fifth of a troop that has nests is a young one and keeps beside the one before it
export const child = (h, m) => !!h.nests && m % 5 === 4;
function perches(h) {
  const L = h.site.perch;
  // nests: perches among which one can go on foot, along a ridge or a wall. Everybody has a nest and in it a place of its own
  h.nests = null;
  if (L.some((q) => q.nest)) {
    const N = new Map();
    for (const q of L) if (q.nest) N.set(q.nest, [...(N.get(q.nest) ?? []), q]);
    h.nests = [...N.values()];
    h.seats = seating(h.nests, h.n - floor(h.n / 5), h.seed); // every fifth is a young one and goes with the one before it
  }
  // every perch once, in an order of their own: two never sit on one
  h.way.push(...L.map((p, k) => [dice(h.seed, 23, k), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => [...p])); // prettier-ignore
  if (!h.nests) h.n = min(h.n, h.way.length);
  h.jumps = true;
  return true;
}
// back and forth along the chain of places, for only neighbours are known to be in sight of one another
const chain = (k, n) => {
  if (n < 2) return 0;
  const m = 2 * (n - 1),
    q = ((k % m) + m) % m;
  return q < n ? q : m - q;
};
// ---- where is member m now? ----
// out: { E, N, h: over the ground (perch), yaw: which way it looks or goes (scene: 0 east, left positive), v: speed, act, turn, since: seconds it has been there, air: 0..1 how far through a flight }
export function where(h, m, T, hour, x, out = {}) {
  if (h.ford && bathing(h, hour, m)) return bathe(h, m, T, out);
  const { K } = h,
    // who follows others goes when they go
    { seed, K: L } = h.host ?? h,
    s = h.seed + m * 7919,
    // those of one nest set out together, or one would come before the other has left
    late = h.nests ? place(h, m, 0, out.b ?? (out.b = []), hour).nest : m,
    t = T / L.turn + h.off + late * 0.021 * (K.flies ? 0.4 : 1),
    n = floor(t),
    f = (t - n) * L.turn;
  // How many steps it has made, so counted that any moment can be asked for without the ones before: one in every four turns for certain, and
  // with the chance K.go a little way ahead and back in between
  const step = (q) => floor(q / 4) + (q & 1 && dice(seed, 31, q) < L.go(hour, x) ? 1 : 0),
    a = place(h, m, step(n - 1), out.a ?? (out.a = []), hour),
    b = place(h, m, step(n), out.b ?? (out.b = []), hour),
    d = hypot(b[0] - a[0], b[1] - a[1]),
    // it has arrived before the next walk begins, if need be by hurrying a little
    go = min(d / (K.flies && d > 5 ? K.flies : K.v * (0.85 + 0.3 * dice(s, 32))), L.turn * 0.9),
    v = d / max(go, 1e-6),
    u = d < 0.05 ? 1 : f / go;
  out.turn = n;
  out.nest = b.nest;
  out.air = -1;
  if (u < 1) {
    out.E = a[0] + (b[0] - a[0]) * u;
    out.N = a[1] + (b[1] - a[1]) * u;
    out.h = a[2] + (b[2] - a[2]) * u;
    out.top = a.top === undefined ? undefined : a.top + (b.top - a.top) * u;
    out.yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    out.v = v;
    out.act = 'go';
    out.since = f;
    if (K.flies && d > 5) {
      out.air = u;
      out.far = d;
      out.h += min(14, 2 + d * 0.16) * (0.7 + 0.6 * dice(s, 33, n)) * sin(PI * u ** 0.8) ** 2; // up and down gently
    }
  } else {
    out.E = b[0];
    out.N = b[1];
    out.h = b[2];
    out.top = b.top;
    out.v = 0;
    out.yaw =
      b[3] && h.site?.mire ? Math.atan2(b[1] - h.bath[1], b[0] - h.bath[0]) + dice(s, 34, n) - 0.5 : dice(s, 34, n) * 2 * PI;
    out.since = f - go;
    out.act = b[3] ? 'soak' : doing(K, hour, x, dice(s, 35, floor((T + (s % 997)) / (K.lull ?? K.turn * 1.7))));
  }
  out.gone = K.seen ? !K.seen(hour, x, seed) : false;
  return out;
}
function place(h, m, k, out, hour = 12) {
  const { K, way, seed } = h;
  if (h.nests) {
    const q = child(h, m) ? m - 1 : m,
      [g, seat] = h.seats(q - floor(q / 5), hour),
      G = h.nests[g],
      j = (((k + seat) % G.length) + G.length) % G.length,
      w = G[j],
      v = G[(j + 1) % G.length],
      f = q === m ? 0 : min(0.4, 0.34 / (hypot(v[0] - w[0], v[1] - w[1]) || 1));
    for (let i = 0; i < 3; i++) out[i] = w[i] + (v[i] - w[i]) * f;
    out.top = w.top + (v.top - w.top) * f; // the exact height, over the sea
    out.nest = g;
    out[3] = 0;
    return out;
  }
  // an egret keeps to a buffalo of its own and stands a step from its flank, where the grass stirs; not in the wallow
  if (h.host) {
    const o = place(h.host, m % h.host.n, k, out);
    if (!o[3]) {
      const a = 2 * PI * dice(seed, 45, m, k),
        r = 1.7 + 0.8 * dice(seed, 46, m, k);
      ((o[0] += cos(a) * r), (o[1] += sin(a) * r));
      return o;
    }
    // round the mud hole, on the trodden rim
    if (h.site?.mire) {
      const a = 2 * PI * dice(seed, 45, m, k),
        r = h.site.mire + 3 + 1.6 * dice(seed, 46, m, k);
      ((o[0] = h.site.E + cos(a) * r), (o[1] = h.site.N + sin(a) * r), (o[2] = o[3] = 0));
      return o;
    }
  }
  let w = h.jumps ? way[(k + m) % way.length] : way[chain(k, way.length)];
  // at noon to the water
  const bath = h.bath && !h.jumps && dice(seed, 41, k) < h.wash;
  if (bath) w = h.bath;
  // in a mud hole side by side round its middle, their heads outward
  if (bath && h.site?.mire) {
    const a = ((m + 0.35 * dice(seed, 42, m)) / h.n) * 2 * PI,
      r = h.site.mire * (0.78 + 0.22 * dice(seed, 43, m));
    ((out[0] = w[0] + cos(a) * r), (out[1] = w[1] + sin(a) * r), (out[2] = 0), (out[3] = 1));
    return out;
  }
  const a = (m * 2.4 + dice(seed, 42, m) * 0.9) % (2 * PI),
    r =
      h.jumps || w[3]
        ? w[3]
          ? 0
          : 0
        : h.n > 1
          ? K.r * Math.sqrt((m + 0.35) / h.n) * (0.8 + 0.4 * dice(seed, 43, m, k)) * (w[4] ?? 1)
          : 0;
  out[0] = w[0] + cos(a) * r;
  out[1] = w[1] + sin(a) * r;
  out[2] = w[2] || 0;
  out[3] = bath ? 1 : 0;
  return out;
}
function doing(K, hour, x, q) {
  let all = 0;
  for (const [f] of K.day) all += max(0, f(hour, x));
  q *= all;
  for (const [f, act] of K.day) if ((q -= max(0, f(hour, x))) <= 0) return act;
  return K.day[0][1];
}
// does it wash now? the same all through one hour, so that nobody jumps
export const wash = (h, hour) => (h.wash = h.K.bath ? h.K.bath(floor(hour) + 0.5) * (h.site?.mire ? 2.5 : 1) : 0);
