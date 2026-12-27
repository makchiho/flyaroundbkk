// The way of the raised path through the gardens: from the street (s = 0) to the yard of the old woman. Points in metres of the place, one every
// two metres: [x, z, heading in x, heading in z].
const KNOTS = [[138.5, 41.5], [120, 36], [85, 28], [62, -10], [36, -34], [8, -15], [-10, 20], [-42, 36], [-72, 15], [-84, -25], [-110, -50], [-142, -42], [-162, -28]]; // prettier-ignore
const knot = (i) => {
  const n = KNOTS.length;
  if (i < 0) return KNOTS[0].map((v, k) => 2 * v - KNOTS[1][k]);
  if (i >= n) return KNOTS[n - 1].map((v, k) => 2 * v - KNOTS[n - 2][k]);
  return KNOTS[i];
};
const fine = [];
for (let i = 0; i < KNOTS.length - 1; i++)
  for (let k = 0; k < 40; k++) {
    const t = k / 40,
      [a, b, c, d] = [knot(i - 1), knot(i), knot(i + 1), knot(i + 2)];
    fine.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); // prettier-ignore
  }
fine.push(KNOTS[KNOTS.length - 1]);
export const STEP = 2;
export const WAY = [];
{
  let left = 0;
  for (let i = 1; i < fine.length; i++) {
    const [a, b] = [fine[i - 1], fine[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    while (left <= l) {
      WAY.push([a[0] + u * left, a[1] + v * left, u, v]);
      left += STEP;
    }
    left -= l;
  }
}
export const LONG = (WAY.length - 1) * STEP;
/** a point beside the way: s metres along it, off metres to its right (-: left) */
export const beside = (s, off = 0) => {
  const i = Math.max(0, Math.min(WAY.length - 1, s / STEP)),
    p = WAY[Math.floor(i)],
    q = WAY[Math.min(WAY.length - 1, Math.floor(i) + 1)],
    k = i - Math.floor(i),
    [x, z, u, v] = p.map((w, n) => w + (q[n] - w) * k);
  return [x - v * off, z + u * off];
};
/** degrees that turn +z into the direction of the way at s */
export const heading = (s) => {
  const [, , u, v] = WAY[Math.max(0, Math.min(WAY.length - 1, Math.round(s / STEP)))];
  return (Math.atan2(u, v) * 180) / Math.PI;
};
/** outline of a strip beside it, from a to b metres along, between two distances */
export const strip = (a, b, from, to, every = 4) => {
  const n = Math.max(1, Math.round((b - a) / every)),
    S = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n),
    r = (p) => p.map((v) => Math.round(v * 100) / 100);
  return [...S.map((s) => r(beside(s, from))), ...S.reverse().map((s) => r(beside(s, to)))];
};
export const HIGH = 1.15; // of the path over the gardens
/** its height at s: up from the street, down into the yard */
export const rise = (s) => HIGH * Math.min(1, Math.max(0.02, s / 10), Math.max(0.02, (LONG - s) / 9));
// the ditch of the gardens on its left, in pieces: [from, to]; planks cross where it breaks off
export const DITCH = Array.from({ length: Math.floor((LONG - 44) / 26) }, (_, i) => [24 + i * 26, 24 + i * 26 + 23]);
// The old ground of Bangkok is flat and cannot be dug: the water stands a hand above it, between low banks
export const WATER = 0.07;
export const YARD = [-176, -20];
