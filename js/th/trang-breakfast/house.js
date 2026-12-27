// The breakfast house: two bays broad, plaster below and boards above, its whole ground floor open to the street. Made up from what the old trading houses of the
// south have in common. The front stands at z = 0 and looks to +z; the hall goes back to -DEEP.
import { bench, kopi, table, chair, CHAIRS } from './food.js';
export const W = 10, DEEP = 11.4, H1 = 3.9, H2 = 3.1, FLOOR = 0.14; // prettier-ignore
/** the tables of the hall and the one on the pavement side: [x, z] */
export const TABLES = [[-3.1, -3.3], [3.1, -3.3], [0, -4.6], [-3.1, -5.9], [3.1, -5.9], [-0.4, -7.3], [2.1, -8.6]]; // prettier-ignore
const JADE = 0x7fb0a0, CREAM = 0xeee2c4, WOOD = 0x6a4a34, SHUT = 0x2f6a62; // prettier-ignore
const shutter = (g, s, w, h) => {
  g.ink('teak', SHUT, { q: 1, age: 0.45, glow: 0.35 }).box((s * w) / 2, 0, 0, w - 0.015, h, 0.045);
  if (g.close) for (let i = 0; i < 11; i++) g.box((s * w) / 2, 0.08 + (i * (h - 0.16)) / 11, 0.028, w - 0.13, 0.06, 0.02, { top: [1, 0.3], no: 'z' }); // prettier-ignore
};
/** the folding doors of the ground floor; side -1 or 1: only that half, folded when k < 1 */
export function doors(g) {
  const n = 12, w = (W - 0.9) / n, h = 2.75; // prettier-ignore
  for (let i = 0; i < n; i++) g.at((i - (n - 1) / 2) * w, FLOOR, 0.0, i % 2 ? 6 : -6, 1, (g) => { g.ink('teak', SHUT, { age: 0.5, glow: 0.3 }).box(0, 0.02, 0, w * 1.01, h - 0.03, 0.045); if (g.fine) for (const [a, b] of [[0.05, 0.32], [0.38, 0.95]]) g.box(0, h * a, 0.025, w * 0.68, h * (b - a), 0.02, { no: 'z' }); }); // prettier-ignore
}
export function house(g) {
  const a = W / 2, top = H1 + H2, d = DEEP; // prettier-ignore
  const wall = (o) => g.ink('paint', JADE, { age: 0.55, glow: 0.42, p: 0.35, ...o });
  // the shell: party walls, the back, the upper front of boards
  wall();
  for (const s of [-1, 1]) g.box(s * (a - 0.09), 0, -d / 2, 0.18, top, d, { no: 'yY' });
  g.box(0, 0, -d, W, top, 0.18, { no: 'yY' });
  g.ink('pantile', 0x9a5038, { age: 0.6 });
  const k = 0.46, m = -d / 2, e = 1.0, yr = top + 0.1 + (d / 2) * k, y0 = top + 0.1 - e * k; // prettier-ignore
  g.quad([-a, y0, e], [a, y0, e], [a, yr, m], [-a, yr, m]).quad([a, y0, -d - e], [-a, y0, -d - e], [-a, yr, m], [a, yr, m]); // prettier-ignore
  wall();
  for (const s of [-1, 1]) g.tri([s * a, top, -s * -0.0], [s * a, top, -d], [s * a, yr, m]).tri([s * a, top, -d], [s * a, top, 0], [s * a, yr, m]); // prettier-ignore
  if (!g.fine) {
    g.ink('room', 0x5a4030, { seed: 0.4 }).quad([-a + 0.3, 0, -0.5], [a - 0.3, 0, -0.5], [a - 0.3, H1 - 0.7, -0.5], [-a + 0.3, H1 - 0.7, -0.5]); // prettier-ignore
    g.ink('teak', WOOD, { q: 0.4, age: 0.6 }).quad([-a, H1 - 0.7, 0], [a, H1 - 0.7, 0], [a, top, 0], [-a, top, 0]);
    g.ink('teak', SHUT);
    for (let i = 0; i < 5; i++) g.quad([-4.4 + i * 1.84, H1 + 0.75, 0.03], [-3.0 + i * 1.84, H1 + 0.75, 0.03], [-3.0 + i * 1.84, top - 0.5, 0.03], [-4.4 + i * 1.84, top - 0.5, 0.03]); // prettier-ignore
    return;
  }
  // ---- under the tiles: rafters that show at the eaves, a gutter ----
  g.solid(false).ink('teak', 0x5a3c28, { age: 0.5, glow: 0.2 });
  g.quad([a, y0 - 0.03, e], [-a, y0 - 0.03, e], [-a, top + 0.06, 0], [a, top + 0.06, 0]);
  if (g.close) for (let i = 0; i < 21; i++) g.beam([-a + 0.2 + i * 0.48, top + 0.0, 0], [-a + 0.2 + i * 0.48, y0 - 0.07, e - 0.03], 0.05, 0.09); // prettier-ignore
  g.box(0, y0 - 0.1, e, W, 0.16, 0.03).ink('metal', 0x7a8482, { age: 0.5 }).box(0, y0 - 0.08, e + 0.07, W, 0.09, 0.11, { under: true }); // prettier-ignore
  g.ink('metal', 0x7a8482, { age: 0.5 }).box(a - 0.16, 0.1, 0.12, 0.08, y0 - 0.1, 0.08);
  g.ink('pantile', 0x9a5038, { age: 0.8 }).beam([-a, yr + 0.04, m], [a, yr + 0.04, m], 0.26, 0.16);
  g.solid(true);
  // ---- the front: posts of plaster, a beam, a band of pierced work, boards ----
  wall({ age: 0.4 });
  for (const s of [-1, 1]) g.box(s * (a - 0.22), 0, -0.02, 0.44, H1, 0.44).ink('paint', CREAM, { age: 0.4, glow: 0.5 }).box(s * (a - 0.22), 0, 0.02, 0.5, 0.5, 0.48).box(s * (a - 0.22), H1 - 0.3, 0.02, 0.52, 0.12, 0.5), wall({ age: 0.4 }); // prettier-ignore
  g.box(0, 2.95, 0, W - 0.8, 0.3, 0.3, { under: true }).box(0, 3.62, 0, W - 0.8, 0.28, 0.3, { under: true });
  if (g.close) for (let i = 0; i < 24; i++) g.box(-4.45 + i * 0.387, 3.25, 0, 0.07, 0.37, 0.12, { no: 'yY' });
  else g.box(0, 3.25, 0, W - 0.8, 0.37, 0.05);
  g.ink('teak', WOOD, { q: 0.4, age: 0.6, glow: 0.35 });
  if (g.close) for (let i = 0; i < 11; i++) g.box(0, H1 + (i * H2) / 11, 0.03 + 0.012 * (i % 2), W - 0.06, H2 / 11 - 0.012, 0.07, { no: 'z' }); // prettier-ignore
  g.quad([-a, H1, 0.02], [a, H1, 0.02], [a, top, 0.02], [-a, top, 0.02]);
  g.ink('teak', 0x4a3222, { age: 0.5 }).box(0, H1 - 0.02, 0.06, W, 0.13, 0.22, { under: true }).box(0, top - 0.12, 0.06, W, 0.14, 0.16, { under: true }); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const x = -3.7 + i * 1.85, w = 0.58, h = 1.65, ajar = [1, 0, 1, 1, 0][i]; // prettier-ignore
    g.at(x, H1 + 0.72, 0.09, 0, 1, (g) => {
      g.ink('room', 0x4a3424, { seed: 0.2 * i + 0.1 }).quad([-w, 0, 0.01], [w, 0, 0.01], [w, h, 0.01], [-w, h, 0.01]);
      g.ink('teak', 0xe4d8bc, { age: 0.4 }).box(0, h, 0.03, 2 * w + 0.16, 0.08, 0.08).box(0, -0.07, 0.05, 2 * w + 0.16, 0.07, 0.13, { under: true }).box(-w - 0.04, 0, 0.03, 0.08, h, 0.07).box(w + 0.04, 0, 0.03, 0.08, h, 0.07); // prettier-ignore
      for (const s of [-1, 1]) ajar ? g.at(s * w, 0, 0.09, s * (118 + 14 * ((i * 3) % 4)), 1, (g) => shutter(g, -s, w, h)) : g.at(s * w, 0, 0.06, 0, 1, (g) => shutter(g, -s, w, h)); // prettier-ignore
    });
  }
  // ---- the hall ----
  hall(g);
}
function hall(g) {
  const a = W / 2 - 0.19, d = DEEP - 0.12, h = H1 - 0.05, f = FLOOR; // prettier-ignore
  g.ink('tiles', 0xb88a6a, { age: 0.35 }).box(0, f - 0.2, -d / 2 + 0.2, 2 * a, 0.2, d + 0.6);
  g.ink('granite', 0x9a948a, { age: 0.5 }).box(0, f - 0.22, 0.56, W, 0.2, 0.14);
  // walls: a dado of green tiles, cream lime over it, dark with a hundred years of elbows
  const lime = () => g.ink('paint', CREAM, { age: 0.4, glow: 0.75 });
  lime().quad([-a, f, -d], [a, f, -d], [a, h, -d], [-a, h, -d], { ao: 0.6 });
  for (const s of [-1, 1]) {
    const A = [s * a, 0, -d], B = [s * a, 0, -0.24], q = (y0, y1, x, o) => { const P = [[x, y0, A[2]], [x, y0, B[2]], [x, y1, B[2]], [x, y1, A[2]]]; g.quad(...(s > 0 ? P : [P[1], P[0], P[3], P[2]]), o); }; // prettier-ignore
    lime();
    q(f, h, s * a, { ao: [0.5, 0.75, 0.75, 0.5] });
    g.ink('tiles', 0x5f9080, { age: 0.3, glow: 0.4 });
    q(f, 1.25, s * (a - 0.012), { ao: [0.5, 0.75, 0.8, 0.6] });
    g.ink('teak', 0x4a2a1a).box(s * (a - 0.03), 1.25, -d / 2 - 0.1, 0.05, 0.05, d - 0.4);
  }
  g.solid(false).ink('teak', 0x8a6a4c, { q: 0.4, age: 0.4, glow: 0.35 }).quad([-a, h, -d], [a, h, -d], [a, h, -0.2], [-a, h, -0.2], { ao: 0.55 }); // prettier-ignore
  for (let i = 0; i < 9; i++) g.ink('teak', 0x4a2a1a, { glow: 0.2 }).box(0, h - 0.22, -1.0 - i * 1.22, 2 * a, 0.22, 0.13, { under: true }); // prettier-ignore
  g.solid(true);
  // stands at the street, tables, the coffee counter in the depth
  for (const s of [-1, 1]) g.at(s * 3.0, f, -0.72, 0, 1, (g) => bench(g, 2.7, 0.78, 0.8, s < 0 ? 0xa8402c : 0x2f6a5a));
  for (const [x, z] of TABLES) g.at(x, f, z, 0, 1, (g) => { table(g); for (const [u, v, t] of CHAIRS) g.at(u, 0, v, t, 1, (g) => chair(g)); }); // prettier-ignore
  g.solid(true).at(-2.6, f, -8.9, 0, 1, (g) => kopi(g));
  // shelves behind it with tins and jars; a door to the kitchen; the stairs
  for (const y of [1.55, 2.0, 2.45]) {
    g.ink('teak', 0x4a2a1a).box(-2.6, f + y, -d + 0.16, 3.4, 0.035, 0.28, { under: true });
    if (g.close) for (let i = 0; i < 15; i++) { const x = -4.15 + i * 0.222, c = [0xc8a030, 0x2f5a90, 0xb83a2a, 0xe0d8c0, 0x3a7a5a][(i * 3 + ((y * 5) | 0)) % 5]; (i + ((y * 3) | 0)) % 3 ? g.ink('paint', c, { age: 0.3 }).round([[0.07, 0], [0.07, 0.2 + 0.05 * (i % 2)], [0, 0.2 + 0.05 * (i % 2)]].map(([r, v]) => [r, v + f + y + 0.035]), 10, { at: [x, -d + 0.16] }) : g.ink('glass', 0xb87a3a, { p: 0.4 }).round([[0.075, 0], [0.085, 0.05], [0.08, 0.2], [0.05, 0.24], [0, 0.25]].map(([r, v]) => [r, v + f + y + 0.035]), 10, { at: [x, -d + 0.16] }); } // prettier-ignore
  }
  g.ink('room', 0x4a3020, { seed: 0.3 }).quad([0.2, f, -d + 0.02], [1.2, f, -d + 0.02], [1.2, 2.25, -d + 0.02], [0.2, 2.25, -d + 0.02]); // prettier-ignore
  g.ink('teak', 0x4a2a1a).box(0.16, f, -d + 0.04, 0.09, 2.2, 0.08).box(1.24, f, -d + 0.04, 0.09, 2.2, 0.08).box(0.7, 2.25, -d + 0.04, 1.2, 0.09, 0.08); // prettier-ignore
  for (let i = 0; i < 13; i++) g.ink('teak', 0x6a4028, { age: 0.4 }).box(a - 0.62, f + i * 0.27, -8 - i * 0.26, 1.1, 0.05, 0.3, { under: true }); // prettier-ignore
  g.solid(false).ink('teak', 0x4a2a1a).beam([a - 1.2, f + 0.95, -7.9], [a - 1.2, h, -10.8], 0.06, 0.07).beam([a - 1.2, f + 0.02, -7.9], [a - 1.2, h - 0.75, -11], 0.05, 0.2); // prettier-ignore
  if (g.close) for (let i = 0; i < 11; i++) g.box(a - 1.2, f + i * 0.27, -8 - i * 0.26, 0.03, 0.9, 0.03);
  // on the walls: brown photographs of long ago, landscapes, tubes of light on the beams
  if (g.close)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.at(s * (a - 0.02), 1.62, -2.4 - i * 1.7, -s * 90, 1, (g) => {
          const w = i % 2 ? 0.34 : 0.5, t = i % 2 ? 0.95 : 0.7; // prettier-ignore
          g.ink('teak', 0x3a2016).box(0, 0, 0.01, 2 * w + 0.12, t + 0.12, 0.04);
          if (i % 2) return void g.at(0, 0.06, 0.034, 0, 1, (g) => photo(g, w, t, (i >> 1) + (s > 0 ? 2 : 0)));
          g.ink('plain', s > 0 ? 0xe4d6ac : 0xc8dcd8, { glow: 0.8 }).quad([-w, 0.06, 0.035], [w, 0.06, 0.035], [w, t + 0.06, 0.035], [-w, t + 0.06, 0.035]); // prettier-ignore
          const lake = (i === 0) === s > 0;
          if (lake) return void g.ink('plain', 0x8ab4c0, { glow: 0.8 }).quad([-w, 0.06, 0.037], [w, 0.06, 0.037], [w, t * 0.42, 0.037], [-w, t * 0.42, 0.037]).ink('plain', 0x4a6a4a, { glow: 0.8 }).tri([-w, t * 0.42, 0.038], [-w * 0.1, t * 0.42, 0.038], [-w * 0.7, t * 0.85, 0.038]).ink('plain', 0x7a4a2a, { glow: 0.8 }).tri([0, t * 0.26, 0.039], [w * 0.7, t * 0.26, 0.039], [w * 0.5, t * 0.17, 0.039]).ink('plain', 0xf0e6cc, { glow: 0.8 }).tri([w * 0.35, t * 0.28, 0.039], [w * 0.66, t * 0.3, 0.039], [w * 0.4, t * 0.8, 0.039]); // prettier-ignore
          g.ink('plain', 0x5a8a7a, { glow: 0.8 }).tri([-w, 0.06, 0.038], [w * 0.4, 0.06, 0.038], [-w * 0.4, t * 0.8, 0.038]).ink('plain', 0x2f5a4a, { glow: 0.8 }).tri([-w * 0.3, 0.06, 0.041], [w, 0.06, 0.041], [w * 0.5, t * 0.55, 0.041]).ink('plain', 0xd8643a, { glow: 0.8 }).ball(w * 0.1, t * 0.82, 0.037, 0.055, 0.055, 0.004, 12); // prettier-ignore
        });
  for (const z of [-3.4, -5.85, -8.3]) for (const s of [-1, 1]) g.ink('lamp', 0xfff0d4, { glow: 0.6 }).box(s * 3, h - 0.29, z, 1.2, 0.04, 0.05, { under: true }); // prettier-ignore
  g.solid(true);
}
/** a brown photograph on a cream mount, half its width w, t high: 0 the street with its first car, 1 a boat with a square sail, 2 four generations before
 *  the house, 3 the pit where the pigs hang */
function photo(g, w, t, k) {
  const at =
    (z) =>
    (c, ...p) =>
      g.ink('plain', c, { glow: 0.75 }).plate(
        p.map(([x, y]) => [x * w * 0.82, t * (0.12 + 0.78 * y)]),
        z,
        0.001,
      ); // -1..1 and 0..1 of the picture
  const LIGHT = 0xcdb48a, MID = 0x9a7a50, DARK = 0x5a4028, DEEP = 0x38261a; // prettier-ignore
  g.ink('plain', 0xe2d6b8, { glow: 0.75 }).plate([[-w, 0], [w, 0], [w, t], [-w, t]], 0, 0.001); // prettier-ignore
  at(0.002)(LIGHT, [-1, 0], [1, 0], [1, 1], [-1, 1]);
  const a = at(0.004), b = at(0.006), c = at(0.008), box = (f, col, x, y, u, v) => f(col, [x, y], [x + u, y], [x + u, y + v], [x, y + v]); // prettier-ignore
  const person = (f, x, y, s, col, top = DEEP) => (f(col, [x - 0.11 * s, y], [x + 0.11 * s, y], [x + 0.09 * s, y + 0.2 * s], [x - 0.09 * s, y + 0.2 * s]), f(top, [x - 0.045 * s, y + 0.21 * s], [x + 0.045 * s, y + 0.21 * s], [x + 0.05 * s, y + 0.27 * s], [x, y + 0.295 * s], [x - 0.05 * s, y + 0.27 * s])); // prettier-ignore
  if (k === 0) {
    a(MID, [-1, 0.12], [-0.22, 0.34], [-0.22, 0.62], [-1, 0.92]);
    a(DARK, [1, 0.12], [0.22, 0.34], [0.22, 0.58], [1, 0.84]);
    a(MID, [-1, 0], [1, 0], [0.14, 0.34], [-0.14, 0.34]);
    for (let i = 0; i < 4; i++) { const x = -0.92 + i * 0.19, y = 0.17 + i * 0.05, q = 1 - i * 0.17; box(b, DEEP, x, y, 0.12 * q, 0.2 * q); box(b, LIGHT, -x - 0.12 * q, y + 0.27 * q, 0.1 * q, 0.1 * q); } // prettier-ignore
    box(b, DEEP, 0.02, 0.12, 0.42, 0.11);
    box(b, DEEP, 0.1, 0.23, 0.24, 0.08);
    box(c, LIGHT, 0.13, 0.245, 0.08, 0.05);
    person(b, -0.4, 0.1, 0.9, DARK);
  } else if (k === 1) {
    a(MID, [-1, 0], [1, 0], [1, 0.36], [-1, 0.36]);
    a(DARK, [-1, 0.36], [-0.55, 0.36], [-0.72, 0.6], [-0.9, 0.52]);
    b(DEEP, [-0.6, 0.2], [0.55, 0.2], [0.78, 0.33], [-0.72, 0.31]);
    b(DARK, [-0.34, 0.34], [0.42, 0.36], [0.3, 0.84], [-0.24, 0.78]);
    for (let i = 1; i < 5; i++) box(c, MID, -0.29, 0.34 + i * 0.09, 0.62, 0.008);
    box(b, DEEP, 0.01, 0.3, 0.03, 0.6);
    (box(b, LIGHT, -0.7, 0.1, 0.5, 0.01), box(b, LIGHT, 0.1, 0.07, 0.6, 0.01));
  } else if (k === 2) {
    box(a, MID, -1, 0.14, 2, 0.86);
    box(b, DEEP, -0.3, 0.14, 0.6, 0.62);
    for (const x of [-0.86, 0.56]) box(b, DARK, x, 0.4, 0.3, 0.34);
    for (const [x, s, d] of [[-0.66, 1.5, DARK], [-0.3, 1.6, 0xb89a6a], [0.08, 1.65, DARK], [0.44, 1.55, 0xc8ac7c], [0.76, 1.45, DARK]]) person(b, x, 0.13, s, d); // prettier-ignore
    for (const [x, s, d] of [[-0.46, 1.1, 0xd8c096], [-0.1, 1.25, 0x4a3422], [0.28, 0.95, 0xd8c096], [0.6, 0.85, 0x7a5c3a]]) person(c, x, 0.05, s, d, DARK); // prettier-ignore
  } else {
    box(a, DARK, -1, 0, 2, 1);
    a(MID, [-1, 0], [1, 0], [0.7, 0.24], [-0.7, 0.24]);
    box(b, DEEP, -0.9, 0.86, 1.8, 0.03);
    for (const x of [-0.6, -0.2, 0.2])
      b(0xa8845a, [x - 0.12, 0.42], [x + 0.12, 0.42], [x + 0.15, 0.62], [x + 0.05, 0.84], [x - 0.05, 0.84], [x - 0.15, 0.62]);
    person(c, 0.64, 0.12, 1.7, LIGHT);
  }
}
/** a clock on the wall, 0.36 m across, without its hands (P.moves in index.js turns them), and a calendar with its month on one sheet */
export function wallclock(g) {
  g.push().tilt(90).ink('teak', 0x3a2016).round([[0.18, 0], [0.185, 0.03], [0.165, 0.045]], g.sides(28, 14)).ink('plain', 0xf0e8d0, { glow: 0.8 }).round([[0.167, 0.03], [0, 0.031]], g.sides(28, 14)).pop(); // prettier-ignore
  if (g.close) for (let i = 0; i < 12; i++) g.at(0, 0, 0.034, 0, 1, (g) => g.roll(i * 30).ink('plain', 0x2a2018).box(0, 0.125, 0, i % 3 ? 0.007 : 0.013, 0.028, 0.002)); // prettier-ignore
}
export const hand = (g, l, w) => g.ink('plain', 0x201812).box(0, -0.025, 0, w, l, 0.004, { under: true });
export function calendar(g) {
  g.ink('plain', 0xf4f0e4, { glow: 0.85 }).box(0, 0, 0.006, 0.42, 0.62, 0.006, { under: true });
  g.ink('plain', 0xb03024, { glow: 0.85 }).box(0, 0.36, 0.011, 0.4, 0.24, 0.004).ink('plain', 0xe8b84a, { glow: 0.85 }).ball(0, 0.47, 0.012, 0.07, 0.07, 0.004, 14); // prettier-ignore
  for (let i = 0; i < 31; i++) g.ink('plain', i % 7 ? 0x30343a : 0xc02a20, { glow: 0.85 }).box(-0.165 + (i % 7) * 0.055, 0.28 - ((i / 7) | 0) * 0.06, 0.01, 0.022, 0.026, 0.002); // prettier-ignore
}
/** a ceiling fan of old make, its middle at 0 */
export function fan(g) {
  g.ink('metal', 0x3a3a34).round([[0, -0.08], [0.08, -0.07], [0.1, 0], [0.07, 0.07], [0, 0.08]], g.sides(12, 7)); // prettier-ignore
  for (let i = 0; i < 3; i++) g.at(0, 0, 0, i * 120, 1, (g) => g.ink('teak', 0x5a3a24).push().move(0, 0, 0.42).roll(9).box(0, -0.008, 0, 0.13, 0.014, 0.62, { under: true }).pop()); // prettier-ignore
}
/** a cage of split bamboo with a dove in it, hung from its top at 0 */
export function cage(g) {
  g.ink('bamboo', 0xb08a50).box(0, -0.12, 0, 0.012, 0.12, 0.012);
  const R = [[0.02, -0.12], [0.1, -0.14], [0.16, -0.2], [0.17, -0.32], [0.17, -0.46]]; // prettier-ignore
  for (let i = 0; i < (g.close ? 16 : 8); i++) { const t = (i / (g.close ? 16 : 8)) * 6.2832; g.tube(R.map(([r, y]) => [r * Math.cos(t), y, r * Math.sin(t), 0.004]), 3); } // prettier-ignore
  g.round(
    [
      [0.18, -0.5],
      [0.18, -0.46],
      [0, -0.46],
    ],
    14,
  ).round(
    [
      [0.176, -0.33],
      [0.18, -0.32],
      [0.176, -0.31],
    ],
    14,
  );
  g.ink('plain', 0xb8a08c).ball(0, -0.36, 0, 0.035, 0.035, 0.065, 8).ball(0, -0.31, 0.055, 0.022, 0.024, 0.026, 7).ink('plain', 0x8a7a70).box(0, -0.37, -0.09, 0.025, 0.012, 0.09); // prettier-ignore
}
