// What a stand, a table or a stack comes apart into when a car drives through it (loose.js). Nothing here is ever set along a road by itself.
import { M, TINT, STEEL, table, bowl, pot, crate } from './parts.js';
export const BITS = {
  // as `tables`, without the stools
  tableBare: (f) => table(f, 0, 0, 0.95, 0.62, 0.73, false),
  bitCrate: (f) => crate(f, 0, 0, 0, TINT),
  // a mango, an orange; larger: a coconut, a melon
  bitFruit: (f) => f.ink(TINT, M.fruit).ball(0, 0.05, 0, 0.05, 0.05, 0.05, 8),
  bitBowl: (f) => bowl(f, 0, 0, 0, 0.09),
  bitPot: (f) => pot(f, 0, 0, 0, 0.16, 0.2),
  bitPlank: (f) => f.ink(0x9a7446, M.wood).box(0, 0, 0, 1.1, 0.022, 0.13),
  // a sheet of corrugated iron, a little bent, and a piece of tarpaulin
  bitSheet: (f) => f.ink(STEEL, M.steel).sheet([-0.8, 0.05, 0.4], [0.8, 0.02, 0.4], [0.8, 0.09, -0.4], [-0.8, 0.02, -0.4], 5, 1, (u) => [0, 0.05 * Math.sin(u * 7), 0]), // prettier-ignore
  bitTarp: (f) => f.ink(TINT, M.cloth).sheet([-0.9, 0.02, 0.7], [0.9, 0.06, 0.7], [0.8, 0.03, -0.7], [-0.9, 0.08, -0.7], 6, 4, (u, v) => [0, 0.07 * Math.sin(u * 9 + v * 4) + 0.05 * Math.sin(v * 11), 0]), // prettier-ignore
  bitPole: (f) => f.ink(STEEL, M.steel).rod([-1.05, 0.02, 0], [1.05, 0.02, 0], 0.02, undefined, 6, true),
  // a foam box for fish or for meals
  bitFoam: (f) => f.ink(0xf1f0ea, M.card).box(0, 0, 0, 0.46, 0.24, 0.32, { r: 0.012 }).box(0, 0.245, 0, 0.48, 0.05, 0.34, { r: 0.012 }), // prettier-ignore
  // a steel post at the edge of a pavement
  bollard: (f) => f.ink(0x32383a, M.steel).rod([0, 0, 0], [0, 0.86, 0], 0.055, 0.06, 10, true).rod([0, 0, 0], [0, 0.05, 0], 0.09, 0.09, 10, true).ink(0xd8dad6, M.paint).rod([0, 0.64, 0], [0, 0.74, 0], 0.062, 0.062, 10, true), // prettier-ignore
  // a piece of a flower pot or a water jar
  bitShard: (f) => f.ink(TINT, M.concrete).sheet([-0.12, 0.01, 0.09], [0.13, 0.01, 0.07], [0.08, 0.01, -0.11], [-0.09, 0.01, -0.08], 3, 2, (u) => [0, 0.045 * Math.sin(u * Math.PI), 0]), // prettier-ignore
};
