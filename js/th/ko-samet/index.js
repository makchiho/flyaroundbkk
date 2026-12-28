// Ko Samet, the point: granite in the surf, the prince and the mermaid of the poem on the largest rock, the white beach that runs away behind them.
// What one can do: play the flute, and everybody within hearing falls asleep, as the tale has it (flute.js). Rocks, palms, boats and people are made up.
import { fleet, longtail, palms } from '../andaman.js';
import { litter, prints, trail } from '../andaman-sand.js';
import { block, boulder, granite, strewn } from '../granite.js';
import { rocks } from '../karst.js';
import { mermaid, prince } from './figures.js';
import { spell } from './flute.js';
export { place } from './place.js';
const { sin, cos } = Math;
// rocks: x, z, half axes, height over the sea
const ROCKS = [[-0.2, 3.5, 3.2, 2.5, 1.8], [-2.7, 5.6, 2.3, 1.9, 2.5], [-5.6, 3.4, 2.4, 1.8, 1.5], [2.6, 6.4, 1.9, 1.5, 1.0], [-1, 8.6, 2.2, 1.6, 1.2], [-9.4, 5.4, 2.6, 2.1, 1.9], [-5.8, 8.6, 1.8, 1.4, 0.8], [5.4, 8.8, 1.5, 1.2, 0.55], [-13.6, 3.6, 2.4, 1.8, 1.1]]; // prettier-ignore
const ring = (x, z, a, b, i) => Array.from({ length: 12 }, (_, k) => [x + a * (1 + 0.12 * sin(i * 2 + k * 1.9)) * cos(k * 0.5236), z + b * (1 + 0.12 * cos(i * 3 + k * 2.3)) * sin(k * 0.5236)]); // prettier-ignore
export function* build(P) {
  P.skin({ main: granite() });
  P.flood(0xffc890, 0.5, 6);
  const y = (x, z) => (P.flat ? 0.6 : P.ground(x, z));
  yield* rocks(P, 'rocks', ROCKS.map(([x, z, a, b, h], i) => ({ plan: ring(x, z, a, b, i), h, foot: -2.5, seed: 31 + i, notch: 0, ledges: 0, drip: 0, rough: 0.05, hollow: 0, lean: 0, shoulder: i ? 0.45 : 0.8, round: i ? 1 : 0.7 })), { near: 160, close: 18, cells: [1, 0.4, 0.22], colour: 0xb0a698, green: 0, age: 0.6 }); // prettier-ignore
  P.part('prince', { near: 60, close: 9, cast: true }, (g) => g.at(0.75, 1.62, 2.35, 143, 1.95, (g) => prince(g)));
  P.part('mermaid', { near: 60, close: 9, cast: true }, (g) =>
    g.at(-1.35, 1.64, 1.95, 156, 1.95, (g) => mermaid(g.push().size(-1, 1, 1)) && g.pop()),
  );
  // smaller stones round about, half in the sand
  const shapes = [boulder(block(3)), boulder(block(8)), boulder(block(14))];
  strewn(shapes, [-20, -3, 7, 13], {
    on: (x, z) => z > 1.5 - 0.12 * x && z < 11 && !(x > 1 && z < 3),
    step: 2.6,
    size: [0.25, 0.85],
    ground: y,
    seed: 5,
    share: 0.6,
    free: (x, z, r) => ROCKS.every(([a, b, c]) => Math.hypot(a - x, b - z) > c * 0.8 + r),
  }).forEach((rows, i) =>
    // prettier-ignore
    P.copies('stones ' + i, { near: 50, close: 10, far: 200, solid: true }, shapes[i], rows),
  );
  palms(P, [[-22, -17], [-6, -21], [14, -25], [40, -33]], 8, { y, seed: 4, h: [8, 13] }); // prettier-ignore
  fleet(P, 'long-tails', 'longtail', [[34, 26, 70, 0xc8402c], [47, 34, 78, 0x2a7ab0], [-30, 40, 40, 0xe0a030]]); // prettier-ignore
  prints(P, 'prints', [trail([[22, -13], [12, -8], [5.4, -2.6], [2.4, 0.2]], 0.62, 0.2, 1), trail([[14, -15], [3, -7], [-3, -3]], 0.62, 0.3, 2)], { y }); // prettier-ignore
  litter(P, 'drift', [[-14, -1], [4, -0.6], [16, -4], [34, -8]], { y, n: 1, w: 1.4, seed: 3 }); // prettier-ignore
  P.lamp(3.4, 0.9, 0.4, 0.5, 0xffd6a0, { spark: false });
  P.lamp(-2.6, 0.9, 0.2, 0.4, 0xffd6a0, { spark: false });
  (P.sound('surf', 2, 0, 9, { r: 60 }), P.sound('birds', -8, 6, -20, { r: 40, gain: 0.4 }));
  spell(P);
  P.point({ id: 'prince', name: 'The prince and the mermaid', local: 'พระอภัยมณีกับนางเงือก', x: 1.6, y: 1.2, z: 0.6, r: 4.5, kind: 'view', about: 'A giantess kept the prince in a cave under the sea. The mermaid swam him here, with his flute and very little else.' }); // prettier-ignore
}
