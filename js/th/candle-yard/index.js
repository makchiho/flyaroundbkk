// The lane comes in from the north (-z). Under the awning in the south stands what the sun must not see.
import { angel, candle, face, WAX, DEEP, PALE } from '../kit/wax.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
export function build(P) {
  P.part('ground', { near: 80, far: 300, solid: 'floor', cast: false }, (g) => {
    g.ink('concrete', 0xb4ac9e, { age: 0.5 }).box(0.5, -0.2, 1, 14, 0.27, 9.4);
  });
  P.part('awning', { near: 90, close: 18, far: 420 }, (g) => {
    g.ink('steel', 0x6f7a80, { age: 0.5 });
    for (const x of [-6, 0.5, 7]) for (const [z, h] of [[-3.2, 3.9], [5.2, 3.1]]) g.tube([[x, 0, z, 0.055], [x, h, z, 0.05]], 8); // prettier-ignore
    for (const x of [-6, 0.5, 7]) g.tube([[x, 3.95, -3.6, 0.04], [x, 3.05, 5.6, 0.04]], 6); // prettier-ignore
    for (const [z, y] of [[-3.4, 3.98], [1, 3.55], [5.4, 3.12]]) g.box(0.5, y, z, 13.6, 0.07, 0.07); // prettier-ignore
    g.ink('iron', 0x5e8a72, { age: 0.6 }).quad([-6.5, 3.14, 5.8], [7.5, 3.14, 5.8], [7.5, 4.09, -3.9], [-6.5, 4.09, -3.9], { two: true }); // prettier-ignore
    // wet cloth hung against the sun on the west side
    g.ink('cloth', 0x8fb0b4);
    for (let i = 0; i < 6; i++) g.quad([-6.1 + 0.12 * (i % 2), 0.7, -3 + i * 1.35], [-6.1 + 0.12 * ((i + 1) % 2), 0.7, -1.65 + i * 1.35], [-6.1, 3.3, -1.65 + i * 1.35], [-6.1, 3.4, -3 + i * 1.35], { two: true }); // prettier-ignore
  });
  // she waits in the middle, and has no face yet
  P.part('angel', { near: 60, close: 14, far: 160 }, (g) =>
    g.at(3.2, 0.07, 2.6, 190, 1, (g) => {
      g.ink('teak', 0x7a6248).box(0, 0, 0, 1.7, 0.5, 1.7);
      g.push().move(0, 0.5, 0);
      angel(g, 2.1, { face: false });
      g.pop();
    }),
  );
  P.part('work', { near: 50, close: 12, far: 140 }, (g) => {
    // a candle lying in its cradle, half carved
    g.ink('teak', 0x7a6248);
    for (const x of [-4.4, -2.2]) g.box(x, 0.07, 3.6, 0.16, 0.5, 1.1);
    g.push().move(-5.3, 0.98, 3.6).roll(-90);
    candle(g, 0.42, 4.1);
    g.pop();
    // the bench with tools, faces and flowers that are practice
    g.ink('teak', 0x8a6c4a).box(-3.2, 0.72, 0.2, 2.6, 0.07, 0.9);
    for (const x of [-4.35, -2.05]) for (const z of [-0.15, 0.55]) g.box(x, 0.07, z, 0.08, 0.66, 0.08); // prettier-ignore
    if (!g.fine) return;
    for (const [x, s, c] of [[-4.1, 0.2, WAX], [-3.65, 0.24, DEEP], [-2.4, 0.17, PALE]]) { g.push().move(x, 0.79, 0.3).turn(180); face(g, s, c); g.pop(); } // prettier-ignore
    g.ink('steel', 0xaab0b2);
    for (let i = 0; i < 7; i++) g.box(-3.25 + i * 0.09, 0.79, 0.02 + 0.03 * noise(i), 0.018, 0.012, 0.22);
    // a pot of wax on its stove, and a bucket of cold water
    g.ink('metal', 0x5a5f62).push().move(-0.4, 0.07, 4.2).round([[0.26, 0], [0.28, 0.32], [0.24, 0.34], [0, 0.34]], 16).pop(); // prettier-ignore
    g.ink('steel', 0x9aa2a6).push().move(-0.4, 0.42, 4.2).round([[0, 0], [0.24, 0.02], [0.3, 0.26], [0.32, 0.27], [0.28, 0.22]], 18).pop(); // prettier-ignore
    g.ink('plain', 0xe0a040)
      .push()
      .move(-0.4, 0.62, 4.2)
      .round(
        [
          [0.29, 0],
          [0, 0.005],
        ],
        16,
      )
      .pop();
  });
  // blocks of raw wax in stacks
  const blocks = [];
  for (let i = 0; i < 34; i++) blocks.push([5.2 + (i % 3) * 0.5, 0.07 + (((i / 9) | 0) * 0.24), -1.8 + (((i / 3) | 0) % 3) * 0.62 + 0.03 * noise(i), 3 * (noise(i + 4) - 0.5), 1, i % 4 ? WAX : PALE]); // prettier-ignore
  P.copies('blocks', { near: 50, far: 130, solid: true }, (g) => g.ink('plain', COPY).box(0, 0, 0, 0.46, 0.22, 0.56), blocks);
  P.crowd(-1.5, 3.4, 2, 1.2, { hours: [7, 18] });
  P.tree('mango', 9.4, 4.6, 7);
  P.tree('mango', -8.4, 5.8, 6);
  P.point({ id: 'bench', name: 'The carver’s bench', local: 'โต๊ะแกะเทียน', x: 1.2, y: 0.07, z: -1.2, r: 4, kind: 'view', about: 'Faces are carved last, in the early morning, when the wax is hard.' }); // prettier-ignore
}
