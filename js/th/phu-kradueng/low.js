// What grows low on the plateau: tussocks of dry grass and small bushes; and the path that many feet have worn along the rim.
import { hash } from '../../land/noise.js';
const { sin, cos } = Math;
/** metres from the edge to the middle of the path, at s metres along the rim */
export const PATH = (s) => 24.5 + 2.6 * sin(s / 19) + 1.4 * sin(s / 7.3 + 1);
/** a tussock some 80 cm high: blades that lean outwards and hang over, a few with ears */
export function tussock(g, seed = 0) {
  // blades are made of cloth, for the sun shines through them and the wind moves their tips
  const n = g.close ? 130 : g.fine ? 84 : 20, w = g.close ? 0.0035 : g.fine ? 0.0052 : 0.016; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, o = 0.16 * Math.sqrt((i + 0.5) / n), h = 0.3 + 0.6 * hash(i, 5 + seed), lean = 0.12 + 0.75 * hash(i, 6 + seed) * (o / 0.16), c = cos(a), s = sin(a); // prettier-ignore
    g.ink('cloth', [0xb8a470, 0xc8b67e, 0x9c9458, 0x7f8446, 0xb0925a][i % 5]);
    const P = (t, side) => [c * (o + lean * t * t) - s * w * side * (1 - 0.9 * t), h * (t - 0.3 * t * t * t), s * (o + lean * t * t) + c * w * side * (1 - 0.9 * t)]; // prettier-ignore
    const L = g.fine ? [0, 0.6, 1] : [0, 1];
    for (let k = 0; k + 1 < L.length; k++) {
      const A = P(L[k], -1), B = P(L[k], 1), C = P(L[k + 1], 1), D = P(L[k + 1], -1); // prettier-ignore
      const p = 0.12 * L[k] ** 2, q = 0.12 * L[k + 1] ** 2; // prettier-ignore
      // the last piece of a blade is a point: a tenth of so little is not seen from any distance
      const last = k + 2 === L.length, E = P(1, 0); // prettier-ignore
      if (last) g.tri(A, B, E, { p: [p, p, q] }).tri(E, B, A, { p: [q, p, p] });
      else g.tri(A, B, C, { p: [p, p, q] }).tri(A, C, D, { p: [p, q, q] }).tri(C, B, A, { p: [q, p, p] }).tri(D, C, A, { p: [q, q, p] }); // prettier-ignore
    }
  }
}
/** a bush to the knee: many thin stems from one root, small leaves, some of them red with the dry months */
export function bush(g) {
  const stems = g.fine ? 13 : 7, each = g.close ? 22 : g.fine ? 13 : 7, l = g.close ? 0.05 : g.fine ? 0.068 : 0.13; // prettier-ignore
  for (let i = 0; i < stems; i++) {
    const a = i * 2.39996, out = 0.16 + 0.4 * Math.sqrt((i + 0.5) / stems), h = 0.78 - 0.55 * out + 0.2 * hash(i, 7), c = cos(a), s = sin(a); // prettier-ignore
    const at = (t) => [c * out * t ** 1.3, h * t, s * out * t ** 1.3];
    if (g.fine) g.ink('bark', 0x5c4634, { q: 1 }).tube([[...at(0), 0.013], [...at(0.5), 0.009], [...at(1), 0.004]], 3); // prettier-ignore
    for (let k = 0; k < each; k++) {
      const t = 0.3 + (0.7 * (k + 0.5)) / each, p = at(t), b = k * 2.39996 + i, e = 0.2 + 0.7 * hash(i * 31 + k, 8), r = 0.02 + 0.07 * hash(i * 31 + k, 9); // prettier-ignore
      const d = [cos(b) * cos(e), sin(e), sin(b) * cos(e)], q = [-sin(b) * l * 0.36, 0, cos(b) * l * 0.36]; // prettier-ignore
      const A = p.map((v, m) => v + d[m] * r), B = A.map((v, m) => v + d[m] * l * 0.5 + q[m]), C = A.map((v, m) => v + d[m] * l), D = A.map((v, m) => v + d[m] * l * 0.5 - q[m]); // prettier-ignore
      g.ink('cloth', [0x5a6a30, 0x6c7838, 0x4c5c2a, 0x7e7c3c, 0x8c5a34][hash(i * 31 + k, 10) > 0.9 ? 4 : (i + k) % 4]);
      g.tri(A, B, C).tri(A, C, D).tri(C, B, A).tri(D, C, A);
    }
  }
}
