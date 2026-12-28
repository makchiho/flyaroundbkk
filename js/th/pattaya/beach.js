// The curve of the bay: a walk under palms, sand with deck chairs under umbrellas, ropes of floats round the places to swim.
import { groups } from '../groups.js';
import { umbrella, guard } from '../patong/things.js';
import { stall } from '../kit/houses.js';
import { bench, lampPost } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { STREET as Y, beach, seaward } from './line.js';
const { floor, sin } = Math;
const any = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
const END = 700;
// the sand falls from the walk to the water
const FALL = [
  [4, 2.3],
  [16, 1.55],
  [30, 0.95],
  [44, 0.35],
  [52, 0],
  [70, -1],
];
const sand = (v) => { let i = 1; while (i < FALL.length - 1 && FALL[i][0] < v) i++; const [a, b] = [FALL[i - 1], FALL[i]]; return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]); }; // prettier-ignore
export function theBeach(P) {
  // on the real land the sand lies as the map has it; where there is none it falls as above
  const y = (x, z, v) => (P.flat ? sand(v) : P.ground(x, z)),
    on = (u, v) => { const [x, z] = beach(u, v); return [x, y(x, z, v), z]; }; // prettier-ignore
  for (let a = 34; a < END; a += 96)
    P.part('beach walk ' + a, { near: 200, close: 0, solid: false }, (g) => {
      const L = []; // prettier-ignore
      for (let u = a; u <= Math.min(END, a + 96) + 0.1; u += 12) L.push(beach(u, 0));
      P.path(g, L, 7.4, {
        mat: 'slabs',
        colour: 0xc4b6a0,
        ink: { age: 0.35 },
        lift: P.flat ? Y + 0.05 : 0.06,
        edge: g.fine ? 0.16 : 0,
      });
      P.path(g, L.map((_, i) => beach(Math.min(END, a + i * 12), 2.5)), 0.5, { mat: 'tiles', colour: 0x2f78a8, lift: (P.flat ? Y : 0) + 0.08 }); // prettier-ignore
    });
  const posts = [], seats = [], shades = [], chairs = []; // prettier-ignore
  for (let u = 44, i = 0; u < END; u += 11, i++) {
    const [x, z] = beach(u, i % 2 ? 6.2 : -2.6);
    if (i % 5 !== 4) P.tree('coconut', x, z, 8 + 5 * any(i, 6), { turn: i * 71 });
    if (i % 2) { const [a, , b] = on(u + 5, -3); posts.push([a, Y, b, seaward(u), 1]); } // prettier-ignore
    if (i % 3 === 1) { const [a, , b] = on(u + 4, -1.6); seats.push([a, Y + 0.04, b, seaward(u), 1]); } // prettier-ignore
  }
  // deck chairs in blocks, each in the colours of the one who lets them
  for (let u = 58, r = 0; u < END; u += 3.4, r++) {
    if (floor(u / 13) % 5 > 2) continue;
    const c = floor(u / 65) % 5;
    for (const v of [20, 27]) {
      const w = u + (v === 27 ? 1.6 : 0) + any(r, v) * 0.4, p = on(w, v), t = seaward(w); // prettier-ignore
      shades.push([p[0], p[1] - 0.05, p[2], any(r, v * 3) * 90, 1.12, [0xe8b82c, 0x2a7ab0, 0xd8402c, 0x3a9a6a, 0xf0ece0][c]]);
      for (const e of [-0.62, 0.62]) { const q = on(w + e, v + 0.7); chairs.push([q[0], q[1], q[2], t, 1, [0x2a7ab0, 0xf0e8d4, 0xf0e0b0, 0xe8ece4, 0xd8402c][c]]); } // prettier-ignore
    }
  }
  P.copies('umbrella', { near: 45, close: 12, far: 420 }, (g) => umbrella(g, 2.5), shades);
  P.copies('deck chair', { near: 40, close: 10, far: 220 }, deckChair, chairs);
  P.copies('lamp post', { near: 60, far: 420 }, (g) => lampPost(g, 4.6, { colour: 0x2a4a6a }), posts);
  for (const [x, , z] of posts) P.lamp(x, Y + 4.6, z, 0.7, 0xffe6c0);
  P.copies('bench', { near: 40, far: 160 }, (g) => bench(g, 1.9, 'terrazzo'), seats);
  P.seat(seats.filter((_, i) => i % 2).map(([x, y, z, t]) => [x, y + 0.46, z, t]));
  // floats on ropes round the water for swimming
  const floats = [];
  for (const [a, b] of [
    [150, 270],
    [390, 520],
  ]) {
    // prettier-ignore
    for (let u = a; u <= b; u += 5) floats.push([...beach(u, 104)]);
    for (let v = 58; v < 104; v += 5) floats.push([...beach(a, v)], [...beach(b, v)]);
  }
  P.copies('float', { near: 40, far: 500, solid: false }, (g) => g.solid(false).ink('plain', COPY).ball(0, 0.05, 0, 0.24, 0.2, 0.24, g.sides(10, 5)), floats.map(([x, z], i) => [x, 0, z, 0, 1, i % 4 ? 0xf08a2a : 0xf4f2ea])); // prettier-ignore
  P.part('life guards', { near: 150, close: 18 }, (g) => {
    for (const u of [210, 455]) { const p = on(u, 39); g.at(p[0], p[1] - 0.1, p[2], seaward(u), 1, guard); } // prettier-ignore
  });
  groups(P, 'beach stalls', { near: 90, close: 14, within: 12 }, (g) => {
    [[92, 'fruit'], [176, 'food'], [246, 'cloth'], [318, 'fruit'], [372, 'food'], [470, 'fruit'], [566, 'food'], [642, 'cloth']].forEach(([u, goods], i) => { const p = on(u, 7.6); g.at(p[0], p[1], p[2], seaward(u) + 180, 1, (g) => stall(g, 2.2, { goods, cover: 'parasol', colour: [0xd84a3a, 0x2a7ab0, 0xe0a030, 0x3a9a5a][i % 4], seed: i })); }); // prettier-ignore
  });
  const walk = (a, b, v) => { const L = []; for (let u = a; u <= b; u += 40) L.push(v ? beach(u, v) : [beach(u, v)[0], Y + 0.05, beach(u, v)[1]]); return L; }; // prettier-ignore
  P.walk(walk(40, 360, 0), { width: 4.6, perMetre: 0.14 });
  P.walk(walk(360, 680, 0), { width: 4.6, perMetre: 0.12 });
  P.walk(walk(60, 660, 44), { width: 5, perMetre: 0.05 });
  for (const u of [84, 160, 238, 306, 402, 462, 548, 626]) { const [x, z] = beach(u, 38); P.crowd(x, z, 5, 5); } // prettier-ignore
  for (const u of [100, 260, 420, 580]) P.sound('surf', beach(u, 52)[0], 0, beach(u, 52)[1], { r: 70, gain: 0.7 });
  const [x, z] = beach(210, 34);
  P.point({ id: 'beach', name: 'Pattaya Beach', local: 'หาดพัทยา', x, z, r: 9, kind: 'view', about: 'Almost three kilometres of sand in the curve of the bay. In 2018 and 2019 it was filled up with new sand, for the sea had taken most of it.' }); // prettier-ignore
}
/** a deck chair of canvas on a frame of wood, looking to +z */
export function deckChair(g) {
  g.solid(false).ink('cloth', COPY);
  g.quad([-0.28, 0.32, 0.55], [0.28, 0.32, 0.55], [0.28, 0.26, -0.1], [-0.28, 0.26, -0.1], { E: false }).quad([-0.28, 0.26, -0.1], [0.28, 0.26, -0.1], [0.28, 0.92, -0.62], [-0.28, 0.92, -0.62], { E: false }); // prettier-ignore
  if (!g.fine) return;
  g.quad([0.28, 0.24, -0.12], [-0.28, 0.24, -0.12], [-0.28, 0.9, -0.64], [0.28, 0.9, -0.64], { E: false });
  g.ink('teak', 0xb89468).both((g) => g.beam([0.31, 0.0, -0.45], [0.31, 0.36, 0.6], 0.04).beam([0.31, 0.0, 0.42], [0.31, 0.96, -0.65], 0.04)); // prettier-ignore
}
