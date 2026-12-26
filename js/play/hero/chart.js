// Lays surfaces out flat, for patterns that are drawn in metres.
import { PI, TAU, max } from './maths.js';
export const P3 = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
/** picks rows of w numbers out of a list */
export const pick = (A, w, from, T = A.constructor) => {
  const o = new T(from.length * w);
  for (let j = 0; j < from.length; j++) for (let k = 0; k < w; k++) o[j * w + k] = A[from[j] * w + k];
  return o;
};
/** Splits a sheet where its flat pattern is torn: region(p) -> number, flat(region, p) -> [u, v, girth]; u goes once round in TAU * girth */
export function chart(m, region, flat) {
  const n = m.P.length / 3,
    key = new Map(),
    from = [],
    uvs = [],
    I = [];
  for (let t = 0; t < m.I.length; t += 3) {
    const c = [m.I[t], m.I[t + 1], m.I[t + 2]],
      r = region([0, 1, 2].map((k) => (m.P[c[0] * 3 + k] + m.P[c[1] * 3 + k] + m.P[c[2] * 3 + k]) / 3)),
      f = c.map((i) => flat(r, P3(m.P, i))),
      hi = max(f[0][0], f[1][0], f[2][0]);
    c.forEach((i, e) => {
      const w = hi - f[e][0] > PI * f[e][2] ? 1 : 0,
        k = (r * 2 + w) * n + i;
      if (!key.has(k)) {
        key.set(k, from.length);
        from.push(i);
        uvs.push([f[e][0] + w * TAU * f[e][2], f[e][1], f[e][2]]);
      }
      I.push(key.get(k));
    });
  }
  return { P: pick(m.P, 3, from), N: pick(m.N, 3, from), I, bones: pick(m.bones, 4, from), shares: pick(m.shares, 4, from), hem: from.map((i) => m.hem?.[i] ?? 1), uvs, from1: from }; // prettier-ignore
}
