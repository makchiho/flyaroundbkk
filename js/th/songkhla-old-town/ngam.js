// Nang Ngam Road, the second street of the old town, 180 m from the lake: bakers, sweets, frozen egg ice cream, and a court where noodles are eaten
// under the stage of the Chinese opera. Line and width of the road: the open map. Houses, shops, names, stage and painting are made up.
import { groups } from '../groups.js';
import { COPY } from '../kit/mats.js';
import { lampPost } from '../kit/parts.js';
import { stool, table } from '../market/stalls.js';
import { plant } from '../phuket-old-town/shops.js';
import { shrine } from '../phuket-old-town/shrine.js';
import { dice } from '../kit/ruins.js';
import { house } from './house.js';
import { houses, dress } from './index.js';
const { sin, cos, PI, floor } = Math;
export const Y = 2.45,
  WEST = 170.2,
  EAST = 179;
const COURT = 108; // z of the middle of the opera court
const SHOPS = [
  ['เตาอบเก่าแม่ละมุน', '餅', 'LAMUN OLD OVEN BAKERY', 'food'], ['ผ้าทอเกาะยอ', '', 'KO YO COTTON', 'cloth'], ['ข้าวต้มมัดยายนวล', '粽', 'RICE CAKES IN LEAVES', 'jars'], ['กาแฟสองคูหา', '', 'TWO DOOR COFFEE', 'cafe'],
  ['ไอติมไข่แข็งหน้าซอย', '冰', 'FROZEN EGG ICE CREAM', 'food'], ['กรอบรูปหน้าต่างเขียว', '畫', 'PICTURE FRAMES', 'gallery'], ['ขนมไข่เตาถ่าน', '', 'CHARCOAL EGG CAKES', 'food'], ['สมุนไพรร้อยลิ้นชัก', '藥', 'HERBS, A HUNDRED DRAWERS', 'jars'],
  ['ซาลาเปาลูกโต', '包', 'BIG STEAMED BUNS', 'food'], ['หนังสือเก่าริมถนน', '書', 'SECOND-HAND BOOKS', 'books'], ['เสื่อกระจูด', '', 'WOVEN REED MATS', 'goods'],
]; // prettier-ignore
const ROWS = [
  [-1, 50, 'p5 w4.7 w4.7 e6.2 c7 p4.8 w4.8 w4.6 e6.4 p5 c7.2 w4.8 w4.8 p5.2 e6.2 w5', 15],
  [1, 50, 'w4.8 p5 e6.2 w4.7', 14],
  [1, 81, 'c7 w4.8 p5', 14],
  [1, 116, 'e6 w4.7 w4.7 p5', 14],
];
// what is sold before the doors, by the name on the board
const WARES = { BAKERY: 'buns', LEAVES: 'leaves', ICE: 'ice', EGG: 'eggs', STEAMED: 'steam' };

/** a table by the door and what lies on it; its front looks to +z */
function sold(g, kind) {
  table(g, 1.7, 0.7, 0.76, { colour: kind === 'steam' ? 0x8a8a84 : 0x7a5638 });
  const top = 0.78;
  if (kind === 'steam') {
    // towers of bamboo steamers, one open
    for (const [x, n] of [[-0.5, 4], [0.08, 3], [0.58, 2]]) for (let i = 0; i < n; i++) g.ink('bamboo', 0xc8a468, { age: 0.3 }).at(x, top + i * 0.13, 0, 0, 1, (g) => g.round([[0.24, 0], [0.25, 0.02], [0.25, 0.11], [0.23, 0.12], [0, 0.12 + (i === n - 1 && x < 0.5 ? 0.05 : 0)]], g.close ? 22 : 10)); // prettier-ignore
    if (g.fine) for (let i = 0; i < 7; i++) { const a = i * 1.047, q = i ? 0.145 : 0; g.ink('plain', 0xf4efe2, { glow: 0.3 }).ball(0.58 + q * cos(a), top + 0.285, q * sin(a), 0.064, 0.045, 0.064, 12); } // prettier-ignore
    return;
  }
  if (!g.fine)
    return void g
      .ink('plain', { buns: 0xc8843c, leaves: 0x4a7a38, eggs: 0xe0a850, ice: 0xd8dcd8 }[kind])
      .box(0, top, 0, 1.5, 0.12, 0.55);
  if (kind === 'ice') {
    // two drums in a chest of ice, small glasses with a scoop and a yolk, frozen hard
    g.ink('teak', 0x2f6a74, { q: 1, age: 0.4 }).box(-0.4, top, 0, 0.8, 0.36, 0.58);
    for (const x of [-0.6, -0.2]) g.ink('steel', 0xc8ccca).at(x, top + 0.36, 0, 0, 1, (g) => g.round([[0.17, 0], [0.18, 0.03], [0.16, 0.05], [0.03, 0.07], [0.03, 0.11], [0, 0.12]], 18)); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const x = 0.2 + (i % 3) * 0.22, z = i < 3 ? -0.13 : 0.14; // prettier-ignore
      g.ink('glass', 0xc8dcd8, { p: 0.3 }).at(x, top, z, 0, 1, (g) => g.round([[0.035, 0], [0.02, 0.03], [0.05, 0.06], [0.072, 0.1]], 12)); // prettier-ignore
      g.ink('plain', 0xf2e6c4, { glow: 0.2 }).ball(x, top + 0.105, z, 0.055, 0.048, 0.055, 10).ink('plain', 0xf09a1c, { glow: 0.3 }).ball(x + 0.012, top + 0.148, z + 0.012, 0.024, 0.016, 0.024, 9); // prettier-ignore
    }
    return;
  }
  if (kind === 'eggs') {
    // a pan with hollows over charcoal, the baked ones heaped in a basket
    g.ink('brick', 0x9a5a3c, { age: 0.5 }).at(-0.45, top, 0, 0, 1, (g) => g.round([[0.2, 0], [0.27, 0.16], [0.27, 0.22], [0.24, 0.22], [0, 0.2]], 20)); // prettier-ignore
    g.ink('iron', 0x2a2826).at(-0.45, top + 0.22, 0, 0, 1, (g) => g.round([[0.25, 0], [0.26, 0.03], [0, 0.03]], 20)); // prettier-ignore
    for (let i = 0; i < 7; i++) { const a = i * 1.047, q = i ? 0.15 : 0; g.ink('plain', i % 3 ? 0xe8b04c : 0xf4d88a).ball(-0.45 + q * cos(a), top + 0.255, q * sin(a), 0.055, 0.03, 0.055, 9); } // prettier-ignore
    g.ink('bamboo', 0xb8925c, { age: 0.4 }).at(0.35, top, 0, 0, 1, (g) => g.round([[0.26, 0], [0.33, 0.1], [0.31, 0.1], [0, 0.04]], 20)); // prettier-ignore
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.05 * Math.sqrt(26 - i); g.ink('plain', i % 4 ? 0xdc9c3e : 0xc88430).ball(0.35 + q * cos(a), top + 0.07 + i * 0.0055, q * sin(a), 0.055, 0.035, 0.05, 8); } // prettier-ignore
    return;
  }
  for (const x of [-0.42, 0.42]) {
    g.ink('steel', 0xb8b8b0, { age: 0.3 }).box(x, top, 0, 0.78, 0.025, 0.6);
    for (let i = 0; i < (kind === 'buns' ? 20 : 18); i++) {
      if (kind === 'buns') { const u = x - 0.29 + (i % 5) * 0.145, v = -0.2 + floor(i / 5) * 0.135, d = (i * 7 + (x > 0 ? 3 : 0)) % 4; g.ink('plain', x > 0 ? [0xc87a30, 0xd08a3a, 0xba6c28, 0xcc8234][d] : [0xe8c070, 0xe0b05c, 0xecca84, 0xdca850][d]).ball(u, top + 0.055, v, 0.062, 0.045, 0.058, 11); if (x > 0) g.ink('plain', 0x5a2c14).ball(u, top + 0.098, v, 0.014, 0.006, 0.014, 6); } // prettier-ignore
      else { const l = floor(i / 9), u = x - 0.24 + (i % 3) * 0.24, v = -0.17 + (floor(i / 3) % 3) * 0.17; g.ink('leaf', [0x4e7a34, 0x5c8a3e, 0x446c30][i % 3], { age: 0.2 }).at(u, top + 0.025 + l * 0.065, v, (i % 4) * 5 - 8, 1, (g) => { g.box(0, 0, 0, 0.2, 0.062, 0.1); if (g.close) g.ink('plain', 0xc8b078).box(-0.045, -0.002, 0, 0.012, 0.067, 0.104).box(0.045, -0.002, 0, 0.012, 0.067, 0.104); }); } // prettier-ignore
    }
  }
}

/** The stage on its posts, 11 m wide and 7 deep; one eats under it. Origin: middle of the front edge, on the ground; looks to +z */
function stage(g) {
  const F = 2.75, R = 6.5, W = 5.5, D = 7; // prettier-ignore
  g.ink('teak', 0x6a4632, { q: 0.5, age: 0.5 }).box(0, F - 0.22, -D / 2, W * 2, 0.22, D, { under: true });
  g.ink('lacquer', 0x7c1a14, { age: 0.55 });
  for (const x of [-W + 0.2, -1.85, 1.85, W - 0.2]) for (const z of [-0.25, -D + 0.25]) { if (z < -1 && Math.abs(x) < 3) continue; g.box(x, 0, z, 0.24, R, 0.24); } // prettier-ignore
  for (const x of [-1.85, 1.85]) g.box(x, 0, -D / 2, 0.24, F - 0.2, 0.24).box(x, 0, -D + 0.25, 0.24, F - 0.2, 0.24);
  g.ink('teak', 0x2f6a5a, { q: 1, age: 0.4 }).box(0, F - 0.32, 0.03, W * 2 + 0.1, 0.4, 0.08, { under: true });
  // painted wall at the back: evening sky, hills in the mist, a pavilion; flanks of boards
  const z = -D + 0.5, H = (y) => F + y; // prettier-ignore
  g.ink('plain', 0xe8c890, { glow: 0.5 }).quad([-W + 0.3, F, z], [W - 0.3, F, z], [W - 0.3, R - 0.4, z], [-W + 0.3, R - 0.4, z]);
  const n = g.fine ? 24 : 8;
  for (const [c, y, a, f, k] of [
    [0xc8a88a, 1.7, 0.45, 1.1, 0.02],
    [0x8a9a92, 1.25, 0.4, 1.7, 0.04],
    [0x4a7068, 0.75, 0.3, 2.6, 0.06],
  ])
    for (let i = 0; i < n; i++) {
      const x = (j) => -W + 0.3 + ((W * 2 - 0.6) * j) / n, h = (j) => H(y + a * sin(x(j) * f + y * 5) + 0.12 * sin(x(j) * f * 2.7)); // prettier-ignore
      g.ink('plain', c, { glow: 0.5 }).quad([x(i), F, z + k], [x(i + 1), F, z + k], [x(i + 1), h(i + 1), z + k], [x(i), h(i), z + k], { E: false }); // prettier-ignore
    }
  if (g.fine) {
    g.ink('plain', 0xd84a2a, { glow: 0.7 }).at(-2.2, H(2.55), z + 0.015, 0, 1, (g) => g.ball(0, 0, 0, 0.36, 0.36, 0.006, 24));
    g.ink('plain', 0x9a2a20, { glow: 0.5 });
    for (let i = 0; i < 3; i++) g.at(2.3, H(0.75 + i * 0.55), z + 0.08, 0, 1 - i * 0.2, (g) => g.quad([-0.75, 0.28, 0], [0.75, 0.28, 0], [0.45, 0.5, 0], [-0.45, 0.5, 0]).box(0, 0, 0, 0.85, 0.28, 0.02)); // prettier-ignore
  }
  g.ink('teak', 0x7a5a42, { q: 1, age: 0.6 });
  for (const e of [-1, 1])
    g.box(e * (W - 0.12), F, -D / 2 - 0.9, 0.08, R - F, D - 2.2, { no: 'x' }).box(
      e * (W - 0.12),
      F,
      -D / 2 - 0.9,
      0.1,
      R - F,
      D - 2.2,
    );
  g.box(0, F, -D + 0.3, W * 2, R - F, 0.1);
  // curtains gathered at the sides and a valance
  if (g.fine) {
    for (const e of [-1, 1]) for (let i = 0; i < 9; i++) g.ink('cloth', i & 1 ? 0xb02a20 : 0x8e1c16).box(e * (W - 0.45 - i * 0.13), F + 0.05, -0.75 + 0.05 * (i & 1), 0.13, R - F - 0.7, 0.08); // prettier-ignore
    for (let i = 0; i < 26; i++) g.ink('cloth', i & 1 ? 0xc8942c : 0xa82218).box(-W + 0.42 + i * 0.407, R - 0.95 - 0.12 * sin(((i % 5) / 4) * PI), -0.5, 0.4, 0.62, 0.04, { under: true }); // prettier-ignore
  }
  // the roof, its ridge drawn up at the ends
  g.ink('teak', 0x5a3a28).box(0, R - 0.1, -0.2, W * 2 + 0.6, 0.2, 0.2, { under: true }).box(0, R - 0.1, -D + 0.2, W * 2 + 0.6, 0.2, 0.2, { under: true }); // prettier-ignore
  g.ink('pantile', 0x9a4a34, { age: 0.6 });
  const a = W + 0.7, m = -D / 2; // prettier-ignore
  g.quad([-a, R - 0.3, 0.8], [a, R - 0.3, 0.8], [a, R + 1.9, m], [-a, R + 1.9, m]).quad([a, R - 0.3, -D - 0.8], [-a, R - 0.3, -D - 0.8], [-a, R + 1.9, m], [a, R + 1.9, m]); // prettier-ignore
  g.ink('teak', 0x5a3a28, { age: 0.6 }).quad([a, R - 0.34, 0.8], [-a, R - 0.34, 0.8], [-a, R + 1.86, m], [a, R + 1.86, m]).quad([-a, R - 0.34, -D - 0.8], [a, R - 0.34, -D - 0.8], [a, R + 1.86, m], [-a, R + 1.86, m]); // prettier-ignore
  g.ink('wash', 0xd8ccb0, { age: 0.6 });
  for (const e of [-1, 1]) { const q = [[e * (a - 0.35), R, 0.1], [e * (a - 0.35), R, -D - 0.1], [e * (a - 0.35), R + 1.78, m]]; g.tri(...q).tri(q[1], q[0], q[2]); } // prettier-ignore
  g.ink('glaze', 0x2f7a62, { age: 0.3 }).tube(Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [u * (a + 0.1), R + 1.98 + 0.55 * Math.abs(u) ** 4, m, 0.15]; }), 8); // prettier-ignore
  // the stair of the players
  g.ink('teak', 0x6a4632, { age: 0.6 });
  for (let i = 0; i < 9; i++) g.box(W + 0.55, (i + 1) * (F / 10) - 0.06, -1.6 - i * 0.36, 0.9, 0.07, 0.36, { under: true });
  for (const x of [W + 0.13, W + 0.97]) g.beam([x, 0.05, -1.3], [x, F, -4.95], 0.08, 0.2);
}
const TABLES = [[-3.7, -1.9], [0, -1.5], [3.7, -1.9], [-3.7, -4.5], [0, -4.1], [-3.4, 1.5], [3.2, 1.7]]; // prettier-ignore

export function ngam(P) {
  const H = houses({ rows: ROWS, shops: SHOPS, west: WEST, east: EAST, first: 100 });
  dress(P, H);
  const SOLD = H.filter((h) => !h.shop.live && h.kind !== 'court').flatMap((h) => { const k = Object.keys(WARES).find((k) => h.shop.en.includes(k)); return k ? [[h.side, h.z - h.side * h.w * 0.16, WARES[k]]] : []; }); // prettier-ignore
  const at = (h, x, z) => [h.x - h.side * z, h.z + h.side * x], up = Y + 0.1; // prettier-ignore
  const court = (x, z) => [EAST + 4.5 - z, COURT + x]; // the frame of the stage
  for (let i = 0; i < H.length;) {
    const some = H.slice(i, i + 3).filter((h) => h.side === H[i].side && Math.abs(h.z - H[i].z) < 16);
    P.part('ngam house ' + i, { near: 56, close: 7 }, function* (g) { for (const h of some) { g.at(h.x, Y, h.z, h.turn, 1, (g) => house(g, { ...h, side: 1 })); yield; } }); // prettier-ignore
    i += some.length;
  }
  P.part('ngam pavements', { near: 110, close: 0, solid: 'floor' }, (g) => {
    for (const [x0, x1, z0, z1] of [[WEST, 171.7, 50, 136.2], [177.5, EAST, 50, 70.7], [177.5, EAST, 81, 97.8], [177.5, EAST, 116, 136.4], [177.5, 181.4, 137.1, 156.6]])
      for (let z = z0; z < z1; z += 9) {
        const e = Math.min(z + 9, z1), w = x0 < 174; // prettier-ignore
        g.ink('slabs', 0xa89e8e, { age: 0.6 }).box((x0 + x1) / 2, Y - 0.25, (z + e) / 2, x1 - x0, 0.35, e - z);
        g.ink('granite', 0x9a948a, { age: 0.5 }).box(w ? x1 + 0.08 : x0 - 0.08, Y - 0.25, (z + e) / 2, 0.18, 0.36, e - z);
      }
    P.paving(g, [[177.6, 97.9], [194, 97.9], [194, 115.9], [177.6, 115.9]], { mat: 'slabs', colour: 0xa09684, age: 0.6 }); // prettier-ignore
  }); // prettier-ignore
  P.part('opera stage', { near: 70, close: 10, solid: true }, (g) => {
    g.at(EAST + 4.5, Y, COURT, -90, 1, stage);
    // the wall behind the court
    g.ink('wash', 0xc8b896, { age: 0.85 }).box(194.2, Y - 0.2, COURT - 1.1, 0.24, 3.2, 18.2);
    // the kitchen: a counter, the pot, bowls
    g.at(...[court(3.6, -4.9)].map(([x, z]) => [x, Y, z])[0], -90, 1, (g) => {
      g.ink('tiles', 0x5a8a86, { age: 0.4 }).box(0, 0, 0, 2.6, 0.85, 0.7).ink('steel', 0xb8bcb8).box(0, 0.85, 0, 2.7, 0.04, 0.78, { under: true }); // prettier-ignore
      if (!g.fine) return;
      g.at(-0.7, 0.89, 0, 0, 1, (g) => g.round([[0.3, 0], [0.32, 0.4], [0.35, 0.42], [0.3, 0.42], [0.29, 0.34], [0, 0.34]], 22)); // prettier-ignore
      for (let i = 0; i < 9; i++) g.ink('glaze', i % 3 ? 0xf0ece0 : 0xb8302a).at(0.2 + (i % 3) * 0.3, 0.89 + floor(i / 3) * 0.05, 0.1, 0, 1, (g) => g.round([[0.05, 0], [0.11, 0.07], [0.1, 0.07], [0, 0.02]], 14)); // prettier-ignore
    });
  });
  P.part('stage sign', { near: 60, close: 0, solid: false }, (g) => g.at(EAST + 4.35, Y + 3.0, COURT, -90, 1, (g) => P.sign(g, ['ก๋วยเตี๋ยวใต้โรงงิ้ว', 'NOODLES UNDER THE STAGE'], 4.6, 0.62, { back: 0x7a1f18, ink: 0xf6e2a8, night: 0.5, thick: 0.05 }))); // prettier-ignore
  const spots = TABLES.map(([x, z]) => court(x, z));
  P.copies('stage tables', { near: 34, close: 0, far: 100, solid: true }, (g) => { table(g, 0.8, 0.8, 0.72, { colour: 0x8a8478 }); for (const [a, b] of [[0.72, 0], [-0.72, 0], [0, 0.72], [0, -0.72]]) g.at(a, 0, b, 0, 1, (g) => stool(g, 0xb8382a)); }, spots.map(([x, z]) => [x, Y + 0.03, z, 0])); // prettier-ignore
  P.seat(spots.flatMap(([x, z], i) => [[x + 0.72, Y + 0.48, z, -90], [x - 0.72, Y + 0.48, z, 90], [x, Y + 0.48, z + 0.72, 180], [x, Y + 0.48, z - 0.72, 0]].slice(i % 2, 2 + ((i * 2) % 3))), { hours: [7, 20] }); // prettier-ignore
  P.chairs(spots.flatMap(([x, z]) => [[x + 0.72, Y + 0.48, z, -90], [x - 0.72, Y + 0.48, z, 90], [x, Y + 0.48, z + 0.72, 180], [x, Y + 0.48, z - 0.72, 0]])); // prettier-ignore
  const pot = court(4.3, -4.9);
  P.smoke([[pot[0], Y + 1.4, pot[1], 0.3, 0], ...SOLD.filter((q) => q[2] === 'steam').map(([e, z]) => [e < 0 ? WEST + 0.62 : EAST - 0.62, Y + 1.35, z, 0.2, 0])]); // prettier-ignore
  P.crowd(...court(3.6, -6), 1, 0.2, { y: Y + 0.03, turn: -90, hours: [6.5, 20.5] });
  P.crowd(...court(1.4, 2.4), 3, 0.9, { y: Y + 0.03, turn: 90, snap: { share: 0.5 }, hours: [9, 20] });
  // ---- what is sold before the doors ----
  groups(P, 'sold', { near: 60, close: 9, within: 9 }, (g) => {
    g.at(...court(1.2, -4.9).toSpliced(1, 0, Y + 0.03), -90, 1, (g) => sold(g, 'steam'));
    for (const [side, z, kind] of SOLD) g.at(side < 0 ? WEST + 0.62 : EAST - 0.62, up, z, side * -90, 1, (g) => sold(g, kind));
  });
  for (const [side, z, kind] of SOLD) {
    P.crowd(side < 0 ? WEST + 2 : EAST - 2, z + 0.2, kind === 'ice' ? 4 : 2, 0.6, { y: Y, turn: side * 90, hours: [8, 19.5] });
    P.lamp(side < 0 ? WEST + 0.5 : EAST - 0.5, Y + 2.5, z, 0.2, 0xffc88a, { spark: false });
  }
  const pots = [];
  for (const h of H) {
    const r = dice(h.n + 50);
    for (const e of [-1, 1]) { const [x, z] = at(h, e * (h.w / 2 - 0.35), 0.4); if (r() < 0.5 && SOLD.every((q) => Math.abs(q[1] - z) > 1.3 || (q[0] < 0) !== x < 174)) pots.push([x, up, z, r() * 360, 0.75 + 0.4 * r(), [0x8a4a30, 0x2f5a6a, 0x3a5a40, 0x9a8a6a][floor(r() * 4)]]); } // prettier-ignore
    const [x, z] = at(h, 0, h.shop.live ? 0.8 : -1.6);
    P.lamp(x, Y + 2.6, z, h.shop.live ? 0.08 : 0.2, 0xffc07a, { spark: false, r: 3 });
    if (!h.shop.live && h.n % 2) { const [x, z] = at(h, h.w * 0.1, -1.4); P.crowd(x, z, 1, 0.2, { y: Y + 0.14, turn: h.turn, hours: [7, 21] }); } // prettier-ignore
  }
  P.copies('ngam pots', { near: 30, close: 7, far: 110 }, (g) => plant(g, 0.95, COPY, 0), pots);
  // lanterns over the street and round the court
  const red = [], across = [58, 72, 88, 100, 116, 130]; // prettier-ignore
  for (const z of across) for (let i = 1; i < 5; i++) red.push([WEST + ((EAST - WEST) * i) / 5, Y + 5.3 - 0.6 * sin((i / 5) * PI), z, 0, 1.1, i % 3 ? 0xd8281c : 0xe8922a]); // prettier-ignore
  for (let i = 0; i < 7; i++) red.push([EAST + 4.1, Y + 5.95, COURT - 4.8 + i * 1.6, 0, 1.3, 0xd8281c]);
  P.part('ngam strings', { near: 70, close: 0, solid: false, cast: false }, (g) => { if (g.fine) for (const z of across) g.ink('metal', 0x1c1a18).tube(Array.from({ length: 9 }, (_, i) => [WEST + ((EAST - WEST) * i) / 8, Y + 5.6 - 0.6 * sin((i / 8) * PI), z, 0.012]), 3, { caps: false }); }); // prettier-ignore
  P.copies('ngam lanterns', { near: 34, close: 8, far: 300 }, (g) => { g.ink('lamp', COPY, { p: 0.35 }).round([[0.06, -0.17], [0.17, -0.09], [0.2, 0], [0.17, 0.09], [0.06, 0.17]], g.close ? 16 : g.fine ? 9 : 5); }, red); // prettier-ignore
  for (const z of across) P.lamp(174.6, Y + 4.4, z, 0.28, 0xff9a5c, { spark: false });
  for (const [x, z, h] of [[-3.7, -3, 2.2], [0, -2.8, 2.2], [3.7, -3, 2.2], [0, -3, 5]]) { const [a, b] = court(x, z); P.lamp(a, Y + h, b, h > 3 ? 0.4 : 0.16, 0xffc88a, { spark: false }); } // prettier-ignore
  P.copies('ngam lamp posts', { near: 60, close: 0, far: 300, solid: true }, (g) => lampPost(g, 3.2), [[178.2, Y + 0.03, 99.4, 0], [178.2, Y + 0.03, 114.8, 0]]); // prettier-ignore
  for (const z of [99.4, 114.8]) P.lamp(178.2, Y + 3.2, z, 0.2, 0xffd8b0);
  P.tree('fig', 191.4, 100.6, 8, { y: Y, wide: 7 });
  P.walk([[171, up, 52], [171, up, 135]].map(([x, y, z]) => [x + 1.4, y - 0.1, z]), { width: 0.9, perMetre: 0.14, hours: [6.5, 22] }); // prettier-ignore
  P.walk([[176.7, Y, 51], [176.7, Y, 135]], { width: 0.9, perMetre: 0.14, hours: [6.5, 22] }); // prettier-ignore
  P.sound('market', 176, Y + 1.6, 105, { r: 28, gain: 0.6 });
  // the shrine of the city pillar in its yard at the end of the row: parcel and place are the map's, the house itself is made up
  shrine(P, [189.2, 146.9], -90, { size: 0.94, id: 'songkhla pillar', pillar: true, name: { hall: ['城隍廟', 'ศาลหลักเมือง'], gate: ['ศาลหลักเมืองสงขลา', '城隍廟 · CITY PILLAR'] } }); // prettier-ignore
  P.point({ id: 'pillar', name: 'City Pillar Shrine', local: 'ศาลหลักเมืองสงขลา', x: 184.6, y: Y, z: 146.9, r: 6, kind: 'temple', about: 'Every Thai town has a pillar in which its guardian lives. In Songkhla the guardian lives in a Chinese house, and is offered incense and oranges.' }); // prettier-ignore
  P.point({ id: 'ngam', name: 'Nang Ngam Road', local: 'ถนนนางงาม', x: 174.6, y: Y, z: 90.5, r: 5, kind: 'food', about: 'The street of the sweet tooth: buns from old ovens, rice in banana leaves, and ice cream with the yolk of an egg frozen hard on top.' }); // prettier-ignore
  P.point({ id: 'stage', name: 'Under the stage', local: 'ใต้โรงงิ้ว', x: EAST + 1.5, y: Y, z: COURT, r: 5, kind: 'food', about: 'When the opera plays, generals and ghosts stamp over the noodle soup. On all other days it is the coolest place in the street.' }); // prettier-ignore
}
