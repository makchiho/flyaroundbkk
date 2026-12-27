// What stands and lies on a beach (js/th/beach puts it there): boats of both coasts, loungers, a bar of bamboo, a palm with a swing, a net,
// driftwood, the line the tide leaves. Front is +z, towards the sea; boats lie along x with the bow at +x.
import { M, TINT, rnd, umbrella, stain, tuft, bottle, stool, garland } from './parts.js';
const TAU = Math.PI * 2,
  { sin, cos, min, max, abs, round, PI } = Math,
  mix = (a, b, t) => a + (b - a) * t;

// a beach towel, 0.86 by 1.8 m, in broad stripes, not quite smooth; +z is the end of the feet
function towel(f, x, turn, a, b) {
  f.push().move(x, 0, 0).turn(turn);
  const n = f.q > 1 ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const z0 = -0.9 + (1.8 * i) / n, z1 = -0.9 + (1.8 * (i + 1)) / n, h = (z) => 0.022 + 0.01 * sin(z * 7 + x); // prettier-ignore
    f.ink(i % 2 ? b : a, M.cloth).quad([-0.43, h(z1), z1], [0.43, h(z1 + 1), z1], [0.43, h(z0 + 1), z0], [-0.43, h(z0), z0]);
  }
  f.pop();
}
const sandals = (f, x, z) => {
  for (const s of [-1, 1]) f.ink(0x3a4a5a, M.plastic).box(x + s * 0.06, 0.01, z + s * 0.03, 0.09, 0.02, 0.25);
};

// An open hull. at(t), t -1 at the stern .. 1 at the bow -> [x, height of the keel, height of the gunwale, half width];
// bands: [share of the side it reaches up to, colour, material], from the keel; floor: height of the boards inside
export function hull(f, at, bands, inside, { n = 14, floor = 0.35, thick = 0.035 } = {}) {
  const N = f.q > 2 ? 4 : f.q > 1 ? 6 : f.q ? 9 : n,
    S = [];
  for (let i = 0; i <= N; i++) S.push(at(-1 + (2 * i) / N));
  // round below, nearly upright above
  const point = ([x, k, g, b], s, w, d = 0) => [x, k + d + (g - k - d) * s ** 1.7, w * max(0, b - d) * s ** 0.55];
  for (let i = 0; i < N; i++)
    for (const w of [-1, 1]) {
      let from = 0;
      for (const [to, col, mat] of bands) {
        const steps = f.q > 1 ? 1 : max(1, Math.round((to - from) * 5));
        f.ink(col, mat);
        for (let j = 0; j < steps; j++) {
          const s0 = mix(from, to, j / steps),
            s1 = mix(from, to, (j + 1) / steps),
            q = [point(S[i], s0, w), point(S[i + 1], s0, w), point(S[i + 1], s1, w), point(S[i], s1, w)];
          w > 0 ? f.quad(...q) : f.quad(q[1], q[0], q[3], q[2]);
        }
        from = to;
      }
      // inside, and the board on top of the edge
      f.ink(inside, M.wood);
      const a = point(S[i], 0.3, w, thick),
        b = point(S[i + 1], 0.3, w, thick),
        c = point(S[i + 1], 1, w, thick),
        d = point(S[i], 1, w, thick);
      w > 0 ? f.quad(b, a, d, c) : f.quad(a, b, c, d);
    }
  // the board across a square stern
  if (S[0][3] > 0.1)
    for (const [to, col, mat, from] of bands.map((b, i) => [...b, i ? bands[i - 1][0] : 0])) {
      const [p, q] = [point(S[0], from, 1), point(S[0], to, 1)];
      f.ink(col, mat).quad([p[0], p[1], -p[2]], p, q, [q[0], q[1], -q[2]]);
    }
  // boards to stand on
  f.ink(inside, M.wood);
  for (let i = 0; i < N; i++) {
    const wide = ([, k, g, b]) => b * min(1, max(0.02, (floor - k) / max(0.05, g - k))) ** 0.33 * 0.93,
      [a, b] = [S[i], S[i + 1]],
      [u, v] = [wide(a), wide(b)];
    if (a[1] > floor || b[1] > floor) continue;
    f.quad([a[0], floor, u], [b[0], floor, v], [b[0], floor, -v], [a[0], floor, -u]);
  }
  f.ink(bands.at(-1)[1], bands.at(-1)[2]);
  for (const w of [-1, 1]) f.tube(S.map((s) => [s[0], s[2], w * (s[3] - 0.01)]), f.q > 1 ? 0.045 : 0.035, f.q ? 4 : 6); // prettier-ignore
  return S;
}
// ---- the long-tail boat of the Andaman coast: 10.4 m, the prow a post that rises out of the keel, scarves round it for its spirit ----
export const long = (t) => [5.2 * t, 0.02 + 0.95 * max(0, t - 0.35) ** 2.1 + 0.25 * max(0, -t - 0.6) ** 1.5, 0.78 + 0.62 * max(0, t) ** 2.6 + 0.12 * max(0, -t) ** 2, 0.92 * (1 - max(0, t) ** 2.4) ** 0.75 * (1 - 0.32 * max(0, -t) ** 2.2) + 0.03]; // prettier-ignore
function longtail(f) {
  hull(f, long, [[0.42, 0x3c5a4c, M.wood], [0.8, 0x8a5c34, M.wood], [0.92, TINT, M.paint], [1, 0xe8e2d2, M.paint]], 0x9a6c40, { n: 18, floor: 0.32 }); // prettier-ignore
  // the prow
  f.ink(0x7a4c28, M.wood).tube([[4.75, 0.55, 0], [5.15, 1.1, 0], [5.5, 1.75, 0], [5.72, 2.35, 0]], [0.1, 0.095, 0.08, 0.06], f.q > 1 ? 4 : 7, true); // prettier-ignore
  f.always(() => {
    [
      [1.52, 0xd8283c],
      [1.66, 0xf2c22c],
      [1.8, 0x2f9a58],
      [1.94, 0xe85a9a],
    ].forEach(([y, c], i) => {
      const x = 5.15 + (y - 1.1) * 0.52;
      if (f.q > 1 && i % 2) return;
      f.ink(c, M.cloth).lathe(
        [
          [0.1, y - 0.07],
          [0.125, y],
          [0.09, y + 0.075],
        ],
        f.q ? 6 : 10,
        x,
        0,
        0,
      );
      // the loose ends
      f.hang(
        (_, Y) => min(1, max(0, (y - Y) / 0.7)),
        () => {
          for (const w of f.q ? [0] : [-0.07, 0.05]) f.sheet([x + 0.08, y, w - 0.05], [x + 0.1, y, w + 0.06], [x + 0.2, y - 0.72 + 0.1 * i, w + 0.09], [x + 0.17, y - 0.75 + 0.1 * i, w - 0.06], 1, f.q ? 2 : 4); // prettier-ignore
        },
      );
    });
  });
  if (f.q < 2) garland(f, 5.33, 1.44, 0, 0.17, 0.42, { col: 0xf0a412, axis: 'z' });
  // thwarts, planks along the sides to sit on
  f.ink(0xa87a4a, M.wood);
  for (const x of f.q > 1 ? [-2, 1.2] : [-3.3, -2, -0.4, 1.2, 2.6])
    f.box(x, 0.6, 0, 0.24, 0.045, 1.66 * (1 - max(0, x / 5.2) ** 2.4) ** 0.75);
  if (f.q < 2) for (const w of [-0.62, 0.62]) f.box(-0.4, 0.62, w, 3.4, 0.04, 0.28);
  // a tarpaulin on poles
  const poles = [-2.5, -0.65, 1.2];
  f.ink(0x9aa2a6, M.steel);
  for (const x of f.q > 1 ? [-2.5, 1.2] : poles)
    for (const w of [-0.78, 0.78]) f.rod([x, 0.7, w], [x, 2.12, w * 0.98], 0.022, undefined, f.q ? 3 : 5);
  f.always(() => {
    const arch = (u, v) => [0, 0.2 * (1 - (2 * v - 1) ** 2) + (f.q ? 0 : 0.02 * sin(u * 20)), 0];
    f.ink(TINT, M.cloth).sheet(
      [-2.75, 2.12, -0.82],
      [1.45, 2.12, -0.82],
      [1.45, 2.12, 0.82],
      [-2.75, 2.12, 0.82],
      f.q > 1 ? 1 : 6,
      f.q > 1 ? 2 : 6,
      arch,
    );
    if (f.q < 2) for (const w of [-0.82, 0.82]) f.ink(0xf0ead8, M.cloth).hang((_, y) => (2.12 - y) * 3, () => f.sheet([-2.75, 2.12, w], [1.45, 2.12, w], [1.45, 1.95, w * 1.02], [-2.75, 1.95, w * 1.02], 8, 1)); // prettier-ignore
  });
  // the car engine on its pivot, the long shaft lifted out over the stern
  f.push().move(-4.35, 0.95, 0);
  f.ink(0x5a4632, M.wood).box(0, -0.22, 0, 0.3, 0.22, 0.9);
  f.ink(0x3a5a78, M.paint).box(0.12, 0.08, 0, 0.62, 0.34, 0.36, { r: 0.03 });
  if (f.q < 2) {
    f.ink(0x2c2e30, M.steel)
      .box(0.12, 0.42, 0, 0.5, 0.1, 0.24, { r: 0.02 })
      .lathe(
        [
          [0.02, -0.16],
          [0.15, -0.16],
          [0.15, -0.12],
          [0.02, -0.12],
        ],
        10,
        0.5,
        0.26,
        0,
      );
    f.ink(0x9c5a34, M.steel).tube(
      [
        [0, 0.3, 0.2],
        [0, 0.55, 0.28],
        [-0.1, 0.85, 0.28],
      ],
      0.035,
      5,
    );
    f.ink(0xb0a890, M.steel).rod([0.42, 0.3, 0], [1.5, 0.52, 0.12], 0.018, undefined, 4);
  }
  f.ink(0x8a8e90, M.steel).rod([-0.2, 0.22, 0], [-3.9, 0.42, 0], 0.034, 0.028, f.q > 1 ? 3 : 6);
  if (f.q < 2) for (const a of [0, PI / 2, PI, PI * 1.5]) f.push().move(-3.9, 0.42, 0).tilt(a, 0).ink(0xb08a3c, M.steel).quad([-0.03, 0.02, -0.02], [0.05, 0.02, 0.03], [0.05, 0.17, 0.07], [-0.03, 0.17, -0.06]).pop(); // prettier-ignore
  f.pop();
  if (f.q < 2) {
    // life jackets, a can of petrol, a coil of rope
    for (const [x, w, c] of [
      [-1.6, 0.5, 0xf06a1c],
      [-1.25, 0.55, 0xf06a1c],
      [0.4, -0.5, 0xf08a1c],
    ])
      f.ink(c, M.cloth).box(x, 0.66, w, 0.3, 0.13, 0.26, { r: 0.04 });
    f.ink(0x2a5a9a, M.plastic).box(-3.6, 0.34, 0.3, 0.34, 0.36, 0.2, { r: 0.03 });
    for (let k = 0; k < 3; k++) f.ink(0xc8b890, M.weave).tube(Array.from({ length: 11 }, (_, i) => [3.35 + 0.19 * cos((i / 10) * TAU), 0.5 + k * 0.04, 0.19 * sin((i / 10) * TAU)]), 0.022, 4); // prettier-ignore
  }
}
// ---- the small inshore boat of the Gulf, 6.4 m, painted all over, high at both ends ----
const kolae = (t) => [
  3.2 * t,
  0.02 + 0.55 * abs(t) ** 3.4,
  0.68 + 0.5 * abs(t) ** 2.6 * (t > 0 ? 1.25 : 0.75),
  0.84 * (1 - abs(t) ** 2.6) ** 0.7 + 0.03,
];
function gulfBoat(f) {
  hull(f, kolae, [[0.4, 0x8a2f26, M.paint], [0.62, 0xf0ead8, M.paint], [0.84, TINT, M.paint], [0.93, 0xf2c838, M.paint], [1, 0xb83a2c, M.paint]], 0x5f9aa0, { n: 14, floor: 0.28 }); // prettier-ignore
  f.ink(TINT, M.paint).box(3.2, 1.05, 0, 0.12, 0.42, 0.1, { top: 0.7 });
  f.ink(0xa88458, M.wood);
  for (const x of [-1.6, 0, 1.5]) f.box(x, 0.5, 0, 0.22, 0.045, 1.52 * (1 - abs(x / 3.2) ** 2.6) ** 0.7);
  if (f.q > 2) return;
  // nets in a heap with their floats, two lamps on a post, crab traps
  const R = rnd(5);
  f.ink(0x2f7a78, M.weave).ball(-0.8, 0.42, 0, 0.62, 0.3, 0.5, f.q ? 6 : 10);
  if (f.q < 2) for (let i = 0; i < 16; i++) { const a = R() * TAU, r = R.in(0.3, 0.55); f.ink(i % 3 ? 0xf2f0e8 : 0xe8582c, M.plastic).ball(-0.8 + cos(a) * r, 0.5 + 0.22 * (1 - r), sin(a) * r * 0.8, 0.05, 0.04, 0.04, 5); } // prettier-ignore
  f.ink(0x9a7a4c, M.wood).rod([1.2, 0.3, 0.5], [1.2, 1.9, 0.5], 0.025, undefined, 4);
  f.hang(
    (_, y) => max(0, (1.9 - y) * 1.5),
    () => f.ink(0xd83a3a, M.cloth).sheet([1.2, 1.88, 0.5], [0.72, 1.84, 0.5], [0.76, 1.52, 0.5], [1.2, 1.5, 0.5], 3, 2),
  );
  for (let k = 0; k < (f.q ? 1 : 3); k++)
    f.ink([0x3a6a4a, 0x35506a, 0x7a4a34][k], M.weave).box(0.75 + 0.05 * k, 0.32 + 0.17 * k, -0.2, 0.62, 0.15, 0.42, { r: 0.02 });
  f.ink(0x6a6e72, M.steel)
    .box(-2.5, 0.62, 0, 0.4, 0.3, 0.3, { r: 0.02 })
    .rod([-2.6, 0.8, 0], [-4.8, 0.72, 0.1], 0.025, undefined, 4);
}
// ---- the squid boat of the Gulf, 13 m, riding at anchor: a cabin aft, booms full of green lamps for the night ----
const squidder = (t) => [6.5 * t, -0.85 + 1.7 * max(0, t) ** 3.2 + 0.3 * max(0, -t) ** 3, 0.95 + 1.25 * max(0, t) ** 2.2 + 0.35 * max(0, -t) ** 2, 1.85 * (1 - max(0, t) ** 2.8) ** 0.7 * (1 - 0.14 * max(0, -t) ** 3) + 0.04]; // prettier-ignore
function squidBoat(f) {
  hull(f, squidder, [[0.5, 0x7a2a24, M.paint], [0.78, TINT, M.paint], [0.88, 0xf2eee0, M.paint], [1, 0xc8382c, M.paint]], 0x6f9a92, { n: 14, floor: 0.45 }); // prettier-ignore
  f.ink(0xf0ece0, M.paint).box(-3.2, 0.5, 0, 3.4, 2.15, 2.3, { r: 0.05 });
  f.ink(0x2a7a8a, M.paint).box(-3.05, 2.65, 0, 4.2, 0.1, 2.8, { r: 0.02 });
  f.ink(0x1c2c34, M.glass);
  for (const w of [-1.16, 1.16]) for (const x of [-4.2, -3.2, -2.2]) f.box(x, 1.65, w, 0.62, 0.55, 0.03);
  f.box(-1.49, 1.65, 0, 0.03, 0.55, 1.6);
  // mast, stays, the booms and their lamps
  f.ink(0x9a9ea0, M.steel).rod([0.4, 0.45, 0], [0.4, 5.2, 0], 0.06, 0.04, 5);
  const booms = [[-1.4, 2.9], [1.8, 2.7]]; // prettier-ignore
  for (const [x, y] of booms)
    for (const w of [-1, 1]) {
      f.ink(0x9a9ea0, M.steel)
        .rod([x, 1.5, w * 1.4], [x, y + 0.5, w * 4.3], 0.035, undefined, 4)
        .rod([0.4, 5.1, 0], [x, y + 0.5, w * 4.3], 0.012, undefined, 3);
      const n = f.q > 1 ? 3 : 6;
      for (let i = 0; i < n; i++) { const t = (i + 1) / n, z = w * mix(1.6, 4.2, t), Y = mix(1.6, y + 0.4, t) - 0.18; f.ink(0x8ef0a0, M.lamp).ball(x, Y, z, 0.085, 0.13, 0.085, f.q ? 5 : 8); } // prettier-ignore
    }
  f.lamp(1.8, 2.9, 0, 1.6).lamp(-1.4, 3, 0, 1.6);
  if (f.q > 2) return;
  f.ink(0x2f7a78, M.weave).ball(1.9, 0.75, 0, 1.1, 0.5, 0.95, f.q ? 7 : 11);
  for (const [x, w, c] of [[3.6, 0.4, 0x2a62a8], [3.5, -0.45, 0xd0762c], [-0.9, 1.1, 0x2a62a8]]) f.ink(c, M.plastic).box(x, 0.55, w, 0.7, 0.55, 0.5, { r: 0.04 }); // prettier-ignore
  for (const w of [-1.9, 1.9]) for (const x of [-2.5, 0, 2.5]) f.push().move(x, 0.55, w).ink(0x232527, M.rubber).tube(Array.from({ length: 9 }, (_, i) => [0.26 * cos((i / 8) * TAU), 0.26 * sin((i / 8) * TAU), 0]), 0.075, 5).pop(); // prettier-ignore
  f.hang(
    (x) => max(0, -5.6 - x) * 1.5,
    () => f.ink(0xe03a3a, M.cloth).sheet([-5.5, 3.2, 0], [-6.3, 3.16, 0], [-6.25, 2.72, 0], [-5.5, 2.7, 0], 3, 2),
  );
  f.ink(0x9a9ea0, M.steel).rod([-5.5, 1.1, 0], [-5.5, 3.3, 0], 0.025, undefined, 4);
  if (f.q < 2) f.ink(0xb8ac90, M.weave).rod([6.4, 1.9, 0], [9.6, -0.6, 0.3], 0.02, undefined, 3);
}
// ---- on the sand ----
function lounger(f, x, col) {
  f.push().move(x, 0, 0);
  f.ink(0x9a6a3c, M.wood);
  for (const w of [-0.3, 0.3]) f.box(w, 0.24, 0.12, 0.05, 0.07, 1.36);
  if (f.q < 3) for (const w of [-0.3, 0.3]) for (const z of [-0.5, 0.72]) f.box(w, 0, z, 0.05, 0.25, 0.05);
  const n = f.q ? 0 : 9;
  for (let i = 0; i < n; i++) f.box(0, 0.31, -0.5 + i * 0.155, 0.66, 0.02, 0.1);
  // the back is up; a mattress over both
  const back = [
    [-0.29, 0.4, -0.56],
    [0.29, 0.4, -0.56],
    [0.29, 0.86, -1.02],
    [-0.29, 0.86, -1.02],
  ];
  f.quad(...back.map(([a, b, c]) => [a, b - 0.09, c - 0.03]));
  if (!f.q) for (const w of [-0.26, 0.26]) f.rod([w, 0.72, -0.92], [w, 0.03, -0.82], 0.018, undefined, 4);
  f.ink(col, M.cloth).box(0, 0.33, 0.1, 0.58, 0.07, 1.32, { r: f.q ? 0 : 0.025 });
  f.push()
    .move(0, 0.37, -0.56)
    .tilt(-PI / 4)
    .box(0, 0, -0.33, 0.58, 0.07, 0.66, { r: f.q ? 0 : 0.025 })
    .pop();
  if (f.q < 2)
    f.push()
      .move(0, 0.8, -0.87)
      .tilt(-PI / 4)
      .ink(0xf4f0e4, M.cloth)
      .box(0, 0, 0, 0.44, 0.09, 0.2, { r: 0.03 })
      .pop();
  f.pop();
}
export const BEACH = {
  longtail,
  gulfBoat,
  squidBoat,
  // two loungers under a parasol, a small table between them
  loungers: (f) => {
    lounger(f, -0.62, TINT);
    lounger(f, 0.62, TINT);
    f.always(() => umbrella(f, 0, -0.62, 2.35, 1.35, TINT, 0xf4efe2, { n: f.q > 1 ? 6 : 8, seed: 3 }));
    if (f.q > 1) return;
    f.ink(0x9a6a3c, M.wood).box(0, 0.36, 0.05, 0.38, 0.03, 0.36).rod([0, 0, 0.05], [0, 0.36, 0.05], 0.03, undefined, 5);
    // a coconut to drink
    f.ink(0x6f9a3c, M.fruit).ball(0.05, 0.47, 0.05, 0.085, 0.09, 0.085, 8).ink(0xf2ecd8, M.fruit).disc(0.05, 0.553, 0.05, 0.045, 0, 8, 'y');
    f.ink(0xe84a7a, M.plastic).rod([0.05, 0.52, 0.05], [0.1, 0.68, 0.06], 0.005, undefined, 3);
  },
  // two towels on the sand under a parasol stuck into it, a bag and two pairs of sandals; and one towel by itself
  towels: (f) => {
    for (const s of [-1, 1]) towel(f, s * 0.62, 0.05 * s, s > 0 ? TINT : 0xf2ead8, s > 0 ? 0xf2ead8 : TINT);
    f.always(() => umbrella(f, 0, -0.72, 2.1, 1.25, TINT, 0xf4efe2, { n: f.q > 1 ? 6 : 8, seed: 5, foot: false, lean: 0.08 }));
    if (f.q > 1) return;
    f.ink(0xc8a468, M.wood).box(0.02, 0.02, -0.4, 0.26, 0.24, 0.16, { r: f.q ? 0 : 0.03 });
    sandals(f, 0.62, 1.12);
    sandals(f, -0.6, 1.2);
  },
  towel: (f) => {
    towel(f, 0, 0, TINT, 0xf2ead8);
    if (f.q < 2) sandals(f, 0.62, 0.7);
  },
  // the same place out of season or at night: chairs stacked, the parasol shut
  loungersShut: (f) => {
    f.ink(0x9a6a3c, M.wood);
    for (let i = 0; i < 4; i++) f.box(-0.3, 0.02 + i * 0.17, 0, 0.62, 0.05, 1.7);
    f.ink(TINT, M.cloth).box(-0.3, 0.7, 0, 0.6, 0.3, 1.3, { r: f.q ? 0 : 0.06 });
    f.ink(0xf0ece2, M.paint).rod([0.5, 0, 0], [0.5, 2.5, 0], 0.025, undefined, 5);
    f.ink(TINT, M.cloth).lathe([[0.05, 1.05], [0.13, 1.2], [0.1, 1.9], [0.03, 2.45]], f.q > 1 ? 5 : 8, 0.5, 0, 0);
  },
  // a bar of bamboo under a roof of palm leaves; the counter looks at the sea
  beachBar: (f) => {
    const R = rnd(9),
      BAM = 0xb8945a;
    f.ink(BAM, M.weave);
    for (const x of [-2.1, 2.1]) for (const z of [-1.2, 1.2]) f.ink(BAM, M.wood).rod([x, -0.6, z], [x, 2.35, z], 0.055, undefined, f.q > 1 ? 4 : 7);
    // counter and its front of split bamboo
    f.ink(0x7a5230, M.wood).box(0, 1.02, 1.05, 4.5, 0.07, 0.55, { r: f.q ? 0 : 0.015 });
    if (f.q > 1) f.ink(BAM, M.wood).box(0, -0.5, 1.1, 4.2, 1.52, 0.08);
    else for (let i = 0; i < 40; i++) f.ink([0xb8945a, 0xa8844c, 0xc4a468][i % 3], M.wood).rod([-2.06 + i * 0.1055, -0.5, 1.12], [-2.06 + i * 0.1055, 1.02, 1.12], 0.05, undefined, f.q ? 3 : 5);
    f.ink(0x8a6438, M.wood).box(0, -0.6, -1.2, 4.2, 2.5, 0.06);
    // the roof: two slopes of leaves in rows, ragged at the edge
    f.always(() => {
      const rows = [9, 6, 3, 1][f.q],
        n = [46, 22, 8, 1][f.q];
      for (const s of [-1, 1])
        for (let r = 0; r < rows; r++) {
          const at = (t) => [3.25 - 1.15 * t - 0.06 * sin(t * PI), 0.02 + 2.05 * t], // up, out
            [y0, z0] = at(r / rows),
            [y1, z1] = at((r + 1.75) / rows),
            up = 0.03 * (rows - r > 1 ? 1 : 1.6);
          for (let i = 0; i < n; i++) {
            const x0 = -2.75 + (5.5 * i) / n,
              x1 = -2.75 + (5.5 * (i + 1.35)) / n,
              d = f.q > 1 ? 0 : R.in(-0.09, 0.07),
              k = f.q > 2 ? 0.8 : R.in(0.62, 1) * (0.86 + (0.14 * r) / rows),
              ink = (round(0x8f * k) << 16) | (round(0x78 * k) << 8) | round(0x52 * k);
            f.ink(ink, M.leaf).quad([x0, y0, s * z0], [x1, y0, s * z0], [x1 - 0.02, y1 + up - 0.4 * d, s * (z1 + d)], [x0 + 0.02, y1 + up - 0.4 * d, s * (z1 + d)]);
          }
        }
    });
    f.ink(BAM, M.wood).rod([-2.8, 3.28, 0], [2.8, 3.28, 0], 0.06, undefined, 5);
    if (f.q > 2) return;
    // shelves with bottles, a board, lamps in a row
    f.ink(0x7a5230, M.wood);
    for (const y of [1.25, 1.62]) f.box(0, y, -1.05, 3.6, 0.03, 0.24);
    if (f.q < 2) for (let i = 0; i < 26; i++) bottle(f, -1.65 + (i % 13) * 0.27, i < 13 ? 1.28 : 1.65, -1.05, 0.035, 0.25, [0x2f6a3a, 0x7a3a1c, 0xd8c890, 0x2a4a7a, 0xb83a3a][Math.floor(R() * 5)]); // prettier-ignore
    for (let i = 0; i < 4; i++) stool(f, -1.65 + i * 1.1, 1.75, [0x8a5c34, 0x9a6c3c][i % 2], 0.68);
    for (let i = 0; i < 9; i++) f.ink([0xffc878, 0xff8a5a, 0x8ad8ff][i % 3], M.lamp).ball(-2.2 + i * 0.55, 2.06 - 0.09 * sin((i * PI) / 4) ** 2, 2.08, 0.055, 0.07, 0.055, 6);
    f.lamp(-1.2, 2, 1.4, 1.1).lamp(1.2, 2, 1.4, 1.1).lamp(0, 2, -0.6, 0.8);
    if (f.q < 2) {
      f.ink(0x6f9a3c, M.fruit);
      for (const [x, y, z] of [[1.3, 1.17, 1.05], [1.5, 1.17, 1.1], [1.4, 1.17, 0.9], [1.4, 1.32, 1.02]]) f.ball(x, y, z, 0.09, 0.095, 0.09, 7); // prettier-ignore
      f.ink(0xc83a2c, M.plastic).box(-1.5, 1.09, 0.95, 0.5, 0.32, 0.32, { r: 0.03 });
    }
  }, // prettier-ignore
  // a coconut palm that leans far out over the sand, a swing on two ropes under it; the crown is 6 m out towards the sea
  swingPalm: (f) => {
    const R = rnd(17),
      at = (t) => [0.25 * sin(t * 3), 0.1 + 6.6 * t ** 1.25, 6.2 * t ** 0.85 - 0.3 * t],
      n = f.q > 2 ? 3 : f.q > 1 ? 5 : 11,
      P = Array.from({ length: n + 1 }, (_, i) => at(i / n));
    f.ink(0x8a7a64, M.bark).tube(P, P.map((_, i) => mix(0.2, 0.115, i / n) + (i ? 0 : 0.09)), f.q > 1 ? 5 : 9, true);
    const [X, Y, Z] = at(1),
      leaves = f.q > 2 ? 9 : f.q > 1 ? 13 : 19;
    f.always(() => {
      for (let i = 0; i < leaves; i++) {
        const a = i * 2.399 + R.in(-0.2, 0.2),
          up = mix(1.05, -0.45, i / leaves),
          len = R.in(3.1, 3.9),
          m = f.q > 2 ? 2 : f.q > 1 ? 4 : 6,
          rib = (t) => [cos(a) * len * t * cos(up * (1 - t * 0.4)), sin(up) * len * t * 0.8 - 1.75 * t * t + 0.1, sin(a) * len * t * cos(up * (1 - t * 0.4))],
          col = i > leaves - 3 ? 0x9a8444 : [0x4f7a2a, 0x5f8a30, 0x456f28][i % 3];
        f.push().move(X, Y, Z);
        f.hang((x, y, z) => min(1, Math.hypot(x, z) / 5), () => {
          // both halves hang from the rib like a roof; near by they are cut into single leaflets
          for (let j = 0; j < m; j++) {
            const t0 = 0.08 + (0.92 * j) / m, t1 = 0.08 + (0.92 * (j + 1)) / m, A = rib(t0), B = rib(t1); // prettier-ignore
            for (const s of [-1, 1]) {
              const w = (t) => 0.62 * sin(min(1, t * 1.25 + 0.12) * PI * 0.62) * (1 - 0.55 * t * t), k = [6, 4, 2, 1][f.q], thin = [0.55, 0.62, 0.7, 1][f.q]; // prettier-ignore
              for (let l = 0; l < k; l++) {
                const p = l / k, q = (l + thin) / k, e = (u, v, r) => { const T = mix(t0, t1, u); return [mix(A[0], B[0], u) - s * sin(a) * w(T) * r + cos(a) * 0.22 * r, mix(A[1], B[1], u) - 0.55 * w(T) * r, mix(A[2], B[2], u) + s * cos(a) * w(T) * r + sin(a) * 0.22 * r]; }; // prettier-ignore
                f.ink(col, M.leaf).quad(e(p, 0, 0), e(q, 0, 0), e(q - 0.12 / k, 0, 1), e(p + 0.12 / k, 0, 1));
              }
            }
          }
        });
        f.pop();
      }
    });
    if (f.q < 3) for (let i = 0; i < 6; i++) f.ink(i % 2 ? 0x7a9a3a : 0xa88a3c, M.fruit).ball(X + 0.24 * cos(i * 1.05), Y - 0.2, Z + 0.24 * sin(i * 1.05), 0.12, 0.15, 0.12, f.q ? 5 : 8);
    // the swing
    const [sx, sy, sz] = at(0.62);
    f.ink(0xd8c8a0, M.weave);
    for (const w of [-0.3, 0.3]) f.rod([sx + w, sy, sz], [sx + w, 0.52, sz], 0.014, undefined, 4);
    f.ink(0x8a5c34, M.wood).box(sx, 0.47, sz, 0.78, 0.045, 0.24);
  }, // prettier-ignore
  // a net between two posts, the court marked with blue tape; the net runs along z
  volley: (f) => {
    f.ink(0xc8a468, M.wood);
    for (const z of [-4.6, 4.6]) {
      f.rod([0, 0, z], [0, 2.55, z], 0.05, undefined, f.q > 1 ? 4 : 7);
      if (f.q < 2) f.ink(0xe8e4d8, M.weave).rod([0, 2.45, z], [0, 0, z * 1.32], 0.01, undefined, 3).ink(0xc8a468, M.wood);
    }
    const sag = (z) => 0.09 * (1 - (z / 4.6) ** 2);
    const m = f.q > 1 ? 4 : 12;
    f.always(() => {
      for (let i = 0; i < m; i++) {
        const a = -4.5 + (9 * i) / m, b = -4.5 + (9 * (i + 1)) / m; // prettier-ignore
        for (const [y, h, c] of [[2.36, 0.07, 0xf6f4ec], [1.42, 0.05, 0xf6f4ec]]) f.ink(c, M.cloth).quad([0, y - sag(a), a], [0, y - sag(b), b], [0, y + h - sag(b), b], [0, y + h - sag(a), a]); // prettier-ignore
      }
    });
    f.ink(0x2c3438, M.weave);
    if (f.q < 2) {
      const n = f.q ? 30 : 60, k = f.q ? 4 : 7; // prettier-ignore
      for (let i = 1; i < n; i++) { const z = -4.5 + (9 * i) / n; f.quad([0, 1.45 - sag(z), z - 0.006], [0, 1.45 - sag(z), z + 0.006], [0, 2.38 - sag(z), z + 0.006], [0, 2.38 - sag(z), z - 0.006]); } // prettier-ignore
      for (let j = 1; j < k; j++) for (let i = 0; i < m; i++) { const a = -4.5 + (9 * i) / m, b = -4.5 + (9 * (i + 1)) / m, y = 1.45 + (0.93 * j) / k; f.quad([0, y - sag(a), a], [0, y - sag(b), b], [0, y + 0.012 - sag(b), b], [0, y + 0.012 - sag(a), a]); } // prettier-ignore
      f.ink(0x2a6ad0, M.cloth);
      for (const x of [-6, 6]) f.flat(x, 0.03, 0, 0.06, 8);
      for (const z of [-4, 4]) f.flat(0, 0.03, z, 12, 0.06);
      f.ink(0xf2e8c0, M.plastic).ball(2.4, 0.11, 1.8, 0.108, 0.108, 0.108, 12);
    }
  },
  // three sea kayaks side by side, bows to the sea
  kayaks: (f) => {
    [[-0.95, 0xf0a020, 0.05], [0, TINT, -0.04], [0.98, 0xd8402c, 0.08]].forEach(([x, c, a], i) => {
      f.push().move(x, 0, i === 1 ? 0.3 : 0).turn(-PI / 2 + a);
      f.ink(c, M.plastic).hull([[-1.9, 0.26, 0.02, 0.03], [-1.6, 0.2, 0.17, 0.12], [-0.9, 0.17, 0.34, 0.16], [0, 0.16, 0.39, 0.165], [0.9, 0.17, 0.33, 0.16], [1.6, 0.22, 0.15, 0.12], [1.95, 0.3, 0.02, 0.03]], f.q > 1 ? 6 : f.q ? 8 : 14, true, 2.4); // prettier-ignore
      if (f.q < 2) {
        for (const s of [-0.75, 0.55]) f.ink(0x1c1e20, M.dark).disc(s, 0.327, 0, 0.27, 0, 12, 'y').ink(0x2a2c30, M.plastic).box(s - 0.27, 0.3, 0, 0.07, 0.24, 0.36, { r: 0.02 });
        f.ink(0xe8e4d8, M.steel).rod([-0.9, 0.37, 0.3], [0.95, 0.37, 0.22], 0.015, undefined, 5).ink(0x202428, M.plastic).box(1.1, 0.355, 0.21, 0.4, 0.02, 0.16).box(-1.05, 0.355, 0.31, 0.4, 0.02, 0.16);
      }
      f.pop();
    });
  },
  // a trunk the sea has brought, bleached, with its roots; and branches beside it
  driftwood: (f) => {
    const n = f.q > 1 ? 5 : 8,
      GREY = 0xa89c8a;
    f.ink(GREY, M.bark).tube([[-1.9, 0.16, 0.1], [-1, 0.2, -0.05], [0, 0.19, 0.03], [0.9, 0.24, -0.08], [1.6, 0.34, 0.05]], [0.08, 0.13, 0.16, 0.18, 0.2], n, true);
    if (f.q > 2) return;
    const R = rnd(4);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU, r = R.in(0.45, 0.8), x = 1.62; // prettier-ignore
      f.tube([[x, 0.34 + 0.12 * sin(a), 0.14 * cos(a)], [x + 0.25, max(0.03, 0.36 + 0.3 * r * sin(a)), 0.32 * r * cos(a) + 0.05], [x + 0.36 + 0.2 * R(), max(0.02, 0.38 + 0.75 * r * sin(a)), 0.85 * r * cos(a)]], [0.075, 0.045, 0.012], f.q ? 4 : 6); // prettier-ignore
    }
    f.tube([[-0.9, 0.22, 0], [-1.15, 0.5, 0.3], [-1.2, 0.62, 0.7]], [0.07, 0.045, 0.015], f.q ? 4 : 6);
    f.ink(0x9a8e7a, M.bark).tube([[-0.6, 0.04, 0.9], [0.2, 0.07, 0.75], [1, 0.05, 1]], [0.02, 0.04, 0.015], 5).tube([[0.2, 0.07, 0.75], [0.55, 0.12, 0.45]], [0.025, 0.01], 4);
  }, // prettier-ignore
  // six metres of the line where the last tide turned: dry weed, shells, bits of coral, twigs, a coconut
  tideLine: (f) => {
    const R = rnd(23),
      line = (x) => 0.22 * sin(x * 1.1) + 0.08 * sin(x * 3.3);
    // tangles of thin dry blades, thick here and thin there, never a slab
    const n = f.q > 1 ? 26 : f.q ? 60 : 110;
    for (let i = 0; i < n; i++) {
      const heap = Math.floor(R() * 7), x = -2.8 + heap * 0.92 + R.in(-0.5, 0.5) * (0.4 + R()); // prettier-ignore
      f.ink([0x4a3e26, 0x5f5232, 0x3a3420, 0x76664a][i % 4], M.leaf);
      const z = line(x) + R.in(-0.09, 0.09), a = R() * TAU, l = R.in(0.04, 0.13), w = R.in(0.006, 0.016), y = 0.006 + 0.02 * R(); // prettier-ignore
      f.push().move(x, y, z).turn(a).quad([-l, 0, -w], [l * 0.2, 0.012, -w - 0.02], [l, 0, w], [l * 0.1, 0.012, w - 0.012]).pop();
    }
    if (f.q > 1) return;
    for (let i = 0; i < (f.q ? 22 : 60); i++) {
      const x = R.in(-3, 3), z = line(x) + R.in(-0.35, 0.4), s = R.in(0.012, 0.035); // prettier-ignore
      f.ink([0xf0e6d4, 0xe8c8b0, 0xd8d0c4, 0xc89a80, 0xfaf4ea][Math.floor(R() * 5)], M.sheen).ball(x, s * 0.35, z, s, s * 0.6, s * 0.8, f.q ? 4 : 5);
    }
    for (let i = 0; i < 7; i++) { const x = R.in(-3, 3), z = line(x) + R.in(-0.2, 0.3), a = R() * TAU, l = R.in(0.12, 0.4); f.ink(0x8a7a62, M.bark).rod([x, 0.015, z], [x + cos(a) * l, 0.03, z + sin(a) * l], 0.009, 0.005, 4); } // prettier-ignore
    f.ink(0x7a5c3c, M.bark).ball(1.7, 0.08, line(1.7) + 0.3, 0.13, 0.1, 0.1, 8);
  },
  // somebody has walked here: ten prints, left and right, along x
  footprints: (f) => {
    if (f.q > 1) return;
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? 1 : -1, x = -3.1 + i * 0.68, z = s * 0.1 + 0.12 * sin(i * 0.5); // prettier-ignore
      stain(f, x, z, 0.24, 0.13, 0x4a3a26);
      stain(f, x + 0.13, z - s * 0.01, 0.13, 0.12, 0x4a3a26);
    }
  },
  // the flag of the guards and a ring on a post
  beachFlag: (f) => {
    f.ink(0xf0ece2, M.paint).rod([0, 0, 0], [0, 3.6, 0], 0.03, 0.022, 6);
    f.hang((x) => min(1, abs(x)), () => {
      f.ink(0xd82c2c, M.cloth).sheet([0, 3.5, 0], [0.95, 3.46, 0], [0.95, 3.13, 0], [0, 3.15, 0], 5, 1);
      f.ink(0xf4c820, M.cloth).sheet([0, 3.15, 0], [0.95, 3.13, 0], [0.95, 2.8, 0], [0, 2.8, 0], 5, 1);
    });
    if (f.q > 2) return;
    const ring = Array.from({ length: 13 }, (_, i) => [0.27 * cos((i / 12) * TAU), 1.35 + 0.27 * sin((i / 12) * TAU), 0.07]);
    for (let k = 0; k < 4; k++) f.ink(k % 2 ? 0xf4f0e8 : 0xe8541c, M.plastic).tube(ring.slice(k * 3, k * 3 + 4), 0.06, f.q ? 5 : 8);
    if (f.q < 2) tuft(f, 0, 0, 0.3, 8, 0.12);
  },
}; // prettier-ignore
