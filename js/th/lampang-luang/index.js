// Wat Phra That Lampang Luang. Outlines of walls, halls, stair and chedi and the chedi's height of 45 m from the open map; dates and the tale of the shot
// from Wikipedia. Worked out: the hill's height (7.6 m) from coarse open height data (the finer ones have no hill, so place.js raises it), the heights of the halls from their width.
import { altar, cloister, hall, offerings, sala } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { buddha, singha } from '../kit/figures.js';
import { bell, bench, drum, gate, lampPost, nagaStair, precinct, props, tung } from '../kit/parts.js';
import { lotus, square } from '../kit/outline.js';
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { hedge, incense, lanternStrings, parasol, relic, vihara, far } from '../lanna/index.js';
import { carriage } from '../lanna/carriage.js';
import { leaves, relaid, trodden } from '../lanna/wear.js';
import { HALT, round } from './round.js';
export { place } from './place.js';
const { abs, cos, hypot, sin, PI } = Math;
const FOOT = -7.6; // the foot of the naga stair under the court at 0
const OLD = ['wash', 0xe6dcc6, { age: 0.6, glow: 0.7 }], // lime wash that has seen many rains
  CLAY = 0x6c4a3a, // small tiles of clay, dark with age
  STUCCO = { age: 0.55, glow: 0.8 };
const ROOF = { field: CLAY, board: 'gold', comb: 0.55, gable: 'gable', ground: 0x4e1a12, bands: 3, age: 0.6 };
const POST = { mat: 'stencil', colour: 0x5a1a12 };

export function build(P) {
  P.flood(0xffb870, 1.2, 34);
  ground(P);
  entrance(P);
  greatHall(P);
  chedi(P);
  halls(P);
  around(P);
  life(P);
}

// ---- a court of clean sand inside walls of brick, a path of brick on which people go round ----
const WALL = [[-36.3, -55.4], [31.8, -52], [33.4, 42.3], [1.6, 41], [-1.6, 40.8], [-44.3, 38.4], [-39.8, -11.2]]; // prettier-ignore
function ground(P) {
  // swept sand is never even: darker and firmer where people walk from hall to hall, damp along the walls
  trodden(P, 'ways in the sand', [[[-14.4, 12], [-22, 8], [-31, 10]], [[-14.4, -22], [-24, -26], [-31, -40]], [[13.8, 20], [21, 17], [29, 21]], [[13.8, -8], [20, -14], [26, -30], [12, -44], [-12, -46]], [[-37, -7], [-36, 14], [-40, 33]]], { y: 0.045, w: 1, colour: 0xb79c6e, rim: ['sand', 0xc9b182, 0xc2a97a], seed: 21 }); // prettier-ignore
  relaid(P, 'bricks laid anew', [-14.2, -35.6, -11.7, 38], 16, { mat: 'bricks', colour: 0xa86a50, y: 0.086, step: 0.8, seed: 5 });
  relaid(P, 'bricks laid anew too', [11.1, -35.6, 13.6, 38], 16, {
    mat: 'bricks',
    colour: 0xa86a50,
    y: 0.086,
    step: 0.8,
    seed: 9,
  });
  P.part('court', { near: far(P, 200), solid: false }, (g) => {
    P.paving(g, [[-35.6, -54.8], [31.2, -51.4], [32.8, 41.6], [-43.6, 37.8], [-39.2, -11.2]], { mat: 'sand', colour: 0xd8c49a, ink: { age: 0.2 }, lift: 0.04 }); // prettier-ignore
    const path = (x0, z0, x1, z1) => P.paving(g, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], { mat: 'bricks', colour: 0xa86a50, ink: { age: 0.5 }, lift: 0.08 }); // prettier-ignore
    path(-14.2, -35.6, -11.7, 38);
    path(11.1, -35.6, 13.6, 38);
    path(-11.7, -35.6, 11.1, -33);
    path(-11.7, -5.6, 11.1, -3.6);
    path(-11.7, 36.6, 11.1, 39);
    path(-39.4, -12.4, -14.2, -10);
  });
  // the walls: brick on a sloping foot, high from outside, low within
  P.part('walls', { near: far(P, 220) }, (g) => {
    const o = { h: 2.5, t: 0.8, mat: 'brick', ink: { p: 0.25, q: 0.35, age: 0.7 }, coping: 'tile', posts: 9, cap: 'none' };
    precinct(P, g, [WALL[4], WALL[5], [-40.6, -9.4]], o);
    precinct(P, g, [[-39.6, -13], WALL[0], WALL[1], WALL[2], WALL[3]], o);
    // the slope under them on the side of the valley is held by brick as well
    g.ink('brick', undefined, { p: 0.1, q: 0.6, age: 0.8 });
    const hold = (a, b, d) => g.beam([a[0], -d / 2, a[1]], [b[0], -d / 2, b[1]], 1.5, d);
    hold([32.6, -52], [34.2, 42.6], 3.4);
    hold([34.2, 43], [2.6, 41.7], 4.2);
    hold([-2.6, 41.6], [-44.4, 39.2], 4.2);
  });
}

// ---- the naga stair and the gate tower of brick and stucco ----
function entrance(P) {
  P.part('naga stair', { near: far(P, 140), close: 14 }, (g) => {
    g.at(0, FOOT, 59.7, 0, 1, (g) => nagaStair(g, 46, 3.3, { rise: -FOOT / 46, tread: 0.35, r: 0.36, head: 2.9, heads: 5, skin: 'concrete', colour: 0xcfc3aa, trim: 'gold', mat: 'bricks' })); // prettier-ignore
    // what its balustrades stand on
    g.ink('brick', undefined, { p: 0.4, q: 0.4, age: 0.7 }).both((g) => g.beam([2.01, FOOT - 1.9, 59.7], [2.01, -1.9, 43.6], 0.5, 3.6)); // prettier-ignore
    // lions on high feet to either side of it
    g.both((g) => g.at(4.6, FOOT, 60.6, 0, 1, (g) => (g.ink('stucco', undefined, STUCCO).courses(square(2.1), lotus(1.5, 0.24)), g.at(0, 1.5, 0, 0, 1, (g) => singha(g, 3, { skin: 'stucco', o: STUCCO }))))); // prettier-ignore
  });
  P.part('gate tower', { near: far(P, 160), close: 12 }, (g) => {
    g.at(0, 0, 41.6, 0, 1, (g) => gate(g, 2.7, 11.5, { kind: 'lanna', d: 3.4, doors: false, o: STUCCO }));
    // its doors of teak stand open towards the court
    for (const s of [-1, 1]) g.at(s * 1.4, 0, 39.8, -s * 100, 1, (g) => g.ink('teak', 0x4e2c1a, { age: 0.6 }).box(-s * 0.66, 0.05, 0, 1.3, 3.2, 0.1)); // prettier-ignore
  });
  // galleries along the wall on both sides of the gate, where pilgrims rest
  const o = { d: 3.6, h: 2.5, bay: 3, floor: 0.35, style: 'lanna', close: false, roof: { ...ROOF, board: 'teak', h: 1.9 } };
  P.part('gallery south', { near: far(P, 150), close: 14 }, (g) => g.at(-23.6, 0, 38.9, 183.2, 1, (g) => cloister(g, 38, o)));
  P.part('gallery north', { near: far(P, 150), close: 14 }, (g) => g.at(17.8, 0, 40.9, 177.6, 1, (g) => cloister(g, 28, o)));
  P.part('gallery east', { near: far(P, 150), close: 14 }, (g) => g.at(32.4, 0, 15, -89, 1, (g) => cloister(g, 44, o)));
}

// ---- the great hall: a forest of columns under three roofs that come down low, open on all sides ----
function greatHall(P) {
  P.part('great hall', { near: far(P, 160), close: 5 }, function* (g) {
    g.push().move(0.2, 0, 17.4);
    vihara(g, { w: 17.4, l: 36, floor: 0.95, wall: 3.5, bays: 9, porch: [1, 0], aisles: 4, open: true, steps: 4, altar: false, brow: 1, dress: null, walls: OLD, columns: { r: 0.29, ...POST }, floorMat: ['tiles', 0x9a5a44, { age: 0.5 }], roof: { ...ROOF, h: 9.6, front: 2, back: 1, head: 4.1, chofaHeight: 2.5 } }); // prettier-ignore
    yield;
    // boards that hang under the eaves along both sides, painted with old tales
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        g.at(s * 8.45, 0.95, -16 + i * 4, s * 90, 1, (g) => {
          g.ink('teak', 0x4a2a1c, { age: 0.6 }).box(0, 2.0, 0, 3.8, 0.12, 0.14, { under: true });
          g.ink('mural', 0x8a7450, { age: 0.6 }).box(0, 2.12, 0, 3.8, 1.2, 0.06);
        });
    yield;
    // the golden tower at its end, in it the image of the Lan Thong
    g.at(0, 0.95, -13.4, 0, 1, (g) => tower(g, 7.4));
    if (g.fine) g.at(0, 0.95, -9.9, 0, 1, (g) => (g.ink('door', 0x5a1410, { age: 0.3 }).box(0, 0, 0, 3.4, 0.7, 0.7), g.at(0, 0.7, 0, 0, 1, (g) => offerings(g, 3)))); // prettier-ignore
    // a pulpit of gilded wood between the columns
    g.at(4.2, 0.95, -4, -90, 1, (g) => {
      g.ink('lacquer', 0x5a1a12, { age: 0.3 }).courses(square(1.6), lotus(1.3, 0.2));
      g.ink('gold', undefined, { age: 0.45, glow: 0.7 }).both((g) => g.box(0.62, 1.3, 0.62, 0.12, 1.7, 0.12).box(0.62, 1.3, -0.62, 0.12, 1.7, 0.12)); // prettier-ignore
      g.push().move(0, 3, 0).courses(square(1.6), [[0, 0], [0.12, 0.08], [-0.2, 0.3], [-0.1, 0.36], [-0.42, 0.62], [-0.34, 0.68], [-0.66, 1.05], [-0.78, 1.7]]).pop(); // prettier-ignore
    });
    g.pop();
  });
  // the altars are parts of their own: nobody sees every lotus of them from the other end of the hall
  for (const s of [-1, 1]) P.part('altar ' + (s < 0 ? 'left' : 'right') + ' of the tower', { near: 34, close: 2.5 }, (g) => g.at(0.2 + s * 3.75, 0.95, 5, 0, 1, (g) => altar(g, 2.4, 1.7, { manner: 'lanna', attend: false }))); // prettier-ignore
  for (const z of [6, 16, 26]) for (const s of [-1, 1]) P.lamp(s * 3.4, 3.7, z, 0.45, 0xffc478, { spark: false });
  P.lamp(0, 3.4, 8, 0.8, 0xffb458, { spark: false });
}
// A ku: a tower of gilded brick with an arch on each side, an image inside, its top in shrinking storeys. h: to the tip
function tower(g, h) {
  const k = h / 7.4,
    gilt = (age = 0.35) => g.ink('gold', undefined, { age, glow: 0.7 });
  g.push().grow(k);
  gilt().courses(square(3.4), lotus(0.9, 0.2));
  g.push().move(0, 0.9, 0);
  g.at(0, 0, 0.1, 0, 1, (g) => buddha(g, 1.75, { manner: 'lanna', base: 0.24, o: { glow: 0.8 } }));
  gilt();
  for (const a of [0, 90, 180, 270])
    g.at(0, 0, 0, a, 1, (g) => {
      g.box(1.18, 0, 1.18, 0.5, 2.5, 0.5);
      // a pointed arch with leaves of flame over it
      g.plate([[-0.95, 0], [-0.95, 1.7], [-0.7, 2.15], [0, 2.6], [0.7, 2.15], [0.95, 1.7], [0.95, 0], [1.25, 0], [1.25, 2.5], [0.5, 3], [0, 3.6], [-0.5, 3], [-1.25, 2.5], [-1.25, 0]], 1.34, 0.16); // prettier-ignore
    });
  let y = 2.5, w = 3; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const t = 0.72 - i * 0.09;
    gilt().push().move(0, y, 0).courses(square(w * 0.86), [[w * 0.07, 0], [w * 0.1, 0.08], [w * 0.02, 0.16], [-w * 0.05, 0.22], [-w * 0.05, t - 0.12], [w * 0.02, t]]).pop(); // prettier-ignore
    y += t;
    w *= 0.72;
  }
  g.round([[0.3, y], [0.36, y + 0.1], [0.2, y + 0.3], [0.1, y + 0.8], [0, y + 1.3]], 10).pop(); // prettier-ignore
  return g.pop();
}

// ---- the chedi: brick clad in sheets of copper and gold leaf that the rain has turned grey and green ----
function chedi(P) {
  const skin = (g, where) =>
    where === 'base' ? g.ink('stucco', 0xc8bfa8, { age: 0.6, glow: 0.9 })
      : where === 'spire' || where === 'tip' || where === 'neck' ? g.ink('gold', undefined, { age: 0.3, glow: 1 })
        : g.ink('bronze', where === 'bell' ? 0xb89c58 : 0xa08c56, { age: 0.55, glow: 1 }); // prettier-ignore
  P.part('chedi', { near: far(P, 400), close: 10 }, function* (g) {
    g.push().move(-0.3, 0, -17.7);
    relic(g, { steps: [[21.4, 0.8], [20.4, 3.2, 0.42], [17.8, 1.1], [16.6, 0.8]], body: [14.8, 7.2], corners: 3, tiers: [3, 6.5, 5, 6.7], bell: [4.15, 5.4], spire: 19.3, parasol: 1.5, skin, foot: skin }); // prettier-ignore
    yield;
    for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90 + 45, 1, (g) => g.at(0, 4, 12.9, 0, 1, (g) => parasol(g, 5.2, 0.8)));
    g.pop();
  });
  // round it the fence of bronze lances, and small shrines for the offerings
  // (the lances are too thin to hold anybody by themselves)
  P.bump({ walls: [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([a, b, c, d]) => [-0.3 + a * 11.25, -17.7 + b * 11.25, -0.3 + c * 11.25, -17.7 + d * 11.25, 0, 1.8]) }); // prettier-ignore
  P.part('fence of lances', { near: far(P, 90) }, (g) => {
    g.push().move(-0.3, 0, -17.7);
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        g.ink('stucco', 0xcfc4ac, STUCCO).box(0, 0, 11.25, 22.7, 0.45, 0.4);
        g.ink('bronze', 0x8a7648, { age: 0.5 });
        if (!g.fine) return g.box(0, 0.45, 11.25, 22.5, 1.2, 0.05);
        for (const y of [0.62, 1.4]) g.box(0, y, 11.25, 22.5, 0.07, 0.07, { under: true });
        for (let x = -11.2; x < 11.1; x += 0.4)
          g.box(x, 0.45, 11.25, 0.05, 1.3, 0.05).box(x, 1.75, 11.25, 0.11, 0.24, 0.03, { top: 0.1 });
        g.ink('stucco', 0xcfc4ac, STUCCO);
        for (const x of [-11.2, -3.75, 3.75]) g.box(x, 0.45, 11.25, 0.4, 1.35, 0.4).round([[0.16, 1.8], [0.24, 1.95], [0.14, 2.2], [0, 2.4]].map(([r, y]) => [r, y]), 8, {}); // prettier-ignore
      });
    g.pop();
    for (const [x, z, a] of [[-0.3, -4.9, 0], [12.6, -17.7, 90], [-13.2, -17.7, -90]]) g.at(x, 0.05, z, a, 1, (g) => incense(g)); // prettier-ignore
  });
  for (const [x, z] of [
    [-0.3, -4.4],
    [13, -18],
    [-13.4, -18],
  ])
    P.lamp(x, 3, z, 0.7, 0xffc070, { spark: false });
}

// ---- the lesser halls: to the north the open Nam Taem hall, to the south the closed hall of the Buddha, the others behind and before ----
function halls(P) {
  const at = (name, x, z, turn, o, inside, near = 70, more) => {
    P.part(name, { near, close: 5 }, function* (g) {
      g.push().move(x, 0, z).turn(turn);
      const H = vihara(g, { floor: 0.7, porch: [1, 0], front: 1, steps: 2, altar: false, dress: null, brow: 0.7, walls: OLD, ...o, columns: { r: 0.22, ...POST }, roof: { ...ROOF, front: 1, back: 1, chofaHeight: 1.6, ...o.roof } }); // prettier-ignore
      yield;
      more?.(g, H, o);
      g.pop();
    });
    P.part('altar of the ' + name, { near: 34, close: 2.5 }, (g) => g.at(x, 0, z, turn, 1, (g) => inside(g, null, o)));
  };
  const image = (h, w = h * 2.2, attend = true) => (g, H, o) => g.at(0, o.floor ?? 0.7, -o.l / 2 + 2.4, 0, 1, (g) => altar(g, w, h, { manner: 'lanna', attend })); // prettier-ignore
  at('Nam Taem hall', 21.7, -13.7, 0, { w: 8.8, l: 21.4, wall: 2.9, bays: 6, aisles: 2, open: true, roof: { h: 5.6, front: 2, head: 3.2 } }, image(1.7), 70, (g) => {
    // painted boards under the eaves, the oldest that are left in the north
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.at(s * 4.2, 0.7, -8.9 + i * 3.56, s * 90, 1, (g) => (g.ink('mural', 0x94784e, { age: 0.7 }).box(0, 1.75, 0, 3.4, 0.95, 0.06), g.ink('teak', 0x4a2a1c, { age: 0.6 }).box(0, 1.65, 0, 3.4, 0.1, 0.12, { under: true }))); // prettier-ignore
  }); // prettier-ignore
  at('hall of the Buddha', -20.3, -17.9, 0, { w: 8.8, l: 24, wall: 4.2, bays: 7, aisles: 2, windows: { w: 0.6, h: 1.5, y: 1.3 }, dress: 0x5a1610, roof: { h: 6, front: 2, head: 3.5 } }, image(3.1, 5.4, [2.85, 0.6])); // prettier-ignore
  at('hall behind the chedi', 2.1, -42.7, 0, { w: 6.6, l: 13, wall: 3.3, bays: 4, aisles: 0, windows: { w: 0.6, h: 1.3, y: 0.9 }, roof: { h: 4.2, head: 2.9 } }, image(1.6, 3.6), 45); // prettier-ignore
  at('ordination hall', -31, -38, 3.4, { w: 6.6, l: 15.4, wall: 3.5, bays: 5, aisles: 0, windows: { w: 0.6, h: 1.4, y: 0.9 }, roof: { h: 4.4, head: 3 } }, image(1.7, 3.8), 45); // prettier-ignore
  at('Ton Kaeo hall', 22.5, 17.9, 0, { w: 6.2, l: 14.6, wall: 2.8, bays: 4, aisles: 0, open: 'half', roof: { h: 4, head: 2.8 } }, image(1.5, 3.4), 45); // prettier-ignore
  at('south hall', -22.2, 14.8, -2.5, { w: 6.2, l: 15.2, wall: 2.9, bays: 4, aisles: 0, open: 'half', roof: { h: 4, head: 2.8 } }, image(1.5, 3.4), 45); // prettier-ignore
  // the shrine of the footprint: a white cube under a steep roof, in whose dark the chedi appears upside down on a cloth
  P.part('shrine of the footprint', { near: far(P, 90), close: 12 }, (g) => {
    g.push().move(-20, 0, -45.1).turn(3);
    g.ink('stucco', 0xe2d8c2, STUCCO).courses(square(4.8, 4.2), lotus(1.6, 0.26));
    hall(g.push().move(0, 1.6, 0), { style: 'lanna', w: 4, l: 3.6, floor: 0.05, wall: 2.6, bays: 1, porch: [0, 0], aisles: 0, front: 1, windows: false, steps: 0, altar: false, walls: OLD, roof: { ...ROOF, h: 3, front: 0, back: 0, chofaHeight: 1.1 } }); // prettier-ignore
    g.pop();
    g.ink('bricks', 0x9a5e48, { age: 0.6 });
    for (let i = 0; i < 9; i++) g.box(0, 0, 2.2 + ((9 - i) * 0.3) / 2, 1.2, (1.62 * (i + 1)) / 9, (9 - i) * 0.3, { no: 'z' });
    g.pop();
  });
  // the pavilion of the drum
  P.part('drum pavilion', { near: far(P, 80), close: 12 }, (g) => {
    g.at(-30.2, 0, 3.1, 90, 1, (g) => {
      sala(g, { style: 'lanna', w: 4, l: 5.6, floor: 0.5, wall: 2.7, roof: { ...ROOF, h: 2.4, board: 'teak' } });
      g.at(0, 0.5, 0.6, 90, 1, (g) => drum(g, 1.1));
      if (g.fine) for (const x of [-1, 1]) g.at(x, 3, -1.5, 0, 1, (g) => bell(g, 0.7));
    });
  });
  for (const [x, z] of [[21.7, -20], [-20.3, -26], [2.1, -46], [-31, -42], [22.5, 14], [-22.2, 10]]) P.lamp(x, 2.9, z, 0.45, 0xffb860, { spark: false }); // prettier-ignore
}

// ---- trees, lamps, what stands about ----
function around(P) {
  // the great bodhi tree outside the south wall leans on hundreds of poles that people have brought to it
  P.tree('fig', -58, 18, 19, { wide: 7 });
  P.part('props of the bodhi tree', { near: far(P, 110) }, (g) => {
    const y = P.ground(-58, 18);
    g.at(-58, y, 18, 0, 1, (g) => {
      g.ink('brick', undefined, { p: 0.3, q: 0.4, age: 0.6 }).round([[3, -0.6], [3, 0.7], [2.6, 0.7], [2.6, 0.4], [0, 0.45]], g.sides(24, 10)); // prettier-ignore
      props(g, 22, 4.4, 4.6);
      props(g, 14, 6.4, 5.2);
    });
  });
  const TREES = [[-32, 24, 'frangipani', 5], [-36, -2, 'mango', 9], [-32, -20, 'frangipani', 5], [27.6, 4.6, 'frangipani', 5.4], [14, -40, 'mast', 12], [24, -42, 'rain', 14], [-10, -48, 'fig', 13], [28.6, 30, 'trumpet', 8], [-34, 32, 'angsana', 11], [-16, 48, 'rain', 15], [18, 52, 'angsana', 13], [-26, 50, 'mast', 14], [32, 56, 'rain', 14]]; // prettier-ignore
  for (const [x, z, k, h] of TREES) P.tree(k, x, z, h, { wide: 4 });
  leaves(P, TREES.filter(([, z]) => z < 34).map(([x, z, k, h]) => [k, x, z, h]), 0.05); // prettier-ignore
  // the slope of the hill: old trees below the walls, bamboo and bushes between them, open where people come and where one sees the chedi
  const r = dice(1476);
  for (let i = 0; i < 74; i++) {
    const a = r() * 2 * PI, k = 1.02 + r() * 0.42, x = -5 + sin(a) * 41 * k + sin(a) * 6, z = -7 + cos(a) * 53 * k + cos(a) * 5; // prettier-ignore
    if ((abs(x) < 17 && z > 0) || hypot(x + 58, z - 18) < 11 || (x > -44 && x < 35 && z > -58 && z < 45)) continue;
    const kind = ['shrub', 'rain', 'shrub', 'mango', 'bamboo', 'shrub', 'tamarind', 'banana', 'angsana'][(r() * 9) | 0];
    P.tree(kind, x, z, { shrub: 1.2, bamboo: 7, banana: 3 }[kind] ?? 9 + r() * 6, { wide: 2 + r() * 4 });
  }
  P.part('beds', { near: far(P, 80) }, (g) => {
    for (const [x0, x1, z] of [[-9.6, -2.6, 36.2], [2.8, 9.8, 36.2]]) hedge(g, [[x0, z, 0.28], [x1, z, 0.28]], 0.5, 0.5, 0x4a6a2c, 0.4); // prettier-ignore
    for (const [x, z, a] of [[-15.4, 20, 90], [15, 24, -90], [15, 2, -90], [-15.6, -8, 90], [28, -34, -90]]) g.at(x, 0.04, z, a, 1, (g) => bench(g, 1.8, 'teak', 0x6a4430)); // prettier-ignore
  });
  P.copies('banners', { near: 70, far: 400 }, (g) => tung(g, 7, 0.48, COPY), [[-5, 38, 0xe8b84a], [5.4, 38, 0xf0ece0], [-14.8, 30, 0xd85a3a], [14.2, 30, 0xe8b84a], [-6.4, 58.6, 0xe8b84a], [6.6, 58.6, 0xe8b84a]].map(([x, z, c]) => [x, z > 50 ? FOOT : 0, z, 0, 1, c])); // prettier-ignore
  const strings = lanternStrings(P, 'lanterns', [[[-11, 3.6, 38], [-2.4, 3.8, 38]], [[2.4, 3.8, 38], [11.4, 3.6, 38]], [[-13, 3.4, -4.6], [12.4, 3.4, -4.6]]], { every: 1.4, sag: 0.3 }); // prettier-ignore
  P.part('lantern lines', { near: 60, solid: false }, (g) => strings(g));
  const posts = [[-15.6, 32], [14.8, 32], [-15.4, 4], [15.2, 6], [-15.4, -34.8], [14.8, -34.8], [-28, -10], [-8, -52], [22, -47], [-37, 20], [-6.4, 61, FOOT], [7, 62, FOOT]]; // prettier-ignore
  for (const [x, z, y = 0] of posts) P.lamp(x, y + 3, z, 0.5, 0xffc888);
  P.copies('lamp posts', { near: 60, far: 400 }, (g) => lampPost(g, 3.1, { style: 'lantern', colour: 0x2e2a26 }), posts.map(([x, z, y = 0]) => [x, y, z])); // prettier-ignore
  // the forecourt down to the road of the village, and the carriages that wait there for guests
  P.part('forecourt', { near: far(P, 160), solid: false }, (g) => {
    P.paving(g, [[-17, 57.8], [17, 57.8], [17, 69.8], [8, 71.9], [-17, 75.9]], { mat: 'sand', colour: 0xbfa884, ink: { age: 0.5 }, lift: 0.05 }); // prettier-ignore
    P.paving(g, [[-6.6, 57.7], [6.6, 57.7], [6.6, 72], [-6.6, 74.1]], { mat: 'bricks', colour: 0xa86a50, ink: { age: 0.6 }, lift: 0.07 }); // prettier-ignore
  });
  for (const [i, [x, z, a, o]] of [
    [-10.2, 66.6, 78, { trim: 0xd8a020 }],
    [-10.8, 63.4, 80, { body: 0x5a1416, trim: 0xf0e0b0, pony: { coat: 0x8a5a34, rest: true } }],
    [13.6, 63.4, 168, { body: 0x16302a, trim: 0xe0b040, seat: 0x2a4a3a, pony: { coat: 0x3a2418, rest: true } }],
  ].entries())
    // prettier-ignore
    P.part('carriage ' + i, { near: far(P, 70), close: 7 }, (g) => g.level > 0 && g.at(x, FOOT, z, a, 1, (g) => carriage(g, o)));
  // where one gets into the carriage that goes round the village, and its halt half way
  P.part('halts of the carriage', { near: far(P, 70) }, (g) => {
    const board = (g, w) => {
      g.ink('teak', 0x5a3a22, { age: 0.4 }).both((g) => g.box(w / 2 - 0.1, 0, 0, 0.1, 1.9, 0.1));
      P.sign(g.move(0, 1.05, 0.07), ['รถม้าชมหมู่บ้าน', 'CARRIAGE ROUND THE VILLAGE'], w, 0.75, { back: 0x4a1a1c, ink: 0xf2dca0 });
    };
    g.at(-5.4, FOOT, 68.4, 152, 1, (g) => board(g, 2.4));
    const [x, z] = HALT, y = P.ground(x, z); // prettier-ignore
    g.at(x - 1.6, y, z + 0.6, 180, 1, (g) => board(g, 2.4));
    g.at(x + 2.4, y, z + 0.5, 180, 1, (g) => bench(g, 1.8, 'teak', 0x7a5a3c));
  });
  round(P);
  // each for itself: they stand on both sides of who arrives
  for (const [i, [x, z, a, k]] of [
    [9.4, 61.4, -90, 'flowers'],
    [9.4, 64.8, -90, 'food'],
    [9.4, 68, -90, 'cloth'],
    [-8.4, 60, 90, 'fruit'],
  ].entries())
    // prettier-ignore
    P.part('stall ' + (i + 1), { near: far(P, 80), close: 14 }, (g) => g.at(x, FOOT, z, a, 1, (g) => stall(g, 2.2, { goods: k, seed: z | 0 })));
}

function life(P) {
  P.crowd(0.2, 25, 5, 2.4, { y: 0.95, turn: 180, hall: true });
  P.crowd(0.2, 14, 6, 3, { y: 0.95, turn: 180, hall: true });
  P.crowd(13, -20, 4, 2, { turn: -90 });
  P.crowd(-1, -4.6, 3, 1.6, { turn: 180 });
  P.crowd(21.7, -6, 3, 2, { y: 0.7, turn: 180, hall: true });
  P.crowd(-52, 24, 3, 2.4);
  P.crowd(1, 65, 7, 3.4, { y: FOOT, hall: false });
  P.crowd(-13.4, 68, 3, 1.4, { y: FOOT, turn: 90, hall: false }); // the drivers
  P.walk([[-12.9, 37], [-12.9, -34.4], [12.4, -34.4], [12.4, 37], [-12.9, 37]], { width: 1.4, perMetre: 0.05 }); // prettier-ignore
  P.sound('birds', -52, 8, 18, { r: 50 });
  P.sound('bell', -30, 2, 3, { r: 30, every: 17 });
  P.point({ id: 'hall', name: 'The great hall', local: 'วิหารหลวง', x: 0, z: 36, r: 5, kind: 'shrine', about: { en: 'Built probably in 1476 and open to all sides, so that wind goes through it and all who come can see the image. Painted boards hang under its low eaves against sun and rain.', th: 'สันนิษฐานว่าสร้างใน พ.ศ. 2019 เปิดโล่งทุกด้าน ลมพัดผ่านได้และทุกคนมองเห็นพระประธาน แผงไม้เขียนภาพใต้ชายคาต่ำช่วยกันแดดกันฝน' } }); // prettier-ignore
  P.point({ id: 'chedi', name: 'The great chedi', local: 'พระธาตุลำปางหลวง', x: 0, z: -4.4, r: 4, kind: 'shrine', about: { en: 'It stands 45 metres high, brick under sheets of copper and gold. In the bronze fence there is a hole that is told to come from a shot of the 1730s, when a hunter of the town drove out an army that had taken the temple.', th: 'สูง 45 เมตร ก่ออิฐหุ้มแผ่นทองแดงและทอง ที่รั้วสำริดมีรูซึ่งเล่ากันว่าเป็นรอยกระสุนในคริสต์ทศวรรษ 1730 เมื่อพรานชาวเมืองขับไล่ทัพที่ยึดวัดไว้' } }); // prettier-ignore
  P.point({ id: 'nam-taem', name: 'Viharn Nam Taem', local: 'วิหารน้ำแต้ม', x: 21.7, z: -1.4, r: 4, kind: 'shrine', about: { en: 'The painted hall of the early 16th century. What is left on its boards is among the oldest painting of the north.', th: 'วิหารภาพเขียนจากต้นคริสต์ศตวรรษที่ 16 ภาพที่เหลืออยู่บนแผงไม้นับเป็นจิตรกรรมเก่าแก่ที่สุดกลุ่มหนึ่งของภาคเหนือ' } }); // prettier-ignore
  P.point({ id: 'shadow', name: 'Shrine of the footprint', local: 'หอพระพุทธบาท', x: -20, z: -40.5, r: 4, kind: 'shrine', about: { en: 'Light falls through a small hole into the dark room and throws the chedi upside down on a white cloth.', th: 'แสงลอดรูเล็ก ๆ เข้าไปในห้องมืด ทำให้เห็นเงาพระธาตุกลับหัวบนผืนผ้าขาว' } }); // prettier-ignore
  P.point({ id: 'carriages', name: 'Horse carriages', local: 'รถม้าลำปาง', x: -7, y: FOOT, z: 68, r: 4, kind: 'view', about: { en: 'Lampang is the town of horse carriages. They came with the railway, to take guests from the station into town, and have never quite gone away.', th: 'ลำปางเป็นเมืองรถม้า รถม้ามาพร้อมกับรถไฟเพื่อรับแขกจากสถานีเข้าเมือง และไม่เคยหายไปจากเมืองนี้' } }); // prettier-ignore
  P.point({ id: 'bodhi', name: 'The bodhi tree on its props', local: 'ไม้ค้ำโพธิ์', x: -52, z: 18, r: 5, kind: 'view', about: { en: 'People of the north bring a carved pole to hold up an old bodhi tree, and with it, so they hope, their own long life.', th: 'ชาวเหนือนำไม้ค้ำแกะสลักมาค้ำต้นโพธิ์เก่าแก่ ด้วยหวังให้ชีวิตของตนยืนยาวตามไปด้วย' } }); // prettier-ignore
}
