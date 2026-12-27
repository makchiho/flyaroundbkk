// The ordination hall: long and low, red boards and gilt carving over a white plinth, two steps of dark red tiles. Frame: the hall's middle, front to +z.
import { altar } from '../kit/halls.js';
import { vihara } from '../lanna/index.js';
import { snake } from '../blue-temple/serpent.js';
import { beast, crest, gilt, plinth, white } from './ornament.js';
export const RED = { w: 9.2, l: 19.8, floor: 1.55, wall: 3.25, z: -1.4 };
const N = 10, TREAD = 0.31; // prettier-ignore
export function* hall(g) {
  const { w, l, floor } = RED;
  g.push().move(0, 0, RED.z);
  const H = vihara(g, {
    ...RED, bays: 6, porch: [2, 0], front: 1, back: 0, steps: 0, altar: false, aisles: 2, brow: 1.15, browColour: 0x1f4a34,
    walls: ['teak', 0x7e2f24, { age: 0.12, q: 1 }], inner: ['teak', 0x8a5230, { age: 0.1, q: 1 }], base: 'wash',
    columns: { r: 0.2, mat: 'stencil', colour: 0x6e1a14 }, windows: { w: 1.15, h: 1.5, y: 0.95 }, doors: { w: 1.9, h: 2.5 }, frame: { crown: 'flame', skin: 'gold', leaves: null },
    roof: { h: 4.5, over: 1.4, front: 1, back: 0, laps: 2, mat: 'pantile', field: 0x7e1d12, border: 'none', bw: 0, age: 0.3, board: 'gold', boardHeight: 0.3, comb: 0.75, gable: 'gable', ground: 0x24503a, head: floor + 2.55, bands: 3, chofaHeight: 1.9, chofa: 'naga', capColour: 0xe8e2d4, soffitColour: 0x5a1c16, drop: 0.075, thin: 0.03 },
  }); // prettier-ignore
  plinth(g, w, l, floor, 'petal');
  yield;
  const T = H.roof.shape(0)[0];
  crest(g, T[1], -2.2, { l: 3, d: 1.25, h: 1.9, slope: [T[2] - T[0], T[1] - T[3]] });
  // round the porch a balustrade of turned red posts, along the walls a dark band with gilt elephants
  if (g.fine) {
    const z1 = l / 2 - 0.35, z0 = H.walls.z1, x = w / 2 - 0.4; // prettier-ignore
    const rail = (a, b) => {
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.21));
      g.ink('lacquer', 0x7a221a, { age: 0.15 });
      for (const y of [0.12, 0.98]) g.beam([a[0], floor + y, a[1]], [b[0], floor + y, b[1]], 0.1, 0.09);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        g.at(a[0] + (b[0] - a[0]) * t, floor + 0.12, a[1] + (b[1] - a[1]) * t, 0, 1, (g) => g.round([[0.03, 0], [0.045, 0.2], [0.025, 0.3], [0.045, 0.55], [0.025, 0.65], [0.035, 0.86]], g.close ? 7 : 4)); // prettier-ignore
      }
    };
    g.both(() => (rail([x, z0], [x, z1]), rail([x, z1], [1.75, z1])));
    g.both((g) => {
      for (let i = 0; i < 8; i++) g.at(H.walls.x + 0.07, floor + 0.09, H.walls.z0 + 0.9 + i * 1.62, 90, 1, (g) => beast(g, 0.27)); // prettier-ignore
      // over and under each window: a gilt bow on scrolls, and a bracket like a bat's wing
      for (let i = 0; i < 4; i++)
        g.at(H.walls.x, floor + 0.95, H.walls.z0 + ((i + 0.5) / 4) * (z0 - H.walls.z0), 90, 1, (g) => {
          g.ink('kanok', undefined, { age: 0.1, glow: 0.9 }).plate([[-0.95, 0], [-0.62, 0], [-0.4, -0.1], [0.4, -0.1], [0.62, 0], [0.95, 0], [0.78, -0.24], [0.5, -0.24], [0.28, -0.34], [0, -0.46], [-0.28, -0.34], [-0.5, -0.24], [-0.78, -0.24]].reverse(), 0.03, 0.06); // prettier-ignore
          g.both((g) => g.box(0.72, 0, 0.05, 0.13, 1.5, 0.07, { no: 'yYZ' }));
        });
      g.ink('lacquer', 0x1c1a20, { age: 0.1 }).box(H.walls.x + 0.02, floor + 0.06, (z0 + H.walls.z0) / 2, 0.08, 0.34, z0 - H.walls.z0, { no: 'xyzZ' });
    }); // prettier-ignore
  }
  yield;
  // the stair between two gilt nagas on white cheeks
  g.push().move(0, 0, l / 2);
  g.ink('tiles', 0xa8543a, { age: 0.2 });
  if (g.fine)
    for (let i = 0; i < N; i++) g.box(0, 0, ((N - i) * TREAD) / 2, 3, (floor * (i + 1)) / N, (N - i) * TREAD, { no: 'z' }); // prettier-ignore
  else g.quad([-1.5, 0, N * TREAD], [1.5, 0, N * TREAD], [1.5, floor, 0], [-1.5, floor, 0]);
  const run = N * TREAD;
  g.both((g) => {
    white(g).push().move(1.72, 0, 0).turn(-90).plate([[-0.1, 0], [run + 0.95, 0], [run + 0.95, 0.55], [run + 0.3, 0.62], [run * 0.5, floor * 0.6 + 0.45], [0.15, floor + 0.62], [-0.1, floor + 0.62]], 0, 0.42).pop(); // prettier-ignore
    const skin = (g) => g.ink('scales', 0xa8742c, { age: 0.15, glow: 0.8 });
    g.push().move(1.72, 0, 0);
    snake(g, [[-0.5, floor + 1.5, 0.12], [-0.42, floor + 1, 0.6], [0.05, floor + 0.86, 0.95], [run * 0.5, floor * 0.6 + 0.72, 1], [run + 0.1, 0.86, 1.02], [run + 0.62, 0.86, 1.05], [run + 0.92, 1.18, 1.05], [run + 0.78, 1.62, 0.96], [run + 0.68, 1.95, 0.85], [run + 0.85, 2.2, 0.8]], 0.21, { from: 5, jaw: 24, mane: 0.9, skin, gilt, horn: null }); // prettier-ignore
    g.pop();
  });
  g.pop();
  g.pop();
  return H;
}
export const inside = (g) => g.at(0, RED.floor, RED.z - RED.l / 2 + 2.3, 0, 1, (g) => altar(g, 5.6, 2.3, { manner: 'lanna' }));
