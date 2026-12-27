// The boardwalk: planks laid crosswise on two beams, a hand to half a metre over the forest floor, posts of round wood with a rail; and the platform at
// the water. And the feet of the great trees beside it.
import { COPY } from '../kit/mats.js';
import { noise } from '../erawan-falls/rock.js';
const { sin, cos, PI, hypot, max, min, round, floor } = Math;
const WOOD = 0x8a7258, DARK = 0x5f4c38; // prettier-ignore
const any = (n, k = 0) => { const x = sin(n * 71.3 + k * 39.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
/** Q: [x, z, height of the deck] every half metre or so; w: its breadth. rails: [[from, to, side]] in shares of its length; ground(x, z) */
export function boards(g, Q, w, ground, rails = []) {
  const n = Q.length - 1, S = Q.map((p, i) => { const a = Q[max(0, i - 1)], b = Q[min(n, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // prettier-ignore
  const on = (f, s, h = 0) => { const i = max(0, min(n - 1, floor(f))), t = f - i, m = (A, k) => A[i][k] + (A[i + 1][k] - A[i][k]) * t; return [m(Q, 0) + m(S, 0) * s, m(Q, 2) + h, m(Q, 1) + m(S, 1) * s]; }; // prettier-ignore
  const long = Q.slice(1).reduce((s, p, i) => s + hypot(p[0] - Q[i][0], p[1] - Q[i][1]), 0), half = w / 2; // prettier-ignore
  if (g.level) {
    const m = round(long / (g.close ? 0.165 : 0.33));
    for (let i = 0; i < m; i++) {
      const a = (n * (i + 0.04)) / m, b = (n * (i + 0.95)) / m, l = half + 0.05 * (any(i) - 0.5), r = half + 0.05 * (any(i, 1) - 0.5), h = 0.008 * (any(i, 2) - 0.5), t = 0.045; // prettier-ignore
      // the feet of many have worn them pale in the middle, green sits at their ends
      g.ink('teak', [0x8e775c, 0x846c52, 0x988368, 0x7c674e][floor(any(i, 3) * 4)], { age: 0.55 + 0.3 * any(i, 4), q: 1 });
      const A = on(a, -l, h), B = on(a, r, h), C = on(b, r, h), D = on(b, -l, h), low = (p) => [p[0], p[1] - t, p[2]]; // prettier-ignore
      g.quad(A, B, C, D).quad(low(B), B, A, low(A)).quad(low(D), D, C, low(C)).quad(low(A), A, D, low(D)).quad(low(C), C, B, low(B)); // prettier-ignore
    }
  } else {
    g.ink('teak', WOOD, { age: 0.7, q: 1 }).sheet((u, v) => on(u * n, (v - 0.5) * w), round(long / 2.5), 2);
  }
  g.ink('teak', DARK, { age: 0.8 });
  const steps = round(long / 2.4);
  for (let i = 0; i < steps; i++) {
    const a = (n * i) / steps, b = (n * (i + 1)) / steps; // prettier-ignore
    for (const s of [-1, 1]) {
      const p = on(a, s * (half - 0.18), -0.14), q = on(b, s * (half - 0.18), -0.14), y = ground(p[0], p[2]); // prettier-ignore
      g.beam(p, q, 0.1, 0.17);
      if (p[1] - y > 0.05) g.beam([p[0], y - 0.4, p[2]], [p[0], p[1], p[2]], 0.13, 0.13);
    }
  }
  if (!g.level) return on;
  for (const [f0, f1, s] of rails) {
    const m = max(1, round(((f1 - f0) * long) / 2.1)), at = (i, h) => on(n * (f0 + ((f1 - f0) * i) / m), s * (half + 0.02), h); // prettier-ignore
    for (let i = 0; i <= m; i++) {
      const p = at(i, -0.35), q = at(i, 0.98); // prettier-ignore
      g.ink('bark', 0x77634c, { age: 0.55 }).tube([[...p, 0.062], [q[0], q[1] + 0.05, q[2], 0.056]], g.sides(9, 5)); // prettier-ignore
      if (i === m) continue;
      for (const [h, r] of [[0.92, 0.042], [0.5, 0.032]]) { const a = at(i, h), b = at(i + 1, h); g.tube([[...a, r], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.012, (a[2] + b[2]) / 2, r * 0.94], [...b, r]], g.sides(8, 4)); } // prettier-ignore
    }
  }
  return on;
}
/** the foot of a giant: wings of wood that run out from the trunk into the ground. r: the trunk, high: where the wings begin */
export function wings(g, r, high, seed = 1, n = 6) {
  g.ink('mud', 0x9d9482, { age: 0.5 });
  // and the trunk itself as far as the first boughs: the flat picture that stands in for a tree further off leans back when seen from below, and its foot is lost
  g.tube([[0, 1.5, 0, r * 0.56], [0, 8, 0, r * 0.51], [0, 15, 0, r * 0.46]], g.sides(14, 7)); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.7 * (any(seed, i) - 0.5)) / n) * 2 * PI, far = r * (2.6 + 2.4 * any(seed, i + 9)), top = high * (0.6 + 0.5 * any(seed, i + 20)), bend = 0.5 * (any(seed, i + 31) - 0.5); // prettier-ignore
    const K = g.level ? 9 : 4;
    // a blade: thin at its back, thick at the ground, its crest a falling curve
    for (const s of [-1, 1])
      g.sheet((u, v) => {
        const d = r * 0.55 + (far - r * 0.55) * u, crest = top * (1 - u) ** 2.1 + 0.05, y = -0.45 + (crest + 0.45) * v, A = a + bend * u * u; // prettier-ignore
        const thick = (0.055 + 0.13 * (1 - v) ** 2 + 0.12 * (1 - u) ** 3) * (1 - 0.55 * u ** 3) * (v > 0.98 ? 0.25 : 1) * (0.85 + 0.4 * noise(u * 5 + seed, v * 3 + i)), t = s * thick * r * 1.5; // prettier-ignore
        return [sin(A) * d + cos(A) * t, y, cos(A) * d - sin(A) * t];
      }, K, g.level ? 5 : 2, { ao: (_, v) => 0.5 + 0.5 * v, E: false }); // prettier-ignore
  }
}
/** a fern: fronds that arch over, with leaflets to both sides that grow shorter towards the tip */
export function fern(g) {
  const n = g.close ? 11 : g.fine ? 8 : 4, m = g.close ? 11 : g.fine ? 6 : 0; // prettier-ignore
  g.solid(false).ink('plain', COPY, { glow: 0.3 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, k = 0.75 + 0.35 * ((i * 0.618) % 1), c = [sin(a), cos(a)], o = [cos(a), -sin(a)], low = 0.6 + 0.5 * ((i * 0.37) % 1); // prettier-ignore
    const at = (t, s = 0, dy = 0) => { const r = (0.05 + 0.62 * t) * k, h = (0.5 * sin(t * 2.25) * low + 0.06 * (1 - t)) * k + dy; return [c[0] * r + o[0] * s, h, c[1] * r + o[1] * s]; }; // prettier-ignore
    if (!m) { g.quad(at(0.1, -0.02), at(0.5, -0.09), at(0.55, 0.09), at(0.1, 0.02), { E: false }).tri(at(0.5, -0.09), at(1), at(0.55, 0.09)); continue; } // prettier-ignore
    for (let j = 0; j < m; j++) {
      const t = 0.12 + (0.86 * j) / m, w = 0.17 * k * sin(min(1, (1 - t) * 1.35 + 0.12) * 1.9), d = 0.5 / m; // prettier-ignore
      for (const s of [-1, 1]) { const A = at(t), B = at(t + d * 0.9, s * w, -0.022), C = at(t + d); s < 0 ? g.tri(A, B, C) : g.tri(A, C, B); } // prettier-ignore
    }
  }
}
/** a handful of fallen leaves; what they are coloured with */
export const LEAF = [0x7a5530, 0x9a7038, 0x6a4a2c, 0xb08a3c, 0x8a5a34];
export function leaves(g) {
  g.solid(false).ink('plain', COPY, { glow: 0.2 });
  const n = g.fine ? 9 : 4, q = g.fine ? 1 : 1.7; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = 0.62 * Math.sqrt((i + 0.5) / n), w = 0.032 * q, l = (0.06 + 0.02 * (i % 3)) * q; // prettier-ignore
    g.at(sin(a) * d, 0.004 * (i % 4), cos(a) * d, i * 77, 1, (g) => g.quad([0, 0, l], [w, 0.012, 0], [0, 0.003, -l], [-w, 0.016, 0], { E: false })); // prettier-ignore
  }
}
