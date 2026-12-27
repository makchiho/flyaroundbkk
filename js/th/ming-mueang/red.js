// The ordination hall: long and low, red boards and gilt carving over a white plinth, two steps of dark red tiles. Frame: the hall's middle, front to +z.
import { altar } from '../kit/halls.js';
import { vihara } from '../lanna/index.js';
import { snake } from '../blue-temple/serpent.js';
import { SKIN, canopy, panels, valance } from './gable.js';
import { beast, crest, gilt, plinth, white } from './ornament.js';
export const RED = { w: 9.2, l: 19.8, floor: 1.55, wall: 3.25, z: -1.4 };
const EAVE = RED.floor + RED.wall - 0.63, HALF = RED.w / 2 + 1.4; // prettier-ignore
// low and broad: 45 degrees above, half of that below
const ROOF = { mute: true, h: 5.2, y: EAVE, over: 1.4, front: 1, back: 0, laps: 2, drop: 0.072, thin: 0.03, runs: [3.6, 1], head: RED.floor + 2.55, section: [[0, EAVE + 5.05 - SKIN, 3.5, EAVE + 1.42 - SKIN], [3.2, EAVE + 1.2 - SKIN, HALF, EAVE - SKIN]] }; // prettier-ignore
const GILT = ['gold', undefined, { age: 0.12, glow: 0.8 }], CARVED = ['kanok', undefined, { age: 0.12, glow: 0.8 }], RED_GLASS = ['gable', 0x7a1c16, { glow: 0.7, age: 0.15 }], GREEN_GLASS = ['gable', 0x17473f, { glow: 0.7, age: 0.15 }]; // prettier-ignore
const N = 10, TREAD = 0.31; // prettier-ignore
export function* hall(g) {
  const { w, l, floor } = RED;
  g.push().move(0, 0, RED.z);
  const H = vihara(g, {
    ...RED, bays: 6, porch: [2, 0], front: 1, back: 0, steps: 0, altar: false, aisles: 2, brow: null, dress: 0x6a1610,
    walls: ['teak', 0x7e2f24, { age: 0.12, q: 1 }], inner: ['teak', 0x8a5230, { age: 0.1, q: 1 }], base: 'wash',
    columns: { r: 0.17, mat: 'stencil', colour: 0x6e1a14 }, windows: { w: 1.15, h: 1.5, y: 0.95 }, doors: { w: 1.9, h: 2.5 }, frame: { crown: 'flame', skin: 'gold', leaves: null },
    roof: ROOF,
  }); // prettier-ignore
  plinth(g, w, l, floor, 'petal');
  yield;
  const front = l / 2 - 0.45 + 0.26; // the gable stands on the first columns
  const R = canopy(g, H.roof, {
    tile: ['pantile', 0x642409, { age: 0.42, glow: 0.12 }], soffit: ['paint', 0x5a1812, { age: 0.2 }], eave: ['paint', 0x5a1812, { age: 0.2 }], cap: ['wash', 0xd8cdb8, { age: 0.4 }],
    edge: { field: CARVED, rim: GILT, gem: ['mosaic', 0x7a1c16, { glow: 0.6 }], deep: 0x1c5a4a, leaf: 0x9a2a1e },
    w: 0.32, head: 0.62, sag: 0.05, lift: 0.75, chofa: 2, faces: [front, -l / 2 + 0.2], birds: { z: -2.2, free: 1.9 },
    wall(g, P, k, e) {
      const y = P[0].at(-1)[1], top = P[0][0][1], h = top - y; // prettier-ignore
      panels(g, P[0], [y, y + h * 0.26, y + h * 0.52, y + h * 0.74, y + h * 0.95], { fields: [GREEN_GLASS, RED_GLASS], frame: GILT, flower: GILT, cell: 1.05 }); // prettier-ignore
      if (!k || e < 0) return;
      // the wings under the lower roof, and what hangs between the columns
      const a = w / 2 - 0.42, b = w * 0.22, low = floor + 2.62; // prettier-ignore
      const under = (x) => { const L = P[1]; for (let i = 0; i + 1 < L.length; i++) if (x >= L[i][0] && x <= L[i + 1][0]) return L[i][1] + ((L[i + 1][1] - L[i][1]) * (x - L[i][0])) / (L[i + 1][0] - L[i][0]); return y; }; // prettier-ignore
      g.both((g) => {
        const x0 = P[1][0][0]; // prettier-ignore
        g.ink(...RED_GLASS).plate([[b, low], [a, low], [a, under(a)], [x0, under(x0)], [x0, y], [b, y]], 0, 0.06, { E: false }); // prettier-ignore
        if (g.fine) g.ink(...GILT).beam([b, low, 0.03], [a, low, 0.03], 0.1, 0.12).beam([b, y, 0.03], [x0, y, 0.03], 0.1, 0.12).beam([(b + a) / 2, low, 0.03], [(b + a) / 2, y - 0.1, 0.03], 0.07); // prettier-ignore
        g.at((a + b) / 2, low, 0, 0, 1, (g) => valance(g, a - b - 0.2, 0.62, { field: CARVED, rim: GILT }, { drop: 0.55, crown: 0.4 })); // prettier-ignore
      });
      g.at(0, y, 0.02, 0, 1, (g) => valance(g, b * 2 - 0.25, 1.35, { field: CARVED, rim: GILT }, { drop: 0.85, crown: 0.28 })); // prettier-ignore
    },
  }); // prettier-ignore
  yield;
  crest(g, R.ridge(-2.2), -2.2, { l: 3, d: 1.25, h: 1.9, slope: R.slope });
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
