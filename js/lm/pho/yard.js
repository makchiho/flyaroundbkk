// The shapes of Wat Pho. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Geo } from './mesh.js';
import * as C from './chedi.js';
import * as H from './halls.js';
import * as K from './court.js';
import * as P from './plan.js';
import { quarter } from './kuti.js';
import { market } from './market.js';
// glazes of the great chedis: body, every other tier, cornices, thin courses, colour of the edging (see china in shade.js)
const GLAZE = {
  white: { glaze: 0xf6f2ea, second: 0xece6d8, light: 0xfbf8f0, line: 0xe9dfc8, edge: 0.1 },
  green: { glaze: 0x176b43, second: 0x2a8258, light: 0xefe6cc, line: 0xd08a24, edge: 0.3 },
  yellow: { glaze: 0xdb8d14, second: 0xe3a232, light: 0xf6ecd2, line: 0x2f7a52, edge: 0.1 },
  blue: { glaze: 0x17357a, second: 0x274d94, light: 0xe9e4d4, line: 0xd9a636, edge: 0.1 },
};

// the smaller halls along the walls, by the square of the plan they stand in
const cells = {};
const cellOf = (x, y) => (cells[Math.floor((x + 4290) / 90) + ',' + Math.floor((y - 50) / 125)] ??= []);
for (const [x, y, l, w, a, h] of P.SALAS) cellOf(x, y).push((g, fine) => H.sala(g, [x, y, l, w, a], { h }, fine));
for (const c of P.CORNERS) cellOf(...c[0]).push((g, fine) => H.corner(g, ...c, fine));
for (const b of P.BELFRIES) cellOf(b[0], b[1]).push((g, fine) => H.belfry(g, ...b, fine));
// the parts, each with the distance at which it changes, and its pieces
const PARTS = [
  [300, [...P.GREAT.map(([x, y, c]) => (g, fine) => C.great(g.push().at(x, y, P.COURT.a), GLAZE[c], fine).pop())]],
  [170, [(g, fine) => K.chediCourt(g, fine, seat)]],
  [250, [H.ubosot, H.boundary]],
  ...[0, 1, 2, 3].map((k) => [130, [(g, fine) => H.vihara(g, k, fine), (g, fine) => H.cloister(g, fine, seat, k)]]),
  [270, [H.reclining]],
  [80, [H.recliningRoom]],
  [230, [H.study, H.mondop]],
  ...Object.values(cells).map((c) => [82, c]),
  [120, [K.gardens, K.pond]],
  [135, [quarter, K.walls, K.tents]],
  [135, [market]],
]; // prettier-ignore
let images = []; // seated figures in the galleries: x, y, height, turn
function seat(g, x, y, z) {
  const m = g.m;
  images.push([
    m[0] * x + m[6] * z + m[9],
    -(m[2] * x + m[8] * z + m[11]),
    y + m[10],
    Math.atan2(-m[2], m[0]) + Math.PI,
    1,
    0xffffff,
  ]);
}
// the small things of which there are many
const MODELS = {
  small: C.small,
  gate: C.gate,
  guard: (g, fine) => C.guard(g, 0, fine),
  sage: (g, fine) => C.guard(g, 1, fine),
  pagoda: C.pagoda,
  image: C.image,
  topiary: C.topiary,
  pot: C.pot,
  lamp: C.lamp,
};
function bounds(g, from) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = from; i < g.n; i++)
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k], g.P[i * 3 + k]);
      b[k + 3] = Math.max(b[k + 3], g.P[i * 3 + k]);
    }
  return b;
}
/** the whole site in its light version, part after part; last: the number of the group of copies */
export function plain(last) {
  const g = new Geo(25, 40000),
    lists = K.lists(P.FIVES.flatMap(([x, y]) => C.places(x, y, H.UBOSOT.a, 0xf0ede2)));
  K.paving(g, P.PRECINCT, 8, 0.14, K.groundTint);
  P.FIVES.forEach(([x, y]) => C.five(g, x, y, H.UBOSOT.a));
  const parts = PARTS.map(([near, pieces], i) => {
    g.chunk = i;
    const n = g.n,
      from = g.i;
    for (const f of pieces) f(g, false);
    return { near, from, to: g.i, box: bounds(g, n) };
  });
  g.chunk = last;
  const from = g.i;
  for (const [x, y, h, a, s, c] of lists.small) C.smallest(g.push().at(x, y, a, h).size(s), c).pop();
  for (const [x, y, h, a, s] of lists.gate) C.farGate(g.push().at(x, y, a, h).size(s)).pop();
  return { all: g.raw(), parts, crowdOf: { from, to: g.i }, lists };
}
/** part number i in full, and the seated figures in its galleries */
export function part(i) {
  images = [];
  const g = new Geo(i, 30000);
  for (const f of PARTS[i][1]) f(g, true);
  return { shape: g.raw(), images };
}
export const models = () =>
  Object.fromEntries(
    Object.entries(MODELS).map(([k, f]) => [
      k,
      [true, false].map((fine) => {
        const one = new Geo(8, 2000);
        f(one, fine);
        return one.raw();
      }),
    ]),
  );
