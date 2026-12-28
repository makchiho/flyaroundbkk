// The bay of the Sail Rock: outlines from the open map, heights from the survey; the single blocks are strewn, not measured.
import { granite, block, boulder, over, strewn, dice } from '../granite.js';
import { within } from '../karst-field.js';
import { fleet, buoys, walkway } from '../andaman.js';
import { bench } from '../kit/parts.js';
import { overgrow } from '../animals/stones.js';
import { place, NORTH, HEAD, EAST, WAY, SAIL } from './place.js';
export { place };
const { max, min, hypot } = Math;
const SHAPES = [3, 8, 14, 21, 35].map(block);
const away = (L, x, z) => {
  let d = 1e9;
  for (let i = 1; i < L.length; i++) {
    const [a, b] = L[i - 1], [c, e] = L[i], u = c - a, v = e - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); // prettier-ignore
    d = min(d, hypot(x - a - u * t, z - b - v * t));
  }
  return d;
};
// where the forest comes down to the water south of the beach
const SOUTH = [[-84, 158], [-110, 186], [-145, 203], [-184, 222], [-217, 219], [-248, 208], [-282, 185], [-326, 160], [-399, 137]]; // prettier-ignore
export function build(P) {
  P.skin({ main: granite({ dark: '.25, .22, .18', light: '.43, .385, .32', own: 0.5, stain: 1, lichen: 1 }) });
  const land = (x, z) => max(-1.6, P.ground(x, z));
  const [sx, sz] = SAIL;
  // the slabs on which everything else lies; the first carries the Sail Rock and those who have climbed up to it
  const deck = [3, land(2, -107) + 0.5, -107, 20, [17, 6.5, 13]],
    slabs = SHAPES.map((_, i) => (i ? [] : [deck]));
  const clear = (x, z, r) =>
    away(WAY, x, z) > r + 1.6 && hypot(x - deck[0], z - deck[2]) > r + 13 && hypot(x - sx + 8, z - sz - 12) > r + 7;
  const add = (lists) => lists.forEach((l, k) => slabs[k].push(...l));
  const every = (x, z) => slabs.reduce((m, l, k) => l.reduce((m, q) => max(m, over(SHAPES[k], q, x, z)), m), land(x, z));
  add(strewn(SHAPES, [-255, -285, 140, -60], { on: (x, z) => within(HEAD, x, z) > 2, step: 21, size: [11, 17], flat: [0.35, 0.5], high: 0, ground: land, free: clear, seed: 5 })); // prettier-ignore
  add(strewn(SHAPES, [120, -285, 385, 335], { on: (x, z) => within(EAST, x, z) > 1, step: 21, size: [8, 14], flat: [0.4, 0.6], high: 0, ground: land, free: clear, seed: 6 })); // prettier-ignore
  // what lies on them, and in the sea before them
  const loose = strewn(SHAPES, [-262, -292, 146, -52], { on: (x, z) => within(NORTH, x, z) > -4 || (within(HEAD, x, z) < 3 && within(HEAD, x, z) > -5), step: 11.5, size: [3, 8.5], high: 0.45, ground: every, free: clear, share: 0.72, seed: 9 }), // prettier-ignore
    more = [
      strewn(SHAPES, [118, -290, 390, 340], { on: (x, z) => within(EAST, x, z) > -5, step: 15, size: [3, 8], high: 0.4, ground: every, share: 0.7, seed: 12 }), // prettier-ignore
      strewn(SHAPES, [-405, 125, -70, 240], { on: (x, z) => away(SOUTH, x, z) < 9, step: 9, size: [2.6, 7.5], high: 0.3, ground: land, share: 0.8, seed: 15 }), // prettier-ignore
      strewn(SHAPES, [-365, -205, -272, -175], { on: (x, z) => hypot((x + 343) / 17, (z + 189) / 9) < 1 || hypot((x + 288) / 10, (z + 198) / 6) < 1, step: 7, size: [5, 9], high: 0.2, ground: land, seed: 17 }), // prettier-ignore
    ];
  // the wall of blocks between the end of the beach and the deck, low enough to look over
  [[-17, -84, 7, 6, 6], [-4, -80, 6, 5.2, 5], [7, -84, 7.5, 5.5, 6.5], [-24, -95, 8, 7, 7], [-9, -93, 7.5, 6.5, 6.5], [17, -78, 5, 4, 4.4], [-30, -110, 8.5, 7.5, 7], [-20, -121, 9, 7, 8], [-13, -73, 4, 3.4, 3.4], [2, -71, 3.6, 2.6, 3], [16, -72, 4.4, 3.6, 4], [27, -70, 4, 3.4, 3.4], [30, -62, 2.8, 2.2, 2.4], [38, -92, 6, 5, 5.4], [30, -104, 6.5, 5.4, 6], [48, -84, 5, 4.6, 4.4], [60, -72, 4.4, 3.8, 4], [22, -66, 2.4, 1.8, 2], [44, -60, 2.6, 2, 2.2], [26, -118, 7, 6, 6], [-27, -84, 4.6, 3.8, 4]] // prettier-ignore
    .forEach(([x, z, a, b, c], i) => loose[i % SHAPES.length].push([x, land(x, z) + b * 0.42, z, (i * 77) % 360, [a, b, c]]));
  // under water: what has rolled into the bay, with clefts to swim through; corals and fish come by themselves (js/th/animals/reef.js)
  const SUNK = [
    [-96, -50, 4.6, 2.1, 3.2, 20], [-104.1, -47, 3.4, 1.7, 2.6, 70], [-99, -41.5, 4.2, 1.6, 2.4, 100], [-108, -40, 2.6, 1.9, 2.4, 10], [-112, -49, 3.8, 2.2, 3, 140], [-90, -42, 2.4, 1.2, 1.9, 60],
    [-117, -40, 2, 1, 1.6, 0], [-104, -34, 2.2, 1.1, 1.7, 45], [-120, -53, 3, 1.8, 2.2, 80], [-172, 38, 5, 2.2, 3.4, 30], [-180, 44, 3.6, 1.9, 2.8, 110], [-174, 47.5, 3, 1.4, 2.2, 75],
    [-166, 45, 2.6, 1.7, 2, 0], [-186, 36, 4, 2, 2.6, 160], [-179, 31, 2.4, 1.2, 1.9, 50], [-163, 34, 1.9, 0.9, 1.5, 20],
  ]; // prettier-ignore
  for (const [i, [x, z, a, b, c, t]] of SUNK.entries()) loose[i % SHAPES.length].push([x, P.ground(x, z) + b * 0.62, z, t, [a, b, c]]);
  overgrow(P, SUNK.map(([x, z, a, b, c, t], i) => [x, P.ground(x, z) + b * 0.62, z, t, [a, b, c], SHAPES[i % SHAPES.length]]), { free: [[-101.6, -52, 1.7], [-101.6, -50, 1.7], [-101.6, -48, 1.7]] }); // prettier-ignore
  SHAPES.forEach((s, k) => {
    const rows = [...slabs[k], ...loose[k], ...more.flatMap((l) => l[k])];
    P.copies(`granite ${k}`, { near: 24, close: 4, far: 700, solid: true }, boulder(s), rows);
  });
  const top = (x, z) =>
    [slabs, loose].reduce(
      (m, S) => S.reduce((m, l, k) => l.reduce((m, q) => max(m, over(SHAPES[k], q, x, z)), m), m),
      land(x, z),
    );
  // ---- the rock itself: broad below, blunt above, leaning out over the bay ----
  P.part(
    'sail',
    { near: 420, close: 60 },
    (g) =>
    g.at(sx, top(sx, sz) + 5, sz, 25, [5.6, 6.6, 3.5], boulder(block(4), { colour: 0xffffff, n: [5, 12, 26], bend: ([x, y, z]) => { const t = (y + 1) / 2; return [x * (1.1 - 0.5 * t * t) - 0.4 * t * t, y, z * (1.05 - 0.45 * t)]; } })), // prettier-ignore
  );
  // ---- the steps up to it ----
  const steps = WAY.slice(3),
    way = steps.map(([x, z], i) => [x, max(land(x, z) + (i ? 0.35 : 0.08), top(x, z) + 0.12), z]);
  P.part('steps', { near: 150, close: 24 }, (g) => {
    walkway(g, way, { w: 1.9, sides: [-1], mat: 'teak', colour: 0x8a7354, rail: 'rope', piles: 2.6, down: land });
    for (const [x, z, t] of [[8, 30, 250], [12, 38, 262]]) g.at(x, land(x, z), z, t, 1, (g) => bench(g, 1.8, 'teak', 0x7a5c3e)); // prettier-ignore
    g.at(26, land(26, 30), 30, 285, 1, (g) => {
      g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(1.35, -0.4, 0, 0.14, 2.5, 0.14));
      g.at(0, 1, 0.09, 0, 1, (g) => P.sign(g, ['อ่าวเกือก เกาะสิมิลัน', 'DONALD DUCK BAY', 'Mu Ko Similan National Park'], 2.7, 1.05, { back: 0x4a3018, ink: 0xf2dc9a })); // prettier-ignore
    });
  });
  // the forest stands in every gap
  const r = dice(77);
  for (let i = 0, n = 0; i < 1600 && n < 105; i++) {
    const x = -200 + r() * 330, z = -245 + r() * 185, y = land(x, z); // prettier-ignore
    if (
      (within(HEAD, x, z) < 5 && hypot(x - 30, z + 88) > 42) ||
      y < 2.2 ||
      top(x, z) > y + 0.6 ||
      away(WAY, x, z) < 3 ||
      hypot(x - sx + 12, z - sz - 16) < 20
    )
      continue;
    P.tree(n % 5 < 2 ? 'shrub' : ['fig', 'tamarind', 'mango'][n % 3], x, z, n % 5 < 2 ? 2 + 2 * r() : 6 + 7 * r(), { lamp: 0 });
    n++;
  }
  // ---- boats: they lie off the reef, and small ones bring the guests to the sand ----
  fleet(P, 'speedboats', 'speedboat', [[-62, -28, 285], [-74, -4, 292], [-82, 26, 280], [-70, 52, 300], [-118, 60, 270], [-150, -20, 284], [-134, 104, 310]]); // prettier-ignore
  fleet(P, 'longtails', 'longtail', [
    [-37, 22, 78],
    [-43, 44, 70],
    [-120, 16, 250],
  ]);
  fleet(P, 'tour boats', 'tourboat', [
    [-228, 34, 262],
    [-300, 96, 240],
  ]);
  buoys(
    P,
    'swimmers',
    [
      [-46, 70],
      [-78, 74],
      [-98, 112],
      [-104, 158],
    ],
    3.5,
  );
  // ---- life ----
  P.crowd(9, -103, 6, 3, { y: top(9, -103), turn: 230, who: 'beach', snap: { share: 0.6, hours: [7, 18] }, hours: [8, 17] });
  P.part('path', { near: 120, close: 0 }, (g) =>
    P.path(g, WAY.slice(0, 4), 1.8, { mat: 'sand', colour: 0xa58d6c, lift: 0.04, step: 2.5 }),
  );
  P.walk(way, { width: 0.8, perMetre: 0.09, who: 'beach', hours: [8, 17.5] });
  P.walk([[4, -20], [0, 20], [-14, 60], [-44, 116]].map(([x, z]) => [x, land(x, z), z]), { width: 6, perMetre: 0.08, who: 'beach', hours: [7, 18.5] }); // prettier-ignore
  P.sound('water', -30, 0.5, 40, { r: 110 });
  P.sound('water', -60, 0.5, -90, { r: 80 });
  P.sound('birds', 60, 12, -20, { r: 110 });
  P.point({ id: 'sail', name: 'The Sail Rock', local: 'หินเรือใบ', x: 9, y: top(9, -103), z: -103, r: 5, kind: 'view', about: 'A block of granite that stands on end on the others. Nobody put it there: the rain has carried off everything round it that was softer.' }); // prettier-ignore
  P.point({ id: 'bay', name: 'Donald Duck Bay', local: 'อ่าวเกือก', x: -6, y: land(-6, 24), z: 24, r: 6, kind: 'beach', about: 'Sand of ground coral, as fine as flour. Look at the rocks on the right from the water: beak, eye and hat.' }); // prettier-ignore
}
