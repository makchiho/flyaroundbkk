// Distances to simple solids and how they melt together. Negative inside. Metres.
import { abs, hypot, max, min, sqrt } from './maths.js';
/** a stretched ball, with its axes along x, y, z */
export const ball = (x, y, z, cx, cy, cz, a, b, c) => {
  const X = (x - cx) / a,
    Y = (y - cy) / b,
    Z = (z - cz) / c,
    k = sqrt(X * X + Y * Y + Z * Z),
    q = sqrt((X / a) ** 2 + (Y / b) ** 2 + (Z / c) ** 2);
  return q < 1e-6 ? -min(a, b, c) : (k * (k - 1)) / q;
};
/** a round bar from a to b, thinner or thicker at the other end */
export const bar = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t;
};
/** the same with a flattened section: n is the thin way, k how much thinner */
export const blade = (x, y, z, ax, ay, az, bx, by, bz, ra, rb, nx, ny, nz, k) => {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = x - ax - dx * t,
    py = y - ay - dy * t,
    pz = z - az - dz * t,
    n = px * nx + py * ny + pz * nz,
    r = ra + (rb - ra) * t,
    s = hypot(px - nx * n, py - ny * n, pz - nz * n),
    m = n / k,
    l = hypot(s, m);
  if (l < 1e-7) return -r * k;
  return ((l - r) * l) / sqrt(s * s + (m * m) / (k * k));
};
export const brick = (x, y, z, cx, cy, cz, a, b, c, r) => {
  const X = abs(x - cx) - a + r,
    Y = abs(y - cy) - b + r,
    Z = abs(z - cz) - c + r;
  return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r;
};
/** together, with a fillet about k wide */
export const melt = (a, b, k) => {
  const h = k - abs(a - b);
  return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0);
};
/** a without b */
export const carve = (a, b, k) => {
  const h = k - abs(a + b);
  return (a > -b ? a : -b) + (h > 0 ? (h * h) / (4 * k) : 0);
};
/** where both are */
export const both = (a, b, k) => {
  const h = k - abs(a - b);
  return (a > b ? a : b) + (h > 0 ? (h * h) / (4 * k) : 0);
};
/** a spindle along the unit vector d, for muscles */
export const long = (x, y, z, c, d, l, r) => {
  const X = x - c[0],
    Y = y - c[1],
    Z = z - c[2],
    t = X * d[0] + Y * d[1] + Z * d[2],
    q = sqrt(max(X * X + Y * Y + Z * Z - t * t, 0)),
    k = hypot(t / l, q / r),
    g = hypot(t / (l * l), q / (r * r));
  return g < 1e-6 ? -r : (k * (k - 1)) / g;
};
/** a solid looked up on a grid that fills as it is asked: far quicker where the same places are asked again and again */
export function known(f, lo, hi, step) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / step) + 2),
    V = new Float32Array(n[0] * n[1] * n[2]).fill(NaN);
  const at = (i, j, k) => {
    const q = (i * n[1] + j) * n[2] + k,
      v = V[q];
    return v === v ? v : (V[q] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step));
  };
  return (x, y, z) => {
    const a = (x - lo[0]) / step,
      b = (y - lo[1]) / step,
      c = (z - lo[2]) / step,
      i = a | 0,
      j = b | 0,
      k = c | 0;
    if (a < 0 || b < 0 || c < 0 || i > n[0] - 2 || j > n[1] - 2 || k > n[2] - 2) return 1;
    const u = a - i,
      v = b - j,
      w = c - k,
      m = (p, q) => at(i + p, j + q, k) * (1 - w) + at(i + p, j + q, k + 1) * w;
    return (m(0, 0) * (1 - v) + m(0, 1) * v) * (1 - u) + (m(1, 0) * (1 - v) + m(1, 1) * v) * u;
  };
}
