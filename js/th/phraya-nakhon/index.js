// The cave of Phraya Nakhon: one hollow hill of limestone over a pit that place.js digs into the land, with a trail up to it from the beach.
import { karst, stone } from '../karst.js';
import { fleet, shack, walkway } from '../andaman.js';
import { litter } from '../andaman-sand.js';
import { bench, lantern } from '../kit/parts.js';
import { boulder } from '../erawan-falls/rock.js';
import { lay } from '../trail.js';
import { pavilion } from './pavilion.js';
import { place, DECK, FLOOR, HALL, HILL, SEA, STAIR, TRAIL } from './place.js';
export { place };
const { cos, hypot, max, min, sin, PI } = Math;
// the survey's heights every 10 m
const LAND = { x: -80, z: -80, step: 10, w: 21, rows: [129,131,131,130,130,129,128,128,127,126,125,125,123,122,120,116,113,109,105,101,98,124,124,127,127,128,128,128,128,128,128,127,127,126,124,120,117,114,109,106,104,100,119,120,123,125,126,127,128,129,130,130,129,129,128,126,123,119,116,111,108,106,103,115,118,120,123,125,127,128,129,130,131,132,131,131,130,127,123,120,116,112,108,106,112,115,119,121,125,127,129,130,132,133,134,134,134,133,130,127,124,119,115,112,111,110,114,119,122,124,127,130,133,134,135,136,137,137,136,135,133,128,124,120,117,115,109,114,118,121,123,126,129,132,134,136,137,139,140,139,140,136,132,127,124,121,116,108,114,118,120,123,126,129,132,136,138,140,142,143,144,144,142,138,133,129,124,119,109,114,118,120,123,126,130,134,137,140,142,144,145,147,147,144,141,137,132,127,122,109,114,120,121,125,128,131,135,139,141,143,146,148,149,149,146,143,139,135,131,126,110,115,121,124,127,130,133,137,141,143,145,147,149,151,150,149,146,141,138,135,131,111,117,122,127,130,133,136,139,142,144,146,148,150,151,151,150,147,143,140,138,135,112,118,124,129,133,136,138,141,143,145,147,149,150,151,151,150,148,145,142,140,137,115,119,125,130,134,137,139,142,144,146,147,149,150,151,151,150,148,146,144,141,139,117,124,129,134,137,139,142,144,145,147,148,149,150,150,150,150,149,147,145,143,142,123,127,132,137,141,143,144,146,146,148,149,150,150,150,150,150,149,147,146,144,143,128,133,138,141,144,146,146,148,148,149,150,151,151,151,150,150,149,148,147,146,145,133,136,140,143,146,148,149,150,151,151,151,151,151,151,151,150,149,148,148,147,146,135,139,142,145,148,150,151,152,153,153,152,152,152,151,151,150,149,149,149,148,147,139,142,146,149,150,152,153,154,155,154,153,153,152,152,151,150,150,149,149,148,148,143,145,149,152,154,154,155,156,156,155,154,153,153,152,151,150,150,150,149,149,149,147,150,153,155,157,157,158,158,158,157,155,154,153,152,152,151,151,150,150,150,149,149,152,155,157,159,160,160,159,158,158,156,155,153,152,152,151,151,151,151,151,150] }; // prettier-ignore
/** the hole over the second chamber: [x, y, z, radius] of its middle line from north to south, and how it widens upwards */
export const HOLE = { x: 39, y: 141, z: 46, a: 11, b: 31 };
export const MOUTH = { x: 2, y: 129, z: -17, a: 13, b: 13 };
const CUTS = [
  // the first chamber, open to the sky, and the way down into it
  { pts: [[-8, 133, -60, 4], [-7, 132, -46, 4.6], [-7, 127, -34, 6]], rough: 0.7 },
  { pts: [[-2, 121, -24, 10], [3, 116, -12, 10.5]], rough: 1.2 },
  { pts: [[0, 124, -22, 11], [3, 146, -17, 15]], rough: 1.4 },
  // under the bridge of rock
  { pts: [[6, 114, -8, 7.5], [16, 111, 3, 7.4], [26, 109.5, 15, 9]], rough: 1.2 },
  // the second chamber, and its hole
  { pts: [[17, 106, 38, 26], [26, 106, 60, 27]], rough: 1.9 },
  { pts: [[27, 117, 43, 20], [33, 118, 59, 20]], rough: 1.6 },
  { pts: [[36, 131, 29, 12], [38, 131, 63, 12.5]], rough: 1.3 },
  { pts: [[38, 143, 26, 11.5], [40, 143, 66, 11.5]], rough: 1.3 },
  { pts: [[40, 156, 24, 14], [42, 156, 68, 14]], rough: 1.3 },
]; // prettier-ignore
// blocks under the holes: x, z, size
const FALLEN = [[33, 39, 1.9], [35.4, 41.6, 1.2], [30.5, 49, 1.7], [32.3, 50.6, 0.8], [43, 47, 2.4], [40.4, 48.6, 1.1], [29, 55, 0.9], [35, 60, 1.9], [37, 58.4, 0.8], [3.5, 44, 1.2], [8, 66, 1.8], [31, 32, 0.8], [22, 52, 0.8], [33.4, 35.6, 0.6], [27.6, 51, 0.5], [10.6, 62.6, 0.8]]; // prettier-ignore
export function* build(P) {
  stone(P);
  const rock = yield* karst(P, 'hill', {
    plan: HILL, h: 150, seed: 57, relief: LAND, rough: 0.22, notch: 0, lean: 0, foot: FLOOR - 5, drip: 1,
    close: 62, cells: [4, 1.33, 0.8], // fine all round the chamber: where fine meets coarse a crack would let the day in
    // rock under the stair and the landing, air over them
    ways: [{ pts: [...STAIR.slice(2).map(([x, y, z]) => [x, y - 0.95, z]), [DECK[0], DECK[1] - 0.95, DECK[2]]], w: 4.4, up: 5, down: 14 }], cuts: CUTS, trees: 6.5, tall: [5, 11],
    // a bridge that was left when the roof came down
    hangs: [{ pts: [[-19, 128, -12, 4.2], [-6, 126.4, -15, 2.5], [6, 126.2, -16.5, 2.1], [15, 127.4, -15, 3], [24, 128, -12, 5]], rough: 1 }],
    fine: [[16, 2, 14]], seal: (x, y, z) => y > FLOOR && y < 142 && hypot(x - 22, z - 48) < 48, // the walls and the roof of the great chamber
    keep: (x, z, y) => hypot(x - DECK[0], z - DECK[2]) > 5 && !(y < 120 && STAIR.some((p) => hypot(p[0] - x, p[2] - z) < 4)),
  }); // prettier-ignore
  const ground = (x, z) => P.ground(x, z);
  // ---- the pavilion ----
  P.part('pavilion', { near: 190, close: 30 }, (g) => g.at(HALL.x, HALL.y, HALL.z, HALL.turn, 1, pavilion));
  P.bump({ floors: ramp(HALL, 3.1, 6.1, 1.35, 1.3) });
  // ---- the wood on the floor: slender, for the light is far up ----
  for (const [kind, x, z, h, turn] of [
    ['jungle1', 41, 40, 15, 40], ['jungle2', 45, 54, 17, 200], ['fig', 37, 68, 14, 120], ['young', 34, 53, 5, 60], ['young', 28, 62, 4, 10], ['jungle1', 25, 75, 13, 300], ['pandan', 32, 45, 2.6, 0],
    ['young', 38, 46, 6, 250], ['pandan', 25, 57, 2.4, 90], ['young', 10, 58, 4.4, 170], ['banana', 39, 33, 3.6, 20], ['banana', 41, 30.5, 3, 140], ['pandan', 2, 50, 2.2, 210], ['young', 0, 42, 3.4, 30],
    ['young', 48, 43, 5, 90], ['pandan', 40, 58, 2.6, 190], ['banana', 19, 64, 3.4, 260], ['young', 3, 30, 2.4, 320], ['jungle2', 14, 70, 11, 80], ['pandan', 12, 56, 2.1, 20], ['banana', 5, 60, 3, 70],
  ]) if (rock.f(x, FLOOR + 1.5, z) < -0.5) P.tree(kind, x, z, h, { turn, lamp: 0 }); // prettier-ignore
  litter(P, 'leaves', [[6, 30], [5, 50], [20, 57], [32, 46], [30, 30], [16, 27]], { y: ground, w: 9, n: 11, leaves: 0.94 }); // prettier-ignore
  litter(P, 'leaves before the stair', [[24, 22], [27, 32], [25, 47], [38, 54]], { y: ground, w: 6, n: 16, seed: 4, leaves: 0.92 }); // prettier-ignore
  // what came down with the blocks, down to the size of a fist: thick round them, thinner between
  const bits = [],
    chance = (i, k) => (((sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;
  for (let i = 0; i < 230; i++) {
    const [a, b, r] = i % 5 ? FALLEN[i % FALLEN.length] : [6 + 34 * chance(i, 5), 24 + 38 * chance(i, 6), 0], turn = chance(i, 1) * 2 * PI, d = r * 1.1 + 4.2 * chance(i, 2) ** 2; // prettier-ignore
    const x = a + d * sin(turn), z = b + d * cos(turn), size = 0.07 + 0.3 * chance(i, 3) ** 3; // prettier-ignore
    if (hypot(x - HALL.x, z - HALL.z) > 6.6 && rock.f(x, FLOOR + 1.5, z) < -0.5)
      bits.push([x, ground(x, z) - size * 0.2, z, i * 77, size]);
  }
  P.copies('stones', { near: 60, far: 160 }, (g) => (g.fine ? boulder(g, 0, 0, 0, 1, 5, 0x8f8a7c, 8) : g.ink('rock', 0x8f8a7c, { q: 0.45, age: 0.6 }).ball(0, 0, 0, 1.1, 0.7, 0.9, 5)), bits); // prettier-ignore
  // what came down when the roof fell in, under the holes
  P.part('fallen', { near: 130, close: 16 }, (g) => {
    for (const [i, [x, z, r]] of FALLEN.entries()) boulder(g, x, FLOOR + r * 0.12, z, r, i + 3, i % 3 ? 0x8f8a7c : 0x7f8270);
  });
  // ---- the ways ----
  const stairs = {
    w: 1.7,
    mat: 'sandstone',
    colour: 0x7d7566,
    rail: 'rope',
    pile: 0,
    thick: 0.6,
    age: 1,
  };
  P.part('stair', { near: 120, close: 20 }, (g) => {
    g.solid(false);
    walkway(g, STAIR, stairs);
    walkway(g, FROM, { ...stairs, w: 1.5 });
    g.solid(true);
    g.at(DECK[0], DECK[1], DECK[2], 0, 1, (g) => {
      g.ink('slabs', 0xa39a88, { age: 0.8 }).box(0, -5, 0, 5.6, 4.98, 5, {
        under: true,
      });
      g.at(-2.1, 0, -0.6, 90, 1, (g) => bench(g, 1.9, 'teak', 0x7a5c3e));
    });
  });
  // nobody falls over the ropes
  P.bump({
    walls: [...sides(STAIR, 0.92), ...EDGE.slice(1).map((b, i) => [...EDGE[i], ...b, DECK[1] - 1, DECK[1] + 1.1])],
  });
  P.bump({ floors: [...belt(STAIR, 1.7), ...belt(FROM, 1.5)] });
  const up = lay(P, TRAIL, 0.7, 3),
    way = lay(P, SEA, 0.8, 4);
  for (let i = 0; i + 1 < up.length; i += 30)
    P.part('trail ' + i, { near: 60, close: 0 }, (g) =>
      walkway(g, up.slice(i, i + 31), {
        ...stairs,
        w: 1.6,
        piles: 3,
        thick: 0.5,
      }),
    );
  P.part('path', { near: 90, close: 0 }, (g) => P.path(g, SEA, 1.8, { mat: 'sand', colour: 0xcbb890, lift: 0.05, step: 3 }));
  up.forEach(([x, , z], i) => {
    const a = up[max(0, i - 1)], b = up[min(up.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, u = -(b[2] - a[2]) / l, v = (b[0] - a[0]) / l; // prettier-ignore
    for (const side of [-1, 1]) {
      const r = (((sin(i * 12.99 + side * 78.2) * 43758.5) % 1) + 1) % 1, d = side * (2.2 + 2.2 * r), X = x + u * d, Z = z + v * d; // prettier-ignore
      if ((i + side) % 2 && up.every((p) => hypot(p[0] - X, p[2] - Z) > 1.8) && hypot(X - 84, Z + 205) > 14)
        P.tree(r < 0.25 ? 'bamboo' : 'mango', X, Z, 1.2 + 1.9 * r, {
          turn: r * 3600,
          lamp: 0,
        });
    }
  });
  P.part('signs', { near: 90, close: 14 }, (g) => {
    const board = (x, z, turn, text, w = 1.9, y = ground(x, z)) =>
      g.at(x, y, z, turn, 1, (g) => {
        g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(w / 2 - 0.05, -0.4, 0, 0.1, 2.3, 0.1));
        g.at(0, 1.05, 0.06, 0, 1, (g) => P.sign(g, text, w, 0.8, { back: 0x3a2a1a, ink: 0xf2dc9a }));
      });
    board(287, -404, 40, ['ถ้ำพระยานคร', 'PHRAYA NAKHON CAVE', '430 m']);
    board(80.5, -207, 60, ['จุดชมวิว', 'VIEWPOINT'], 1.5);
    board(-4.6, -58, 180, ['ทางลงถ้ำ', 'DOWN TO THE CAVE'], 1.7);
    for (const [x, z, t] of [[84, -198, 60], [30, -152, 160], [270, -390, 40]]) g.at(x, ground(x, z), z, t, 1, (g) => bench(g, 1.9, 'teak', 0x7a5c3e)); // prettier-ignore
    g.at(301, ground(301, -412), -412, 200, 1, (g) =>
      shack(P, g, 'food', {
        w: 6,
        d: 4.4,
        sign: ['น้ำ ผลไม้', 'DRINKS & FRUIT'],
        seed: 4,
        roof: true,
      }),
    );
  });
  fleet(
    P,
    'longtails',
    'longtail',
    [
      [430, -520, 60, 0x2f7fb8],
      [398, -560, 52, 0xd8452f],
      [372, -596, 48, 0x2f9a62],
    ],
    { near: 90 },
  );
  // lanterns for the night
  for (const [x, y, z, k] of LAMPS) P.lamp(x, y, z, k, 0xffc27a);
  P.part('lanterns', { near: 60, close: 12, solid: false }, (g) => {
    for (const [x, y, z, , post] of LAMPS) {
      if (post)
        g.ink('teak', 0x5a4028, { age: 0.6 })
          .box(x, y - 2.3, z, 0.08, 2.5, 0.08)
          .box(x + 0.14, y + 0.12, z, 0.36, 0.05, 0.05);
      g.at(x + (post ? 0.28 : 0), y, z, 0, 1, (g) => lantern(g, 0.26, 0xf0c070));
    }
  });
  // ---- who is there: most come for the light ----
  const best = [9.6, 11.7];
  P.crowd(DECK[0] + 1.5, DECK[2] + 0.4, 2, 0.6, {
    y: DECK[1],
    turn: -28,
    hours: [8.5, 15.5],
    snap: { share: 0.6 },
  });
  P.crowd(26, 31, 3, 1.4, { turn: -50, hours: best, snap: { share: 0.75 } });
  P.crowd(7, 33, 2, 0.8, { turn: 60, hours: [9, 15], snap: { share: 0.3 } });
  P.walk(
    STAIR.map((p) => [...p]),
    { width: 0.6, perMetre: 0.06, hours: [8.5, 15.5] },
  );
  P.walk(
    up.filter((_, i) => i % 2 === 0 || i === up.length - 1),
    { width: 0.5, perMetre: 0.035, hours: [8.5, 16] },
  );
  P.walk(way, { width: 1, perMetre: 0.07, hours: [8, 17] });
  P.sound('birds', 38, 118, 50, { r: 70 });
  P.sound('birds', 60, 95, -190, { r: 90 });
  P.point({ id: 'pavilion', name: 'The pavilion in the cave', local: 'พลับพลาในถ้ำ', ...HALL, r: 5, kind: 'view', about: 'Four gables, open on all sides, built in the city, taken apart, brought here by sea and carried over the hill. The sun stands on its roof from about ten to eleven; before and after it only walks along the walls.' }); // prettier-ignore
  P.point({ id: 'bridge', name: 'The bridge of rock', local: 'สะพานหิน', x: -2, y: 117, z: -16, r: 6, kind: 'view', about: 'All that is left of the roof of the first chamber. The stair goes down beneath it.' }); // prettier-ignore
  P.point({ id: 'lookout', name: 'The lookout over Laem Sala', local: 'จุดชมวิวแหลมศาลา', x: 84, z: -200, r: 6, kind: 'view', about: 'Halfway up, the wood opens for a moment: the bay, the casuarinas behind the beach, and the boats that bring those who do not want to climb twice.' }); // prettier-ignore
  // the air down there is damp and full of dust: it shows the sun
  P.damp(28, 118, 48, 36, 34, { k: 0.26, day: true });
  P.damp(2, 119, -16, 17, 17, { k: 0.2, day: true });
  let dark = null;
  P.here(() => import('./dark.js').then((m) => (dark = m)).catch((e) => console.error('phraya-nakhon', e)));
  P.tick((dt, eye) => dark?.look(P, eye, [HOLE, MOUTH]));
}
/** x, y, z, how bright, on a post? */
const LAMPS = [[HALL.x, HALL.y + 3.6, HALL.z, 0.55, 0], [30.4, DECK[1] + 2.2, 12.6, 0.35, 1], [-4.2, 119.6, -17.6, 0.35, 1], [-9.6, 131, -52, 0.3, 1]]; // prettier-ignore
/** from the landing down to the floor */
const FROM = [[27, DECK[1], DECK[2] + 2.4], [25.2, FLOOR + 2.2, 23], [23.4, FLOOR + 0.7, 27.4]]; // prettier-ignore
/** the rim of the landing, open where the stair comes and where it goes on */
const EDGE = [[27.6, 12], [30.8, 12], [30.8, 17], [28.9, 17]]; // prettier-ignore
/** what holds one on a stair, d metres to both sides of its middle */
const sides = (L, d) => {
  const at = (i, s) => {
    const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]); // prettier-ignore
    return [L[i][0] - ((b[2] - a[2]) / l) * s, L[i][2] + ((b[0] - a[0]) / l) * s];
  };
  return L.slice(1).flatMap((b, i) =>
    [-d, d].map((s) => [...at(i, s), ...at(i + 1, s), min(L[i][1], b[1]) - 0.5, max(L[i][1], b[1]) + 1.1]),
  );
};
/** slopes to walk on along a line, w wide */
const belt = (L, w) =>
  L.slice(1).flatMap((b, i) => {
    const a = L[i], l = hypot(b[0] - a[0], b[2] - a[2]), u = (-(b[2] - a[2]) / l) * (w / 2), v = ((b[0] - a[0]) / l) * (w / 2), e = 0.25 / l; // prettier-ignore
    const [A, B] = [[a, -e], [b, 1 + e]].map(([, t]) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); // prettier-ignore
    const q = [[A[0] - u, A[1], A[2] - v], [A[0] + u, A[1], A[2] + v], [B[0] + u, B[1], B[2] + v], [B[0] - u, B[1], B[2] - v]]; // prettier-ignore
    return [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; // prettier-ignore
  });
/** the slope over the pavilion's steps, from d1 metres before its middle to d0, w to both sides, h high */
const ramp = ({ x, y, z, turn }, d0, d1, h, w) => {
  const a = (turn * PI) / 180, at = (s, d, t) => [x + cos(a) * s + sin(a) * d, y + t, z - sin(a) * s + cos(a) * d], q = [at(-w, d0, h), at(w, d0, h), at(w, d1, 0), at(-w, d1, 0)]; // prettier-ignore
  return [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; // prettier-ignore
};
