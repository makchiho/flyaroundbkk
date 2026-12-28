// Five wagons of wax, each with a story of its own, made up after the manner of Ubon: the serpent, the elephant with three heads, the golden swan, the toad
// who fought the sky for rain, and the lions. Fronts look to +z, 0 is the ground. A candle rides on every one, for it is what the monks are brought.
import { elephant, singha } from '../kit/figures.js';
import { angel, candle, crown, petals, WAX, DEEP, PALE } from '../kit/wax.js';
import { cart, fire, wagon, DECK, LEN, WIDE } from '../thung-si-mueang/wagon.js';
const { sin, cos } = Math;
const stage = (g, z, rows) => {
  for (const [w, l, y, h] of rows) {
    g.ink('carving', y ? PALE : WAX, { p: 0.4, glow: 1 }).box(0, y, z, w, h - 0.07, l);
    g.ink('kanok', 0xb98a4c, { p: 0.12, glow: 0.8 }).box(0, y + h - 0.07, z, w + 0.1, 0.07, l + 0.1, { under: true });
  }
};
const tree = (g, x, y, z, r, h) => {
  g.push().move(x, y, z);
  if (g.fine) (petals(g, r * 1.2, 0.36, 12), petals(g, r * 1.08, 0.54, 10, PALE));
  candle(g, r, h);
  g.pop();
};
const four = (g, rows, h) => { for (const [x, z, t] of rows) g.at(x, DECK, z, t, 1, (g) => angel(g, h)); }; // prettier-ignore
// a crest of little flames along the edge of the deck, a fan of them over the drawbar
const leaf = [[-0.13, 0], [0.13, 0], [0.17, 0.13], [0.1, 0.25], [0.12, 0.34], [0, 0.52], [-0.05, 0.38], [-0.14, 0.27], [-0.17, 0.13]]; // prettier-ignore
const crest = (g) => {
  if (!g.level) return;
  g.ink('kanok', PALE, { p: 0.12, glow: 1 });
  const n = g.fine ? 24 : 13;
  g.both((g) => {
    for (let i = 0; i < n; i++) g.at(WIDE / 2 + 0.02, -0.04, ((i + 0.5) / n - 0.5) * LEN, 90, (9.6 / n) * (i % 2 ? 2.1 : 2.6), (g) => g.plate(leaf, -0.03, 0.06)); // prettier-ignore
  });
  for (let i = -3; i <= 3; i++)
    g.at(i * 0.4, -0.04, LEN / 2 + 0.03, 0, 1.75 - 0.22 * Math.abs(i), (g) => g.plate(leaf, -0.03, 0.06));
  // the front panel: a great leaf between two small ones, and petals under it
  g.push().move(0, 0.45 - DECK, LEN / 2 + 0.02);
  for (const [x, k] of [[0, 1.5], [-0.62, 1.2], [0.62, 1.2], [-1.14, 0.95], [1.14, 0.95]]) g.at(x, 0, 0, 0, k, (g) => g.plate(leaf, -0.02, 0.05)); // prettier-ignore
  g.pop();
};
function three(g) {
  // the elephant that carries the king of the sky: three heads, a howdah like a little temple
  cart(g);
  g.push().move(0, DECK, 0);
  crest(g);
  stage(g, 0.5, [[2.3, 5.4, 0, 0.34]]); // prettier-ignore
  const o = { skin: 'carving', colour: WAX, o: { p: 0.45, age: 0.05, glow: 1 } };
  g.push().move(0, 0.34, 0.2);
  elephant(g, 2.35, { ...o, trunk: 'up' });
  for (const s of [-1, 1]) g.at(s * 0.52, 0, 0.35, s * 34, 1, (g) => elephant(g, 2.2, { ...o, half: true }));
  // cloth of honour over the back, and what stands on it
  g.ink('kanok', PALE, { p: 0.25, glow: 1 }).sheet((u, v) => { const a = (u - 0.5) * 3.1; return [sin(a) * 0.86, 1.6 + cos(a) * 0.84, 0.15 - 1.35 * v]; }, g.level ? 14 : 6, 3); // prettier-ignore
  g.ink('carving', PALE, { p: 0.3, glow: 1 }).box(0, 2.38, -0.5, 1.15, 0.2, 1.15);
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.ink('kanok', WAX, { p: 0.2, glow: 1 }).tube([[x * 0.46, 2.55, -0.5 + z * 0.46, 0.05], [x * 0.44, 3.3, -0.5 + z * 0.44, 0.045]], 6); // prettier-ignore
  g.push().move(0, 3.28, -0.5);
  crown(g, 0.66, 1.35);
  g.pop();
  if (g.fine) g.at(0, 2.58, -0.5, 0, 1, (g) => angel(g, 0.8));
  g.pop();
  tree(g, 0, 0.1, -3.0, 0.4, 3.2);
  fire(g, 0.95);
  g.pop();
  four(g, [[-1, 3.7, 12], [1, 3.7, -12]], 1.05); // prettier-ignore
}
function swan(g) {
  // the hamsa: a neck like a river, wings laid along the wagon, a tail of flames, the candle on its back
  cart(g);
  g.push().move(0, DECK, 0);
  crest(g);
  const n = g.close ? 20 : g.level ? 13 : 7;
  g.ink('carving', WAX, { p: 0.4, glow: 1 }).tube([[0, 0.95, 2.6, 0.32], [0, 0.88, 2.1, 0.72], [0, 0.86, 1.1, 0.98], [0, 0.92, -0.4, 1.0], [0, 1.1, -1.8, 0.72], [0, 1.35, -2.8, 0.36]], n, { smooth: 2 }); // prettier-ignore
  g.ink('kanok', PALE, { p: 0.22, glow: 1 }).tube([[0, 1.0, 2.35, 0.44], [0, 1.5, 2.95, 0.36], [0, 2.15, 3.12, 0.29], [0, 2.8, 2.88, 0.24], [0, 3.3, 2.78, 0.22], [0, 3.62, 2.98, 0.2]], n, { smooth: 3 }); // prettier-ignore
  g.ink('plain', PALE, { glow: 0.4 }).ball(0, 3.72, 3.1, 0.26, 0.25, 0.32, n);
  g.ink('plain', DEEP, { glow: 0.4 }).tube([[0, 3.7, 3.3, 0.16], [0, 3.66, 3.6, 0.1], [0, 3.56, 3.84, 0.03]], 8, { smooth: 1 }); // prettier-ignore
  if (g.level) g.both((g) => g.ink('glaze', 0x18100a).ball(0.215, 3.77, 3.22, 0.045)); // prettier-ignore
  // from the beak hang tassels
  if (g.fine) g.ink('kanok', PALE, { p: 0.1, glow: 1 }).tube([[0, 3.55, 3.82, 0.012], [0, 3.1, 3.84, 0.012]], 4).round([[0, 0], [0.09, 0.03], [0.05, 0.2], [0.015, 0.26]].map(([r, y]) => [r, y + 2.86]), 7); // prettier-ignore
  g.push().move(0, 3.92, 3.0);
  crown(g, 0.17, 0.66);
  g.pop();
  // wings: rows of feathers laid over the body from below upwards, each longer than the one under it, the last ones standing free
  const F = [[-0.13, 0], [0.13, 0], [0.21, 0.35], [0.17, 0.75], [0, 1.12], [-0.12, 0.8], [-0.2, 0.4]], rows = g.level ? 4 : 2; // prettier-ignore
  for (const s of [-1, 1])
    for (let r = 0; r < rows; r++)
      for (let i = 0, n = g.level ? 9 - r : 4; i < n; i++) {
        const a = -0.1 + r * (g.level ? 0.3 : 0.6), z = 1.75 - i * (g.level ? 0.4 : 0.9), R = z > -0.3 ? 1.0 : 1.0 + (z + 0.3) * 0.12; // prettier-ignore
        g.push().move(s * (R * cos(a) + 0.03 * r), 0.9 + R * sin(a), z).turn(s * 90).tilt(-12 * r).roll(s * (74 - 9 * r)).size(0.95 + 0.2 * r); // prettier-ignore
        g.ink(r % 2 ? 'kanok' : 'carving', r % 2 ? PALE : WAX, { p: 0.2, glow: 1 })
          .plate(F, -0.02, 0.05)
          .pop();
      }
  tree(g, 0, 1.72, -0.5, 0.36, 2.7);
  fire(g, 0.9);
  g.pop();
  four(g, [[-1.05, 3.4, 20], [1.05, 3.4, -20], [-1.05, -3.2, 60], [1.05, -3.2, -60]], 1.05); // prettier-ignore
}
function toad(g) {
  // the king of toads, who went to war with the sky because it gave no rain, and won
  cart(g);
  g.push().move(0, DECK, 0);
  crest(g);
  stage(g, 0.9, [[2.5, 4.2, 0, 0.36], [2.1, 3.5, 0.36, 0.3]]); // prettier-ignore
  g.push().move(0, 0.66, 0.7);
  const n = g.close ? 26 : g.level ? 16 : 8;
  g.ink('carving', WAX, { p: 0.5, glow: 1 }).tube([[0, 0.5, -1.2, 0.36], [0, 0.72, -0.8, 0.74], [0, 0.98, -0.1, 0.92], [0, 1.22, 0.5, 0.84], [0, 1.42, 1.0, 0.7], [0, 1.44, 1.34, 0.44]], n, { smooth: 2 }); // prettier-ignore
  // a broad head; belly and throat, paler
  g.ball(0, 1.46, 1.02, 0.8, 0.42, 0.56, n);
  g.ink('plain', PALE, { glow: 0.4 }).ball(0, 0.88, 0.66, 0.74, 0.74, 0.58, n).ball(0, 1.24, 1.04, 0.68, 0.3, 0.5, n);
  // the wide mouth
  g.ink('plain', DEEP, { glow: 0.4 }).tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - 0.5) * 2.9; return [0.785 * sin(a), 1.35 + 0.07 * sin(a) ** 2, 1.02 + 0.55 * cos(a), 0.026 * (1 - (i / 7 - 1) ** 6)]; }), 5); // prettier-ignore
  g.both((g) => {
    g.ink('carving', WAX, { p: 0.35, glow: 1 }).ball(0.44, 1.92, 0.92, 0.27, 0.27, 0.27, n);
    g.ink('plain', PALE, { glow: 0.4 }).ball(0.5, 1.95, 1.03, 0.21, 0.21, 0.2, n);
    g.ink('glaze', 0x18100a).ball(0.53, 1.96, 1.19, 0.12, 0.075, 0.06, 10);
    // haunch, foot, and the arm he leans on
    g.ink('carving', WAX, { p: 0.45, glow: 1 }).tube([[0.62, 0.62, -0.7, 0.4], [0.98, 0.72, -0.1, 0.36], [1.02, 0.34, 0.3, 0.22], [0.92, 0.1, -0.1, 0.14], [1.0, 0.07, 0.6, 0.12]], n / 2 + 3, { smooth: 2 }); // prettier-ignore
    g.tube(
      [
        [0.6, 1.1, 0.7, 0.24],
        [0.86, 0.7, 0.92, 0.18],
        [0.72, 0.3, 1.2, 0.14],
        [0.7, 0.08, 1.36, 0.12],
      ],
      n / 2 + 2,
      { smooth: 2 },
    );
    if (g.level) for (let i = -1; i <= 1; i++) g.tube([[0.7 + i * 0.05, 0.07, 1.36, 0.06], [0.7 + i * 0.17, 0.05, 1.66, 0.05], [0.7 + i * 0.19, 0.05, 1.72, 0.02]], 5).tube([[1.0 + i * 0.05, 0.06, 0.6, 0.06], [1.0 + i * 0.16, 0.05, 0.94, 0.05], [1.0 + i * 0.18, 0.04, 1.0, 0.02]], 5); // prettier-ignore
    // warts, as flowers
    if (g.fine) for (const [x, y, z] of [[0.55, 1.5, 0.1], [0.72, 1.2, -0.3], [0.36, 1.66, -0.1], [0.6, 1.05, -0.82], [0.3, 1.38, -0.7]]) g.ink('plain', PALE, { glow: 0.4 }).ball(x, y, z, 0.09, 0.07, 0.09, 7).ball(x * 1.05, y + 0.05, z, 0.045, 0.05, 0.045, 6); // prettier-ignore
  });
  // a collar and a crown: he is a king
  g.ink('kanok', PALE, { p: 0.16, glow: 1 }).tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 3.4; return [0.82 * sin(a), 1.1 - 0.16 * cos(a), 0.62 + 0.66 * cos(a), 0.06]; }), 6); // prettier-ignore
  g.push().move(0, 2.02, 0.62);
  crown(g, 0.32, 1.15);
  g.pop().pop();
  tree(g, 0, 0.1, -2.5, 0.42, 3.3);
  fire(g, 1);
  g.pop();
  four(g, [[-1, 3.9, 14], [1, 3.9, -14], [-1.1, -1.6, 70], [1.1, -1.6, -70]], 1.05); // prettier-ignore
}
function lions(g) {
  // two lions before a mountain of steps, and the tallest candle of all on it
  cart(g);
  g.push().move(0, DECK, 0);
  crest(g);
  stage(g, -0.9, [[2.5, 4.4, 0, 0.45], [2.0, 3.4, 0.45, 0.42], [1.5, 2.4, 0.87, 0.4], [1.15, 1.5, 1.27, 0.36]]); // prettier-ignore
  for (const s of [-1, 1]) g.at(s * 0.72, 0, 2.9, s * 7, 1, (g) => singha(g, 2.15, { skin: 'carving', colour: WAX, trim: 'kanok', o: { p: 0.3, age: 0.05, glow: 1 } })); // prettier-ignore
  tree(g, 0, 1.63, -0.9, 0.44, 3.2);
  if (g.fine) for (const [x, z, t] of [[-0.95, 0.3, 10], [0.95, 0.3, -10], [-0.95, -2.1, 60], [0.95, -2.1, -60]]) g.at(x * 0.9, 0.45, z, t, 1, (g) => angel(g, 0.85)); // prettier-ignore
  fire(g, 1.1);
  g.pop();
}
/** model, what it is: [English, Thai] */
export const WAGONS = [
  [wagon, ['The serpent', 'พญานาค']],
  [three, ['The elephant with three heads', 'ช้างเอราวัณ']],
  [swan, ['The golden swan', 'หงส์ทอง']],
  [toad, ['The king of toads', 'พญาคันคาก']],
  [lions, ['The lions', 'สิงห์คู่']],
];
