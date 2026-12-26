// The fleet: wooden ferries with two decks, speedboats, water scooters, a parachute behind a boat.
import { COPY } from '../kit/mats.js';
const { sin, cos, PI } = Math;
const plan = (w, l) => [[w / 2, l * 0.18], [w * 0.46, -l / 2], [-w * 0.46, -l / 2], [-w / 2, l * 0.18], [-w * 0.33, l * 0.36], [0, l / 2], [w * 0.33, l * 0.36]]; // prettier-ignore
/** a ferry to the islands, 22 m, afloat at y = 0, its bow to +z; its band in the colour of the copy */
export function ferry(g) {
  const L = 22, W = 5.6; // prettier-ignore
  g.ink('paint', COPY, { age: 0.35 }).loft([[0.72, -0.8], [0.9, 0.2], [0.97, 0.75]], plan(W, L)); // prettier-ignore
  g.ink('paint', 0xf0eee6, { age: 0.4 }).loft(
    [
      [0.97, 0.75],
      [1, 1.75],
    ],
    plan(W, L),
    { lid: false },
  );
  const deck = (y, k) => g.ink('teak', 0x8a7050, { age: 0.5, q: 1 }).flat(plan(W * k, L * k), y);
  deck(1.1, 0.98);
  // the bow rises in a stem post
  g.ink('paint', COPY, { age: 0.3 }).beam([0, 1.2, L * 0.47], [0, 3.0, L * 0.53], 0.22, 0.3);
  const z0 = -L * 0.46, z1 = L * 0.24, zm = (z0 + z1) / 2, l = z1 - z0; // prettier-ignore
  for (const [y, n] of [[3.35, 0], [5.6, 1]]) g.ink('paint', n ? 0xd8dcd8 : 0xf0eee6, { age: 0.4 }).box(0, y, zm + (n ? -0.6 : 0), W * 0.96, 0.14, l - n * 1.2, { under: true }); // prettier-ignore
  g.ink('paint', COPY, { age: 0.3 }).both((g) => g.box(W * 0.475, 3.3, zm, 0.08, 0.32, l + 0.04));
  if (!g.fine) return g.ink('room', 0x4a4030).box(0, 1.8, zm, W * 0.8, 1.55, l * 0.9, { no: 'yY' }).ink('paint', 0xf0eee6).box(0, 3.5, zm, W * 0.9, 0.9, l * 0.92, { no: 'yY' }); // prettier-ignore
  g.ink('paint', 0xf4f2ea, { age: 0.3 }).both((g) => {
    for (let i = 0; i <= 6; i++) g.box(W * 0.44, 1.7, z0 + 0.2 + (i * (l - 0.4)) / 6, 0.11, 1.7, 0.11).box(W * 0.44, 3.45, z0 + 0.2 + (i * (l - 1.6)) / 6, 0.09, 2.2, 0.09); // prettier-ignore
    for (const y of [3.9, 4.4]) g.beam([W * 0.45, y, z0 + 0.2], [W * 0.45, y, z1 - 0.2], 0.05, 0.06);
  });
  for (const y of [3.9, 4.4]) g.beam([-W * 0.45, y, z1 - 0.2], [W * 0.45, y, z1 - 0.2], 0.05, 0.06);
  // wheelhouse, benches, tyres along the side, rings for swimming
  g.ink('paint', 0xf0eee6, { age: 0.3 }).box(0, 3.5, z1 - 1.6, W * 0.62, 2.1, 1.9, { no: 'yY' }).ink('glass', 0x4a6268, { p: 0.5 }).box(0, 4.45, z1 - 1.6, W * 0.63, 0.8, 1.7, { no: 'yYz' }); // prettier-ignore
  for (const y of [1.1, 3.49]) for (let i = 0; i < 7; i++) g.ink('teak', 0x9a7a50).both((g) => g.box(W * 0.24, y + 0.42, z0 + 1.6 + i * 1.6, W * 0.32, 0.06, 0.42, { under: true }).box(W * 0.24, y, z0 + 1.6 + i * 1.6, 0.08, 0.42, 0.36)); // prettier-ignore
  if (g.shows(0.3)) for (let i = 0; i < 5; i++) g.ink('plain', 0x1e1e20).both((g) => g.at(W * 0.5, 0.9, z0 + 2 + i * 2.8, 90, 1, (g) => g.push().tilt(90).round([[0.2, 0], [0.36, 0.02], [0.36, 0.2], [0.2, 0.22]], 12).pop())); // prettier-ignore
  for (let i = 0; i < 4; i++) g.ink('plain', 0xe8702a).at(W * 0.46, 4.0, z0 + 2.5 + i * 2.6, 90, 1, (g) => g.push().tilt(90).round([[0.18, 0], [0.33, 0.01], [0.33, 0.09], [0.18, 0.1]], 12).pop()); // prettier-ignore
  g.ink('lamp', 0xfff0d0).box(0, 3.24, zm, 0.2, 0.08, l * 0.8, { under: true });
}
/** an open motor boat of 9 m with a cloth roof, as they run to the beaches; its bow to +z */
export function speedboat(g) {
  const L = 9, W = 2.5; // prettier-ignore
  g.ink('glaze', 0xf4f3ee, { age: 0.15 }).loft(
    [
      [0.6, -0.4],
      [0.93, 0.25],
      [1, 0.95],
    ],
    plan(W, L),
  );
  g.ink('glaze', COPY).loft(
    [
      [1.005, 0.6],
      [1.012, 0.8],
    ],
    plan(W, L),
  );
  g.ink('cloth', COPY).box(0, 2.45, -0.9, W * 0.92, 0.06, 4.4, { under: true });
  if (!g.fine) return;
  g.ink('plain', 0xe4e0d4).flat(plan(W * 0.86, L * 0.9), 0.97).ink('steel').both((g) => { for (const z of [-2.9, -0.9, 1.1]) g.tube([[W * 0.42, 0.9, z, 0.025], [W * 0.42, 2.46, z, 0.025]], 5); }); // prettier-ignore
  g.ink('cloth', 0xf0ece0)
    .both((g) => g.box(W * 0.32, 0.95, -1.1, 0.5, 0.42, 3.6))
    .ink('cloth', 0xe4dfd0)
    .box(0, 0.95, 2.1, 1.5, 0.3, 1.2);
  g.ink('glass', 0x4a6a78, { p: 0.1 }).quad([-0.9, 0.97, 1.3], [0.9, 0.97, 1.3], [0.75, 1.6, 0.95], [-0.75, 1.6, 0.95]);
  for (const x of [-0.45, 0.45]) g.ink('plain', 0x24262a).box(x, 0.5, -L * 0.5 - 0.15, 0.42, 0.85, 0.6, { top: 0.8 }).box(x, -0.4, -L * 0.5 - 0.2, 0.16, 0.95, 0.24); // prettier-ignore
}
/** a water scooter, 3 m */
export function scooter(g) {
  g.ink('glaze', COPY).loft(
    [
      [0.6, -0.15],
      [1, 0.25],
      [0.8, 0.5],
      [0.45, 0.72],
    ],
    plan(1.1, 3),
    { lid: true },
  );
  if (g.fine) g.ink('cloth', 0x24262a).box(0, 0.6, -0.55, 0.42, 0.26, 1.3).ink('steel', 0x3a3c40).beam([-0.4, 1.0, 0.35], [0.4, 1.0, 0.35], 0.05).beam([0, 0.6, 0.6], [0, 1.0, 0.35], 0.12); // prettier-ignore
}
/** the wake of a boat of width w: two lines of foam and a churned middle, behind z = 0 */
export const wake = (g, w, l) => g.ink('plain', 0xf2f7f8, { age: 0 }).both((g) => g.quad([w * 0.35, 0.05, 0], [w * 0.55, 0.05, 0], [w * 1.7, 0.04, -l], [w * 1.45, 0.04, -l], { E: false })).quad([-w * 0.25, 0.05, 0], [w * 0.25, 0.05, 0], [w * 0.12, 0.04, -l * 0.7], [-w * 0.12, 0.04, -l * 0.7], { E: false }); // prettier-ignore
/** a parachute with somebody under it: the harness at 0, 0, 0, the rope runs forward and down to a boat `ahead` metres off */
export function chute(g, ahead = 60, down = 34) {
  const C = [0xf0b428, 0xe0402c, 0xf4f0e6, 0x2a8ac0], n = 16; // prettier-ignore
  for (let i = 0; i < n; i++) g.ink('cloth', C[i & 3]).sheet((u, v) => { const a = ((i + u) / n) * 2 * PI, b = (v * PI) / 2.05; return [4.6 * sin(b) * cos(a), 7 + 3.2 * cos(b), 4.6 * sin(b) * sin(a)]; }, 2, 4, { thick: 0.03 }); // prettier-ignore
  g.ink('rope');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; g.tube([[4.55 * cos(a), 7.1, 4.55 * sin(a), 0.02], [0.2 * cos(a), 0.6, 0.2 * sin(a), 0.02]], 3); } // prettier-ignore
  g.ink('cloth', 0xe05a2a).ball(0, 0, 0, 0.22, 0.36, 0.18, 8).ink('plain', 0xc89a78).ball(0, 0.5, 0, 0.12, 0.15, 0.12, 8);
  g.ink('cloth', 0x2a4a7a).both((g) =>
    g.tube(
      [
        [0.1, -0.3, 0, 0.09],
        [0.14, -0.6, 0.35, 0.07],
        [0.14, -1.0, 0.3, 0.05],
      ],
      6,
    ),
  );
  g.ink('rope').tube(
    [
      [0, 0.4, 0, 0.02],
      [0, -down * 0.6, ahead * 0.5, 0.02],
      [0, -down, ahead, 0.02],
    ],
    3,
  );
}
