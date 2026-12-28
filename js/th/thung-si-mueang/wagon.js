// The temple's candle on its wagon, all of wax: naga heads at the prow, the candle on a lotus, a wall of flames behind it. Its front looks to +z,
// 0 is the ground. Made up after the manner of the wagons of Ubon.
import { naga } from '../kit/figures.js';
import { angel, candle, petals, WAX, DEEP, PALE } from '../kit/wax.js';
const { sin } = Math;
export const LEN = 9.6, WIDE = 2.9, DECK = 1.35; // prettier-ignore
const flames = [[-0.3, 0], [0.3, 0], [0.38, 0.26], [0.24, 0.46], [0.27, 0.66], [0.06, 0.84], [0.02, 1.1], [-0.12, 0.84], [-0.3, 0.62], [-0.22, 0.44], [-0.38, 0.24]]; // prettier-ignore
/** wheels, drawbar, and the skirt of carved panels; the deck is DECK high, WIDE and LEN across */
export function cart(g) {
  // wheels in the dark under the skirt
  g.ink('plain', 0x2a2a2c);
  for (const z of [-3.2, -2.2, 3]) for (const s of [-1, 1]) g.push().move(s * 1.15, 0.4, z).roll(90).round([[0, -0.12], [0.3, -0.12], [0.4, -0.08], [0.4, 0.08], [0.3, 0.12], [0, 0.12]], g.close ? 18 : 10).pop(); // prettier-ignore
  g.ink('steel', 0x6a7074).tube(
    [
      [0, 0.55, LEN / 2 - 0.4, 0.05],
      [0, 0.45, LEN / 2 + 1.3, 0.05],
    ],
    7,
  );
  // the skirt: carved panels between posts, a moulding above and below, tassels of petals
  g.ink('carving', WAX, { p: 0.5 }).box(0, 0.42, 0, WIDE, DECK - 0.5, LEN, { under: true });
  g.ink('kanok', 0xb98a4c, { p: 0.12, age: 0.1 }).box(0, 0.32, 0, WIDE + 0.2, 0.12, LEN + 0.2, { under: true }).box(0, DECK - 0.16, 0, WIDE + 0.24, 0.16, LEN + 0.24, { under: true }); // prettier-ignore
  if (g.fine)
    g.both((g) => {
      for (let i = 0; i <= 8; i++) g.ink('kanok', PALE, { p: 0.2 }).box(WIDE / 2, 0.44, (i / 8 - 0.5) * (LEN - 0.2), 0.1, DECK - 0.6, 0.16); // prettier-ignore
      // reliefs in the fields: a rider, a tree, a house of the story, as plain round shapes
      if (g.close) for (let i = 0; i < 8; i++) { const z = ((i + 0.5) / 8 - 0.5) * (LEN - 0.2); g.ink('plain', 0xd2ab6c, { glow: 0.3 }).ball(WIDE / 2 + 0.01, 0.95, z, 0.05, 0.06, 0.055, 9).ball(WIDE / 2, 0.75, z, 0.055, 0.15, 0.09, 9).tube([[WIDE / 2 + 0.03, 0.84, z, 0.025], [WIDE / 2 + 0.05, 0.78 + 0.16 * (i % 2), z + 0.18, 0.018], [WIDE / 2 + 0.03, 0.98, z + 0.24, 0.012]], 5); g.ink('plain', 0xa87a42, { glow: 0.3 }).ball(WIDE / 2, 0.62, z - 0.02, 0.06, 0.1, 0.22, 9); } // prettier-ignore
    });
}
/** a wall of flames behind, h: how high */
export function fire(g, h = 1) {
  for (const [x, z, t, a] of [[0, -4.2, 3.3, 0], [-0.7, -4.05, 2.6, 8], [0.7, -4.05, 2.6, -8], [-1.15, -3.8, 1.8, 16], [1.15, -3.8, 1.8, -16]]) g.at(x, 0, z, a, t * h, (g) => (g.ink('kanok', WAX, { p: 0.22 }).plate(flames, -0.03, 0.06), g.fine && g.push().move(0, 0.1, 0.04).size(0.62).ink('kanok', PALE, { p: 0.14 }).plate(flames, -0.02, 0.05).pop())); // prettier-ignore
}
export function wagon(g) {
  cart(g);
  g.push().move(0, DECK, 0);
  // the prow: seven heads on one neck
  naga(g, [[0, 0.1, LEN / 2 - 2.6], [0, 0.16, LEN / 2 - 1.6], [0, 0.2, LEN / 2 - 0.9]], 0.3, 2.35, { heads: 7, skin: 'carving', colour: WAX, belly: PALE, trim: 'kanok', o: { age: 0.05, p: 0.3 } }); // prettier-ignore
  // two bodies run back along the sides in waves
  g.both((g) => g.ink('carving', WAX, { p: 0.3 }).tube(Array.from({ length: 17 }, (_, i) => [WIDE / 2 - 0.2, 0.2 + 0.16 * sin(i * 1.15), LEN / 2 - 1.2 - i * 0.44, 0.17 - 0.006 * i]), g.close ? 10 : 6, { smooth: g.fine ? 2 : 1 })); // prettier-ignore
  // steps, a lotus, and the candle
  for (const [w, y, h] of [[2.3, 0, 0.4], [1.9, 0.4, 0.36], [1.55, 0.76, 0.34]]) { g.ink('carving', PALE, { p: 0.4 }).box(0, y, -0.4, w, h - 0.07, w * 1.15); g.ink('plain', DEEP).box(0, y + h - 0.07, -0.4, w + 0.1, 0.07, w * 1.15 + 0.1, { under: true }); } // prettier-ignore
  g.push().move(0, 1.1, -0.4);
  if (g.fine) (petals(g, 0.56, 0.42, 14), petals(g, 0.5, 0.62, 12, PALE));
  candle(g, 0.46, 3.0);
  g.pop();
  // the wall of flames at the back
  fire(g);
  g.pop();
  // the kneeling ones: two before the candle, two behind it
  for (const [x, z, t, h] of [[-0.72, 1.55, 14, 1.25], [0.72, 1.55, -14, 1.25], [-0.75, -2.5, 60, 1.1], [0.75, -2.5, -60, 1.1]]) g.at(x, DECK, z, t, 1, (g) => angel(g, h)); // prettier-ignore
}
