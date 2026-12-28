// Wat Chaiwatthanaram. Plan, bearing and sizes on the ground: outlines of the open map (OpenStreetMap through Overture). Built 1630, main prang 35 m, 120 seated
// images in the gallery: Fine Arts Department signs and Wikipedia; the other heights are judged from the proportions in photographs.
import { bench, lampPost, sema } from '../kit/parts.js';
import { groups } from '../groups.js';
import { COPY } from '../kit/mats.js';
import { lotus, square } from '../kit/outline.js';
import { dice, noise, old, tower, wallLine, whole, worn, wornColumn, wornStair, wornWall } from '../ayutthaya/index.js';
import {
  around,
  before,
  enclosures,
  floodlight,
  heaps,
  meru,
  prangTower,
  redentTower,
  seated,
  steps,
  tuft,
  tufts,
  verge,
} from '../ayutthaya/index.js';
import { crew, ferry, housings, longtails, skin, swifts } from '../ayutthaya/index.js';
import { bank } from './bank.js';
export { place } from './place.js';
const FLOOR = 1.4, // of the terrace the prangs stand on
  HALL = 1.05; // of the gallery
// the great prang from the corners of its court and from the axes, the eight towers from outside, the hall and the chedis: [x, y, z, turn, strength, metres it carries, tilt]
// By night the towers are bright at the foot and fade upwards, each with a lit side and a dark one: so the lamps carry less far than the towers are high, and of two at a tower one is weak
const LIGHTS = [
  ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * 20.5, 0, b * 20.5, (Math.atan2(a, b) * 180) / Math.PI, b > 0 ? (a < 0 ? 1.9 : 0.9) : 1.2, 10.5, 46]),
  ...[[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [a * 22, 0, b * 22, (Math.atan2(a, b) * 180) / Math.PI, 0.45, 9, 44]),
  ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([a, b]) => [[a * 37.3, 0, b * 27, a * 80, 0.35, 6, 40], [a * 27, 0, b * 37.3, b > 0 ? a * 10 : 180 - a * 10, 1.25, 6, 40]]),
  ...[[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [a * 37.3 + b * 3, 0, b * 37.3 + a * 3, (Math.atan2(a, b) * 180) / Math.PI, 0.9, 5.5, 40]),
  [4.6, 0, 95, 8, 0.32, 8, 16],
  [-6, 1.9, 55, 0, 0.5, 6, 20],
  [29.5, 0, 98, -70, 1, 9, 42],
  [-28, 0, 96, 65, 1, 9, 36],
]; // prettier-ignore
// the walks of brick: [line, width]; earth and straw spread from them into the lawn (../ayutthaya/skin.js)
const RING = [[-39, -39], [39, -39], [39, 39], [15.6, 39], [15.6, 96.3], [-15.6, 96.3], [-15.6, 39], [-39, 39], [-39, -39]]; // prettier-ignore
const NARROW = [[[0.7, 96], [0.8, 118]], [[-24.4, 88.5], [-24.4, 118]], [[-24.4, 88.5], [-15.6, 88.5]], [[15.6, 89.4], [27, 89.4], [27, 118]], [[39, -0.3], [82, 0.6]], [[-39, -0.2], [-72, -0.6]], [[-16.8, -39], [-17, -56]], [[15.9, -39], [15.8, -56]], [[-17, -52.5], [15.8, -52.5]], [[-0.7, -52.5], [-0.6, -108]], [[66, 0], [66, 37]], [[-22, 36], [-22, 22]], [[22, 36], [22, 22]]]; // prettier-ignore
// the course of the ferry, and how high the landing stages of planks lie where one gets in
const COURSE = [[0.8, 138.6], [-28, 142.5], [-62, 154], [-105, 160], [-150, 163], [-165.6, 169], [-172, 184], [-165.6, 199], [-150, 205], [-95, 208], [-45, 209.5], [8.5, 214.4], [50, 212.5], [90, 212], [120, 212], [135.6, 205.6], [142, 190], [135.6, 174.4], [118, 166.5], [85, 162], [58, 154.5], [28, 142.5]]; // prettier-ignore
const STAGE = -0.84;
const WAYS = [[RING, 2.4], ...NARROW.map((l) => [l, 2])];
// a landing stage: six steps of planks down the bank from x, z towards +z of the frame, a gangway, and a head across its end where a boat can lie
function stage(g, x, z, turn, tread, long) {
  const end = 6 * tread + long, wood = () => g.ink('teak', 0x86705a, { age: 0.7 }), dark = () => g.ink('teak', 0x4a3828, { age: 0.8 }); // prettier-ignore
  g.at(x, 0, z, turn, 1, (g) => {
    for (let i = 0; i < 6; i++) wood().box(0, 0.12 - i * 0.16 - 0.07, (i + 0.5) * tread, 2.4, 0.07, tread + 0.05, { under: true });
    dark();
    for (const s of [-1.15, 1.15]) g.beam([s, -0.1, 0], [s, STAGE - 0.14, 6 * tread], 0.09, 0.22);
    wood().box(0, STAGE - 0.08, 6 * tread + (long - 2) / 2, 2.4, 0.08, long - 2, { under: true }).box(0, STAGE - 0.08, end - 1, 6, 0.08, 2, { under: true }); // prettier-ignore
    dark();
    for (const s of [-1.1, 1.1]) g.box(s, STAGE - 0.28, 6 * tread + long / 2, 0.12, 0.2, long);
    for (const [a, b] of [[-2.9, 0.1], [2.9, 0.1], [-2.9, 1.9], [2.9, 1.9], [-1.1, 3.2], [1.1, 3.2]]) g.box(a, -5.6, end - b, 0.18, b < 2 ? 5.55 : 4.6, 0.18); // prettier-ignore
    g.ink('plain', 0x1a1a1a, { age: 0.5 }); // old tyres as fenders
    if (g.fine) for (const s of [-2, 0, 2]) g.tube(Array.from({ length: 13 }, (_, i) => [s + 0.24 * Math.cos((i * Math.PI) / 6), STAGE - 0.42 + 0.24 * Math.sin((i * Math.PI) / 6), end + 0.07, 0.075]), 7); // prettier-ignore
    // the lamp post at its corner: an arm over the water, a lantern on it
    dark().box(-2.72, STAGE, end - 0.36, 0.09, 2.6, 0.09).box(-2.72, STAGE + 2.5, end - 0.16, 0.06, 0.06, 0.5, { under: true });
    g.ink('metal', 0x2a2c2e).box(-2.72, STAGE + 2.44, end, 0.24, 0.05, 0.24, { under: true }).box(-2.72, STAGE + 2.17, end, 0.2, 0.03, 0.2, { under: true }).ink('lamp', 0xffd9a0).box(-2.72, STAGE + 2.2, end, 0.15, 0.24, 0.15); // prettier-ignore
  });
}
export function* build(P) {
  P.skin(skin(LIGHTS, WAYS));
  P.flood(0xffdcab, 0.95, 17); // nearly white, so that plaster stays plaster beside the brick
  // ---- the ground: mown lawn, walks of old brick ----
  P.part('ground', { near: 260, solid: false }, (g) => {
    P.paving(g, [[-72, -108], [83, -108], [83, 119], [-72, 119]], { mat: 'lawn', colour: 0x5f7a34, ink: { p: 0.34, age: 0.3 }, lift: 0.03, cell: 16 }); // prettier-ignore
    const way = (line, w = 2.4, mat = 'bricks', lift = 0.08) => P.path(g, line, w, { mat, colour: mat === 'bricks' ? 0x9a5a40 : undefined, ink: { age: 0.8 }, lift, step: 12 }); // prettier-ignore
    way(RING);
    for (const l of NARROW) way(l, 2, 'bricks', 0.085);
    way(
      [
        [-72, 116.6],
        [83, 116.6],
      ],
      4.2,
      'slabs',
      0.09,
    );
    // bare earth where everybody walks: round the terrace and along the gallery
    P.paving(g, [[-22, -22], [22, -22], [22, 22], [-22, 22]], { mat: 'bricks', colour: 0x8a5a42, ink: { age: 0.95 }, lift: 0.06 }); // prettier-ignore
  });
  // ---- the terrace, the great prang, four small ones ----
  P.part('terrace', { near: 320 }, function* (g) {
    old(g, 0.05, 0.55);
    yield* worn(g, square(33.4), [[0.3, 0], [0.3, 0.3], [0.05, 0.42], [0, 1.1], [0.16, 1.18], [0.16, FLOOR]], { seed: 5, wear: 0.16, lid: 'kerb' }); // prettier-ignore
    g.ink('bricks', 0x92573f, { age: 0.9 }).flat(square(33), FLOOR - 0.06);
    old(g, 0.05, 0.45);
    for (let i = 0; i < 4; i++) for (const x of i % 2 ? [0] : [-8, 8]) g.at(0, 0, 0, i * 90, 1, (g) => g.at(x, 0, 16.7, 0, 1, (g) => wornStair(g, 2.4, FLOOR, 1.9, { seed: i + x, rise: 0.23, cheeks: 0.4 }))); // prettier-ignore
  });
  P.part('great prang', { near: 300, close: 30 }, function* (g) {
    g.move(0, FLOOR, 0);
    yield* prangTower(g, 33.6, 24.4, { seed: 1, n: 5, deep: 0.125, stairs: [1.1, 0.8, 0.8, 0.8] });
  });
  P.part('small prangs', { near: 300, close: 24 }, function* (g) {
    for (const [i, [x, z, h]] of [
      [11.7, -11.4, 16.5],
      [-11.5, -11.7, 16],
      [11.7, 12, 16.4],
      [-11.9, 12, 15.2],
    ].entries()) {
      // prettier-ignore
      g.push().move(x, FLOOR, z).roll([0.4, -0.5, -0.4, 1.1][i]);
      yield* prangTower(g, h, 6.3, { seed: 20 + i, base: [0.13, 0.12, 0.11], stairs: [0, 0, 0, 0], porch: 0.09, tiers: 6, wear: 0.09, leaves: 0.6 }); // prettier-ignore
      g.pop();
    }
  });
  // ---- eight towers round the court, and between them the gallery without its roof ----
  const M = 29.35;
  [[1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]].forEach(([a, b], i) =>
    P.part(`tower ${i}`, { near: 170, close: 16 }, function* (g) {
      const corner = a && b;
      g.push().move(a * M, 0, b * M);
      // those in the middle of a side are a way through; the corner towers open towards the court
      yield* meru(g, corner ? 20 : 18.6, 10.2, { seed: 40 + i, doors: corner ? [b < 0, a < 0, b > 0, a > 0] : [b, a, b, a], tip: [1, 1, 0.86, 1, 1, 0.93, 1, 1][i] }); // prettier-ignore
      g.pop();
    }),
  ); // prettier-ignore
  const images = [];
  for (let s = 0; s < 4; s++) {
    P.part(`gallery ${s}`, { near: 140, close: 14 }, function* (g) {
      g.push().turn(s * 90);
      for (const d of [-1, 1]) {
        const x = d * 14.65,
          seed = 60 + s * 2 + (d > 0),
          way = s % 2 === 0; // on the east and west sides one crosses it in the middle // prettier-ignore
        // the plinth, a floor of bricks and turf
        old(g, 0.12, 0.6);
        const parts = way ? [[-9.7, -1.4], [1.4, 9.7]] : [[-9.7, 9.7]]; // prettier-ignore
        for (const [k, [p, q]] of parts.entries()) {
          g.push().move(x + (p + q) / 2, 0, M);
          yield* worn(g, square(q - p, 5.4), [[0.16, 0], [0.16, 0.28], [0, 0.36], [0, 0.82], [0.12, 0.88], [0.12, HALL]], { seed: seed + k * 7, lid: 'kerb' }); // prettier-ignore
          g.ink('brick', 0x95583c, { p: 0.06, q: 0.7, age: 0.8 }).flat(square(q - p, 5.3), HALL - 0.05);
          g.pop();
        }
        if (way) {
          g.push().move(x, 0, M);
          old(g, 0.03, 0.4);
          for (const a of [0, 180]) g.at(0, 0, 0, a, 1, (g) => g.at(0, 0, 2.7, 0, 1, (g) => wornStair(g, 2.7, HALL - 0.1, 1.6, { seed: seed + a, rise: 0.24 }))); // prettier-ignore
          g.box(0, 0, 0, 2.8, HALL - 0.1, 5.4);
          g.pop();
        }
        // the closed wall outside, higher near the towers
        old(g, 0.45, 0.45);
        g.push().move(x, HALL - 0.1, M + 2.25);
        yield* wornWall(g, 19.4, 3.4, 0.75, { seed, low: 0.22, gaps: way ? [[-1.35, 1.35, 0.1]] : [], wear: 0.09, foot: 0.1 });
        g.pop();
        // the bench the images sit on, and stumps of the columns on the side of the court
        old(g, 0.3, 0.35);
        for (const [p, q] of parts) {
          g.push().move(x + (p + q) / 2, HALL - 0.08, M + 1.2);
          yield* worn(g, square(q - p - 0.3, 1.25), [[0.07, 0], [0.07, 0.12], [0, 0.16], [0, 0.4], [0.06, 0.44], [0.06, 0.56]], { seed: seed + 3, wear: 0.05 }); // prettier-ignore
          g.pop();
        }
        const r = dice(seed * 3);
        for (let i = 0; i < 6; i++) {
          const c = -8.4 + i * 3.36, h = 0.25 + 1.9 * r() ** 2.2; // prettier-ignore
          if (way && Math.abs(c) < 2) continue;
          old(g, 0.4 * r() + 0.1, 0.4);
          g.push()
            .move(x + c, HALL - 0.06, M - 2.15)
            .turn(r() * 4 - 2);
          yield* wornColumn(g, 0.34, h, { seed: seed + i, sides: 4 });
          g.pop();
        }
      }
      g.pop();
    });
    // the images: fifteen to a stretch when all were there
    const a = (s * Math.PI) / 2, r = dice(90 + s); // prettier-ignore
    for (const d of [-1, 1])
      for (let i = 0; i < 15; i++) {
        const x = d * 14.65 - 8.75 + i * 1.25, z = M + 1.2, q = r(); // prettier-ignore
        if (s % 2 === 0 && Math.abs(x - d * 14.65) < 1.9) continue;
        if (q < 0.05) continue;
        images.push([x * Math.cos(a) + z * Math.sin(a), HALL + 0.46, z * Math.cos(a) - x * Math.sin(a), s * 90 + 180 + (r() - 0.5) * 5, 1.2 + r() * 0.1, r() < 0.3 ? 0x9a8468 : r() < 0.4 ? 0x8a6a50 : 0xa99a80, r() * 0.25, [0, 0, 0, 1, 1, 0, 1, 2, 2][Math.floor(r() * 9)]]); // prettier-ignore
      }
  }
  // no two alike: three models, each turned, sized and stained in its own way
  const kinds = [{ left: 0.7, arms: 2 }, { left: 0.62, arms: 0 }, { left: 0.3, arms: 0 }].map((o, i) => ({ ...o, seed: i + 1, plaster: 0.9, colour: COPY, age: 0.5 })); // prettier-ignore
  yield* before(kinds);
  kinds.forEach((o, k) => P.copies(`image ${k}`, { near: 26, close: 6, far: 170 }, (g) => seated(g, 1, o), images.filter((q) => q[7] === k).map((q) => q.slice(0, 7)))); // prettier-ignore

  // ---- the ordination hall towards the river: its base, stumps of its columns, the images that sat on its altar ----
  P.part('ordination hall', { near: 260, close: 24 }, function* (g) {
    g.push().move(0, 0, 67.4);
    old(g, 0.1, 0.6);
    yield* worn(g, square(20.4, 46.8), [[0.2, 0], [0.2, 0.35], [0, 0.45], [0, 0.85], [0.15, 0.92], [0.15, 1.1]], { seed: 71, lid: 'kerb', wear: 0.15 }); // prettier-ignore
    g.ink('lawn', 0x6b7a38, { p: 0.35, age: 0.4 }).flat(square(20), 1.02);
    g.ink('lawn', 0x6b7a38, { p: 0.35, age: 0.4 }).flat([[10, 23.2], [10, -23.2], [-10, -23.2], [-10, 23.2]], 1.03); // prettier-ignore
    old(g, 0.14, 0.45);
    yield* worn(
      g,
      square(14.6, 37),
      [
        [0.12, 1],
        [0.12, 1.35],
        [0, 1.42],
        [0, 1.85],
      ],
      { seed: 72, lid: 'kerb' },
    );
    g.ink('brick', 0x95583c, { p: 0.05, q: 0.75, age: 0.85 }).flat(square(14.4, 36.8), 1.8);
    old(g, 0.05, 0.45);
    for (const a of [0, 180]) for (const x of [-4.6, 4.6]) g.at(0, 0, 0, a, 1, (g) => g.at(x, 0, 23.3, 0, 1, (g) => wornStair(g, 2.4, 1.05, 1.7, { seed: a + x, cheeks: 0.35 })).at(x, 1, 18.4, 0, 1, (g) => wornStair(g, 2.2, 0.8, 1.2, { seed: a + x + 1 }))); // prettier-ignore
    // what stands of its walls
    old(g, 0.4, 0.45);
    g.push().move(0, 1.75, 0);
    yield* wallLine(g, [[-6.9, -18], [6.9, -18]], 2.6, 0.9, { seed: 73, low: 0.25 }); // prettier-ignore
    yield* wallLine(
      g,
      [
        [6.9, -18],
        [6.9, 18],
      ],
      1.5,
      0.9,
      { seed: 74, low: 0.1 },
    );
    yield* wallLine(
      g,
      [
        [-6.9, 18],
        [-6.9, -18],
      ],
      1.7,
      0.9,
      { seed: 75, low: 0.1 },
    );
    const r = dice(76);
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        old(g, 0.15 + 0.4 * r(), 0.4);
        g.push().move(s * 3.6, 0, 15.6 - i * 3.6); // prettier-ignore
        yield* wornColumn(g, 0.46, 0.3 + 2.4 * r() ** 2.4, { seed: 80 + i * 2 + s, sides: 8 });
        g.pop();
      }
    // the altar at the back and what is left of the great image on it, laid in courses of stone
    old(g, 0.3, 0.3);
    g.push().move(0, 0, -13.2);
    yield* worn(g, square(6.4, 4.8), lotus(1.15, 0.24), { seed: 78, wear: 0.09 });
    g.at(0, 1.1, 0.1, 0, 1, (g) => seated(g, 3.9, { left: 0.69, arms: 1, seed: 9, mat: 'concrete', colour: 0x9c8c78, age: 0.8, cell: 0.7 })); // prettier-ignore
    g.pop();
    g.pop();
    g.pop();
  });
  // boundary stones on their brick feet round the hall
  P.part('boundary stones', { near: 90 }, (g) => {
    for (const [i, [x, z]] of [[-12.6, 45.5], [-12.6, 67.4], [-12.6, 89.3], [12.6, 45.5], [12.6, 67.4], [12.6, 89.3], [0, 92.8], [0, 42]].entries()) g.at(x, 0, z, 0, 1, (g) => { old(g, 0.2, 0.5); whole(worn(g, square(1.5), steps(2, 0.7, 0.18), { seed: 95 + i, wear: 0.06, cell: 0.6 })); if (i % 3) g.at(0, 0.68, 0, i * 7, 1, (g) => sema(g, 0.85, { o: { age: 0.8 } })); }); // prettier-ignore
  });
  // ---- the two great chedis with twelve corners by the river, small ones, a hall outside the wall ----
  P.part('chedi north', { near: 320, close: 24 }, function* (g) {
    g.move(38.7, 0, 94.6).roll(-0.9);
    yield* tower(g, redentTower(g, 21, 13.2, { n: 2, deep: 0.12 }), { seed: 101, wear: 0.15 });
  });
  P.part('chedi south', { near: 320, close: 24 }, function* (g) {
    g.move(-37.4, 0, 91.6).roll(1.3);
    yield* tower(g, redentTower(g, 21, 13.2, { n: 2, deep: 0.12 }), { seed: 103, wear: 0.17, cut: 14.5, ragged: 2 });
  });
  P.part('small bases', { near: 200, close: 20 }, function* (g) {
    for (const [i, [x, z, w, l, h, kind]] of [
      [-30.7, 53.9, 8, 7.4, 1.6, 0],
      [43.9, 12.7, 6.2, 6.2, 4.2, 1],
      [43.7, 21.8, 4.1, 4.3, 2.4, 1],
      [43.6, 28.6, 3.6, 3.4, 3.2, 2],
      [43.6, 34.2, 3.6, 3.4, 1.7, 2],
      [73.1, -41.5, 7, 7.2, 1.3, 0],
      [76.5, -14.4, 6.8, 7.1, 1.7, 0],
    ].entries()) {
      // prettier-ignore
      g.push().move(x, 0, z).roll((noise(i, 1, 1) - 0.5) * 5);
      old(g, 0.14, 0.6);
      if (kind === 0)
        yield* worn(g, square(w * 0.96, l * 0.96), steps(3, h, 0.42), { seed: 110 + i, wear: 0.14, top: undefined });
      else if (kind === 1)
        yield* tower(g, redentTower(g, w * 2, w, { n: 2, deep: 0.12 }), { seed: 110 + i, cut: h, ragged: 1.1 });
      else yield* tower(g, redentTower(g, w * 2.2, w, { n: 1, deep: 0.2 }), { seed: 110 + i, cut: h, ragged: 0.8 });
      g.pop();
    }
    // the long hall to the north: a base and two rows of stumps
    g.push().move(63.6, 0, 66.7);
    old(g, 0.08, 0.65);
    yield* worn(
      g,
      square(10.4, 42.4),
      [
        [0.12, 0],
        [0.12, 0.3],
        [0, 0.36],
        [0, 0.72],
      ],
      { seed: 120, lid: 'kerb', wear: 0.15 },
    );
    g.ink('lawn', 0x6b7a38, { p: 0.35, age: 0.4 }).flat(square(10.2, 42.2), 0.66);
    const r = dice(121);
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) if (r() > 0.25) { old(g, 0.2, 0.5); g.push().move(s * 2.7, 0.6, 18.4 - i * 4.05); yield* wornColumn(g, 0.4, 0.2 + 1.1 * r() ** 2, { seed: 130 + i * 2 + s, sides: 8 }); g.pop(); } // prettier-ignore
    g.pop();
  });
  // ---- the inner wall with its many corners, and the outer one ----
  const ring = [[0.7, 103.9], [14, 103.9], [14, 100.8], [17, 100.8], [17, 97.8], [20, 97.8], [20, 49.6], [39, 49.6], [39, 44.6], [44.5, 44.6], [44.5, 39], [49.5, 39], [49.5, -39.2], [44.6, -39.2], [44.6, -44.7], [39, -44.7], [39, -49.6], [-38.8, -49.6], [-38.8, -44.6], [-44.3, -44.6], [-44.3, -39.1], [-49.2, -39.1], [-49.2, 39.1], [-44.4, 39.1], [-44.4, 44.7], [-38.9, 44.7], [-38.9, 49.6], [-20, 49.6], [-20, 97.8], [-17.2, 97.8], [-17.2, 100.8], [-14, 100.8], [-14, 103.9], [0.7, 103.9]]; // prettier-ignore
  // gates: where a walk goes through
  const open = [[0.7, 103.9], [20, 89.4], [-20, 88.5], [49.5, -0.3], [-49.2, -0.4], [15.8, -49.6], [-17, -49.6]]; // prettier-ignore
  enclosures(P, 'wall of the hall', [[[...ring.slice(27), ...ring.slice(1, 7)], 1.7, 200, 0.3], [ring.slice(6, 15), 1.9, 300, 0.25]], { open }); // prettier-ignore
  enclosures(P, 'wall behind', [[ring.slice(14, 21), 1.8, 400, 0.2], [ring.slice(20, 28), 1.9, 500, 0.25]], { open });
  open.push([0.8, 114.2], [-24.4, 113.1], [27, 115.1], [83, 0.8], [-52.5, -0.6], [-0.7, -54.5]);
  enclosures(P, 'outer wall', [[[[-52.6, 112], [54.3, 116.2], [82.5, 117.2]], 1.1, 600, 0.25], [[[83, 117], [83.4, 4], [83.7, -55], [-52, -54.2]], 1.2, 700, 0.2]], { open }); // prettier-ignore

  // ---- life: swifts round the prangs, boats on the river, whose middle is read off the land ----
  swifts(P, [[0, 0, 19, 13, 37], [0, 0, 27, 9, 26], [0, 0, 15, 20, 42]]); // prettier-ignore
  const passing = longtails(P, [[-560, 425], [-500, 354], [-400, 258], [-300, 233], [-200, 201], [-100, 178], [0, 173], [100, 181], [200, 216], [300, 274], [400, 364], [520, 500]], -2, [[13, 8.5, 250, -15, 0xc8402c], [-12, 7.4, 250, 140, 0x2a7ab0]]); // prettier-ignore
  // the ferry one can ride in: down the river from the steps of the temple, round, back past its whole front to the landing on the other bank, and on round again
  const round = ferry(P, COURSE, 11, -2, {
    id: 'ferry',
    label: { th: 'เรือหางยาว', en: 'Long-tail boat' },
    stops: [
      { th: 'วัดไชยวัฒนาราม', en: 'Wat Chaiwatthanaram', out: [0.8, STAGE, 136.2], yaw: 0 },
      { th: 'ฝั่งตรงข้าม', en: 'the other bank', out: [8.5, STAGE, 216.9], yaw: 0 },
    ],
    colours: [0x2f8f6a, 0xd08a2a],
  });
  P.rides = [round.ride];
  crew(P, [...passing, ...round.boats]);

  // ---- the river front: a bank of stone, a landing with steps ----
  P.part('river front', { near: 260 }, (g) => {
    g.ink('sandstone', 0x8f8474, { age: 0.8 });
    const L = [[-72, 119], [-10, 121.5], [-4.2, 121.8], [5.8, 122], [12, 122], [83, 122.6]]; // prettier-ignore
    for (let i = 1; i < L.length; i++) if (i !== 3) { const [a, b] = [L[i - 1], L[i]]; g.quad([a[0], -4, a[1] + 1.4], [b[0], -4, b[1] + 1.4], [b[0], 0.35, b[1]], [a[0], 0.35, a[1]]).quad([a[0], 0.35, a[1]], [b[0], 0.35, b[1]], [b[0], 0.35, b[1] - 0.6], [a[0], 0.35, a[1] - 0.6]).quad([b[0], -0.1, b[1] - 0.6], [a[0], -0.1, a[1] - 0.6], [a[0], 0.35, a[1] - 0.6], [b[0], 0.35, b[1] - 0.6]); } // prettier-ignore
    P.paving(g, [[-72, 118.6], [83, 118.6], [83, 122.3], [12, 121.8], [-10, 121.3], [-72, 118.8]], { mat: 'slabs', ink: { age: 0.6 }, lift: 0.04, y: 0 }); // prettier-ignore
  });
  // the river has withdrawn from the quay: over the grass and down the slope to where the boats lie
  P.part('landing stage', { near: 120, close: 14 }, (g) => {
    P.paving(g, [[-0.6, 121.6], [2.2, 121.6], [2.2, 127.3], [-0.6, 127.3]], { mat: 'slabs', ink: { age: 0.7 }, lift: 0.14, y: 0 }); // prettier-ignore
    stage(g, 0.8, 127.2, 0, 0.6, 6.6);
  });

  bank(P); // the way to the pier of the island boat
  P.still(-105, 136, 105, 224, -2.02); // at night the floodlit towers stand in the river
  // ---- on the other bank: a landing of planks under the open sky; from here the sun goes down behind the prangs ----
  P.part('landing across', { near: 130, close: 14 }, (g) => {
    g.push().move(-2, 0.42, 0);
    g.ink('teak', 0x7a6248, { age: 0.75 }).box(0, -0.12, 226.5, 9, 0.12, 13, { under: true });
    g.ink('teak', 0x5a4632, { age: 0.8 });
    for (const x of [-4.3, 0, 4.3]) for (const z of [220.4, 224.5, 228.6, 232.6]) g.box(x, -5.4, z, 0.2, x && z < 230 ? 6.1 : 5.28, 0.2); // prettier-ignore
    for (const x of [-4.45, 4.45]) g.box(x, -0.34, 226.5, 0.14, 0.24, 13);
    g.box(0, -0.34, 220.1, 9, 0.24, 0.14);
    // a rope from post to post on both sides; the front is open to the water
    g.ink('rope', 0xb8a888).both((g) => { for (const z of [220.4, 224.5]) g.tube([[4.3, 0.55, z, 0.018], [4.3, 0.4, z + 2.05, 0.018], [4.3, 0.55, z + 4.1, 0.018]], 4); }); // prettier-ignore
    for (const x of [-2.6, 2.6]) g.at(x, 0, 229.4, 180, 1, (g) => bench(g, 1.8, 'teak'));
    g.pop();
    P.path(g, [[2.5, 228], [7, 227.8], [8.5, 225.3]], 1.6, { mat: 'bricks', colour: 0x9a5a40, ink: { age: 0.8 }, lift: 0.14, smooth: 4 }); // prettier-ignore
    stage(g, 8.5, 225.4, 180, 0.75, 5.2);
    P.path(g, [[-2, 232.6], [-2, 246], [4, 262]], 2.4, { mat: 'bricks', colour: 0x9a5a40, ink: { age: 0.8 }, lift: 0.07, step: 6 }); // prettier-ignore
  });
  P.lamp(-6.2, 3.42, 229, 0.4);
  P.lamp(11.22, 1.48, 215.7, 0.3);
  P.lamp(-1.92, 1.48, 137.4, 0.3);
  P.crowd(-3.6, 224, 2, 0.8, { y: 0.42, turn: 180 });
  P.seat([[-4.6, 0.9, 229.4, 180], [0.6, 0.9, 229.4, 180]]);
  P.point({ id: 'across', name: 'The view from across the river', local: 'ชมวัดจากฝั่งตรงข้าม', x: -2, y: 0.42, z: 222.5, r: 4, kind: 'view', about: 'Come when the sun is low: it sets right behind the great prang, and the swifts come home.' }); // prettier-ignore

  // ---- small things ----
  // in groups, for the board is all of it there is from afar: so far from that, phones never drew the heaps
  groups(P, 'fallen bricks', { near: 70, within: 30 }, (g) => {
    for (const [x, z, wide] of [[-20, -18, 2], [19, 20, 2.4], [-19, 21, 2], [21, -19, 1.8], [-34, 36, 2], [36, -35, 2.2], [8, 40.5, 1.8], [-9, 46, 1.6], [-28, 84, 2.6], [-45, 95, 2.4], [47, 87, 2.2], [30, 50, 1.8], [-34, -36, 2.2], [70, 48, 2], [43, 40, 1.6], [58, 88, 2]]) g.at(x, 0, z, 0, 1, (g) => heaps(g, [[0, 0, wide]], 800 + x * 31 + z * 7)); // prettier-ignore
  });
  P.part('benches and board', { near: 70 }, (g) => {
    for (const [x, z, a] of [[-30, 114, 0], [-44, 114, 0], [40, 118.4, 180], [52, 118.4, 180], [66, 41, 90]]) g.at(x, 0.03, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    g.at(4.8, 0, 111, 10, 1, (g) => {
      g.ink('teak', 0x4a3424, { age: 0.6 }).both((g) => g.box(1.15, 0, 0, 0.12, 1.75, 0.12));
      P.sign(g.move(0, 0.85, 0.04), ['วัดไชยวัฒนาราม', 'WAT CHAIWATTHANARAM'], 2.2, 0.85, { back: 0x4a3424, ink: 0xf4ead0 });
    });
  });
  P.copies('tufts', { near: 22, far: 30 }, tuft, tufts([ring, around(32.2), around(26.4)]));
  P.copies('short grass', { near: 14, far: 20 }, tuft, verge(WAYS, (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 22.5)); // prettier-ignore
  P.copies('floodlight', { near: 30, far: 90 }, floodlight, housings(LIGHTS)); // prettier-ignore
  P.copies('lamp', { near: 60, far: 400 }, (g) => lampPost(g, 3), [[-62, 0, 114.4], [-40, 0, 114.8], [44, 0, 118.6], [64, 0, 118.9], [41, 0, 2.4], [60, 0, 2.6], [78, 0, 2.6], [-6.2, 0.42, 229]]); // prettier-ignore
  for (const [x, z] of [[-62, 114.4], [-40, 114.8], [44, 118.6], [64, 118.9], [41, 2.4], [60, 2.6], [78, 2.6]]) P.lamp(x, 3, z, 0.55); // prettier-ignore
  for (const [x, z, s] of [[0, 20, 0.45], [20, 0, 0.4], [0, -20, 0.4], [-20, 0, 0.4], [0, 38, 0.24], [0, 62, 0.18], [0, 80, 0.18]]) P.lamp(x, 1.2, z, s, 0xffca90, { spark: false }); // prettier-ignore

  // ---- trees stand at the edges; the lawn between the ruins is open ----
  for (const [k, x, z, h, w] of [['rain', -64, -88, 17, 6], ['rain', -38, -92, 16, 6], ['tamarind', -10, -84, 13], ['rain', 26, -90, 17, 6], ['rain', 62, -92, 16, 6], ['tamarind', 48, -72, 12], ['flame', -30, -70, 9], ['tamarind', -64, -40, 12], ['rain', -64, 18, 15, 6], ['tamarind', -65, 58, 13], ['rain', -66, 96, 16, 6], ['frangipani', -58, 104, 5], ['tamarind', 74, -72, 13], ['rain', 78, 28, 14, 5], ['tamarind', 78, 92, 12], ['flame', 62, 108, 9], ['mango', 60, -24, 9], ['frangipani', 57, 20, 4.5], ['frangipani', 58, 36, 4.5], ['fig', 72, 56, 12]]) P.tree(k, x, z, h, { wide: w ?? 4 }); // prettier-ignore

  // ---- people ----
  P.crowd(1.2, 102, 1, 0.4, { turn: 180 });
  P.crowd(-5.5, 97.5, 2, 1.2);
  P.crowd(9, 95.6, 2, 0.8, { turn: 200 });
  P.crowd(-8, 41, 3, 2);
  P.crowd(17, 20, 3, 2);
  P.crowd(41, -2, 4, 2.4);
  P.crowd(-20, -17, 2, 1.5);
  P.crowd(-16, 63, 2, 1.5, { turn: 90 });
  P.seat([[-30, 0.48, 114, 0], [-43.6, 0.48, 114, 0], [40.4, 0.48, 118.4, 180]]); // prettier-ignore
  P.walk([[82, 0.6], [39, -0.3], [39, 39], [15.6, 39], [15.6, 96.3], [-15.6, 96.3], [-15.6, 39], [-39, 39], [-39, -39], [39, -39], [39, -0.3]], { width: 1.8, perMetre: 0.035 }); // prettier-ignore
  P.walk(
    [
      [-70, 116.6],
      [81, 116.6],
    ],
    { width: 3, perMetre: 0.05 },
  );
  P.walk(
    [
      [-22, 38],
      [-22, 22],
      [22, 22],
      [22, 38],
    ],
    { width: 1.5, perMetre: 0.05 },
  );
  P.sound('birds', 0, 8, -80, { r: 90 });
  P.sound('birds', 30, 8, 40, { r: 60 });
  P.sound('water', 0, -1, 126, { r: 40 });
  P.point({ id: 'river', name: 'From the river', local: 'ริมแม่น้ำเจ้าพระยา', x: 0.8, z: 112, r: 5, kind: 'view', about: 'The temple turns its face to the Chao Phraya. Whoever came to it in the old days came by boat.' }); // prettier-ignore
  P.point({ id: 'prang', name: 'The great prang', local: 'พระปรางค์ประธาน', x: 0, z: 19, r: 4, kind: 'view', about: 'Thirty-five metres of brick, begun in 1630. The stair is as steep as a ladder.' }); // prettier-ignore
  P.point({ id: 'gallery', name: 'The gallery of images', local: 'ระเบียงคด', x: 24.5, z: 14, r: 4, kind: 'shrine', about: 'A hundred and twenty images of the Buddha sat here under a roof of tiles, black lacquer and gold leaf on every one. Heads were lost to war and to thieves.' }); // prettier-ignore
  P.point({ id: 'towers', name: 'The towers at the corners', local: 'เมรุทิศเมรุราย', x: -25, z: 24, r: 4, kind: 'view', about: 'Eight tapering towers, each roof drawn in seven times, stand round the court like the lesser mountains round Mount Meru.' }); // prettier-ignore
}
