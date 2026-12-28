// What lies on the ice: whole fish side by side, crabs with their claws tied, prawns, squid, mackerel in round baskets; and the counters they lie on.
import { dice } from '../kit/ruins.js';
import { fish, good, lot } from '../market/goods.js';
import { bulb, scales, tag, PRICES } from '../market/stalls.js';
const { floor, sin } = Math;
export const W = 2.3,
  D = 1.15,
  HIGH = 0.78; // of a counter // prettier-ignore
/** boards of 2.1 by 1 m, tilted to the buyer by whoever puts them; the front is +z */
export const BOARDS = ['sea bass', 'red snapper', 'prawns', 'crabs', 'squid', 'mackerel', 'mixed'];
const TONE = { 'sea bass': 0xb0b8b8, 'red snapper': 0xc87864, prawns: 0xb8a894, crabs: 0x5a7884, squid: 0xd8c4bc, mackerel: 0x9aa8a8, mixed: 0xa8a8a0 }; // prettier-ignore
export function board(P, g, name) {
  if (!g.fine) return void g.ink('plain', TONE[name]).box(0, 0, 0, 1.95, 0.08, 0.86);
  const r = dice(name.length * 31 + 5);
  const ice = () => { g.ink('plain', 0xe4ecee, { age: 0 }).box(0, -0.02, 0, 2.06, 0.05, 0.98); if (g.close) for (let i = 0; i < 90; i++) g.ink('glaze', i % 3 ? 0xeef4f6 : 0xd4e2e8, { age: 0 }).at((r() - 0.5) * 2, 0.022, (r() - 0.5) * 0.94, r() * 360, 1, (g) => g.box(0, 0, 0, 0.05 + 0.03 * r(), 0.022, 0.045)); }; // prettier-ignore
  const lie = (n, l, o, z = 0, lean = 14) => { for (let i = 0; i < n; i++) g.at(((i + 0.5) / n - 0.5) * 1.96, 0.035 + 0.006 * (i & 1), z - l * 0.48, lean + (r() - 0.5) * 9, 0.94 + 0.14 * r(), (g) => fish(g, l, { ...o, bent: (r() - 0.5) * 0.1 })); }; // prettier-ignore
  if (name === 'sea bass')
    (ice(), lie(9, 0.62, { h: 0.27, back: 0x54646a, belly: 0xd8dcd8 }, 0.12), lie(8, 0.4, { h: 0.3, back: 0x7a8074, belly: 0xe0dfd2 }, -0.3, -20)); // prettier-ignore
  else if (name === 'red snapper')
    (ice(), lie(10, 0.46, { h: 0.38, back: 0xb8483a, belly: 0xe6b0a0 }, 0.24), lie(11, 0.4, { h: 0.36, back: 0xc0604a, belly: 0xecc4b4 }, -0.24)); // prettier-ignore
  else if (name === 'mixed')
    (ice(), lie(4, 0.86, { h: 0.2, back: 0x3c5058, belly: 0xc8d0d0 }, 0, 78 - 90), lie(5, 0.3, { h: 0.5, back: 0x6a6a5c, belly: 0xb8b4a0 }, 0.34, 30)); // prettier-ignore
  else if (name === 'mackerel') { for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) g.at((i - 1.5) * 0.51, 0.035 * (1 - k), (k - 0.5) * 0.49, r() * 30, 1, (g) => lot(g, 'mackerel', 0.24, i + k)); } // prettier-ignore
  else {
    // heap beside heap, crabs and squid closer than prawns, which lie in trays
    ice();
    const [n, m, k] = name === 'prawns' ? [4, 2, 1] : [6, 3, 1.3];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) g.at(((i + 0.5) / n - 0.5) * 2.02, 0.03, ((j + 0.5) / m - 0.5) * 0.94, name === 'squid' ? (r() - 0.5) * 24 : r() * 360, k, (g) => good(g, name, 0.25, i * 3 + j)); // prettier-ignore
  }
  if (g.fine) for (const x of [-0.72, 0.05, 0.78]) tag(P, g.push().move(x, 0.09, 0.46), PRICES[floor(r() * PRICES.length)], 0.16), g.pop(); // prettier-ignore
}
/** a tiled counter with a gutter, its scales and lamps; +z is the buyer's side */
export function counter(g, seed, { lamp = 2.35, tile = [0xdfe8e6, 0xa8ccd0, 0xe6e2d2][seed % 3] } = {}) {
  g.ink('tiles', tile, { age: 0.45 }).box(0, 0, 0, W, HIGH, D - 0.1);
  if (!g.fine) return g;
  g.ink('steel', 0xb8bec0, { age: 0.3 }).box(0, HIGH, 0, W + 0.04, 0.035, D).beam([-W / 2, HIGH + 0.02, D / 2 + 0.02], [W / 2, HIGH + 0.02, D / 2 + 0.02], 0.06, 0.09); // prettier-ignore
  g.at(W / 2 - 0.18, HIGH + 0.035, -D / 2 - 0.05, -8, 0.8, (g) => scales(g, [0xd8641a, 0x2f7a5a, 0x3a6a9a][seed % 3]));
  g.push().solid(false);
  for (const e of [-1, 1]) g.at(e * 0.56, lamp + 0.9, 0.15, 0, 1, (g) => bulb(g, 0.9 + 0.1 * sin(seed * 3 + e), 0xc8281c));
  g.pop();
  return g;
}
/** a crate of blue or red plastic with fish on ice, on the floor */
export function crate(g, seed) {
  const c = [0x2f5f98, 0xe6e8e2, 0x3a6a5a, 0xe6e8e2][seed % 4], r = dice(seed + 3); // prettier-ignore
  g.ink('plain', c, { age: 0.3 }).box(0, 0, 0, 0.62, 0.3, 0.42, { no: 'Y' });
  if (!g.fine) return g.ink('plain', 0xb0b8b8).box(0, 0.2, 0, 0.6, 0.08, 0.4);
  g.both((g) => g.box(0.31, 0.27, 0, 0.05, 0.05, 0.48))
    .box(0, 0.27, 0.215, 0.62, 0.05, 0.05)
    .box(0, 0.27, -0.215, 0.62, 0.05, 0.05);
  g.ink('plain', 0xe0e8ea).box(0, 0.1, 0, 0.58, 0.12, 0.38);
  for (let i = 0; i < 9; i++) g.at((r() - 0.5) * 0.42, 0.225 + 0.008 * i, -0.13 + (r() - 0.5) * 0.12, (r() - 0.5) * 60 + (i & 1 ? 180 : 0), 1, (g) => fish(g, 0.26, { h: 0.26, back: 0x4a6a74, belly: 0xd8dcd6 })); // prettier-ignore
  return g;
}
