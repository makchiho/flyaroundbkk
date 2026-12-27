// The assembly hall: white stucco, steep roofs of dark green tiles, barge boards of white scrolls and mirror glass whose ends curl. Front to +z.
import { altar } from '../kit/halls.js';
import { vihara } from '../lanna/index.js';
import { snake } from '../blue-temple/serpent.js';
import { elephant } from '../kit/figures.js';
import { tendrils } from '../kit/scroll.js';
import { crest, plinth, white } from './ornament.js';
export const WHITE = { w: 8.2, l: 14.2, floor: 1.5, wall: 3.9 };
const N = 10, TREAD = 0.31; // prettier-ignore
export function* hall(g) {
  const { l, floor } = WHITE;
  const H = vihara(g, {
    ...WHITE, bays: 5, porch: [1.4, 0], front: 1, back: 0, steps: 0, altar: false, aisles: 2, brow: 1.2, browColour: 0xf0eee8, dress: null,
    walls: ['wash', 0xfaf7ef, { age: 0.12, glow: 0.7 }], inner: ['wash', 0xf2ead8, { age: 0.1 }], base: 'wash',
    columns: { r: 0.24, mat: 'frost', colour: 0xf4f2ec }, windows: { w: 0.8, h: 1.5, y: 1.1 }, doors: { w: 1.7, h: 2.8 }, frame: { crown: 'flame', skin: 'stucco', leaves: 'open', door: 'teak', doorColour: 0x6e2c1c },
    roof: { h: 6.6, over: 1.35, front: 1, back: 0, laps: 2, mat: 'tile', field: 0x15321b, border: 'none', bw: 0, age: 0.3, board: 'frost', boardColour: 0xf4f4f0, boardHeight: 0.42, comb: 0.8, gable: 'frost', ground: 0xc8d0d0, frame: 'stucco', head: floor + 3, bands: 3, chofa: 'naga', chofaMat: 'gold', chofaHeight: 1.9, cap: 'wash', capColour: 0xf4f0e6, soffitColour: 0x8a1c16, drop: 0.13, thin: 0.06 },
  }); // prettier-ignore
  plinth(g, WHITE.w, l, floor);
  // white scrolls on the silver of the front gable, out of a small gilt wheel
  if (g.fine) {
    const [z, , e] = H.roof.peaks.find((p) => p[2] > 0 && p[0] > l / 2) || [0, 0, 0], S = H.roof.shape(1), foot = floor + 3.12; // prettier-ignore
    if (e) {
      const a = S[0], k = (a[1] - foot) / (a[1] - a[3]), P = [[0, a[1] - 0.35], [a[2] * k * 0.93, foot]]; // prettier-ignore
      g.push().move(0, 0, z - 0.49);
      g.ink('plain', 0xf6f5f0, { glow: 0.9 });
      tendrils(g, P, foot, a[1] - 0.35 - foot);
      // the panels between them: a post, a rail and a small gilt sun
      white(g).box(0, foot, 0.02, 0.13, a[1] - foot - 0.4, 0.1, { no: 'yYZ' });
      g.pop();
    }
    // stucco round the windows: piers, a stepped hood with flames, a sill on scrolls
    g.both((g) => {
      const n = 4,
        L = H.walls.z1 - H.walls.z0;
      for (let i = 0; i < n; i++)
        g.at(H.walls.x, floor + 1.1, H.walls.z0 + ((i + 0.5) / n) * L, 90, 1, (g) => {
          const s = () => g.ink('stucco', 0xffffff, { age: 0.05, glow: 0.8 }); // prettier-ignore
          s();
          g.both((g) => g.push().move(0.58, 0, 0.08).courses([[0.11, 0.1], [0.11, -0.1], [-0.11, -0.1], [-0.11, 0.1]], [[0.07, -0.12], [0.07, 0.02], [0, 0.1], [0, 1.4], [0.07, 1.48], [0.07, 1.6]]).pop()); // prettier-ignore
          for (const [w, y, z] of [[0.86, 1.6, 0.2], [0.64, 1.86, 0.15], [0.42, 2.1, 0.1]]) g.plate([[-w, y], [w, y], [w * 1.04, y + 0.14], [w * 0.7, y + 0.2], [w * 0.4, y + 0.36], [0, y + 0.55], [-w * 0.4, y + 0.36], [-w * 0.7, y + 0.2], [-w * 1.04, y + 0.14]], z, 0.1); // prettier-ignore
          g.plate(
            [
              [-0.8, -0.12],
              [-0.5, -0.42],
              [0, -0.55],
              [0.5, -0.42],
              [0.8, -0.12],
            ],
            0.1,
            0.1,
          );
        });
      // the porch: a rail of white balusters, silver boards under the eaves
      const x = WHITE.w / 2 - 0.35, a = H.walls.z1 + 0.15, b = l / 2 - 0.35; // prettier-ignore
      const rail = (p, q) => {
        white(g);
        for (const [y, h] of [[0.04, 0.12], [0.78, 0.14]]) g.beam([p[0], floor + y + h / 2, p[1]], [q[0], floor + y + h / 2, q[1]], 0.22, h); // prettier-ignore
        const m = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.27));
        for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; g.at(p[0] + (q[0] - p[0]) * t, floor + 0.16, p[1] + (q[1] - p[1]) * t, 0, 1, (g) => g.round([[0.05, 0], [0.095, 0.18], [0.045, 0.38], [0.04, 0.5], [0.075, 0.62]], g.close ? 9 : 5)); } // prettier-ignore
      };
      rail([x, a], [x, b]);
      rail([x, b], [1.5, b]);
    });
  }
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
    g.at(2.75, 0, run - 0.2, 0, 1, (g) => (white(g).box(0, 0, 0, 1.15, 0.5, 2, { top: [0.94, 0.97] }), g.at(0, 0.5, 0, 0, 1, (g) => elephant(g, 1.05, { skin: 'wash', colour: 0xfbf8f0, o: { age: 0.1 }, trunk: 'up' })))); // prettier-ignore
  });
  g.pop();
  return H;
}
export const inside = (g) => g.at(0, WHITE.floor, -WHITE.l / 2 + 2, 0, 1, (g) => altar(g, 4.4, 2.3, { manner: 'lanna' }));
