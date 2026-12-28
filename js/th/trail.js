// Paths up a hill, over the ground on both sides of them.
const { hypot, max, min, round } = Math;
/** a line [[x, z], ...] in steps of about `every` metres */
export const even = (L, every) => {
  const o = [];
  L.forEach((a, i) => {
    const b = L[i + 1];
    if (!b) return void o.push(a);
    const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / every));
    for (let k = 0; k < n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return o;
};
/** the same with heights: over the ground on both sides of the way, w metres from its middle, and without leaps */
export const lay = (P, L, w, every) => {
  const Q = even(L, every),
    high = Q.map(([x, z], i) => {
      const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (-(b[1] - a[1]) / l) * w, v = ((b[0] - a[0]) / l) * w; // prettier-ignore
      return max(P.ground(x, z), P.ground(x + u, z + v), P.ground(x - u, z - v)) + 0.1;
    });
  return Q.map(([x, z], i) => [x, max(high[i], ((high[i - 1] ?? high[i]) + high[i] + (high[i + 1] ?? high[i])) / 3), z]);
};
