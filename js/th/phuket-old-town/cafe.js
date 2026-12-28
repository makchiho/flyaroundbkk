// The room of a coffee house behind its open front: a counter with its machine and cakes, a long bench under pictures, lamps over the tables.
// w wide, d deep, h high, the street at z = 0; H.menu(g) writes the board (index.js).
const { sin, cos, PI, floor } = Math;
const LOOKS = [
  { wood: 0x5a3a24, wall: 0xe9dfc8, low: 0x2f5a50, cloth: 0xb8522e, shade: 0xc89a4a },
  { wood: 0x3f2a1c, wall: 0xdfe6dc, low: 0x7a2a22, cloth: 0x2f6a78, shade: 0x2f5a50 },
  { wood: 0x7a5636, wall: 0xf0e4cc, low: 0x2c4a68, cloth: 0xc89a3a, shade: 0xa84a2c },
]; // prettier-ignore
/** which side the bench stands on: 1 or -1 */
export const benchOf = (H) => (H.seed % 2 ? 1 : -1);
/** where guests sit in it: [x, height, z, turn] from the middle of the front */
export function seatsOf(H, w) {
  const m = benchOf(H), b = m * (w / 2 - 0.36); // prettier-ignore
  return [-1.35, -2.0, -3.1].map((z) => [b, 0.45, z, -m * 90]).concat([[m * (w / 2 - 1.42), 0.45, -3.1, m * 90], [-m * (w / 2 - 0.62), 0.45, -2.25, 180]]); // prettier-ignore
}
const cup = (g, c = 0xf0ece0) => g.ink('glaze', c).round([[0.02, 0], [0.04, 0.02], [0.045, 0.065], [0.036, 0.06]], 8).ink('plain', 0x3a2012).round([[0.037, 0.055], [0, 0.056]], 8); // prettier-ignore
function chair(g, wood) {
  g.ink('teak', wood).box(0, 0.42, 0, 0.4, 0.035, 0.4, { under: true });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x * 0.17, 0, z * 0.17, 0.032, 0.42, 0.032, { no: 'Y' }); // prettier-ignore
  if (g.fine) g.tube([[-0.18, 0.42, -0.18, 0.016], [-0.17, 0.82, -0.22, 0.016], [0, 0.9, -0.23, 0.016], [0.17, 0.82, -0.22, 0.016], [0.18, 0.42, -0.18, 0.016]], 5, { smooth: 2, caps: false }); // prettier-ignore
}
export function cafe(g, H, { w, d, h }) {
  const a = w / 2, L = LOOKS[H.seed % 3], m = benchOf(H); // prettier-ignore
  // floor of small tiles, wainscot, plaster above it, boards overhead
  g.ink('terrazzo', 0xc8c0b0, { age: 0.25 }).quad([-a, 0.01, 0], [a, 0.01, 0], [a, 0.01, -d], [-a, 0.01, -d], { ao: 0.6 });
  g.ink('paint', L.wall, { age: 0.2, glow: 0.8 }).quad([-a, 0, -d], [a, 0, -d], [a, h, -d], [-a, h, -d], { ao: 0.6 });
  g.both((g) => {
    g.quad([a, 0, -d], [a, 0, -0.2], [a, h, -0.2], [a, h, -d], { ao: 0.62 });
    g.ink('teak', L.low, { q: 1, glow: 0.6 }).box(a - 0.03, 0, -d / 2 - 0.1, 0.06, 1.05, d - 0.3).ink('teak', L.wood).box(a - 0.05, 1.05, -d / 2 - 0.1, 0.1, 0.05, d - 0.3); // prettier-ignore
    g.ink('paint', L.wall, { age: 0.2, glow: 0.8 });
  });
  g.solid(false)
    .ink('teak', 0x8a6a48, { glow: 0.4 })
    .quad([-a, h, -d], [a, h, -d], [a, h, -0.2], [-a, h, -0.2], { ao: 0.5 })
    .solid(true);
  if (g.fine) for (let i = 0; i < 5; i++) g.ink('teak', L.wood).box(0, h - 0.16, -0.8 - i * 1.25, w, 0.16, 0.1, { under: true });
  // the bench along one wall, cushions on it and at its back, small tables before it
  const b = m * (a - 0.33);
  g.ink('teak', L.wood, { q: 1 }).box(b, 0, -2.3, 0.54, 0.36, 3.1).ink('cloth', L.cloth, { glow: 0.5 }).box(b, 0.36, -2.3, 0.52, 0.09, 3.06); // prettier-ignore
  if (g.close) for (let i = 0; i < 5; i++) g.ink('cloth', [L.cloth, 0xe8dcc0, L.low][i % 3], { glow: 0.5 }).push().move(m * (a - 0.14), 0.66, -1.0 - i * 0.65).roll(m * 12).box(0, -0.19, 0, 0.07, 0.38, 0.38).ball(0, 0, 0, 0.075, 0.17, 0.17, 8).pop(); // prettier-ignore
  const small = (x, z, k) => g.at(x, 0, z, 0, 1, (g) => {
    g.ink('marble', 0xe8e4da).round([[0.29, 0.7], [0.3, 0.73], [0, 0.73]], g.close ? 14 : 8).ink('metal', 0x2a2c2c).round([[0.19, 0], [0.17, 0.03], [0.03, 0.05], [0.025, 0.7]], 7); // prettier-ignore
    if (!g.close) return;
    g.at(-0.1, 0.735, 0.06, 0, 1, (g) => cup(g)), g.at(0.11, 0.735, -0.08, 0, 1, (g) => (k % 2 ? cup(g, L.low) : g.ink('glass', 0xc87a3a, { p: 0.5 }).round([[0.03, 0], [0.038, 0.13], [0, 0.13]], 8))); // prettier-ignore
    if (k % 2 === 0) g.ink('glaze', 0xf0ece0).round([[0.05, 0.735], [0.09, 0.75], [0, 0.752]], 10).ink('plain', 0x9a5a2a).box(0.0, 0.752, 0, 0.07, 0.045, 0.06); // prettier-ignore
  }); // prettier-ignore
  [-1.35, -2.0 - 0.02, -3.1].forEach((z, k) => k !== 1 && small(m * (a - 0.9), z - (k ? 0 : 0.32), k));
  g.at(m * (a - 1.42), 0, -3.1, m * 90, 1, (g) => chair(g, L.wood));
  g.at(m * (a - 1.42), 0, -1.67, m * 90, 1, (g) => chair(g, L.wood));
  // pictures over the bench: fields of colour, hills, a sun; nobody's painting
  if (g.fine)
    for (let i = 0; i < 4; i++)
      g.at(m * (a - 0.02), 1.55 + 0.12 * (i % 2), -0.95 - i * 0.88, -m * 90, 1, (g) => {
        const W = 0.27 + 0.05 * (i % 2), T = 0.72 - 0.12 * (i % 2); // prettier-ignore
        g.ink('teak', 0x2a2019).box(0, 0, 0.01, W * 2 + 0.08, T + 0.08, 0.04).ink('plain', [0xe8c890, 0xb8d0d4, 0xe0a080, 0xd8d4b0][i], { glow: 0.8 }).quad([-W, 0.04, 0.035], [W, 0.04, 0.035], [W, T + 0.04, 0.035], [-W, T + 0.04, 0.035]); // prettier-ignore
        if (g.close) g.ink('plain', [0x2f6a78, 0x3a5a3a, 0x7a2a22, 0x2c4a68][i], { glow: 0.8 }).tri([-W, 0.04, 0.038], [W, 0.04, 0.038], [-W * 0.3, T * 0.62, 0.038]).tri([-W * 0.2, 0.04, 0.041], [W, 0.04, 0.041], [W, T * 0.5, 0.041]).ball(W * 0.35, T * 0.76, 0.037, 0.065, 0.065, 0.004, 12); // prettier-ignore
      });
  // the counter across the back: slats, marble, the machine, cups, cakes in the light of their own lamp
  const x0 = -m * (a - 0.05), l = w * 0.72, cx = x0 + (m * l) / 2, z = -d + 1.75; // prettier-ignore
  g.ink('teak', L.wood, { q: 1 })
    .box(cx, 0, z, l, 1.02, 0.6)
    .ink('marble', 0xe8e4da)
    .box(cx, 1.02, z, l + 0.08, 0.05, 0.72, { under: true });
  if (g.close) for (let i = 0; i < 22; i++) g.ink('teak', i % 2 ? L.low : L.wood).box(cx + ((i + 0.5) / 22 - 0.5) * l, 0.08, z + 0.31, l / 22 - 0.02, 0.9, 0.03); // prettier-ignore
  if (g.fine) {
    g.at(cx - m * l * 0.22, 1.07, z - 0.02, 0, 1, (g) => {
      g.ink('steel', 0xc8ccd0).box(0, 0.05, 0, 0.78, 0.12, 0.46).box(0, 0.17, -0.13, 0.78, 0.22, 0.2).box(0, 0.39, 0, 0.82, 0.14, 0.48, { under: true }).ink('plain', L.cloth).box(0, 0.42, 0.245, 0.6, 0.07, 0.01); // prettier-ignore
      if (g.close) {
        for (const x of [-0.2, 0.2]) g.ink('steel').round([[0.05, 0.31], [0.05, 0.39]], 9, { at: [x, 0.08] }).ink('teak', 0x2a1a12).beam([x, 0.32, 0.12], [x, 0.3, 0.3], 0.025); // prettier-ignore
        for (let i = 0; i < 12; i++) g.at(-0.3 + (i % 6) * 0.12, 0.53, i > 5 ? 0.12 : -0.04, 0, 1, (g) => cup(g, i % 5 ? 0xf0ece0 : L.low)); // prettier-ignore
      }
    });
    g.at(cx + m * l * 0.24, 1.07, z, 0, 1, (g) => {
      g.ink('teak', L.wood).box(0, 0, 0, 0.95, 0.04, 0.44).box(0, 0.44, 0, 0.95, 0.04, 0.44, { under: true }).both((g) => g.box(0.46, 0.04, 0, 0.03, 0.4, 0.44)).ink('lamp', 0xffd8a0, { glow: 0.6 }).box(0, 0.425, 0.12, 0.85, 0.012, 0.03, { under: true }); // prettier-ignore
      if (g.close) for (const [x, c, t] of [[-0.29, 0x6a3a1e, 0xf0e0c8], [0.0, 0xe8c87a, 0xc83a3a], [0.29, 0x7a9a4a, 0xf4ecd8]]) { g.ink('glaze', 0xf4f0e6).round([[0.05, 0.04], [0.06, 0.1], [0.14, 0.115], [0, 0.117]], 12, { at: [x, 0] }).ink('plain', c, { glow: 0.4 }).round([[0.115, 0.117], [0.115, 0.2], [0, 0.202]], 14, { at: [x, 0] }); for (let i = 0; i < 7; i++) g.ink('plain', t, { glow: 0.4 }).ball(x + 0.085 * cos((i / 7) * 2 * PI), 0.213, 0.085 * sin((i / 7) * 2 * PI), 0.018, 0.018, 0.018, 5); } // prettier-ignore
    });
    // shelves on the back wall, the board of prices between them
    for (const y of [1.55, 2.0]) {
      g.ink('teak', L.wood).box(cx + m * l * 0.27, y, -d + 0.16, l * 0.44, 0.04, 0.26, { under: true });
      if (g.fine && !g.close) for (let i = 0; i < 7; i++) { const e = (i + floor(y * 2)) % 3; g.ink(e ? 'glaze' : 'leaf', e ? [L.low, 0xe8dcc0, L.cloth, 0xb8c0b0][(i * 3 + floor(y * 5)) % 4] : 0x4a7a3a).box(cx + m * l * 0.27 + ((i + 0.5) / 7 - 0.5) * l * 0.42, y + 0.04, -d + 0.17, e ? 0.12 : 0.17, e ? 0.24 : 0.28, 0.12, { no: 'Yz' }); } // prettier-ignore
      if (g.close) for (let i = 0; i < 7; i++) { const X = cx + m * l * 0.27 + ((i + 0.5) / 7 - 0.5) * l * 0.42; if ((i + floor(y * 2)) % 3) g.ink('glaze', [L.low, 0xe8dcc0, L.cloth, 0xb8c0b0][(i * 3 + floor(y * 5)) % 4]).round([[0.05, 0], [0.07, 0.05], [0.065, 0.2], [0.04, 0.23], [0.045, 0.26]].map(([r, q]) => [r, y + 0.04 + q]), 8, { at: [X, -d + 0.17] }); else g.ink('leaf', 0x4a7a3a, { q: 0.6 }).ball(X, y + 0.2, -d + 0.18, 0.1, 0.13, 0.1, 7).ink('glaze', 0xa8562e).round([[0.05, y + 0.04], [0.07, y + 0.13]], 8, { at: [X, -d + 0.17] }); } // prettier-ignore
    }
    if (H.menu) g.at(cx - m * l * 0.2, 1.5, -d + 0.05, 0, 1, (g) => H.menu(g));
  }
  // lamps: brass over the counter, woven shades over the bench
  const hang = (x, y, Z, r, c, mat) => {
    g.ink(mat, c, { glow: 0.5 }).round([[r, y], [r * 0.75, y + r * 0.55], [r * 0.2, y + r * 0.85], [0.02, y + r]], g.close ? 14 : 8, { at: [x, Z] }).round([[0.02, y + r * 0.98], [r * 0.2, y + r * 0.83], [r * 0.74, y + r * 0.53], [r * 0.99, y]], g.close ? 14 : 8, { at: [x, Z] }); // prettier-ignore
    g.ink('lamp', 0xffe0b0, { p: 0 })
      .ball(x, y + r * 0.25, Z, 0.07, 0.08, 0.07, 8)
      .ink('metal', 0x2a2a28)
      .box(x, y + r, Z, 0.012, h - y - r, 0.012);
  };
  g.solid(false);
  for (const k of [-0.3, 0, 0.3]) hang(cx + k * l, 2.05, z, 0.17, L.shade, 'gilt');
  for (const Z of [-1.6, -3.1]) hang(m * (a - 0.95), 1.95, Z, 0.25, 0xc8a468, 'bamboo');
  g.solid(true);
}
