// The way up from the end of the road to the rails: [E - E0, N0 - N, height over the terrace], as the place counts. On the land as it lies,
// only evened out.
const KNOTS = [[203, -189, -16.2], [193, -170, -16.1], [183, -153, -15], [166, -113, -13.1], [148, -78, -13], [126, -48, -14.4], [96, -26, -14.4], [66, -16, -11.6], [36, -8, -7.2], [18, -3, -3.4], [6, 0, -0.2], [0, 0, 0]]; // prettier-ignore
export const STEP = 2;
/** a point every two metres: [x, z, y, heading in x, heading in z] */
export const WAY = [];
{
  const at = (i) => KNOTS[Math.max(0, Math.min(KNOTS.length - 1, i))];
  let left = 0,
    last = null;
  for (let i = 0; i < KNOTS.length - 1; i++)
    for (let k = 0; k < 40; k++) {
      const t = k / 40,
        [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        p = [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); // prettier-ignore
      if (last) {
        const l = Math.hypot(p[0] - last[0], p[1] - last[1]);
        left += l;
        if (left >= STEP || !WAY.length) {
          left = 0;
          WAY.push([...p, (p[0] - last[0]) / l, (p[1] - last[1]) / l]);
        }
      }
      last = p;
    }
}
/** the outline of the way from point a to point b, w metres to either side */
export const strip = (a, b, w) => {
  const L = WAY.slice(a, b + 1),
    side = (s) => L.map(([x, z, , u, v], i) => ((e) => [x - v * e, z + u * e])(s * w * (0.9 + 0.2 * (((a + i) * 0.37) % 1))));
  return [...side(1), ...side(-1).reverse()];
};
