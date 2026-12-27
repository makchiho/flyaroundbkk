// What is cooked, poured and laid out in the market of Mae Salong. Fronts look towards +z, 0 is the ground or the top of the table.
import { dice } from '../kit/ruins.js';
import { spread, stove } from '../market/stalls.js';
import { stool as teaStool, table as teaTable } from '../mae-salong/yunnan.js';
const { floor, sin, cos, PI } = Math;
/** a bowl: k even: noodles in broth, odd: soy milk */
export function bowl(g, k = 0) {
  g.ink('glaze', k % 2 ? 0xe8e6de : 0xd8dce4, { age: 0.1 }).round([[0.04, 0], [0.05, 0.015], [0.1, 0.07], [0.105, 0.075], [0.095, 0.072], [0.09, 0.058]], 14); // prettier-ignore
  g.ink('glaze', k % 2 ? 0xf0ead8 : 0xb87838).round([[0.092, 0.058], [0, 0.06]], 12); // prettier-ignore
  if (k % 2 || !g.close) return g;
  g.ink('plain', 0xe8cf88);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; g.tube([0, 1, 2, 3].map((j) => [0.06 * cos(a + j * 0.7), 0.064 + 0.008 * (j % 2), 0.06 * sin(a + j * 0.7) * (1 - j * 0.2), 0.005]), 4); } // prettier-ignore
  g.ink('leaf', 0x4a8a2c, { age: 0 }).ball(0.02, 0.066, 0.02, 0.025, 0.01, 0.02, 6);
  return g.ink('teak', 0x3a2418).beam([-0.1, 0.082, -0.05], [0.13, 0.085, 0.04], 0.007, 0.007).beam([-0.1, 0.082, -0.03], [0.13, 0.085, 0.055], 0.007, 0.007); // prettier-ignore
}
/** sticks of fried dough on a tray, n of them */
export function dough(g, n = 12, w = 0.24) {
  g.ink('bamboo', 0xb8964e, { age: 0.3 }).round([[w * 0.92, 0], [w, 0.03], [w * 0.96, 0.03], [w * 0.88, 0.008], [0, 0.008]], 14); // prettier-ignore
  const r = dice(n);
  for (let i = 0; i < n; i++) {
    const a = (r() - 0.5) * 0.9, y = 0.03 + 0.032 * floor(i / 4), z = ((i % 4) - 1.5) * w * 0.32, l = w * (0.75 + 0.15 * r()); // prettier-ignore
    g.ink('plain', [0xc88838, 0xd49a48, 0xb87830][i % 3], { age: 0.2 }).tube([-1, -0.5, 0, 0.5, 1].map((t) => [t * l * cos(a), y + 0.006 * sin(t * 9 + i), z + t * l * sin(a), 0.02 + 0.004 * cos(t * 7 + i)]), g.close ? 7 : 4); // prettier-ignore
  }
  return g;
}
/** a tower of bamboo steamers, n high; the top one open with buns in it */
export function buns(g, n = 5, d = 0.52, open = true) {
  const e = d / 2;
  for (let i = 0; i < n; i++) g.ink('bamboo', [0xb8934c, 0xa98544, 0xc09c58][i % 3], { age: 0.4 }).round([[e, i * 0.13], [e, i * 0.13 + 0.12], [e * 0.94, i * 0.13 + 0.12]], g.fine ? 16 : 8); // prettier-ignore
  const y = n * 0.13 - 0.03;
  if (!open) return g.round([[e, y + 0.02], [e * 0.7, y + 0.09], [0.04, y + 0.12], [0.03, y + 0.15], [0, y + 0.15]], 16); // prettier-ignore
  g.round([[e * 0.94, y], [0, y]], 14).ink('plain', 0xf4efe2, { age: 0.05 }); // prettier-ignore
  if (g.fine) for (let i = 0; i < 7; i++) { const a = i * 1.05, q = i ? e * 0.58 : 0; g.ball(q * cos(a), y + 0.025, q * sin(a), 0.062, 0.05, 0.062, g.close ? 9 : 6); } // prettier-ignore
  return g;
}
/** the greens of one woman on a cloth on the ground, before her basket for the back */
export function mat(g, theme, seed) {
  g.ink('cloth', [0x3a5a8a, 0xc8b48a, 0x7a3a3a, 0x4a6a4a][seed % 4], { age: 0.4 }).box(0, 0, 0, 2.3, 0.02, 1.15);
  g.solid(false).at(0, 0.02, 0, 0, 1, (g) => (g.fine ? spread(g, theme, 2.1, 1.0, seed + 11, { R: 0.22, skip: 0.1 }) : g.ink('leaf', 0x5a8a34).box(0, 0, 0, 2, 0.12, 0.8))); // prettier-ignore
  g.at(1.35, 0, -0.75, 20, 1, (g) => {
    // the basket she carried it up in, with its band for the forehead
    g.ink('bamboo', 0x9a7a44, { age: 0.5 }).round([[0.15, 0], [0.18, 0.1], [0.24, 0.5], [0.25, 0.52], [0.23, 0.5], [0.16, 0.12]], g.fine ? 14 : 7); // prettier-ignore
    if (g.fine) g.ink('leaf', 0x4a7a2c).ball(0, 0.48, 0, 0.21, 0.12, 0.21, 9).ink('cloth', 0x5a2a3a).tube([[-0.2, 0.4, 0.14, 0.014], [-0.14, 0.7, 0.24, 0.014], [0.14, 0.7, 0.24, 0.014], [0.2, 0.4, 0.14, 0.014]], 4); // prettier-ignore
  });
  g.ink('teak', 0x7a5a3a, { age: 0.5 }).box(0.2, 0.2, -0.85, 0.36, 0.04, 0.24, { under: true }).box(0.06, 0, -0.85, 0.05, 0.2, 0.2).box(0.34, 0, -0.85, 0.05, 0.2, 0.2); // prettier-ignore
  return g.solid(true);
}
/** the stove of brick in front of a shop, with what is cooked on it: 'noodles' 'dough' 'buns' */
export function kitchen(g, what) {
  g.ink('brick', 0x9a5a42, { age: 0.6 }).box(0, 0, 0, 2.3, 0.78, 0.75).ink('concrete', 0xa09a8e, { age: 0.5 }).box(0, 0.78, 0, 2.4, 0.06, 0.85, { under: true }); // prettier-ignore
  g.solid(false).ink('room', 0x2a1408).box(-0.5, 0.12, 0.372, 0.42, 0.34, 0.02).ink('lamp', 0xff6a20, { p: 1 }).box(-0.5, 0.14, 0.384, 0.3, 0.12, 0.01); // prettier-ignore
  const pan = (x, r, broth) => g.ink('steel', 0xb8bcc0, { age: 0.3 }).round([[r * 0.95, 0.84], [r, 0.87], [r, 1.2], [r * 1.06, 1.21], [r * 0.95, 1.2]].map(([a, y]) => [a, y]), g.fine ? 18 : 8).ink('glaze', broth).round([[r * 0.95, 1.15], [0, 1.155]], 14); // prettier-ignore
  const at = (x, f) => g.at(x, 0, 0, 0, 1, f);
  if (what === 'noodles') {
    at(-0.5, () => pan(0, 0.3, 0xb07a3a));
    at(0.55, () => pan(0, 0.26, 0xe0d8b8));
    if (g.fine) for (const [i, x] of [-0.95, 0.05, 1.0].entries()) at(x, (g) => (g.at(0, 0.84, 0.22, 0, 1, (g) => bowl(g, 0)), g.at(0, 0.84, -0.12, 0, 1, (g) => bowl(g, i)))); // prettier-ignore
    // skeins of noodles hang over a bar to dry
    g.ink('teak', 0x5a3a26).both((g) => g.box(1.12, 0.84, -0.32, 0.05, 1.1, 0.05)).beam([-1.12, 1.9, -0.32], [1.12, 1.9, -0.32], 0.04, 0.04); // prettier-ignore
    g.ink('plain', 0xe6cf92, { age: 0.1 });
    for (let i = 0; i < (g.fine ? 26 : 5); i++) { const n = g.fine ? 26 : 5, x = -0.95 + (1.9 * i) / (n - 1); g.box(x, 1.45 + 0.05 * sin(i * 2.3), -0.32, g.fine ? 0.03 : 0.3, 0.46 - 0.05 * sin(i * 2.3), 0.05, { no: 'Y' }); } // prettier-ignore
  } else if (what === 'dough') {
    at(-0.55, (g) => {
      g.ink('metal', 0x24221f, { age: 0.3 }).round([[0.1, 0.8], [0.34, 0.93], [0.42, 1.0], [0.44, 1.0], [0.4, 0.98]], g.fine ? 20 : 8).ink('glaze', 0x8a5a1c).round([[0.38, 0.955], [0, 0.96]], 16); // prettier-ignore
      if (g.fine) for (let i = 0; i < 5; i++) g.ink('plain', 0xd8a450).tube([[-0.14, 0.965, -0.2 + i * 0.1, 0.022], [0.14, 0.97, -0.2 + i * 0.1 + 0.03, 0.022]], 6); // prettier-ignore
    });
    g.at(0.45, 0.84, 0.08, 0, 1, (g) => dough(g, g.fine ? 16 : 4, 0.3));
    at(0.98, (g) => g.ink('steel', undefined, { age: 0.2 }).round([[0.15, 0.84], [0.17, 0.88], [0.17, 1.2], [0.1, 1.28], [0, 1.3]], 14)); // prettier-ignore
  } else {
    for (const [x, n, open] of [[-0.75, 6, false], [-0.1, 4, true], [0.6, 7, false]]) g.at(x, 0.84, 0, x * 50, 1, (g) => buns(g, n, 0.56, open)); // prettier-ignore
  }
  return g.solid(true);
}
/** the table in a tea shop with its stools, and tins and jars on shelves along the wall at the back, w wide */
export function tasting(g, w, seed) {
  const r = dice(seed + 4), C = [0xb8261c, 0x1f5a3a, 0xc8a040, 0x2a2a30, 0xd8d0c0, 0x2a4a7a]; // prettier-ignore
  g.at(0.3, 0, -1.7, 0, 1.15, (g) => teaTable(g, seed));
  for (const [x, z] of [[-0.3, -0.75], [0.9, -0.75], [0.3, -2.7]]) g.at(x, 0, z, 0, 1, teaStool); // prettier-ignore
  shelves(g, w, (g, x) => {
    const big = r() < 0.3;
    g.ink('glaze', C[floor(r() * 6)], { age: 0.15 });
    if (g.close) g.round([[0.08, 0], [0.09, 0.03], [0.09, big ? 0.3 : 0.2], [0.05, big ? 0.34 : 0.22], [0.055, big ? 0.38 : 0.27], [0, big ? 0.38 : 0.27]], 9); // prettier-ignore
    else g.box(0, 0, 0, 0.17, big ? 0.36 : 0.25, 0.16);
  }, 0.27); // prettier-ignore
  return g;
}
export function shelves(g, w, item, step) {
  const W = w - 0.7, z = -4.0; // prettier-ignore
  g.ink('teak', 0x5a3a26, { age: 0.25 });
  for (const y of [0.35, 0.9, 1.45, 2.0]) g.box(0, y, z, W, 0.04, 0.4, { under: true });
  for (let i = 0; i <= 3; i++) g.box(-W / 2 + (W * i) / 3, 0, z, 0.05, 2.45, 0.4);
  g.solid(false);
  for (const y of [0.39, 0.94, 1.49, 2.04]) for (let x = -W / 2 + 0.2; x < W / 2 - 0.12; x += step) g.at(x, y, z + 0.04, 0, 1, (g) => item(g, x)); // prettier-ignore
  return g.solid(true);
}
/** sacks and trays of dried mushrooms, plums and chillies, stepped up towards the back */
export function dry(g, w, seed) {
  for (const [z, y] of [[-0.5, 0.35], [-1.3, 0.6]]) g.ink('teak', 0x7a5a3c, { age: 0.5, q: 1 }).box(0, 0, z, w - 1.3, y, 0.72).solid(false).at(0, y, z, 0, 1, (g) => spread(g, 'dried', w - 1.4, 0.66, seed + z * 10, { R: 0.2 })).solid(true); // prettier-ignore
  const r = dice(seed);
  shelves(g, w, (g) => (g.ink('glaze', [0x8a5a2a, 0x7a3020, 0xc89a40, 0x4a5a2a][floor(r() * 4)]).box(0, 0, 0, 0.15, 0.24, 0.15), g.ink('metal', 0xb03024).box(0, 0.24, 0, 0.14, 0.04, 0.14)), 0.25); // prettier-ignore
  return g;
}
/** bolts of cloth and bags as the hill people sew them */
export function cloth(g, w, seed) {
  const C = [0x1f2a4a, 0x8a2436, 0x2f5a44, 0xd86a2a, 0xe0b040, 0x6a3a7a, 0xe8e0d0], r = dice(seed); // prettier-ignore
  g.ink('teak', 0x7a5a3c, { age: 0.5, q: 1 })
    .box(0, 0, -0.9, w - 1.6, 0.7, 0.9)
    .solid(false);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 3 + (i % 3); k++) g.ink('cloth', C[floor(r() * 7)]).box((i / 8 - 0.5) * (w - 2.1), 0.7 + k * 0.07, -0.9, 0.38, 0.065, 0.62); // prettier-ignore
  for (let i = 0; i < 8; i++) { const x = (i / 7 - 0.5) * (w - 1.4), c = C[floor(r() * 7)]; g.ink('cloth', c).box(x, 1.55, -0.12, 0.34, 0.42, 0.03).ink('cloth', C[(i + 3) % 7]).box(x, 1.66, -0.1, 0.342, 0.08, 0.02).ink('rope', c).beam([x - 0.13, 1.95, -0.12], [x, 2.5, -0.12], 0.015, 0.015).beam([x + 0.13, 1.95, -0.12], [x, 2.5, -0.12], 0.015, 0.015); } // prettier-ignore
  shelves(g.solid(true), w, (g) => g.ink('cloth', C[floor(r() * 7)]).box(0, 0, 0, 0.3, 0.12 + 0.24 * r(), 0.32), 0.36); // prettier-ignore
  return g;
}
