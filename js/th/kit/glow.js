// The lamps of a place as a map seen from above: colour, and in alpha the height of the ground they shine on. Pure sums, worked out by the smith.
import { toHalf } from './cover.js';
const { min, max, ceil, floor, hypot } = Math;
const linear = (c) => ((c /= 255), c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** lamps: what P.lamp() was given, one array each; flames: where candles stand, [x, y, z] -> { at, w, h, a: four half floats a cell, spots: the lamps, for js/th/lamplight.js }, or null */
export function glowOf(lamps, ground, flames = [], small = false) {
  if (!lamps.length && !flames.length) return null;
  const L = lamps.map(([x, y, z, s = 0.4, c = 0xffc27a, o]) => {
    // the floor a lamp hangs over: the ground, or a terrace not far below it
    const g = ground(x, z);
    return { x, z, lamp: y, s, r: o?.r ?? 5 + 9 * s, y: y - g > 7 ? y - 4 : g, c: [16, 8, 0].map((k) => linear((c >> k) & 255)) };
  });
  const hung = L.length; // the candles on a table of offerings: a small warm pool, on what is the place's own only
  for (const [x, y, z] of flames) L.push({ x, z, y: y - 0.8, r: 1.6, s: 0.9, c: [1, 0.42, 0.11] });
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; // prettier-ignore
  for (const l of L) {
    const r = l.r * 1.6;
    x0 = min(x0, l.x - r);
    x1 = max(x1, l.x + r);
    z0 = min(z0, l.z - r);
    z1 = max(z1, l.z + r);
  }
  const step = max(small ? 1.5 : 0.75, max(x1 - x0, z1 - z0) / (small ? 256 : 512)), w = ceil((x1 - x0) / step) + 2, h = ceil((z1 - z0) / step) + 2, a = new Float32Array(w * h * 4), t = new Float32Array(w * h).fill(1e-9); // prettier-ignore
  for (const { x, y, z, s, r: R, c } of L) {
    const r = R * 1.6;
    for (let j = max(0, floor((z - r - z0) / step)); j < min(h, ceil((z + r - z0) / step)); j++)
      for (let i = max(0, floor((x - r - x0) / step)); i < min(w, ceil((x + r - x0) / step)); i++) {
        const d = hypot(x0 + (i + 0.5) * step - x, z0 + (j + 0.5) * step - z) / R, e = max(0, 1 - d / 1.6), f = ((e * e) / (0.35 + d * d * 2.2)) * (0.5 + s), k = j * w + i; // prettier-ignore
        for (let q = 0; q < 3; q++) a[k * 4 + q] += c[q] * f;
        a[k * 4 + 3] += y * (f + 1e-6);
        t[k] += f + 1e-6;
      }
  }
  const o = new Uint16Array(a.length);
  for (let k = 0; k < t.length; k++) {
    for (let e = 0; e < 3; e++) o[k * 4 + e] = toHalf(a[k * 4 + e]);
    o[k * 4 + 3] = toHalf(a[k * 4 + 3] / t[k]);
  }
  return { at: [x0, z0, 1 / (w * step), 1 / (h * step)], w, h, a: o, spots: L.slice(0, hung) };
}
