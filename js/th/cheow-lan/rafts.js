// The rafts under the wall: a plank way on bamboo and drums along the shore, eleven huts with their porches over the deep water, a hall to eat in,
// a deck to jump from, and a roofed gangway to the bank. Metres of the rafts, see at() in place.js: x along the shore, z out over the lake.
import { bulbs } from "../andaman.js";
import { at, O, TURN } from "./place.js";
const { sin, PI, abs, floor } = Math;
export const WALK = 0.5; // the planks over the water
const FLOOR = 0.66, FIRST = -39.5, STEP = 5.1, HUTS = 11; // prettier-ignore
const BANK = -33.5; // where the gangway meets the shore
/** the middle of each hut, [x, z] */
export const hutsFor = () =>
  Array.from({ length: HUTS }, (_, i) => [FIRST + i * STEP, 3.3]);
const dice = (i, k = 0) => (((sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;
// a roof of palm leaf, its ridge along z: thick at the eaves, ragged there, its gable poles crossed over the ridge
function leaf(g, w, l, y, rise, { over = 0.55, green = 0, seed = 1 } = {}) {
  const a = w / 2 + over, b = l / 2 + 0.6, e = y - (rise * over) / (w / 2), T = 0.13; // prettier-ignore
  if (green) {
    g.ink('iron', green, { age: 0.5 }).both((g) => g.quad([a, e, b], [a, e, -b], [0, y + rise, -b], [0, y + rise, b]).quad([0, y + rise - 0.03, b], [0, y + rise - 0.03, -b], [a, e - 0.03, -b], [a, e - 0.03, b])); // prettier-ignore
  } else {
    g.ink("thatch", 0x7d6c50, { age: 0.8 }).both((g) => {
      // three courses, each lying on the one below
      const N = g.level ? 4 : 1;
      for (let i = 0; i < N; i++) {
        const u = i / N, v = (i + 1) / N, p = (t) => [a * (1 - t), e + (y + rise - e) * t], [x0, y0] = p(u - (i ? 0.03 : 0)), [x1, y1] = p(v), h = i ? 0.07 : 0; // prettier-ignore
        g.quad([x0, y0 + h, b], [x0, y0 + h, -b], [x1, y1, -b], [x1, y1, b]);
        if (g.level)
          g.quad(
            [x0, y0 + h - 0.09, b],
            [x0, y0 + h - 0.09, -b],
            [x0, y0 + h, -b],
            [x0, y0 + h, b],
          );
      }
      if (g.level) g.quad([0, y + rise - T, b], [0, y + rise - T, -b], [a, e - T, -b], [a, e - T, b]).quad([a, e - T, b], [a, e, b], [0, y + rise, b], [0, y + rise - T, b]).quad([0, y + rise - T, -b], [0, y + rise, -b], [a, e, -b], [a, e - T, -b]); // prettier-ignore
      // the leaves hang over the edge, no two alike
      if (g.fine) for (let i = 0; i < 26; i++) { const z = -b + ((i + 0.5) / 26) * 2 * b, d = 0.1 + 0.22 * dice(i, seed), s = 0.11; g.tri([a - 0.02, e + 0.02, z + s], [a - 0.02, e + 0.02, z - s], [a + 0.05, e - d, z + 0.05 * dice(i, 3)]).tri([a - 0.02, e + 0.02, z - s], [a - 0.02, e + 0.02, z + s], [a + 0.05, e - d, z]); } // prettier-ignore
    });
  }
  if (g.level) {
    g.ink("bamboo", 0xa08a5a, { age: 0.5 });
    for (const s of [-1, 1]) g.both((g) => g.tube([[a + 0.05, e - 0.06, s * (b + 0.04), 0.035], [-0.42, y + rise + 0.46, s * (b + 0.04), 0.03]], 5)); // prettier-ignore
  }
}
// what carries it: bundles of bamboo, and blue drums where they have been mended
function float(g, x0, x1, z0, z1, seed = 1) {
  const l = z1 - z0;
  if (!g.level)
    return void g
      .ink("bamboo", 0x6e6248, { age: 0.8 })
      .box((x0 + x1) / 2, -0.25, (z0 + z1) / 2, x1 - x0, 0.55, l);
  g.solid(false);
  for (let x = x0 + 0.25, i = 0; x < x1; x += 0.5, i++) g.ink('bark', [0x746a58, 0x655d50, 0x80765f][i % 3], { age: 0.95 }).tube([[x, 0.02 + 0.05 * dice(i, seed), z0 - 0.3 * dice(i, 5), 0.13], [x + 0.06, 0.04, z1 + 0.45 * dice(i, 6), 0.11]], g.fine ? 7 : 5); // prettier-ignore
  g.solid(true);
}
const planks = (g, x0, x1, z0, z1, y, colour = 0xa58a62) => g.ink('teak', colour, { age: 0.4 }).box((x0 + x1) / 2, y - 0.09, (z0 + z1) / 2, x1 - x0, 0.09, z1 - z0, { under: true }); // prettier-ignore
const rail = (g, a, b, y) => {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7));
  g.ink("bamboo", 0xb09a66, { age: 0.5 });
  for (let i = 0; i <= n; i++) g.tube([[a[0] + ((b[0] - a[0]) * i) / n, y - 0.1, a[1] + ((b[1] - a[1]) * i) / n, 0.045], [a[0] + ((b[0] - a[0]) * i) / n, y + 0.95, a[1] + ((b[1] - a[1]) * i) / n, 0.04]], 6); // prettier-ignore
  for (const h of [0.5, 0.88])
    g.tube(
      [
        [a[0], y + h, a[1], 0.034],
        [b[0], y + h, b[1], 0.034],
      ],
      5,
    );
};
// one hut, its door to the way (-z), its porch to the lake (+z)
const hut = (k) => (g) => {
  const w = 3.5, d = 3.6, h = 2.15, y = FLOOR; // prettier-ignore
  float(g, -2, 2, -1.9, 3.4, k);
  planks(g, -2, 2, -1.95, 3.35, y, 0x98805a);
  if (!g.level) g.ink("bamboo", 0xa88f5c, { age: 0.5 }).box(0, y, 0, w, h, d);
  else {
    const wall = (g, W, holes) => g.plate([[-W / 2, 0], [W / 2, 0], [W / 2, h], [-W / 2, h]], 0, 0.05, { holes }); // prettier-ignore
    const hole = (x, y0, a, b) => [[x - a / 2, y0], [x + a / 2, y0], [x + a / 2, y0 + b], [x - a / 2, y0 + b]]; // prettier-ignore
    g.ink("bamboo", 0xb79c66, { age: 0.45 });
    g.at(0, y, -d / 2, 0, 1, (g) => wall(g, w, [hole(0.8, 0.02, 0.85, 1.85)]));
    g.at(0, y, d / 2, 0, 1, (g) => wall(g, w, [hole(0, 0.02, 1.7, 1.9)]));
    for (const s of [-1, 1])
      g.at(s * (w / 2), y, 0, 90, 1, (g) =>
        wall(g, d, [hole(0.3 * s, 0.85, 1, 0.75)]),
      );
    // gables, corner posts
    for (const s of [-1, 1])
      g.plate(
        [
          [-w / 2, y + h],
          [w / 2, y + h],
          [0, y + h + 1.35],
        ],
        (s * d) / 2,
        0.05,
      );
    g.ink("teak", 0x6b5236, { age: 0.5 });
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        g.box((x * w) / 2, y - 0.1, (z * d) / 2, 0.12, h + 0.1, 0.12);
    // the shutter, propped open
    for (const s of [-1, 1]) g.ink('bamboo', 0x9c8350, { age: 0.6 }).quad([s * 1.8, y + 1.62, 0.8 * 1 - 0.3 * s + (s < 0 ? 0 : 0)], [s * 1.8, y + 1.62, -0.2 - 0.3 * s], [s * 2.3, y + 1.2, -0.2 - 0.3 * s], [s * 2.3, y + 1.2, 0.8 - 0.3 * s]).quad([s * 2.3, y + 1.2, 0.8 - 0.3 * s], [s * 2.3, y + 1.2, -0.2 - 0.3 * s], [s * 1.8, y + 1.62, -0.2 - 0.3 * s], [s * 1.8, y + 1.62, 0.8 - 0.3 * s]); // prettier-ignore
    (rail(g, [-1.95, 1.9], [-1.95, 3.3], y),
      rail(g, [1.95, 1.9], [1.95, 3.3], y));
  }
  if (g.fine) {
    // the bed: a mattress on the boards, two pillows, a folded blanket, the net tied up over it
    const C = [0x3f7f9a, 0xb0463c, 0x5a7f3a][k];
    g.ink('cloth', 0xe9e4d6, { p: 0 }).box(-0.62, y, -0.15, 1.7, 0.2, 2.1).box(-1.0, y + 0.2, -0.95, 0.6, 0.12, 0.36).box(-0.28, y + 0.2, -0.95, 0.6, 0.12, 0.36); // prettier-ignore
    g.ink("cloth", C, { p: 0 })
      .box(-0.62, y + 0.2, 0.5, 1.72, 0.09, 0.75)
      .box(1.7, y + 1.05, 1.25, 0.03, 0.75, 0.4);
    g.solid(false).ink("cloth", 0xf2f0ea, { p: 0.15 });
    g.tube([[-0.9, y + 3.0, -1.1, 0.012], [-0.9, y + 2.5, -1.1, 0.02], [-0.9, y + 2.4, -1.1, 0.075], [-0.91, y + 2.1, -1.1, 0.09], [-0.9, y + 1.9, -1.1, 0.045], [-0.9, y + 1.86, -1.1, 0.075], [-0.9, y + 1.62, -1.1, 0.09]], 10); // prettier-ignore
    g.solid(true);
    // a lamp, a fan, sandals before the door, a mat and a basket on the porch
    g.ink("lamp", 0xffd9a0, { p: 1 }).ball(
      0,
      y + 2.25,
      0.2,
      0.06,
      0.08,
      0.06,
      8,
    );
    g.ink('plain', 0xe8e8e4).box(1.35, y, -0.9, 0.3, 0.06, 0.3).box(1.35, y, -0.9, 0.04, 0.5, 0.04).at(1.35, y + 0.6, -0.86, 0, 1, (g) => g.round([[0, 0], [0.17, 0.01], [0.17, 0.05], [0, 0.06]].map(([r, h]) => [r, h]), 12)); // prettier-ignore
    for (const x of [0.62, 0.78])
      g.ink("plain", [0x2a4a7a, 0x7a2a2a, 0x222222][k]).box(
        x,
        WALK - FLOOR + y,
        -1.86,
        0.1,
        0.03,
        0.26,
      );
    g.ink("cloth", [0xc8a030, 0x7a3a6a, 0x3a6a8a][k], { p: 0 }).box(
      -1.1,
      y,
      2.6,
      0.7,
      0.015,
      1.25,
    );
    // the wash
    g.ink("rope", 0xd8d0b8).tube(
      [
        [-1.95, y + 1.75, 2.0, 0.008],
        [0, y + 1.66, 2.1, 0.008],
        [1.95, y + 1.75, 2.0, 0.008],
      ],
      4,
    );
    for (const [x, c, q] of [[[-1.35, 0xc86a48, 0.42], [1.25, 0xe8e2d2, 0.5]], [[1.1, 0x3d6f8c, 0.62], [1.62, 0xd8b060, 0.3]], [[-1.2, 0xe4dccb, 0.66]]][k]) g.ink('cloth', c, { p: 0.35 }).quad([x - q / 2, y + 0.95, 2.1], [x + q / 2, y + 0.95, 2.1], [x + q / 2, y + 1.68, 2.08], [x - q / 2, y + 1.68, 2.08]).quad([x + q / 2, y + 0.95, 2.09], [x - q / 2, y + 0.95, 2.09], [x - q / 2, y + 1.68, 2.07], [x + q / 2, y + 1.68, 2.07]); // prettier-ignore
  }
  g.at(0, 0, 0.45, 0, 1, (g) =>
    leaf(g, w, d + 1.3, y + h, 1.4, {
      green: k === 2 ? 0x2f9a86 : 0,
      seed: k + 1,
    }),
  );
};
// one stretch of the way along the shore
const way = (g) => {
  float(g, -2.55, 2.55, -1, 1, 7);
  planks(g, -2.55, 2.55, -1.05, 1.05, WALK);
  if (g.fine)
    g.ink("rope", 0xb8a888).tube(
      [
        [-2.4, WALK, -1.0, 0.03],
        [-2.2, WALK + 0.06, -0.9, 0.03],
        [-1.7, WALK + 0.01, -0.98, 0.03],
      ],
      5,
    );
};
const table = (g, x, z, cloth) => {
  g.ink("teak", 0x84603c, { age: 0.4 }).box(
    x,
    FLOOR + 0.68,
    z,
    2.1,
    0.06,
    0.85,
    { under: true },
  );
  for (const s of [-1, 1]) g.box(x + s * 0.85, FLOOR, z, 0.08, 0.68, 0.7);
  for (const s of [-1, 1]) g.box(x, FLOOR + 0.4, z + s * 0.78, 2, 0.05, 0.3, { under: true }).box(x - 0.8, FLOOR, z + s * 0.78, 0.07, 0.4, 0.24).box(x + 0.8, FLOOR, z + s * 0.78, 0.07, 0.4, 0.24); // prettier-ignore
  if (!g.fine) return;
  g.ink("cloth", cloth, { p: 0 }).box(x, FLOOR + 0.74, z, 1.5, 0.012, 0.88);
  // rice, a fish from the lake, a curry, glasses
  g.ink("glaze", 0xf4f2ec).round(
    [
      [0, 0.75 + FLOOR],
      [0.16, FLOOR + 0.76],
      [0.19, FLOOR + 0.8],
    ],
    14,
    { at: [x, z] },
  );
  for (const [u, v, c, r] of [[-0.5, 0.1, 0xf4f0e4, 0.13], [0.05, -0.12, 0xc8602a, 0.14], [0.5, 0.12, 0x5a8a3a, 0.12]]) { g.ink('glaze', 0xeef0ee).ball(x + u, FLOOR + 0.78, z + v, r * 1.25, 0.03, r * 1.25, 12); g.ink('plain', c).ball(x + u, FLOOR + 0.8, z + v, r, 0.045, r, 10); } // prettier-ignore
  for (const [u, v] of [
    [-0.75, -0.25],
    [0.3, 0.3],
    [0.8, -0.2],
  ])
    g.ink("glass", 0xbfe0e0).ball(
      x + u,
      FLOOR + 0.81,
      z + v,
      0.035,
      0.07,
      0.035,
      8,
    );
};
const HALL = [33, 47, -5.5, 6]; // x0, x1, z0, z1
function hall(P, g) {
  const [x0, x1, z0, z1] = HALL, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; // prettier-ignore
  float(g, x0, x1, z0, z1, 3);
  planks(g, x0, x1, z0, z1, FLOOR, 0x8a7048);
  g.ink("teak", 0x6a4c2e, { age: 0.5 });
  for (const x of [x0 + 0.4, mx - 2.2, mx + 2.2, x1 - 0.4]) for (const z of [z0 + 0.4, mz, z1 - 0.9]) if (z !== mz || abs(x - mx) > 4) g.box(x, FLOOR - 0.1, z, 0.17, 2.75, 0.17); // prettier-ignore
  for (const z of [z0 + 0.4, z1 - 0.9])
    g.beam([x0, FLOOR + 2.62, z], [x1, FLOOR + 2.62, z], 0.14, 0.18);
  g.at(mx, 0, mz - 0.25, 90, 1, (g) =>
    leaf(g, z1 - z0 - 0.6, x1 - x0, FLOOR + 2.7, 2.5, { over: 0.8, seed: 9 }),
  );
  if (!g.level) return;
  (rail(g, [x0 + 4, z1 - 0.15], [x1, z1 - 0.15], FLOOR),
    rail(g, [x1 - 0.1, z1 - 0.15], [x1 - 0.1, z0 + 3.5], FLOOR));
  const C = [0xb03a34, 0x2f6f8a, 0x4a7a3a, 0xc89a30]; // prettier-ignore
  [[35.6, 3.2], [39.2, 3.2], [42.8, 3.2], [39.2, 0], [42.8, 0]].forEach(([x, z], i) => table(g, x, z, C[i % 4])); // prettier-ignore
  // the kitchen at the back: a wall of weave, a counter, pots, gas, crates of drinks
  g.ink("bamboo", 0xa88e58, { age: 0.5 }).box(
    mx + 1.5,
    FLOOR,
    z0 + 0.35,
    10.4,
    1.9,
    0.06,
  );
  g.ink("teak", 0x7a5a38, { age: 0.4 }).box(
    39,
    FLOOR,
    z0 + 2.9,
    7.6,
    0.95,
    0.6,
  );
  if (g.fine) {
    for (let i = 0; i < 5; i++) g.ink('steel', 0xb8bcc0).round([[0, FLOOR + 0.95], [0.18, FLOOR + 0.95], [0.2, FLOOR + 1.2], [0.17, FLOOR + 1.21], [0, FLOOR + 1.26]], 12, { at: [36.2 + i * 1.1, z0 + 2.9] }); // prettier-ignore
    for (let i = 0; i < 6; i++) g.ink('plain', [0xc0302a, 0x2a6ab0, 0xe0a020][i % 3]).box(44.4 + (i % 3) * 0.02, FLOOR + 0.29 * (i % 3), z0 + 0.9 + 0.5 * floor(i / 3), 0.42, 0.28, 0.42); // prettier-ignore
    g.ink("lamp", 0xffd090, { p: 1 });
    for (const x of [35.6, 39.2, 42.8])
      for (const z of [0, 3.2]) g.ball(x, FLOOR + 2.1, z, 0.07, 0.09, 0.07, 8);
    // orange jackets on their line: nobody leaves without one
    for (let i = 0; i < 9; i++) g.ink('cloth', 0xe8601c, { p: 0.1 }).box(34 + i * 0.46, FLOOR + 1.1, z0 + 0.5, 0.34, 0.62, 0.12); // prettier-ignore
  }
  g.at(x0 - 0.1, FLOOR + 1.5, 0.2, -90, 1, (g) => {
    g.ink("teak", 0x5a3f26).box(0, 0.2, -0.06, 3.1, 0.75, 0.06);
    g.push().move(0, 0.24, 0);
    P.sign(g, ["แพสายหมอก", "SAI MOK RAFTS"], 2.9, 0.66, {
      back: 0x3f2c1a,
      ink: 0xf2dfae,
      night: 1,
    });
    g.pop();
  });
}
// the deck to lie on and to jump from
const DECK = [17, 32.8, 1.05, 8];
function deck(g) {
  const [x0, x1, z0, z1] = DECK;
  float(g, x0, x1, z0, z1, 5);
  planks(g, x0, x1, z0, z1, WALK, 0xb0946a);
  if (!g.level) return;
  g.ink("steel", 0xc8ccd0);
  for (const s of [-0.25, 0.25]) g.tube([[24.5 + s, WALK - 1.4, z1 + 0.08, 0.025], [24.5 + s, WALK + 0.7, z1 + 0.08, 0.025], [24.5 + s, WALK + 0.8, z1 - 0.3, 0.025], [24.5 + s, WALK, z1 - 0.45, 0.025]], 6); // prettier-ignore
  for (let i = 0; i < 5; i++)
    g.box(24.5, WALK - 1.2 + i * 0.32, z1 + 0.08, 0.5, 0.03, 0.05);
  // mats, cushions and a low table
  for (const [x, z, c] of [[19, 6.2, 0x9c3b30], [20.7, 6.3, 0x2c5f74], [28.3, 6.2, 0xa87a2c], [30, 6.1, 0x4c6b3c]]) {
    g.ink('cloth', c, { p: 0 }).box(x, WALK, z, 0.74, 0.05, 1.7);
    if (g.fine) for (const s of [-0.56, 0, 0.56]) g.ink('cloth', 0xd8c49a, { p: 0 }).box(x, WALK + 0.05, z + s, 0.75, 0.006, 0.05);
    // the cushion one leans on
    g.at(x, WALK + 0.05, z - 0.72, 0, 1, (g) => {
      g.ink('cloth', c, { p: 0 }).quad([-0.3, 0, 0.2], [0.3, 0, 0.2], [0.3, 0.33, 0], [-0.3, 0.33, 0]).quad([0.3, 0, -0.2], [-0.3, 0, -0.2], [-0.3, 0.33, 0], [0.3, 0.33, 0]);
      g.ink('cloth', 0xd8b050, { p: 0 }).tri([0.3, 0, 0.2], [0.3, 0, -0.2], [0.3, 0.33, 0]).tri([-0.3, 0, -0.2], [-0.3, 0, 0.2], [-0.3, 0.33, 0]);
    });
  } // prettier-ignore
  // two posts and a hammock between them
  g.ink("teak", 0x74583a, { age: 0.5 })
    .box(18, WALK, 2, 0.13, 2.1, 0.13)
    .box(21.4, WALK, 2, 0.13, 2.1, 0.13);
  if (g.fine) g.ink('cloth', 0x3a8a8a, { p: 0.1 }).tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [18 + 3.4 * t, WALK + 1.55 - 3.6 * t * (1 - t), 2, 0.03 + 0.26 * sin(PI * t)]; }), 8, { flat: 0.4 }); // prettier-ignore
}
// the gangway to the bank, under its own long roof of leaves
function gangway(g) {
  const z0 = BANK, z1 = -1, x = -9; // prettier-ignore
  float(g, x - 0.8, x + 0.8, z0 + 4, z1, 4);
  planks(g, x - 0.85, x + 0.85, z0, z1, WALK, 0x9c8258);
  if (g.level) {
    g.ink("bamboo", 0x9a8656, { age: 0.6 });
    for (let z = z0 + 5; z < z1; z += 3) g.both((g) => void g), g.box(x - 0.8, WALK, z, 0.09, 2.1, 0.09), g.box(x + 0.8, WALK, z, 0.09, 2.1, 0.09); // prettier-ignore
  }
  g.at(x, 0, (z0 + z1) / 2 + 2, 0, 1, (g) =>
    leaf(g, 1.8, z1 - z0 - 5, WALK + 2.1, 0.75, { over: 0.4, seed: 12 }),
  );
}
// behind the way: the wash rooms and the raft of the generator
function backs(g) {
  for (const [x, w, c] of [
    [-24, 7, 0xa88e5a],
    [8, 6, 0x9a8250],
  ]) {
    // prettier-ignore
    float(g, x - w / 2 - 0.4, x + w / 2 + 0.4, -5.2, -1, 6);
    planks(g, x - w / 2 - 0.4, x + w / 2 + 0.4, -5.2, -1.05, WALK, 0x957c56);
    g.ink("bamboo", c, { age: 0.6 }).box(x, WALK, -3.7, w, 2, 2.4);
    for (let i = 0; i < 4; i++)
      g.ink("door", 0x4a7a72, { age: 0.5 }).box(
        x - w / 2 + (w * (i + 0.5)) / 4,
        WALK,
        -2.48,
        0.72,
        1.8,
        0.05,
      );
    g.at(x, 0, -3.7, 90, 1, (g) =>
      leaf(g, 2.6, w, WALK + 2, 0.6, { green: 0x8a9a9a, over: 0.6 }),
    );
    if (g.level) g.ink('plain', 0x2a62a8).round([[0, 0], [0.55, 0], [0.55, 1.1], [0.45, 1.2], [0, 1.22]].map(([r, h]) => [r, h + WALK + 2.55]), 14, { at: [x + w / 2 - 0.9, -3.7] }); // prettier-ignore
  }
}
export function* village(P) {
  const put = (name, o, f) =>
    P.part(name, o, (g) => g.at(O[0], 0, O[1], TURN, 1, (g) => f(g)));
  const rows = hutsFor().map(([x, z], i) => { const [X, Z] = at(x, z); return [i, [X, 0, Z, TURN + (dice(i, 2) - 0.5) * 3, 1]]; }); // prettier-ignore
  for (let k = 0; k < 3; k++) P.copies(`hut ${k}`, { near: 170, close: 24, far: 2600, solid: true }, hut(k), rows.filter(([i]) => (i % 5 === 3 ? 2 : i % 2) === k).map((r) => r[1])); // prettier-ignore
  yield "huts";
  P.copies('raft way', { near: 120, close: 14, far: 1200, solid: true }, way, Array.from({ length: 18 }, (_, i) => { const [X, Z] = at(-40 + i * 5.05, 0); return [X, 0, Z, TURN]; }).slice(0, 15)); // prettier-ignore
  put("hall", { near: 190, close: 24 }, (g) => hall(P, g));
  put("deck", { near: 170, close: 20 }, deck);
  put("gangway", { near: 170, close: 16 }, gangway);
  put("backs", { near: 150, close: 16 }, backs);
  bulbs(P, 'bulbs', [[at(-40, -0.9), at(-14, -0.9), at(12, -0.9), at(33, -0.9)].map(([x, z]) => [x, z])], { y: () => WALK, h: 2.5, every: 6, light: 0.3, near: 200 }); // prettier-ignore
  // ---- who is there ----
  const world = (x, z, y) => { const [X, Z] = at(x, z); return [X, y, Z]; }; // prettier-ignore
  const day = [6.2, 22]; // prettier-ignore
  P.seat([[24, 7.95, 0], [25.6, 7.95, 0], [29.2, 7.95, 0], [18.4, 7.95, 8]].map(([x, z, a]) => [...world(x, z, WALK), TURN + a]), { hours: day }); // prettier-ignore
  P.seat([[35.2, 3.98, 180], [36, 2.42, 0], [39.6, 3.98, 180], [42.4, 2.42, 0], [43.2, 3.98, 180], [38.8, 0.78, 180], [39.6, -0.78, 0]].map(([x, z, a]) => [...world(x, z, FLOOR + 0.45), TURN + a]), { hours: [6.5, 21.5] }); // prettier-ignore
  P.seat([[-39.2, 4.3, 0], [-23.9, 4.4, 10], [-8.6, 4.3, -8], [1.6, 4.3, 0]].map(([x, z, a]) => [...world(x, z + 2, FLOOR), TURN + a]), { hours: [6, 10] }); // prettier-ignore
  P.crowd(...at(29, 3), 2, 1.2, { y: WALK, hours: day });
  P.crowd(...at(39.5, -4), 2, 0.8, { y: FLOOR, turn: TURN, hours: [5.5, 21] });
  P.walk([at(-38, 0), at(-12, 0), at(10, 0), at(32, 0)].map(([x, z]) => [x, WALK, z]), { width: 1.1, perMetre: 0.05, hours: day }); // prettier-ignore
}
