// A village temple of the north, the first of the two worked examples: court of sand within a white wall, gate, vihara, chedi, ubosot, library, drums, monks' houses.
import { hall, sala } from '../kit/halls.js';
import { lanna } from '../kit/chedi.js';
import { singha } from '../kit/figures.js';
import {
  bell,
  belfry,
  bench,
  drum,
  gate,
  jar,
  lantern,
  library,
  nagaStair,
  pot,
  precinct,
  props,
  sema,
  spiritHouse,
  tung,
  well,
} from '../kit/parts.js';
import { stilt } from '../kit/houses.js';
import { roof } from '../kit/roof.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const X = 31,
  Z = 46; // half the court, from wall to wall // prettier-ignore
const court = (m = 0) => [[-X + m, -Z + m], [X - m, -Z + m], [X - m, Z - m], [-X + m, Z - m]]; // prettier-ignore
export function build(P) {
  P.flood(0xffc890, 0.9, 16);

  // ---- the ground: swept sand, a way of brick up the middle, grass along the walls ----
  P.part('court', { solid: false }, (g) => {
    P.paving(g, court(0.2), { mat: 'lawn', ink: { p: 0.35 }, lift: 0.03 });
    P.paving(g, [[-19, -37], [19, -37], [19, 41], [-19, 41]], { mat: 'sand', lift: 0.06 }); // prettier-ignore
    P.path(g, [[0, 58], [0, 23]], 4, { mat: 'bricks', lift: 0.09, edge: 0.13 }); // prettier-ignore
    P.path(g, [[0, 30], [-13, 30], [-19, 18], [-20, 4]], 1.8, { mat: 'bricks', lift: 0.08, smooth: 4 }); // prettier-ignore
    P.path(g, [[0, 30], [13, 30], [19, 18], [20, 6]], 1.8, { mat: 'bricks', lift: 0.08, smooth: 4 }); // prettier-ignore
  });
  P.part('wall', (g) => {
    const run = (line, o) => precinct(P, g, line, { h: 1.55, posts: 5.2, tile: 0x8a5a40, ink: { age: 0.6 }, ...o });
    run([[2.9, Z], [X, Z], [X, -Z], [-X, -Z], [-X, Z], [-2.9, Z]], { gaps: [[X - 2.9 + 38, X - 2.9 + 41]] }); // prettier-ignore
  });
  P.part('gate', { close: 34 }, (g) => {
    g.at(0, 0, Z, 0, 1, (g) => gate(g, 3, 9.4, { kind: 'lanna', o: { age: 0.55 } }));
    g.both((g) => g.at(4.6, 0, Z + 2.2, -6, 1, (g) => g.ink('wash', undefined, { age: 0.5 }).box(0, 0, -0.2, 1.7, 0.7, 2.4).at(0, 0.7, 0, 0, 1, (g) => singha(g, 2.3)))); // prettier-ignore
  });
  P.part('name', (g) =>
    g.at(-8.5, 0, Z + 1.2, 0, 1, (g) => {
      g.ink('teak', 0x5a3418, { age: 0.4 }).both((g) => g.box(1.55, 0, 0, 0.16, 2.3, 0.16));
      P.sign(g.move(0, 0.9, 0.02), ['วัดบ้านทุ่ง', 'WAT BAN THUNG'], 2.9, 1.1, { back: 0x5a3418, ink: 0xf0d080 });
      g.push().move(0, -0.9, 0).turn(90);
      roof(g, { style: 'plain', mat: 'shingle', field: 0x70604e, gable: null, w: 1.3, l: 3.9, y: 2.2, h: 0.45 });
      g.pop();
    }),
  );

  // ---- the vihara: its stair between two nagas, the image in the half light at the end ----
  P.part('vihara', { near: 260, close: 30 }, function* (g) {
    g.push().move(0, 0, 4);
    const o = { style: 'lanna', w: 11.6, l: 28, floor: 1.35, wall: 3.9, bays: 8, porch: [2, 0], aisles: 2, front: 1, back: 0, steps: 0, altar: true, walls: ['wash', undefined, { age: 0.45, glow: 0.7 }] }; // prettier-ignore
    hall(g, { ...o, roof: { laps: 2, front: 2, back: 1, age: 0.5 } });
    yield;
    g.move(0, 0, 14 + 8 * 0.31);
    nagaStair(g, 8, 3.4, { rise: 1.35 / 8, tread: 0.31, r: 0.2, head: 1.75, heads: 5, colour: 0x2f7a52 });
    g.pop();
  });
  P.copies('lantern', { near: 45, far: 260 }, (g) => lantern(g.ink('cloth', COPY), 0.42, COPY), [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => [s * (i ? 4.6 : 3.3), 4.2, 15.6 - i * 3.5, 0, 1, [0xf4e4b8, 0xf0c8c0, 0xc8e0d0][i % 3]]))); // prettier-ignore
  for (const s of [-1, 1]) {
    P.lamp(s * 2.6, 4.4, 12, 0.35, 0xffb870, { spark: false });
    P.lamp(s * 2.6, 4.4, 2, 0.35, 0xffb870, { spark: false });
  }
  P.lamp(0, 4, -5, 0.7, 0xffb060, { spark: false });

  // ---- the chedi on its square base, four little ones at the corners ----
  P.part('chedi', { near: 320, close: 34 }, (g) => {
    g.push().move(0, 0, -24);
    g.ink('wash', undefined, { age: 0.5 }).courses([[8.6, 8.6], [8.6, -8.6], [-8.6, -8.6], [-8.6, 8.6]], [[0, 0], [0, 0.55], [-0.08, 0.6]]); // prettier-ignore
    g.at(0, 0.6, 0, 0, 1, (g) => lanna(g, 19, { skin: 'gold', o: { age: 0.25 } }));
    for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.at(x * 7.2, 0.6, z * 7.2, 0, 1, (g) => lanna(g, 3.4, { skin: 'gold', parasol: true })); // prettier-ignore
    g.pop();
  });
  P.part('ubosot', (g) =>
    g.at(-20.5, 0, -10, 0, 1, (g) => {
      hall(g, { style: 'lanna', w: 6.6, l: 13, floor: 0.9, wall: 3.1, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 1.8, altar: true, roof: { laps: 2, front: 1, back: 0, board: 'teak', chofa: 'bird', field: 0x6e5a48 }, walls: ['wash', undefined, { age: 0.6, glow: 0.7 }] }); // prettier-ignore
      for (let i = 0; i < 8; i++) { const [x, z] = [[0, 9.4], [5.4, 8.6], [5.4, 0], [5.4, -8.6], [0, -9.2], [-5.4, -8.6], [-5.4, 0], [-5.4, 8.6]][i]; g.at(x * (i ? 1 : 0), 0, z, 0, 1, (g) => sema(g, 0.95)); } // prettier-ignore
    }),
  );
  P.part('library', { close: 12 }, (g) => g.at(21.5, 0, -14, 0, 1, (g) => library(g)));
  P.part('drums', { close: 12 }, (g) => {
    // the open hall of the great drum, and the bell beside it
    g.push().move(20.5, 0, 12).turn(-90);
    sala(g, {
      style: 'lanna',
      w: 4.4,
      l: 6.4,
      floor: 0.45,
      wall: 2.7,
      steps: 1.4,
      columns: { r: 0.13, mat: 'teak', lotus: false },
      floorMat: ['concrete', undefined, { age: 0.4 }],
    });
    g.at(0, 0.45, -0.4, 90, 1, (g) => drum(g, 1.15));
    g.pop();
    g.at(22, 0, 20.5, 0, 1, (g) => belfry(g, 2.6, 7.4, { style: 'lanna', walls: false }));
  });
  P.part('sala', { close: 12 }, (g) =>
    g.at(-22, 0, 16, 90, 1, (g) => {
      sala(g, {
        style: 'lanna',
        w: 5,
        l: 11,
        bays: 4,
        floor: 0.4,
        wall: 2.8,
        steps: 2.4,
        columns: { r: 0.12, mat: 'teak', lotus: false },
        roof: { laps: 1, chofa: null, board: 'teak', comb: 0 },
      });
      g.move(0, 0.4, 0);
      for (const z of [-3.6, -1.2, 1.2, 3.6]) g.at(-1.7, 0, z, 90, 1, (g) => bench(g, 1.8, 'teak'));
    }),
  );

  // ---- where the monks live, by the back wall ----
  P.part('houses', { near: 180 }, (g) => {
    g.at(-20, 0, -33, 60, 1, (g) => stilt(g, { style: 'lanna', w: 5, l: 6.4, h: 1.7, veranda: 2, seed: 2 }));
    g.at(19, 0, -36, -50, 1, (g) => stilt(g, { style: 'lanna', w: 4.6, l: 6, h: 1.5, veranda: 1.8, seed: 5, colour: 0x7a5636 }));
    // robes drying on a line
    g.solid(false).ink('bamboo').tube([[-11, 2, -38, 0.02], [-5, 2, -39, 0.02]], 4).box(-11, 0, -38, 0.07, 2.1, 0.07).box(-5, 0, -39, 0.07, 2.1, 0.07); // prettier-ignore
    [0xd8741a, 0xc8641a, 0xd98a2a].forEach((c, i) => g.ink('cloth', c).at(-9.8 + i * 1.75, 0, -38.2 - i * 0.29, 9.5, 1, (g) => g.quad([-0.75, 0.7, 0], [0.75, 0.7, 0], [0.75, 2, 0], [-0.75, 2, 0], { p: [0.35, 0.35, 0, 0] }))); // prettier-ignore
  });

  // ---- the old tree and the small things ----
  P.part('small', { near: 90, close: 18 }, (g) => {
    g.at(-14, 0, 32, 0, 1, (g) => {
      g.ink('brick', undefined, { p: 0.5, q: 0.4, age: 0.6 }).round([[2.6, 0], [2.6, 0.5], [2.4, 0.52], [2.4, 0.4]], 18).ink('mud').round([[2.4, 0.42], [0, 0.5]], 14); // prettier-ignore
      props(g.move(0, 0.1, 0), 15, 3.4, 3.4);
    });
    g.at(24, 0, -3, 0, 1, (g) => well(g));
    g.at(27.5, 0, 40, -120, 1, (g) => spiritHouse(g));
    for (const [x, z] of [[3.4, 22.2], [-3.4, 22.2], [6.6, 19], [-6.6, 19]]) g.at(x, 0, z, 0, 1, (g) => pot(g, 0.75, 0x4a7a3a)); // prettier-ignore
    for (const [x, z, h] of [[25.6, -1.6, 0.8], [26.3, -2.2, 0.7], [-24.8, 21, 0.75]]) g.at(x, 0, z, 0, 1, (g) => jar(g, h)); // prettier-ignore
    for (const [x, z, a] of [[-10.5, 28, 150], [9.5, 27, -160], [12.8, 33, -110]]) g.at(x, 0, z, a, 1, (g) => bench(g)); // prettier-ignore
    g.at(17, 0, 24.5, 0, 1, (g) => {
      g.ink('teak', 0x7a2a1c).both((g) => g.box(0.55, 0, 0, 0.1, 1.9, 0.1)).box(0, 1.85, 0, 1.5, 0.12, 0.12, { under: true }); // prettier-ignore
      g.at(0, 1.82, 0, 0, 1, (g) => bell(g, 0.8));
    });
  });
  P.copies('tung', { near: 70, far: 400 }, (g) => tung(g, 6.4, 0.42, COPY), [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => [s * 3.6, 0, 26 + i * 4.8, s * 90, 0.95 + 0.08 * ((i * 3) % 2), [0xe8b84a, 0xd84a3a, 0xf0ece0, 0x3a8a6a][(i + (s > 0 ? 2 : 0)) % 4]]))); // prettier-ignore

  // ---- trees, lamps, people ----
  P.tree('fig', -14, 32, 17, { wide: 6 });
  for (const [k, x, z, h] of [['frangipani', 11, 23, 5], ['frangipani', -9.5, 21, 4.5], ['frangipani', 12, -34, 5], ['coconut', 27.5, 30, 13], ['coconut', 28, 26, 11], ['coconut', -28, -22, 12], ['tamarind', -26, 38, 12], ['mango', 27, -27, 9], ['mango', -10, -42, 8], ['banana', 28, -40, 4], ['banana', 26, -42, 3.6], ['bamboo', 6, -43, 9], ['shower', 24, 34, 8]]) P.tree(k, x, z, h); // prettier-ignore
  for (const [x, z] of [[4.4, 40], [-4.4, 40], [12, 14], [-12, 14], [12, -13], [-12, -14]]) { P.lamp(x, 3, z, 0.4); } // prettier-ignore
  P.copies('lamp post', { near: 60, far: 500 }, (g) => { g.ink('teak', 0x4a2c18).box(0, 0, 0, 0.1, 2.7, 0.1).ink('lamp', 0xffd8a0).box(0, 2.72, 0, 0.22, 0.3, 0.22).ink('teak', 0x4a2c18).box(0, 3.02, 0, 0.36, 0.12, 0.36, { top: 0.2 }); }, [[4.4, 0, 40], [-4.4, 0, 40], [12, 0, 14], [-12, 0, 14], [12, 0, -13], [-12, 0, -14]]); // prettier-ignore
  P.crowd(-13, 27, 4, 2.4);
  P.crowd(6, 25, 3, 2);
  P.walk([[0, 56], [0, 26], [9, 24], [10, -4], [9.6, -33], [-9.6, -33], [-10, -4], [-9, 24], [0, 26]], { width: 1.6, perMetre: 0.04 }); // prettier-ignore
  P.seat([-3.6, -1.2, 1.2].map((z) => [-22 + z, 0.83, 17.7, 180]));
  P.sound('chant', 0, 2, -4, { r: 45 });
  P.sound('birds', -14, 10, 32, { r: 60 });
  P.point({
    id: 'image',
    name: 'The old image',
    local: 'พระประธาน',
    x: 0,
    z: -2,
    r: 5,
    kind: 'shrine',
    about: {
      en: 'Take off your shoes at the stair. The image looks east, towards the morning.',
      th: 'ถอดรองเท้าก่อนขึ้นวิหาร องค์พระหันพระพักตร์ไปทางทิศตะวันออก รับแสงยามเช้า',
    },
  });
  P.point({
    id: 'chedi',
    name: 'The chedi',
    local: 'พระธาตุ',
    x: 0,
    z: -13,
    r: 4,
    kind: 'shrine',
    about: {
      en: 'Walk round it three times, always with your right side to it.',
      th: 'เดินเวียนประทักษิณสามรอบ โดยให้พระธาตุอยู่ทางขวามือเสมอ',
    },
  });
  P.point({
    id: 'drum',
    name: 'The drum',
    local: 'กลองปู่จา',
    x: 18.5,
    z: 12,
    r: 3,
    kind: 'bell',
    about: {
      en: 'Beaten on the evening before each holy day.',
      th: 'ตีในเย็นวันโกน ก่อนวันพระทุกครั้ง',
    },
  });
}
