// The wall that somebody has painted by hand: sea, sand, fish, a turtle, a long-tail. All flat shapes, 0 .. h high, w wide round x = 0, z a little apart.
const { sin, cos, PI } = Math;
/** a flat shape from its corners [x, y], seen from +z */
const flat = (g, c, L, z) => {
  g.ink('plain', c, { age: 0.25 });
  for (let i = 1; i + 1 < L.length; i++) g.tri([...L[0], z], [...L[i], z], [...L[i + 1], z]);
};
export const disc = (g, c, x, y, a, b, z, n = 14, turn = 0) =>
  flat(g, c, Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, u = a * cos(t), v = b * sin(t); return [x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn)]; }), z); // prettier-ignore
// a fish looking to +x (s 1) or -x: body, tail, fins, bands, eye
function fish(g, x, y, l, s, c, band, z) {
  const X = (a) => x + s * a * l, L = (c, q, k) => flat(g, c, s > 0 ? q : [...q].reverse(), z + k); // prettier-ignore
  L(
    band,
    [
      [X(-0.36), y],
      [X(-0.62), y - 0.24 * l],
      [X(-0.55), y],
      [X(-0.62), y + 0.24 * l],
    ].map(([a, b]) => [a, b]),
    0.001,
  );
  L(
    band,
    [
      [X(-0.2), y + 0.2 * l],
      [X(0.18), y + 0.2 * l],
      [X(-0.02), y + 0.36 * l],
      [X(-0.24), y + 0.34 * l],
    ],
    0.001,
  );
  disc(g, c, x, y, 0.45 * l, 0.25 * l, z + 0.002, 18);
  for (const a of [-0.16, 0.1]) disc(g, band, X(a), y, 0.035 * l, 0.215 * l, z + 0.004, 10);
  disc(g, 0xffffff, X(0.29), y + 0.05 * l, 0.05 * l, 0.05 * l, z + 0.006, 10);
  disc(g, 0x14181c, X(0.3), y + 0.05 * l, 0.026 * l, 0.026 * l, z + 0.008, 8);
}
function turtle(g, x, y, l, z) {
  for (const [a, b, t] of [[0.3, 0.24, 0.7], [0.28, -0.24, -0.7], [-0.3, 0.17, 2.4], [-0.3, -0.17, -2.4]]) disc(g, 0x6a8a4a, x + a * l, y + b * l, 0.2 * l, 0.075 * l, z, 12, t); // prettier-ignore
  disc(g, 0x7a9a56, x + 0.47 * l, y, 0.13 * l, 0.09 * l, z + 0.001, 12);
  disc(g, 0x4a5a2c, x, y, 0.4 * l, 0.3 * l, z + 0.002, 20);
  for (const [a, b] of [[0, 0], [0.2, 0.1], [0.2, -0.1], [-0.2, 0.1], [-0.2, -0.1], [0, 0.19], [0, -0.19]]) disc(g, 0x9aa04e, x + a * l, y + b * l, 0.085 * l, 0.07 * l, z + 0.004, 6); // prettier-ignore
}
export function fishes(g, w, h) {
  const n = 28, X = (i) => -w / 2 + (w * i) / n; // prettier-ignore
  const wave = (c, y, a, k, z, y0 = 0) => {
    g.ink('plain', c, { age: 0.25 });
    for (let i = 0; i < n; i++)
      g.quad([X(i), y0, z], [X(i + 1), y0, z], [X(i + 1), y + a * sin((i + 1) * k), z], [X(i), y + a * sin(i * k), z]);
  };
  // the sea in three blues, the sand below
  wave(0x2a8aa4, h * 0.66, 0.05, 0.9, 0.002);
  wave(0x1f7490, h * 0.45, 0.06, 0.7, 0.004);
  wave(0xe8d6a4, h * 0.12, 0.05, 0.5, 0.006);
  if (!g.level) return;
  // corals
  for (const [x, c, s] of [
    [-2.35, 0xe8607a, 0.34],
    [-0.4, 0xf09a40, 0.26],
    [1.3, 0xc85a9a, 0.3],
    [2.45, 0xe8607a, 0.24],
  ])
    // prettier-ignore
    for (let k = -2; k < 3; k++) disc(g, c, x + k * s * 0.32, 0.3 + s * (1 - 0.12 * k * k), 0.07 * s * 3, s, 0.008 + 0.0005 * (k + 2), 12, -k * 0.24);
  fish(g, -1.5, 1.45, 1.15, 1, 0xf07a24, 0xfff4e4, 0.012);
  fish(g, 0.35, 1.2, 0.8, -1, 0xf4cc30, 0x1c2430, 0.012);
  fish(g, 1.85, 1.35, 0.95, -1, 0x2a5ad0, 0xf0d040, 0.012);
  fish(g, -0.35, 0.72, 0.42, 1, 0xf07a24, 0xfff4e4, 0.012);
  fish(g, -2.4, 0.95, 0.4, 1, 0xf4cc30, 0x1c2430, 0.012);
  turtle(g, 1, 0.62, 0.85, 0.012);
  for (let i = 0; i < 9; i++)
    disc(g, 0xd8f0f0, -0.75 + 0.07 * sin(i * 2), 1.5 + i * 0.09, 0.025 + 0.004 * i, 0.025 + 0.004 * i, 0.012, 8);
  // a long-tail on the horizon, the sun beside it
  disc(g, 0xf8d060, -2.2, 2.5, 0.26, 0.26, 0.001, 20);
  flat(g, 0x8a4a28, [[-1.75, 2.02], [-0.95, 2.02], [-0.6, 2.38], [-0.98, 2.16], [-1.8, 2.14]], 0.012); // prettier-ignore
}
