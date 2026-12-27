// The pavements of Rama I Road round Siam, the first street every visitor stands in: who sells there, who waits, what stands about. Set by hand
// along its kerbs, in groups where people come down (KNOWN in js/play/spot.js), always with a way free between them and the walls. All of it
// from models that are there anyway. tools/test/siam.mjs looks for whatever stands in something else, on the road or in the way.
import * as people from '../../mod/people.js';
import { play } from '../../play/index.js';
import { KINDS } from './catalog.js';
import { STANDS, boardFor } from './stands.js';
import { CLOTH, BLOOM, PAINT } from './colours.js';
import { rnd } from './form.js';
import { lay } from './stead.js';
const KEY = 'rama1';
// the kerbs, east and north, from west to east
export const KERB = {
    south: [[250, 131], [310, 121], [318, 118.7], [363, 106], [400, 102], [474, 90], [485, 89], [530, 81]],
    north: [[220, 162], [318, 144], [345, 139.4], [400, 128.7], [462, 118], [480, 115], [500, 110.6], [520, 106.5], [532, 105], [595, 98]],
  }; // prettier-ignore
// two rows of awnings that look at each other
const MARKET = [[367.5, 'clothStand'], [367.9, 'trinkets'], [371.6, 'trinkets'], [372, 'crafts'], [375.7, 'clothStand'], [376.1, 'clothStand'], [379.8, 'crafts'], [380.2, 'trinkets']]; // prettier-ignore
// side, east, metres from the kerb, what, which way it looks (road, wall, east, west), more
export const THINGS = [
  // by the bus shelter: who is on the way home buys a garland, a ticket, something to eat
  ['south', 253.6, 1, 'cartFruit', 'wall'],
  ['south', 257.4, 1, 'garlandStand', 'wall'],
  ['south', 265.6, 1, 'lottery', 'wall'],
  ['south', 268.8, 1, 'cartBalls', 'wall'],
  ['south', 271.6, 1.1, 'stools', 'wall'],
  // the tea shop, with its board, its pots and those who wait
  ['south', 281.4, 6.1, 'aboard', 'east', { v: 4 }],
  ['south', 274.6, 5.9, 'planter', 'road'],
  ['south', 277.6, 5.9, 'planter', 'road'],
  ['south', 294.4, 5.9, 'planter', 'road'],
  ['south', 275.8, 1, 'cartDrinks', 'wall'],
  ['south', 298, 1, 'planter', 'wall'],
  ['south', 301, 1, 'planter', 'wall'],
  // the corner of the lane: motorcycle taxis
  ['south', 307.4, 3.2, 'winStand', 'east'],
  ...[4.8, 5.6, 6.4, 7.2, 8].map((d) => ['south', 310.4 - d * 0.16, d + 1.2, 'scooter', 'north', { col: 0xe8641a }]),
  ['south', 323, 1, 'lottery', 'wall'],
  ['south', 326.5, 1, 'cartGrill', 'wall'],
  ['south', 330, 1, 'cartDrinks', 'wall'],
  ['south', 349, 1, 'bambooRice', 'wall'],
  // the open place before the next block: bags, clothes and trinkets for those who come from school
  ...MARKET.flatMap(([e, kind], i) => [
    ['south', e, 4.4 + (i % 2) * 6.6, kind, i % 2 ? 'road' : 'wall'],
    ...(kind === 'crafts' ? [] : [['south', e, 4.4 + (i % 2) * 6.6, 'tent', 'road']]), // that one has a roof
  ]),
  ['south', 387, 1, 'cartRoti', 'wall'],
  ['south', 390.5, 1, 'cartFruit', 'wall'],
  // across the road: the way in to the garages, with the guard and his cones
  ...[1, 2.6, 4.2].map((d) => ['north', 328.4, d, 'cone', 'road']),
  ['north', 331, 7.6, 'clothStand', 'road'],
  ['north', 335, 7.6, 'trinkets', 'road'],
  ['north', 332, 1, 'cartDrinks', 'wall'],
  ['north', 335.6, 1, 'cartBalls', 'wall'],
  ['north', 312.6, 1.1, 'garlandStand', 'wall'],
  ['north', 306.4, 1, 'planter', 'wall'],
  ['north', 303, 1, 'planter', 'wall'],
  ['north', 353, 1, 'cartFruit', 'wall'],
  ['north', 358, 1, 'cartSweets', 'wall'],
  ['north', 361, 1.1, 'stools', 'wall'],
  // before the great shops
  ['north', 466, 1, 'lottery', 'wall'],
  ['north', 469.6, 1, 'garlandStand', 'wall'],
  ['north', 473.6, 1, 'cartFruit', 'wall'],
  ...[476, 482, 488, 494, 500].map((e) => ['north', e, 7.2, 'planter', 'road']),
  ['north', 492, 1, 'cartDrinks', 'wall'],
  ...[519, 520.6].map((e) => ['north', e, 1.2, 'cone', 'road']),
  // before the temple: flowers and lots, nothing else
  ['north', 563.5, 6, 'garlandStand', 'road'],
  ['north', 567.3, 6, 'garlandStand', 'road'],
  ['north', 559.5, 6, 'lottery', 'road'],
  ['north', 571, 6, 'garlandStand', 'road'],
]; // prettier-ignore
// a queue: side, east of the first, metres from the kerb, how many, and the way they look
const QUEUE = ['south', 283, 6.6, 9, Math.PI],
  // whoever keeps the way in and out free: side, east, metres from the kerb, turn as play.me.yaw has it
  GUARDS = [['north', 327.4, 0.6, 3.3], ['north', 521.8, 1.6, 3.3]]; // prettier-ignore
/** east, north and the direction of the kerb there, d metres from it on the pavement */
export function at(side, e, d) {
  const L = KERB[side];
  let i = 1;
  while (i < L.length - 1 && L[i][0] < e) i++;
  const [[a, b], [p, q]] = [L[i - 1], L[i]],
    t = Math.atan2(q - b, p - a),
    s = side === 'south' ? -1 : 1;
  return [e - Math.sin(t) * d * s, b + ((q - b) * (e - a)) / (p - a) + Math.cos(t) * d * s, t];
}
/** the rows of js/th/roadside/pile.js and the stands; high(x, z): the ground */
export function rows(high) {
  const K = [],
    R = [],
    stands = [];
  THINGS.forEach(([side, e, d, kind, look, more = {}], i) => {
    const [E, N, t] = at(side, e, d),
      D = rnd(E * 1.7 + N * 3.1 + 500),
      // the front of a model looks to the right of its own length
      out = { road: side === 'south' ? t + Math.PI : t, wall: side === 'south' ? t : t + Math.PI, east: t + Math.PI / 2, west: t - Math.PI / 2, north: t + Math.PI }[look], // prettier-ignore
      col = more.col ?? D.pick(kind === 'planter' ? BLOOM : kind === 'scooter' ? PAINT : CLOTH),
      stand = STANDS[kind];
    if (stand) stands.push({ row: K.length, kind, seed: Math.floor(D() * 1e6) });
    K.push(KINDS.findIndex((q) => q.name === kind));
    const c = [col >> 16, (col >> 8) & 255, col & 255].map((v) => (v / 255) ** 2.2);
    R.push(E, high(E, -N), -N, out + (kind === 'cone' ? D() * 6 : D.in(-0.05, 0.05)), 1, 1, 1, more.v ?? (stand ? boardFor(kind, D) : 0), ...c, (i * 0.618) % 1, 0, 0, 0, 0); // prettier-ignore
  });
  return { K, R, stands };
}
export function init(high) {
  const { K, R, stands } = rows(high);
  lay(KEY, K, R, stands);
  const [side, e, d, n, look] = QUEUE;
  for (let i = 0; i < n; i++) {
    const [E, N, t] = at(side, e + i * 0.72, d + (i % 3) * 0.08);
    people.crowd(KEY, E, N, high(E, -N), 1, 0.05, t + look, { who: () => (i % 3 ? 'campus' : 'office') });
  }
  // who looks at the clothes, between the two rows
  for (const [e, d, look] of [
    [367.2, 6.3, 1],
    [368.6, 9.2, -1],
    [371.8, 6.2, 1],
    [372.7, 6.4, 1],
    [375.6, 9.1, -1],
    [380.6, 9.2, -1],
    [381.6, 9, -1],
  ]) {
    const [E, N, t] = at('south', e, d);
    people.crowd(KEY, E, N, high(E, -N), 1, 0.05, t + (look * Math.PI) / 2);
  }
  const post = () => {
    if (!play.folk?.put) return setTimeout(post, 2000);
    GUARDS.forEach(([side, e, d, yaw], i) => {
      const [E, N] = at(side, e, d);
      play.folk.put({ id: KEY + ' guard ' + i, E, N, yaw, role: 'guard', act: 'direct' });
    });
  };
  post();
}
