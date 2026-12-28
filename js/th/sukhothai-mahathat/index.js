// Wat Mahathat in the old city of Sukhothai. Every foot of a wall or chedi stands where the open map has it (main chedi 20 x 22 m, viharn between
// the paths east of it, ubosot between its pond and the west); 168 disciples, eight towers round the main one and the 9 m of the standing
// images after Wikipedia. Height of the main tower (26 m) and of the columns worked out from the plan.
import { dice } from '../kit/ruins.js';
import { lotus, octagon, square, step } from '../kit/outline.js';
import { sala } from '../kit/halls.js';
import { bench } from '../kit/parts.js';
import * as S from './forms.js';
import { base, rubble, ruinWall } from './forms.js';
import { rect, row } from './candles.js';
import { deep } from './mist.js';
import { bikes } from './bikes.js';
import { place } from './place.js';
export { place };
const { max, hypot, atan2, PI, round } = Math;
const [, , moat, west, front, north, middle] = place.pads.map((p, i) => (i > 1 ? S.shore(p.poly, i > 2 ? 2 : 0) : 0));
const WATER = -0.5; // all pools at one height: only then does each of them mirror
// what is left of the smaller buildings: x, z, width, length, and what stands there
// prettier-ignore
const SMALL = [
  [-71.7, 31.4, 4.1, 5.6], [-43.3, 37.4, 3.3, 3.5, 'bell'], [-45, 45.9, 7.4, 8.8, 'bud'], [-55.8, 43.3, 5.9, 3.7], [-44, 58.3, 7.9, 10.2], [12.9, -21.8, 4.5, 4.5, 'bud'], [7.2, -21.9, 4.5, 4.7, 'niche'],
  [-22.2, -25.9, 4.1, 4.1, 'bell'], [-16.1, -21.6, 3.4, 3.8, 'niche'], [-30.1, -22.1, 3.8, 6.8], [-54.2, -26.9, 7, 6.6, 'bell'], [27.6, -22.7, 3.1, 6.2], [-8.8, -38.1, 3.3, 3.9, 'bell'], [-1.7, -38.5, 3.5, 3.4],
  [-25.2, -57, 6.6, 7.3, 'niche'], [-2, -47.5, 5.3, 4.9, 'bell'], [-44.3, -20.4, 3.9, 3.7, 'bud'], [-54.3, -12.5, 8.4, 3], [-44.4, -11.9, 5.1, 4.7, 'niche'], [-56.6, -16, 3.7, 3.8, 'bell'], [-63.9, -16.1, 3.4, 3.6],
  [-21, -11.2, 9.7, 6.3], [-30.1, -12.1, 3.5, 3], [30.3, -2, 7.9, 7.9, 'niche'], [20.4, -8.7, 6.7, 7.3, 'bell'], [27.8, 7.3, 4.4, 3.9], [-28.3, -2.3, 4.6, 4.8, 'bud'], [-56.7, -5.1, 4.6, 11.5], [-87.7, -9.7, 3.8, 3.4],
  [-44.3, -0.6, 3.4, 3.4, 'bell'], [-55.5, 6, 4.7, 4.6, 'niche'], [-86.8, 12.6, 4.9, 3.5], [-56, 13.2, 4.8, 3.9, 'bell'], [-30.6, 21.8, 3.5, 9.8], [-23.9, 20.2, 3.3, 3.8, 'niche'], [-16.6, 20, 3.9, 3.4, 'bell'],
  [15.4, 25.2, 3.5, 4.4, 'bell'], [29, 29.7, 3.7, 4, 'bud'], [15.5, 20.0, 3.4, 4.2], [28, 19.9, 3.6, 5.8], [-30.6, 9.5, 4.4, 4.2, 'niche'], [53.9, 46.5, 2.9, 3.7], [42.1, 46.2, 7.7, 5], [-43.5, 33.2, 3.1, 3.4],
  [-34.4, 32.7, 4.2, 3.1, 'bell'], [-23.6, 34.2, 4.6, 4.6, 'bud'], [-24, 24.4, 3.4, 3.2], [-56.1, 20.7, 5.5, 5.4, 'bell'], [-45.2, 20.5, 3.4, 3.3, 'niche'], [-85.2, 22, 5.4, 7.5], [-55.6, 31.5, 3.6, 4], [-51.2, 33.4, 3.8, 3.7, 'bell'],
];
const WALL = [[108.7, -8.4], [116.7, 91.3], [-38.7, 97.8], [-90, 99.9], [-90.3, -28.4], [-89.6, -100.1], [-12.4, -101.3], [101, -103]]; // prettier-ignore
const GATES = [[108.7, -8.4], [0, 96.3], [-38.7, 97.8], [-90.3, -28.4], [-12.4, -101.3]]; // prettier-ignore
const HALL = { z: 36.2, w: 24.6, l: 43.6, h: 0.95 }, // the great viharn, its front to the east
  EAST = { z: 81.5, w: 16.4, l: 19, h: 1.75 }, // the high one before it
  UBOSOT = { x: 51.4, z: -7.6, w: 9.6, l: 23, h: 1.05 };
const FLOOR = ['bricks', 0x866a58, { age: 0.85 }];
export function build(P) {
  P.flood(0xffb765, 1.15, 26);
  // ---- lawn, paths, water ----
  P.part('ground', { solid: false, near: 120, close: 0 }, (g) => {
    const lawn = [[-95.4, -104.6], [103.7, -107.3], [117.8, 66.2], [124.3, 134.7], [122, 148], [-97.8, 150]]; // prettier-ignore
    P.paving(g, lawn, { mat: 'lawn', colour: 0x5a6b30, ink: { p: 0.22 }, lift: 0.03, holes: [west, front, north, middle] });
    for (const plan of [moat, west, front, north, middle]) S.pond(P, g, plan, WATER);
    const way = (line, w = 2) => P.path(g, line, w, { mat: 'laterite', colour: 0x9a7258, ink: { age: 0.45 }, lift: 0.055, step: 12 }); // prettier-ignore
    way([[-40, 97.4], [-38.9, 75.8], [-39.1, 70.7], [-40, 16.8], [-40.1, -33.9], [-41, -67.6], [-12.7, -68.2]], 2.6); // prettier-ignore
    way([[-12.4, -103], [-12.7, -68.2], [-12.5, -34.3], [-12.2, -14.8]], 2.6); // prettier-ignore
    way([[-93, -28.4], [-59.6, -27.4], [-59.3, -33.6], [-40.1, -33.9], [-12.5, -34.3]], 2.2); // prettier-ignore
    way([[108.4, -8.4], [70.8, -4.8], [57.9, 5.3], [39.6, 6.8], [35.7, 3.8], [26.4, 3.3], [23.3, 5.6], [14, 5]], 2.2); // prettier-ignore
    way([[-14.5, 14.2], [-14.8, -14.9], [14, -14.7], [14.2, 13.6]], 1.8); // prettier-ignore
    way([[-39.1, 70.7], [-10.2, 70.2], [-9.6, 92.4], [10.1, 91.9], [9.5, 70], [9.5, 60], [24.2, 55.7], [75.1, 54.9], [73.9, 33], [71.5, 4]], 2); // prettier-ignore
    way([[0, 97], [0, 92.2]], 5); // prettier-ignore
    way([[24.2, 55.7], [24.2, 36.9], [37.8, 33.3], [73.9, 33]], 1.8); // prettier-ignore
    way([[-12.8, -61.2], [8.6, -61.1], [8.8, -73.8], [29.4, -74.1], [31.7, -29.4], [43.6, -30.6], [68.6, -32.6], [70.8, -4.8]], 1.8); // prettier-ignore
    way([[-59.6, -27.4], [-60.9, 9.2], [-65.3, 9.4], [-64.5, 53.9], [-64.4, 76.3], [-38.9, 75.8]], 1.8); // prettier-ignore
    way([[-38.7, 99], [-38.1, 150]], 3.4); // prettier-ignore
    way([[-38, 176], [-38, 202.5]], 2.6); // prettier-ignore
    way([[-50, 184], [-26, 184]], 2); // prettier-ignore
    way([[0, 97], [-20, 100], [-21.5, 130], [-37.6, 137]], 2); // prettier-ignore
  });
  P.skin(deep);
  // bridges over the moat
  P.part('bridges', { near: 90, close: 0 }, (g) => {
    for (const [x, z, turn, l] of [
      [-12.6, -107.6, 0, 10.5],
      [-101.4, -28.7, 90, 14],
      [114.6, -8.8, 90, 13],
    ])
      // prettier-ignore
      g.at(x, 0, z, turn, 1, (g) => {
        g.ink('bricks', 0x9c6a50, { age: 0.6 }).box(0, -0.18, 0, 3, 0.26, l, { under: true });
        g.ink('laterite', 0x765a4b, { age: 0.7 }).both((g) => g.box(1.62, -0.25, 0, 0.26, 0.75, l, { under: true }));
        for (const k of [-0.3, 0, 0.3]) g.box(0, -1.9, k * l, 2.8, 1.75, 0.5);
      });
  });
  // the wall of the precinct: some stretches to the breast, most to the knee
  P.part('wall', { near: 60, close: 0 }, (g) => {
    WALL.forEach((a, k) => {
      const b = WALL[(k + 1) % WALL.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 11)), turn = (atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI, r = dice(k + 40); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, h = 0.55 + 1.15 * r() ** 1.6; // prettier-ignore
        // the ways in stay open
        if (GATES.some((q) => hypot(q[0] - x, q[1] - z) < l / n / 2 + 1.7)) continue;
        g.at(x, 0, z, turn, 1, (g) => {
          if (g.fine) ruinWall(g, l / n + 0.05, h, 0.8, { seed: k * 31 + i, low: 0.45, plaster: 0.06, grass: 0.6, bite: 1.4 });
          else S.brick(g, 0.1, 0.5).box(0, 0, 0, l / n, h * 0.8, 0.8);
        });
      }
    });
    for (const [x, z] of GATES) {
      const side = Math.abs(x) > 80;
      for (const s of [-1, 1]) g.at(x + (side ? 0 : s * 3.4), 0, z + (side ? s * 3.4 : 0), side ? 90 : 0, 1, (g) => S.brick(g, 0.25, 0.5).box(0, 0, 0, 2.2, 1.35, 1.1).box(0, 1.35, 0, 1.8, 0.25, 0.8)); // prettier-ignore
    }
  });

  // ---- the main chedi: a terrace with the frieze, four towers at the sides, four at the corners, the lotus bud over them all ----
  P.part('main chedi', { near: 380, close: 40 }, function* (g) {
    S.brick(g, 0.3, 0.6);
    g.courses(square(19.2, 20.6), [[0.6, 0], [0.6, 0.28], [0.3, 0.3], [0.3, 0.55], [0, 0.57], [0, 1.66, 0.8], [0.16, 1.72], [0.16, 1.84], [0.34, 1.92], [0.34, 2.1]], { lid: false }); // prettier-ignore
    S.brick(g, 0.35, 0.75).flat(square(19.8, 21.2), 2.1);
    if (g.fine) {
      // the band of stucco behind the disciples
      g.ink('wash', 0xb0a48c, { age: 0.7, glow: 1 });
      for (let s = 0; s < 4; s++) { const [w, d] = s & 1 ? [20.6, 9.6] : [19.2, 10.3]; g.at(0, 0, 0, s * 90, 1, (g) => g.quad([-w / 2, 0.6, d + 0.015], [w / 2, 0.6, d + 0.015], [w / 2, 1.63, d + 0.015], [-w / 2, 1.63, d + 0.015])); } // prettier-ignore
    }
    yield;
    g.at(0, 2.1, 0, 0, 1, (g) => S.lotusTower(g, 24.4));
  });
  // each of the eight by itself: only those one stands before are drawn at their finest
  for (const [x, z, a] of [
    [0, 8.1, 0],
    [7.6, 0, 90],
    [0, -8.1, 180],
    [-7.6, 0, 270],
  ])
    // prettier-ignore
    P.part(`side tower ${a}`, { near: 380, close: 9 }, (g) => g.at(x, 2.1, z, a, 1, (g) => sideTower(g, 9.4)));
  for (const [x, z] of [[7.4, 8], [7.4, -8], [-7.4, -8], [-7.4, 8]]) // prettier-ignore
    P.part(`corner tower ${x} ${z}`, { near: 380, close: 9 }, (g) => g.at(x, 2.1, z, 0, 1, (g) => S.nicheTower(g, 9.8, { p: 0.35, figure: g.close ? [z > 0 ? 0 : 2, x > 0 ? 1 : 3] : g.fine ? [] : false }))); // prettier-ignore
  const monks = [];
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 42; i++) {
      const [w, d] = s & 1 ? [20.3, 9.62] : [18.9, 10.32], u = ((i + 0.5) / 42 - 0.5) * w, a = (s * PI) / 2; // prettier-ignore
      monks.push([u * Math.cos(a) + d * Math.sin(a), 0.62, d * Math.cos(a) - u * Math.sin(a), s * 90, 0.98]);
    }
  P.copies('disciple', { near: 18, far: 110 }, S.disciple, monks);

  // ---- the standing images, each in a chapel hardly wider than itself ----
  for (const [x, z, s] of [
    [19.9, 12.2, 1],
    [-20.2, 10.4, 2],
  ])
    P.part(`chapel ${s}`, { near: 260, close: 14 }, function* (g) {
      // prettier-ignore
      g.push().move(x, 0, z);
      base(g, 7.4, 7.6, 0.9, { steps: 2, plaster: 0.2, grass: 0.5, floor: FLOOR });
      g.move(0, 0.9, -0.2);
      for (const k of [1, -1]) g.at(k * 2.35, 0, 0, k * 90, 1, (g) => ruinWall(g, 6, 8.6, 1.35, { seed: s * 9 + k, low: 0.6, plaster: 0.62, grass: 0.35, bite: 0.7 })); // prettier-ignore
      chapelFront(g, s);
      g.at(0, 0, -2.4, 180, 1, (g) =>
        ruinWall(g, 4.4, 9.2, 1.2, { seed: s * 9 + 5, low: 0.8, plaster: 0.6, grass: 0.35, bite: 0.8 }),
      );
      S.brick(g, 0.6, 0.2);
      g.push().move(0, 0, -0.3).courses(square(2.7, 2.1), lotus(1, 0.14)).pop(); // prettier-ignore
      yield;
      g.at(0, 1, -0.45, 0, 1, (g) => S.image(g, 8.2, { pose: 'standing', hands: 'one', age: 0.5 }));
      g.pop();
    });

  // ---- the great viharn: a low terrace, six rows of columns, the seated image before the chedi ----
  P.part('viharn', { near: 260 }, (g) => {
    const { z, w, l, h } = HALL;
    g.at(0, 0, z, 0, 1, (g) => base(g, w, l, h, { steps: 2, mat: 'laterite', plaster: 0, grass: 0.4, floor: FLOOR }));
    for (const x of [-6.6, 6.6]) stairs(P, g, x, z + l / 2 - 0.3, 3.2, h);
    stairs(P, g, 0, z + l / 2 - 0.3, 4.4, h);
    // the dais along which the monks sat
    S.brick(g, 0.3, 0.4).box(-8.9, h, 30, 2.6, 0.45, 18);
    g.at(0, h, 19.2, 0, 1, (g) => throne(g, 6.4, 5, 2.3));
  });
  P.part('seated image', { near: 260, close: 20, solid: false }, (g) => g.at(0, HALL.h + 2.3, 18.9, 0, 1, (g) => S.image(g, 4.5, { pose: 'earth', age: 0.36 }))); // prettier-ignore
  P.bump({ boxes: [[0, 18.9, 0, 2.3, 1.9, 3.2, 8.4]] });
  // columns: the nave higher than the aisles; a few have gone
  const tall = [], mid = [], low = [], pier = [], r = dice(17); // prettier-ignore
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) {
      const z = 22.6 + i * 3.95, turn = r() * 360, k = 0.88 + 0.12 * r(); // prettier-ignore
      (r() < 0.86 ? tall : low).push([s * 3.7, HALL.h, z, turn, [1, k, 1]]);
      (r() < 0.75 ? mid : low).push([s * 7.3, HALL.h, z, turn + 40, [1, 0.8 + 0.2 * r(), 1]]);
      low.push([s * 10.6, HALL.h, z, turn + 80, [1, 0.45 + 0.6 * r(), 1]]);
    }
  // the high viharn in front, with square piers
  for (let i = 0; i < 5; i++) for (const [x, k] of [[2.6, 1], [5.9, 0.55]]) for (const s of [-1, 1]) pier.push([s * x, EAST.h, EAST.z - 7.4 + i * 3.6, 0, [1, k * (0.55 + 0.5 * r()), 1]]); // prettier-ignore
  // the ubosot in the north
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) (i > 3 && s > 0 ? low : mid).push([UBOSOT.x + s * 2.9, UBOSOT.h, UBOSOT.z - 4.6 + i * 2.9, r() * 360, [0.86, 0.72 + 0.24 * r(), 0.86]]); // prettier-ignore
  P.copies('tall column', { near: 30, far: 900, solid: true }, (g) => S.pillar(g, 0.47, 6.9, { seed: 3 }), tall);
  P.copies('column', { near: 34, far: 900, solid: true }, (g) => S.pillar(g, 0.43, 4.6, { seed: 8 }), mid);
  P.copies('stump', { near: 34, far: 700, solid: true }, (g) => S.pillar(g, 0.42, 2.1, { seed: 5 }), low);
  P.copies('pier', { near: 34, far: 700, solid: true }, (g) => S.pillar(g, 0.42, 3.4, { seed: 5, square: true }), pier);
  P.part('high viharn', { near: 200 }, (g) => {
    const { z, w, l, h } = EAST;
    g.at(0, 0, z, 0, 1, (g) => base(g, w, l, h, { steps: 4, plaster: 0.15, grass: 0.55, floor: FLOOR }));
    for (const x of [-4.6, 0, 4.6]) stairs(P, g, x, z + l / 2 - 1, x ? 2.6 : 3, h); // the middle one lies on the way everybody walks
    stairs(P, g, 0, z - l / 2 + 1, 2.6, h, 180);
    g.at(0, h, z - 6.9, 0, 1, (g) => throne(g, 4.6, 3, 1.1));
  });
  P.part('ubosot', { near: 240, close: 20 }, (g) => {
    const { x, z, w, l, h } = UBOSOT;
    g.at(x, 0, z, 0, 1, (g) => base(g, w, l, h, { steps: 3, plaster: 0.2, grass: 0.5, floor: FLOOR }));
    stairs(P, g, x, z + l / 2 - 0.7, 3, h);
    g.push().move(x, h, z - 8);
    throne(g, 5.2, 4.2, 1.5);
    g.move(0, 1.5, -0.1);
    S.image(g, 4.1, { pose: 'earth', age: 0.3, colour: 0xd6cab2 });
    g.pop();
  });

  // ---- the five spires in the south, on one broad base ----
  P.part('five spires', { near: 70 }, function* (g) {
    g.push().move(-72.2, 0, -2.1);
    base(g, 17.8, 16.8, 1.3, { steps: 3, mat: 'laterite', plaster: 0, grass: 0.6 });
    S.brick(g, 0.4, 0.4);
    g.move(0, 1.3, 0).courses(square(12), step(0.8, 0));
    g.move(0, 0.8, 0).courses(square(10), lotus(2.2, 0.5));
    g.move(0, 2.2, 0).courses(square(9), [[0.2, 0], [0.2, 0.4], [0, 0.5], [0, 3.3], [0.25, 3.5], [0.25, 3.7], [0.5, 3.95], [0.5, 4.2]]); // prettier-ignore
    if (g.fine) for (let i = 0; i < 4; i++) g.at(0, 0.5, 0, i * 90, 1, (g) => g.at(0, 0, 4.5, 0, 1, (g) => (S.brick(g, 0.6, 0.2), g.plate([[-1.6, 0], [1.6, 0], [1.6, 1.9], [1.1, 2.7], [0, 3.9], [-1.1, 2.7], [-1.6, 1.9]], 0.2, 0.4, { holes: [[[-0.75, 0.3], [0.75, 0.3], [0.75, 1.7], [0, 2.7], [-0.75, 1.7]]] })))); // prettier-ignore
    g.move(0, 4.2, 0);
    yield;
    S.bellChedi(g, 9.5, { p: 0.5, plinth: 1 });
    yield;
    for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.at(x * 3.5, 0, z * 3.5, 0, 1, (g) => S.bellChedi(g, 4.2, { p: 0.4, plinth: 1 })); // prettier-ignore
    g.pop();
  });
  // ---- the three broad bases in the south-east ----
  P.part('south-east', { near: 60 }, function* (g) {
    g.push().move(-30.9, 0, 54.2);
    S.brick(g, 0.25, 0.7);
    g.courses(octagon(13.4), step(0.8, 0)).move(0, 0.8, 0).courses(octagon(11.4), step(0.8, 0)).move(0, 0.8, 0);
    S.bellChedi(g, 17.5, { p: 0.32, q: 0.5, plinth: 0, broken: 0.8 });
    g.pop();
    yield;
    g.push().move(-55.9, 0, 64.7);
    base(g, 11.7, 11.4, 1.2, { steps: 3, plaster: 0.15, grass: 0.6 });
    S.bellChedi(g.move(0, 1.2, 0), 13.5, { p: 0.45, plinth: 2 });
    g.pop();
    yield;
    g.push().move(-74.1, 0, 65.1);
    base(g, 14.9, 13.8, 1.6, { steps: 4, plaster: 0.1, grass: 0.7 });
    S.brick(g.move(0, 1.6, 0), 0.25, 0.7).courses(square(9.6, 8.6), lotus(1.9, 0.4));
    S.brick(g.move(0, 1.9, 0), 0.2, 0.8).courses(square(7.6, 6.8), [[0, 0], [0, 1.1], [-0.6, 1.3], [-0.9, 1.9], [-1.9, 2.3]]); // prettier-ignore
    g.pop();
  });
  // ---- halls of the west, of which the floors are left ----
  P.part('west', { near: 160 }, (g) => {
    g.at(-0.9, 0, -73.3, 0, 1, (g) => base(g, 8.8, 16, 0.8, { steps: 2, floor: FLOOR }));
    g.at(48.4, 0, -87.7, 0, 1, (g) => (base(g, 12.4, 12.3, 1, { steps: 3 }), g.at(0, 1, 0, 0, 1, (g) => (S.brick(g, 0.2, 0.7), g.courses(square(6), lotus(1.4, 0.3)))))); // prettier-ignore
    for (const [x, z, h] of [[-3.6, -79, 1.6], [1.8, -79, 0.7], [-3.6, -73.4, 0.9], [1.8, -73.4, 2.1], [-3.6, -67.8, 0.5], [1.8, -67.8, 1.2]]) g.at(x, 0.8, z, 0, 1, (g) => S.pillar(g, 0.36, h, { seed: h * 10 })); // prettier-ignore
  });

  // ---- the small chedis: four models, each at the size of its foot on the map ----
  const kinds = { bell: [], bud: [], niche: [], rest: [] };
  SMALL.forEach(([x, z, w, l, is = 'rest'], i) => kinds[is].push([x, 0, z, (i % 4) * 90, is === 'rest' ? (i & 1 ? [l / 4, (0.8 * (w + l)) / 8, w / 4] : [w / 4, (0.8 * (w + l)) / 8, l / 4]) : (w + l) / 8])); // prettier-ignore
  const o = { near: 46, far: 900, solid: true };
  P.copies('small bell', o, (g) => S.bellChedi(g, 6.6, { p: 0.4, q: 0.4 }), kinds.bell);
  P.copies('small bud', o, (g) => (S.brick(g, 0.3, 0.6).courses(square(4), step(0.5, 0)), g.at(0, 0.5, 0, 0, 1, (g) => S.lotusTower(g, 8, { p: 0.6 }))), kinds.bud); // prettier-ignore
  P.copies('small tower', o, (g) => (S.brick(g, 0.3, 0.6).courses(square(4), step(0.4, 0)), g.at(0, 0.4, 0, 0, 1, (g) => S.nicheTower(g, 7.8, { p: 0.4, figure: false }))), kinds.niche); // prettier-ignore
  P.copies('foot of a chedi', o, (g) => {
    base(g, 4, 4, 1, { steps: 3, grass: 0.7 });
    g.at(0, 1, 0, 0, 1, (g) => S.brick(g, 0.2, 0.8).courses(square(2.2), [[0.1, 0], [0.1, 0.2], [0, 0.3], [-0.05, 0.75], [-0.5, 1.05], [-0.7, 1.15]])); // prettier-ignore
  }, kinds.rest); // prettier-ignore

  // ---- lotus, leaving open water in front of the images ----
  const lily = [
    ...S.lotusRows(P, west, WATER, { seed: 2, keep: (x, z) => (x > 66 ? 0.8 : z > -46 ? 0.55 : 0.12) }),
    ...S.lotusRows(P, front, WATER, { seed: 5, keep: (x, z) => (Math.abs(x) > 9 ? 0.75 : z > 126 ? 0.6 : 0.06) }),
    ...S.lotusRows(P, north, WATER, { seed: 4, keep: (x) => (x < 40 ? 0.7 : 0.2) }),
    ...S.lotusRows(P, middle, WATER, { seed: 7, keep: (x, z) => (x > 61 || z > 24 ? 0.75 : 0.1) }),
  ];
  P.copies('lotus', { near: 26, far: 150 }, (g) => S.lotusPatch(g, 4), lily.filter((_, i) => i % 3)); // prettier-ignore
  P.copies('white lotus', { near: 26, far: 150 }, (g) => S.lotusPatch(g, 9, 0xf4e6ea), lily.filter((_, i) => !(i % 3))); // prettier-ignore

  // ---- what lies and stands about ----
  P.part('about', { near: 90 }, (g) => {
    for (const [x, z, r, n, s] of [[-15.5, 30, 1.6, 12, 1], [14.6, 44, 1.6, 12, 2], [-24, 1, 2.4, 14, 3], [36, -14, 2, 12, 4], [-60, 30, 2.4, 16, 5], [-68, 44, 3, 20, 6]]) g.at(x, 0, z, 0, 1, (g) => rubble(g, r, n, { seed: s, size: 0.26 })); // prettier-ignore
    for (const [x, z, a] of [[-19, 103, -90], [-19.4, 118, -90], [42, 6.8, 20], [69.5, 30, 180], [22.6, 72, -90]]) g.at(x, 0, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    g.at(-34.6, 0, 101.4, 12, 1, (g) => {
      S.brick(g, 0.2, 0.3).box(0, 0, 0, 3.4, 0.9, 0.6);
      P.sign(g.move(0, 0.95, 0), ['วัดมหาธาตุ', 'WAT MAHATHAT'], 2.9, 0.8, { back: 0x5a3a28, ink: 0xf2e4c4 });
    });
  });
  // Where the way in ends the map has one big roof without a name: open pavilions with benches in the shade, by eye
  for (const [x, z, l] of [
    [-50, 190, 14],
    [-26, 190, 14],
    [-38, 206, 10],
  ])
    // prettier-ignore
    P.part(`pavilion ${x}`, { near: 90 }, (g) =>
      g.at(x, P.ground(x, z), z, 90, 1, (g) => {
        sala(g, { w: 5.6, l, bays: l > 12 ? 4 : 3, floor: 0.35, wall: 2.8, steps: 0, floorMat: ['bricks', 0x9c6a50, { age: 0.5 }], walls: ['laterite', 0x765a4b, { age: 0.5 }], columns: { r: 0.15, mat: 'teak', kind: 'round', lotus: false }, roof: { laps: 2, front: 0, back: 0, field: 0x6f4a36, border: 'none', board: 'teak', gable: 'teak', ground: 0x6e4c30, boardColour: 0x5a4030, capColour: 0x6f4a36, age: 0.6, chofa: null, comb: 0 } }); // prettier-ignore
        for (let i = -1; i < 2; i++) g.at(1.5, 0.35, i * l * 0.28, -90, 1, (g) => bench(g, 2, 'teak'));
      }),
    );
  const row9 = [];
  for (let i = 0; i < 9; i++) row9.push([-33.5 + i * 0.62, 0, 108.5, 176 + (i % 3) * 4, 1, [0x9a2a2a, 0x2a5a8a, 0x2f6a45, 0xb8882a][i % 4]]); // prettier-ignore
  bikes(P, row9);
  const spots = [[-6.4, 15.3, 0], [6.4, 15.3, 0], [-13.4, -6, -90], [13.4, -6, 90], [0, -14, 180], [-15.6, 15.8, -30], [15.4, 16.6, 30], [-3.2, 24.5, 0], [3.2, 24.5, 0], [48.4, -11.8, 0], [54.4, -11.8, 0], [-62, -12, 90], [-72, 9, 180], [-22, 54, 90], [-49, 72, 180]]; // prettier-ignore
  P.copies('floodlight', { near: 30, far: 80 }, floodlight, spots.map(([x, z, t]) => [x, z > 14.5 && Math.abs(x) < 12 ? HALL.h : Math.abs(x - 51.4) < 4 ? UBOSOT.h : 0, z, t])); // prettier-ignore
  for (const [x, z] of [[0, 27], [0, 44], [-20, 16.5], [20, 18], [51.4, 6], [0, 95], [-38.8, 98], [-12.4, -98], [-40, 40], [-72, 9], [-13.5, -12], [13.5, -12], [106, -8.4]]) P.lamp(x, 1.2, z, 0.35, 0xffb25e, { spark: false }); // prettier-ignore

  // ---- trees ----
  // prettier-ignore
  for (const [kind, x, z, h, wide] of [
    ['royal', -8.8, -82.2, 17], ['rain', 76.5, -80, 17, 5], ['rain', 93, 34.4, 18, 6], ['tamarind', 101, 65.7, 14], ['fig', -22, 72, 13], ['royal', 20, 88, 16], ['royal', 23.5, 84.6, 14], ['royal', 78, 12, 17], ['royal', 81.5, 8.6, 14],
    ['royal', 75.6, 16.4, 12], ['tamarind', 86, -22, 13], ['rain', 88, 88, 16, 5], ['tamarind', -81, 88, 14], ['rain', -78, -52, 17, 6], ['tamarind', -58, -78, 15], ['royal', -48, -90, 16], ['rain', 26, -92, 16, 5], ['royal', 96, -72, 15],
    ['frangipani', 38, 18, 5], ['frangipani', -48, 6, 5], ['frangipani', 24, -31, 5.5], ['frangipani', -14, 60, 5], ['rain', 44, 122, 17, 6], ['rain', 82, 126, 18, 6], ['tamarind', -72, 122, 15], ['rain', -58, 140, 17, 6], ['royal', 22, 112, 15], ['royal', 25, 117, 17],
    ['royal', -26, 124, 15], ['tamarind', 98, 108, 14], ['tamarind', 45, 90, 12], ['fig', -84, 44, 14], ['royal', 20, -106, 15], ['royal', 96, -98, 16], ['rain', -13, 199, 16, 6], ['tamarind', -58, 203, 14], ['rain', -40, 217, 17, 6], ['frangipani', -31.5, 181, 4.5], ['frangipani', -44.5, 181, 4.5],
  ]) P.tree(kind, x, z, h, wide ? { wide } : {});
  // ---- visitors ----
  P.crowd(0, 50, 5, 5, { y: HALL.h, turn: 180 });
  P.crowd(-2, 30, 3, 2.4, { y: HALL.h, turn: 180 });
  P.crowd(20, 21, 2, 1.6);
  P.crowd(56, 32, 4, 4, { turn: 190 });
  P.crowd(-31, 106, 4, 3);
  P.crowd(-2, 94.6, 3, 2);
  P.walk([[-38.4, 130], [-39.5, 90], [-39.1, 70.7], [-10.2, 70.2], [-10, 61], [-13.4, 58], [-13.4, 22], [-14.5, 14.2], [-14.8, -14.9], [14, -14.7], [14, 5], [23.3, 5.6], [26.4, 3.3], [35.7, 3.8], [39.6, 6.8], [71.5, 4], [73.9, 33], [75.1, 54.9], [24.2, 55.7]], { width: 1.6, perMetre: 0.035 }); // prettier-ignore
  P.walk([[-12.4, -112], [-12.7, -68.2], [-41, -67.6], [-40, 16.8], [-39.1, 70.7]], { width: 1.6, perMetre: 0.02 }); // prettier-ignore
  P.sound('birds', 76, 9, -40, { r: 90 });
  P.sound('birds', -60, 9, 60, { r: 80 });
  // ---- to look at ----
  P.point({ id: 'bud', name: 'The lotus-bud chedi', local: 'เจดีย์ทรงพุ่มข้าวบิณฑ์', x: 0, z: 26, y: HALL.h, r: 5, kind: 'view', about: { en: 'A bud of a lotus on a slender tower, the sign by which one knows a chedi of Sukhothai. Built in this form in 1345, with eight smaller towers round it.', th: 'ยอดดอกบัวตูมบนเรือนธาตุทรงสูง คือเครื่องหมายของเจดีย์แบบสุโขทัย สร้างเป็นรูปนี้เมื่อ พ.ศ. ๑๘๘๘ มีเจดีย์บริวารแปดองค์ล้อมรอบ' } }); // prettier-ignore
  P.point({ id: 'disciples', name: 'The walking disciples', local: 'พระสาวกเดินประทักษิณ', x: 5, z: 13.2, r: 4, kind: 'view', about: { en: 'One hundred and sixty-eight disciples of stucco walk round the foot of the chedi with their hands joined, always with the chedi on their right.', th: 'พระสาวกปูนปั้น ๑๖๘ องค์ เดินพนมมือประทักษิณรอบฐานเจดีย์ โดยให้องค์เจดีย์อยู่ทางขวาเสมอ' } }); // prettier-ignore
  P.point({ id: 'attharot', name: 'Phra Attharot', local: 'พระอัฏฐารศ', x: 19.9, z: 18, r: 4, kind: 'shrine', about: { en: 'The name means eighteen cubits, about nine metres. One such image stands on either side of the chedi, in a chapel hardly wider than its shoulders.', th: 'อัฏฐารศ แปลว่าสิบแปดศอก หรือราวเก้าเมตร พระพุทธรูปยืนเช่นนี้ประดิษฐานอยู่สองข้างเจดีย์ ในมณฑปที่กว้างกว่าพระอังสาเพียงเล็กน้อย' } }); // prettier-ignore
  // the evening of Loy Krathong: lamps on the terraces and round the pond before the ubosot, and guests among them
  P.festival({
    lamps: [
      ...row(rect(0, 0, 21, 22.4), 0.02, { every: 0.6 }),
      ...row(rect(0, 0, 19, 20.4), 2.12, { every: 0.8 }),
      ...row(rect(0, HALL.z, HALL.w - 0.5, HALL.l - 0.5), HALL.h + 0.02, {
        every: 0.8,
        skip: (x, z) => z > HALL.z + 21 && Math.abs(x) < 9,
      }),
      ...row(rect(0, EAST.z, EAST.w - 0.5, EAST.l - 0.5), EAST.h + 0.02, { every: 0.7, skip: (x) => Math.abs(x) < 6 }),
      ...row(rect(UBOSOT.x, UBOSOT.z, UBOSOT.w - 0.5, UBOSOT.l - 0.5), UBOSOT.h + 0.02, {
        every: 0.8,
        skip: (x) => Math.abs(x - UBOSOT.x) < 3,
      }),
      ...row(place.pads[6].poly, 0.03, { every: 0.9, inset: -0.5 }),
    ],
    crowd: [[0, 66, 7, 3], [-16, 60, 6, 2.6], [18, 58, 6, 2.6], [14, 88, 5, 2.4], [-14, 86, 5, 2.4], [38, 34, 5, 2], [58, 32, 6, 2.2], [72, 20, 5, 2.4], [16, 14, 3, 1], [-14, 16, 4, 1.4], [40, 10, 4, 2]], // prettier-ignore
  });
  P.point({ id: 'pond', name: 'The image over the lotus pond', local: 'พระอุโบสถริมสระบัว', x: 56, z: 31, r: 5, kind: 'view', about: { en: 'In the morning, before the wind gets up, the seated image and its columns stand once more in the water.', th: 'ยามเช้าก่อนลมพัด องค์พระและเสาศิลาแลงทอดเงาอยู่ในน้ำอีกครั้งหนึ่ง' } }); // prettier-ignore
}
/** the two piers at the mouth of a chapel, moulded at foot and breast, the plaster holding on here and there, each broken off at a height of its own */
function chapelFront(g, seed) {
  const r = dice(seed * 13);
  for (const k of [1, -1])
    g.at(k * 2.35, 0, 2.75, 0, 1, (g) => {
      const h = 6.6 + 1.7 * r();
      S.brick(g, 0.72, 0.15).courses(square(1.62, 1), [[0.24, 0], [0.24, 0.3], [0.1, 0.42], [0.1, 0.6], [0.2, 0.7], [0.2, 0.84], [0, 0.98], [0, 5.2], [0.1, 5.3], [0.1, 5.48], [0.2, 5.6], [0.2, 5.78], [0, 5.86], [0, h], [-0.12, h + 0.02]]); // prettier-ignore
      // what is left above, brick by brick
      if (g.fine) for (let i = 0; i < 5; i++) S.brick(g, 0.2, 0.5).box((r() - 0.5) * 1.1, h, (r() - 0.5) * 0.6, 0.35 + 0.3 * r(), 0.13 * (1 + ((r() * 4) | 0)), 0.4); // prettier-ignore
    });
}
const floodlight = (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.3, 0.12, 0.2).box(0, 0.12, 0, 0.34, 0.26, 0.16).ink('lamp', 0xffd090).box(0, 0.15, -0.09, 0.28, 0.2, 0.02); // prettier-ignore
const stairs = (P, g, x, z, w, y, turn = 0) => P.steps(g, { x, z, turn, w, y, mat: 'brick', colour: 0x835f4d, cheekMat: 'brick', cheeks: 0.4, ink: { p: 0.1, q: 0.4, age: 0.75 } }); // prettier-ignore
// the moulded seat of brick under an image
const throne = (g, w, d, h) => (S.brick(g, 0.55, 0.25), g.courses(square(w, d), lotus(h, h * 0.13, { band: 2 }).map(([a, b, c]) => [a - h * 0.13, b, c ?? 1]))); // prettier-ignore
/** one of the four at the sides: a cell with a door and porch, a ribbed tower like an ear of corn, once all under stucco */
function sideTower(g, h) {
  return S.grown(g, h, (g) => {
    S.brick(g, 0.45, 0.4).courses(square(0.4), step(0.05, 0));
    S.brick(g, 0.7, 0.25);
    g.push().move(0, 0.05, 0).courses(square(0.3), lotus(0.11, 0.03)).pop(); // prettier-ignore
    g.push().move(0, 0.16, 0).courses(square(0.27), [[0.014, 0], [0.014, 0.02], [0, 0.026], [0, 0.22], [0.02, 0.235], [0.02, 0.25], [0.035, 0.265], [0.035, 0.28]]).pop(); // prettier-ignore
    for (let i = 0; i < 4; i++)
      g.at(0, 0.17, 0, i * 90, 1, (g) =>
        g.at(0, 0, 0.135, 0, 1, (g) => {
          S.brick(g, 0.85, 0.15);
          g.plate([[-0.1, 0], [0.1, 0], [0.105, 0.15], [0.08, 0.2], [0, 0.31], [-0.08, 0.2], [-0.105, 0.15]], 0.012, 0.024); // prettier-ignore
          g.ink('plain', 0x4a3a2e, { age: 0.8 }).quad([-0.045, 0.015, 0.026], [0.045, 0.015, 0.026], [0.045, 0.15, 0.026], [-0.045, 0.15, 0.026], { ao: 0.5 }); // prettier-ignore
          // the leaf of the gable stands out over the hollow, and in it an image
          S.brick(g, 0.85, 0.15).both((g) => g.box(0.058, 0.01, 0.036, 0.024, 0.145, 0.028)).box(0, 0.0, 0.04, 0.14, 0.016, 0.034).plate([[-0.075, 0.15], [0.075, 0.15], [0.05, 0.19], [0, 0.245], [-0.05, 0.19]], 0.05, 0.026); // prettier-ignore
          if (g.fine) g.at(0, 0.016, 0.027, 0, 1, (g) => S.relief(g, 0.128, i + 3));
        }),
      );
    S.brick(g, 0.62, 0.3);
    let y = 0.44, w = 0.27; // prettier-ignore
    for (const [t, k] of [
      [0.12, 0.93],
      [0.105, 0.88],
      [0.09, 0.8],
      [0.075, 0.66],
    ]) {
      // prettier-ignore
      g.push().move(0, y, 0).courses(S.ribbed(w), [[-0.012, 0], [-0.004, t * 0.55], [0.008, t * 0.7], [0.008, t * 0.86], [-0.01, t]]).pop(); // prettier-ignore
      if (g.shows(0.05)) for (let i = 0; i < 4; i++) g.at(0, y, 0, i * 90, 1, (g) => { for (const x of [-0.36, 0, 0.36]) g.at(x * w, 0, w * 0.5, 0, 1, (g) => g.plate([[-0.03, 0], [0.03, 0], [0.024, t * 0.5], [0, t * 0.95], [-0.024, t * 0.5]], 0, 0.012)); }); // prettier-ignore
      y += t;
      w *= k;
    }
    g.round([[w * 0.4, y], [w * 0.44, y + 0.02], [w * 0.3, y + 0.05], [w * 0.12, y + 0.09], [0, 1]], 12); // prettier-ignore
  });
}
