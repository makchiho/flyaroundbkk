// Songkhla's old town at the lake: Nakhon Nok Road between the red rice mill and Nong Chik Road, the lane beside the mill, quay and pier. Line of the road, outline
// of the mill and which side stands open to the water: the open map (OpenStreetMap, Overture). Fronts, shops, the painting and the boats are made up.
// The lake lies in the west: the pier is where one watches the sun go down.
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
import { boat, jetty } from '../kit/town.js';
import { bench, lampPost } from '../kit/parts.js';
import { stool, table, CLOTHS, PLASTIC } from '../market/stalls.js';
import { stall } from '../kit/houses.js';
import { scooter } from '../patong/grime.js';
import { bougainvillea } from '../phuket-old-town/vine.js';
import { FRONT, plant } from '../phuket-old-town/shops.js';
import { house } from './house.js';
import { mill, X0, X1 } from './mill.js';
import { painting } from './painting.js';
import { ngam } from './ngam.js';
export { place } from './place.js';
const { floor, sin, PI, hypot, max, min } = Math;
export const LAKE = -1.9,
  WEST = -6.3,
  EAST = 5.5; // water, the two lines of fronts
const PIER = -7.5,
  END = -96; // z of the pier, x of its end
const SHOPS = [
  ['ไอติมไข่แข็งเจ้าเก่า', '冰', 'FROZEN EGG ICE CREAM', 'food'], ['ข้าวสตูเจ็กฟัต', '燉飯', 'STEWED RICE', 'food'], ['กาแฟริมทะเลสาบ', '', 'LAKESIDE COFFEE', 'cafe'], ['ขนมลูกตาลโตนด', '', 'SUGAR PALM SWEETS', 'jars'],
  ['ซาลาเปาเตาถ่าน', '包', 'STEAMED BUNS', 'food'], ['ร้านยาจีนไท้เส็ง', '泰成藥行', 'HERBAL MEDICINE', 'jars'], ['หนังสือมือสอง', '書', 'SECOND-HAND BOOKS', 'books'], ['ผ้าทอเกาะยอ', '', 'KO YO WEAVING', 'cloth'],
  ['ห้องภาพสิงขร', '照相', 'SINGORA PORTRAITS', 'gallery'], ['เต้าคั่วป้าจวบ', '', 'TOFU SALAD NOODLES', 'food'], ['กุ้งแห้งทะเลสาบ', '蝦米', 'DRIED SHRIMP', 'jars'], ['โรงน้ำชาสามแยก', '茶', 'CORNER TEA HOUSE', 'cafe'],
]; // prettier-ignore
const COATS = [[0xe9dcc0, 0xf6f0e0], [0xd9b36a, 0xf4ead2], [0xa9c4c0, 0xf4f2e6], [0xe6e2d6, 0xc8a27a], [0xc98a5c, 0xf2e4c8], [0x8fb0b8, 0xf6f2e4], [0xe8c9a8, 0xfaf4e6], [0xcfd3bf, 0xf8f6ea], [0xd8a898, 0xf8efe2]]; // prettier-ignore
const WOODS = [0x3f6a5a, 0x6a3a26, 0x3a5a74, 0x7a5a3a, 0x8a4030, 0x4a4238];
// side, z of the first front, widths: 'w' wood, 'e' merchants, 'c' one storey, 'p' plain, 'r' a ruin
const ROWS = [
  [-1, 1.4, 'p5.4 w4.6 w4.6 e6.4 c7.2 w4.8 p4.8 e5.6 w4.6 r5 c7 w4.8 p5 e6', 20],
  [1, -61.5, 'w4.8 w4.8 p5 e6.2 w4.7 c7 p4.8 w4.8 e6.4 w4.6 w4.6 r5 p5.2 e6 w4.8 w4.8 c7 p5 e5.4', 17],
  [1, 49, 'e6 w4.7 w4.7 p5 c6.6', 15],
];
const KIND = { w: 'wood', e: 'euro', c: 'court', p: 'plain', r: 'ruin' };
/** every house: middle of its front, turn, looks */
export function houses({ rows = ROWS, shops = SHOPS, west = WEST, east = EAST, first = 0 } = {}) {
  const all = [];
  for (const [side, from, list, deep] of rows) {
    const L = list.split(' ');
    let z = from;
    L.forEach((q, i) => {
      const n = first + all.length, r = dice(n * 7 + 3), w = +q.slice(1), kind = KIND[q[0]], S = shops[(n * 5 + 2) % shops.length], live = kind === 'court' || r() < 0.18, F = FRONT[S[3]], c = COATS[(n * 4 + (side > 0 ? 2 : 0)) % COATS.length]; // prettier-ignore
      all.push({
        n, side, kind, w, z: z + w / 2, x: side < 0 ? west : east, turn: side * -90, d: deep - 3 + 4 * r(), seed: n + 1, colour: c[0], trim: c[1], wood: WOODS[(n * 5 + 1) % 6], board: [0x7a5a40, 0x6a4a36, 0x8a7258, 0x5a6a62][n % 4],
        roof: [0x9a5038, 0x8a4634, 0xa85e44, 0x7e4a3a][n % 4], age: kind === 'ruin' ? 0.85 : 0.35 + 0.45 * r(), h1: 3.55 + 0.3 * r(), h2: 3.1 + 0.5 * r(),
        open: (i === 0 ? (side < 0 ? 2 : 1) : 0) | (i === L.length - 1 ? (side < 0 ? 1 : 2) : 0), flank: !(side < 0 && i === 0),
        shop: { th: S[0], zh: S[1], en: S[2], trade: S[3], live, front: kind === 'ruin' ? 'shut' : F[floor(r() * F.length)] === 'old' ? 'open' : 'open' },
      }); // prettier-ignore
      z += w;
    });
  }
  return all;
}
const BOARDS = [[0x2a1a12, 0xe8c060], [0xf0e6cc, 0x4a2418], [0x7a1f18, 0xf6e2a8], [0x24483c, 0xf2e6c0], [0x2c4a68, 0xf6f0e0]]; // prettier-ignore

const NOODLES = [
  [-14.5, -9.4],
  [-18.6, -9.8],
]; // tables before the wall of the mill // prettier-ignore
/** the boards over the doors */
export function dress(P, H) {
  for (const h of H) {
    const [back, ink] = BOARDS[(h.seed * 3) % 5];
    h.sign = (g, where, o) => {
      if (where === 'door') return void g.at(0, o.y, 0.07, 0, 1, (g) => P.sign(g, [['福星', '和安', '長春', '瑞興'][h.seed % 4]], 1.5, 0.4, { back: 0x7a1410, ink: 0xe8c060, thick: 0.03 })); // prettier-ignore
      if (h.kind === 'ruin') return;
      g.at(0, o.y, 0.12, 0, 1, (g) =>
        P.sign(g.tilt(4), [h.shop.th, h.shop.en], min(h.w - 1, 3.6), 0.52, { back, ink, night: 0.5, thick: 0.045 }),
      );
      if (h.shop.zh && h.seed % 2) g.at(h.w / 2 - 0.2, 2.2, 0.55, 90, 1, (g) => { P.sign(g, [h.shop.zh], 0.46, 1.5, { back, ink, night: 0.5, thick: 0.05, upright: true }); g.at(0, 0, 0, 180, 1, (g) => P.sign(g, [h.shop.zh], 0.46, 1.5, { back, ink, night: 0.5, thick: 0.05, upright: true })); }); // prettier-ignore
    };
    h.menu = (g) =>
      P.sign(g, ['โกปี๊ · โอเลี้ยง', 'KOPI · ICED COFFEE'], 1.35, 0.62, { back: 0x1c2622, ink: 0xf0ead8, night: 0.4, thick: 0.03 });
  }
}
export function build(P) {
  P.flood(0xff9a68, 0.7, 14);
  const H = houses();
  dress(P, H);
  const at = (h, x, z) => [h.x - h.side * z, h.z + h.side * x]; // a point in the frame of a house, out of its door is +z
  for (let i = 0; i < H.length; i += 2) {
    const some = H.slice(i, i + 2).filter((h) => h.side === H[i].side);
    if (H[i + 1] && some.length < 2)
      P.part('house ' + (i + 1), { near: 62, close: 7 }, (g) =>
        g.at(H[i + 1].x, 0, H[i + 1].z, H[i + 1].turn, 1, (g) => house(g, H[i + 1])),
      );
    P.part('house ' + i, { near: 62, close: 7 }, function* (g) { for (const h of some) { g.at(h.x, 0, h.z, h.turn, 1, (g) => house(g, h)); yield; } }); // prettier-ignore
  }
  mill(P);
  painting(P, H[0]);
  street(P, H, at);
  quay(P);
  lake(P);
  lights(P, H, at);
  life(P, H, at);
  ngam(P);
}

function street(P, H, at) {
  // the pavements: a kerb of granite and old cement, worn at the doors
  P.part('pavements', { near: 120, close: 0, solid: 'floor' }, (g) => {
    for (const [x0, x1, z0, z1] of [
      [WEST, -3.7, 1.4, 78],
      [X1 + 0.1, -3.7, -65, -12.6],
      [3.6, EAST, -61.5, 40.4],
      [3.6, EAST, 49, 76],
    ])
      for (let z = z0; z < z1; z += 9) {
        const e = min(z + 9, z1),
          k = x0 < 0 ? x1 : x0;
        g.ink('slabs', 0xa89e8e, { age: 0.6 }).box((x0 + x1) / 2, -0.25, (z + e) / 2, x1 - x0, 0.35, e - z);
        g.ink('granite', 0x9a948a, { age: 0.5 }).box(k + (x0 < 0 ? 0.08 : -0.08), -0.25, (z + e) / 2, 0.18, 0.36, e - z);
      }
    // the lane beside the mill, and the quay behind it: large slabs with grass in the joints
    P.paving(
      g,
      [
        [-3.7, -12.6],
        [-3.7, 1.4],
        [-28, 1.4],
        [-28, 0],
        [-47.4, 0],
        [-47.4, -12.6],
      ],
      { mat: 'setts', colour: 0x9a8e7e, age: 0.6 },
    );
  });
  // what stands before the doors
  const pots = [], vines = [], bikes = [], chairs = []; // prettier-ignore
  for (const h of H) {
    const r = dice(h.n + 50);
    for (const e of [-1, 1]) if (r() < 0.62) { const [x, z] = at(h, e * (h.w / 2 - 0.35), 0.42); pots.push([x, 0.1, z, r() * 360, 0.8 + 0.5 * r(), [0x8a4a30, 0x2f5a6a, 0x3a5a40, 0x9a8a6a][floor(r() * 4)]]); } // prettier-ignore
    if (h.n % 9 === 3) { const [x, z] = at(h, h.w / 2 - 0.4, 0.45); vines.push([x, 0.1, z, h.turn, 1.05]); } // prettier-ignore
    if (h.n % 3 === 1 && Math.abs(h.z + 17) > 7) { const [x, z] = at(h, -h.w * 0.2, 2.25); bikes.push([x, 0, z, h.turn + 70 + 30 * r(), 1, [0xb8302a, 0x2a5a8a, 0xd8d4c8, 0x3a3a3e][h.n % 4]]); } // prettier-ignore
    if (h.kind !== 'ruin' && h.n % 4 === 0) chairs.push(h);
  }
  P.copies('pots', { near: 30, close: 7, far: 120 }, (g) => plant(g, 0.95, COPY, 0), pots);
  P.copies('scooters', { near: 34, close: 0, far: 160, solid: true }, (g) => scooter(g, COPY), bikes);
  vines.forEach(([x, y, z, t, s], i) => P.part('vine ' + i, { near: 40, close: 8, solid: false }, (g) => g.at(x, y, z, t, s, (g) => { g.ink('glaze', 0x6a4a30, { age: 0.5 }).round([[0.2, 0], [0.32, 0.1], [0.34, 0.4], [0.28, 0.42], [0, 0.38]], 14); bougainvillea(g, i + 2); }))); // prettier-ignore
  // small tables by the wall: coffee and chess
  P.copies('street tables', { near: 30, close: 0, far: 90, solid: true }, (g) => { g.at(0, 0, 0, 0, 1, (g) => table(g, 0.6, 0.6, 0.72, { colour: 0x6a4a34 })); for (const e of [-1, 1]) g.at(e * 0.62, 0, 0, 0, 1, (g) => stool(g, 0xb83428)); if (g.fine) g.ink('china', 0xf0ece0).round([[0.03, 0.72], [0.045, 0.79], [0, 0.74]], 8); }, chairs.map((h) => { const [x, z] = at(h, h.w * 0.22, 0.75); return [x, 0.1, z, h.turn]; })); // prettier-ignore
  const stools = chairs.flatMap((h) => [-1, 1].map((e) => { const [x, z] = at(h, h.w * 0.22 + e * 0.62, 0.75); return [x, 0.54, z, h.turn - e * 90]; })); // prettier-ignore
  P.seat(
    stools.filter((_, i) => i % 3),
    { hours: [7, 21.5] },
  );
  P.chairs(stools);
  // a fig has taken the ruined house
  for (const h of H.filter((h) => h.kind === 'ruin')) {
    P.part('fig roots ' + h.n, { near: 40, close: 0, solid: false }, (g) =>
      g.at(h.x, 0, h.z, h.turn, 1, (g) => {
        if (!g.fine) return;
        const r = dice(h.n),
          top = h.h1 + h.h2;
        for (let i = 0; i < 13; i++) { let x = 0.9 + (r() - 0.5) * 0.5; const p = []; for (let k = 0; k <= 8; k++) { p.push([x, top + 0.2 - (k * (top - 0.4 * r())) / 8, 0.06, 0.075 * (1 - k / 10) * (0.5 + r())]); x += (r() - 0.5) * 0.9 * (1 + k * 0.1); } g.ink('bark', 0x9a8a74, { age: 0.4 }).tube(p, 5, { smooth: 2 }); } // prettier-ignore
      }),
    );
    const [x, z] = at(h, 0.9, -0.5);
    P.tree('fig', x, z, 5.2, { y: h.h1 + h.h2 - 0.3, wide: 3.5, lamp: 0 });
  }
}

function quay(P) {
  P.part('quay', { near: 160, close: 0, solid: true }, (g) => {
    g.ink('concrete', 0x8e8678, { age: 0.8 });
    for (let z = -88; z < 0; z += 11) g.box(-47.9, -3.8, z + 5.5, 0.9, 3.86, 11.02);
    for (let z = 0; z < 96; z += 12) g.box(-27.4, -3.8, z + 6, 0.8, 3.85, 12.02);
    g.box(-37.6, -3.8, 0.1, 21, 3.85, 0.7);
    for (let z = -66; z < -12.6; z += 8.9) g.ink('slabs', 0xa49a88, { age: 0.7 }).box(-43.5, -0.8, z + 4.45, 8.2, 0.83, 8.9);
    if (!g.fine) return;
    // fenders of old tyres, and rings
    for (let z = -62; z < -12; z += 5) g.at(-48.4, -0.75, z, 90, 1, (g) => g.push().tilt(90).ink('plain', 0x1c1b1a, { age: 0.6 }).round([[0.2, -0.09], [0.34, -0.09], [0.38, 0], [0.34, 0.09], [0.2, 0.09]], 16).pop()); // prettier-ignore
  });
  let spots = [];
  P.part('pier', { near: 170, close: 0 }, (g) => {
    spots = jetty(
      g,
      [
        [-47.4, PIER],
        [END, PIER],
      ],
      0.06,
      2.6,
      { down: 5.2, every: 3.6, age: 0.75, colour: 0x8a745c, lamps: 0 },
    );
    jetty(
      g,
      [
        [END - 3, PIER - 5],
        [END - 3, PIER + 5],
      ],
      0.06,
      6,
      { down: 5.2, every: 3.3, age: 0.75, colour: 0x8a745c },
    );
    // a roof at the end, open to all sides
    g.at(END - 3, 0.06, PIER, 90, 1, (g) => {
      g.ink('teak', 0x6a4a34, { age: 0.6 });
      for (const x of [-3, 0, 3]) for (const z of [-2.1, 2.1]) g.box(x, 0, z, 0.18, 2.9, 0.18);
      for (const z of [-2.1, 2.1]) g.beam([-3.2, 2.9, z], [3.2, 2.9, z], 0.14, 0.2);
      for (const x of [-3, 0, 3]) g.beam([x, 2.9, -2.1], [x, 2.9, 2.1], 0.12, 0.18).beam([x, 2.9, 0], [x, 4.2, 0], 0.12, 0.12);
      g.ink('tile', 0x8a3a28, { age: 0.6 });
      for (const s of [-1, 1]) { const q = s > 0 ? [[-3.9, 2.7, 3], [3.9, 2.7, 3], [3.9, 4.35, 0], [-3.9, 4.35, 0]] : [[3.9, 2.7, -3], [-3.9, 2.7, -3], [-3.9, 4.35, 0], [3.9, 4.35, 0]]; g.quad(...q); if (g.fine) g.ink('teak', 0x7a5a40, { age: 0.5 }).quad(q[1], q[0], q[3], q[2], { ao: 0.6 }).ink('tile', 0x8a3a28, { age: 0.6 }); } // prettier-ignore
    });
  });
  P.copies('benches', { near: 40, close: 8, far: 120, solid: true }, (g) => bench(g, 1.7, 'teak', 0x7a5a40), [[END - 3, 0.06, PIER - 4.2, 0], [END - 3, 0.06, PIER + 4.2, 180], [-46.2, 0.05, -18, -90], [-46.2, 0.05, -26, -90], [-46.2, 0.05, -38, -90], [-46.2, 0.05, -46, -90]]); // prettier-ignore
  P.copies('lamp posts', { near: 60, close: 0, far: 400, solid: true }, (g) => lampPost(g, 3.2), [
    [-46.8, 0.05, -13.6, 0],
    [-46.8, 0.05, -32, 0],
    [-46.8, 0.05, -60, 0],
    [-46.9, 0.05, -1.2, 0],
  ]);
  // supper by the water
  const T = [
    [-41.6, -5.4],
    [-41.6, -2.4],
    [-37.6, -4.6],
    [-33.8, -2.8],
  ];
  P.copies('quay tables', { near: 34, close: 0, far: 110, solid: true }, (g) => { table(g, 1.1, 0.8, 0.72, { colour: 0x8a6a48, skirt: CLOTHS[1] }); for (const a of [-1, 1]) for (const b of [-0.3, 0.3]) g.at(b, 0, a * 0.75, 0, 1, (g) => stool(g, PLASTIC[1])); if (g.fine) g.ink('china', 0xf4f0e6).each([[-0.25, 0.73, 0.1], [0.25, 0.73, -0.1], [0, 0.73, 0]], (g) => g.round([[0.05, 0], [0.12, 0.04], [0, 0.015]], 12)); }, [...T, ...NOODLES].map(([x, z]) => [x, 0.03, z, 0])); // prettier-ignore
  P.seat(T.flatMap(([x, z], i) => [[x - 0.3, 0.45, z - 0.75, 0], [x + 0.3, 0.45, z + 0.75, 180], [x + 0.3, 0.45, z - 0.75, 0]].slice(0, 2 + (i & 1))), { hours: [10, 21.5] }); // prettier-ignore
  P.chairs([...T, ...NOODLES].flatMap(([x, z]) => [-0.3, 0.3].flatMap((b) => [[x + b, 0.45, z - 0.75, 0], [x + b, 0.45, z + 0.75, 180]]))); // prettier-ignore
  P.part('stall', { near: 60, close: 6 }, (g) => { g.at(-30, 0, -6.6, 0, 1, (g) => stall(g, 2, { goods: 'fruit', cover: 'parasol', colour: 0xc8483a, seed: 4 })); }); // prettier-ignore
  P.part('noodles', { near: 60, close: 6 }, (g) => {
    g.at(-10.6, 0, -10.6, 0, 1, (g) => stall(g, 2, { goods: 'food', cover: 'parasol', colour: 0x2a6a5a, seed: 9 }));
    // an easel with a cat half done
    g.at(-8.6, 0, -4.6, 0, 1, (g) => stool(g, 0x3a5a7a));
    g.at(-8.4, 0, -3.85, 194, 1, (g) => {
      g.ink('teak', 0x8a6a48)
        .both((g) => g.beam([0.06, 1.5, -0.06], [0.34, 0, 0.16], 0.03, 0.03))
        .beam([0, 1.45, -0.08], [0, 0, -0.5], 0.03, 0.03)
        .box(0, 0.62, 0.1, 0.6, 0.04, 0.07);
      g.push().move(0, 0.66, 0.08).tilt(-8);
      g.ink('plain', 0xf2ecdc).box(0, 0, 0, 0.56, 0.72, 0.02);
      if (g.fine)
        g.ink('plain', 0x2c2622)
          .ball(-0.06, 0.24, 0.012, 0.12, 0.15, 0.004, 12)
          .ball(-0.02, 0.45, 0.012, 0.08, 0.075, 0.004, 12)
          .ink('plain', 0xe8a45c)
          .ball(0.17, 0.5, 0.012, 0.06, 0.06, 0.004, 12);
      g.pop();
    });
  });
  P.smoke([[-30.4, 1.1, -6.6, 0.25, 0]]);
  for (const [x, z, h] of [
    [-19.5, -10.6, 6.5],
    [-24.5, -1.6, 6],
  ])
    P.tree('mango', x, z, h, { wide: 5 });
  P.tree('coconut', -45, -64, 9, { lean: -90 }), P.tree('coconut', -25, 84, 10, { lean: -90 }); // prettier-ignore
}

function lake(P) {
  const C = [0x2a6a9a, 0xb83a2c, 0x2f8a6a, 0xd8a030, 0x3a4a8a];
  const long = [[-50.2, -20, 0], [-50.3, -30.5, 0], [-50.2, -41, 180], [-50.4, -52, 0], [-62, PIER + 2.7, 90], [-73, PIER - 2.8, 90], [-85, PIER + 2.7, -90], [-30, 14, 0], [-30.2, 27, 180], [-30, 46, 0], [-30.1, 61, 0], [-70, -44, 35], [-88, 40, 60], [-112, -30, 20]]; // prettier-ignore
  P.copies('boats', { near: 60, close: 0, far: 500, rock: 140, solid: 11 }, (g) => boat(g, 8.6, { kind: 'longtail', colour: COPY, ribbons: true }), long.map(([x, z, t], i) => [x, LAKE, z, t, 0.92 + 0.05 * (i % 3), C[i % 5]])); // prettier-ignore
  // stakes and nets of the lake's fishermen: a square net on its long arms
  const net = (g) => {
    g.ink('bamboo', 0x9a8460, { age: 0.6 });
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      g.tube(
        [
          [x, -3, z, 0.06],
          [x * 0.9, 2.3, z * 0.9, 0.05],
        ],
        5,
      );
    g.ink('teak', 0x7a6248, { age: 0.7 }).box(0, 1.5, 0, 2.4, 0.08, 2.4, { under: true });
    g.ink('thatch')
      .quad([-1.5, 3, 1.5], [1.5, 3, 1.5], [1.5, 3.9, 0], [-1.5, 3.9, 0])
      .quad([1.5, 3, -1.5], [-1.5, 3, -1.5], [-1.5, 3.9, 0], [1.5, 3.9, 0]);
    g.ink('bamboo', 0x9a8460).tube(
      [
        [0, 1.6, 1, 0.05],
        [0, 5.6, 7, 0.04],
      ],
      5,
    );
    for (const [x, z] of [
      [-3, 4],
      [3, 4],
      [-3, 10],
      [3, 10],
    ])
      g.tube(
        [
          [0, 5.6, 7, 0.03],
          [x, 2.6, z, 0.015],
        ],
        4,
      );
    const f = (u, v, k) => [-3 + 6 * u, 2.6 - k * 1.1 * sin(u * PI) * sin(v * PI), 4 + 6 * v];
    g.ink('rope', 0x8a9a8a).solid(false);
    for (let i = 0; i <= 8; i++) { g.tube(Array.from({ length: 7 }, (_, k) => [...f(i / 8, k / 6, 1), 0.012]), 3, { caps: false }); g.tube(Array.from({ length: 7 }, (_, k) => [...f(k / 6, i / 8, 1), 0.012]), 3, { caps: false }); } // prettier-ignore
  };
  P.copies('nets', { near: 160, close: 0, far: 700 }, (g) => (g.fine ? net(g) : g.ink('teak', 0x6a563e).box(0, -2, 0, 2, 4, 2).ink('thatch').box(0, 3, 0, 3, 0.8, 3)), [[-104, LAKE, 24, -60], [-122, LAKE, -58, 200], [-132, LAKE, 66, -20]]); // prettier-ignore
}

function lights(P, H, at) {
  const red = [];
  // strings of lanterns from house to house
  const across = [-52, -38, -24, 6, 19, 32, 54, 67];
  P.part('strings', { near: 70, close: 0, solid: false, cast: false }, (g) => {
    if (!g.fine) return;
    g.ink('metal', 0x1c1a18);
    for (const z of across)
      g.tube(
        Array.from({ length: 9 }, (_, i) => [WEST + ((EAST - WEST) * i) / 8, 5.6 - 0.75 * sin((i / 8) * PI), z, 0.012]),
        3,
        { caps: false },
      );
  });
  for (const z of across) for (let i = 1; i < 6; i++) red.push([WEST + ((EAST - WEST) * i) / 6, 5.3 - 0.75 * sin((i / 6) * PI), z, 0, 1.15, [0xd8281c, 0xd8281c, 0xe8922a][(i + (z & 1)) % 3]]); // prettier-ignore
  for (const h of H) {
    if (h.kind === 'court') for (const e of [-1, 1]) { const [x, z] = at(h, e * 1.25, 0.35); red.push([x, 2.75, z, 0, 1.3, 0xd8281c]); } // prettier-ignore
    const [x, z] = at(h, 0, h.shop.live ? 0.8 : -1.6);
    if (h.kind !== 'ruin') P.lamp(x, 2.6, z, h.shop.live ? 0.08 : 0.2, 0xffc07a, { spark: false, r: 3 });
  }
  for (const z of across) P.lamp(-0.4, 4.4, z, 0.28, 0xff9a5c, { spark: false });
  P.copies('lanterns', { near: 34, close: 8, far: 300 }, (g) => { g.ink('lamp', COPY, { p: 0.35 }).round([[0.06, -0.17], [0.17, -0.09], [0.2, 0], [0.17, 0.09], [0.06, 0.17]], g.close ? 16 : g.fine ? 9 : 5); if (g.fine) g.ink('gilt').round([[0.07, 0.16], [0.07, 0.2], [0, 0.2]], 8).ink('cloth', 0xd8a030, { p: 0.2 }).box(0, -0.42, 0, 0.03, 0.25, 0.03, { under: true }); }, red); // prettier-ignore
  // the mill: lamps under the ties, floods on its street front, warm light that falls out of the gates
  for (const x of [-34, -23, -12]) for (const z of [-55.5, -38.5, -21.5]) P.lamp(x, 4.6, z, 0.4, 0xffb876, { spark: false });
  P.lamp(X1 + 2.5, 3.6, -38.5, 0.5, 0xffb070), P.lamp(X1 + 2, 3.4, -21, 0.3, 0xffb070), P.lamp(X0 - 2, 3.6, -38.5, 0.4, 0xffb070); // prettier-ignore
  for (const z of [-13.6, -32, -60, -1.2]) P.lamp(-46.8, 3.2, z, 0.45, 0xffd2a0);
  for (const x of [-58, -70, -82, END - 3]) P.lamp(x, 2.7, PIER, 0.3, 0xffc48a);
  // the lane: bulbs on a wire from the mill to the first house; the backs of the houses, which stand twice in the lake
  for (const x of [-10, -17, -24]) P.lamp(x, 3.8, -5.6, 0.3, 0xffb870, { spark: false });
  const bulbs = [-10, -17, -24].flatMap((x) =>
    Array.from({ length: 9 }, (_, i) => [x, 4.7 - 0.9 * sin(((i + 0.5) / 9) * PI), -12.6 + ((i + 0.5) * 13.8) / 9]),
  );
  for (const x of [-34, -23, -12]) for (const z of [-55.5, -43, -34, -21.5]) bulbs.push([x, z < -45 || z > -30 ? 4.9 : 5.6, z]);
  P.copies('bulbs', { near: 30, close: 0, far: 260 }, (g) => { g.ink('lamp', 0xffd48a).ball(0, 0, 0, 0.09, 0.11, 0.09, g.fine ? 10 : 4); if (g.fine) g.ink('plain', 0x181818).box(0, 0.1, 0, 0.05, 0.12, 0.05); }, bulbs); // prettier-ignore
  for (const h of H) if (h.side < 0 && h.n % 2 === 0) P.lamp(h.x - h.d - 1, 3.4, h.z, 0.16, 0xffb066); // prettier-ignore
  for (const x of [-37, -29]) P.lamp(x, 2.4, -3.5, 0.2, 0xffc48a, { spark: false });
  P.copies('pier lamps', { near: 60, close: 0, far: 300 }, (g) => { g.ink('teak', 0x5a4030).box(0, 0, 0, 0.12, 2.5, 0.12); g.ink('lamp', 0xffd8a0).box(0, 2.5, 0, 0.2, 0.26, 0.2, { under: true }); }, [-58, -70, -82].map((x) => [x, 0.06, PIER + 1.15])); // prettier-ignore
}

function life(P, H, at) {
  P.walk(
    [
      [-5, 0.1, 3],
      [-5, 0.1, 76],
    ],
    { width: 1.2, perMetre: 0.16, hours: [6.5, 22.5] },
  );
  P.walk(
    [
      [4.5, 0.1, -60],
      [4.5, 0.1, 39],
    ],
    { width: 1.2, perMetre: 0.16, hours: [6.5, 22.5] },
  );
  P.walk(
    [
      [4.5, 0.1, 50],
      [4.5, 0.1, 75],
    ],
    { width: 1.2, perMetre: 0.12, hours: [6.5, 22.5] },
  );
  P.walk(
    [
      [-9, 0.05, -6.5],
      [-26, 0.05, -5.5],
      [-45, 0.05, PIER],
      [-92, 0.08, PIER],
    ],
    { width: 1.5, perMetre: 0.14, hours: [6, 22] },
  );
  P.walk(
    [
      [-1, 0.06, -38.5],
      [-22, 0.06, -34],
      [-38, 0.06, -38.5],
      [-41.8, 0.05, -36],
      [-41.8, 0.05, -14],
    ],
    { width: 1.6, perMetre: 0.16, hours: [9, 21] },
  );
  P.crowd(-26, -28.2, 5, 2.5, { y: 0.06, turn: 0, hours: [9, 20.5] }); // before the photographs
  P.crowd(-12.6, -4, 4, 1.3, { y: 0.04, turn: 0, snap: { share: 0.6 }, hours: [8.5, 20] }); // before the painting
  P.crowd(-45, -32, 5, 1.1, { y: 0.05, turn: -90, snap: { share: 0.4 }, hours: [16.5, 19.2] }); // the sun goes down
  P.crowd(END - 4.3, PIER, 5, 1.5, { y: 0.08, turn: -90, snap: { share: 0.4 }, hours: [16.5, 19.2] });
  P.seat([[-8.6, 0.5, -4.6, 14]], { hours: [8, 18] }); // draws the cat
  P.seat(NOODLES.flatMap(([x, z], i) => [[x - 0.3, 0.45, z - 0.75, 0], [x + 0.3, 0.45, z + 0.75, 180], [x + 0.3, 0.45, z - 0.75, 0]].slice(0, 3 - (i & 1))), { hours: [7, 21] }); // prettier-ignore
  P.crowd(-29, -8.4, 2, 0.8, { y: 0.03, turn: 0, hours: [9, 21] });
  P.seat([[END - 3, 0.5, PIER - 4.2, 0], [-46.2, 0.49, -18.3, -90], [-46.2, 0.49, -26.3, -90], [-46.2, 0.49, -37.7, -90]], { hours: [6, 21] }); // prettier-ignore
  for (const h of H) if (!h.shop.live && h.kind !== 'ruin' && h.n % 2) { const [x, z] = at(h, h.w * 0.1, -1.4); P.crowd(x, z, 1, 0.2, { y: 0.14, turn: h.turn, hours: [7, 21.5] }); } // prettier-ignore
  P.sound('water', -50, -1, -20, { r: 55 }), P.sound('market', 0, 1.6, 20, { r: 30, gain: 0.5 }), P.sound('noodle shop', -10.6, 1.2, -10.6, { r: 14 }), P.sound('birds', -24, 5, 40, { r: 45 }); // prettier-ignore
  P.point({ id: 'mill', name: 'The red rice mill', local: 'โรงสีแดง หับ โห้ หิ้น', x: -12, y: 0.06, z: -38.5, r: 7, kind: 'door', about: 'Bright red walls, a brick chimney and machines gone to rust. It hulls no more rice; the doors stand open, and one walks straight through to the lake.' }); // prettier-ignore
  P.point({ id: 'pier', name: 'The pier on the lake', local: 'ท่าเรือทะเลสาบสงขลา', x: END - 3, y: 0.06, z: PIER, r: 5, kind: 'view', about: 'The town turns its back to the lake, but for this pier. In the evening the sun goes down on the far side of the water.' }); // prettier-ignore
  P.point({ id: 'painting', name: 'The cat and the fish', local: 'ภาพแมวเฝ้าปลา', x: -10, y: 0, z: -2, r: 4, kind: 'view', about: 'It has been waiting since the paint was wet.' }); // prettier-ignore
  P.point({ id: 'street', name: 'Nakhon Nok Road', local: 'ถนนนครนอก', x: 0, y: 0, z: 30, r: 5, kind: 'food', about: 'The road outside the wall. Frozen egg in ice cream, stewed rice, buns from a charcoal stove.' }); // prettier-ignore
}
