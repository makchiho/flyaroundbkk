// Samila Beach, the point: rounded rocks in the surf and a mermaid on the largest of them, a paved way from the round plaza, casuarinas, those who
// sell and those who take pictures. The figure is our own drawing (mermaid.js), not the statue that sits there. Rocks, trees and carts are made up.
import { granite } from '../granite.js';
import { rocks } from '../karst.js';
import { bench, lampPost } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { mermaid } from './mermaid.js';
export { place } from './place.js';
const { sin, cos } = Math;
// rocks: x, z, half axes, height over the sea
const ROCKS = [[0, -1.2, 2.5, 2, 2.35], [-3.4, 0.2, 2.1, 1.7, 1.5], [3.3, 0.4, 2.2, 1.6, 1.35], [-1.2, 1.9, 1.6, 1.1, 1.75], [2.2, -3.8, 2.4, 1.8, 1.3], [-3.2, -4, 2.6, 2, 1.55], [-7.2, -2, 2, 1.7, 1.2], [6.8, -1.8, 2, 1.8, 1.15], [0.2, -7.2, 1.9, 1.5, 0.8], [6, -6.8, 1.7, 1.5, 0.75], [-7.6, -7, 1.8, 1.4, 0.7], [-11.6, -0.6, 1.9, 1.5, 1.25], [11.4, -0.4, 1.8, 1.6, 1.2], [15.4, 1.6, 1.3, 1.1, 1.35], [-15.2, 2.2, 1.4, 1.2, 1.5]]; // prettier-ignore
const ring = (x, z, a, b, i) => Array.from({ length: 12 }, (_, k) => [x + a * (1 + 0.12 * sin(i * 2 + k * 1.9)) * cos(k * 0.5236), z + b * (1 + 0.12 * cos(i * 3 + k * 2.3)) * sin(k * 0.5236)]); // prettier-ignore
const WAY = [[16, 26], [13, 18], [8, 11.5], [3.5, 6.5], [0.5, 4.6]]; // prettier-ignore
export function* build(P) {
  P.skin({ main: granite() });
  P.flood(0xffc890, 0.5, 6);
  yield* rocks(P, 'rocks', ROCKS.map(([x, z, a, b, h], i) => ({ plan: ring(x, z, a, b, i), h, foot: -2.5, seed: 11 + i, notch: 0, ledges: 0, drip: 0, rough: 0.05, hollow: 0, lean: 0, shoulder: i ? 0.45 : 0.82, round: i ? 1 : 0.7 })), { near: 160, close: 18, cells: [1.6, 0.7, 0.3], colour: 0x9a8a74, green: 0, age: 0.6 }); // prettier-ignore
  P.part('mermaid', { near: 60, close: 9, cast: true }, (g) => g.at(0.1, 2.26, -0.9, 28, 1.3, (g) => mermaid(g)));
  // garlands and a bowl for incense at the foot: people wish for something here
  P.part('gifts', { near: 40, close: 6, solid: false }, (g) => {
    if (!g.fine) return;
    g.at(0.4, P.flat ? 0 : P.ground(0.4, 3.9), 3.9, 0, 1, (g) => {
      g.ink('glaze', 0x3a5a6a, { age: 0.3 }).round([[0.1, 0], [0.17, 0.08], [0.18, 0.2], [0.15, 0.22], [0.13, 0.18], [0, 0.18]], 18); // prettier-ignore
      g.ink('plain', 0x8a2a22);
      for (let i = 0; i < 9; i++) g.tube([[0.07 * cos(i * 2.4), 0.17, 0.07 * sin(i * 2.4), 0.003], [0.1 * cos(i * 2.4), 0.36 + 0.02 * (i % 3), 0.1 * sin(i * 2.4), 0.003]], 4); // prettier-ignore
      for (const [x, z, c] of [[-0.42, 0.05, 0xf0a020], [0.4, -0.02, 0xf4eee0]]) for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; g.ink('petal', c, { p: 1, glow: 0.3 }).ball(x + 0.15 * cos(a), 0.025, z + 0.11 * sin(a), 0.026, 0.022, 0.026, 6); } // prettier-ignore
    });
  });
  P.part('way', { near: 130, close: 0, solid: 'floor' }, (g) => P.path(g, WAY, 2.6, { mat: 'slabs', colour: 0xb8a890, lift: 0.06, step: 3, ink: { age: 0.5 } })); // prettier-ignore
  const y = (x, z) => (P.flat ? 1.5 : P.ground(x, z));
  P.copies('benches', { near: 40, close: 8, far: 120, solid: true }, (g) => bench(g, 1.8, 'teak', 0x7a5a40), [[-9, 11, 200], [-15, 13, 190], [21, 12, 160], [27, 15, 160]].map(([x, z, t]) => [x, y(x, z), z, t])); // prettier-ignore
  const L = [[15.4, 17.4], [-3.4, 9.6], [-12, 14]]; // prettier-ignore
  P.copies(
    'lamp posts',
    { near: 60, close: 0, far: 320, solid: true },
    (g) => lampPost(g, 3.4),
    L.map(([x, z]) => [x, y(x, z), z, 0]),
  );
  for (const [x, z] of L) P.lamp(x, y(x, z) + 3.4, z, 0.45, 0xffd6a0);
  P.lamp(1.6, 2.4, 3.6, 0.35, 0xffd6a0, { spark: false });
  P.part('stalls', { near: 80, close: 8 }, (g) => {
    g.at(14.5, y(14.5, 11), 11, 250, 1, (g) => stall(g, 2.2, { goods: 'fruit', cover: 'parasol', colour: 0x2a7ab0, seed: 3 }));
    g.at(-6.5, y(-6.5, 13.5), 13.5, 160, 1, (g) => stall(g, 2.2, { goods: 'food', cover: 'parasol', colour: 0xd8602c, seed: 6 }));
  });
  for (const [x, z, h] of [[-22, 17, 13], [-28, 13, 11], [-16, 20, 14], [24, 19, 13], [31, 17, 12], [36, 22, 14], [-31, 21, 12]]) P.tree('pine', x, z, h); // prettier-ignore
  P.crowd(1.8, 7.4, 4, 1.4, { turn: 185, snap: { share: 0.7 }, hours: [7, 20] });
  P.crowd(-5, 6.6, 3, 1.2, { turn: 150, snap: { share: 0.4 }, hours: [6, 19] });
  P.crowd(13, 12.2, 2, 0.7, { turn: 80, hours: [8, 20] });
  P.seat([[-9, 0.45, 11, 200], [21.3, 0.45, 12, 160], [27, 0.45, 15, 160]].map(([x, h, z, t]) => [x, y(x, z) + h, z, t]), { hours: [6, 21] }); // prettier-ignore
  P.walk(WAY.slice(0, 4), { width: 1.6, perMetre: 0.16, hours: [6, 21] });
  P.walk([[-30, 12], [-10, 8.6], [10, 9.4], [36, 15]], { width: 2.5, perMetre: 0.06, hours: [6, 20] }); // prettier-ignore
  (P.sound('surf', 0, 0, -8, { r: 60 }), P.sound('birds', -20, 6, 18, { r: 40, gain: 0.5 }));
  P.point({ id: 'mermaid', name: 'The mermaid', local: 'นางเงือก', x: 1.5, y: 1.5, z: 5.6, r: 4.5, kind: 'view', about: 'Somebody has just left a garland. Out at sea lie two islands that people here call the Mouse and the Cat.' }); // prettier-ignore
}
