// The assembly hall: white stucco, steep roofs of dark green tiles, barge boards of white scrolls and mirror glass whose ends curl. Front to +z.
import { altar } from '../kit/halls.js';
import { vihara } from '../lanna/index.js';
import { snake } from '../blue-temple/serpent.js';
import { elephant } from '../kit/figures.js';
import { SKIN, canopy, panels, valance } from './gable.js';
import { beast, crest, plinth, white } from './ornament.js';
export const WHITE = { w: 8.2, l: 14.2, floor: 1.5, wall: 3.9 };
const EAVE = WHITE.floor + WHITE.wall - 0.55, HALF = WHITE.w / 2 + 1.35; // prettier-ignore
// steep: 60 degrees above, 35 below
const ROOF = { mute: true, h: 7.6, y: EAVE, over: 1.35, front: 1, back: 0, laps: 2, drop: 0.09, thin: 0.03, runs: [3.1, 1], head: WHITE.floor + 3, section: [[0, EAVE + 7.6 - SKIN, 3.15, EAVE + 2.05 - SKIN], [2.85, EAVE + 1.8 - SKIN, HALF, EAVE - SKIN]] }; // prettier-ignore
const PLAIN = ['stucco', 0xffffff, { age: 0.05, glow: 0.8 }], SILVER = ['frost', 0x9aa6aa, { age: 0.1, glow: 0.7 }], PALE = ['frost', 0xffffff, { age: 0.06, glow: 0.8 }], GOLD = ['gold', undefined, { age: 0.12, glow: 0.8 }]; // prettier-ignore
const N = 10, TREAD = 0.31; // prettier-ignore
export function* hall(g) {
  const { l, floor } = WHITE;
  const H = vihara(g, {
    ...WHITE, bays: 5, porch: [1.4, 0], front: 1, back: 0, steps: 0, altar: false, aisles: 2, brow: null, dress: null,
    walls: ['wash', 0xfaf7ef, { age: 0.12, glow: 0.7 }], inner: ['wash', 0xf2ead8, { age: 0.1 }], base: 'wash',
    columns: { r: 0.22, mat: 'stucco', colour: 0xffffff }, windows: { w: 0.8, h: 1.5, y: 1.1 }, doors: { w: 1.7, h: 2.8 }, frame: { crown: 'flame', skin: 'stucco', leaves: 'open', door: 'teak', doorColour: 0x6e2c1c },
    roof: ROOF,
  }); // prettier-ignore
  plinth(g, WHITE.w, l, floor);
  if (g.fine) {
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
      for (let i = 0; i < 9; i++)
        g.at(H.walls.x + 0.04, floor + 0.12, H.walls.z0 + ((i + 0.5) / 9) * L, 90, 1, (g) => beast(g, 0.26));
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
  const R = canopy(g, H.roof, {
    tile: ['pantile', 0x1b3424, { age: 0.34, glow: 0.1 }], soffit: ['paint', 0x8a1c18, { age: 0.12 }], eave: ['paint', 0x8a1c18, { age: 0.12 }], cap: ['wash', 0xf2efe6, { age: 0.25 }],
    edge: { field: PALE, rim: PLAIN, gem: GOLD, deep: 0x1c4a8a, leaf: 0x1f6a48 },
    w: 0.42, head: 0.86, sag: 0.055, lift: 0.8, chofa: 2.2, faces: [l / 2 - 0.45 + 0.3, -l / 2 + 0.2], birds: { z: -1.6, free: 1.9 },
    wall(g, P, k, e) {
      const y = P[0].at(-1)[1], h = P[0][0][1] - y; // prettier-ignore
      panels(g, P[0], [y, y + h * 0.2, y + h * 0.42, y + h * 0.62, y + h * 0.8, y + h * 0.95], { fields: [SILVER], frame: PLAIN, flower: PLAIN, cell: 1, t: 0.1 }); // prettier-ignore
      if (!k || e < 0) return;
      const a = WHITE.w / 2 - 0.42, b = WHITE.w * 0.22, low = floor + 3, x0 = P[1][0][0]; // prettier-ignore
      const under = (x) => { const L = P[1]; for (let i = 0; i + 1 < L.length; i++) if (x >= L[i][0] && x <= L[i + 1][0]) return L[i][1] + ((L[i + 1][1] - L[i][1]) * (x - L[i][0])) / (L[i + 1][0] - L[i][0]); return y; }; // prettier-ignore
      g.both((g) => {
        g.ink(...SILVER).plate([[b, low], [a, low], [a, under(a)], [x0, under(x0)], [x0, y], [b, y]], 0, 0.06, { E: false }); // prettier-ignore
        if (g.fine) g.ink(...PLAIN).beam([b, low, 0.04], [a, low, 0.04], 0.12, 0.14).beam([b, y, 0.04], [x0, y, 0.04], 0.12, 0.14); // prettier-ignore
        g.at((a + b) / 2, low, 0, 0, 1, (g) => valance(g, a - b - 0.2, 0.8, { field: PALE, rim: PLAIN }, { drop: 0.4, crown: 0.4 })); // prettier-ignore
      });
      g.at(0, y, 0.02, 0, 1, (g) => valance(g, b * 2 - 0.3, 1.9, { field: PALE, rim: PLAIN }, { drop: 0.6, crown: 0.24 })); // prettier-ignore
    },
  }); // prettier-ignore
  yield;
  crest(g, R.ridge(-1.6), -1.6, { l: 3, d: 1.7, h: 2.3, slope: R.slope });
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
