// What stands over the ground of a place, as a map seen from above: for each spot how high the topmost thing over it is, and how much open sky
// there is round there. With it the shader knows by itself what lies under a roof, under eaves or a stilt house, and how deep inside: dimmer,
// lit by what the floor throws back instead of by the sky, dry in the rain and free of moss. Pure sums, for the smith.
const { min, max, ceil, floor, round } = Math;
const half = new Uint32Array(1),
  asFloat = new Float32Array(half.buffer);
/** a number in 16 bits, as graphics cards take it */
export function toHalf(x) {
  asFloat[0] = x;
  const b = half[0], s = (b >>> 16) & 0x8000, e = ((b >>> 23) & 255) - 112; // prettier-ignore
  return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | (e << 10) | ((b >>> 13) & 0x3ff);
}
const fromHalf = (h) => {
  const e = (h >> 10) & 31;
  return e ? (h & 0x8000 ? -1 : 1) * (1 + (h & 0x3ff) / 1024) * 2 ** (e - 15) : 0;
};
/** is there a roof over a point, with little sky round it? c: what coverOf() gave, or null */
export function roofed(c, x, y, z) {
  if (!c) return false;
  const i = floor((x - c.at[0]) * c.at[2] * c.w), j = floor((z - c.at[1]) * c.at[3] * c.h), k = (j * c.w + i) * 2; // prettier-ignore
  return i >= 0 && j >= 0 && i < c.w && j < c.h && fromHalf(c.sky[k]) > y + 0.3 && fromHalf(c.sky[k + 1]) < 0.35;
}
/** P: corners xyz, I: three to a triangle; ground(x, z). -> { at: [x0, z0, 1 / width, 1 / depth], w, h, sky: Uint16Array of pairs }, or null when nothing covers anything. bare: stretches of I that shelter nobody */
export function coverOf(P, I, ground, { most = 384, fine = 0.5, tall = 2, bare = [] } = {}) {
  // only what rises over a person's head counts; courts and lawns would make the map needlessly wide
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; // prettier-ignore
  const high = new Uint8Array(P.length / 3),
    solid = new Uint8Array(high.length);
  for (const [a, b] of bare) for (let i = a; i < b; i++) solid[I[i]] = 1;
  for (let i = 0; i < high.length; i++) {
    const x = P[i * 3], z = P[i * 3 + 2]; // prettier-ignore
    if (solid[i] || P[i * 3 + 1] - ground(x, z) < tall) continue;
    high[i] = 1;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  if (x0 > x1) return null;
  const edge = 4;
  ((x0 -= edge), (z0 -= edge), (x1 += edge), (z1 += edge));
  const step = max(fine, (x1 - x0) / most, (z1 - z0) / most), w = ceil((x1 - x0) / step), h = ceil((z1 - z0) / step), top = new Float32Array(w * h).fill(-1e4); // prettier-ignore
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2]; // prettier-ignore
    if (!(high[a] | high[b] | high[c])) continue;
    const ax = (P[a * 3] - x0) / step - 0.5,
      az = (P[a * 3 + 2] - z0) / step - 0.5,
      bx = (P[b * 3] - x0) / step - 0.5,
      bz = (P[b * 3 + 2] - z0) / step - 0.5,
      cx = (P[c * 3] - x0) / step - 0.5,
      cz = (P[c * 3 + 2] - z0) / step - 0.5, // prettier-ignore
      d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (d > -1e-3 && d < 1e-3) continue; // stands upright
    const e = 0.02;
    for (let j = max(0, ceil(min(az, bz, cz) - e)); j <= min(h - 1, floor(max(az, bz, cz) + e)); j++)
      for (let k = max(0, ceil(min(ax, bx, cx) - e)); k <= min(w - 1, floor(max(ax, bx, cx) + e)); k++) {
        const u = ((k - ax) * (cz - az) - (cx - ax) * (j - az)) / d, v = ((bx - ax) * (j - az) - (k - ax) * (bz - az)) / d; // prettier-ignore
        if (u < -e || v < -e || u + v > 1 + e) continue;
        const y = P[a * 3 + 1] * (1 - u - v) + P[b * 3 + 1] * u + P[c * 3 + 1] * v;
        if (y > top[j * w + k]) top[j * w + k] = y;
      }
  }
  // the share of open sky within some three metres
  const open = new Float32Array(w * h);
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i++) {
      const y = ground(x0 + (k + 0.5) * step, z0 + (j + 0.5) * step);
      top[i] = max(top[i], y);
      open[i] = top[i] - y < tall ? 1 : 0;
    }
  const r = max(1, round(1.9 / step)), line = new Float32Array(max(w, h)); // prettier-ignore
  const blur = (n, m, at) => {
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += open[at(max(0, min(n - 1, k)), j)];
      for (let k = 0; k < n; k++) {
        line[k] = s / (2 * r + 1);
        s += open[at(min(n - 1, k + r + 1), j)] - open[at(max(0, k - r), j)];
      }
      for (let k = 0; k < n; k++) open[at(k, j)] = line[k];
    }
  };
  for (let i = 0; i < 2; i++) (blur(w, h, (k, j) => j * w + k), blur(h, w, (k, j) => k * w + j));
  const sky = new Uint16Array(w * h * 2);
  for (let i = 0; i < w * h; i++) ((sky[i * 2] = toHalf(top[i])), (sky[i * 2 + 1] = toHalf(open[i])));
  return { at: [x0, z0, 1 / (w * step), 1 / (h * step)], w, h, sky };
}
