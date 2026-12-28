// The prince with his flute and the mermaid who listens: two figures of cast stone, our own drawing after the poem. Measures are those of people;
// the seat is at y 0, both look to +z. Limbs grow out of the bodies without a seam (kit/flesh.js), the faces are the one of js/th/samila-mermaid.
import { Flesh, flip, lay, limb, trunk } from '../kit/flesh.js';
import { facing, head, sheet } from '../samila-mermaid/mermaid.js';
const { sin, cos, PI, min, max, abs, hypot, floor } = Math;
const STONE = 0xe2d8c4, WORN = 0xb9ab90; // prettier-ignore
const stone = (g, c = STONE, age = 0.35) => g.ink('wash', c, { age: age * 0.7 });
const cell = (g) => (g.close ? 0.0105 : g.fine ? 0.026 : 0.07);
// ---- the flute: from the lips down and away from him, both hands on it ----
const LIP = [0, 0.722, 0.136], WAY = [0, -0.53, 0.848], UP = [0, 0.848, 0.53]; // prettier-ignore
const on = (s, x = 0, h = 0) => [x, LIP[1] + WAY[1] * s + UP[1] * h, LIP[2] + WAY[2] * s + UP[2] * h];
const seg = (P, r) => P.map((p, i) => [...p, r[i]]);
// a hand that closes round the flute at s; side 1: the left one. Four fingers come over it, the thumb goes under it
const holding = (s, side) => [
  { of: limb(seg([on(s - 0.05, 0.062 * side, -0.02), on(s, 0.05 * side, -0.004), on(s + 0.03, 0.046 * side, 0.002)], [0.026, 0.028, 0.024]), 3), join: 0.03 }, // prettier-ignore
  { of: [0, 1, 2, 3].map((i) => [...on(s - 0.024 + i * 0.021, 0.05 * side, 0.004), 0.013, ...on(s - 0.028 + i * 0.023, 0.034 * side, 0.026), 0.0105]), k: 0.012, join: 0.016 }, // prettier-ignore
  ...[0, 1, 2, 3].map((i) => ({ of: limb(seg([on(s - 0.028 + i * 0.023, 0.036 * side, 0.024), on(s - 0.028 + i * 0.0235, 0.018 * side, 0.036), on(s - 0.028 + i * 0.024, -0.006 * side, 0.03)], [0.0105, 0.0098, 0.0076]), 3), join: 0.006 })), // prettier-ignore
  { of: limb(seg([on(s - 0.03, 0.05 * side, -0.016), on(s - 0.012, 0.026 * side, -0.03), on(s + 0.012, 0.002, -0.028)], [0.014, 0.0115, 0.009]), 3), join: 0.012 }, // prettier-ignore
];
const PRINCE = new Flesh([
  { of: trunk([[0, 0.17, 0.135, -0.02], [0.1, 0.163, 0.122, -0.02], [0.21, 0.134, 0.1, -0.012], [0.33, 0.152, 0.112, -0.006], [0.45, 0.184, 0.116, -0.01], [0.54, 0.174, 0.093, -0.02], [0.61, 0.085, 0.066, -0.022]]) }, // prettier-ignore
  { of: limb([[0, 0.55, -0.022, 0.058], [0, 0.64, -0.012, 0.0505], [0, 0.73, 0.004, 0.052]], 3), join: 0.05 }, // prettier-ignore
  { of: [[0.075, 0.445, 0.055, 0.05, 0.12, 0.47, 0.035, 0.045], [-0.075, 0.445, 0.055, 0.05, -0.12, 0.47, 0.035, 0.045]], k: 0.03, join: 0.06 }, // prettier-ignore
  // the left leg lies folded on the rock, the right one hangs down over its edge
  { of: limb([[0.09, 0.085, 0, 0.098], [0.25, 0.09, 0.13, 0.085], [0.41, 0.072, 0.24, 0.063]], 4), join: 0.05 }, // prettier-ignore
  { of: limb([[0.41, 0.07, 0.25, 0.06], [0.24, 0.062, 0.345, 0.056], [0.03, 0.045, 0.385, 0.036]], 4), join: 0.02 }, // prettier-ignore
  { of: limb([[0.03, 0.045, 0.385, 0.036], [-0.03, 0.035, 0.38, 0.033], [-0.11, 0.022, 0.35, 0.021]], 3), join: 0.025 }, // prettier-ignore
  { of: limb([[-0.09, 0.085, 0, 0.098], [-0.13, 0.1, 0.22, 0.083], [-0.16, 0.085, 0.43, 0.061]], 4), join: 0.05 }, // prettier-ignore
  { of: limb([[-0.16, 0.075, 0.435, 0.058], [-0.162, -0.12, 0.435, 0.054], [-0.155, -0.34, 0.405, 0.036]], 4), join: 0.02 }, // prettier-ignore
  { of: limb([[-0.155, -0.34, 0.4, 0.036], [-0.158, -0.385, 0.43, 0.034], [-0.165, -0.415, 0.545, 0.02]], 3), join: 0.03 }, // prettier-ignore
  // arms: the left hand above, the right one below
  { of: limb([[0.165, 0.525, -0.02, 0.056], [0.215, 0.46, 0.06, 0.047], [0.255, 0.405, 0.155, 0.039]], 4), join: [0.4, 0.52, 0.008, 0.06] }, // prettier-ignore
  { of: limb(seg([[0.255, 0.405, 0.155], [0.18, 0.51, 0.21], on(0.1, 0.062, -0.02)], [0.039, 0.036, 0.025]), 4), join: 0.012 },
  { of: limb([[-0.165, 0.525, -0.02, 0.056], [-0.215, 0.45, 0.06, 0.047], [-0.245, 0.375, 0.165, 0.039]], 4), join: [0.4, 0.52, 0.008, 0.06] }, // prettier-ignore
  { of: limb(seg([[-0.245, 0.375, 0.165], [-0.17, 0.46, 0.25], on(0.2, -0.062, -0.02)], [0.039, 0.036, 0.025]), 4), join: 0.012 },
  ...holding(0.155, 1),
  ...holding(0.27, -1),
]);
// ornaments that lie on the skin: a line of points, drawn onto it
const band = (g, B, P, r, up = 0.004, closed = true, side = 7) => {
  const Q = P.map((p) => [...B.on(...p, up), r]);
  g.tube(closed ? [...Q, Q[0], Q[1]] : Q, g.close ? side : 4, { smooth: 2 });
};
const round = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI));
function face(g, { hair = 1 } = {}) {
  stone(g);
  g.close ? sheet(g, head, 84, 72, facing) : sheet(g, head, g.fine ? 30 : 10, g.fine ? 22 : 8);
  if (g.fine) g.both((g) => g.tube([[0.079, 0.03, -0.012, 0.008], [0.092, 0.026, -0.02, 0.012], [0.093, 0.0, -0.016, 0.012], [0.083, -0.026, -0.004, 0.008]], g.close ? 8 : 5, { smooth: 3 })); // prettier-ignore
  if (hair) stone(g, WORN, 0.45).ball(0, 0.03, -0.026, 0.0885, 0.098, 0.088, g.close ? 30 : g.fine ? 18 : 9);
}
// locks of hair on the cap: from the brow back
const locks = (g, n) => {
  if (!g.fine) return;
  g.both((g) => {
    for (let i = 0; i < n; i++) {
      const a = 0.75 + (i / (n - 1)) * 2.25, r = (k) => [0.093 * sin(a) * sin(k), 0.03 + 0.102 * cos(k), -0.026 + 0.092 * cos(a) * sin(k) * (cos(a) > 0 ? 0.9 : 1)]; // prettier-ignore
      g.tube(
        [0.1, 0.5, 0.9, 1.25, 1.6, 1.95].map((k, j) => [...r(k), 0.0105 * (0.6 + 0.5 * sin((j + 1) * 0.6))]),
        6,
        { smooth: 2 },
      );
    }
  });
};
export function prince(g) {
  const n = g.close ? 20 : g.fine ? 12 : 7;
  const cloth = (p) => min(0.168 - p[1] + 0.22 * max(0, p[2]), p[1] + 0.13 + 0.25 * (p[0] + 0.16), p[2] < 0.3 || p[0] < -0.08 ? 1 : p[1] - 0.052); // prettier-ignore
  lay(g, PRINCE, cell(g), [[() => stone(g, WORN, 0.5), cloth, 0.007], [() => stone(g)]], g.fine ? (line, closed) => {
    if (line.length < 8) return;
    const k = max(1, floor(line.length / 60)), L = line.filter((_, i) => i % k === 0).map((p) => [...PRINCE.on(...p, 0.007), 0.0075]); // prettier-ignore
    stone(g, WORN, 0.4).tube(closed ? [...L, L[0]] : L, 6);
  } : undefined); // prettier-ignore
  if (g.fine) {
    // folds of the cloth over the thigh, and its end that falls over the edge between the knees
    stone(g, WORN, 0.5);
    const S = [[0.15, 0.115], [0.185, 0.22], [0.176, 0.36], [0.15, 0.435], [0.07, 0.475], [-0.07, 0.485], [-0.24, 0.475]], m = g.close ? 30 : 12; // prettier-ignore
    const at = (u) => { const q = min(0.999, max(0, u)) * (S.length - 1), k = floor(q), f = q - k; return [0, 1].map((e) => S[k][e] + (S[k + 1][e] - S[k][e]) * f); }; // prettier-ignore
    const fall = (back) => (u, v) => { const [y, z] = at(u), b = v * 2 - 1, w = 0.042 + 0.026 * u, h = 0.007 * sin(v * 26) * (0.4 + u) + back; return [-0.012 + b * w, y - 0.03 * max(0, u - 0.9) * 10 * b * b + (u < 0.55 ? h : 0), z + (u < 0.55 ? 0 : h)]; }; // prettier-ignore
    (sheet(g, (u, v) => fall(0.004)(1 - u, v), m, m), sheet(g, fall(-0.004), m, m));
    // belt, collar, armlets, bangles
    stone(g, STONE, 0.3);
    band(
      g,
      PRINCE,
      round(24, (a) => [0.16 * cos(a), 0.185 - 0.012 * sin(a), 0.13 * sin(a) - 0.015]),
      0.011,
    );
    band(
      g,
      PRINCE,
      round(24, (a) => [0.16 * cos(a), 0.208 - 0.012 * sin(a), 0.13 * sin(a) - 0.015]),
      0.006,
    );
    for (const [y, r, w] of [[0.56, 0.0085, 0.1], [0.535, 0.006, 0.125], [0.507, 0.0085, 0.15]]) band(g, PRINCE, round(28, (a) => [w * 1.08 * cos(a), y - 0.055 * sin(a), 0.2 * sin(a) - 0.02]), r); // prettier-ignore
    g.both((g) => {
      const p = [0.212, 0.463, 0.056], d = [0.42, -0.55, 0.72]; // prettier-ignore
      const u = [0.79, 0.61, 0], v = [-0.44, 0.57, 0.69]; // prettier-ignore
      for (const s of [-0.012, 0.012]) g.tube([...round(16, (a) => [0, 1, 2].map((q) => p[q] + d[q] * s + (u[q] * cos(a) + v[q] * sin(a)) * 0.05)), null].slice(0, -1).map((q) => [...q, 0.0065]).concat([[...[0, 1, 2].map((q) => p[q] + d[q] * s + u[q] * 0.05), 0.0065]]), 6); // prettier-ignore
    });
  }
  // the flute: slender, swelling towards the middle and the ends, rings between the holes
  const F = [[-0.03, 0.0035], [-0.012, 0.004], [0, 0.012], [0.02, 0.0155], [0.08, 0.0135], [0.2, 0.0185], [0.33, 0.0145], [0.4, 0.016], [0.42, 0.021], [0.425, 0.014]]; // prettier-ignore
  g.ink('teak', 0x6a4a30, { age: 0.6 }).tube(F.map(([s, r]) => [...on(s), r]), n, { smooth: 2 }); // prettier-ignore
  g.at(0, 0.773, 0.03, 0, 1.12, (g) => {
    g.tilt(11);
    face(g);
    locks(g, g.close ? 12 : 8);
    // a crown in three steps with a spire, a band over the brow, leaves of gold behind the ears
    stone(g, STONE, 0.25);
    if (g.fine) {
      g.tube([...round(28, (a) => [0.0915 * cos(a), 0.052 + 0.012 * sin(a), 0.093 * sin(a) - 0.022, 0.0085])].concat([[0.0915, 0.052, -0.022, 0.0085]]), 7); // prettier-ignore
      for (let i = 0; i < 9; i++) { const a = PI * (0.1 + 0.1 * i), h = 0.03 + 0.03 * sin(a) ** 6; g.tube([[0.093 * cos(a), 0.06 + 0.012 * sin(a), 0.095 * sin(a) - 0.022, 0.011], [0.09 * cos(a), 0.075 + h * 0.6, 0.09 * sin(a) - 0.022, 0.0085], [0.082 * cos(a), 0.085 + h, 0.082 * sin(a) - 0.022, 0.0015]], 6, { smooth: 2 }); } // prettier-ignore
      g.both((g) =>
        g.tube(
          [
            [0.095, -0.012, -0.022, 0.008],
            [0.108, 0.03, -0.036, 0.013],
            [0.106, 0.075, -0.05, 0.01],
            [0.098, 0.12, -0.05, 0.0015],
          ],
          7,
          { smooth: 3 },
        ),
      );
    }
    g.at(0, 0.112, -0.032, 0, 1, (g) => g.round([[0.066, 0], [0.07, 0.012], [0.058, 0.02], [0.05, 0.034], [0.054, 0.042], [0.041, 0.052], [0.034, 0.068], [0.037, 0.075], [0.025, 0.086], [0.016, 0.112], [0.011, 0.15], [0.004, 0.2], [0, 0.21]], n)); // prettier-ignore
  });
  return g;
}
// ---- the mermaid: her tail to +x, one hand on the rock, the other in her lap, the face lifted to him ----
const TAIL = [[0.02, 0.11, 0.02, 0.15], [0.1, 0.125, 0.2, 0.146], [0.27, 0.12, 0.36, 0.122], [0.5, 0.085, 0.42, 0.098], [0.72, 0.03, 0.37, 0.072], [0.9, -0.06, 0.29, 0.05], [1.02, -0.16, 0.25, 0.034], [1.08, -0.25, 0.25, 0.026]]; // prettier-ignore
const HER = new Flesh([
  { of: trunk([[0.02, 0.168, 0.14, -0.02], [0.11, 0.155, 0.122, -0.024], [0.22, 0.116, 0.09, -0.016], [0.33, 0.13, 0.096, -0.006], [0.43, 0.152, 0.1, -0.008], [0.512, 0.144, 0.08, -0.02], [0.575, 0.07, 0.056, -0.022]]) }, // prettier-ignore
  { of: limb([[0, 0.52, -0.022, 0.048], [0, 0.6, -0.012, 0.041], [0, 0.69, 0.002, 0.043]], 3), join: 0.05 }, // prettier-ignore
  { of: [[0.062, 0.405, 0.062, 0.05, 0.066, 0.402, 0.074, 0.044], [-0.062, 0.405, 0.062, 0.05, -0.066, 0.402, 0.074, 0.044]], k: 0.02, join: 0.045 }, // prettier-ignore
  { of: limb(TAIL, 5), join: 0.07 },
  // the right arm down to the rock behind her
  { of: limb([[-0.14, 0.5, -0.02, 0.045], [-0.19, 0.4, -0.06, 0.038], [-0.235, 0.275, -0.1, 0.032]], 4), join: [0.38, 0.5, 0.006, 0.05] }, // prettier-ignore
  { of: limb([[-0.235, 0.275, -0.1, 0.032], [-0.255, 0.16, -0.115, 0.03], [-0.27, 0.05, -0.12, 0.0205]], 4), join: 0.01 }, // prettier-ignore
  { of: [0, 1, 2, 3].map((i) => [-0.272 + 0.004 * i, 0.034, -0.115, 0.019, -0.3 + i * 0.019, 0.014, -0.06 - 0.004 * abs(i - 1.5), 0.0105]), k: 0.012, join: 0.02 }, // prettier-ignore
  ...[0, 1, 2, 3].map((i) => ({ of: limb([[-0.3 + i * 0.019, 0.015, -0.062, 0.0102], [-0.306 + i * 0.022, 0.014, -0.03, 0.0088], [-0.309 + i * 0.024, 0.009, -0.002 - 0.01 * abs(i - 1.4), 0.0062]], 2), join: 0.006 })), // prettier-ignore
  { of: limb([[-0.262, 0.03, -0.1, 0.014], [-0.232, 0.018, -0.068, 0.011], [-0.222, 0.01, -0.045, 0.008]], 3), join: 0.012 }, // prettier-ignore
  // the left one rests on her tail
  { of: limb([[0.14, 0.5, -0.02, 0.045], [0.19, 0.4, 0.0, 0.038], [0.225, 0.3, 0.07, 0.032]], 4), join: [0.38, 0.5, 0.006, 0.05] }, // prettier-ignore
  { of: limb([[0.225, 0.3, 0.07, 0.032], [0.2, 0.285, 0.18, 0.029], [0.165, 0.28, 0.275, 0.021]], 4), join: 0.01 }, // prettier-ignore
  { of: [0, 1, 2, 3].map((i) => [0.162, 0.276, 0.29, 0.018, 0.128 + i * 0.019, 0.27 - 0.003 * i, 0.345 - 0.004 * i, 0.0102]), k: 0.012, join: 0.02 }, // prettier-ignore
  ...[0, 1, 2, 3].map((i) => ({ of: limb([[0.128 + i * 0.019, 0.27 - 0.003 * i, 0.345 - 0.004 * i, 0.0098], [0.121 + i * 0.022, 0.262, 0.378 - 0.004 * i, 0.0085], [0.117 + i * 0.024, 0.243, 0.4 - 0.007 * abs(i - 1.2), 0.006]], 2), join: 0.006 })), // prettier-ignore
]);
// where the skin of her tail is, u along it from 0 to 7, t round about
function along(u) {
  const j = min(TAIL.length - 2, max(0, floor(u))), t = u - j, P = (q) => TAIL[min(TAIL.length - 1, max(0, q))]; // prettier-ignore
  return [0, 1, 2, 3].map((q) => { const o = P(j - 1)[q], a = P(j)[q], b = P(j + 1)[q], z = P(j + 2)[q]; return a + (t / 2) * (b - o + t * (2 * o - 5 * a + 4 * b - z + t * (3 * (a - b) + z - o))); }); // prettier-ignore
}
const skin = (u, t, k) => {
  const p = along(u), e = [0, 1, 2].map((i) => along(min(7, u + 0.02))[i] - along(max(0, u - 0.02))[i]), l = hypot(...e), [a, b, c] = e.map((q) => q / l), m = hypot(a, c) || 1, v = [c / m, 0, -a / m], w = [(-b * a) / m, m, (-b * c) / m]; // prettier-ignore
  return [0, 1, 2].map((q) => p[q] + (v[q] * cos(t) + w[q] * sin(t)) * p[3] * k);
};
export function mermaid(g) {
  const cloth = (p) => min(0.462 + 0.12 * p[0] - p[1], p[1] - 0.345 + 0.02 * cos(p[0] * 20), 0.2 - abs(p[0]) - 0.045); // prettier-ignore
  lay(g, HER, cell(g), [[() => stone(g, WORN, 0.5), cloth, 0.006], [() => stone(g)]]);
  if (g.close) {
    // scales like tiles: each lies on the next row, its rounded end stands off a little
    stone(g, WORN, 0.5);
    const rows = 36, N = 15, du = 5.9 / rows, w = PI / N; // prettier-ignore
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < N; i++) {
        const t = ((i + (k & 1) / 2) / N) * 2 * PI, u = 1.02 + k * du, q = (a, b, lift) => skin(min(6.98, u + b * du), t + a * w, lift); // prettier-ignore
        const A = [q(-0.98, 0, 1.01), q(-0.98, 0.95, 1.05), q(-0.62, 1.45, 1.07), q(0, 1.68, 1.08), q(0.62, 1.45, 1.07), q(0.98, 0.95, 1.05), q(0.98, 0, 1.01)], m = q(0, 0.7, 1.08); // prettier-ignore
        for (let j = 0; j < 6; j++) g.tri(m, A[j + 1], A[j], { E: false });
      }
  }
  if (g.fine) {
    stone(g, STONE, 0.3);
    band(
      g,
      HER,
      round(24, (a) => [0.13 * cos(a), 0.205 - 0.03 * sin(a), 0.1 * sin(a) - 0.02]),
      0.009,
    ); // a belt of shells
    for (let i = 0; i < 11; i++) { const a = PI * (0.08 + 0.084 * i), p = HER.on(0.13 * cos(a), 0.185 - 0.032 * sin(a), 0.1 * sin(a) - 0.02, 0.006); g.ball(...p, 0.017, 0.013, 0.01, 8); } // prettier-ignore
    band(
      g,
      HER,
      round(24, (a) => [0.075 * cos(a), 0.537 - 0.045 * sin(a), 0.1 * sin(a) - 0.02]),
      0.0065,
    );
  }
  // the fin: two lobes with rays, hanging down over the rock
  const k = g.close ? 26 : g.fine ? 12 : 5;
  const lobe = (e, off) => (u, v) => { const b = v * 2 - 1, wide = 0.02 + 0.1 * sin(PI * min(1, u * 0.9 + 0.1)) * (1 - 0.5 * u), c = [e * (0.012 + 0.27 * u ** 1.1), -(0.02 + 0.27 * u + 0.05 * u * u)]; return [c[0] + b * wide * 0.8, c[1] - e * b * wide * 0.55, off + 0.06 * sin(u * 2.6) * u - 0.05 * u * u + 0.004 * sin(b * 17) * u + 0.012 * b * b]; }; // prettier-ignore
  g.at(1.08, -0.24, 0.25, 35, 1, (g) => {
    stone(g, WORN, 0.45);
    for (const e of [-1, 1]) { const f = lobe(e, 0.006), b = lobe(e, -0.006); (sheet(g, (u, v) => f(u, 1 - v), k, k >> 1), sheet(g, b, k, k >> 1)); } // prettier-ignore
  });
  g.at(0, 0.722, 0.02, 0, 1.1, (g) => {
    g.tilt(-14);
    face(g);
    locks(g, g.close ? 12 : 8);
    stone(g, WORN, 0.45);
    // hair down her back
    const N = g.close ? 24 : g.fine ? 14 : 5, w = g.fine ? 0.0135 : 0.04; // prettier-ignore
    for (let i = 0; i < N; i++) {
      const a = -1.45 + (2.9 * i) / (N - 1), c = sin(a), b = cos(a), d = sin(i * 2.4) * 0.018, W = 0.018 * sin(i * 1.7); // prettier-ignore
      g.tube([[c * 0.088, 0.02, -0.03 - b * 0.08, w * 0.9], [c * 0.1, -0.07, -0.03 - b * 0.09, w * 1.1], [c * 0.12, -0.2 + d, -0.03 - b * 0.1 + W * 0.4, w * 1.15], [c * 0.13 + W, -0.36, -0.01 - b * 0.11, w * 1.05], [c * 0.11 + d, -0.5, 0.0 - b * 0.12 - W, w * 0.9], [c * 0.08 + d + W, -0.6 - 0.05 * b + d, 0.0 - b * 0.12, w * 0.25]], g.fine ? 7 : 5, { smooth: g.fine ? 4 : 1 }); // prettier-ignore
    }
    if (g.fine) stone(g).at(0.095, 0.05, 0.02, 65, 1, (g) => { for (let i = 0; i < 5; i++) g.ball(0.02 * cos(i * 1.257), 0.02 * sin(i * 1.257), 0, 0.014, 0.014, 0.004, 10); g.ball(0, 0, 0.004, 0.008, 0.008, 0.006, 8); }); // prettier-ignore
  });
  return g;
}
