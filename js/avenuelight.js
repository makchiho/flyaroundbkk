// What the avenues shed on the town at night, seen from above: colour, and how high the lamps hang (js/lightmap.js). Pure sums, for the
// worker that does it for all of Bangkok (js/static.js) and for the towns of the country round the eye (js/townlight.js).
export const CELL = 24; // metres to a dot: light reaches some fifty metres to either side, so it lies on the first row of houses and fades in the second
const LAMP = [
    [1, 0.58, 0.24],
    [1, 0.7, 0.4],
    [1, 0.84, 0.62],
    [0.92, 0.95, 1],
  ],
  SHOPS = [
    [1, 0.8, 0.55],
    [0.8, 0.95, 1],
    [1, 0.45, 0.6],
    [1, 0.6, 0.25],
    [0.55, 0.8, 1],
  ],
  POWER = [0.75, 1, 0.8, 0.6],
  hash = (n) => ((n = Math.sin(n) * 43758.5453), n - Math.floor(n));
/** Adds one road. map: { x, y: its north-west corner, w, h: dots, rgba }; L: a road, whose 0, 0 lies at ox, oy */
export function shed({ x, y, w, h, rgba }, L, ox = 0, oy = 0) {
  const n = L.x.length,
    c = LAMP[Math.floor(hash(Math.round((ox + L.x[0]) / 900) * 12.9 + Math.round((oy + L.y[0]) / 900) * 78.2) * 3.99)],
    power = POWER[L.c] * (0.55 + L.w / 24);
  let next = 6,
    d = 0;
  for (let i = 1; i < n; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      l = Math.hypot(dx, dy);
    for (; next < d + l; next += 12) {
      const t = (next - d) / l,
        px = ox + L.x[i - 1] + dx * t,
        py = oy + L.y[i - 1] + dy * t,
        up = L.h ? Math.max(0, L.h[i - 1] + (L.h[i] - L.h[i - 1]) * t) : 0,
        bed = L.g ? L.g[i - 1] + (L.g[i] - L.g[i - 1]) * t : 0,
        u = (px - x) / CELL - 0.5,
        v = (y - py) / CELL - 0.5;
      if (u < 3 || v < 3 || u > w - 4 || v > h - 4) continue;
      // some stretches are all shops, others all wall
      const at = Math.round(px / 140) * 3.1 + Math.round(py / 140) * 7.7,
        busy = up > 3 ? 0 : hash(at) ** 2 * 0.9,
        s = SHOPS[Math.floor(hash(at + 5) * 4.99)];
      for (let b = Math.floor(v) - 2; b <= Math.floor(v) + 3; b++)
        for (let a = Math.floor(u) - 2; a <= Math.floor(u) + 3; a++) {
          const q = ((a - u) ** 2 + (b - v) ** 2) * CELL * CELL,
            f = (power * 260) / (q + 300) - 0.045;
          if (f <= 0) continue;
          const o = (b * w + a) * 4;
          for (let j = 0; j < 3; j++) rgba[o + j] += f * (c[j] + s[j] * busy);
          rgba[o + 3] += f * (bed + up + 9) * (1 + busy);
        }
    }
    d += l;
  }
}
/** When all roads are in: holds the brightest places back, and makes the fourth number a height / 32 */
export function even(rgba) {
  for (let i = 0; i < rgba.length; i += 4) {
    const m = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
    if (!m) continue;
    rgba[i + 3] /= m * 32;
    const f = 0.27 / (1 + m * 0.45);
    for (let j = 0; j < 3; j++) rgba[i + j] *= f;
  }
}
