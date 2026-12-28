// The boatyard of Sai Buri: under a tin roof the last boat of an old painter, all but one line of it done; two that are drawn up on the sand, his
// tins and brushes on a bench, planks, nets, a kettle, and the river in front.
import { shed } from '../kit/houses.js';
import { painted } from './boat.js';
import { FLOOR, STOCKS } from './place.js';
export { place } from './place.js';
const { sin, cos, PI, floor } = Math,
  dice = (i) => ((s) => s - floor(s))(sin(i * 127.1 + 11.7) * 43758.5453);
function trestles(g) {
  g.ink('teak', 0x7a6248, { age: 0.7 });
  for (const z of [-20.6, -17.4, -14.4]) {
    g.box(0, FLOOR, z, 2.6, 0.17, 0.26);
    for (const s of [-1, 1]) g.beam([s * 1.2, FLOOR + 0.1, z], [s * 0.72, FLOOR + 0.62, z], 0.09, 0.12);
  }
  // props that keep it upright
  for (const s of [-1, 1]) for (const z of [-19, -15.6]) g.beam([s * 1.75, FLOOR, z], [s * 0.97, FLOOR + 0.98, z], 0.06, 0.08);
}
function tin(g, x, y, z, c, wet) {
  g.push().move(x, y, z);
  g.ink('steel', 0xa8aaa6, { age: 0.5 }).round([[0.075, 0], [0.078, 0.16], [0.072, 0.16], [0.07, 0.03]], g.close ? 18 : 8); // prettier-ignore
  g.ink('lacquer', c, { age: wet ? 0 : 0.8 }).round([[0.07, 0.12], [0.03, wet ? 0.121 : 0.112], [0, 0.12]], g.close ? 18 : 8); // prettier-ignore
  if (g.close) for (let i = 0; i < 4; i++) g.ink('lacquer', c, { age: 0.2 }).box(0.077 * cos(i * 1.7), 0.05 + 0.02 * i, 0.077 * sin(i * 1.7), 0.018, 0.1 - 0.02 * i, 0.018); // prettier-ignore
  g.pop();
}
function bench(g) {
  g.ink('teak', 0x8a6a48, { age: 0.7 }).box(0, 0.72, 0, 2, 0.05, 0.66, { under: true });
  for (const x of [-0.9, 0.9]) for (const z of [-0.26, 0.26]) g.box(x, 0, z, 0.07, 0.72, 0.07);
  g.box(0, 0.24, 0, 1.8, 0.03, 0.5, { under: true });
  const INKS = [0xb3241c, 0xe0a51c, 0x1c7a4a, 0x1f5fc4, 0xf0e8d4, 0xd8507a, 0x2b8f9a];
  INKS.forEach((c, i) => tin(g, -0.82 + 0.2 * i, 0.77, 0.1 * sin(i * 2.3), c, i === 3));
  for (let i = 0; i < 9; i++)
    tin(g, -0.8 + (i % 5) * 0.34, 0.27 + (i > 4 ? 0.165 : 0), i > 4 ? 0.03 : -0.02, INKS[(i * 3) % 7], false);
  if (!g.fine) return;
  // brushes in a cut bottle, and one laid down
  g.ink('plain', 0x9ab4b0).round([[0.05, 0.77], [0.055, 0.9]], 12); // prettier-ignore
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      p = [0.72 + 0.07 * cos(a), 1.08 + 0.03 * dice(i), 0.07 * sin(a)];
    g.ink('teak', [0xc8a068, 0x8a3a24, 0x2f5a6a][i % 3]).tube([[0.72, 0.79, 0, 0.006], [...p, 0.007]], 5); // prettier-ignore
    g.ink('cloth', INKS[i]).tube([[...p, 0.012], [p[0] + 0.012 * cos(a), p[1] + 0.055, p[2] + 0.012 * sin(a), 0.003]], 6); // prettier-ignore
  }
  g.push().move(0.72, 0, 0).pop();
}
function nets(g) {
  // a rail with a net over it to dry, floats along its upper edge
  g.ink('bamboo', 0xa89060, { age: 0.5 });
  for (const x of [-2, 0, 2]) g.tube([[x, 0, -0.5, 0.035], [x, 1.62, 0, 0.03]], 6).tube([[x, 0, 0.5, 0.035], [x, 1.62, 0, 0.03]], 6); // prettier-ignore
  g.tube([[-2.3, 1.6, 0, 0.035], [2.3, 1.6, 0, 0.03]], 6); // prettier-ignore
  if (!g.fine)
    return void g
      .ink('cloth', 0x2f6f6a, { age: 0.5 })
      .sheet((u, v) => [-1.9 + 3.8 * u, 1.62 - 1.1 * v, 0.05 + 0.3 * v], 3, 2, { thick: 0.02 });
  g.ink('cloth', 0x2f6f6a, { age: 0.4 });
  const n = g.close ? 34 : 18;
  for (let i = 0; i <= n; i++) {
    const x = -1.95 + (3.9 * i) / n;
    for (const s of [-1, 1]) g.tube([[x, 1.64, 0, 0.006], [x + s * 0.18, 1.1, 0.16, 0.006], [x + s * 0.05, 0.42 + 0.12 * sin(i), 0.3, 0.006]], 3); // prettier-ignore
  }
  for (let k = 0; k < 7; k++) g.tube(Array.from({ length: 9 }, (_, i) => [-1.95 + (3.9 * i) / 8, 1.5 - k * 0.16 - 0.04 * sin(i * 2 + k), 0.05 + 0.04 * k, 0.005]), 3); // prettier-ignore
  for (let i = 0; i < 12; i++) g.ink('plain', i % 3 ? 0xf0ece0 : 0xe0602c).ball(-1.8 + 0.33 * i, 1.67, 0, 0.055, 0.04, 0.04, 8);
}
export function build(P) {
  P.part('shed', { near: 120, close: 24, far: 900 }, (g) => g.at(0.6, FLOOR, -18.4, 0, 1, (g) => shed(g, 8.6, 14, { h: 3.5, age: 0.6 }))); // prettier-ignore
  P.part('trestles', { near: 70, close: 16, far: 260 }, trestles);
  P.part('last boat', { near: 75, close: 24, far: 900 }, (g) => g.at(...STOCKS, 0, 1, (g) => painted(g, { colour: 0xe3a92c, bare: true, age: 0.08 }))); // prettier-ignore
  // drawn up on the sand, their bows to the water
  for (const [i, x, y, z, turn, roll, colour] of [
    [0, 8.2, 0.72, -3.2, 10, 7, 0x2b8f9a],
    [1, 13.2, 0.66, -2.6, 3, -8, 0xe8dcc0],
  ])
    // prettier-ignore
    P.part('boat ashore ' + i, { near: 75, close: 20, far: 900 }, (g) => g.at(x, y, z, turn, 1, (g) => painted(g.tilt(4).roll(roll), { colour, age: 0.35 })));
  P.part('rollers', { near: 50, far: 160 }, (g) => {
    g.ink('bark', 0x8a7258, { age: 0.6 });
    for (let i = 0; i < 7; i++) { const z = -7.6 + i * 1.15, y = 0.075 * -z + 0.02; g.tube([[-1.5, y + 0.06, z + 0.1 * dice(i), 0.085], [1.4, y + 0.06, z - 0.1 * dice(i + 9), 0.08]], 8); } // prettier-ignore
  });
  P.part('bench', { near: 45, close: 10, far: 160 }, (g) => g.at(-2.9, FLOOR, -15.6, 82, 1, bench));
  P.part('stools', { near: 40, close: 10, far: 120 }, (g) => {
    g.ink('teak', 0x9a7a54, { age: 0.6 });
    for (const [x, z] of [[-2.0, -11.6], [3.2, -12.2], [3.9, -13.2]]) { g.round([[0, 0]], 3).box(x, FLOOR + 0.38, z, 0.42, 0.05, 0.3, { under: true }); for (const a of [-1, 1]) g.box(x + a * 0.16, FLOOR, z, 0.05, 0.38, 0.24); } // prettier-ignore
  });
  P.part('planks', { near: 50, close: 12, far: 200 }, (g) => {
    for (let i = 0; i < 16; i++) g.ink('teak', [0xa87c50, 0x8a6240, 0xb88c5c][i % 3], { age: 0.3, q: 1 }).box(3.55 + (i % 4) * 0.3, FLOOR + 0.1 + (i >> 2) * 0.075, -20.4 + 0.3 * dice(i), 0.27, 0.05, 6.2 - dice(i + 5)); // prettier-ignore
    g.ink('teak', 0x6a5038).box(4, FLOOR, -22.4, 1.4, 0.1, 0.12).box(4, FLOOR, -18.4, 1.4, 0.1, 0.12);
    // ribs of the next one, hung under the roof
    if (g.fine) for (let i = 0; i < 6; i++) g.ink('teak', 0x9a7044).tube(Array.from({ length: 9 }, (_, k) => { const a = PI * (k / 8); return [4.3 + 0.01 * i, FLOOR + 3.1 - 0.75 * sin(a), -13.4 - i * 0.28 + 0.0 * k, 0.03].map((v, j) => (j === 0 ? v - 0.75 * cos(a) - 0.4 : v)); }), 5); // prettier-ignore
  });
  P.copies('nets', { near: 40, close: 10, far: 160 }, nets, [[-10.5, 1.15, -13.5, 62], [-12, 1.0, -9.2, 74]]); // prettier-ignore
  P.part('name', { near: 90, far: 300 }, (g) => g.at(0.6, FLOOR + 3.62, -11.0, 0, 1, (g) => P.sign(g, ['อู่เรือกอและ', 'KOLAE BOATS'], 3.6, 0.72, { back: 0x1f5a8a, ink: 0xf6ecd0, night: true }))); // prettier-ignore
  P.lamp(0.6, FLOOR + 3.3, -14, 0.8, 0xffe0b0);
  for (const [x, z, h] of [[-9.5, -19, 12], [-13.4, -5.4, 10], [15.6, -11, 13], [12, -19.5, 11]]) P.tree('coconut', x, z, h, { lean: 0 }); // prettier-ignore
  P.seat([[3.2, FLOOR + 0.43, -12.2, -40]], { hours: [7, 18] });
  P.crowd(9.6, -9.4, 2, 0.9, { y: FLOOR, turn: 0, hours: [6.5, 18] });
  P.point({ id: 'kolae-last', name: 'The last boat', local: 'เรือลำสุดท้าย', x: -2.4, z: -11.4, r: 4, about: { en: 'The old man painted sixty. On this one the wave stops a hand short of the bow.', th: 'โต๊ะเขียนมาหกสิบลำ ลำนี้คลื่นขาดไปเส้นเดียวที่หัวเรือ' } }); // prettier-ignore
}
