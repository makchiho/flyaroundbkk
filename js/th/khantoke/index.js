// A hall for khantoke dinners south of the old town of Chiang Mai: guests sit on mats round low trays of red lacquer, and on the stage the dances
// of the north follow one another (dance.js), each in its own dress. The garden it stands in is free in the open map; the hall is made up.
import { country, guests } from '../andaman-life.js';
import { lantern, pot } from '../kit/parts.js';
import { caneLantern, hedge, parasol } from '../lanna/index.js';
import { roof } from '../kit/roof.js';
import { COPY } from '../kit/mats.js';
import { place } from './place.js';
import { STAGE, WAY } from './stage.js';
export { place };
const { PI, sin, cos, abs } = Math;
const FL = 0.35, // the floor of the hall
  HALL = { x0: -13, x1: 15.4, z: 8.4 }, // from, to, half its width
  COLS = [-12.2, -7.8, -3.6, 0.6, 5, 9.4, 14.6],
  // trays on the mats before the stage, three guests round each
  MATS = [[3.5, -1.75], [3.5, 1.75], [2.4, -4.3], [2.4, 4.3], [0.4, -1.75], [0.4, 1.75]], // prettier-ignore
  // behind them platforms to sit on, with a low table before each
  ROWS = [-2.5, -6, -9.6],
  EVENING = [18, 21.7],
  SHOW = [9.5, 21.7]; // by day they rehearse
const SEATS = ROWS.flatMap((x) => [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => [x, FL + 0.44, s * (1.75 + i * 0.84), 90 + 6 * sin(x * 3 + i * 5 + s)]))); // prettier-ignore
const TRAYS = [...MATS.map(([x, z], i) => [x, FL + 0.03, z, i * 57]), ...ROWS.flatMap((x, k) => [-1, 1].flatMap((s) => [2.2, 4.0, 5.9].map((z, i) => [x + 0.78, FL + 0.31, s * z, i * 71 + k * 40, 0.92])))]; // prettier-ignore
const RICE = TRAYS.map(([x, y, z], i) => [x + 0.44 * cos(i * 2.1 + 0.6), y, z + 0.44 * sin(i * 2.1 + 0.6), i * 40, i < 6 ? 1 : 0.9]); // prettier-ignore
const CANES = [[-23.4, -0.2], [-23.4, 4.6], [-19.6, -2.4], [-19, 3.4], [-15.4, -2.6], [-15.4, 2.6]]; // prettier-ignore

export function build(P) {
  P.flood(0xffc88a, 0.95, 8, 2.4);
  P.part('ground', { near: 160, solid: false, cast: false }, (g) => {
    P.paving(g, [[-26, -2.6], [-15.4, -9], [15.8, -9.4], [15.8, 9.4], [-15.4, 9.4], [-26, 7.2]], { mat: 'lawn', colour: 0x5a6c32, lift: 0.035 }); // prettier-ignore
    P.path(g, [[-27.5, 2.4], [-21, 1.6], [-13.4, 0]], 2.6, { mat: 'bricks', colour: 0xa4624a, lift: 0.055, smooth: 5, step: 1.4 }); // prettier-ignore
  });
  P.part('hall', { near: 200, close: 36 }, hall);
  P.roof((HALL.x0 + HALL.x1) / 2, 0, 90, HALL.z * 2, HALL.x1 - HALL.x0, 3.4, 'tile');
  P.part('stage', { near: 90, close: 22 }, stage);
  P.part('seats', { near: 60, close: 16 }, seats);
  const trays = P.copies('khantoke', { near: 26, close: 7, far: 120 }, khantoke, TRAYS);
  const baskets = P.copies('rice', { near: 20, close: 5, far: 60 }, rice, RICE); // prettier-ignore
  served(P, [[trays, TRAYS], [baskets, RICE]]); // prettier-ignore
  const pads = [...MATS.flatMap(([x, z], i) => [[x - 1.35, FL + 0.03, z, 90 + 8 * sin(i), 1, [0x8a1a2c, 0x2a4a7a][i % 2]]]), ...SEATS.filter((_, i) => i % 2).map(([x, y, z], i) => [x - 0.75, y - 0.02, z, 90 + 12 * sin(i * 3), 1, [0x8a1a2c, 0x1f6a4a, 0x2a4a7a, 0xc07a1c][i % 4]])]; // prettier-ignore
  P.copies('cushions', { near: 24, close: 7, far: 90 }, cushion, pads);
  banners(P);
  lights(P);
  garden(P);
  P.part('music', { near: 40, close: 12 }, music);
  life(P);
  P.sound('northern band', 8.6, FL + 1, -6, { r: 45, gain: 1.2 });
  P.point({ id: 'khantoke', name: 'A khantoke dinner', local: 'ขันโตกดินเนอร์', x: -16, z: 0, r: 5, kind: 'food', about: 'Sit down on the mat, wash your fingers, roll a little ball of sticky rice and dip it. The dances follow one another all evening: fingernails, swords, candles, drums, silk, and at the end a round dance. By day they rehearse, in full dress.' }); // prettier-ignore
}

// The trays are carried in one by one before the guests come, and out again after them
function served(P, sets) {
  const out = sets.map(([, rows]) => rows.map(() => true));
  P.tick((dt, eye, time, hour) =>
    sets.forEach(([set, rows], k) =>
      rows.forEach((r, i) => {
        const late = (i * 0.618) % 1,
          on = hour > EVENING[0] - 0.5 + late * 0.5 && hour < EVENING[1] + late * 0.4;
        if (on === out[k][i]) return;
        out[k][i] = on;
        set.set(i, on ? r : [r[0], r[1] - 60, r[2], r[3], 0.001, r[5]]);
      }),
    ),
  );
}
// ---- the hall: open on both sides, teak columns with gold on red lacquer, a roof of shingles in two laps ----
function hall(g) {
  const { x0, x1, z } = HALL,
    l = x1 - x0,
    mid = (x0 + x1) / 2;
  g.ink('bricks', 0x8a5440, { age: 0.5 }).box(mid, 0, 0, l + 0.5, FL - 0.06, z * 2 + 0.2);
  g.ink('teak', 0x8a5c38, { age: 0.25 }).box(mid, FL - 0.06, 0, l + 0.4, 0.06, z * 2 + 0.1);
  g.ink('bricks', 0x8a5440, { age: 0.5 }).box(x0 - 0.65, 0, 0, 0.8, FL * 0.5, 4.4);
  for (const x of COLS)
    for (const s of [-1, 1]) {
      post(g, x, s * 4.95 + (x > 5 && x < 14 ? s * 0.25 : 0), 5.05);
      post(g, x, s * 7.9, 3.42);
      if (g.fine) g.ink('teak', 0x4e3020, { age: 0.3 }).beam([x, 3.35, s * 4.95], [x, 3.35, s * 8.7], 0.12, 0.2); // prettier-ignore
    }
  g.ink('teak', 0x4e3020, { age: 0.3 });
  for (const s of [-1, 1]) g.beam([x0 - 0.4, 3.5, s * 7.9], [x1 + 0.4, 3.5, s * 7.9], 0.16, 0.22).beam([x0 - 0.4, 5.1, s * 4.95], [x1 + 0.4, 5.1, s * 4.95], 0.18, 0.26); // prettier-ignore
  if (g.fine) for (const x of COLS) g.beam([x, 5.32, -5.2], [x, 5.32, 5.2], 0.16, 0.24).beam([x, 5.4, 0], [x, 8.1, 0], 0.13, 0.13); // prettier-ignore
  g.at(mid, 0, 0, 90, 1, (g) => {
    roof(g, { style: 'plain', mat: 'shingle', field: 0x7a5a44, laps: 2, w: z * 2 + 1.6, l: l + 1.8, y: 3.35, h: 5.1, board: 'teak', boardHeight: 0.26, gable: 'carving', ground: 0x5e3a22, soffit: 'teak', soffitColour: 0x6a4630, age: 0.45 }); // prettier-ignore
    // crossed horns over both gables, as houses of the north have them
    for (const s of [-1, 1]) kalae(g, 0, 8.3, (s * (l + 1.8)) / 2, 1.5);
  });
  // a carved frieze under the front gable
  g.ink('lattice', 0x7a4a28, { age: 0.25 });
  for (const s of [-1, 1]) g.box(x0 + 0.8, 2.96, s * 6.4, 0.07, 0.42, 2.8);
  g.box(x0 + 0.8, 4.4, 0, 0.07, 0.6, 9.7);
  // a low rail along the sides
  if (g.fine)
    for (const s of [-1, 1])
      for (let i = 0; i + 1 < COLS.length; i++) {
        g.ink('teak', 0x6a4028, { age: 0.35 }).beam([COLS[i], FL + 0.72, s * 7.9], [COLS[i + 1], FL + 0.72, s * 7.9], 0.1, 0.08);
        g.ink('lattice', 0x8a5a34, { age: 0.3 }).box((COLS[i] + COLS[i + 1]) / 2, FL + 0.12, s * 7.9, COLS[i + 1] - COLS[i] - 0.3, 0.56, 0.035); // prettier-ignore
      }
}
function post(g, x, z, h) {
  g.at(x, FL, z, 0, 1, (g) => {
    g.ink('teak', 0x5a3422, { age: 0.2 }).round([[0.17, 0], [0.15, h - FL]], g.sides(16, 6)); // prettier-ignore
    if (!g.fine) return;
    g.ink('concrete', 0x9a8c78, { age: 0.4 }).round([[0.27, 0], [0.27, 0.12], [0.2, 0.18]], 16); // prettier-ignore
    g.ink('stencil', 0x7a1610, { glow: 0.5, age: 0.1 }).round([[0.172, 0.9], [0.168, 2.1]], 16); // prettier-ignore
    g.ink('gold', undefined, { glow: 0.5, age: 0.15 });
    for (const y of [0.86, 2.1]) g.round([[0.17, y], [0.186, y + 0.02], [0.186, y + 0.05], [0.17, y + 0.07]], 16); // prettier-ignore
  });
}
/** two boards that cross over a gable and end in curls; the ridge runs along z */
function kalae(g, x, y, z, h) {
  g.push().solid(false).ink('carving', 0x6a4228, { age: 0.3 }).move(x, y, z);
  const board = [[-0.42, -0.5], [-0.26, -0.56], [0.2, 0.1], [0.46, h * 0.5], [0.62, h * 0.82], [0.56, h], [0.44, h * 0.8], [0.3, h * 0.56], [0.06, 0.16]]; // prettier-ignore
  g.both((g, s = 1) => g.plate(board, s * 0.035, 0.06, { back: true }));
  g.pop();
}
// ---- the stage ----
const CURTAIN = Array.from({ length: 14 }, (_, i) => [cos((i / 14) * 2 * PI) * (i % 2 ? 0.1 : 0.07), sin((i / 14) * 2 * PI) * (i % 2 ? 0.17 : 0.12)]); // prettier-ignore
function stage(g) {
  const { x0, x1, z, y } = STAGE;
  // one floor from its edge to behind the wall: a gap under the way out would be a sill to everybody's feet
  const back = 15.15;
  g.ink('teak', 0x9a6a40, { age: 0.12 }).box((x0 + back) / 2, FL, 0, back - x0, y - FL, z * 2);
  // red lacquer and gold leaf along its edge
  g.ink('stencil', 0x7a1610, { glow: 0.6, age: 0.1 }).box(x0 - 0.02, FL + 0.03, 0, 0.05, y - FL - 0.08, z * 2 - 0.1);
  g.ink('gold', undefined, { glow: 0.6, age: 0.15 }).box(x0 - 0.02, y - 0.05, 0, 0.08, 0.05, z * 2 + 0.06).box(x0 - 0.02, FL, 0, 0.08, 0.04, z * 2 + 0.06); // prettier-ignore
  for (const s of [-1, 1]) g.ink('teak', 0x7a5030, { age: 0.2 }).box(x0 + 0.5, FL, s * (z + 0.2), 0.8, 0.22, 0.5); // a step at either side
  // ---- the wall behind it: the front of a teak house, with a way out at either side ----
  const { x: W, wide, at } = WAY;
  const wall = (z0, z1, y0, y1, mat, c, o = {}) => g.ink(mat, c, { age: 0.2, ...o }).box(W, y0, (z0 + z1) / 2, 0.1, y1 - y0, z1 - z0); // prettier-ignore
  wall(-at + wide / 2, at - wide / 2, y, 4.0, 'teak', 0x6a4028);
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-6.2, -at - wide / 2] : [at + wide / 2, 6.2];
    wall(a, b, FL, 3.3, 'teak', 0x6a4028);
    wall(s * at - wide / 2, s * at + wide / 2, 2.95, 3.7, 'lattice', 0x8a5a34);
    // curtains drawn back to either side of the way out
    if (g.fine)
      for (const k of [-1, 1])
        g.at(W, y, s * at + k * (wide / 2 - 0.09), 0, 1, (g) => g.solid(false).ink('cloth', 0x8a1420, { age: 0.05 }).loft([[1, 0], [0.8, 0.8], [0.5, 1.05], [0.85, 1.4], [1.1, 2.15]], CURTAIN)); // prettier-ignore
  }
  g.push()
    .move(W - 0.06, 0, 0)
    .turn(-90);
  // the middle: a panel of gold on dark red under a small gable
  g.ink('door', 0x5a120e, { glow: 0.8, age: 0.1 }).box(0, y + 0.35, 0, 3.4, 2.35, 0.08);
  g.ink('gold', undefined, { glow: 0.8, age: 0.12 });
  for (const s of [-1, 1]) g.box(s * 1.74, y, 0.04, 0.1, 2.8, 0.12);
  g.box(0, y + 2.72, 0.04, 3.7, 0.12, 0.14).box(0, y + 0.24, 0.04, 3.6, 0.1, 0.12);
  g.ink('gable', 0x6a1610, { glow: 0.8, age: 0.1 }).plate([[-2.25, y + 2.84], [2.25, y + 2.84], [0, y + 4.5]], 0.02, 0.08); // prettier-ignore
  g.ink('gold', undefined, { glow: 0.8, age: 0.12 });
  for (const s of [-1, 1]) g.beam([s * 2.5, y + 2.72, 0.08], [0, y + 4.62, 0.08], 0.09, 0.16);
  if (g.fine) kalae(g, 0, y + 4.5, 0.1, 0.8);
  g.pop();
  // behind the wall the dancers wait for their turn
  g.ink('teak', 0x6a4028, { age: 0.35 }).box(HALL.x1 - 0.1, FL, 0, 0.08, 3.0, 15.8);
  // tiered parasols of gilt, flowers and brass before it
  for (const s of [-1, 1]) {
    g.at(x1 - 0.45, y, s * 2.25, 0, 1, (g) => parasol(g, 2.3, 0.42));
    if (g.fine)
      g.at(x1 - 0.5, y, s * 4.3, 0, 1, (g) => {
        g.ink('bronze', 0xb08a3a, { age: 0.15 }).round([[0.16, 0], [0.12, 0.05], [0.24, 0.3], [0.2, 0.44], [0.26, 0.52]], 16); // prettier-ignore
        g.solid(false).ink('leaf', 0x3f6a30).ball(0, 0.62, 0, 0.3, 0.2, 0.3, 10);
        for (let i = 0; i < 22; i++) g.ink('cloth', [0xf0e8f0, 0xb84a9a, 0xf2c23a][i % 3]).ball(0.27 * cos(i * 2.4) * (1 - i / 40), 0.62 + i * 0.012, 0.27 * sin(i * 2.4) * (1 - i / 40), 0.055, 0.045, 0.055, 6); // prettier-ignore
      });
  }
}
// ---- mats, platforms and tables ----
function seats(g) {
  MATS.forEach(([x, z], i) => {
    g.ink('bamboo', [0xc8b070, 0xb89a58][i % 2], { age: 0.15 }).box(x - 0.15, FL, z, 2.5, 0.015, 2.3);
    g.ink('cloth', 0x8a1a2c, { age: 0.1 });
    for (const s of [-1, 1]) g.box(x - 0.15, FL, z + s * 1.13, 2.5, 0.019, 0.07);
  });
  for (const x of ROWS)
    for (const s of [-1, 1]) {
      g.ink('teak', 0x7a5030, { age: 0.25 }).box(x - 0.75, FL, s * 4.3, 1.66, 0.42, 6.0);
      g.ink('bamboo', 0xc0a868, { age: 0.15 }).box(x - 0.75, FL + 0.42, s * 4.3, 1.5, 0.018, 5.9);
      // the low table with a runner of woven cloth
      g.ink('teak', 0x5a3422, { age: 0.15 }).box(x + 0.78, FL + 0.25, s * 4.3, 0.74, 0.05, 5.7, { under: true });
      for (const z of [1.7, 3.4, 5.2, 6.9]) g.box(x + 0.78, FL, s * z, 0.6, 0.25, 0.08);
      g.ink('cloth', 0xe8dcc0, { age: 0.05 }).box(x + 0.78, FL + 0.3, s * 4.3, 0.34, 0.006, 5.74);
      if (g.fine) { g.ink('cloth', 0x8a1a2c); for (const e of [-0.14, 0.14]) g.box(x + 0.78 + e, FL + 0.301, s * 4.3, 0.02, 0.007, 5.74); } // prettier-ignore
    }
}
/** the tray: red lacquer on a turned foot, five bowls and a dish round the dip */
function khantoke(g) {
  g.solid(false).ink('lacquer', 0x9a1c12, { age: 0.05 });
  const n = g.sides(28, 12);
  g.round([[0.22, 0], [0.23, 0.025], [0.2, 0.04]], n).round([[0.33, 0.2], [0.36, 0.215], [0.365, 0.25], [0.345, 0.25], [0.335, 0.225], [0, 0.225]], n); // prettier-ignore
  if (!g.fine) return void g.round([[0.13, 0.03], [0.16, 0.2]], 8).ink('plain', 0xb07a3a).round([[0.24, 0.24], [0, 0.26]], 10); // prettier-ignore
  for (let i = 0; i < 6; i++) g.at(0.17 * cos(i * 1.047), 0.03, 0.17 * sin(i * 1.047), 0, 1, (g) => g.round([[0.016, 0], [0.026, 0.05], [0.014, 0.085], [0.026, 0.13], [0.018, 0.18]], g.close ? 8 : 5)); // prettier-ignore
  g.ink('gold', undefined, { age: 0.1 }).round([[0.366, 0.228], [0.3675, 0.234], [0.366, 0.24]], n); // prettier-ignore
  const FOOD = [[0x9a3a18, 1], [0x5a2a14, 1], [0x6a8a3a, 2], [0xc8923a, 3], [0x7a9a3a, 1], [0xd8b060, 3]]; // prettier-ignore
  const bowl = (r, c, kind) => {
    g.ink('china', 0xe8e2d2, { age: 0 }).round([[r * 0.5, 0], [r, r * 0.55], [r * 0.94, r * 0.55], [r * 0.8, r * 0.36]], g.close ? 16 : 9); // prettier-ignore
    g.ink('plain', c, { age: 0 }).round([[r * 0.86, r * 0.4], [r * 0.4, r * 0.5], [0, r * 0.52]], g.close ? 14 : 8); // prettier-ignore
    if (!g.close) return;
    if (kind === 1) for (let k = 0; k < 7; k++) g.ink('plain', [0xb8562a, 0x3f7a2a, 0xe8d8a0][k % 3]).ball(r * 0.5 * cos(k * 2.4), r * 0.52, r * 0.5 * sin(k * 2.4), r * 0.18, r * 0.12, r * 0.16, 6); // prettier-ignore
    if (kind === 2) for (let k = 0; k < 7; k++) g.ink('leaf', [0x6fa03a, 0xd8e0b0][k % 2]).box(r * 0.45 * cos(k * 0.9), r * 0.45, r * 0.45 * sin(k * 0.9), 0.05, 0.03, 0.018); // prettier-ignore
    if (kind === 3) for (let k = 0; k < 9; k++) g.ink('plain', [0xd8a050, 0xe8c078][k % 2]).ball(r * 0.55 * cos(k * 2.4) * (1 - k / 20), r * (0.5 + k * 0.045), r * 0.55 * sin(k * 2.4) * (1 - k / 20), r * 0.24, r * 0.1, r * 0.17, 6); // prettier-ignore
  };
  FOOD.forEach(([c, k], i) => g.at(0.225 * cos(i * 1.047 + 0.4), 0.226, 0.225 * sin(i * 1.047 + 0.4), i * 50, 1, () => bowl(0.088, c, k))); // prettier-ignore
  g.at(0, 0.226, 0, 0, 1, () => bowl(0.07, 0x5a7a2a, 1));
}
/** sticky rice in its woven basket, the lid beside it */
function rice(g) {
  g.solid(false).ink('bamboo', 0xc09a58, { age: 0.1 });
  g.round([[0.062, 0], [0.072, 0.03], [0.07, 0.12], [0.064, 0.12], [0.064, 0.09]], g.sides(14, 7)); // prettier-ignore
  g.ink('plain', 0xf2eee2, { age: 0 }).round([[0.064, 0.09], [0.04, 0.115], [0, 0.122]], g.sides(12, 6)); // prettier-ignore
  if (g.fine) g.ink('bamboo', 0xb08a4a, { age: 0.1 }).at(0.13, 0.0, 0.05, 0, 1, (g) => g.round([[0.076, 0], [0.076, 0.05], [0.05, 0.062], [0, 0.064]], 14)); // prettier-ignore
}
/** a three-cornered cushion to lean on, striped ends; its back towards -z */
function cushion(g) {
  g.solid(false).ink('cloth', COPY, { age: 0.05 });
  const T = [[-0.17, 0], [0.17, 0], [0, 0.3]]; // prettier-ignore
  g.at(0, 0, 0, 90, 1, (g) => {
    g.plate(T, 0.25, 0.5, { back: true });
    if (!g.fine) return;
    g.ink('cloth', 0xe8b84a, { age: 0.05 });
    for (const z of [-0.253, 0.253]) for (let i = 1; i < 4; i++) g.box(0, i * 0.07, z, 0.32 * (1 - (i * 0.07) / 0.3), 0.014, 0.004); // prettier-ignore
    for (const z of [-0.12, 0, 0.12]) for (const s of [-1, 1]) g.beam([s * 0.172, 0.004, z], [s * 0.004, 0.303, z], 0.02, 0.006); // prettier-ignore
  });
}
// ---- long woven banners, as they hang in the halls of the north ----
function banners(P) {
  const rows = [];
  COLS.slice(0, 6).forEach((x, i) => [-1, 1].forEach((s) => rows.push([x + (i ? 0.35 : 0.9), 5.0, s * 3.7, 90, 1, [0xf0e4c8, 0xc23a2a, 0xe0a030, 0x2c7a5a, 0xd8648a, 0x34508a][(i + (s > 0 ? 3 : 0)) % 6]]))); // prettier-ignore
  P.copies('banners', { near: 40, close: 12, far: 140 }, (g) => {
    g.solid(false).ink('teak', 0x5a3422).box(0, -0.02, 0, 0.4, 0.03, 0.03);
    for (let i = 0; i < 5; i++) {
      const y = -0.05 - i * 0.44;
      g.ink('cloth', COPY, { age: 0.05 }).box(0, y - 0.4, 0, 0.3, 0.4, 0.01);
      if (!g.fine) continue;
      g.ink('bamboo', 0xa88c50).box(0, y - 0.43, 0, 0.36, 0.018, 0.018);
      g.ink('cloth', i % 2 ? 0xf6ecd0 : 0x7a1a24, { age: 0.05 }).box(0, y - 0.24, 0, 0.302, 0.05, 0.014).box(0, y - 0.32, 0, 0.302, 0.015, 0.014).box(0, y - 0.14, 0, 0.302, 0.015, 0.014); // prettier-ignore
      for (const s of [-1, 1]) g.ink('cloth', 0xe0a030).box(s * 0.18, y - 0.56, 0, 0.02, 0.13, 0.02);
    }
    if (g.fine) for (let k = 0; k < 9; k++) g.ink('cloth', COPY).box(-0.13 + k * 0.0325, -2.5, 0, 0.012, 0.28, 0.012);
  }, rows); // prettier-ignore
}
function lights(P) {
  const rows = [];
  for (const [k, z] of [-6.5, -2.4, 2.4, 6.5].entries())
    for (let i = 0; i < 8; i++) {
      const x = -11 + i * 2.15 + (k % 2) * 1.05;
      if (x < 5.4) rows.push([x, abs(z) > 5 ? 3.3 : 4.25 - 0.35 * (i % 2), z, i * 40, 1, [0xf4e0b0, 0xe87a4a, 0xf0c050, 0xf4e0b0][(i + k) % 4]]); // prettier-ignore
    }
  P.copies('lanterns', { near: 36, close: 10, far: 260 }, (g) => {
    lantern(g, 0.44, COPY);
    if (g.fine) g.push().solid(false).ink('plain', 0x2a2622).tube([[0, 0, 0, 0.005], [0, 1.1, 0, 0.005]], 3).pop(); // prettier-ignore
  }, rows); // prettier-ignore
  for (const x of [-10, -5.6, -1.2, 3.2]) for (const s of [-1, 1]) P.lamp(x, 3.4, s * 3.4, 0.24, 0xffc480, { spark: false });
  // warm light on the stage, from under the beam before it
  for (const z of [-2.6, 0, 2.6]) P.lamp(6.6, 4.3, z, 0.19, 0xffd8a4, { spark: false });
  P.lamp(11.4, 4.0, 0, 0.2, 0xffc890, { spark: false });
  P.lamp(8.6, 3.0, -6.4, 0.18, 0xffc480, { spark: false });
  P.part('spots', { near: 40, close: 14 }, (g) => {
    if (!g.fine) return;
    for (const z of [-3.4, -1.7, 0, 1.7, 3.4])
      g.at(5, 5.0, z, 90, 1, (g) => {
        g.solid(false).tilt(-40).ink('metal', 0x1c1c1e).round([[0.06, -0.12], [0.075, -0.1], [0.085, 0.12]], 10); // prettier-ignore
        g.ink('lamp', 0xffe2b4).round([[0.08, 0.11], [0, 0.112]], 10); // prettier-ignore
      });
  });
}
function garden(P) {
  P.part('gate', { near: 120, close: 26 }, (g) =>
    g.at(-24.6, 0, 2.1, -86, 1, (g) => {
      g.both((g) => {
        g.ink('teak', 0x5a3422, { age: 0.35 }).box(2.1, 0, 0, 0.24, 3.0, 0.24);
        g.ink('bricks', 0x9a5a44, { age: 0.5 }).box(2.1, 0, 0, 0.56, 0.5, 0.56);
      });
      g.ink('teak', 0x5a3422, { age: 0.35 }).box(0, 2.9, 0, 5.2, 0.2, 0.26, { under: true });
      P.sign(g.push().move(0, 2.14, 0.1), ['ขันโตกดินเนอร์', 'KHANTOKE DINNER'], 3.7, 0.66, { back: 0x5a1610, ink: 0xf6dc9a }); // prettier-ignore
      g.pop();
      P.sign(g.push().turn(180).move(0, 2.14, 0.1), ['ขอบคุณเจ้า', 'THANK YOU, COME AGAIN'], 3.7, 0.66, { back: 0x5a1610, ink: 0xf6dc9a }); // prettier-ignore
      g.pop();
      g.at(0, 0, 0, 90, 1, (g) => roof(g, { style: 'plain', mat: 'shingle', field: 0x7a5a44, w: 1.9, l: 5.6, y: 3.0, h: 0.95, board: 'teak', gable: 'teak', ground: 0x5e3a22, soffit: 'teak', age: 0.45 })); // prettier-ignore
      for (const s of [-1, 1]) kalae(g.push().turn(90), 0, 3.95, s * 2.8, 0.7), g.pop(); // prettier-ignore
    }),
  );
  P.part('canes', { near: 60, close: 14 }, (g) => CANES.forEach(([x, z], i) => g.at(x, 0.05, z, i % 2 ? 180 : 0, 1, (g) => caneLantern(g, 1.5, 0.36, 0xf6dca4)))); // prettier-ignore
  for (const [x, z] of CANES) P.lamp(x, 1.4, z, 0.26, 0xffc27a, { spark: false });
  P.part('hedges', { near: 70 }, (g) => {
    hedge(g, [[-25.4, -2.0], [-15.8, -8.6], [15.6, -9.2]], 0.6, 0.9, 0x47682c, 0.3); // prettier-ignore
    hedge(g, [[-25.4, 6.6], [-15.8, 9.1], [15.6, 9.2]], 0.6, 0.9, 0x47682c, 0.3); // prettier-ignore
  });
  P.part('pots', { near: 60 }, (g) => { for (const [i, [x, z]] of [[-14.2, -2.8], [-14.2, 2.8], [-22.8, 5.6], [-22.4, -1.4], [-14, -6.6], [-14, 6.6]].entries()) g.at(x, 0.05, z, i * 70, 1, (g) => pot(g, 0.7, [0xc85a7a, 0xe0a83a, 0xe8e0d8][i % 3])); }); // prettier-ignore
  for (const [k, x, z, h] of [['frangipani', -18.4, -5.2, 4.6], ['frangipani', -19, 6.2, 4.2], ['banana', -16.6, 7.6, 3.6], ['trumpet', -21.8, -3.0, 6]]) P.tree(k, x, z, h); // prettier-ignore
}
// ---- the band's corner: bars in a boat of wood, a tall drum, a small one ----
function music(g) {
  g.ink('teak', 0x7a5030, { age: 0.2 }).box(9, FL, -6.35, 5, 0.24, 2.1);
  g.ink('bamboo', 0xc0a868, { age: 0.1 }).box(9, FL + 0.24, -6.35, 4.9, 0.015, 2.0);
  const y = FL + 0.255;
  g.at(9, y, -5.95, 0, 1, (g) => {
    g.solid(false).ink('teak', 0x6a2a18, { age: 0.1 }).box(0, 0, 0, 0.16, 0.12, 0.16);
    const L = (x) => 0.18 + 0.3 * x * x;
    for (let i = 0; i < 10; i++) { const a = -0.55 + i * 0.11; for (const s of [-1, 1]) g.beam([a, L(a) - 0.05, s * 0.14], [a + 0.11, L(a + 0.11) - 0.05, s * 0.14], 0.02, 0.12); } // prettier-ignore
    g.ink('bamboo', 0xb07a3a, { age: 0.05 });
    for (let i = 0; i < 17; i++) { const a = -0.52 + i * 0.065; g.box(a, L(a) + 0.02, 0, 0.054, 0.018, 0.36 - i * 0.006); } // prettier-ignore
  });
  g.at(10.75, y, -5.95, 0, 1, (g) => {
    g.solid(false).ink('lacquer', 0x7a1c14).round([[0.13, 0], [0.16, 0.12], [0.17, 0.3], [0.15, 0.4]], 16); // prettier-ignore
    g.ink('cloth', 0xe8dcc0).round([[0.15, 0.4], [0, 0.405]], 16).ink('gold').round([[0.153, 0.37], [0.158, 0.385], [0.153, 0.4]], 16); // prettier-ignore
  });
}
// ---- who is there ----
const TAKEN = SEATS.filter((_, i) => (i * 7) % 10 > 1);
/** one walks round trays and guests, not through them, for as long as they are there */
function settled(P) {
  let solid = null, on = false; // prettier-ignore
  const name = P.id + ':guests';
  P.here(() => {
    if (P.rough || typeof document === 'undefined' || !document.baseURI) return;
    import('../../play/solid.js').then((m) => (solid = m)).catch(() => {});
    const watch = setInterval(() => P.state === 'gone' && (clearInterval(watch), solid?.remove(name)), 1000);
  });
  const posts = [
    ...TRAYS.flatMap(([x, y, z]) => [x, z, 0.4, y - 0.02, y + 0.34]),
    ...TAKEN.flatMap(([x, y, z]) => [x, z, 0.26, y - 0.44, y + 0.85]),
    ...MATS.slice(0, 4).flatMap(([x, z], i) => [[x - 0.82, z], [x - 0.05, z - 0.86], ...(i === 1 ? [] : [[x - 0.05, z + 0.86]])].flatMap(([x, z]) => [x, z, 0.3, FL, FL + 0.95])),
  ]; // prettier-ignore
  P.tick((dt, eye, time, hour) => {
    const now = hour >= EVENING[0] && hour < EVENING[1];
    if (!solid || now === on) return;
    on = now;
    if (on) solid.add(name, { x: P.at[0], y: P.y0, z: P.at[1], yaw: P.site.turn, posts });
    else solid.remove(name);
  });
}
function life(P) {
  P.seat(TAKEN, { hours: EVENING, dry: true }); // prettier-ignore
  P.walk([[-27, 2.4], [-21, 1.6], [-13.6, 0]], { width: 1.4, perMetre: 0.14, hours: [17.5, 21.9] }); // prettier-ignore
  let D = null;
  P.here(() => import('./dance.js').then((m) => (D = m)).catch((e) => console.error('khantoke', e.message))); // prettier-ignore
  P.tick((dt, eye, time) => D && P.dim?.(D.dusk(D.on(time))));
  settled(P);
  const at = (x, y, z, turn) => country(P, x, y, z, turn);
  // who works here and who came to eat; in the evening only
  guests(P, [3, 0], EVENING, (folk, say) => {
    MATS.slice(0, 4).forEach(([x, z], i) => {
      const k = z > 0 ? -1 : 1;
      say({ ...at(x - 0.82, FL + 0.03, z, 90), id: 'khantoke a' + i, dry: true, sit: 0.05, act: i % 2 ? 'mat watch' : 'mat eat', role: i % 3 ? 'tourist' : 'walker', wear: { foot: 'bare', hat: 0, gear: 0, wear: 0 } }); // prettier-ignore
      say({ ...at(x - 0.05, FL + 0.03, z - 0.86, 0), id: 'khantoke b' + i, dry: true, sit: 0.05, act: i % 2 ? 'mat eat l' : 'mat watch l', role: 'walker', wear: { foot: 'bare', hat: 0, gear: 0, wear: 0 } }); // prettier-ignore
      if (i !== 1) say({ ...at(x - 0.05, FL + 0.03, z + 0.86, 180), id: 'khantoke c' + i, dry: true, sit: 0.05, act: i % 3 ? 'mat eat r' : 'mat watch r', role: 'walker', wear: { foot: 'bare', hat: 0, gear: 0, wear: 0 } }); // prettier-ignore
      void k;
    });
    say({ ...at(-14.6, 0.05, -1.5, -90), id: 'khantoke door', role: 'dancer', act: null, row: D?.rowOf('wong', 41), lines: [{ th: 'สวัสดีเจ้า เชิญนั่งก่อนเจ้า', en: 'Welcome. Come in and sit down, please.', mood: 'glad' }, { th: 'ถอดรองเท้าก่อนขึ้นเรือนนะเจ้า', en: 'Shoes off before the step, if you please.', mood: 'glad' }, { th: 'เดี๋ยวฟ้อนเล็บจะเริ่มแล้วเจ้า', en: 'The fingernail dance is about to begin.', mood: 'glad' }] }); // prettier-ignore
  }); // prettier-ignore
  // the band and the dancers, also while they rehearse
  let troupe = [], no = -1, say = null; // prettier-ignore
  guests(P, [9, 0], SHOW, (folk, put) => {
    say = put;
    troupe = [];
    no = -1;
    const y = FL + 0.255;
    [['mat pluck', 7.3, ['sueng', 'L']], ['mat bars', 9, null], ['mat drum', 10.75, null]].forEach(([act, x, prop], i) =>
      put({ ...at(x, y, -6.45, -12), id: 'khantoke band ' + i, dry: true, role: 'drummer', act, sit: 0.05, same: true, star: 6, prop: prop ?? undefined, row: D?.rowOf('player', 60 + i), mute: true })); // prettier-ignore
  }, (time) => {
    if (!D || !say) return;
    const now = D.on(time);
    if (now.no !== no) {
      for (const p of troupe) p.q.remove();
      no = now.no;
      troupe = now.dance.who.map((c, i) => {
        const s = D.spot(now.dance, i, now.u);
        return { act: s.act, q: say({ ...at(STAGE.x + s.x, STAGE.y, s.z, s.turn), id: `khantoke ${now.dance.id} ${i}`, role: 'dancer', same: true, mute: true, dry: true, star: 14, act: s.act, row: D.rowOf(c, i + no * 10) }) }; // prettier-ignore
      });
    }
    troupe.forEach((p, i) => {
      const s = D.spot(now.dance, i, now.u),
        q = at(STAGE.x + s.x, STAGE.y, s.z, s.turn);
      p.q.move(q.E, q.N, q.y, q.yaw);
      if (p.act !== s.act) p.q.act((p.act = s.act));
    });
  }); // prettier-ignore
}
