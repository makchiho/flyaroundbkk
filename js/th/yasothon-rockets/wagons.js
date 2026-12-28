// The rockets of honour, which only ride: long as a boat, clad in gold paper and mirrors, a serpent's head at the nose. Fronts look to +z, 0 is the ground.
// Made up after the manner of Yasothon, each in the colours of a village of its own.
import { naga, singha, elephant } from '../kit/figures.js';
import { drum } from '../kit/parts.js';
const { sin, cos, PI } = Math;
export const LEN = 7.4, WIDE = 2.4, DECK = 1.25; // prettier-ignore
// field, second colour, serpent
const COLOURS = [[0x1c6a44, 0xb0281e, 0x2f8a54], [0x8a1c22, 0x1d4f8f, 0xb0281e], [0x1d4a86, 0xd8a020, 0x2a62a8], [0x5a2a7a, 0x1c7a5a, 0x7a3aa0]]; // prettier-ignore
const leaf = [[-0.3, 0], [0.3, 0], [0.38, 0.26], [0.24, 0.46], [0.27, 0.66], [0.06, 0.84], [0.02, 1.1], [-0.12, 0.84], [-0.3, 0.62], [-0.22, 0.44], [-0.38, 0.24]]; // prettier-ignore
const tongue = (g, x, y, z, turn, h, colour) => g.at(x, y, z, turn, h, (g) => {
  g.ink('kanok').plate(leaf, -0.03, 0.06);
  if (g.fine) for (const s of [-1, 1]) g.push().move(0, 0.12, s * 0.04).size(0.55).ink('gable', colour).plate(leaf, -0.02, 0.04).pop(); // prettier-ignore
}); // prettier-ignore
/** the long body: from the tail at the back up to the nose in front */
const A = [0, 1.75, -4.3], B = [0, 4.7, 4.4]; // prettier-ignore
const along = (k) => A.map((a, i) => a + (B[i] - a) * k);
function body(g, [field, second, snake]) {
  const n = g.close ? 20 : g.level ? 13 : 7, R = 0.36; // prettier-ignore
  g.ink('gable', field).tube([[...along(0), R * 0.8], [...along(0.06), R], [...along(0.82), R], [...along(0.9), R * 0.86]], n); // prettier-ignore
  for (const [k, w] of [[0.05, 1.22], [0.2, 1.14], [0.36, 1.24], [0.52, 1.14], [0.68, 1.24], [0.84, 1.2]]) g.ink('kanok').tube([[...along(k - 0.013), R * w], [...along(k + 0.013), R * w]], n); // prettier-ignore
  if (g.level) for (const k of [0.13, 0.44, 0.6, 0.76]) g.ink('gable', second).tube([[...along(k - 0.03), R * 1.05], [...along(k + 0.03), R * 1.05]], n); // prettier-ignore
  // the serpent that holds it, its neck rising from the nose
  naga(g, [along(0.8), along(0.88), along(0.95)], 0.27, 1.55, {
    heads: g.level ? 3 : 1,
    skin: 'scales',
    colour: snake,
    trim: 'gold',
  });
  // flames along the back, and the tail like a fan
  const m = g.fine ? 9 : g.level ? 5 : 3;
  for (let i = 0; i < m; i++) { const [x, y, z] = along(0.1 + (0.62 * i) / (m - 1)); tongue(g, x, y + R * 0.9, z, 90, 0.75 + 0.25 * (i % 2), second); } // prettier-ignore
  for (const a of g.level ? [-60, -30, 0, 30, 60] : [0]) g.push().move(...along(0.02)).roll(a).ink('kanok').at(0, 0.2, -0.1, 0, 1.25 - Math.abs(a) / 130, (g) => g.plate(leaf, -0.03, 0.06)).pop(); // prettier-ignore
}
function float(g, i) {
  const C = COLOURS[i], [field, second, snake] = C; // prettier-ignore
  g.ink('plain', 0x2a2a2c);
  for (const z of [-2.4, 2.4]) for (const s of [-1, 1]) g.push().move(s * 1.0, 0.42, z).roll(90).round([[0, -0.12], [0.32, -0.12], [0.42, -0.08], [0.42, 0.08], [0.32, 0.12], [0, 0.12]], g.close ? 18 : 10).pop(); // prettier-ignore
  g.ink('steel', 0x6a7074).tube([[0, 0.55, LEN / 2 - 0.4, 0.05], [0, 0.45, LEN / 2 + 1.5, 0.05]], 7); // prettier-ignore
  // the skirt: panels of coloured glass and gold between posts, a fringe under it
  g.ink('gable', field).box(0, 0.4, 0, WIDE, DECK - 0.5, LEN, { under: true });
  g.ink('kanok').box(0, 0.3, 0, WIDE + 0.18, 0.13, LEN + 0.18, { under: true }).box(0, DECK - 0.14, 0, WIDE + 0.22, 0.16, LEN + 0.22, { under: true }); // prettier-ignore
  if (g.fine)
    g.both((g) => {
      for (let k = 0; k <= 6; k++) g.ink('kanok').box(WIDE / 2, 0.42, (k / 6 - 0.5) * (LEN - 0.2), 0.09, DECK - 0.56, 0.16);
      for (let k = 0; k < 12; k++)
        tongue(g, WIDE / 2 + 0.03, DECK, ((k + 0.5) / 12 - 0.5) * LEN, 90, 0.42 + 0.1 * (k % 2), second);
    });
  // two serpents run along the edge of the deck and rear up in front
  g.both((g) => naga(g, Array.from({ length: g.level ? 9 : 4 }, (_, k, q = k / (g.level ? 8 : 3)) => [WIDE / 2 - 0.22, DECK + 0.16 + 0.1 * sin(q * 17), -LEN / 2 + 0.5 + (LEN - 1.1) * q]), 0.14, 1.0, { heads: 1, colour: snake })); // prettier-ignore
  // what the body lies on: three gates, each higher than the one behind it
  for (const k of [0.16, 0.44, 0.7]) {
    const [, y, z] = along(k), h = y - 0.4 - DECK; // prettier-ignore
    if (h > 0.3)
      g.ink('kanok').box(0, DECK, z, 0.7, h * 0.42, 0.5).ink('gable', second).box(0, DECK + h * 0.42, z, 0.5, h * 0.36, 0.4).ink('kanok').box(0, DECK + h * 0.78, z, 0.86, h * 0.22 + 0.1, 0.44); // prettier-ignore
    else g.ink('kanok').box(0, DECK, z, 0.8, 0.3, 0.44);
  }
  body(g, C);
  // each village its own company on deck
  g.push().move(0, DECK, 0);
  if (i === 0) g.both((g) => g.at(0.72, 0, 2.6, 6, 1, (g) => singha(g, 1.35)));
  if (i === 1) g.at(0, 0, 2.3, 0, 1, (g) => elephant(g, 1.5, { trunk: 'up' }));
  if (i === 2) g.both((g) => g.at(0.72, 0, 1.8, 90, 1, (g) => g.level && drum(g, 0.7)));
  if (i === 3) g.both((g) => g.at(0.74, 0, 2.5, -8, 1, (g) => singha(g, 1.2, { colour: 0xe8e0d0 })));
  g.pop();
}
export const WAGONS = COLOURS.map((_, i) => (g) => float(g, i));
export const NAMES = ['The green serpent', 'The red elephant', 'The blue drums', 'The violet lions'];

/** what really flies: a tube no longer than a man is tall twice over, and a tail of bamboo that is left as it grew. Up is +y, 0 the nozzle */
export function flier(g) {
  const n = g.level ? 12 : 6;
  g.ink('plain', 0xc8b088).tube([[0, 0, 0, 0.1], [0, 0.12, 0, 0.13], [0, 3.6, 0, 0.13], [0, 3.8, 0, 0.1], [0, 4.25, 0, 0.012]], n); // prettier-ignore
  g.ink('cloth', 0xb0281e).tube([[0, 0.5, 0, 0.14], [0, 0.75, 0, 0.14]], n).tube([[0, 2.9, 0, 0.14], [0, 3.15, 0, 0.14]], n); // prettier-ignore
  if (g.level)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * PI,
        y = 0.9;
      g.ink('plain', 0xb59a58).tube(
        [
          [0.17 * cos(a), y - 0.8, 0.17 * sin(a), 0.035],
          [0.17 * cos(a), y + 1.9, 0.17 * sin(a), 0.03],
        ],
        5,
      );
    } // small pipes that whistle // prettier-ignore
  g.ink('plain', 0x9a8a4a).tube([[0.2, 3.3, 0, 0.045], [0.2, -3, 0, 0.05], [0.2, -8.5, 0, 0.035], [0.22, -10, 0, 0.012]], g.level ? 7 : 4); // prettier-ignore
}
