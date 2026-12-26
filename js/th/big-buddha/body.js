// The body of the great image, all of one piece: limbs and trunk are fields that flow into each other, and a skin of triangles is laid over
// them (surface nets). Measures are shares of the height from the seat to the crown, as in kit/figures.js, whose head sits on this neck.
import { head } from '../kit/figures.js';
import { curve } from '../kit/mesh.js';
const { hypot, min, max, floor, ceil, PI } = Math;
// how far a point is from an egg, from a limb that narrows, and two fields made one with a soft seam
const egg = (x, y, z, [cx, cy, cz, a, b, c]) => { const u = x - cx, v = y - cy, w = z - cz, k = hypot(u / a, v / b, w / c), l = hypot(u / (a * a), v / (b * b), w / (c * c)); return l < 1e-9 ? -min(a, b, c) : (k * (k - 1)) / l; }; // prettier-ignore
const limb = (x, y, z, [ax, ay, az, r, bx, by, bz, s]) => { const u = bx - ax, v = by - ay, w = bz - az, t = max(0, min(1, ((x - ax) * u + (y - ay) * v + (z - az) * w) / (u * u + v * v + w * w))); return hypot(x - ax - u * t, y - ay - v * t, z - az - w * t) - r - (s - r) * t; }; // prettier-ignore
const soft = (a, b, k) => { const h = max(0, k - Math.abs(a - b)) / k; return min(a, b) - h * h * k * 0.25; }; // prettier-ignore
const EGGS = [[0, 0.13, -0.05, 0.215, 0.14, 0.17], [0, 0.29, -0.036, 0.15, 0.17, 0.112], [0, 0.49, -0.032, 0.198, 0.165, 0.126], [0.075, 0.535, 0.03, 0.09, 0.07, 0.066], [-0.075, 0.535, 0.03, 0.09, 0.07, 0.066]]; // prettier-ignore
const TRUNK = [[-0.18, 0.592, -0.036, 0.064, 0.18, 0.592, -0.036, 0.064], [0, 0.668, -0.032, 0.07, 0.17, 0.604, -0.036, 0.05], [0, 0.668, -0.032, 0.07, -0.17, 0.604, -0.036, 0.05], [0, 0.65, -0.03, 0.066, 0, 0.78, -0.012, 0.058]]; // prettier-ignore
const RIGHT = [[-0.226, 0.586, -0.036, 0.064, -0.304, 0.4, -0.05, 0.05], [-0.304, 0.4, -0.05, 0.05, -0.338, 0.236, 0.15, 0.032], [-0.338, 0.236, 0.15, 0.032, -0.342, 0.175, 0.214, 0.03]]; // prettier-ignore
const LEFT = [[0.226, 0.586, -0.036, 0.067, 0.306, 0.4, -0.05, 0.055], [0.306, 0.4, -0.05, 0.055, 0.215, 0.276, 0.1, 0.045], [0.215, 0.276, 0.1, 0.045, 0.1, 0.216, 0.2, 0.031]]; // prettier-ignore
const LEGS = [[-0.1, 0.105, -0.03, 0.115, -0.405, 0.088, 0.14, 0.085], [0.1, 0.105, -0.03, 0.115, 0.405, 0.084, 0.14, 0.083], [0.405, 0.08, 0.15, 0.079, -0.08, 0.05, 0.3, 0.049], [-0.08, 0.048, 0.3, 0.047, -0.27, 0.036, 0.285, 0.026]]; // prettier-ignore
const OVER = [[-0.405, 0.088, 0.15, 0.081, 0.14, 0.138, 0.258, 0.05], [0.14, 0.138, 0.258, 0.047, 0.31, 0.166, 0.165, 0.028]]; // prettier-ignore
const PALM = [0.035, 0.206, 0.212, 0.075, 0.021, 0.044];
/** the field: metres of his own measure outside (+) or inside (-) */
export function field(x, y, z) {
  let d = 9;
  for (const e of EGGS) d = d > 8 ? egg(x, y, z, e) : soft(d, egg(x, y, z, e), 0.07);
  for (const l of TRUNK) d = soft(d, limb(x, y, z, l), 0.045);
  const many = (L, k) => L.reduce((a, l) => soft(a, limb(x, y, z, l), k), 9);
  let legs = many(LEGS, 0.04);
  legs = soft(legs, many(OVER, 0.03), 0.022);
  // the arms join the trunk at the shoulder only
  const k = 0.008 + 0.05 * max(0, min(1, (y - 0.5) / 0.08));
  d = soft(d, legs, 0.05);
  d = soft(d, many(RIGHT, 0.02), k);
  d = soft(d, many(LEFT, 0.02), k);
  d = soft(d, egg(x, y, z, PALM), 0.012);
  // he sits on a level seat
  return max(d, 0.004 - y);
}
const slope = (x, y, z, e = 0.004) => { const a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }; // prettier-ignore
/** the point of the skin nearest to x, y, z, lifted by `up` */
export function on(x, y, z, up = 0) {
  for (let i = 0; i < 12; i++) {
    const d = field(x, y, z) - up, n = slope(x, y, z); // prettier-ignore
    ((x -= n[0] * d * 0.9), (y -= n[1] * d * 0.9), (z -= n[2] * d * 0.9));
    if (Math.abs(d) < 1e-4) break;
  }
  return [x, y, z];
}
const BOX = [-0.51, -0.02, -0.25, 0.51, 0.8, 0.38];
/** the skin, laid over a grid of cells of size s; size: metres to one of his measures (for the grain of the stone) */
export function* skin(g, s, size) {
  const n = [0, 1, 2].map((k) => ceil((BOX[k + 3] - BOX[k]) / s) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k); // prettier-ignore
  const F = new Float32Array(n[0] * n[1] * n[2]), V = new Int32Array(F.length).fill(-1); // prettier-ignore
  for (let k = 0; k < n[2]; k++) {
    for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = field(BOX[0] + i * s, BOX[1] + j * s, BOX[2] + k * s); // prettier-ignore
    if (k % 6 === 5) yield;
  }
  const C = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), E = []; // prettier-ignore
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ([1, 2, 4].includes(a ^ b)) E.push([a, b]);
  for (let k = 0; k + 1 < n[2]; k++) {
    if (k % 3 === 2) yield;
    for (let j = 0; j + 1 < n[1]; j++)
      for (let i = 0; i + 1 < n[0]; i++) {
        const f = C.map(([a, b, c]) => F[at(i + a, j + b, k + c)]);
        if (f.every((q) => q > 0) || f.every((q) => q <= 0)) continue;
        let m = 0, p = [0, 0, 0]; // prettier-ignore
        for (const [a, b] of E) if (f[a] > 0 !== f[b] > 0) { const t = f[a] / (f[a] - f[b]); m++; for (let e = 0; e < 3; e++) p[e] += C[a][e] + (C[b][e] - C[a][e]) * t; } // prettier-ignore
        p = [BOX[0] + (i + p[0] / m) * s, BOX[1] + (j + p[1] / m) * s, BOX[2] + (k + p[2] / m) * s];
        // the corner of the net slides onto the true skin
        const N = slope(...p), d = max(-s, min(s, field(...p))) * 0.9; // prettier-ignore
        p = p.map((q, e) => q - N[e] * d);
        V[at(i, j, k)] = g.v(p, N, (p[0] + 0.55 * p[2]) * size, (p[1] - 0.6 * p[2]) * size);
      }
  }
  const face = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? (g.face(a, d, c), g.face(a, c, b)) : (g.face(a, b, c), g.face(a, c, d)); }; // prettier-ignore
  for (let k = 1; k + 1 < n[2]; k++)
    for (let j = 1; j + 1 < n[1]; j++)
      for (let i = 1; i + 1 < n[0]; i++) {
        const o = F[at(i, j, k)] > 0;
        if (o !== F[at(i + 1, j, k)] > 0) face(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], o);
        if (o !== F[at(i, j + 1, k)] > 0) face(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], o);
        if (o !== F[at(i, j, k + 1)] > 0) face(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], o);
      }
}
// a line of the robe along points, drawn on the skin
const seam = (g, line, r, seg = 5) => {
  const L = curve(line, 3);
  const Q = [];
  for (let i = 1; i < L.length; i++) for (let k = 0; k < 2; k++) Q.push(on(...L[i - 1].map((a, e) => a + ((L[i][e] - a) * k) / 2), r * 0.25)); // prettier-ignore
  Q.push(on(...L[L.length - 1], r * 0.25));
  g.tube(Q.map((p) => [...p, r]), seg); // prettier-ignore
};
/** The seated image touching the earth, h metres from the seat to the crown, looking to +z */
export function* image(g, h, ink) {
  g.push().size(h);
  ink(g, 'skin');
  yield* skin(g, [0.062, 0.0235, 0.018][g.level], h);
  g.solid(false);
  if (g.fine) {
    // the robe leaves the right shoulder bare: its edge runs from the left of the neck under the right arm
    ink(g, 'robe');
    seam(g, [[0.075, 0.69, 0.03], [0.03, 0.62, 0.09], [-0.06, 0.52, 0.12], [-0.15, 0.43, 0.09], [-0.19, 0.4, -0.02], [-0.14, 0.44, -0.16], [0, 0.55, -0.17], [0.07, 0.68, -0.1]], 0.0052); // prettier-ignore
    // the folded cloth over the left shoulder, down to the navel
    const a = [[0.09, 0.45, -0.2], [0.105, 0.6, -0.15], [0.112, 0.69, -0.06], [0.11, 0.67, 0.02], [0.098, 0.58, 0.12], [0.085, 0.46, 0.14], [0.07, 0.35, 0.13], [0.062, 0.275, 0.12]]; // prettier-ignore
    const p = (u, v) => { const t = v * (a.length - 1), i = min(a.length - 2, floor(t)), k = t - i, c = a[i].map((q, e) => q + (a[i + 1][e] - q) * k); return on(c[0] + (u - 0.5) * 0.062, c[1], c[2], 0.007 + 0.0022 * Math.abs(((u * 3) % 1) - 0.5)); }; // prettier-ignore
    g.sheet((u, v) => p(1 - u, v), g.sides(10, 5), g.sides(30, 14), { thick: 0.004 });
    // hems: at the left wrist, at the ankles, folds in the lap and over the arm
    const cuff = (c, d, r, w) => { const k = 14, u = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], x = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = hypot(...x), X = x.map((q) => q / l), Y = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]]; g.tube(Array.from({ length: k + 1 }, (_, i) => { const t = (i / k) * 2 * PI; return [...[0, 1, 2].map((e) => c[e] + (X[e] * Math.cos(t) + Y[e] * Math.sin(t)) * r), w]; }), 5, { caps: false }); }; // prettier-ignore
    cuff([0.125, 0.229, 0.178], [-0.7, -0.36, 0.61], 0.035, 0.0055);
    cuff([0.09, 0.133, 0.25], [0.98, 0.09, 0.18], 0.053, 0.0055);
    cuff([-0.13, 0.046, 0.296], [-0.99, -0.06, -0.08], 0.044, 0.005);
    for (const [q, r] of [[[[-0.38, 0.17, 0.1], [-0.2, 0.19, 0.18], [0.04, 0.2, 0.25]], 0.003], [[[-0.43, 0.13, 0.2], [-0.2, 0.14, 0.27], [0.06, 0.15, 0.31]], 0.003], [[[0.42, 0.1, 0.23], [0.25, 0.09, 0.29], [0.02, 0.07, 0.35]], 0.003], [[[0.4, 0.03, 0.22], [0.2, 0.03, 0.29], [-0.03, 0.03, 0.35]], 0.003], [[[0.26, 0.62, 0.02], [0.33, 0.5, 0.0], [0.36, 0.4, -0.02]], 0.0028], [[[0.24, 0.6, 0.05], [0.29, 0.48, 0.03], [0.31, 0.38, 0.03]], 0.0028]]) seam(g, q, r, 4); // prettier-ignore
    // the cloth that falls before the crossed legs
    g.sheet((u, v) => [(u - 0.5) * (0.17 + 0.17 * (1 - v)), 0.004 + 0.07 * v, 0.335 + 0.045 * (1 - v) * Math.sin(PI * u) + 0.006 * Math.sin(u * 22) * (1 - v * 0.6)], g.sides(26, 12), 4); // prettier-ignore
    ink(g, 'skin');
    const S = { smooth: 2 };
    // the right hand reaches over the knee to the earth, the left lies open in the lap
    [-0.366, -0.35, -0.334, -0.319].forEach((x, i) => { const l = [0.055, 0.04, 0.043, 0.056][i]; g.tube([[-0.341 + (x + 0.341) * 0.7, 0.2, 0.202, 0.0135], [x, 0.145, 0.241, 0.0118], [x - 0.002, 0.095, 0.251, 0.0108], [x - 0.002, l, 0.246, 0.006]], 6, S); }); // prettier-ignore
    g.tube(
      [
        [-0.322, 0.22, 0.18, 0.014],
        [-0.296, 0.185, 0.21, 0.012],
        [-0.29, 0.14, 0.232, 0.007],
      ],
      6,
      S,
    );
    [0.236, 0.219, 0.202, 0.185].forEach((z, i) => g.tube([[0.02, 0.21, z, 0.0125], [-0.04, 0.207, z, 0.0115], [-0.085, 0.206, z, 0.0105], [[-0.112, -0.13, -0.127, -0.108][i], 0.212, z, 0.006]], 6, S)); // prettier-ignore
    g.tube(
      [
        [0.07, 0.218, 0.236, 0.0135],
        [0.035, 0.226, 0.252, 0.012],
        [0.0, 0.232, 0.25, 0.007],
      ],
      6,
      S,
    );
    // toes of the right foot, its sole turned up
    for (let i = 0; i < 5; i++) g.tube([[0.285, 0.176 - i * 0.003, 0.196 - i * 0.012, 0.0085], [0.322, 0.172 - i * 0.003, 0.174 - i * 0.012, 0.008], [0.336, 0.17 - i * 0.003, 0.166 - i * 0.012, 0.004]], 5); // prettier-ignore
  }
  g.solid(true);
  g.at(0, 0.722, 0.012, 0, 1, (g) => head(g, 0.278, { ink, manner: 'sukhothai', flame: 3 }));
  g.pop();
}
