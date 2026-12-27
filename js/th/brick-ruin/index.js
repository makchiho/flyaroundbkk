// A brick ruin with a prang, the second of the two worked examples: a moat, a broken wall, the hall without its roof, the image under the open sky.
import { chedi, prang } from '../kit/chedi.js';
import { buddha } from '../kit/figures.js';
import { base, dice, rubble, ruinWall, stump } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
export { place } from './place.js';
export function build(P) {
  P.flood(0xffb060, 1.1, 20);
  // ---- the ground: dry grass, worn ways of brick, the moat in front of the wall ----
  P.part('ground', { solid: false }, (g) => {
    P.paving(g, [[-29, -33], [29, -33], [29, 49], [-29, 49]], { mat: 'lawn', ink: { p: 0.55 }, lift: 0.03, cell: 8 }); // prettier-ignore
    P.path(g, [[0, 64], [0, 33.6]], 2.6, { mat: 'bricks', ink: { age: 0.7 }, lift: 0.07, edge: 0.1 }); // prettier-ignore
    P.path(g, [[-13.5, 30], [-14, 8], [-13, -20], [0, -25.5], [13, -20], [14, 8], [13.5, 30]], 1.5, { mat: 'mud', lift: 0.06, smooth: 4 }); // prettier-ignore
  });
  // the wall round it all: long stretches still stand, others are a line of bricks in the grass
  P.part('wall', { near: 220 }, (g) => {
    const side = (x, z, turn, l, seed, holes) => {
      const n = Math.max(1, Math.round(l / 9)), r = dice(seed); // prettier-ignore
      g.at(x, 0, z, turn, 1, (g) => {
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n - 0.5) * l, whole = r(), own = (holes || []).filter((q) => Math.abs(q.x - x) < l / n / 2).map((q) => ({ ...q, x: q.x - x })); // prettier-ignore
          g.at(x, P.ground(0, 0) * 0, 0, 0, 1, (g) => ruinWall(g, l / n, own.length ? 3 : 0.5 + 1.9 * whole, 0.75, { seed: seed * 10 + i, low: own.length ? 0.6 : 0.3, holes: own, plaster: 0.15 + 0.5 * whole, bite: 0.9 })); // prettier-ignore
        }
      });
    };
    side(0, 48, 0, 56, 1, [{ x: 0, y: 0, w: 2.2, h: 2.9 }]);
    side(28, 8, 90, 80, 2);
    side(-28, 8, -90, 80, 3);
    side(0, -32, 180, 56, 4);
  });

  // ---- the prang on its terrace, its stairs to the east ----
  P.part('prang', { near: 340, close: 36 }, function* (g) {
    g.at(0, 0, -10, 0, 1, (g) => {
      base(g, 21, 21, 1.8, { steps: 3, floor: ['bricks', 0x9a6248, { age: 0.8 }] });
      P.steps(g, { z: 9.9, w: 3, y: 1.8, mat: 'brick', cheekMat: 'brick', ink: { q: 0.4, age: 0.7 }, colour: undefined });
    });
    yield;
    g.at(0, 1.8, -10, 0, 1, (g) => prang(g, 24, { skin: 'brick', slim: 0.42, porches: 4, trident: false, o: { p: 0.42, q: 0.35, age: 0.75 } })); // prettier-ignore
  });
  // two chedis that have sunk to one side
  P.part('chedis', { near: 260 }, (g) => {
    g.push().move(-20, -0.35, -17).roll(3.4).tilt(1.5);
    chedi(g, 14, { skin: 'brick', base: 'square', o: { p: 0.35, q: 0.4, age: 0.8 } });
    g.pop();
    g.push().move(20, -0.5, -16).roll(-4.6);
    chedi(g, 13, { skin: 'brick', base: 'octagon', tip: false, o: { p: 0.2, q: 0.55, age: 0.9 } });
    g.pop();
    g.at(-20, 0, -17, 0, 1, (g) => base(g, 11, 11, 0.6, { steps: 2 }));
    g.at(20, 0, -16, 0, 1, (g) => base(g, 10.5, 10.5, 0.6, { steps: 2 }));
  });

  // ---- the hall: walls to half their height, stumps of columns, the image in the open ----
  P.part('hall', { near: 260 }, function* (g) {
    g.push().move(0, 0, 18);
    base(g, 15, 27, 1.05, { steps: 3, floor: ['bricks', 0x9a6248, { age: 0.8, q: 0.4 }] });
    P.steps(g, { z: 13, w: 3.4, y: 1.05, mat: 'brick', cheekMat: 'brick', ink: { q: 0.4, age: 0.7 }, colour: undefined });
    g.move(0, 1.05, 0);
    const win = (n, l) =>
      Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * l, y: 1.1, w: 0.85, h: 2.5, arch: 1 }));
    for (const s of [1, -1]) {
      g.at(s * 5.7, 0, -1, s * 90, 1, (g) => ruinWall(g, 22, 5.2, 0.9, { seed: 11 + s, low: 0.22, holes: s > 0 ? win(5, 22).slice(2) : win(5, 22).slice(0, 3), plaster: 0.55, grass: 0.4 })); // prettier-ignore
      yield;
    }
    g.at(0, 0, -11.6, 180, 1, (g) => ruinWall(g, 12.3, 6.2, 0.9, { seed: 21, low: 0.62, plaster: 0.6, grass: 0.35 }));
    g.at(0, 0, 9.6, 0, 1, (g) => ruinWall(g, 12.3, 4.6, 0.9, { seed: 24, low: 0.25, holes: [{ x: 0, y: 0, w: 1.9, h: 3.4, arch: 1 }], plaster: 0.5, grass: 0.4 })); // prettier-ignore
    yield;
    const h = dice(5);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.at(s * 2.9, 0, 7 - i * 2.9, h() * 90, 1, (g) => stump(g, 0.42, 0.5 + 3.6 * h() ** 1.6, { seed: i * 2 + s, plaster: 0.25 })); // prettier-ignore
    g.pop();
  });
  P.part('image', { near: 200, close: 30, solid: false }, (g) => {
    g.at(0, 1.05, 9.6, 0, 1, (g) => {
      base(g, 5.4, 3.8, 1.1, { steps: 3, plaster: 0.5, floor: ['brick', undefined, { p: 0.5 }] });
      g.at(0, 1.1, 0, 0, 1, (g) => buddha(g, 3.7, { skin: 'white', robe: 0xe08a20, base: 0.1, o: { age: 0.75 } }));
    });
  });
  P.bump({ boxes: [[0, 9.6, 0, 2, 2.7, 1.05, 5.5]] });

  // ---- what lies about ----
  P.part('fallen', { near: 110, solid: false }, (g) => {
    for (const [x, z, r, n, s] of [[-9.5, 22, 2.4, 22, 1], [9.8, 12, 2, 16, 2], [-24, -6, 3, 20, 3], [23, 6, 3, 18, 4], [-24, 36, 2.6, 16, 5], [18, -26, 3, 20, 6], [4.4, 34, 1.6, 10, 7]]) g.at(x, 0, z, 0, 1, (g) => rubble(g, r, n, { seed: s })); // prettier-ignore
    // small chedis of which only the foot is left
    for (const [x, z, s] of [[-19, 2, 1], [-20, 13, 2], [19, 1, 3], [20.5, 14, 4], [-19, 25, 5], [20, 27, 6]]) g.at(x, 0, z, s * 13, 1, (g) => (base(g, 4.2, 4.2, 1, { steps: 3 }), g.at(0, 1, 0, 0, 1, (g) => (s % 3 ? stump(g, 1.1, 0.7 + (s % 4) * 0.45, { seed: s, mat: 'brick', plaster: 0.2, sides: 18 }) : rubble(g, 1, 9, { seed: s }))))); // prettier-ignore
    for (const [x, z, a] of [[-5, 41, 160], [6, 41, -165]]) g.at(x, 0, z, a, 1, (g) => bench(g, 1.6, 'granite')); // prettier-ignore
    g.at(5.4, 0, 51.6, -8, 1, (g) => {
      g.ink('teak', 0x5a4030, { age: 0.6 }).both((g) => g.box(1, 0, 0, 0.1, 1.5, 0.1));
      P.sign(g.move(0, 0.75, 0.02), ['วัดต้นตาล', 'WAT TON TAN'], 1.9, 0.75, { back: 0x4a3424, ink: 0xf4ead0 });
    });
  });
  P.copies('floodlight', { near: 40, far: 90 }, (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.3, 0.12, 0.2).box(0, 0.12, 0, 0.34, 0.26, 0.16).ink('lamp', 0xffd090).box(0, 0.15, -0.09, 0.28, 0.2, 0.02), [[-7, 0, 5, 0], [7, 0, 5, 0], [-12, 0, -4, -50], [12, 0, -4, 50], [4.6, 0, 33.4, 20], [-11, 0, 27, -90], [11, 0, 27, 90]]); // prettier-ignore

  // ---- trees: sugar palms, a tamarind, a fig that has begun on the wall ----
  for (const [k, x, z, h] of [['fig', -24.5, -27, 15], ['tamarind', 24, 38, 13], ['rain', 38, -14, 16], ['royal', -36, 30, 15], ['royal', -38, 24, 17], ['royal', 36, 52, 16], ['royal', 41, 30, 14], ['flame', -22, 44, 8], ['shrub', 14, 44, 1.6], ['shrub', -9, -29, 1.8], ['shrub', 26, -7, 1.7]]) P.tree(k, x, z, h); // prettier-ignore
  for (const [x, z] of [[-9.5, 34], [9.5, 34], [0, 5.2]]) P.lamp(x, 1, z, 0.35, 0xffb060, { spark: false }); // prettier-ignore
  P.crowd(-3, 37, 3, 2, { turn: 180 });
  P.crowd(8, 4, 2, 1.4);
  P.walk([[0, 60], [0, 36], [-13.5, 30], [-14, 8], [-13, -20], [0, -25.5], [13, -20], [14, 8], [13.5, 30], [0, 36]], { width: 1.2, perMetre: 0.03 }); // prettier-ignore
  P.sound('birds', 24, 8, 38, { r: 70 });
  P.point({
    id: 'image',
    name: 'The image under the sky',
    local: 'พระประธานกลางแจ้ง',
    x: 0,
    z: 13.5,
    r: 4,
    kind: 'shrine',
    about: {
      en: 'The roof burned and the rain has washed it for centuries. Somebody still brings it a robe every year.',
      th: 'หลังคาถูกไฟไหม้ไปนานแล้ว องค์พระตากแดดตากฝนมาหลายร้อยปี แต่ยังมีคนนำผ้ามาห่มให้ทุกปี',
    },
  });
  P.point({
    id: 'prang',
    name: 'The prang',
    local: 'ปรางค์ประธาน',
    x: 0,
    z: 3,
    r: 4,
    kind: 'view',
    about: {
      en: 'In the evening the sun goes down right behind it.',
      th: 'ยามเย็น พระอาทิตย์ตกตรงหลังองค์ปรางค์พอดี',
    },
  });
}
