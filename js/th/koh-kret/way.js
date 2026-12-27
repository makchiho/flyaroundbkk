// The way along the bank and through the village of Ko Kret, from the leaning stupa (s = 0) to the kiln. It follows the path round the island of the
// open map data. Country metres here, metres of the place (x east, z south) in WAY: [x, z, heading in x, heading in z], one every two metres.
export const E0 = -4446,
  N0 = 18656;
export const KNOTS = [[-4453, 18646], [-4456, 18622], [-4456, 18606], [-4455.5, 18588], [-4453.8, 18568], [-4452.6, 18548], [-4453.6, 18528], [-4455, 18514], [-4452, 18490], [-4449.6, 18470], [-4450.5, 18460], [-4457, 18457], [-4480, 18450.3], [-4499, 18443.8], [-4516, 18441.2], [-4525, 18433.5], [-4544, 18429], [-4560.5, 18420], [-4574, 18417.6], [-4590, 18412], [-4598, 18397], [-4596, 18368], [-4588, 18294], [-4583, 18240], [-4581, 18198]]; // prettier-ignore
const pts = KNOTS.map(([e, n]) => [e - E0, N0 - n]);
const knot = (i) => {
  const n = pts.length;
  if (i < 0) return pts[0].map((v, k) => 2 * v - pts[1][k]);
  if (i >= n) return pts[n - 1].map((v, k) => 2 * v - pts[n - 2][k]);
  return pts[i];
};
const fine = [];
for (let i = 0; i < pts.length - 1; i++) {
  // through the points with a pull that belongs to the length of each piece, so that long and short ones meet without a loop
  const [a, b, c, d] = [knot(i - 1), knot(i), knot(i + 1), knot(i + 2)],
    l = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]),
    [u, v, w] = [l(a, b), l(b, c), l(c, d)],
    [m, o] = [0, 1].map((k) => [(((b[k] - a[k]) / u) * v + ((c[k] - b[k]) / v) * u) / (u + v), (((c[k] - b[k]) / v) * w + ((d[k] - c[k]) / w) * v) / (v + w)]); // prettier-ignore
  for (let k = 0; k < 60; k++) {
    const t = k / 60,
      h = (n) => {
        const [p, q] = n ? o : m;
        return (
          (2 * t ** 3 - 3 * t * t + 1) * b[n] +
          (t ** 3 - 2 * t * t + t) * v * p +
          (3 * t * t - 2 * t ** 3) * c[n] +
          (t ** 3 - t * t) * v * q
        );
      };
    fine.push([h(0), h(1)]);
  }
}
fine.push(pts.at(-1));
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
export const YARD = [-4592 - E0, N0 - 18190];
export const HIGH = 0.07; // the path over the ground
