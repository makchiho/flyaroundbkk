// A small open pavilion with four gables: three steps of a white base, twelve slender columns, two roofs that cross. As a building only: the gables
// carry tendrils and nothing else. It looks along +z, where its stair is.
import { roof } from '../kit/roof.js';
import { column } from '../kit/halls.js';
const BASE = 1.35,
  EAVES = 4.35;
export function pavilion(g) {
  // the base: courses that step back, with a moulding between
  const cross = (g, r, y, h, mat, colour, o) => g.ink(mat, colour, o).box(0, y, 0, r * 2, h, 4.2 + (r - 3) * 2).box(0, y, 0, 4.2 + (r - 3) * 2, h - 0.004, r * 2); // prettier-ignore
  g.solid(true);
  const white = 0xe4ddcc, old = 0xcdc5b3; // prettier-ignore
  cross(g, 4.0, -0.6, 0.86, 'wash', old, { age: 0.9 });
  for (const [r, y, h, c] of [[3.86, 0.26, 0.1, white], [3.74, 0.36, 0.09, old], [3.62, 0.45, 0.07, white], [3.42, 0.52, 0.42, old], [3.5, 0.94, 0.07, white], [3.6, 1.01, 0.09, old], [3.72, 1.1, 0.08, white], [3.62, 1.18, 0.17, white]]) cross(g, r, y, h, 'wash', c, { age: 0.7 }); // prettier-ignore
  g.ink('marble', 0xcfc8b8, { age: 0.5 })
    .box(0, BASE - 0.01, 0, 6.9, 0.03, 4.4)
    .box(0, BASE - 0.012, 0, 4.4, 0.03, 6.9);
  // its stair, one walks on the slope that index.js lays over it
  g.solid(false);
  for (let i = 0; i < 7; i++) g.ink('granite', 0xb8b0a0, { age: 0.7 }).box(0, -0.5, 3.6 + 0.18 + (6 - i) * 0.36, 2.2, 0.5 + (BASE * (i + 1)) / 7.5, 0.37); // prettier-ignore
  g.ink('wash', 0xe0dac8, { age: 0.75 });
  for (const s of [-1, 1]) g.at(s * 1.24, 0, 0, -90, 1, (g) => g.plate([[3.6, -0.5], [6.5, -0.5], [6.5, 0.32], [6.2, 0.36], [3.9, BASE + 0.28], [3.6, BASE + 0.28]], 0, 0.26)); // prettier-ignore
  g.solid(true);
  // columns: four in the middle, two before each gable
  const C = { kind: 'square', mat: 'lacquer', colour: 0x7a1c14 };
  const at = [];
  for (const [x, z] of [[1.5, 1.5], [1.5, 3.05]]) for (const s of [-1, 1]) for (const e of [-1, 1]) at.push([x * s, z * e], ...(z > 2 ? [[z * e, x * s]] : [])); // prettier-ignore
  for (const [x, z] of at) g.at(x, BASE, z, 0, 1, (g) => column(g, 0.13, EAVES - BASE + 0.25, C));
  // beams on them, gilded below
  for (const t of [0, 90])
    g.at(0, 0, 0, t, 1, (g) =>
      g.both((g) => {
        g.ink('teak', 0x6a1f16, { age: 0.3 }).box(1.5, EAVES - 0.12, 0, 0.2, 0.3, 6.5);
        g.ink('gold', undefined, { age: 0.35 }).box(1.5, EAVES - 0.19, 0, 0.24, 0.07, 6.54);
        // a fringe of carved wood between the columns
        if (g.level) for (const z of [-2.28, 2.28]) for (const k of [-1, 1]) g.tri([1.5, EAVES - 0.19, z + k * 0.64], [1.5, EAVES - 0.62, z + k * 0.64], [1.5, EAVES - 0.19, z + k * 0.1]).tri([1.5, EAVES - 0.19, z + k * 0.1], [1.5, EAVES - 0.62, z + k * 0.64], [1.5, EAVES - 0.19, z + k * 0.64]); // prettier-ignore
      }),
    );
  g.solid(false);
  for (const t of [0, 90])
    g.at(0, t ? 0.012 : 0, 0, t, 1, (g) => roof(g, { style: 'central', field: 0x8a5a34, border: 'green', w: 5.0, l: 8.6, y: EAVES - 0.1, h: 3.5, laps: 2, front: 1, back: 1, runs: [1.1, 1.1], drop: 0.09, board: 'gold', age: 0.45, soffitColour: 0x7a1f14 })); // prettier-ignore
  // where the ridges meet
  g.ink('gold', undefined, { age: 0.3 }).round([[0.34, EAVES + 3.3], [0.42, EAVES + 3.5], [0.22, EAVES + 3.7], [0.3, EAVES + 3.86], [0.12, EAVES + 4.1], [0.06, EAVES + 4.7], [0, EAVES + 5.3]]); // prettier-ignore
  g.solid(true);
}
