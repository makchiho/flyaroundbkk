// Wat Phra Kaeo and Wat Phra That in the old city of Kamphaeng Phet. Feet of chedis and halls and the paved way round them stand where the open map has
// them; the number of lions, images and elephants after what is written about the temples; every height is worked out from the plan.
import { dice } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
import { groups } from '../groups.js';
import { indented, lotus, square, step } from '../kit/outline.js';
import * as S from '../sukhothai-mahathat/forms.js';
import { guard, lime, offering, stone } from '../si-satchanalai/guard.js';
import { columns, floor, stairs } from '../si-satchanalai/courts.js';
import * as K from './stone.js';
import { place } from './place.js';
export { place };
const { sin, cos, PI, hypot } = Math;
const THAT = 11; // the line of Wat Phra That lies so far beside that of Wat Phra Kaeo
const TOP = 1.7; // the great platform in the east
// small chedis: x, z, breadth of the foot, kind
// prettier-ignore
const SMALL = [
  [10, -125.1, 4.9, 'ring'], [13.8, -110.4, 4.9, 'bell'], [-12.4, -66, 4.1, 'bell'], [-12.3, -60.1, 3.6, 'foot'], [-18.1, -57.8, 4, 'corner'], [-12.2, -53.6, 4, 'bell'], [-17.6, -52, 3.9, 'ring'],
  [-12.7, -42.1, 3.8, 'corner'], [-15.4, -37.6, 4.2, 'bell'], [-14.9, -30.2, 5.1, 'bell'], [-14.7, -23.3, 4.6, 'ring'], [1.1, -18, 5, 'corner'], [-19.8, -1.6, 5, 'ring'], [-13.6, 3.2, 6, 'bell'], [45.9, 139.5, 5.3, 'bell'],
];
// halls: x, z, breadth, length, height of the floor, columns to a row (0: none), how far out the rows stand
// prettier-ignore
const HALLS = [
  [2.5, -88, 9.6, 14, 0.9, 5, 3.1], [-17, -13.2, 5.4, 9.4, 0.5, 3, 1.9], [-23.7, -12.2, 5, 13.4, 0.7, 4, 1.8], [-29, -5.8, 4.4, 12, 0.5, 4, 1.6], [0.8, 33, 13.4, 24, 1.1, 7, 3], [45.6, 154, 8, 16, 0.6, 5, 2.6],
];
const round4 = (n, d, w, f) => Array.from({ length: n * 4 }, (_, i) => { const a = (((i / n) | 0) * PI) / 2, u = ((i % n) - (n - 1) / 2) * w; return f([u * cos(a) + d * sin(a), d * cos(a) - u * sin(a), ((i / n) | 0) * 90], i); }); // prettier-ignore

export function build(P) {
  P.flood(0xffb566, 1.05, 22);
  // ---- the paved way round it all, and where feet have worn the lawn ----
  P.part('ways', { solid: false, near: 160 }, (g) => {
    const slabs = (l) => P.path(g, l, 2.3, { mat: 'slabs', colour: 0x9a8c7c, ink: { age: 0.6 }, lift: 0.06, step: 3 });
    slabs([[-36.6, -140], [-36.6, 209.2], [-34, 322.5], [52.5, 322.8], [52, 209.2], [22.6, 209], [22.8, 52.8], [23, -46], [23.4, -140], [-36.6, -140]]); // prettier-ignore
    slabs([
      [-36, -45.8],
      [23, -45.8],
    ]);
    slabs([
      [-36, 52.8],
      [22.8, 52.8],
    ]);
    slabs([
      [-36, 209.2],
      [22.6, 209],
    ]);
    const worn = (l, w = 1.6) => P.path(g, l, w, { mat: 'laterite', colour: 0x7f6350, ink: { age: 0.5, q: 0.35 }, lift: 0.04, step: 3, smooth: 5 }); // prettier-ignore
    worn([
      [9.4, -46],
      [10.5, -58],
      [11.5, -72],
      [11, -92],
      [9.8, -103],
    ]);
    worn([
      [9.4, -46],
      [11, -20],
      [11.5, 0],
      [11, 18],
      [11.5, 40],
      [9, 52],
    ]);
    worn(
      [
        [1, 52],
        [1, 57],
      ],
      2.4,
    );
    worn(
      [
        [1, 121.5],
        [1.5, 150],
        [6, 190],
        [THAT, 212],
      ],
      2.2,
    );
    worn([[THAT, 212], [27, 222], [31, 243], [27, 262], [24, 285], [THAT, 303], [-2, 285], [-6, 262], [-9, 243], [-5, 222], [THAT, 212]]); // prettier-ignore
  });
  // ---- the fence of standing stones ----
  const gates = [[1, -134.5, 2.2], [1, 128, 2.6], [-32.8, -45.8, 2, 90], [20, -45.8, 2, 90], [-32.8, 52.8, 2, 90], [20, 52.8, 2, 90]]; // prettier-ignore
  P.part('fence north', { near: 90, close: 0 }, (g) => K.fence(P, g, [[20, 128], [20, -134.5], [1, -134.5]], gates, 3)); // prettier-ignore
  P.part('fence south', { near: 90, close: 0 }, (g) => K.fence(P, g, [[1, -134.5], [-32.8, -134.5], [-32.8, 128], [20, 128]], gates, 5, 1.25, false)); // prettier-ignore
  const inner = [[THAT, 213.5, 2.4], [THAT, 318.5, 2.8]]; // prettier-ignore
  P.part('fence of the relic', { near: 90, close: 0 }, (g) => K.fence(P, g, [[-28, 318.5], [48, 318.5], [48, 213.5], [-28, 213.5], [-28, 318.5]], inner, 7, 1.35)); // prettier-ignore

  // ---- the chedi of the elephants, thirty-two once, eight to a side ----
  P.part('chedi of the elephants', { near: 420, close: 40 }, function* (g) {
    yield* K.herd(g.push().move(-0.7, 0, -116));
    g.pop();
  });
  const r = dice(29), beasts = [], left = []; // prettier-ignore
  const { w: W, y: Y } = K.HERD;
  round4(8, W / 2 + 0.72, W / 8 - 0.02, ([x, z, turn], i) => {
    // most of them are gone; the side towards the hall was made good again
    const state = i < 8 ? [1, 0, 0, 1, 0, 0, 0, 2][i] : [3, 5, 3, 2, 5, 3, 1, 5, 2, 3][(r() * 10) | 0];
    if (state < 5) beasts.push([x - 0.7, Y, z - 116, turn, 1, state]);
    else left.push([x - 0.7, Y, z - 116, turn]);
  });
  const far = { near: 30, far: 500, close: 8, solid: true };
  [0, 1, 2, 3].forEach((s) => P.copies(`elephant ${s}`, far, (g) => guard(g, 1.42, s, { seed: s + 5 }), beasts.filter((q) => q[5] === s).map((q) => q.slice(0, 5)))); // prettier-ignore
  P.copies('stump of an elephant', far, (g) => (stone(g, 0.6).box(0, 0, -0.35, 0.8, 0.5, 0.7, { top: 0.9 }), g.box(-0.2, 0.5, -0.45, 0.35, 0.3, 0.4, { top: 0.8 })), left); // prettier-ignore

  // ---- the feet of the tall standing image, before a hall with a great pedestal ----
  P.part('feet', { near: 160, close: 18 }, (g) => (g.at(2.2, 0, -100.5, 0, 1, (g) => K.feet(g)), g.at(2.5, 0.9, -92.3, 0, 1, (g) => K.pedestal(g, 4.6, 3.4, 1.3)))); // prettier-ignore

  // ---- the three ----
  P.part('hall of the three', { near: 240, close: 26 }, function* (g) {
    floor(P, g, 2, -62.4, 15.4, 19, 0, 0.75);
    stairs(P, g, 2, -53, 3.2, 0.75);
    g.at(3.1, 0.75, -64.4, 0, 1, (g) => K.pedestal(g, 11.4, 4.6, 1.35));
    g.at(-1.2 + 3.1, 0.75, -58.2, 0, 1, (g) => K.pedestal(g, 10.4, 2.7, 0.55));
    yield;
    const face = { manner: 'ayutthaya', flame: 0.5, age: 0.8, colour: 0xa3967f };
    for (const [x, h, t] of [[0.3, 4.5, 2], [5.9, 4.6, -2]]) (g.at(x, 2.1, -64.7, t, 1, (g) => S.image(g, h, { pose: 'earth', ...face })), yield); // prettier-ignore
    g.at(1.9, 1.3, -58.2, 0, 1, (g) => S.image(g, 9.2, { pose: 'reclining', ...face }));
  });
  // ---- the rows of the worn ones: on long pedestals, in halls, before chedis ----
  const cores = [[], [], [], []];
  const sit = (x, y, z, turn, size, state) => cores[state].push([x, y, z, turn, size]);
  const LONG = [[2.5, -77.3, 13, 2, 0.7, 6, 0], [-8.8, -13.8, 1.9, 9.6, 0.65, 5, 90], [-24, -52, 2.1, 13, 0.7, 6, 90]]; // prettier-ignore
  P.part('long pedestals', { near: 140, close: 16 }, (g) => LONG.forEach(([x, z, w, l, h]) => g.at(x, 0, z, 0, 1, (g) => K.pedestal(g, w, l, h)))); // prettier-ignore
  LONG.forEach(([x, z, w, l, h, n, turn], k) => {
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * (turn ? l : w) * 0.97;
      sit(turn ? x : x + u, h, turn ? z + u : z, turn + (r() - 0.5) * 6, 0.94 + 0.12 * r(), [1, 2, 0, 1, 3, 2, 1, 0][(i * 3 + k * 2) % 8]); // prettier-ignore
    }
  });
  for (const [x, y, z, turn, size, state] of [[-17, 0.5, -16.5, 0, 1.35, 1], [-23.7, 0.7, -17, 0, 1.5, 0], [-29, 0.5, -10, 0, 1.2, 2], [2.5, 2.2, -92.4, 0, 1.85, 1], [45.6, 0.6, 147.6, 0, 1.4, 2]]) sit(x, y + 0.35, z, turn, size, state); // prettier-ignore
  P.part('single pedestals', { near: 120, close: 14 }, (g) => {
    for (const [x, y, z, w] of [[-17, 0.5, -16.5, 2.4], [-23.7, 0.7, -17, 2.6], [-29, 0.5, -10, 2.2], [45.6, 0.6, 147.6, 2.5]]) g.at(x, y, z, 0, 1, (g) => K.pedestal(g, w, w * 0.8, 0.35)); // prettier-ignore
  });

  // ---- the great chedi ----
  P.part('great chedi', { near: 480, close: 44 }, (g) => K.great(g));
  const lions = [[], [], []];
  round4(8, K.LIONS.w / 2 - 0.05, K.LIONS.w / 8 - 0.03, ([x, z, turn], i) => {
    const s = [2, 0, 1, 2, 3, 1, 0, 2, 3, 2, 1][(i * 5 + 1) % 11];
    if (s < 3) lions[s].push([x, K.LIONS.y + 0.3, z, turn]);
  });
  lions.forEach((l, s) => P.copies(`lion ${s}`, { near: 24, far: 260, close: 7, solid: true }, (g) => K.lion(g, s), l)); // prettier-ignore
  const ring = (R) => Array.from({ length: 16 }, (_, i) => { const a = (i + 0.5) * (PI / 8); return [R * sin(a), K.RING.y, R * cos(a), (i + 0.5) * 22.5]; }); // prettier-ignore
  P.copies('alcove', { ground: 0, near: 40, far: 600, solid: true }, K.alcove, ring(K.RING.r - 0.12));
  ring(K.RING.r - 0.02).forEach(([x, y, z, turn], i) => [1, 4, 5, 9, 12, 14].includes(i) || sit(x, y + 0.12, z, turn, 0.98, [1, 2, 3][i % 3])); // prettier-ignore

  // ---- the cell with the worn image that looks at the chedi, and the hall behind it ----
  P.part('cell', { near: 200, close: 20 }, (g) => {
    g.at(1.9, 0, 14.6, 0, 1, (g) => S.base(g, 7, 8.2, 0.8, { steps: 2, mat: 'laterite', plaster: 0 }));
    g.at(1.9, 0.8, 14.6, 180, 1, (g) => {
      // three walls of blocks, open towards the chedi
      for (const [x, z, l, turn, seed] of [[0, -3, 5.6, 0, 3], [-2.6, -0.2, 5.2, 90, 4], [2.6, -0.2, 5.2, 90, 5]]) g.at(x, 0, z, turn, 1, (g) => S.ruinWall(g, l, 3.4, 0.7, { seed, mat: 'laterite', colour: 0x6f5344, plaster: 0.05, low: 0.4, grass: 0.6 })); // prettier-ignore
      g.at(0, 0, -1, 0, 1, (g) => K.pedestal(g, 3.2, 2.5, 0.6));
    });
  });
  sit(1.9, 1.4, 15.5, 180, 2.1, 0);
  const rows = { tall: [], mid: [], low: [] };
  P.part('halls', { near: 260 }, (g) => {
    HALLS.forEach(([x, z, w, l, h]) => (floor(P, g, x, z, w, l, 0, h), stairs(P, g, x, z + l / 2 - 0.35, Math.min(3, w * 0.4), h))); // prettier-ignore
    stairs(P, g, 0.8, 21.4, 3, 1.1, 180);
    g.at(0.8, 1.1, 24.6, 0, 1, (g) => K.pedestal(g, 5.6, 3, 0.9));
  });
  sit(0.8, 2, 24.5, 0, 2.2, 1);
  HALLS.forEach(([x, z, w, l, y, n, a], i) => n && columns(rows, { x, z: z + 1, l: l - 3, y, n, a, b: w > 12 ? a + 2.6 : 0, seed: 40 + i, k: w > 8 ? 0.95 : 0.7 })); // prettier-ignore

  // ---- the platform in the east: throne, pedestal, ordination hall, fore hall ----
  P.part('platform', { near: 320 }, function* (g) {
    g.at(0, 0, 88.5, 0, 1, (g) => stone(g, 0.55).courses(square(25, 63), [[0.3, 0], [0.3, 0.3], [0.05, 0.42], [0, TOP - 0.5], [0.2, TOP - 0.4], [0.2, TOP - 0.15], [0.3, TOP]])); // prettier-ignore
    g.ink('lawn', 0x6a6a38, { p: 0.5 }).at(0, TOP + 0.015, 88.5, 0, 1, (g) => g.flat(square(24.6, 62.4), 0));
    for (const x of [-5.4, 5.4]) stairs(P, g, x, 119.9, 3, TOP);
    stairs(P, g, 0, 57.1, 3.4, TOP, 180);
    for (const s of [-1, 1]) stairs(P, g, s * 12.4, 79.5, 2.6, TOP, s * 90);
    yield;
    // the throne of many corners at the west end, on which the Emerald Buddha is said to have sat
    g.at(-0.6, TOP, 65.7, 0, 1, (g) => {
      stone(g, 0.45).courses(square(10.6), step(0.45, 0));
      S.brick(g, 0.45, 0.4);
      g.move(0, 0.45, 0).courses(indented(8.6, 3, 0.1), lotus(1.5, 0.35));
      g.move(0, 1.5, 0).courses(indented(6.6, 3, 0.1), lotus(1.2, 0.28));
      g.move(0, 1.2, 0);
      const d = dice(8);
      for (let i = 0; i < 9; i++) g.box((d() - 0.5) * 3.6, -0.02, (d() - 0.5) * 3.6, 0.7 + d(), 0.25 + d() * 0.6, 0.6 + d(), { top: 0.9 }); // prettier-ignore
    });
    yield;
    g.at(0, TOP, 78.6, 0, 1, (g) => K.pedestal(g, 5.4, 4, 1.2));
    floor(P, g, 1, 92.5, 17.8, 18, TOP, 0.9);
    for (const s of [-1, 1]) stairs(P, g, 1 + s * 4, 101.2, 2.4, TOP + 0.9, 0, { low: TOP });
    g.at(1, TOP + 0.9, 86.6, 0, 1, (g) => K.pedestal(g, 6, 3.2, 1));
    floor(P, g, -5.2, 111.6, 9.4, 9.6, TOP, 0.5);
  });
  sit(0, TOP + 1.2, 78.7, 0, 2.6, 1);
  sit(1, TOP + 1.9, 86.6, 0, 2.3, 2);
  columns(rows, { x: 1, z: 94, l: 13, y: TOP + 0.9, n: 5, a: 3, b: 6.4, seed: 51 });
  columns(rows, { x: -5.2, z: 111.6, l: 8, y: TOP + 0.5, n: 3, a: 2.6, seed: 52, k: 0.8 });
  // stones that mark the holy ground stand round the ordination hall
  P.copies('boundary stone', { near: 26, far: 140, solid: true }, (g) => (stone(g, 0.5).box(0, 0, 0, 0.8, 0.35, 0.6, { top: 0.9 }), lime(g, 0.8, 0x7c7468).plate([[-0.3, 0.35], [0.3, 0.35], [0.24, 0.62], [0.34, 0.95], [0, 1.4], [-0.34, 0.95], [-0.24, 0.62]], 0.06, 0.12)), [[-10, 82], [11.3, 82], [-10, 92.5], [11.3, 92.5], [-10, 104.4], [11.3, 104.4], [1, 104.8], [5.5, 80]].map(([x, z], i) => [x, TOP, z, i < 6 ? 90 : 0])); // prettier-ignore

  // ---- Wat Phra That ----
  P.part('relic chedi', { near: 480, close: 44 }, function* (g) {
    yield* K.relic(g.push().move(THAT, 0, 242.9));
    g.pop();
  });
  P.part('gallery', { near: 200 }, (g) => {
    // the foot of the gallery round it, and the hall before it
    for (const [x, z, w, l] of [[-13, 0, 4.6, 30.6], [13, 0, 4.6, 30.6], [0, -13, 21.4, 4.6], [0, 13, 21.4, 4.6]]) floor(P, g, THAT + x, 242.9 + z, w, l, 0, 0.55, { steps: 1 }); // prettier-ignore
    floor(P, g, THAT, 276, 16.4, 33, 0, 1.2);
    for (const s of [-1, 1]) stairs(P, g, THAT + s * 4, 292.1, 2.8, 1.2);
    g.at(THAT, 1.2, 264.2, 0, 1, (g) => K.pedestal(g, 6.4, 3.6, 1.1));
    for (const x of [-8.3, 2 * THAT + 8.3]) g.at(x, 0, 293.8, 0, 1, (g) => S.base(g, 8.6, 8.6, 0.9, { steps: 3, mat: 'laterite', plaster: 0 })); // prettier-ignore
  });
  sit(THAT, 2.3, 264.1, 0, 2.4, 2);
  columns(rows, { x: THAT, z: 278, l: 27, y: 1.2, n: 7, a: 3.2, b: 6.2, seed: 61 });
  P.part('two before the hall', { near: 300, close: 30 }, (g) => {
    g.at(-8.3, 0.9, 293.8, 0, 1, (g) => S.bellChedi(g, 11.4, { p: 0.6, q: 0.4 }));
    g.at(2 * THAT + 8.3, 0.9, 293.8, 0, 1, (g) => S.bellChedi(g, 11.4, { p: 0.5, q: 0.55, broken: 0.5 }));
  });
  // short pillars of the gallery
  const posts = round4(9, 14.2, 3.4, ([x, z], i) => [THAT + x, 0.55, 242.9 + z, i * 7, [0.62, 0.42 + 0.3 * r(), 0.62]]).filter(() => r() < 0.62); // prettier-ignore
  P.part('pool', { solid: false, near: 160 }, (g) => S.pond(P, g, [[-3, 335], [25, 335], [25, 342], [-3, 342]], -0.6)); // prettier-ignore
  P.copies('lotus', { near: 22, far: 130, cast: false }, (g) => S.lotusPatch(g, 4, undefined, true), S.afloat(S.lotusRows(P, [[-1.5, 336.2], [23.5, 336.2], [23.5, 340.8], [-1.5, 340.8]], -0.58, { every: 1.9, seed: 8, keep: (x) => 0.4 + 0.4 * sin(x * 0.4) }), [[-3, 335], [25, 335], [25, 342], [-3, 342]])); // prettier-ignore

  // ---- what there are many of ----
  for (const kind of ['bell', 'ring', 'corner', 'foot']) P.copies(`small chedi, ${kind}`, { near: 44, far: 600, close: 13, solid: true }, (g) => K.small(g, kind), SMALL.filter((q) => q[3] === kind).map(([x, z, w], i) => [x, 0, z, (i % 4) * 90, w / 4])); // prettier-ignore
  cores.forEach((l, s) => P.copies(`worn image ${s}`, { near: 30, far: 420, close: 9, solid: true }, (g) => K.core(g, 1.5, s, s + 3), l)); // prettier-ignore
  const col = { near: 32, far: 600, solid: true };
  P.copies('tall column', col, (g) => S.pillar(g, 0.4, 4.6, { seed: 4 }), rows.tall);
  P.copies('column', col, (g) => S.pillar(g, 0.38, 3, { seed: 9 }), rows.mid);
  P.copies('stump', col, (g) => S.pillar(g, 0.38, 1.3, { seed: 6 }), [...rows.low, ...posts]);
  P.copies('offering', { near: 22, far: 90, solid: true }, offering, [[-1.6, 0.75, -55.6, 0, 0.6], [5.4, 0.75, -55.6, 0, 0.6], [-2.4, TOP, 82.4, 0, 0.8], [2.4, TOP, 82.4, 0, 0.8]]); // prettier-ignore

  // ---- trees: old ones that spread over the lawn, clear of every foot ----
  const keep = [[-0.7, -116, 14], [2, -63, 14], [2.5, -89, 12], [0, 0, 15], [1.9, 14.6, 8], [0.8, 33, 16], [0, 66, 17], [0, 92, 20], [0, 112, 16], [THAT, 243, 22], [THAT, 276, 21], [-8.3, 294, 9], [30.3, 294, 9], ...SMALL.map((q) => [q[0], q[1], 5.5]), ...HALLS.map((q) => [q[0], q[1], q[3] / 2 + 2])]; // prettier-ignore
  const KIND = ['rain', 'tamarind', 'angsana', 'rain', 'fig', 'royal'], d = dice(91); // prettier-ignore
  for (const [x, z, h] of [[16, -92, 19], [-22, -118, 18], [-26, -96, 20], [-14, -88, 15], [15.5, -58, 17], [-28, -68, 19], [16, -30, 18], [-27, -34, 20], [16, 22, 19], [-20, 22, 18], [-27, 40, 21], [15, 47, 15], [17.2, 74, 17], [-23, 66, 19], [-27, 92, 20], [-22, 112, 18], [14, 136, 20], [-14, 138, 21], [-28, 160, 19], [10, 168, 18], [-8, 186, 20], [16, 196, 17], [-22, 226, 19], [42, 222, 20], [44, 256, 18], [-22, 268, 21], [43, 284, 19], [-20, 308, 17], [40, 310, 16], [-38, -100, 20], [27.5, -80, 21], [28, 2, 20], [-40, 10, 21], [28, 96, 22], [34, 180, 19], [-40, 128, 20], [-39, 250, 20]]) // prettier-ignore
    if (!keep.some((k) => hypot(k[0] - x, k[1] - z) < k[2])) P.tree(KIND[(d() * KIND.length) | 0], x, z, h, { wide: 4.5 + 2.5 * d() }); // prettier-ignore
  for (const [x, z] of [[11.5, -50.5], [-8.5, -47.5], [9, 132], [-7, 132], [20, 323.5]]) P.tree('frangipani', x, z, 4.6); // prettier-ignore

  // ---- lamps, benches, boards, people ----
  for (const [x, z, y] of [[7, -54, 1.6], [-3, -54, 1.6], [9, 9, 1.2], [-9, -9, 1.2], [9, -9, 1.2], [-9, 9, 1.2], [6, -108, 1.2], [-8, -108, 1.2], [6, 82, 2.8], [-6, 82, 2.8], [THAT - 10, 254, 1.4], [THAT + 10, 254, 1.4], [THAT, 296, 1.5], [1, 27, 2.1], [-15, -26, 1.2]]) P.lamp(x, y, z, 0.5, 0xffb870, { spark: false }); // prettier-ignore
  // in groups: from afar there is nothing of them, and as one part with the benches phones never drew the last
  groups(P, 'rubble', { near: 90, within: 30 }, (g) => {
    for (const [x, z, R, n, s] of [[8, -106, 2, 14, 1], [-9, 6, 1.8, 12, 2], [9, 57, 2, 13, 3], [-14, 100, 2.4, 14, 4], [22, 258, 2.2, 14, 5], [-8, -72, 1.6, 10, 6]]) g.at(x, 0, z, 0, 1, (g) => S.rubble(g, R, n, { seed: s, mat: 'laterite', colour: 0x6f5344 })); // prettier-ignore
  });
  P.part('about', { near: 90 }, (g) => {
    for (const [x, z, a] of [[14.5, -48.5, 180], [-6.5, -48.5, 180], [16.5, 6, -90], [21.8, 246, -90], [-20, 131.5, 0]]) g.at(x, 0, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    for (const [x, z, a, ...text] of [[7, 132, 0, 'วัดพระแก้ว', 'WAT PHRA KAEO'], [17.5, 325.5, 0, 'วัดพระธาตุ', 'WAT PHRA THAT'], [13.6, -44.4, 0, 'วัดพระแก้ว', 'WAT PHRA KAEO']]) g.at(x, 0, z, a, 1, (g) => (stone(g, 0.3).box(0, 0, 0, 3.2, 0.8, 0.55), P.sign(g.move(0, 0.85, 0), text, 2.8, 0.75, { back: 0x4e3626, ink: 0xf2e4c4 }))); // prettier-ignore
  });
  P.crowd(3.4, -49.6, 4, 1.8, { turn: 180 });
  P.crowd(9.6, -6, 2, 0.9, { turn: -90 });
  P.crowd(6, -106, 2, 0.8, { turn: 200 });
  P.crowd(1, 108, 3, 1.4, { y: TOP, turn: 180 });
  P.crowd(THAT, 302, 3, 1.6, { turn: 180 });
  P.walk([[9.4, -46], [10.5, -58], [11.5, -72], [11, -92], [9.8, -103]], { width: 1.2, perMetre: 0.03 }); // prettier-ignore
  P.walk([[9.4, -46], [11, -20], [11.5, 0], [11, 18], [11.5, 40], [9, 52]], { width: 1.2, perMetre: 0.03 }); // prettier-ignore
  P.walk(
    [
      [1, 128],
      [1.5, 150],
      [6, 190],
      [THAT, 212],
    ],
    { width: 1.8, perMetre: 0.03 },
  );
  P.walk(
    [
      [-36.6, -46],
      [-36.6, 52],
      [-36.6, 209],
    ],
    { width: 1.8, perMetre: 0.015 },
  );
  for (const [x, z] of [[14, -80], [-24, 0], [16, 70], [30, 230]]) P.sound('birds', x, 10, z, { r: 90 }); // prettier-ignore

  // ---- to look at ----
  P.point({ id: 'three', name: 'The three', local: 'พระพุทธรูปสามองค์', x: 2, z: -50.5, r: 5, kind: 'shrine', about: { en: 'Two sit, one lies before them. Their hall has long gone, roof and walls, but they have kept their faces: broad brows that meet in one line, a narrow chin. So the masters of Kamphaeng Phet made them.', th: 'พระพุทธรูปปางมารวิชัยสององค์และพระพุทธไสยาสน์หนึ่งองค์ พระพักตร์กว้าง พระหนุเสี้ยม เป็นแบบของสกุลช่างกำแพงเพชร' } }); // prettier-ignore
  P.point({ id: 'lions', name: 'The chedi of the lions', local: 'เจดีย์ประธาน', x: 8.6, z: 5, r: 4, kind: 'view', about: { en: 'Thirty-two lions once stood in the niches at its foot, and sixteen images sat in the ring above. A few are left, most of them without their stucco.', th: 'ฐานเจดีย์มีซุ้มสิงห์ 32 ซุ้ม และเหนือขึ้นไปมีซุ้มพระพุทธรูป 16 ซุ้ม ปัจจุบันเหลืออยู่ไม่มาก' } }); // prettier-ignore
  P.point({ id: 'worn', name: 'What the rain left', local: 'พระศิลาแลง', x: -5.6, z: -13.8, r: 3, kind: 'shrine', about: { en: 'An image was built of laterite first, course upon course, and then given its face in stucco. The rain has taken the stucco back.', th: 'ช่างก่อองค์พระด้วยศิลาแลงแล้วจึงปั้นปูนประดับ ฝนหลายร้อยปีชะปูนออกไป เหลือเพียงแกนศิลาแลง' } }); // prettier-ignore
  P.point({ id: 'elephants', name: 'The chedi of the elephants', local: 'เจดีย์ช้างเผือก', x: 1, z: -106.5, r: 4, kind: 'view', about: { en: 'Thirty-two elephants stepped out of its walls, eight on each side. The bell has fallen, and grass grows where it stood.', th: 'ฐานเจดีย์ประดับช้างปูนปั้น 32 เชือก ด้านละ 8 เชือก องค์ระฆังพังทลายไปแล้ว' } }); // prettier-ignore
  P.point({ id: 'throne', name: 'The empty throne', local: 'ฐานบุษบก', x: -0.6, y: TOP, z: 73, r: 3, kind: 'view', about: { en: 'The temple bears the name of the Emerald Buddha. They say it stood here for a time, on this throne of many corners.', th: 'เชื่อกันว่าเคยเป็นที่ประดิษฐานพระแก้วมรกต จึงเป็นที่มาของชื่อวัด' } }); // prettier-ignore
  P.point({ id: 'relic', name: 'Wat Phra That', local: 'วัดพระธาตุ', x: THAT, z: 299, r: 5, kind: 'view', about: { en: 'The temple of the relic. Eight-sided steps lift a small bell high over a base of laterite fifteen metres wide; one of the two chedis before the hall has lost its top.', th: 'เจดีย์ประธานทรงระฆังบนฐานแปดเหลี่ยมซ้อนชั้น ฐานล่างก่อด้วยศิลาแลง กว้างด้านละ 15 เมตร' } }); // prettier-ignore
}
