// What stands in the four rooms and the hall. Every room is given with its middle at 0, 0 and its floor at 0; it is 4 wide (x) and 10.4 long (z), the front at +z.
import { hash } from '../../land/noise.js';
import { POLISHED } from './house.js';
import { SHADES, shirt } from './yard.js';
const { cos, sin, PI } = Math;
const wood = (g, c = 0x5e3420) => g.ink('teak', c, { q: 1, age: 0.04 });
const legs = (g, w, d, h, t = 0.06) => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * (w / 2 - t), 0, z * (d / 2 - t), t, h, t); return g; }; // prettier-ignore
export const board = (g, w, d, h, c) => legs(wood(g, c).box(0, h - 0.05, 0, w, 0.05, d, { under: true }), w, d, h - 0.05);
/** a chair with a caned seat and a fretted back; it looks at +z */
export function chair(g) {
  legs(wood(g), 0.48, 0.46, 0.43).box(0, 0.41, 0, 0.5, 0.04, 0.48, { under: true });
  if (!g.fine) return g.box(0, 0.45, -0.22, 0.46, 0.5, 0.04);
  g.ink('bamboo', 0xc8a868).quad([-0.19, 0.452, 0.18], [0.19, 0.452, 0.18], [0.19, 0.452, -0.18], [-0.19, 0.452, -0.18], { U: [[0, 0], [0.4, 0], [0.4, 0.4], [0, 0.4]] }); // prettier-ignore
  wood(g);
  for (const s of [-1, 1]) g.beam([s * 0.22, 0.45, -0.21], [s * 0.2, 1.0, -0.29], 0.04, 0.045);
  g.box(0, 0.96, -0.285, 0.48, 0.1, 0.035);
  for (let i = 0; i < 5; i++) g.beam([(i - 2) * 0.075, 0.5, -0.215], [(i - 2) * 0.07, 0.97, -0.283], 0.022, 0.014);
  return g;
}
const lampGlobe = (g, y) => g.solid(false).ink('bronze').tube([[0, y + 0.95, 0, 0.012], [0, y + 0.1, 0, 0.012]], 5).round([[0.02, y + 0.18], [0.13, y + 0.1], [0.02, y + 0.06]], 12).ink('lamp', 0xffdca0, { p: 0.2 }).ball(0, y, 0, 0.13, 0.12, 0.13, 12).solid(true); // prettier-ignore
const rug = (g, w, l, c) => g.solid(false).ink('carpet', c, { age: 0.4 }).box(0, 0.002, 0, w, 0.012, l).solid(true);
const curtain = (g, x, z, turn) => g.at(x, 0, z, turn, 1, (g) => { for (const s of [-1, 1]) g.solid(false).ink('cloth', 0xece4d0, { p: 0.12 }).sheet((u, v) => [s * (0.62 - 0.3 * u), 0.5 + 1.95 * v, 0.03 * sin(u * 19)], 9, 1).solid(true); }); // prettier-ignore
/** the shop: shelves up to the ceiling with folded blue, a counter, shirts on a rail */
function shop(g) {
  wood(g).box(-1.83, 0, -1.2, 0.03, 2.36, 5.3);
  for (let j = 0; j < 6; j++) wood(g, 0x74452a).box(-1.6, 0.12 + j * 0.42, -1.2, 0.38, 0.03, 5.34, { under: true });
  for (let i = 0; i < 6; i++) wood(g).box(-1.6, 0, -3.86 + i * 1.065, 0.4, 2.36, 0.035);
  if (g.fine)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++)
        for (let q = 0; q < 2; q++) {
          // prettier-ignore
          const n = 1 + Math.floor(4 * hash(i, j, q, 3)), z = -3.6 + i * 1.065 + q * 0.5; // prettier-ignore
          for (let k = 0; k < n; k++) g.ink('cloth', SHADES[Math.min(7, Math.floor(1 + 7 * hash(i, j, q, 4) + (k % 2)))], { age: 0.05 }).box(-1.58 + 0.02 * (k % 2), 0.15 + j * 0.42 + k * 0.068, z, 0.32, 0.062, 0.4); // prettier-ignore
        }
  g.at(0.1, 0, 1.0, 0, 1, (g) => {
    wood(g).box(0, 0, 0, 0.62, 0.86, 2.4).ink('teak', POLISHED, { age: 0.02 }).box(0, 0.86, 0, 0.74, 0.05, 2.55, { under: true });
    if (g.fine) for (let i = 0; i < 3; i++) g.ink('cloth', SHADES[6 - i], { age: 0.05 }).box(0, 0.91, -0.8 + i * 0.7, 0.42, 0.05 + 0.05 * i, 0.46); // prettier-ignore
  });
  if (g.fine) {
    wood(g).beam([1.2, 1.75, -4.6], [1.2, 1.75, -1.2], 0.035, 0.035);
    for (const z of [-4.6, -1.2]) g.box(1.2, 0, z, 0.05, 1.8, 0.05).box(1.2, 0, z, 0.5, 0.05, 0.06);
    for (let i = 0; i < 3; i++) g.at(1.2, 1.77, -4 + i * 1.12, 90, 0.95, (g) => hang(g, SHADES[3 + i * 2]));
  }
  return g;
}
// a shirt in a colour of its own: the key colour belongs to copies
function hang(g, c) {
  const ink = g.ink;
  g.solid(false);
  g.ink = function (m, k, o) { return ink.call(this, m, k === 0xff00ff ? c : k, o); }; // prettier-ignore
  shirt(g);
  delete g.ink;
  return g.solid(true);
}
/** the parlour: a settee and chairs round a low table, a cabinet, a tall clock */
function parlour(g) {
  g.at(0, 0, 1.2, 0, 1, (g) => {
    rug(g, 2.7, 3.2, 0x7a2620);
    board(g, 1.0, 0.62, 0.46, POLISHED);
    if (g.fine) { g.ink('glaze', 0xeef0ea).at(-0.15, 0.46, 0, 0, 1, (g) => g.round([[0.05, 0], [0.09, 0.05], [0.075, 0.12], [0.03, 0.14], [0, 0.16]], 12)); for (let i = 0; i < 3; i++) g.at(0.12 + 0.13 * i, 0.46, 0.08 - 0.1 * (i % 2), 0, 1, (g) => g.round([[0.018, 0], [0.034, 0.045], [0.03, 0.045], [0.014, 0.008], [0, 0.008]], 9)); } // prettier-ignore
    for (const [x, z, t] of [[-0.95, -0.55, 65], [-0.95, 0.6, 115], [0.95, 0.6, -115], [0.95, -0.55, -65]]) g.at(x, 0, z, t, 1, chair); // prettier-ignore
  });
  // cabinet with panes, cups and bowls behind them
  g.at(1.75, 0, -1.6, -90, 1, (g) => {
    wood(g).box(0, 0, 0, 1.5, 0.75, 0.42).box(0, 0.75, -0.18, 1.5, 1.2, 0.04).box(0, 1.95, 0, 1.64, 0.1, 0.5, { under: true });
    for (const x of [-0.73, 0, 0.73]) g.box(x, 0.75, 0, 0.045, 1.2, 0.4);
    for (const y of [1.12, 1.52]) g.box(0, y, 0, 1.44, 0.025, 0.36, { under: true });
    if (g.fine) for (let i = 0; i < 18; i++) { const r = 0.05 + 0.03 * hash(i, 1); g.ink('glaze', [0xe8ece8, 0x5a7a9a, 0x9ab098][i % 3]).at(-0.6 + (i % 6) * 0.24, [0.75, 1.145, 1.545][Math.floor(i / 6)], 0, 0, 1, (g) => g.round([[r * 0.5, 0], [r, r * 1.2], [r * 0.9, r * 1.2], [r * 0.4, 0.01]], 10)); } // prettier-ignore
  });
  // the clock
  return g.at(-1.7, 0, -2.6, 90, 1, (g) => {
    wood(g, 0x4a2818)
      .box(0, 0, 0, 0.44, 0.4, 0.3)
      .box(0, 0.4, 0, 0.32, 1.1, 0.22)
      .box(0, 1.5, 0, 0.46, 0.5, 0.3)
      .box(0, 2.0, 0, 0.54, 0.07, 0.36, { under: true, top: 0.9 });
    if (g.fine) g.ink('glaze', 0xf4efe0).push().move(0, 1.75, 0.152).tilt(90).round([[0.17, 0], [0, 0.005]], 24).pop().ink('metal', 0x1c1814).beam([0, 1.75, 0.165], [0.07, 1.83, 0.165], 0.014, 0.008).beam([0, 1.75, 0.165], [-0.03, 1.89, 0.165], 0.01, 0.008).ink('bronze').push().move(0, 0.75, 0.115).tilt(90).round([[0.07, 0], [0, 0.02]], 16).pop(); // prettier-ignore
  });
}
/** the bedroom: a bed with four posts and a net, a chest, a mirror */
function bedroom(g) {
  g.at(-0.75, 0, -1.4, 0, 1, (g) => {
    wood(g).box(0, 0.32, 0, 1.75, 0.14, 2.1, { under: true });
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * 0.86, 0, z * 1.03, 0, 1, (g) => g.round([[0.05, 0], [0.035, 0.12], [0.055, 0.4], [0.035, 0.6], [0.05, 1.2], [0.03, 2.1], [0.05, 2.16], [0, 2.26]], g.sides(9, 4))); // prettier-ignore
    for (const s of [-1, 1]) g.beam([s * 0.86, 2.08, -1.03], [s * 0.86, 2.08, 1.03], 0.04, 0.04).beam([-0.86, 2.08, s * 1.03], [0.86, 2.08, s * 1.03], 0.04, 0.04); // prettier-ignore
    wood(g, POLISHED).box(0, 0.46, -1.03, 1.7, 0.6, 0.05);
    g.ink('cloth', 0xf0eadc).box(0, 0.46, 0.02, 1.62, 0.17, 1.98).ink('cloth', SHADES[4]).box(0, 0.5, 0.45, 1.66, 0.145, 1.15);
    for (const s of [-1, 1]) g.ink('cloth', 0xf6f2e8).ball(s * 0.4, 0.69, -0.72, 0.32, 0.1, 0.2, 10);
    // the net, tied back at the posts
    if (g.fine) for (const x of [-1, 1]) for (const z of [-1, 1]) g.solid(false).ink('cloth', 0xe9e8e0, { p: 0.05 }).at(x * 0.86, 0.5, z * 1.03, 0, 1, (g) => g.round([[0.13, 0], [0.09, 0.35], [0.06, 0.55], [0.12, 0.9], [0.2, 1.52]], 9)).solid(true); // prettier-ignore
  });
  g.at(1.6, 0, -3.6, -90, 1, (g) => { wood(g).box(0, 0, 0, 1.3, 0.62, 0.55).ink('bronze').box(0, 0.36, 0.28, 0.1, 0.12, 0.02); }); // prettier-ignore
  g.at(0.6, 0, 2.2, 0, 1, (g) => (rug(g, 1.8, 1.2, 0x2f3f66), 0));
  return g.at(1.65, 0, 0.2, -90, 1, (g) => { board(g, 1.0, 0.45, 0.75); wood(g).box(0, 0.75, -0.14, 0.62, 0.86, 0.05); if (g.fine) g.ink('steel', 0xd8e0e0, { age: 0.1 }).quad([-0.26, 0.82, -0.112], [0.26, 0.82, -0.112], [0.26, 1.54, -0.112], [-0.26, 1.54, -0.112]); g.at(0, 0, 0.6, 180, 1, chair); }); // prettier-ignore
}
/** the office: a desk with ledgers, samples of timber with their marks, a map of a river on the wall */
function office(g) {
  g.at(0.3, 0, 0.6, 0, 1, (g) => {
    wood(g).both((g) => g.box(0.55, 0, 0, 0.42, 0.72, 0.68)).ink('teak', POLISHED, { age: 0.02 }).box(0, 0.72, 0, 1.7, 0.05, 0.84, { under: true }); // prettier-ignore
    if (!g.fine) return;
    for (let i = 0; i < 4; i++)
      g.ink('cloth', [0x5a2a22, 0x2a3a52, 0x4a4a2a, 0x5a2a22][i]).box(-0.55 + 0.02 * i, 0.77 + i * 0.045, 0, 0.26, 0.04, 0.36);
    g.ink('plain', 0xf0e8d0).box(0.1, 0.77, 0.05, 0.56, 0.02, 0.36).ink('bronze').at(0.62, 0.77, -0.1, 0, 1, (g) => g.round([[0.09, 0], [0.03, 0.05], [0.02, 0.26], [0.05, 0.3]], 12)).ink('lamp', 0xffd890, { p: 0.2 }).at(0.62, 1.05, -0.1, 0, 1, (g) => g.round([[0.11, 0], [0.07, 0.11], [0.03, 0.13]], 12)); // prettier-ignore
  });
  g.at(0.3, 0, -0.35, 0, 1, chair);
  // slices of trunks, with the merchant's mark struck into them
  if (g.fine)
    for (let i = 0; i < 5; i++)
      g.at(1.5, 0.27 + (i % 2) * 0.05, -4.4 + i * 0.72, -90, 1, (g) => {
        const r = 0.24 + 0.09 * hash(i, 6);
        g.push().move(0, r * 0.2, 0).tilt(80).ink('bark', 0x6a4a30).round([[r, -0.09], [r, 0.09]], 18).ink('teak', 0xc08a50, { age: 0.05 }).round([[r * 0.96, 0.09], [0, 0.092]], 18); // prettier-ignore
        g.ink('metal', 0x3a1a10);
        for (let k = 0; k < 3; k++) { const a = (k * 2 * PI) / 3 + i; g.beam([0, 0.096, 0], [0.09 * cos(a), 0.096, 0.09 * sin(a)], 0.016, 0.006); } // prettier-ignore
        g.pop();
      });
  // the map: hills, and a river on which the logs went south
  g.at(-1.94, 1.05, -1.2, 90, 1, (g) => {
    wood(g).box(0, -0.04, 0, 1.3, 1.08, 0.03).ink('plain', 0xe6d6aa, { age: 0.5 }).box(0, 0, 0.012, 1.2, 1.0, 0.02);
    if (g.fine) g.ink('plain', 0x3f6a86).tube(Array.from({ length: 14 }, (_, i) => [0.16 * sin(i * 0.9) - 0.1 + i * 0.012, 0.96 - i * 0.07, 0.024, 0.006 + i * 0.0008]), 4, { flat: 0.3 }).ink('plain', 0x8a6a40).each([[-0.4, 0.7, 0], [-0.3, 0.8, 0], [0.35, 0.6, 0], [0.42, 0.45, 0], [-0.42, 0.35, 0], [0.3, 0.8, 0]], (g) => g.tri([-0.06, 0, 0.024], [0.06, 0, 0.024], [0, 0.09, 0.024], { E: false })); // prettier-ignore
  });
  return g.at(-1.6, 0, 2.2, 90, 1, (g) => { board(g, 1.4, 0.4, 0.8); if (g.fine) for (let i = 0; i < 16; i++) g.ink('cloth', [0x4a2a20, 0x26344a, 0x5a4a2a][i % 3]).box(-0.55 + i * 0.07, 0.8, 0, 0.055, 0.24 + 0.05 * hash(i, 2), 0.24); }); // prettier-ignore
}
/** all of one floor: k 0 below, 1 above; F the height of the floor, mid the z of the middle of the rooms */
export function furnish(g, k, F, mid) {
  g.push().move(0, F, mid);
  g.at(-4.45, 0, 0, 0, 1, k ? bedroom : shop).at(4.45, 0, 0, 0, 1, k ? office : parlour);
  if (g.fine) for (const x of [-4.45, 0, 4.45]) g.at(x, 0, x ? 1.2 : 2.6, 0, 1, (g) => lampGlobe(g, 2.45)); // prettier-ignore
  if (g.fine) for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) curtain(g, s * 6.31, z, s * -90); // prettier-ignore
  rug(g.push().move(-0.45, 0, 0.3), 1.0, 8, k ? 0x2f3f66 : 0x7a2620);
  g.pop();
  if (k) g.at(-1.5, 0, -4.2, 60, 1, chair).at(-1.7, 0, 3.6, 90, 1, chair);
  else g.at(-1.95, 0, -2.2, 90, 1, (g) => { board(g, 1.2, 0.4, 0.8); if (g.fine) g.ink('glaze', 0x2f5a80).at(0, 0.8, 0, 0, 1, (g) => g.round([[0.08, 0], [0.13, 0.12], [0.1, 0.24], [0.05, 0.3], [0.07, 0.34]], 14)).ink('leaf', 0x4a7a3a, { q: 0.6 }).ball(0, 1.32, 0, 0.24, 0.2, 0.24, 10); }); // prettier-ignore
  return g.pop();
}
