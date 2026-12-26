// node tools/dev/kit/winding.mjs: do the triangles of every basic shape of kit/mesh.js look outward? 'bad' and 'inward' should be 0
import { Shape } from '../../../js/th/kit/mesh.js';
const T = {
  box: (g) => g.box(0, 0, 0, 1, 2, 3, { under: 1 }),
  beam: (g) => g.beam([0, 0, 0], [1, 1, 1]),
  round: (g) =>
    g.round(
      [
        [1, 0],
        [1, 1],
        [0, 2],
      ],
      16,
    ),
  arc: (g) =>
    g.round(
      [
        [1, 0],
        [1, 1],
        [0, 2],
      ],
      16,
      { arc: [0, 180] },
    ),
  ball: (g) => g.ball(0, 1, 0, 1),
  tube: (g) =>
    g.tube(
      [
        [0, 0, 0, 0.1],
        [0, 1, 0, 0.1],
        [1, 2, 0, 0.05],
      ],
      6,
      { smooth: 3 },
    ),
  plate: (g) =>
    g.plate(
      [
        [0, 0],
        [4, 0],
        [4, 3],
        [0, 3],
      ],
      0,
      0.1,
      {
        holes: [
          [
            [1, 1],
            [2, 1],
            [2, 2],
            [1, 2],
          ],
        ],
      },
    ),
  plate2: (g) =>
    g.plate(
      [
        [0, 3],
        [4, 3],
        [4, 0],
        [0, 0],
      ],
      0,
      0.1,
      {
        holes: [
          [
            [1, 2],
            [2, 2],
            [2, 1],
            [1, 1],
          ],
        ],
      },
    ),
  courses: (g) =>
    g.courses(
      [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ],
      [
        [0, 0],
        [0.2, 0.3],
        [0, 0.5],
      ],
    ),
  courses2: (g) =>
    g.courses(
      [
        [-1, 1],
        [-1, -1],
        [1, -1],
        [1, 1],
      ],
      [
        [0, 0],
        [0.2, 0.3],
        [0, 0.5],
      ],
    ),
  loft: (g) =>
    g.loft(
      [
        [1, 0],
        [1, 1],
        [0, 2],
      ],
      [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ],
    ),
  sheet: (g) => g.sheet((u, v) => [u, v, 0], 3, 3, { thick: 0.1 }),
  flat: (g) =>
    g.flat([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]),
  flat2: (g) =>
    g.flat([
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ]),
  mirror: (g) => g.both((g) => g.box(3, 0, 0, 1, 1, 1)),
  sweep: (g) =>
    g.sweep(
      [
        [0, 0],
        [0.3, 0],
        [0.3, 0.3],
        [0, 0.3],
      ],
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, -1],
        [0, 0, -1],
      ],
      { closed: true },
    ),
};
for (const lv of [0, 1, 2])
  for (const k in T) {
    const g = new Shape(lv, 0);
    T[k](g);
    let bad = 0;
    for (let i = 0; i < g.i; i += 3) {
      const p = [0, 1, 2].map((k) => [...g.P.subarray(g.I[i + k] * 3, g.I[i + k] * 3 + 3)]);
      const u = p[1].map((q, j) => q - p[0][j]),
        v = p[2].map((q, j) => q - p[0][j]);
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      let s = 0;
      for (const k of [0, 1, 2]) {
        const n = g.N.subarray(g.I[i + k] * 4, g.I[i + k] * 4 + 3);
        s += c[0] * n[0] + c[1] * n[1] + c[2] * n[2];
      }
      if (s < -1e-6) bad++;
      for (const w of g.P.subarray(0, g.n * 3)) if (!isFinite(w)) bad += 1e6;
    }
    if (bad || lv === 1) console.log(lv, k, g.tris, 'bad', bad);
  }
// is box outward?
const g = new Shape(1);
g.box(0, 0, 0, 2, 2, 2);
let o = 0;
for (let i = 0; i < g.n; i++) {
  const d = [g.P[i * 3], g.P[i * 3 + 1] - 1, g.P[i * 3 + 2]];
  o += d[0] * g.N[i * 4] + d[1] * g.N[i * 4 + 1] + d[2] * g.N[i * 4 + 2] > 0 ? 1 : -1;
}
console.log('outward', o, g.n);
for (const k of ['courses', 'courses2', 'loft', 'round', 'beam', 'sweep']) {
  const g = new Shape(1);
  T[k](g);
  let o = 0;
  for (let i = 0; i < g.n; i++) {
    const c = k === 'sweep' ? [0.5, 0, -0.5] : k === 'beam' ? [0.5, 0.5, 0.5] : [0, g.P[i * 3 + 1], 0];
    const d = [g.P[i * 3] - c[0], g.P[i * 3 + 1] - c[1], g.P[i * 3 + 2] - c[2]];
    const q = d[0] * g.N[i * 4] + d[1] * g.N[i * 4 + 1] + d[2] * g.N[i * 4 + 2];
    o += q >= 0 ? 0 : 1;
  }
  console.log(k, 'inward', o, 'of', g.n);
}
