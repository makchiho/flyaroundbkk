// What is eaten: the roast pig and its block, towers of steamers, small dishes, coffee through a cloth, the marble tables with their bentwood chairs.
// Everything stands on 0; whoever sells looks to +z.
const { sin, cos, PI, floor } = Math;
export const any = (n, k = 0) => { const x = sin(n * 53.9 + k * 27.1) * 43758.5453; return x - floor(x); }; // prettier-ignore
const plate = (g, r = 0.1, c = 0xf2eee2) => g.ink('glaze', c).round([[r * 0.55, 0], [r, 0.018], [r * 0.95, 0.02], [r * 0.5, 0.008], [0, 0.008]], g.sides(14, 8)); // prettier-ignore
const cup = (g, c = 0xf0ece0) => g.ink('glaze', c).round([[0.022, 0], [0.04, 0.02], [0.044, 0.07], [0.037, 0.066]], g.sides(10, 6)).ink('plain', 0x3a1e10).round([[0.038, 0.058], [0, 0.059]], 8); // prettier-ignore

/** a table of steel, w wide and d deep */
export function bench(g, w, d, h = 0.8, cloth = 0) {
  g.ink('steel', 0xb0b4b4, { age: 0.3 }).box(0, h - 0.045, 0, w, 0.045, d, { under: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05), 0.045, h - 0.045, 0.045, { no: 'yY' }); // prettier-ignore
  g.box(0, 0.2, 0, w - 0.1, 0.025, d - 0.08, { under: true });
  if (cloth) g.ink('tiles', cloth, { age: 0.25 }).box(0, 0, d / 2 - 0.02, w, h - 0.05, 0.05);
}
/** a roast pig on its belly, 1.15 m long, head to +x; the skin blistered and the colour of old lacquer */
export function pig(g) {
  const skin = (c = 0x8f5420) => g.ink('glaze', c, { age: 0.35 });
  // the body: rings along x, flat below, a fold at the neck
  const L = [
    [-0.44, 0.03, 0.1],
    [-0.42, 0.12, 0.115],
    [-0.32, 0.185, 0.13],
    [-0.14, 0.19, 0.125],
    [0.06, 0.19, 0.13],
    [0.22, 0.165, 0.135],
    [0.31, 0.125, 0.14],
    [0.37, 0.12, 0.145],
    [0.45, 0.105, 0.14],
    [0.53, 0.07, 0.115],
    [0.58, 0.052, 0.1],
  ]; // x, half width, height of the middle // prettier-ignore
  const at = (u) => { const t = u * (L.length - 1), i = Math.min(L.length - 2, floor(t)), f = t - i; return L[i].map((v, k) => v + (L[i + 1][k] - v) * f); }; // prettier-ignore
  skin().sheet((u, v) => { const [x, r, m] = at(u), a = 2 * PI * v, y = m + r * 0.78 * sin(a); return [x, Math.max(0.005, y), -r * cos(a)]; }, g.close ? 22 : 11, g.close ? 18 : 9); // prettier-ignore
  g.ink('plain', 0x5a3014).round([[0.052, 0], [0.056, 0.02], [0.03, 0.026], [0, 0.026]].map(([r, y]) => [r, y]), 10, { at: [0.6, 0] }); // prettier-ignore
  for (const s of [-1, 1]) {
    skin(0x6a3c16).tri([0.4, 0.21, s * 0.05], [0.47, 0.2, s * 0.09], [0.37, 0.3, s * 0.13]).tri([0.47, 0.2, s * 0.09], [0.4, 0.21, s * 0.05], [0.37, 0.3, s * 0.13]); // prettier-ignore
    skin(0x7e4619).tube([[0.24, 0.07, s * 0.13, 0.05], [0.36, 0.035, s * 0.19, 0.035], [0.45, 0.025, s * 0.2, 0.024]], 7); // prettier-ignore
    skin(0x7e4619).tube([[-0.3, 0.08, s * 0.14, 0.06], [-0.45, 0.04, s * 0.19, 0.04], [-0.55, 0.025, s * 0.18, 0.024]], 7); // prettier-ignore
  }
  skin(0x6a3c16).tube(
    [
      [-0.43, 0.13, 0, 0.012],
      [-0.48, 0.17, 0.02, 0.009],
      [-0.49, 0.13, 0.04, 0.007],
    ],
    5,
  );
}
/** slices of roast pork: glassy skin, a line of fat, pink meat; n of them side by side */
function slices(g, n, s = 0) {
  for (let i = 0; i < n; i++)
    g.at((i - (n - 1) / 2) * 0.026, 0, 0, 0, 1, (g) => {
      g.push().roll(-14 + 4 * any(i, s));
      g.ink('plain', 0xb8765a).box(0, 0, 0, 0.018, 0.03, 0.075).ink('plain', 0xf0dcc0).box(0, 0.03, 0, 0.018, 0.012, 0.075).ink('glaze', 0x9a5a1c).box(0, 0.042, 0, 0.019, 0.007, 0.077); // prettier-ignore
      g.pop();
    });
}
/** what lies on the stand of the roast pork: 2.6 m wide, on 0.8 */
export function pork(g) {
  g.at(-0.55, 0, 0.02, 0, 1, (g) => {
    g.ink('leaf', 0x4f7a34).box(0, 0, 0, 1.35, 0.008, 0.56);
    g.at(0, 0.008, 0, 0, 1.08, (g) => pig(g));
  });
  // a block sawn from a tamarind trunk, the knife in it
  g.at(0.72, 0, -0.08, 0, 1, (g) => {
    g.ink('bark', 0x5a4030, { age: 0.5 }).round([[0.25, 0], [0.26, 0.05], [0.25, 0.12]], g.sides(18, 9)).ink('teak', 0xb08a5c, { age: 0.6 }).round([[0.25, 0.12], [0, 0.122]], g.sides(18, 9)); // prettier-ignore
    if (!g.fine) return;
    g.at(-0.06, 0.123, 0.02, 25, 1, (g) => slices(g, 7, 1));
    g.at(0.1, 0.122, -0.1, -35, 1, (g) => g.ink('steel', 0xc8ccd0).box(0, 0, 0, 0.2, 0.085, 0.004).ink('teak', 0x3a2418).box(0.155, 0.05, 0, 0.12, 0.03, 0.022)); // prettier-ignore
  });
  if (!g.fine) return;
  for (let i = 0; i < 4; i++) g.at(0.32 + (i % 2) * 0.24 + 0.55 * (i > 1), 0, 0.24 - 0.01 * i, 20 * any(i), 1, (g) => { plate(g, 0.11); g.at(0, 0.012, 0, 0, 1, (g) => slices(g, 6, i)); }); // prettier-ignore
  // scales with a round face, and brown paper on a string
  g.at(1.14, 0, -0.18, 0, 1, (g) => g.ink('paint', 0x2f7a5a, { age: 0.3 }).box(0, 0, 0, 0.2, 0.22, 0.14).ink('plain', 0xf4f0e4).ball(0, 0.12, 0.07, 0.08, 0.08, 0.006, 14).ink('steel').round([[0.03, 0.22], [0.13, 0.26], [0.12, 0.265], [0, 0.25]], 12)); // prettier-ignore
}
/** a tower of bamboo steamers, n high; open: the lid is off and four small things lie in it */
export function tower(g, n, s, open) {
  const r = 0.16, h = 0.078, N = g.sides(14, 8); // prettier-ignore
  for (let k = 0; k < n; k++) g.ink('bamboo', [0xc89a5c, 0xbf8f52, 0xd0a566][k % 3], { age: 0.3 }).round([[r, k * h], [r + 0.006, k * h + 0.01], [r + 0.006, k * h + h - 0.012], [r - 0.004, k * h + h - 0.008]], N); // prettier-ignore
  const y = n * h - 0.008;
  if (!open) return void g.ink('bamboo', 0xd8b070, { age: 0.2 }).round([[r + 0.008, y], [r + 0.008, y + 0.03], [r * 0.55, y + 0.062], [0.02, y + 0.068], [0.018, y + 0.09], [0, y + 0.092]], N); // prettier-ignore
  g.ink('leaf', 0x7a9a54).round(
    [
      [r - 0.004, y - 0.045],
      [0, y - 0.045],
    ],
    N,
  );
  for (let k = 0; k < 4; k++) g.ink('plain', [0xf4ecda, 0xe8c070, 0xf0ddd0][s % 3]).ball(0.073 * cos((k * PI) / 2 + 0.7), y - 0.022, 0.073 * sin((k * PI) / 2 + 0.7), 0.044, 0.034, 0.044, 7); // prettier-ignore
}
/** the steaming stand, 2.6 m wide, on 0.8: a boiler with four towers, and small dishes to choose from in front. */
export const TOWERS = [
  [-0.95, 7],
  [-0.52, 5],
  [-0.09, 8],
  [0.34, 4],
]; // x, how many // prettier-ignore
export function steamers(g) {
  g.ink('steel', 0xc0c4c6, { age: 0.2 }).box(-0.3, 0, -0.12, 1.8, 0.16, 0.44);
  TOWERS.forEach(([x, n], i) => g.at(x, 0.16, -0.12, 0, 1, (g) => tower(g, n, i, i % 2 === 1)));
  if (!g.fine) return;
  g.ink('steel', 0xa8acae, { age: 0.2 }).box(-0.05, 0, 0.27, 2.4, 0.02, 0.24);
  for (let i = 0; i < 18; i++) g.at(-1.14 + (i % 9) * 0.27, 0.02, i < 9 ? 0.32 : 0.215, 0, 1, (g) => { plate(g, 0.058); if (g.fine) for (let k = 0; k < 3; k++) g.ink('plain', [0xe8b048, 0xf4ecda, 0x9a5a2a, 0xd86a3a, 0x7aa850][(i * 3) % 5]).ball(0.024 * cos(k * 2.1), 0.024, 0.024 * sin(k * 2.1), 0.02, 0.017, 0.02, 6); }); // prettier-ignore
  // a tray of dough fried in twos
  g.at(0.92, 0, -0.14, 0, 1, (g) => { g.ink('steel').box(0, 0, 0, 0.62, 0.03, 0.4); if (g.fine) for (let i = 0; i < 14; i++) g.at(-0.25 + (i % 7) * 0.083, 0.03 + 0.045 * floor(i / 7), 0.02 * any(i), 8 * any(i, 3) - 4, 1, (g) => g.ink('plain', [0xd89838, 0xe4ac50, 0xc88428][i % 3]).box(0, 0, 0, 0.066, 0.045, 0.3, { top: [0.7, 0.95] })); }); // prettier-ignore
}
/** the coffee counter, 3 m wide: tiles, marble, a boiler of brass, cans, cloth socks on their hoops, glasses and tins; whoever pours stands behind it */
export function kopi(g) {
  g.ink('tiles', 0x2f6a5a, { age: 0.25 }).box(0, 0, 0, 3, 0.98, 0.62).ink('marble', 0xe4e0d4, { age: 0.2 }).box(0, 0.98, 0, 3.1, 0.05, 0.72, { under: true }); // prettier-ignore
  if (!g.fine) return;
  g.at(-0.95, 1.03, -0.04, 0, 1, (g) => {
    g.ink('gilt', 0xb8883a, { age: 0.4 }).round([[0.24, 0], [0.25, 0.04], [0.25, 0.4], [0.2, 0.47], [0.05, 0.5], [0.05, 0.62], [0.07, 0.63], [0, 0.65]], g.sides(18, 9)); // prettier-ignore
    if (g.close) g.ink('metal', 0x6a4a20).tube([[0, 0.08, 0.25, 0.012], [0, 0.08, 0.32, 0.012], [0, 0.04, 0.33, 0.012]], 6).box(0, 0.09, 0.29, 0.05, 0.03, 0.012); // prettier-ignore
  });
  const can = (x, z, h, sock) => g.at(x, 1.03, z, 0, 1, (g) => {
    g.ink('steel', 0xc8ccce, { age: 0.15 }).round([[0.075, 0], [0.075, h], [0.082, h + 0.01], [0.07, h]], g.sides(14, 8)).tube([[0.075, h * 0.85, 0, 0.009], [0.14, h * 0.8, 0, 0.009], [0.14, h * 0.3, 0, 0.009], [0.075, h * 0.22, 0, 0.009]], 5); // prettier-ignore
    if (sock) g.ink('cloth', 0x5a3a24).round([[0, h - 0.2], [0.045, h - 0.1], [0.068, h + 0.03]], 10).ink('steel').tube([[0, h + 0.03, 0.07, 0.008], [0, h + 0.06, 0.32, 0.009]], 5); // prettier-ignore
  }); // prettier-ignore
  (can(-0.45, 0.05, 0.3, true), can(-0.18, -0.1, 0.3, true), can(0.08, 0.06, 0.24, false));
  if (!g.close) return;
  for (let i = 0; i < 12; i++) g.at(0.36 + (i % 6) * 0.1, 1.03, i < 6 ? -0.14 : 0.0, 0, 1, (g) => g.ink('glass', 0xc8d4d8, { p: 0.5 }).round([[0.03, 0], [0.038, 0.11]], 8).ink('plain', i % 3 ? 0xb87a48 : 0x321a10).round([[0.03, 0.008], [0.035, 0.085], [0, 0.085]], 8)); // prettier-ignore
  for (let i = 0; i < 5; i++) g.at(1.08 + (i % 3) * 0.12, 1.03 + (i > 2 ? 0.11 : 0), -0.12, 0, 1, (g) => g.ink('paint', [0xd8d0b8, 0x2f5a90][i % 2]).round([[0.05, 0], [0.05, 0.1], [0, 0.1]], 10)); // prettier-ignore
  for (let i = 0; i < 4; i++) g.at(1.05 + i * 0.1, 1.03, 0.16, 0, 1, (g) => cup(g, i % 2 ? 0xf0ece0 : 0xb8d0c4));
}
/** where the four chairs of a table stand: [x, z, turn] */
export const CHAIRS = [[0.68, 0, 270], [-0.68, 0, 90], [0, 0.68, 180], [0, -0.68, 0]]; // prettier-ignore
export function chair(g) {
  const wood = 0x5a2f1a;
  g.ink('teak', wood, { age: 0.35 }).round([[0.19, 0.42], [0.205, 0.435], [0.205, 0.452], [0.19, 0.46], [0, 0.455]], g.sides(16, 8)); // prettier-ignore
  g.solid(true).box(0, 0.43, 0, 0.3, 0.022, 0.3, { under: true }).solid(false);
  for (const a of [40, 140, 220, 320]) { const t = (a * PI) / 180; g.tube([[0.15 * sin(t), 0.43, 0.15 * cos(t), 0.016], [0.2 * sin(t), 0, 0.2 * cos(t), 0.014]], g.close ? 6 : 4); } // prettier-ignore
  if (!g.fine) return void g.solid(true);
  const back = (w, h, r) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * PI; return [-w * cos(t), 0.44 + h * sin(t) ** 0.6, -0.17 - 0.07 * sin(t), r]; }); // prettier-ignore
  g.tube(back(0.18, 0.46, 0.014), g.close ? 7 : 4);
  if (g.close) g.tube(back(0.1, 0.33, 0.01), 6);
  g.solid(true);
}
/** a round table of marble on turned legs, its chairs round it */
export function table(g) {
  g.ink('marble', 0xe6e2d8, { age: 0.12 }).round([[0.4, 0.725], [0.415, 0.735], [0.415, 0.755], [0.405, 0.76], [0, 0.76]], g.sides(24, 12)); // prettier-ignore
  g.ink('teak', 0x4a2616, { age: 0.3 }).round(
    [
      [0.35, 0.66],
      [0.36, 0.725],
    ],
    g.sides(18, 10),
  );
  for (const a of [45, 135, 225, 315]) { const t = (a * PI) / 180; g.tube([[0.28 * sin(t), 0.7, 0.28 * cos(t), 0.022], [0.2 * sin(t), 0.35, 0.2 * cos(t), 0.018], [0.27 * sin(t), 0, 0.27 * cos(t), 0.02]], g.close ? 7 : 4, { smooth: g.close ? 2 : 0 }); } // prettier-ignore
}
/** what a guest gets: a plate, coffee with milk at the bottom of its glass; and the pork on the plate, a quarter at a time */
export function tray(g) {
  plate(g, 0.1);
  g.at(-0.15, 0, -0.03, 0, 1, (g) => g.ink('plain', 0xd8b888).round([[0.027, 0.006], [0.028, 0.028], [0, 0.028]], 10).ink('plain', 0x3a1e10).round([[0.028, 0.028], [0.033, 0.092], [0, 0.092]], 10).ink('glass', 0xd4dee0, { p: 0.5 }).round([[0.03, 0], [0.038, 0.115]], 12)); // prettier-ignore
  g.ink('steel', 0xc8ccd0).tube(
    [
      [0.13, 0.008, -0.07, 0.004],
      [0.135, 0.008, 0.03, 0.003],
      [0.135, 0.01, 0.075, 0.012],
    ],
    5,
  );
}
export const BITES = [0, 1, 2, 3].map((i) => (g) => g.at(-0.036 + 0.026 * i, 0.012, 0, 90, 0.9, (g) => slices(g, 2, i + 3))); // prettier-ignore
/** a laid table: slices of pork, baskets, small plates, coffee, a pot of tea. On 0 */
export function laid(g, s, free = false) {
  if (free) return void g.at(0, 0, -0.24, 0, 0.62, (g) => tower(g, 2, s, true)).at(0.2, 0, -0.2, 0, 1, (g) => cup(g)); // for visitors: the near side is theirs
  g.at(0.02, 0, 0.02, 30 * any(s), 1, (g) => { plate(g, 0.12); g.at(0, 0.012, 0, 0, 1, (g) => slices(g, 7, s)); }); // prettier-ignore
  g.at(-0.2, 0, -0.16, 0, 0.62, (g) => tower(g, 1 + (s % 3), s, true));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.35 + 0.3 * any(s, i);
    g.at(0.28 * cos(a), 0, 0.28 * sin(a), 0, 1, (g) => (i % 2 ? cup(g, s % 2 ? 0xb8d0c4 : 0xf0ece0) : g.ink('glass', 0xc8d4d8, { p: 0.5 }).round([[0.028, 0], [0.036, 0.11]], 8).ink('plain', 0xb87a48).round([[0.028, 0.008], [0.034, 0.08], [0, 0.08]], 8))); // prettier-ignore
  }
  g.at(0.2, 0, -0.16, 40, 1, (g) => g.ink('glaze', 0xf0ece0).round([[0.05, 0], [0.075, 0.05], [0.05, 0.1], [0.02, 0.108], [0, 0.125]], 10).tube([[0.06, 0.04, 0, 0.014], [0.12, 0.09, 0, 0.009]], 5)); // prettier-ignore
}
