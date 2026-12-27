// The assembly hall: white stucco, steep roofs of dark green tiles, barge boards of white scrolls and mirror glass whose ends curl. Front to +z.
import { altar } from '../kit/halls.js';
import { vihara } from '../lanna/index.js';
import { snake } from '../blue-temple/serpent.js';
import { elephant } from '../kit/figures.js';
import { crest, gilt, white } from './ornament.js';
export const WHITE = { w: 8.2, l: 14.2, floor: 1.5, wall: 3.9 };
const N = 10, TREAD = 0.31; // prettier-ignore
export function* hall(g) {
  const { l, floor } = WHITE;
  const H = vihara(g, {
    ...WHITE, bays: 5, porch: [1.4, 0], front: 1, back: 0, steps: 0, altar: false, aisles: 2, brow: 1.2, browColour: 0xf0eee8, dress: null,
    walls: ['wash', 0xfaf7ef, { age: 0.12, glow: 0.7 }], inner: ['wash', 0xf2ead8, { age: 0.1 }], base: 'wash',
    columns: { r: 0.24, mat: 'frost', colour: 0xf4f2ec }, windows: { w: 0.8, h: 1.5, y: 1.1 }, doors: { w: 1.7, h: 2.8 }, frame: { crown: 'flame', skin: 'stucco', leaves: 'open' },
    roof: { h: 6.6, over: 1.35, front: 1, back: 0, laps: 2, mat: 'tile', field: 0x17381f, border: 'none', bw: 0, age: 0.12, board: 'frost', boardColour: 0xf4f4f0, boardHeight: 0.42, comb: 0.8, gable: 'gable', ground: 0xb9c4c4, frame: 'stucco', head: floor + 3, bands: 3, chofa: 'naga', chofaMat: 'gold', chofaHeight: 1.9, cap: 'wash', capColour: 0xf4f0e6, soffitColour: 0x8a1c16, drop: 0.13, thin: 0.06 },
  }); // prettier-ignore
  yield;
  const T = H.roof.shape(0)[0];
  crest(g, T[1], -1.6, { l: 3, d: 1.7, h: 2.3, slope: [T[2] - T[0], T[1] - T[3]] });
  yield;
  const run = N * TREAD;
  g.push().move(0, 0, l / 2);
  g.ink('tiles', 0xa8543a, { age: 0.2 });
  if (g.fine)
    for (let i = 0; i < N; i++) g.box(0, 0, ((N - i) * TREAD) / 2, 2.6, (floor * (i + 1)) / N, (N - i) * TREAD, { no: 'z' }); // prettier-ignore
  else g.quad([-1.3, 0, run], [1.3, 0, run], [1.3, floor, 0], [-1.3, floor, 0]);
  g.both((g) => {
    white(g).push().move(1.52, 0, 0).turn(-90).plate([[-0.1, 0], [run + 0.8, 0], [run + 0.8, 0.5], [run + 0.2, 0.55], [run * 0.5, floor * 0.6 + 0.45], [0.15, floor + 0.6], [-0.1, floor + 0.6]], 0, 0.42).pop(); // prettier-ignore
    const skin = (g) => g.ink('scales', 0x9db8a0, { age: 0.2, glow: 0.7 });
    g.push().move(1.52, 0, 0);
    snake(g, [[-0.5, floor + 1.4, 0.12], [-0.4, floor + 0.98, 0.6], [0.05, floor + 0.86, 0.95], [run * 0.5, floor * 0.6 + 0.72, 1], [run + 0.05, 0.84, 1.02], [run + 0.5, 0.84, 1.05], [run + 0.78, 1.14, 1.02], [run + 0.66, 1.52, 0.92], [run + 0.76, 1.8, 0.82]], 0.2, { from: 5, jaw: 24, mane: 0.8, skin, gilt: (g) => g.ink('stucco', 0xf0ece0, { age: 0.15 }), horn: null }); // prettier-ignore
    g.pop();
    // an elephant kneels to either side of the stair
    g.at(2.75, 0, run - 0.2, 0, 1, (g) => (white(g).box(0, 0, 0, 1.15, 0.5, 2, { top: [0.94, 0.97] }), g.at(0, 0.5, 0, 0, 1, (g) => elephant(g, 1.05, { skin: 'stucco', colour: 0xefebe0, trunk: 'up' })))); // prettier-ignore
  });
  g.pop();
  return H;
}
export const inside = (g) => g.at(0, WHITE.floor, -WHITE.l / 2 + 2, 0, 1, (g) => altar(g, 4.4, 2.3, { manner: 'lanna' }));
void gilt;
