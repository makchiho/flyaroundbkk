// The boats of the floating markets: long narrow paddle boats of teak, laden with fruit, flowers, sweets, or with a kitchen on board.
// Bow to +z, the water at y = 0. Whoever paddles sits at z = SEAT, SEAT_Y over the water.
import { boat } from '../kit/town.js';
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { lot, THEMES } from './goods.js';
import { stove, tag } from './stalls.js';
const { floor } = Math;
const KINDS = { mango: ['mango', 'mango', 'mango', 'banana', 'mango', 'stickyRice', 'mango', 'papaya'], hats: ['hats', 'fans', 'hats', 'bowls', 'hats'] }; // prettier-ignore
export const SEAT = -2.05, SEAT_Y = 0.3, LONG = 6.4; // prettier-ignore
/** the boat by itself, in the colour of its copy; from afar with something bright lying in it */
export function hull(g) {
  boat(g, LONG, { kind: 'paddle', colour: COPY, wood: 0x6a4a34 });
  if (g.fine) return g.push().solid(false).ink('teak', 0x7a5a40, { q: 1, age: 0.6 }).box(0, 0.03, 0.2, 0.5, 0.03, 3.3).box(0, 0.17, SEAT - 0.05, 0.6, 0.03, 0.8, { under: true }).pop(); // prettier-ignore
  [0xd8942a, 0x6a8a34, 0xd8b84a, 0xa8482a, 0xc8b48a].forEach((c, i) => g.ink('plain', c).box(0, 0.12, -0.9 + i * 0.6, 0.62 - 0.05 * i, 0.22, 0.56, { top: 0.7 })); // prettier-ignore
  return g;
}
/** what lies in it. kind: a theme of goods.js, or 'mango' | 'noodles' | 'grill' | 'coconuts'; tags: the place, for lettering. Nothing from afar */
export function cargo(g, kind, seed = 1, { tags = null } = {}) {
  if (!g.fine) return g;
  const r = dice(seed * 19 + 7);
  g.push().solid(false).move(0, 0.05, 0);
  const put = (name, x, y, z, R, i = 0) => g.at(x, y, z, (r() - 0.5) * 20, 1, (g) => (lot(g, name, R, seed + i), tags && g.close && i % 3 === 0 && tag(tags, g.move(R * 0.3, 0.03, R * 0.9), ['20.-', '40.-', '3 ถุง 100'][i % 3]))); // prettier-ignore
  if (kind === 'noodles') {
    g.at(0, 0.02, -0.95, 0, 0.95, (g) => stove(g, 'pot'));
    g.at(0, 0.02, -0.3, 0, 0.8, (g) => stove(g, 'pot'));
    // the glass case with noodles and herbs, bowls, sauces
    g.ink('teak', 0x8a6a48, { q: 1 }).box(0, 0, 0.42, 0.62, 0.3, 0.56);
    if (g.fine) {
      g.ink('metal', 0xc8ccc8).each([[-0.29, 0.16], [0.29, 0.16], [-0.29, 0.68], [0.29, 0.68]].map(([x, z]) => [x, 0.3, z]), (g) => g.box(0, 0, 0, 0.02, 0.34, 0.02)); // prettier-ignore
      g.box(0, 0.64, 0.42, 0.62, 0.02, 0.56, { under: true });
      put('noodles', -0.13, 0.31, 0.42, 0.13);
      put('sprouts', 0.15, 0.31, 0.32, 0.11);
      put('coriander', 0.14, 0.31, 0.56, 0.11);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) g.ink('glaze', i % 2 ? 0xe8e4d8 : 0xd86a3a, { age: 0 }).at(-0.2 + (i % 3) * 0.2, k * 0.045, 1.02 + floor(i / 3) * 0.24, 0, 1, (g) => g.round([[0.04, 0], [0.09, 0.05], [0.082, 0.05], [0.03, 0.01]], 10)); // prettier-ignore
    } else g.ink('plain', 0xe8d8a8).box(0, 0.3, 0.42, 0.56, 0.3, 0.5).ink('plain', 0xe0d8c8).box(0, 0, 1.14, 0.6, 0.18, 0.5); // prettier-ignore
    put('bottles', 0, 0, 1.62, 0.18);
    put('lime', 0, 0, 2.05, 0.15, 1);
  } else if (kind === 'grill') {
    g.at(0, 0.02, -0.85, 90, 1, (g) => (stove(g, 'grill'), lot(g.move(0, 0.29, 0).turn(90), 'skewers', 0.17, seed))); // prettier-ignore
    g.at(0, 0.02, -0.15, 0, 0.9, (g) => (stove(g, 'wok'), lot(g.move(0, 0.3, 0), 'fried', 0.17, seed)));
    ['skewers', 'fried', 'parcels', 'greenChilli', 'jars', 'mixedChilli'].forEach((n, i) => put(n, i % 2 ? 0.18 : -0.18, 0.02, 0.5 + floor(i / 2) * 0.46, 0.17, i)); // prettier-ignore
  } else if (kind === 'coconuts') {
    for (let i = 0; i < 6; i++) put(i % 2 ? 'greenCoconut' : 'coconut', i % 2 ? 0.14 : -0.14, i > 3 ? 0.16 : 0, -0.9 + (i % 4) * 0.62 + (i > 3 ? 0.3 : 0), 0.24, i); // prettier-ignore
    put('banana', 0, 0, 1.75, 0.22);
  } else {
    const list = KINDS[kind] || THEMES[kind],
      R = 0.185;
    g.ink('teak', 0x8a6a48, { q: 1 }).box(0, 0.08, 0.35, 0.66, 0.08, 3.0);
    for (let k = 0; k < 7; k++)
      for (const e of [-1, 1]) {
        const slim = k > 5 ? 0.8 : 1;
        put(list[floor(r() * list.length)], e * 0.2 * slim, 0.16, -1.0 + k * 0.45, R * slim, k * 2 + (e > 0 ? 1 : 0));
      }
  }
  return g.pop();
}
/** a longer one for visitors: benches across, cushions; seats() gives where they sit */
export function ferry(g, l = 8.4) {
  boat(g, l, { kind: 'paddle', colour: COPY, wood: 0x74503a });
  if (!g.fine) return g;
  for (const z of BENCHES) g.ink('teak', 0x8a6040, { q: 1 }).box(0, 0.2, z, 0.95, 0.035, 0.34, { under: true }).ink('cloth', z > 0 ? 0xc84a3a : 0x3a7a8a, { age: 0.2 }).box(0, 0.235, z, 0.84, 0.05, 0.3); // prettier-ignore
  return g;
}
export const BENCHES = [-1.1, -0.1, 0.9, 1.9];
/** the oar of whoever stands or sits at the stern, along the side */
export const paddle = (g) => g.ink('teak', 0x8a6a48).tube([[0, 0, 0, 0.018], [0, -1.15, 0.28, 0.018]], 5).at(0, -1.12, 0.27, 0, 1, (g) => g.tilt(-14).box(0, -0.5, 0, 0.17, 0.52, 0.025, { top: [0.5, 1], under: true })); // prettier-ignore
