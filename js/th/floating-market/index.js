// The floating market of Damnoen Saduak (Ratchaburi): a canal between rows of open shops, a second one across it, boats that sell and boats that carry visitors.
// Lines of the canals and outlines of the rows after open map data; the look of shops, bridges and boats is my own, after how the market is generally described.
import { groups } from '../groups.js';
import { dice } from '../kit/ruins.js';
import { clock } from '../../play/online/clock.js';
import { shed, stilt } from '../kit/houses.js';
import { boat } from '../kit/town.js';
import { pot, spiritHouse } from '../kit/parts.js';
import { awning, bulb, hanging, spread, stool, table, CLOTHS } from '../market/stalls.js';
import { COLOUR, THEMES } from '../market/goods.js';
import { BENCHES, cargo, ferry, hull, paddle, SEAT, SEAT_Y } from '../market/boats.js';
import { M } from '../kit/mats.js';
import { parasol } from '../market/stalls.js';
import { water, wakes } from './water.js';
export { place } from './place.js';
const { floor, min, max, sin, cos, PI, atan2, hypot } = Math;
const W = -6,
  E = 5,
  WATER = -0.7,
  QUAY = 0.16,
  DEG = 180 / PI; // the canal lies between x = W and x = E // prettier-ignore
const cross = (x) => 104.4 - 0.178 * x, // middle of the second canal
  SLOPE = 10.1;
const BOARDS = [['gifts', 1], ['gifts', 6], ['fruit', 2], ['dried', 2], ['cloth', 1], ['sweets', 2]]; // prettier-ignore
const SIGNS = [
  'ร้านป้าแจ่ม ของฝาก',
  'หมวกงอบ พัดไทย',
  'ผ้าไหม ผ้าฝ้าย',
  'มะพร้าวน้ำหอม',
  'เสื้อยืด กางเกงช้าง',
  'ข้าวเหนียวมะม่วง',
  'ก๋วยเตี๋ยวเรือยายนวล',
  'กาแฟโบราณ',
  'เครื่องไม้แกะสลัก',
  'น้ำตาลมะพร้าวแท้',
];
// rows of shops: side of the canal, from z, to z, depth of the rooms; bridges and stairs keep their gaps
const ROWS = [[-1, -55.5, -23.4, 5], [-1, -13.6, 11.5, 5], [-1, 35, 60, 4.6], [-1, 64, 92, 4.6], [1, -58.5, -23.4, 5], [-1, 117, 151, 4], [1, 116, 170, 3.6]]; // prettier-ignore
const UNIT = 4.15;
const SHOPS = ROWS.flatMap(([side, a, b, d], row) => {
  const n = floor((b - a) / UNIT), w = (b - a) / n, r = dice(row * 5 + 9); // prettier-ignore
  return Array.from({ length: n }, (_, i) => ({ side, row, z: a + (i + 0.5) * w, w, d, seed: row * 20 + i, x: edge(side, a + (i + 0.5) * w), boards: [floor(r() * 6), floor(r() * 6)], hang: ['shirts', 'shirts', 'bags', null][floor(r() * 4)] })); // prettier-ignore
});
// where the quay ends: south of the crossing the canal bends a little
function edge(side, z) {
  const bend = z > 108 ? ((z - 108) / 64) * 3 : 0;
  return (side < 0 ? W : E) + bend;
}
// draws f in the frame of the quay: z = 0 at the water's edge, +z over the water, x along it
const quay = (g, side, z, f) => g.at(edge(side, z), 0, z, side < 0 ? 90 : -90, 1, f);
const STAIRS = [[-1, -20.3], [-1, 15.5], [-1, 30.5], [-1, 62], [1, -20.6], [1, 6], [1, 34], [1, 60], [1, 84], [-1, 114.6]]; // prettier-ignore
const BRIDGES = [-18, 24.5];

export function build(P) {
  P.skin({ ...water, main: water.main.replace('WATER', M.water) });
  for (const [x0, z0, x1, z1] of [[W, -74, E, 8], [W, 8, E + 3, 175], [-78, 88, 66, 122]]) P.still(x0, z0, x1, z1, WATER); // prettier-ignore
  // ---- water ----
  P.part('water', { near: 400, close: 0, solid: false }, (g) => {
    g.ink('water', 0x4c5538);
    const C = (x, d) => [x, cross(x) + d];
    g.flat([[W - 0.2, -74], [E + 0.2, -74], [E + 0.2, cross(E) - 5], [W - 0.2, cross(W) - 5]], WATER); // prettier-ignore
    g.flat([C(-78, -5), C(66, -5), C(66, 5), C(-78, 5)], WATER);
    g.flat([[W - 0.2, cross(W) + 5], [E + 0.2, cross(E) + 5], [E + 3.4, 175], [W + 2.8, 175]], WATER); // prettier-ignore
  });
  // ---- quays: concrete on the side of the shops, planks on posts where the houses are ----
  const wall = (g, a, b, side, wide) => {
    const n = Math.ceil((b - a) / 14);
    for (let i = 0; i < n; i++) {
      const l = (b - a) / n, z = a + (i + 0.5) * l; // prettier-ignore
      quay(g, side, z, (g) => {
        g.ink('concrete', 0x9a9484, { age: 0.75 }).box(0, -2.7, -wide / 2, l + 0.03, 2.7 + QUAY, wide);
        if (g.fine) g.ink('teak', 0x5a4430, { age: 0.9 }).box(0, -0.12, 0.05, l, 0.2, 0.1, { under: true }); // a fender of wood
        if (g.fine)
          for (let x = -l / 2 + 1; x < l / 2; x += 3.5) g.ink('teak', 0x5a4430, { age: 0.9 }).box(x, -2.6, 0.12, 0.13, 3.0, 0.13); // posts to tie up at // prettier-ignore
      });
    }
  };
  P.part('quays', { near: 150, close: 0 }, (g) => {
    wall(g, -72, cross(W) - 5.2, -1, 5.4);
    wall(g, -72, -19, 1, 5.4);
    wall(g, cross(W) + 5.4, 172, -1, 4.6);
    wall(g, cross(E) + 5.4, 172, 1, 4.6);
    banks(g);
    stairs(g);
    planks(g);
  });
  function planks(g) {
    for (let z = -17.5; z < 96; z += 3.8)
      quay(g, 1, z, (g) => {
        g.ink('teak', 0x8a7458, { q: 1, age: 0.75 });
        if (g.fine)
          for (let i = 0; i < 12; i++) g.box((i - 5.5) * 0.316, QUAY - 0.05, -0.95, 0.29, 0.05, 1.9 + 0.05 * ((i * 7) % 3), { under: true }); // prettier-ignore
        else g.box(0, QUAY - 0.05, -0.95, 3.8, 0.05, 1.9);
        g.ink('teak', 0x5a4a38, { age: 0.9 });
        for (const y of [-0.15, -1.75]) g.box(1.8, -2.6, y, 0.13, 2.6 + QUAY - 0.05, 0.13).beam([-1.9, 0.03, y], [1.9, 0.03, y], 0.08, 0.12); // prettier-ignore
      });
  }
  // the banks of the second canal, held by boards
  function banks(g) {
    const run = (x0, x1, d) => { const n = Math.ceil((x1 - x0) / 12); for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; g.at(x, 0, cross(x) + d, SLOPE, 1, (g) => g.ink('concrete', 0x948c7c, { age: 0.85 }).box(0, -2.7, 0, (x1 - x0) / n + 0.4, 2.8, 0.5)); } }; // prettier-ignore
    run(-77, W - 1, -5.2);
    run(E + 1, 66, -5.2);
    run(-77, W - 1, 5.2);
    run(E + 1.4, 66, 5.2);
  }
  // ---- stairs into the water ----
  function stairs(g) {
    for (const [side, z] of STAIRS)
      quay(g, side, z, (g) => {
        g.ink('concrete', 0xa8a090, { age: 0.8 });
        for (let i = 0; i < 6; i++) g.box(0, -2.6, 0.17 + i * 0.32, 2.2, 2.6 + QUAY - 0.2 * (i + 1), 0.34);
        if (g.fine) g.ink('teak', 0x6a5440, { age: 0.8 }).both((g) => g.box(1.16, -2.6, 1.9, 0.11, 3.3, 0.11).beam([1.16, 0.95, 0.05], [1.16, 0.6, 1.9], 0.07, 0.07).box(1.16, QUAY, 0.0, 0.1, 0.85, 0.1)); // prettier-ignore
      });
  }

  // ---- shops ----
  ROWS.forEach((q, row) => {
    const all = SHOPS.filter((s) => s.row === row);
    groups(P, 'shops ' + row, { near: 80, close: 7, within: 14 }, function* (g) {
      for (const s of all) {
        quay(g, s.side, s.z, (g) => shop(P, g, s));
        yield;
      }
    });
  });
  const rows = BOARDS.map(() => []),
    put = (side, z, b, lx, y, lz, turn = 0) => {
      const t = side < 0 ? 90 : -90, a = t / DEG; // prettier-ignore
      rows[b].push([edge(side, z) + lx * cos(a) + lz * sin(a), y, z - lx * sin(a) + lz * cos(a), t + turn]);
    };
  for (const s of SHOPS) {
    put(s.side, s.z, s.boards[0], -0.95, 0.98, -3.05);
    if (s.seed % 3) put(s.side, s.z, s.boards[1], 1.05, 0.98, -3.05);
  }

  // ---- the halls behind: roofs over rows of tables ----
  const HALLS = [[-24, -22, 17, 66], [23.5, -41, 24, 35], [-25, 66, 19, 60]]; // prettier-ignore
  const TABLES = HALLS.flatMap(([x, z, w, l], k) => Array.from({ length: floor((l - 6) / 4.4) * 2 }, (_, i) => { const r = dice(k * 50 + i); return { k, x: x + (i % 2 ? 1 : -1) * w * 0.23, z: z - l / 2 + 4 + floor(i / 2) * 4.4, b: floor(r() * 6) }; })); // prettier-ignore
  HALLS.forEach(([x, z, w, l]) => P.roof(x, z, 0, w, l, 4.1));
  P.part('halls', { near: 110, close: 0 }, (g) =>
    HALLS.forEach(([x, z, w, l], k) => {
      P.paving(g, [[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]], { mat: 'concrete', ink: { age: 0.6 }, lift: 0.05 }); // prettier-ignore
      g.at(x, 0, z, 0, 1, (g) => shed(g, w, l, { h: 4.1, posts: 5.5, age: 0.65 }));
      for (const t of TABLES) if (t.k === k) g.at(t.x, 0.05, t.z, 0, 1, (g) => { g.ink('cloth', CLOTHS[(t.b * 3) % 10], { age: 0.2 }).box(0, 0, 0, 2.4, 0.86, 1.25); g.ink('plain', tint(t.b)).box(0, 0.86, 0, 2, 0.08, 0.9); }); // prettier-ignore
      g.solid(false);
      for (let q = z - l / 2 + 4; q < z + l / 2; q += 9)
        g.ink('lamp', 0xf4f0e0).box(x, 3.85, q, 1.4, 0.05, 0.06, { under: true });
    }),
  );
  for (const t of TABLES) rows[t.b].push([t.x, 0.92, t.z]);
  const SEEN = { near: 18, far: 18, close: 4.5 };
  BOARDS.forEach(([theme, seed], i) => P.copies('goods ' + theme + seed, SEEN, (g) => g.fine && spread(g, theme, 1.95, 1.0, seed, { tags: P, step: 0.09 }), rows[i])); // prettier-ignore

  houses(P);
  bridges(P);
  boats(P);
  life(P);
}
const tint = (b) => COLOUR(THEMES[BOARDS[b][0]][0]);

// One shop on the quay: a covered way along the water, the room behind it. z = 0: the edge of the quay, x along it
function shop(P, g, s) {
  const { w, d, seed } = s, r = dice(seed + 3), back = -3.9 - d, wood = [0x7a5a40, 0x8a6a4a, 0x6a5444, 0x7a7060][seed % 4]; // prettier-ignore
  // posts at the water, beams, the roof in two slopes
  g.ink('teak', wood, { age: 0.7 });
  for (const x of [-w / 2, 0]) g.box(x + 0.07, QUAY, -0.3, 0.13, 2.75, 0.13, { no: 'Y' });
  const tin = seed % 5 === 0, top = (g) => (tin ? g.ink('tile', 0x9a4a30, { age: 0.6 }) : g.ink('iron', undefined, { age: 0.5 + 0.4 * r() })); // prettier-ignore
  const y1 = 2.95,
    y2 = 4.5 + 0.25 * (seed % 2),
    zr = -4.6; // eaves, ridge and where it runs // prettier-ignore
  top(g).quad([-w / 2, y1 - 0.12, 0.45], [w / 2, y1 - 0.12, 0.45], [w / 2, y2, zr], [-w / 2, y2, zr]);
  top(g).quad([w / 2, y1, back - 0.5], [-w / 2, y1, back - 0.5], [-w / 2, y2, zr], [w / 2, y2, zr]);
  // walls of planks: sides and back
  g.ink('teak', wood, { q: 0.4, age: 0.6 });
  g.box(0, QUAY, back, w, 3, 0.09);
  g.box(-w / 2 + 0.04, QUAY, (back - 3.7) / 2, 0.08, 3.1, d - 0.2);
  if (!g.fine) return g.ink('plain', tint(s.boards[0])).box(0, 0.8, -3.05, w * 0.85, 0.25, 1);
  g.beam([-w / 2, 2.86, -0.3], [w / 2, 2.86, -0.3], 0.1, 0.14).beam([-w / 2 + 0.07, 2.9, -0.3], [-w / 2 + 0.07, 4.0, -3.9], 0.09, 0.12).box(-w / 2 + 0.07, QUAY, -3.75, 0.14, 3.6, 0.14); // prettier-ignore
  // tables with a cloth in front of the shop
  for (const [x, b] of [
    [-0.95, s.boards[0]],
    [1.05, seed % 3 ? s.boards[1] : -1],
  ]) {
    // prettier-ignore
    if (b < 0) continue;
    g.at(x, QUAY, -3.05, 0, 1, (g) => table(g, 2.0, 1.05, 0.8, { colour: wood, skirt: CLOTHS[(seed * 7 + b) % 10] }));
    if (!g.close) g.ink('plain', tint(b)).box(x, 0.965, -3.05, 1.8, 0.06, 0.85);
  }
  // shelves along the back, full of small things
  for (let k = 0; k < 3; k++) {
    const y = 0.7 + k * 0.62;
    g.ink('teak', 0x9a7a54, { age: 0.4 }).box(0, y, back + 0.28, w - 0.4, 0.03, 0.4, { under: true });
    for (let i = 0; i < 11; i++) { const h = 0.12 + 0.3 * r(); g.ink('plain', [0xd84a3a, 0xe8b838, 0x2a7a9a, 0xe8e2d4, 0x7a4a9a, 0x3a8a5a, 0xd87a9a, 0x8a5a30][floor(r() * 8)], { age: 0.1 }).box((i - 5) * ((w - 0.7) / 11), y + 0.03, back + 0.27, 0.12 + 0.14 * r(), h, 0.2, { top: 0.6 + 0.4 * r() }); } // prettier-ignore
  }
  g.push().solid(false);
  if (s.hang) g.at(0, 2.72, -3.6, 0, 1, (g) => hanging(g, w * 0.88, s.hang, seed));
  if (seed % 2) g.at(0, 2.7, -0.42, 0, 1, (g) => hanging(g, w * 0.5, 'bags', seed + 9));
  // round hats of palm leaf along the beam
  if (seed % 4 === 2) for (let i = 0; i < 4; i++) g.ink('bamboo', 0xd8b878).at((i - 1.5) * 0.62, 2.45, -0.34, 0, 1, (g) => g.tilt(82).round([[0.24, 0], [0.16, 0.05], [0.08, 0.12], [0, 0.17]], 12)); // prettier-ignore
  g.at(0.6, 2.86, -2.6, 0, 1, (g) => bulb(g, 0.4, 0xe8e0d0));
  // an awning let down against the sun at some
  if (seed % 5 === 3) g.at(0, 2.9, 0.1, 0, 1, (g) => { g.size(w * 0.96, 1.2, 0.8); awning(g, true, CLOTHS[seed % 10]); }); // prettier-ignore
  g.pop();
  if (seed % 3 === 0) P.sign(g.push().move(0, 3.02, 0.02), [SIGNS[(seed / 3) % SIGNS.length | 0]], min(w - 0.5, 2.9), 0.42, { back: [0xf0e4c4, 0x7a3a20, 0x2a5a4a][seed % 3], ink: 0x3a2010 }), g.pop(); // prettier-ignore
  g.at(1.5, QUAY, -4.6, 20, 1, (g) => stool(g));
}

// ---- wooden houses at the water, east of the canal, with gardens behind ----
function houses(P) {
  const H = [[14, -10, -90, 6, 8, 1.1, 1], [14.5, 2, -90, 5.4, 8, 1.1, 2], [14, 14.5, -90, 6.2, 8.4, 1.3, 3], [14, 40, -90, 6, 8, 1.2, 4], [14, 53, -86, 5.6, 8, 1.2, 5], [14.5, 66.5, -90, 6.4, 8.6, 1.4, 6], [15, 80, -90, 5.6, 7.4, 1.2, 7], [32, -4, -90, 6, 7, 1.6, 8], [32, 14, 180, 6, 8, 1.4, 9], [33, 58, -90, 6, 8, 1.6, 10], [13, -89, -90, 6, 8, 1.6, 11], [13.5, -103, -90, 5.6, 8, 1.7, 12], [13, -117, -86, 6.2, 8.4, 1.6, 13], [-19, -91, 90, 6, 8, 1.6, 14], [-19.5, -106, 90, 6.4, 8, 1.7, 15], [-19, -120, 94, 5.6, 8, 1.6, 16]]; // the last six stand beyond the road // prettier-ignore
  // in three groups: at the water north and south of the second bridge, and behind
  [
    [1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10],
    [11, 12, 13],
    [14, 15, 16],
  ].forEach((group, k) =>
    P.part('houses ' + k, { near: 130, close: 9 }, (g) => {
      for (const [x, z, turn, w, l, h, seed] of H.filter((q) => group.includes(q[6])))
        g.at(x, seed > 10 ? P.ground(x, z) : 0, z, turn, 1, (g) => {
          stilt(g, { style: 'central', w, l, h, veranda: 2.4, seed, colour: [0x7a4a2a, 0x6a4630, 0x86583a][seed % 3], roofMat: seed % 3 ? 'iron' : undefined, roofColour: seed % 3 ? undefined : 0x9a4e30, age: 0.6 }); // prettier-ignore
          if (g.fine)
            for (const [a, b] of [
              [-w / 2 - 0.5, l / 2],
              [w / 2 + 0.5, l / 2 - 1],
            ])
              g.at(a, 0, b, 0, 1, (g) =>
                g.ink('glaze', 0x6a4a30, { age: 0.4 }).round(
                  [
                    [0.3, 0],
                    [0.46, 0.35],
                    [0.44, 0.7],
                    [0.3, 0.92],
                    [0.34, 1],
                    [0.28, 0.98],
                  ],
                  14,
                ),
              ); // jars for rain water // prettier-ignore
        });
    }),
  );
  groups(P, 'garden', { near: 100, close: 14, within: 14 }, (g) => {
    g.at(22, 0, 33, -90, 1, (g) => spiritHouse(g, 2.2));
    for (const [x, z] of [[8.6, -5], [8.4, 9.4], [8.5, 20.4], [8.6, 46.6], [8.4, 60], [9, 73.4], [8.7, 88]]) g.at(x, 0, z, 0, 1, (g) => pot(g, 0.6, z % 2 ? 0x4a7a3a : 0x3f6a30)); // prettier-ignore
    // where people sit and eat by the water, west, between the rows
    for (const [x, z] of [
      [-9.2, 16.6],
      [-9.2, 20.6],
      [-13, 18.5],
      [-13, 29],
      [-9.4, 28.4],
      [-17, 23],
    ])
      // prettier-ignore
      g.at(x, QUAY, z, 0, 1, (g) => {
        g.ink('steel', 0xc0c4c4, { age: 0.2 }).box(0, 0.7, 0, 1.1, 0.03, 0.75, { under: true }).box(0, 0, 0, 0.08, 0.7, 0.08);
        for (const [a, b] of [[-0.75, 0], [0.75, 0], [0, 0.65]]) g.at(a, 0, b, 0, 1, (g) => stool(g, x < -10 ? 0x2a62a8 : 0xc83428)); // prettier-ignore
        if (g.close) g.ink('glaze', 0xe8e4d8).each([[-0.25, 0.73, 0.1], [0.28, 0.73, -0.1]], (g) => g.round([[0.05, 0], [0.11, 0.07], [0.1, 0.07], [0, 0.03]], 12)); // prettier-ignore
      });
  });
  P.part('garden floor', { near: 100, close: 0 }, (g) => P.paving(g, [[-22, 12], [-11.3, 12], [-11.3, 34.8], [-22, 34.8]], { mat: 'concrete', ink: { age: 0.6 }, lift: 0.1 })); // prettier-ignore
  const r = dice(5);
  for (let i = 0; i < 46; i++) {
    const x = 19 + r() * 24, z = -18 + r() * 106; // prettier-ignore
    if (H.some((h) => hypot(h[0] - x, h[1] - z) < 6.4)) continue;
    const kind = r() < 0.55 ? 'coconut' : r() < 0.5 ? 'banana' : 'mango', q = r(); // prettier-ignore
    P.tree(kind, x, z, kind === 'coconut' ? 9 + q * 6 : kind === 'banana' ? 3 + q * 1.4 : 5 + q * 3, { turn: r() * 360 });
  }
  // the groves west of the halls and along the canal beyond the road
  for (let i = 0; i < 64; i++) {
    const west = i < 26, x = west ? -58 + r() * 19 : (i % 2 ? 1 : -1) * (9 + r() * 32) - 3, z = west ? -54 + r() * 84 : -84 - r() * 42, q = r(); // prettier-ignore
    if (H.some((h) => hypot(h[0] - x, h[1] - z) < 6.4)) continue;
    const kind = q < 0.5 ? 'coconut' : q < 0.75 ? 'banana' : 'mango', k = r(); // prettier-ignore
    P.tree(kind, x, z, kind === 'coconut' ? 9 + k * 6 : kind === 'banana' ? 3 + k * 1.4 : 5 + k * 3, { turn: r() * 360 });
  }
  for (const [x, z, h] of [[10.5, -15.6, 12], [9.6, 8, 11], [10, 27, 13], [9.4, 33.5, 10], [10.4, 47, 14], [9.7, 73.6, 12], [10, 90, 13], [-9, 98, 12], [-22, 101, 13], [-40, 106, 11], [-62, 108, 14], [24, 93, 12], [44, 89, 13], [24, 107, 11], [-17, 24, 12], [-38, 125, 12], [-60, 128, 13]]) P.tree('coconut', x, z, h, { turn: (x * 37 + z) % 360 }); // prettier-ignore
}

// ---- footbridges, high enough for boats: the stairs lie along the quay so that one can still pass ----
function bridges(P) {
  const UP = 2.55, N = 14, RISE = (UP - QUAY) / N, TREAD = 0.3; // prettier-ignore
  const deck = (g, l) => {
    // along x from -l/2 to l/2, a little arched
    const Y = (x) => UP + 0.35 * (1 - (x / (l / 2)) ** 2), n = g.fine ? 10 : 4; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = -l / 2 + (i * l) / n, b = a + l / n; // prettier-ignore
      g.ink('concrete', 0xb0a894, { age: 0.5 });
      g.quad([a, Y(a), 0.8], [b, Y(b), 0.8], [b, Y(b), -0.8], [a, Y(a), -0.8], { E: false }).quad([b, Y(b) - 0.22, 0.8], [a, Y(a) - 0.22, 0.8], [a, Y(a) - 0.22, -0.8], [b, Y(b) - 0.22, -0.8], { E: false }); // prettier-ignore
      for (const s of [1, -1]) {
        const o = { E: false };
        s > 0 ? g.quad([a, Y(a) - 0.22, 0.8], [b, Y(b) - 0.22, 0.8], [b, Y(b), 0.8], [a, Y(a), 0.8], o) : g.quad([b, Y(b) - 0.22, -0.8], [a, Y(a) - 0.22, -0.8], [a, Y(a), -0.8], [b, Y(b), -0.8], o); // prettier-ignore
        g.ink('paint', 0x3a7a6a, { age: 0.4 });
        for (const h of [0.5, 0.95]) g.beam([a, Y(a) + h, s * 0.76], [b, Y(b) + h, s * 0.76], 0.075, 0.075);
        g.box(a, Y(a), s * 0.76, 0.08, 1, 0.08);
        g.ink('concrete', 0xb0a894, { age: 0.5 });
      }
    }
  };
  const stairs = (g) => {
    // up from z = 0 to z = -N * TREAD, then a landing
    g.ink('concrete', 0xa8a090, { age: 0.55 });
    for (let i = 0; i < N; i++) g.box(0, QUAY + max(0, i * RISE - 0.25), -(i + 0.5) * TREAD, 1.5, RISE + min(0.25, i * RISE), TREAD, { under: true }); // prettier-ignore
    const z = -N * TREAD - 0.8;
    g.box(0, UP - 0.22, z, 1.5, 0.22, 1.62, { under: true });
    for (const [a, b] of [[-0.65, z - 0.65], [0.65, z - 0.65], [-0.65, z + 0.6], [0.65, z + 0.6]]) g.box(a, -2.4, b, 0.2, UP + 2.2, 0.2); // prettier-ignore
    g.ink('paint', 0x3a7a6a, { age: 0.4 });
    g.both((g) => {
      for (const h of [0.5, 0.95]) g.beam([0.72, QUAY + h, 0], [0.72, UP + h, -N * TREAD], 0.075, 0.075);
      for (let i = 0; i <= N; i += 3) g.box(0.72, QUAY + i * RISE, -i * TREAD, 0.08, 1, 0.08);
    });
    for (const h of [0.5, 0.95]) g.beam([-0.72, UP + h, z - 0.78], [0.72, UP + h, z - 0.78], 0.075, 0.075);
  };
  P.part('bridges', { near: 200, close: 0 }, (g) => {
    BRIDGES.forEach((z) => {
      const a = W - 1.0, b = E + 1.0; // prettier-ignore
      g.at((a + b) / 2, 0, z, 0, 1, (g) => deck(g, b - a - 1.5));
      // the stair to the south on one side, to the north on the other
      g.at(a, 0, z + N * TREAD + 0.8, 0, 1, stairs);
      g.at(b, 0, z - N * TREAD - 0.8, 180, 1, stairs);
    });
    // over the second canal, a wooden one
    g.at(11, 0, cross(11), 90 + SLOPE, 1, (g) => {
      deck(g, 11.6);
      for (const s of [-1, 1])
        g.at(s * 5.8, 0, 0, s * 90, 1, (g) => {
          for (let i = 0; i < N; i++) g.ink('concrete', 0xa8a090, { age: 0.6 }).box(0, i ? QUAY + (N - i - 1) * RISE - 0.2 : UP - 0.3, (i + 0.5) * TREAD, 1.5, RISE + 0.2, TREAD, { under: true }); // prettier-ignore
          g.ink('paint', 0x3a7a6a, { age: 0.4 }).both((g) => { for (const h of [0.5, 0.95]) g.beam([0.72, QUAY + h, N * TREAD], [0.72, UP + h, 0], 0.075, 0.075); for (let i = 0; i <= N; i += 3) g.box(0.72, UP - i * RISE, i * TREAD, 0.08, 1, 0.08); }); // prettier-ignore
          g.ink('concrete', 0xa8a090, { age: 0.6 }).box(-0.6, -2.5, 0.3, 0.22, UP + 2.3, 0.22).box(0.6, -2.5, 0.3, 0.22, UP + 2.3, 0.22); // prettier-ignore
        });
    });
  });
}

// ---- boats ----
const KINDS = [['mango', 1], ['noodles', 1], ['fruit', 4], ['flowers', 2], ['grill', 1], ['coconuts', 1], ['hats', 2], ['veg', 3]]; // prettier-ignore
const HULLS = [0x7a5236, 0xb8402c, 0x2a708a, 0x8a6a48, 0x3a7a58, 0xd0c8b0, 0x5a4030];
const SHADES = [0xc8402c, 0x2f6a9a, 0xd8a02c, 0x3a7a50, 0xc85a7a];
const MAST = SEAT + 0.75; // where the parasol stands in a boat
// what smokes in a boat: [along it, height over the water, strength, kind (see market/smoke.js)]
const FIRES = { noodles: [[-0.9, 0.68, 1, 0], [-0.3, 0.6, 0.7, 0]], grill: [[-0.85, 0.42, 1, 1], [-0.15, 0.5, 0.6, 0]] }; // prettier-ignore
function boats(P) {
  const rows = KINDS.map(() => []),
    hulls = [],
    shades = [],
    fires = [],
    sellers = [], // of the boats that lie still: [x, y, z, turn]
    r = dice(31);
  const along = (x, z, t, d) => [x + sin(t / DEG) * d, z + cos(t / DEG) * d];
  // tied up along both quays, their sterns to the north or to the south; nearest the road two deep
  for (const [side, row] of [
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ])
    // prettier-ignore
    for (let z = row ? -57 : -62; z < (row ? 28 : 166); ) {
      const free = STAIRS.some(([s, q]) => s === side && Math.abs(q - z) < 4.4) || Math.abs(z - cross(0)) < 12 || r() < (row ? 0.3 : 0.12);
      if (!free) {
        const k = floor(r() * KINDS.length), turn = r() < 0.5 ? 0 : 180, x = edge(side, z) - side * (0.84 + 0.1 * r() + row * 1.22), t = turn + (r() - 0.5) * 7, at = [x, WATER, z, t]; // prettier-ignore
        rows[k].push(at);
        hulls.push([...at, 1, HULLS[floor(r() * 7)]]);
        const [sx, sz] = along(x, z, t, SEAT), [mx, mz] = along(x, z, t, MAST); // prettier-ignore
        sellers.push([sx, WATER + SEAT_Y, sz, t + (side < 0 ? 1 : -1) * (turn ? 40 : -40)]);
        if (r() < 0.42) shades.push([mx, WATER + 1.77, mz, t + r() * 40, [1.02, 0.34, 1.02], SHADES[floor(r() * 5)]]);
        for (const [d, y, s, kind] of FIRES[KINDS[k][0]] || []) ((q) => fires.push([q[0], WATER + y, q[1], s, kind]))(along(x, z, t, d)); // prettier-ignore
      }
      z += 6.75 + r() * 0.6;
    }
  // the kitchens on the quay
  for (const s of SHOPS) if (s.seed % 7 === 4) fires.push([edge(s.side, s.z) + s.side * 3.6, 1.35, s.z + 1.2, 0.7, s.seed % 2]); // prettier-ignore
  // and those under way: up one side of the canal and down the other
  const MOVING = [[2, 0], [0, 0.16], [6, 0.31], [1, 0.46], [3, 0.6], [4, 0.74], [5, 0.88]], still = { hulls: hulls.length, shades: shades.length, fires: fires.length }; // prettier-ignore
  const T = 420, // seconds for one round
    now = clock.time() / T;
  const under = MOVING.map(([k, at], i) => {
    const b = { k, i: rows[k].length, at, colour: HULLS[i % 7], shade: i % 2 ? SHADES[i % 5] : 0, fires: FIRES[KINDS[k][0]] || [] }, [x, z, turn] = round(now + at); // prettier-ignore
    rows[k].push([x, WATER, z, turn]);
    hulls.push([x, WATER, z, turn, 1, b.colour]);
    if (b.shade) ((b.top = shades.length), shades.push([x, WATER + 1.77, z, turn, [1.02, 0.34, 1.02], b.shade]));
    b.smoke = fires.length;
    for (const f of b.fires) fires.push([x, WATER + f[1], z, f[2], f[3]]);
    return b;
  });
  const H = P.copies('hulls', { near: 26, far: 500 }, hull, hulls),
    sets = KINDS.map(([kind, seed], i) => P.copies('cargo ' + kind, { near: 24, close: 5, far: 24 }, (g) => cargo(g, kind, seed, { tags: P }), rows[i])), // prettier-ignore
    U = P.copies('parasols', { near: 440, far: 440 }, (g) => g.fine && (parasol(g), g.solid(false).ink('bamboo', 0x9a8a68).box(0, -4.6, 0, 0.034, 5.4, 0.034, { no: 'Y' })), shades); // prettier-ignore
  const visitors = [0.08, 0.38, 0.54, 0.94].map((at, i) => ({ at, i, colour: HULLS[(i * 3 + 1) % 7] }));
  const F = P.copies('boats for visitors', { near: 440, far: 440 }, (g) => g.fine && ferry(g), visitors.map((v) => [0, WATER, 0, 0, 1, v.colour])), // prettier-ignore
    O = P.copies('paddles', { near: 60, far: 60 }, (g) => g.fine && paddle(g), [...under, ...visitors].map(() => [0, 1, 0])); // prettier-ignore
  // long-tail boats wait at the pier on the second canal
  P.part('long-tails', { near: 160, close: 18 }, (g) => {
    for (const [x, d, c] of [[-24, -3.6, 0x2a6a9a], [-37, -3.5, 0xc8402a], [-50, -3.6, 0x2f7a4a], [-30, 3.6, 0xd89a28], [31, 3.6, 0x7a3a8a]]) g.at(x, WATER + 0.02, cross(x) + d, 90 + SLOPE, 1, (g) => boat(g, 10.5, { kind: 'longtail', colour: c })); // prettier-ignore
  });
  let folk = null, air = null; // prettier-ignore
  if (P.look && typeof document !== 'undefined') {
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('sellers', e.message));
    import('../market/smoke.js').then((m) => P.state !== 'gone' && (air = m.smoke(P, fires))).catch((e) => console.error('smoke', e.message)); // prettier-ignore
  }
  const V = under.concat(visitors).map(() => [0, 0]);
  // for the ear: the paddles dip as stroke() draws them (js/sound/paddles.js)
  P.strokes = () => V.map((_, i) => ({ x: wakes[i * 4], z: wakes[i * 4 + 1], rate: 2.1, from: i }));
  P.tick((dt, eye) => {
    const t = clock.time() / T,
      near = hypot(eye.x, eye.z - 50) < 260;
    const go = (b, i) => {
      const [x, z, turn] = round(t + b.at), s = sin(turn / DEG), c = cos(turn / DEG); // prettier-ignore
      wakes.set([x, z, s, c], i * 4);
      V[i] = [s * SPEED, c * SPEED];
      return [x, z, turn, s, c];
    };
    under.forEach((b, i) => {
      const [x, z, turn, s, c] = go(b, i), bob = WATER + 0.012 * sin(clock.time() * 1.7 + i * 2); // prettier-ignore
      sets[b.k].set(b.i, [x, bob, z, turn]);
      H.set(still.hulls + i, [x, bob, z, turn, 1, b.colour]);
      if (b.shade) U.set(b.top, [x + s * MAST, bob + 1.77, z + c * MAST, turn, [1.02, 0.34, 1.02], b.shade]);
      b.fires.forEach(([d, y], k) => air?.set(b.smoke + k, x + s * d, WATER + y, z + c * d, ...V[i]));
      stroke(i, x, z, turn, 0);
      if (folk && near) folk.sit(P, x + s * SEAT, bob + SEAT_Y - 0.02 - folk.LAP, z + c * SEAT, turn, i + 1, folk.seller(i + 1));
    });
    visitors.forEach((v, i) => {
      const [x, z, turn, s, c] = go(v, under.length + i);
      F.set(i, [x, WATER, z, turn, 1, v.colour]);
      stroke(under.length + i, x, z, turn, -1.05);
      if (!folk || !near) return;
      folk.sit(P, x + s * -3.1, WATER + 0.42 - folk.LAP, z + c * -3.1, turn, 40 + i, folk.seller(40 + i));
      BENCHES.forEach((b, k) => { for (const e of [-0.21, 0.21]) { const n = 60 + i * 10 + k * 2 + (e > 0 ? 1 : 0); if ((k * 2 + i + (e > 0 ? 1 : 0)) % 5) folk.sit(P, x + s * b + c * e, WATER + 0.28 - folk.LAP, z + c * b - s * e, turn, n, folk.guest(n)); } }); // prettier-ignore
    });
    if (folk && near) sellers.forEach(([x, y, z, turn], i) => hypot(x - eye.x, z - eye.z) < 150 && folk.sit(P, x, y - folk.LAP, z, turn, 100 + i, folk.seller(100 + i))); // prettier-ignore
  });
  function stroke(i, x, z, turn, back) {
    const s = sin(turn / DEG), c = cos(turn / DEG), q = sin(clock.time() * 2.1 + i) * 0.28, along = SEAT + back + 0.45 + q; // prettier-ignore
    O.set(i, [x + s * along + c * 0.56, WATER + 0.85 + 0.08 * cos(clock.time() * 2.1 + i), z + c * along - s * 0.56, turn, 1]);
  }
}
const LANE = { A: -58, B: 160, R: 1.45, long: 218, all: 436 + 2 * PI * 1.45 },
  SPEED = LANE.all / 420; // metres a second
/** where a boat is that has gone a share u of its round: [x, z, turn] */
function round(u) {
  const { A, B, R, long, all } = LANE, X = -0.5; // prettier-ignore
  let d = (((u % 1) + 1) % 1) * all;
  const bend = (z) => (z > 108 ? ((z - 108) / 64) * 3 : 0);
  if (d < long) return [X + R + bend(A + d), A + d, 0];
  if ((d -= long) < PI * R) return [X + R * cos(d / R) + bend(B), B + R * sin(d / R), -(d / R) * DEG];
  if ((d -= PI * R) < long) return [X - R + bend(B - d), B - d, 180];
  d -= long;
  return [X - R * cos(d / R), A - R * sin(d / R), 180 - (d / R) * DEG];
}

function life(P) {
  for (const z of [-64, -46, -30, -4, 8, 20, 40, 56, 72, 88, 122, 140, 158]) for (const s of [-1, 1]) P.lamp(edge(s, z) + s * 1.6, 2.7, z, 0.24, 0xffd8a0, { spark: false, r: 6 }); // prettier-ignore
  for (const s of [-1, 1]) {
    const x = s < 0 ? W - 1.9 : E + 1.4;
    P.walk([[x, QUAY, -66], [x, QUAY, -24]], { width: 1.2, perMetre: 0.22 }); // prettier-ignore
  }
  P.walk([[W - 2.7, QUAY, -22], [W - 2.7, QUAY, 92]], { width: 1, perMetre: 0.2 }); // prettier-ignore
  P.walk([[E + 0.95, QUAY, -12], [E + 0.95, QUAY, 18]], { width: 0.7, perMetre: 0.1 }); // prettier-ignore
  P.walk([[E + 0.95, QUAY, 32], [E + 0.95, QUAY, 92]], { width: 0.7, perMetre: 0.08 }); // prettier-ignore
  for (const z of BRIDGES) P.crowd(-0.5, z, 3, 1.1, { y: 2.88 });
  for (const s of SHOPS) if (s.seed % 2) P.crowd(edge(s.side, s.z) + s.side * 4.4, s.z, 1, 0.3, { y: QUAY, turn: s.side < 0 ? 90 : -90 }); // prettier-ignore
  for (const [x, z, n] of [[-24, -40, 5], [-24, -20, 5], [-24, 2, 4], [23, -46, 5], [24, -32, 5], [-25, 50, 5], [-25, 76, 5], [-14, 24, 4]]) P.crowd(x, z, n, 4, { y: 0.1 }); // prettier-ignore
  P.seat([[-9.95, 0.58, 16.6, 90], [-8.45, 0.58, 16.6, -90], [-9.95, 0.58, 20.6, 90], [-13.75, 0.58, 18.5, 90], [-12.25, 0.58, 29, -90], [-10.15, 0.58, 28.4, 90]]); // prettier-ignore
  P.sound('market', -1, 1, -30, { r: 60 });
  P.sound('canal', -1, 0, 20, { r: 40 });
  P.sound('birds', 30, 8, 40, { r: 50 });
  P.point({ id: 'boats', name: 'Kitchens afloat', local: 'ก๋วยเตี๋ยวเรือ', x: E + 1, z: -40, r: 5, kind: 'food', about: 'Boat noodles are cooked in the boat and handed up in small bowls. In the morning, before ten, there are most boats.' }); // prettier-ignore
  P.point({ id: 'bridge', name: 'The footbridge', local: 'สะพานข้ามคลอง', x: -0.5, y: 2.9, z: BRIDGES[0], r: 4, kind: 'view', about: 'From up here the canal lies below you with all its boats.' }); // prettier-ignore
}
