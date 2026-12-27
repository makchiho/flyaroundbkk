// Wua Lai, the street of the silversmiths, on the days without a market: open workshops with their smiths at the anvil, and at the end of the lane the
// ordination hall of Wat Si Suphan, clad in silver and aluminium. From the open map: street, lanes, the outline and the place of the hall.
// Guessed: which house is a workshop and what each looks like, the gate at the mouth of the lane, the height of the hall and its patterns.
import { house } from '../chiang-khan/house.js';
import { bench, plant } from '../chiang-khan/index.js';
import { country, guests } from '../andaman-life.js';
import { hash } from '../../land/noise.js';
import { hall } from '../kit/halls.js';
import { lampPost } from '../kit/parts.js';
import { wares } from '../walking-street/goods.js';
export { place } from './place.js';
const { sin, cos, PI, round } = Math;
const SILVER = 0xd2d6dc, PALE = 0xe6e8ec; // prettier-ignore
const HALL = [-26.3, 122.4, 284]; // x, z and its line from the map; the front to the lane, which is north-east
export const COURT = [[-55, 117.6], [-38, 115], [-13.6, 108.4], [-10.6, 121], [-15.5, 131.5], [-37, 136.6], [-55.4, 131]]; // prettier-ignore
const front = (x) => 9.9 - 0.079 * (x + 50); // the row of houses on the side of the lane
// [x, width, kind, what is written over the door]
const HOUSES = [
  [-91, 6.6, 1, ['เครื่องเงินลุงคำ', 'UNCLE KHAM SILVER']],
  [-84, 6.6, 0, ['สลุงเงินวัวลาย', 'SILVER BOWLS']],
  [-76.6, 7.2, 2, ['ช่างดุนโลหะ', 'REPOUSSÉ WORKSHOP']],
  [-69, 6.6, 0, ['เครื่องเงินหัวซอย', 'CORNER SILVER']],
  [-51.6, 6.6, 0, ['ดุนลายเงิน', 'HAMMERED SILVER']],
  [-44.6, 6.6, 1, ['ร้านเงินแม่บัว', 'MAE BUA SILVER']],
  [-37.2, 7.2, 2, ['กำไลและต่างหู', 'BANGLES & EARRINGS']],
  [-29.8, 6.6, 0, ['ขันเงินโบราณ', 'OLD SILVER BOWLS']],
  [-22.8, 6.6, 1, ['เครื่องเขินวัวลาย', 'WUA LAI LACQUER']],
  [-15.4, 7.2, 2, ['ร้านช่างเงิน', 'THE SILVERSMITH']],
  [-8, 6.6, 0, ['แผ่นดุนลาย', 'PICTURES IN TIN']],
];
const TONES = [0x8a6242, 0x9a7a56, 0x75543a, 0xa08c70, 0x7f6448];
const bowl = (g, r, h) => g.round([[r * 0.42, 0], [r * 0.5, h * 0.1], [r * 0.9, h * 0.55], [r, h], [r * 0.95, h], [r * 0.8, h * 0.55], [0, h * 0.16]], g.close ? 18 : 9); // prettier-ignore
/** a disc of beaten silver R across half its width, in the plane z = 0, looking to +z */
const disc = (g, R) => {
  g.push().tilt(90).round([[1, 0], [0.95, 0.07], [0.65, 0.01], [0.6, 0.06], [0.25, 0.02], [0.2, 0.08], [0, 0.09]].map(([a, b]) => [a * R, b * R]), g.close ? 24 : 10).pop(); // prettier-ignore
  if (g.close) for (let i = 0; i < 12; i++) g.ball(sin((i * PI) / 6) * R * 0.8, cos((i * PI) / 6) * R * 0.8, 0.03 * R, R * 0.09, R * 0.09, R * 0.05, 6); // prettier-ignore
};
// where the smith sits: in the middle of a bay, not behind a leaf of the door
const spot = (k, w) => (k === 2 ? w * 0.12 : 0);
/** what stands in a workshop: glass counters with the finished work, bowls on shelves, plates on the wall, at the front the place of the smith */
const inside = (P, v) => (g, { w, d }) => {
  const X = spot(v - 1, w);
  const steel = (c = SILVER) => g.ink('steel', c, { age: 0.1 });
  g.ink('teak', 0x6a4830, { age: 0.3 }).box(-w * 0.27, 0, -2.5, 0.86, 0.72, 2.1);
  g.at(-w * 0.27, 0.73, -2.5, 90, 1, (g) => wares(P, g, 'silver', 1, v % 3));
  for (let k = 0; k < 3; k++) {
    g.ink('teak', 0x8a6844, { age: 0.3 }).box(w * 0.1, 0.85 + k * 0.5, -d + 0.28, w * 0.66, 0.035, 0.36);
    for (let i = 0; i < 8; i++) {
      const q = 0.09 + 0.05 * hash(i, k + v * 7);
      steel(i % 3 ? SILVER : PALE).at(w * (-0.17 + i * 0.077), 0.885 + k * 0.5, -d + 0.28, 0, 1, (g) => bowl(g, q, q * 1.1));
    }
  }
  steel().at(w * 0.47, 1.5, -2.2, -90, 1, (g) => { disc(g, 0.36); g.at(0.95, 0.12, 0, 0, 1, (g) => disc(g, 0.26)); g.at(-0.9, 0.1, 0, 0, 1, (g) => disc(g, 0.26)); }); // prettier-ignore
  // his place: a mat, the block with the bowl on it upside down, a tin of punches, sheets that wait
  g.ink('bamboo', 0xc8a468, { age: 0.3 }).box(X, 0.012, -1.15, 1.7, 0.02, 1.5);
  g.at(X, 0.03, -0.62, 0, 1, (g) => {
    g.ink('teak', 0x6a4830, { age: 0.5 }).round([[0.2, 0], [0.18, 0.26], [0, 0.26]], g.close ? 14 : 8); // prettier-ignore
    g.ink('steel', PALE, { age: 0.05 }).round([[0.17, 0.26], [0.165, 0.32], [0.11, 0.39], [0, 0.41]], g.close ? 18 : 9); // prettier-ignore
  });
  g.ink('steel', 0x9a9ea4, { age: 0.3 }).at(X + 0.5, 0.03, -0.7, 0, 1, (g) => g.round([[0.07, 0], [0.07, 0.13], [0.06, 0.13], [0, 0.02]], 9)); // prettier-ignore
  for (let i = 0; i < 5; i++) g.box(X + 0.46 + i * 0.02, 0.05, -0.7 + 0.03 * sin(i * 9), 0.01, 0.2, 0.01);
  for (let i = 0; i < 4; i++) steel(PALE).box(X - 0.62, 0.035 + i * 0.006, -0.85, 0.36 - i * 0.03, 0.004, 0.3, {});
}; // prettier-ignore
const models = (P) => [
  { w: 6.6, d: 12, below: inside(P, 1), above: 'gallery', seed: 11 },
  { w: 6.6, d: 12, below: inside(P, 2), above: 'shutters', base: 'plaster', seed: 12, roof: 0x8a5a40 },
  { w: 7.2, d: 12, below: inside(P, 3), above: 'gallery', base: 'plaster', seed: 14 },
];
/** the ordination hall: roof, walls and gables of silver, aluminium and tin, on every field a disc that was beaten by hand */
function silver(g) {
  const W = ['steel', SILVER, { age: 0.12, glow: 0.8 }];
  hall(g, { style: 'lanna', w: 9, l: 17.6, floor: 0.9, wall: 3.6, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 2.2, cheeks: false, altar: false, base: ['wash', 0xc6cad0], stepMat: 'granite', walls: ['kanok', SILVER, { p: 1, age: 0.12, glow: 1 }], inner: ['steel', 0xa4a8ae, { age: 0.2 }], columns: { r: 0.24, mat: 'steel', colour: PALE, lotus: false }, windows: { w: 0.8, h: 1.7, y: 0.8 }, frame: { skin: 'steel', colour: PALE, door: 'steel', doorColour: 0x8c9299 }, roof: { h: 5.6, laps: 3, front: 2, back: 1, field: 0x8f959c, board: 'steel', gable: 'steel', ground: 0xb8bcc2, chofaHeight: 1.6, comb: 0.5 } }); // prettier-ignore
  if (!g.fine) return g;
  g.ink('steel', PALE, { age: 0.08, glow: 1 }).at(0, 6.0, 9.45, 0, 1, (g) => { disc(g, 0.7); for (const [x, y, q] of [[1.3, -1.15, 0.42], [1.9, -2.15, 0.3], [0.45, -1.3, 0.3]]) for (const s of [-1, 1]) g.at(s * x, y, 0, 0, 1, (g) => disc(g, q)); }); // prettier-ignore
  for (const s of [90, -90])
    g.at(0, 0.9, -1.6, s, 1, (g) => {
      for (let i = 0; i < 4; i++) g.ink(...W).at((i - 1.5) * 3.5 + 1.75, 1.9, 4.24, 0, 1, (g) => disc(g, 0.52));
      g.ink(...W)
        .box(0, 0.1, 4.22, 13.4, 0.16, 0.1)
        .box(0, 3.1, 4.22, 13.4, 0.16, 0.1);
    });
  return g;
}
/** the gate over the mouth of the lane: two posts and a bow of beaten tin with the name of the temple */
function gate(g, P) {
  g.both((g) => g.at(2.7, 0, 0, 0, 1, (g) => {
    g.ink('wash', 0xe8e4da, { age: 0.4 }).box(0, 0, 0, 0.7, 0.5, 0.7);
    g.ink('kanok', SILVER, { p: 1, age: 0.15, glow: 1 }).box(0, 0.5, 0, 0.5, 3.4, 0.5);
    g.ink('steel', PALE, { glow: 0.8 }).box(0, 3.9, 0, 0.64, 0.12, 0.64).round([[0.2, 4.02], [0.3, 4.2], [0.16, 4.42], [0.05, 4.8], [0, 5.1]], g.fine ? 12 : 6); // prettier-ignore
    if (g.fine) for (const z of [-1, 1]) for (const y of [1.3, 2.3, 3.3]) g.at(0, y, z * 0.26, z < 0 ? 180 : 0, 1, (g) => disc(g.ink('steel', PALE, { glow: 1 }), 0.19)); // prettier-ignore
  })); // prettier-ignore
  g.ink('steel', SILVER, { age: 0.1, glow: 0.9 }).box(0, 3.86, 0, 5.0, 0.1, 0.24).box(0, 4.62, 0, 4.6, 0.08, 0.24);
  for (const s of [0, 180]) g.at(0, 3.98, 0, s, 1, (g) => P.sign(g.move(0, 0, 0.04), ['วัดศรีสุพรรณ', 'WAT SI SUPHAN'], 3.6, 0.62, { back: 0x4a5058, ink: 0xf4f6fa, night: 0.8, thick: 0.05 })); // prettier-ignore
  g.ink('kanok', SILVER, { p: 1, glow: 1 }).plate([[-2.3, 4.7], [2.3, 4.7], [1.4, 5.0], [0.5, 5.2], [0, 5.75], [-0.5, 5.2], [-1.4, 5.0]], 0.05, 0.1); // prettier-ignore
}
export function build(P) {
  P.flood(0xe2e8ff, 1.7, 11);
  const MODELS = models(P);
  const row = HOUSES.map(([x, w, k], i) => [x, P.ground(x, front(x)) + 0.02, front(x), 184.5, [w / MODELS[k].w, 1, 1], TONES[i % 5], 0.4 * hash(i, 3)]); // prettier-ignore
  MODELS.forEach((o, k) => P.copies('workshops ' + (k + 1), { near: 90, close: 15, solid: true }, (g) => house(g, o), row.filter((_, i) => HOUSES[i][2] === k))); // prettier-ignore
  P.part('signs', { near: 60 }, (g) => {
    if (!g.fine) return;
    row.forEach(([x, y, z, t], i) => g.at(x, y + (HOUSES[i][2] === 1 ? 2.86 : 2.5), z, t, 1, (g) => P.sign(g.move(0, 0, HOUSES[i][2] === 1 ? 0.26 : 1.18), HOUSES[i][3], 3.2, 0.46, { back: i % 2 ? 0x2c3a44 : 0x3a2418, ink: i % 2 ? 0xe8ecf2 : 0xe8d8b0, night: 0.5, thick: 0.05 }))); // prettier-ignore
  });
  // the pavement before them
  P.part('pavement', { near: 160, solid: false }, (g) => {
    for (const [a, b] of [[-95, -65], [-56, -4]]) P.paving(g, [[a, front(a) - 2.0], [b, front(b) - 2.0], [b, front(b) + 0.3], [a, front(a) + 0.3]], { mat: 'slabs', colour: 0xb8b0a2, ink: { age: 0.5 }, lift: 0.12, kerb: 0.12 }); // prettier-ignore
  });
  P.part('gate of the lane', { near: 140, close: 16 }, (g) => g.at(-60.9, P.ground(-60.9, 13), 13, 188, 1, (g) => gate(g, P)));
  // ---- the hall ----
  const [hx, hz, ht] = HALL, Y = P.ground(hx, hz); // prettier-ignore
  P.part('silver hall', { near: 200, close: 20 }, (g) => g.at(hx, Y + 0.02, hz, ht, 1, silver));
  P.part('court', { near: 120, solid: false }, (g) => P.paving(g, COURT, { mat: 'slabs', colour: 0xc4c0b8, ink: { age: 0.35 }, lift: 0.05 })); // prettier-ignore
  // ---- the board that says when the market is, on the other pavement, in the view of whoever arrives ----
  P.part('board', { near: 60, close: 10 }, (g) => g.at(-54.0, P.ground(-54, -0.3), -0.3, 212, 0.75, (g) => {
    g.ink('teak', 0x4a3020, { age: 0.4 }).both((g) => g.box(1.06, 0, 0, 0.1, 2.15, 0.1)).box(0, 2.1, 0, 2.5, 0.08, 0.3);
    P.sign(g.move(0, 0.85, 0.02), ['ถนนคนเดินวัวลาย', 'SATURDAY MARKET', 'ทุกวันเสาร์ from 16:00'], 1.98, 1.16, { back: 0x24303a, ink: 0xf0ece0, night: 0.6 });
  })); // prettier-ignore
  // ---- lamps, pots, benches ----
  const posts = [-88, -72, -47.6, -33.4, -19, -5].map((x) => [x, P.ground(x, front(x) - 1.7) + 0.12, front(x) - 1.7]);
  P.copies('lamp posts', { near: 80, close: 10, solid: true }, (g) => lampPost(g, 3.4, { style: 'lantern', colour: 0x2a2e32 }), posts); // prettier-ignore
  posts.forEach(([x, y, z]) => P.lamp(x, y + 3.3, z, 0.5, 0xffdcb0));
  row.forEach(([x, y, z]) => P.lamp(x, y + 2.6, z + 1.4, 0.45, 0xffd09a));
  for (const [x, z] of [[-57.5, 38], [-54.5, 62], [-54, 84], [-60, 112]]) P.lamp(x, P.ground(x, z) + 3.4, z, 0.4, 0xffdcb0); // prettier-ignore
  // the hall stands in a cool light of its own
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]]) { const t = (ht * PI) / 180, lx = a * 6.4, lz = b * 7 + (a ? 0 : 11.5); P.lamp(hx + lx * cos(t) + lz * sin(t), Y + 2.6, hz - lx * sin(t) + lz * cos(t), 0.75, 0xdfe8ff, { spark: false }); } // prettier-ignore
  const pots = []; // prettier-ignore
  row.forEach(([x, y, z], i) => { for (const s of [-1, 1]) if (hash(i, s + 5) < 0.75) pots.push([x + s * 2.7, y + 0.12, z - 0.5, hash(i, s) * 360, 0.7 + 0.4 * hash(i, s + 9)]); }); // prettier-ignore
  P.copies('plants', { near: 45, close: 9 }, plant, pots);
  const seats = [row[1], row[5], row[8]].map(([x, y, z]) => [x + 1.5, y + 0.14, z - 0.65, 184.5]);
  P.copies('benches', { near: 45, close: 9, solid: true }, bench, seats);
  P.seat([[seats[1][0], seats[1][1] + 0.44, seats[1][2], 184.5]], { hours: [9, 21] });
  life(P, row);
}
const LINES = [
  [{ th: 'ค่อย ๆ ตอก เงินมันจำทุกรอย', en: 'Tap gently. Silver remembers every blow.', mood: 'glad' }],
  [{ th: 'ในขันมีชันนะ มันช่วยรับแรงค้อน', en: 'The bowl is full of resin. It takes the force of the hammer.', mood: 'glad' }],
  [{ th: 'โบสถ์เงินอยู่ท้ายซอยนี้ ช่างแถวนี้ช่วยกันทำ', en: 'The silver hall is down this lane. The smiths of this street made it together.', mood: 'glad' }],
]; // prettier-ignore
function life(P, row) {
  P.walk([[-94, 11.4], [-66, 9.2]], { width: 1, perMetre: 0.05, hours: [7, 21] }); // prettier-ignore
  P.walk([[-55, 8.2], [-5, 4.4]], { width: 1, perMetre: 0.06, hours: [7, 21] }); // prettier-ignore
  P.walk([[-60, 10], [-56.5, 46], [-53, 74]], { width: 1.6, perMetre: 0.05, hours: [7, 20] }); // prettier-ignore
  P.crowd(-44, 121.5, 4, 1.6, { turn: 80, hours: [8, 20], snap: { share: 0.5 } });
  // smiths at their blocks: every second house by day, two of them into the evening
  const at = [4, 3, 6, 9, 1]; // prettier-ignore
  guests(P, [-50, 8], [8, 21], (folk, say) =>
    at.forEach((i, n) => {
      const [x, y, z, t] = row[i],
        a = (t * PI) / 180,
        lx = spot(HOUSES[i][2], HOUSES[i][1]),
        lz = -1.12; // on the mat, in the frame of the house
      say({ ...country(P, x + lx * cos(a) + lz * sin(a), y + 0.19, z - lx * sin(a) + lz * cos(a), t), id: 'wua-lai smith ' + n, role: 'walker', act: 'hammer', dry: true, same: true, star: 8, wear: { foot: 'bare', hat: 0, gear: 0 }, lines: LINES[n % 3] }); // prettier-ignore
    }),
  );
  P.sound('birds', -30, 6, 60, { r: 60, gain: 0.5 });
  P.sound('bell', HALL[0], 5, HALL[1], { r: 40, gain: 0.3, every: 50 });
  P.point({ id: 'wua-lai', name: 'The smiths of Wua Lai', local: 'ช่างเงินวัวลาย', x: -51.6, z: 8.4, r: 4, kind: 'view', about: 'A bowl is filled with resin, turned over and beaten from outside; then the resin is melted out and the pattern pushed up from within. A good one takes weeks.' }); // prettier-ignore
  P.point({ id: 'silver-hall', name: 'The Silver Hall', local: 'อุโบสถเงิน วัดศรีสุพรรณ', x: HALL[0] - 14, z: HALL[1] + 3, r: 6, kind: 'shrine', about: 'The smiths of the quarter clad this ordination hall with silver, aluminium and tin early in this century. By the custom of the north only men go inside; the walls are meant to be read from without.' }); // prettier-ignore
}
