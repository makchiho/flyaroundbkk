// Ornament and the slender four-sided body of the relic towers of the Mekong, for Phra That Phanom and Wat Nong Wang.
import { chattra } from '../kit/chedi.js';
import { square, indented } from '../kit/outline.js';
const { min, max, sin, cos, PI, floor } = Math;
export const WHITE = 0xf5f0e4;
export const white = (g, o) => g.ink('wash', WHITE, { age: 0.14, glow: 1, ...o });
export const gold = (g, o) => g.ink('gold', undefined, { age: 0.12, glow: 1, ...o });
/** heights of the body: foot of its cushions, foot of the body, foot of the golden head, tip of the spire (the parasol stands 3 m higher) */
export const Y3 = 17.6, Y4 = 20.4, Y5 = 43.4, TOP = 53.6; // prettier-ignore
// an arch of flames w wide and h high at y: a leaf-shaped field with tongues along its edge
export function flames(g, w, h, y) {
  const E = (k, t = 1) => [(w / 2) * t * (1 - k) ** 0.62 * (1 + 0.25 * sin(k * PI)), y + h * k]; // prettier-ignore
  const n = g.sides(9, 4), R = Array.from({ length: n + 1 }, (_, i) => E(i / n)); // prettier-ignore
  g.ink('kanok', undefined, { age: 0.1, glow: 1 });
  const out = [...R, ...R.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
  g.plate(out, 0.16, 0.18);
  if (!g.fine) return;
  gold(g);
  g.both((g) =>
    g.tube(
      R.map(([x, y]) => [x, y, 0.28, 0.045 * h ** 0.5]),
      5,
    ),
  );
  for (let i = 0; i < n; i++) g.both((g) => { const [x, v] = E((i + 0.4) / n), [p, q] = E((i + 0.9) / n), s = h * 0.13, a = Math.atan2(q - v, p - x); g.tube([[x, v, 0.24, s * 0.26], [x + s * 0.5 * sin(a), v - s * 0.5 * cos(a), 0.24, s * 0.22], [x + s * 0.8 * sin(a) + s * 0.3 * cos(a), v - s * 0.8 * cos(a) + s * 0.55 * sin(a), 0.24, s * 0.1], [x + s * 0.7 * sin(a) + s * 0.8 * cos(a), v - s * 0.7 * cos(a) + s * 1.15 * sin(a), 0.24, 0]], 4, { flat: 0.7 }); }); // prettier-ignore
  g.tube(
    [
      [0, y + h * 0.95, 0.24, h * 0.05],
      [0, y + h * 1.18, 0.24, 0],
    ],
    5,
  );
}
// the line of the body: [half width, share of its height]
const LINE = [[2.9, 0], [3.4, 0.02], [3.84, 0.05], [3.95, 0.085], [3.72, 0.14], [3.3, 0.2], [2.98, 0.27], [2.66, 0.37], [2.38, 0.5], [2.12, 0.65], [1.88, 0.8], [1.66, 0.92], [1.42, 1]]; // prettier-ignore
const wide = (k) => { for (let i = 0; i + 1 < LINE.length; i++) if (k <= LINE[i + 1][1]) return LINE[i][0] + ((LINE[i + 1][0] - LINE[i][0]) * (k - LINE[i][1])) / (LINE[i + 1][1] - LINE[i][1]); return 1.42; }; // prettier-ignore
export function* body(g) {
  const L = Y5 - Y4; // prettier-ignore
  // cushions of lotus between the boxes and the body
  white(g).push().move(0, Y3, 0).courses(indented(8.2, 2, 0.06), [[0.25, 0], [0.25, 0.25], [0, 0.45], [-0.3, 0.9, 0.8], [-0.3, 1.05], [-0.1, 1.2], [-0.1, 1.35], [-0.55, 1.5], [-0.7, 1.9, 0.8], [-0.7, 2.05], [-0.42, 2.3], [-0.42, 2.5], [-0.9, 2.8]]).pop(); // prettier-ignore
  if (g.level) for (const [y, w, u] of [[Y3 + 0.45, 4.08, 0.5], [Y3 + 1.5, 3.55, 0.45], [Y4 - 0.3, 3.68, 0.44]]) g.ring(4, (g) => petals(g, y, w, u)); // prettier-ignore
  yield;
  white(g, { age: 0.1 }).push().move(0, Y4, 0).loft(LINE.map(([a, k]) => [a, k * L]), indented(2, 2, 0.07)).pop(); // prettier-ignore
  if (g.level) {
    for (let r = 0; r < 4; r++) {
      g.push().move(0, Y4, 0).turn(r * 90);
      climber(g, L);
      g.pop();
      yield;
    }
  } else g.ring(4, (g) => { g.ink('kanok', undefined, { glow: 1 }); for (const [p, q] of [[0.03, 0.5], [0.5, 0.97]]) { const W = (k) => wide(k) * 0.3 * (1 - k * 0.45); g.quad([-W(p), Y4 + p * L, wide(p) + 0.05], [W(p), Y4 + p * L, wide(p) + 0.05], [W(q), Y4 + q * L, wide(q) + 0.05], [-W(q), Y4 + q * L, wide(q) + 0.05]); } }); // prettier-ignore
  // the golden head: a lotus, a small gourd of its own, the spire
  const y = Y5, s = TOP - Y5; // prettier-ignore
  gold(g).push().move(0, y, 0).courses(square(2.9), [[0.05, 0], [0.32, 0.18], [0.32, 0.4], [0.05, 0.6], [-0.2, 0.95, 0.8], [-0.2, 1.1], [0.06, 1.35], [0.06, 1.55], [-0.4, 1.75]]).pop(); // prettier-ignore
  g.push().move(0, y + 1.75, 0).loft([[0.8, 0], [1.0, 0.25], [1.03, 0.6], [0.88, 1.1], [0.72, 1.8], [0.6, 2.7], [0.46, 3.7], [0.36, 4.4], [0.44, 4.55], [0.44, 4.7], [0.28, 4.95], [0.32, 5.2], [0.24, 5.9], [0.13, 7], [0.06, 8], [0.03, s - 1.75]], indented(2, 1, 0.12)).pop(); // prettier-ignore
  if (g.fine) g.ring(4, (g) => (petals(g, y + 0.95, 1.22, 0.24), petals(g, y + 1.9, 0.95, 0.22)));
  // the parasol of seven tiers
  g.at(0, TOP - 2.6, 0, 0, 1, (g) => chattra(g, 0.86, 5.6, 7));
}
// a row of upright gilt petals along a side w from the middle, u wide each
export function petals(g, y, w, u, up = 1) {
  g.ink('petal', undefined, { age: 0.1, glow: 1 });
  const n = max(3, floor((2 * w * 0.9) / u)), e = (2 * w * 0.9) / n; // prettier-ignore
  if (!g.fine) return g;
  for (let i = 0; i < n; i++) g.at(-w * 0.9 + (i + 0.5) * e, y, w, 0, 1, (g) => (g.close ? g.plate([[-e * 0.46, 0], [e * 0.46, 0], [e * 0.44, e * 0.5], [e * 0.2, e * 0.95], [0, e * 1.2], [-e * 0.2, e * 0.95], [-e * 0.44, e * 0.5]], 0.09, 0.06) : g.quad([-e * 0.46, 0, 0.05], [e * 0.46, 0, 0.05], [e * 0.08, e * 1.15, 0.1], [-e * 0.08, e * 1.15, 0.1], { E: false }))); // prettier-ignore
  return g;
}
// the plant of gold that climbs a face: a vase, leaves in pairs that grow smaller, a flower between each pair, and a line along the edges
function climber(g, L) {
  const at = (x, k, out = 0.05) => [x, k * L, wide(min(1, k)) * 1.005 + out]; // prettier-ignore
  g.ink('kanok', undefined, { age: 0.08, glow: 1 });
  const strip = (x0, x1, n, off) => { for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, a = wide(p), b = wide(q); g.quad(at(x0 * a, p, off), at(x1 * a, p, off), at(x1 * b, q, off), at(x0 * b, q, off), { E: false }); } }; // prettier-ignore
  const n = g.sides(26, 13); // prettier-ignore
  strip(0.72, 0.83, n, 0.03);
  strip(-0.83, -0.72, n, 0.03);
  if (!g.fine) return strip(-0.2, 0.2, n, 0.03);
  gold(g);
  const leaf = (x, k, s, a, w = 0.3) => {
    // a leaf that curls outwards: from x, k along the angle a (0 up, 90 right)
    const c = (a * PI) / 180, P = [], m = g.close ? 7 : 4, y = k * L; // prettier-ignore
    for (let i = 0; i <= m; i++) { const t = i / m, b = c + t * t * 1.5 * Math.sign(a || 1) * (a ? 1 : 0), X = x + s * (sin(c) * t * 0.9 + sin(b) * t * 0.25), Y = y + s * (cos(c) * t * 0.9 + cos(b) * t * 0.25), K = Y / L; P.push([X, Y, wide(max(0, min(1, K))) + 0.05, s * w * sin(PI * min(1, 0.12 + t * 0.88)) ** 0.8 * (1 - t * 0.35)]); } // prettier-ignore
    P[m][3] = 0;
    g.tube(P, g.close ? 7 : 5, { flat: 0.28, up: [0, 0, 1], caps: false });
  };
  // the vase
  const v = wide(0.06); // prettier-ignore
  leaf(0, 0.012, v * 0.5, 0, 0.5);
  for (const a of [38, 70, 100]) (leaf(0, 0.03, v * 0.62, a, 0.24), leaf(0, 0.03, v * 0.62, -a, 0.24));
  const m = 13; // prettier-ignore
  for (let i = 0; i < m; i++) {
    const k = 0.085 + 0.88 * (1 - (1 - i / m) ** 1.12), s = wide(k) * 0.46 * (1 - 0.25 * (i / m)); // prettier-ignore
    leaf(0, k, s * 1.05, 0, 0.3);
    for (const a of [46, 82]) (leaf(0, k, s, a), leaf(0, k, s, -a));
    if (g.close) (leaf(0, k + 0.012, s * 0.62, 24, 0.22), leaf(0, k + 0.012, s * 0.62, -24, 0.22));
    // buds beside it, half way to the edge
    for (const q of [-1, 1]) leaf(q * wide(k) * 0.6, k + 0.012, s * 0.42, 0, 0.42);
  }
}
