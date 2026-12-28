// The hut of 77.7 over the town of Betong: one room of planks under a tin roof, a table with an old valve wireless on the veranda, a mast of
// iron with a red light, chrysanthemums, and ropes on posts with a knot where the way turns, for somebody who does not see where she walks.
// The spur, the street behind it and the town are those of the map; the hut and whoever lives there are made up. +z looks out over the town.
import { mound } from '../kit/flowers.js';
export { place } from './place.js';
const { sin, cos, PI, floor } = Math,
  dice = (i) => ((s) => s - floor(s))(sin(i * 91.7 + 4.1) * 43758.5453),
  BOARD = 0x8a6a4a;
const F = 0.32; // the floor of the hut and its veranda
// one wall of upright boards from a to b (x or z), with a hole [from, to, sill, head]
function wall(g, x0, z0, x1, z1, h, hole) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.round(L / 0.2);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      s = t * L,
      p = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t],
      top = typeof h === 'function' ? h(p[1]) : h,
      board = (y0, y1) =>
        g
          .ink('teak', [BOARD, 0x94724f, 0x7d5f43, 0x8b7152][floor(dice(i + L * 7) * 4)], { age: 0.75, q: 1 })
          .box(p[0], y0, p[1], x0 === x1 ? 0.035 + 0.012 * dice(i) : L / n - 0.012, y1 - y0, x0 === x1 ? L / n - 0.012 : 0.035 + 0.012 * dice(i)); // prettier-ignore
    if (hole && s > hole[0] && s < hole[1]) {
      if (hole[2] > 0.05) board(F, F + hole[2]);
      if (F + hole[3] < top) board(F + hole[3], top);
    } else board(F, top);
  }
}
const eave = (z) => 2.86 - 0.17 * (z + 0.6); // underside of the roof: high at the back, low over the veranda
function hut(g) {
  g.ink('concrete', 0x8d877a, { age: 0.6 });
  for (const x of [-2.2, 0, 2.2]) for (const z of [-3.4, -0.7, 1.3]) g.box(x, -0.3, z, 0.34, 0.5, 0.34);
  // the floor: boards from the back wall to the edge of the veranda
  for (let i = 0; i < 24; i++) g.ink('teak', [0x7a5c40, 0x86684a, 0x705339][i % 3], { age: 0.6, q: 1 }).box(-2.42 + i * 0.2105, F - 0.05, -1.05, 0.2, 0.05, 5.0, { under: true }); // prettier-ignore
  g.ink('teak', 0x5d4630, { age: 0.6 });
  for (const z of [-3.4, -0.7, 1.35]) g.box(0, F - 0.19, z, 5, 0.14, 0.1);
  for (const x of [-2.42, 2.42]) for (const z of [-3.5, -0.6, 1.36]) g.box(x, F, z, 0.11, eave(z) - F, 0.11);
  wall(g, -2.42, -3.5, 2.42, -3.5, eave(-3.5));
  wall(g, -2.42, -3.5, -2.42, -0.6, eave, [1.1, 2.0, 0.95, 1.85]);
  wall(g, 2.42, -3.5, 2.42, -0.6, eave);
  // the front: a door that stands open, and a wide window over the table
  wall(g, -2.42, -0.6, 2.42, -0.6, eave(-0.6), [0.5, 1.4, 0, 2.02]);
  g.ink('teak', 0x5d4630, { age: 0.5 });
  for (const x of [-1.92, -1.02]) g.box(x, F, -0.56, 0.07, 2.06, 0.1);
  g.box(-1.47, F + 2.02, -0.56, 0.97, 0.08, 0.1);
  g.at(-1.92, F, -0.54, -104, 1, (g) => { for (let i = 0; i < 5; i++) g.ink('teak', 0x3f6a68, { age: 0.7, q: 1 }).box(0.09 + i * 0.178, 0.02, 0, 0.17, 1.96, 0.03); g.ink('teak', 0x365a58, { age: 0.7 }).box(0.45, 0.4, 0.03, 0.86, 0.1, 0.03).box(0.45, 1.5, 0.03, 0.86, 0.1, 0.03); }); // prettier-ignore
  // sheets of tin, not all of one age, over the rafters
  g.ink('teak', 0x5d4630, { age: 0.6 });
  for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) g.beam([x, eave(-4) + 0.04, -4], [x, eave(1.95) + 0.04, 1.95], 0.06, 0.09);
  for (let i = 0; i < 8; i++) {
    const x = -2.8 + i * 0.7,
      c = [0x9a9c98, 0x8a5a40, 0xa3a5a0, 0x7f8a8c, 0x94614a][(i * 3) % 5];
    g.ink('iron', c, { age: 0.8 }).quad([x, eave(2.05) + 0.12 + (i % 2) * 0.012, 2.05], [x + 0.74, eave(2.05) + 0.12 + (i % 2) * 0.012, 2.05], [x + 0.74, eave(-4.1) + 0.12 + (i % 2) * 0.012, -4.1], [x, eave(-4.1) + 0.12 + (i % 2) * 0.012, -4.1], { two: true }); // prettier-ignore
  }
  g.ink('rock', 0x837c70);
  for (const [x, z] of [[-2.1, -3.2], [0.7, -2.4], [2.2, 0.6]]) g.ball(x, eave(z) + 0.2, z, 0.17, 0.1, 0.14, 8); // prettier-ignore
  // a step of stone, worn hollow
  g.ink('rock', 0x8f877a).box(-0.7, -0.1, 1.72, 1.3, 0.24, 0.42);
  if (!g.fine) return;
  // inside, as far as one sees through the door: a bed with a blanket, a shelf of tins
  g.ink('teak', 0x6d5239).box(1.5, F, -2.9, 1.8, 0.42, 0.9).ink('cloth', 0x55708f).box(1.5, F + 0.42, -2.9, 1.76, 0.09, 0.88).ink('cloth', 0xe6dfcf).box(2.15, F + 0.5, -2.9, 0.36, 0.1, 0.6); // prettier-ignore
  g.ink('teak', 0x6d5239).box(-1.2, F + 1.2, -3.36, 1.5, 0.035, 0.24, { under: true });
  for (let i = 0; i < 6; i++) g.ink('lacquer', [0xb8432f, 0xd9b04a, 0x3c7a6a, 0xe4dccb, 0x4a6a9a, 0xc06a3a][i], { age: 0.5 }).push().move(-1.8 + i * 0.23, F + 1.235, -3.36).round([[0.065, 0], [0.065, 0.165], [0, 0.165]], 10).pop(); // prettier-ignore
}
// the wireless: a case of wood, a cloth front, a dial that glows, and on it a knob for every finger; beside it what one speaks into
function wireless(g) {
  g.ink('teak', 0x6d5239, { age: 0.6 }).box(0, 0.68, 0, 1.36, 0.045, 0.62, { under: true });
  for (const x of [-0.6, 0.6]) for (const z of [-0.24, 0.24]) g.box(x, 0, z, 0.06, 0.68, 0.06);
  g.ink('teak', 0x5a2f1a, { age: 0.15 }).box(-0.22, 0.725, -0.08, 0.72, 0.42, 0.3);
  g.box(-0.22, 1.145, -0.08, 0.76, 0.03, 0.34);
  g.ink('cloth', 0xb79a68).box(-0.41, 0.78, 0.075, 0.28, 0.31, 0.012);
  g.ink('lamp', 0xffc873, { p: 1 }).box(-0.06, 0.94, 0.075, 0.32, 0.14, 0.012);
  g.ink('plain', 0x2a1a10).box(0.0, 0.945, 0.083, 0.008, 0.13, 0.004);
  for (let i = 0; i < 3; i++) g.ink('lacquer', 0xe8dcc0).push().move(-0.17 + i * 0.11, 0.84, 0.08).tilt(90).round([[0.03, 0], [0.026, 0.03], [0, 0.03]], 14).pop(); // prettier-ignore
  // valves behind a grille, warm
  for (let i = 0; i < 4; i++) g.ink('glass', 0x6a5a48).push().move(-0.42 + i * 0.1, 1.175, -0.1).round([[0.022, 0], [0.026, 0.055], [0.012, 0.095], [0, 0.1]], 8).pop(); // prettier-ignore
  // the microphone, an arm of brass
  g.ink('metal', 0x2c2f33).push().move(0.36, 0.725, 0.1).round([[0.085, 0], [0.08, 0.022], [0.014, 0.03], [0.012, 0.24], [0, 0.24]], 16).pop(); // prettier-ignore
  g.ink('steel', 0xb9bcbe).push().move(0.36, 1.02, 0.1).turn(20).tilt(74).round([[0, -0.03], [0.045, -0.02], [0.052, 0.02], [0.045, 0.05], [0, 0.06]], 16).pop(); // prettier-ignore
  // the telephone that rings every evening at six
  g.at(0.52, 0.725, -0.14, -18, 1, (g) => {
    g.ink('lacquer', 0x23262a).loft([[1, 0], [0.92, 0.05], [0.55, 0.1]], [[-0.11, -0.09], [0.11, -0.09], [0.11, 0.09], [-0.11, 0.09]], { lid: true }); // prettier-ignore
    g.push().move(0, 0.062, 0.06).tilt(52).round([[0.05, 0], [0.05, 0.012], [0, 0.012]], 18).ink('steel', 0xd4d4d0).round([[0.02, 0.012], [0.02, 0.016], [0, 0.016]], 12).pop(); // prettier-ignore
    g.ink('lacquer', 0x23262a).tube([[-0.12, 0.13, 0, 0.026], [-0.08, 0.145, 0, 0.016], [0.08, 0.145, 0, 0.016], [0.12, 0.13, 0, 0.026]], 8); // prettier-ignore
  });
  if (!g.fine) return;
  // a school book with dots pricked into it, open
  for (const s of [-1, 1]) g.ink('plain', 0xf1ead8).push().move(0.17 + s * 0.085, 0.735, 0.2).roll(s * 3).box(0, 0, 0, 0.165, 0.008, 0.22).pop(); // prettier-ignore
  g.ink('china', 0xdfe8ea).push().move(-0.55, 0.725, 0.2).round([[0.03, 0], [0.04, 0.07], [0.036, 0.07], [0.028, 0.01]], 16).ink('plain', 0x3a2214).round([[0.036, 0.055], [0, 0.056]], 14).pop(); // prettier-ignore
}
function mast(g) {
  const H = 13.5,
    leg = (k, y) => [0.2 * (1 - (0.55 * y) / H) * cos(k * 2.094), y, 0.2 * (1 - (0.55 * y) / H) * sin(k * 2.094)];
  g.ink('concrete', 0x8d877a, { age: 0.6 }).box(0, -0.2, 0, 0.8, 0.34, 0.8);
  g.ink('metal', 0x9a4a34, { age: 0.8 });
  for (let k = 0; k < 3; k++) g.beam(leg(k, 0.1), leg(k, H), 0.035, 0.035);
  const n = g.fine ? 24 : 8;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) g.beam(leg(k, 0.1 + ((H - 0.1) * i) / n), leg(k + 1, 0.1 + ((H - 0.1) * (i + 1)) / n), 0.016, 0.016); // prettier-ignore
  // the aerial: four arms, and one long one for a voice that has far to go
  for (const [y, l] of [[H, 1.1], [H - 0.6, 1.35], [H - 1.2, 1.6]]) g.ink('steel', 0xb4b8ba, { age: 0.5 }).beam([-l / 2, y, 0], [l / 2, y, 0], 0.022, 0.022); // prettier-ignore
  g.beam([0, H - 1.3, 0], [0, H + 2.1, 0], 0.028, 0.028);
  g.ink('lamp', 0xff2a1c, { p: 1 }).ball(0, H + 2.16, 0, 0.07, 0.09, 0.07, 10);
  // guys
  if (g.fine) for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; g.ink('steel', 0x8a8e90).beam([0.1 * cos(a), 9.4, 0.1 * sin(a)], [3.4 * cos(a), 0, 3.4 * sin(a)], 0.009, 0.009).ink('concrete', 0x8d877a).box(3.4 * cos(a), -0.1, 3.4 * sin(a), 0.2, 0.2, 0.2); } // prettier-ignore
}
// a rope from post to post at the height of a hand, a knot before each post, a bigger one where the way turns, a tin that rattles at its end
function rope(g, way, tin) {
  way.forEach(([x, z, y = 0], i) => {
    g.ink('bark', 0x7d6a52, { age: 0.6 }).tube([[x, y - 0.4, z, 0.045], [x + 0.02, y + 0.98, z, 0.038]], 7); // prettier-ignore
    if (!i) return;
    const [a, b, c = 0] = way[i - 1],
      at = (t) => [a + (x - a) * t, c + (y - c) * t + 0.9 - 0.34 * t * (1 - t), b + (z - b) * t];
    g.ink('rope', 0xb8a070).tube(Array.from({ length: g.fine ? 9 : 4 }, (_, k, n = g.fine ? 8 : 3) => [...at(k / n), 0.013]), 5); // prettier-ignore
    if (g.fine) for (const t of i === way.length - 1 ? [0.8, 0.86, 0.92] : [0.9]) g.ball(...at(t), 0.03, 0.028, 0.03, 7);
  });
  if (!tin || !g.fine) return;
  const [x, z, y = 0] = way.at(-1);
  g.ink('steel', 0xa8a294, { age: 0.6 });
  for (const k of [-1, 0, 1]) g.push().move(x + 0.05 * k, y + 0.62 + 0.03 * k, z + 0.07).round([[0.035, 0], [0.035, 0.09], [0, 0.09]], 10).pop(); // prettier-ignore
}
function pots(g) {
  const HUES = [0xf2c22e, 0xf4efe2, 0xc9455a, 0xe88a2a, 0xb877c4, 0xf2d95a];
  for (let i = 0; i < 13; i++) {
    const x = i < 8 ? -2.2 + i * 0.36 + (i > 2 ? 1.5 : 0) : 2.95 + 0.06 * dice(i),
      z = i < 8 ? 1.95 + 0.1 * dice(i) : 1.4 - (i - 8) * 0.62,
      r = 0.15 + 0.05 * dice(i + 3);
    if (x > 2.75 && i < 8) continue;
    g.push().move(x, 0, z).ink('mud', 0xa4603e, { age: 0.3 }).round([[0.1, 0], [0.13, 0.2], [0.145, 0.2], [0.145, 0.23], [0.12, 0.22]], 12).pop(); // prettier-ignore
    g.ink('leaf', 0x47632f).ball(x, 0.32, z, r * 0.95, 0.12, r * 0.95, 8);
    mound(g, x, 0.33, z, r, 0.19, HUES[i % 6], g.close ? 34 : 14);
  }
}
function bench(g) {
  g.ink('teak', 0x8d7354, { age: 0.8 }).box(0, 0.42, 0, 1.9, 0.055, 0.38, { under: true });
  for (const x of [-0.72, 0.72]) g.ink('bark', 0x6f5c46, { age: 0.6 }).tube([[x, -0.1, 0, 0.13], [x, 0.42, 0, 0.12]], 9); // prettier-ignore
}
export function build(P) {
  P.part('hut', { near: 90, close: 18, far: 900 }, hut);
  P.part('wireless', { near: 40, close: 9, far: 140 }, (g) => g.at(1.35, F, -0.18, 0, 1, wireless));
  P.part('lamp', { near: 60, far: 500 }, (g) => {
    g.ink('metal', 0x23262a).beam([0.55, eave(0.35), 0.35], [0.55, F + 1.92, 0.35], 0.01, 0.01);
    g.ink('lacquer', 0x2f5a4c, { age: 0.4 }).push().move(0.55, F + 1.78, 0.35).round([[0.17, 0], [0.05, 0.1], [0.03, 0.15], [0, 0.15]], 18, { two: true }).pop(); // prettier-ignore
    g.ink('lamp', 0xffd694, { p: 1 }).ball(0.55, F + 1.78, 0.35, 0.05, 0.06, 0.05, 10);
  });
  P.part('mast', { near: 120, close: 24, far: 1600 }, (g) => g.at(-4.1, 0, -3.2, 12, 1, mast));
  P.part('ropes', { near: 50, close: 12, far: 160 }, (g) => {
    rope(g, [[-3.6, -9.4, 0.5], [-3.5, -6.4, 0.2], [-3.4, -3.2], [-3.2, 0.2], [-2.7, 2.35]]); // prettier-ignore
    rope(g, [[2.1, 2.45], [2.2, 4.3, -0.1], [2.0, 6.3, -0.4]], true); // prettier-ignore
  });
  P.part('pots', { near: 45, close: 10, far: 200 }, pots);
  P.copies('benches', { near: 45, far: 200 }, bench, [[-2.4, 0, 4.6, 4], [3.9, -0.02, 4.3, -16]]); // prettier-ignore
  P.part('path', { near: 60, far: 160 }, (g) => { for (let i = 0; i < 11; i++) g.ink('rock', [0x968d7f, 0x877f72][i % 2], { age: 0.4 }).ball(-2.9 + 0.35 * dice(i) + (i > 8 ? (i - 8) * 0.75 : 0), 0.045 + Math.max(0, -5 - (-9.2 + i * 1.12)) * 0.11, -9.2 + i * 1.12, 0.34, 0.05, 0.27, 9); }); // prettier-ignore
  P.lamp(0.55, F + 1.7, 0.35, 0.9, 0xffd08a);
  P.tree('banana', 5.6, -3.4, 3.4);
  P.seat([[-2.4, 0.46, 4.6, 4], [3.9, 0.46, 4.3, -16]], { hours: [6, 18] }); // prettier-ignore
  P.point({ id: 'betong-hut', name: 'The hut of 77.7', local: 'กระท่อม 77.7', x: -0.6, z: 3.4, r: 4, about: { en: 'Ropes on posts lead from the street to the door, and from the door to the edge. The knots tell where one is.', th: 'เชือกขึงจากถนนถึงประตู จากประตูถึงขอบเนิน ปมเชือกบอกว่าอยู่ตรงไหน' } }); // prettier-ignore
}
