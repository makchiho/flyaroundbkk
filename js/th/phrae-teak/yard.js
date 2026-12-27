// The dye yard: vats in the shade of a roof, cloth on high racks, shirts on poles. Fresh from the vat cotton is green; the air turns it blue.
import { shed } from '../kit/houses.js';
import { hash } from '../../land/noise.js';
const { sin, cos, round, min } = Math;
const POLE = 0xb8985a;
// from the first breath of air to the twentieth dip
export const SHADES = [0x7f9a4a, 0x4f8a72, 0x3f7f98, 0x3a6aa0, 0x2f5288, 0x263f72, 0x1e3059, 0x182646];
export const SHED = { x: -13.2, z: -17.2, w: 6.4, l: 8.4 };
export const VATS = [[-15, -20], [-13.2, -20.1], [-11.4, -20], [-15.1, -17.9], [-15, -15.8], [-11.3, -17.8], [-11.4, -15.6]]; // prettier-ignore
const cane = (g, a, b, r = 0.03) => g.ink('teak', POLE, { q: 1, age: 0.35 }).tube([[...a, r], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.02, (a[2] + b[2]) / 2, r], [...b, r * 0.9]], g.sides(7, 4)); // prettier-ignore
/** a mo hom: straight, no collar, wide short sleeves, white ties down the front; it hangs by its sleeves from a pole at y = 0 */
export function shirt(g) {
  const H = 0.74, n = g.close ? 14 : g.fine ? 8 : 2, m = g.fine ? 4 : 1; // prettier-ignore
  const Z = (u, v) => 0.038 + 0.05 * v + (0.004 + 0.022 * v) * sin(u * 23 + 0.7) + 0.012 * v * sin(u * 9);
  g.ink('cloth', 0xff00ff, { age: 0.25 });
  for (const s of [1, -1]) {
    const k = s > 0 ? 0 : 180;
    g.at(0, 0, 0, k, 1, (g) => {
      g.sheet((u, w) => { const v = 1 - w; return [(u - 0.5) * (0.56 + 0.08 * v), 0.03 - H * v + 0.014 * v * sin(u * 7), Z(u + s, v) * 1]; }, n, m, { E: false, p: (u, w) => 0.4 * (1 - w) ** 1.5, ao: (u, w) => 0.8 + 0.2 * w }); // prettier-ignore
      // the sleeves, drawn over the pole, sag a little at the elbow
      for (const w of [1, -1]) g.sheet((u, v) => { const x = w > 0 ? 0.25 + 0.31 * u : -0.56 + 0.31 * u, o = w > 0 ? u : 1 - u; return [x, 0.034 - (1 - v) * (0.31 - 0.05 * o) + 0.01 * sin(o * 9), 0.034 + (1 - v) * (0.024 + 0.012 * sin(o * 11 + s))]; }, g.fine ? 4 : 1, g.fine ? 2 : 1, { E: false, p: (u, v) => 0.12 * (1 - v) }); // prettier-ignore
    });
  }
  if (!g.fine) return g;
  // the neck, the opening down the front and its ties
  g.ink('cloth', 0x0c1224).tri([0, -0.17, Z(1.5, 0.23) + 0.007], [0.075, 0.024, 0.047], [-0.075, 0.024, 0.047], { E: false });
  const strip = (x0, x1, y0, y1, c, up = 0.007) => { const p = (y) => 0.4 * (-y / H) ** 1.5, z = (x, y) => Z(1.5 + x / 0.6, -y / H) + up; g.ink('cloth', c).quad([x0, y0, z(x0, y0)], [x1, y0, z(x1, y0)], [x1, y1, z(x1, y1)], [x0, y1, z(x0, y1)], { p: [p(y0), p(y0), p(y1), p(y1)], E: false }); }; // prettier-ignore
  for (let k = 0; k < 4; k++) strip(-0.004, 0.004, -0.17 - (k + 1) * 0.138, -0.17 - k * 0.138, 0x0c1224);
  for (let k = 0; k < 4; k++) { const y = -0.2 - k * 0.14; strip(-0.05, 0.05, y - 0.006, y + 0.006, 0xe8e2d0, 0.01); strip(0.004, 0.012, y - 0.055, y, 0xe8e2d0, 0.011); strip(-0.016, -0.008, y - 0.045, y, 0xe8e2d0, 0.011); } // prettier-ignore
  return g;
}
/** a length of cloth 0.92 wide, over a pole at y = 0 and down on both sides, 1 long */
export function length(g) {
  const n = g.close ? 16 : g.fine ? 8 : 2, m = g.close ? 5 : g.fine ? 3 : 1; // prettier-ignore
  g.ink('cloth', 0xff00ff, { age: 0.2 });
  for (const s of [1, -1])
    g.at(
      0,
      0,
      0,
      s > 0 ? 0 : 180,
      1,
      (g) =>
      g.sheet((u, w) => { const v = (1 - w) * (s > 0 ? 1 : 0.9); return [(u - 0.5) * (0.92 - 0.12 * v), -v, 0.03 + 0.07 * v + (g.fine ? (0.008 + 0.045 * v) * sin(u * 21 + s * 0.8) + 0.03 * v * sin(u * 8 + s) : 0)]; }, n, m, { E: false, thick: g.fine ? 0.006 : 0, p: (u, w) => (1 - w) ** 1.4, ao: (u, w) => 0.85 + 0.15 * w }), // prettier-ignore
    );
  return g;
}
/** a jar let into the ground: what stands out of it, and the dye with its skin of copper-coloured froth */
export function vat(g) {
  g.ink('glaze', 0x5a3a26, { age: 0.6 }).round([[0.4, -0.2], [0.47, 0.1], [0.46, 0.36], [0.41, 0.46], [0.45, 0.5], [0.43, 0.54], [0.38, 0.5], [0.37, 0.36]], 20); // prettier-ignore
  g.solid(false)
    .ink('water', 0x0e1a3c, { p: 0.9 })
    .round(
      [
        [0.38, 0.4],
        [0, 0.402],
      ],
      18,
    );
  if (g.fine) {
    // splashes down the jar, froth on the dye
    g.ink('plain', 0x1c2f66, { age: 0.3 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.1 + 0.2 * hash(i, 3), r = 0.474; g.quad([r * cos(a), 0.42 - l, r * sin(a)], [r * cos(a - 0.09), 0.42 - l, r * sin(a - 0.09)], [0.463 * cos(a - 0.13), 0.44, 0.463 * sin(a - 0.13)], [0.463 * cos(a), 0.44, 0.463 * sin(a)], { E: false }); } // prettier-ignore
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.03 + 0.09 * (i % 5) * 0.55, r = 0.018 + 0.028 * hash(i, 9); g.ink('glaze', [0x4a4a90, 0x7a4a6a, 0x35407c][i % 3], { age: 0.1 }).ball(d * cos(a), 0.403, d * sin(a), r, r * 0.45, r, 7); } // prettier-ignore
  }
  return g.solid(true);
}
/** where everything hangs: rows for copies and the poles that carry it */
export function hung() {
  const shirts = [], lengths = [], poles = []; // prettier-ignore
  // shirts nearest the road, five poles one behind the other
  for (let r = 0; r < 5; r++) {
    const z = 0.2 - r * 2.15, x0 = -16.1, x1 = -8.9 + 0.25 * (r % 2), y = 1.86 + 0.05 * (r % 3); // prettier-ignore
    poles.push([
      [x0, y, z],
      [x1, y, z],
    ]);
    const n = 6;
    for (let i = 0; i < n; i++) {
      if (hash(i, r, 5) < 0.08) continue;
      const k = min(7, Math.floor(2.4 + 5.2 * hash(i, r, 6))); // prettier-ignore
      shirts.push([x0 + 0.62 + i * 1.18, y + 0.012, z, (hash(i, r, 7) < 0.5 ? 0 : 180) + 1.8 * (hash(i, r, 8) - 0.5), 0.94 + 0.1 * hash(i, r, 9), SHADES[k]]); // prettier-ignore
    }
  }
  // lengths on the high racks behind the house, from green to the deepest blue
  for (const [r, z] of [
    [0, -23.4],
    [1, -25.6],
    [2, -27.6],
  ]) {
    const y = 3.5 + 0.12 * r;
    for (const [x0, x1] of [
      [-16.1, -8.4],
      [-7.6, 1.4],
      [2.2, 11.2],
    ]) {
      poles.push([
        [x0, y, z],
        [x1, y, z],
      ]);
      const n = Math.floor((x1 - x0) / 1.08);
      for (let i = 0; i < n; i++) {
        const u = (x0 + 16.1 + ((i + 0.5) * (x1 - x0)) / n) / 27.3, k = min(7, Math.max(0, round(7.4 * u + 1.6 * (hash(i, x0, r) - 0.5)))); // prettier-ignore
        if (hash(i, x1, r, 4) < 0.1) continue;
        lengths.push([x0 + ((i + 0.5) * (x1 - x0)) / n, y + 0.02, z, 0, [1.02, 2.5 + 0.7 * hash(i, x0, r, 2), 1], SHADES[k]]);
      }
    }
  }
  return { shirts, lengths, poles };
}
/** poles on crossed or single canes */
export function racks(g, poles) {
  for (const [a, b] of poles) {
    const p3 = a[1] > 3; // the high racks
    cane(g, [a[0] - 0.2, a[1], a[2]], [b[0] + 0.2, b[1], b[2]], 0.024);
    for (const p of [a, b, ...(b[0] - a[0] > 6 ? [[a[0] + (p3 ? (b[0] - a[0]) / 2 : 3.54), a[1], a[2]]] : [])])
      if (p[1] > 3) cane(g, [p[0], -0.3, p[2]], [p[0], p[1] + 0.25, p[2]], 0.045);
      else for (const s of [-1, 1]) cane(g, [p[0], -0.1, p[2] + s * 0.42], [p[0], p[1] + 0.18, p[2] - s * 0.05], 0.026);
  }
  return g;
}
export function works(g) {
  g.at(SHED.x, 0, SHED.z, 0, 1, (g) => shed(g, SHED.w, SHED.l, { h: 2.7, colour: 0x8a8f8c, age: 0.85, posts: 3 }));
  // the ground round the vats has drunk its share
  g.solid(false);
  for (const [i, [x, z]] of VATS.entries()) if (g.fine) for (let k = 0; k < 3; k++) { const r = 0.35 + 0.35 * hash(i, k, 1), a = 6.3 * hash(i, k, 2); g.ink('mud', [0x39496a, 0x2c3c66, 0x4a5262][k], { age: 0.6 }).flat(Array.from({ length: 11 }, (_, j) => [x + 0.62 * cos(a) + r * (0.75 + 0.3 * hash(i, j, k)) * cos(j * 0.571), z + 0.62 * sin(a) + r * (0.75 + 0.3 * hash(j, i, k)) * sin(j * 0.571)]), 0.075 + 0.004 * k); } // prettier-ignore
  g.solid(true);
  if (!g.fine) return g;
  // baskets of leaves, a heap of white cotton, sticks to stir with, a jar of lime
  for (const [x, z, s] of [[-16, -13.5, 1], [-15.2, -13.2, 0.85], [-10.7, -13.6, 1]]) g.at(x, 0.05, z, 0, s, (g) => g.ink('bamboo', 0xb0935a, { age: 0.5 }).round([[0.24, 0], [0.34, 0.42], [0.32, 0.42], [0.24, 0.06]], 16).ink('leaf', 0x3f6a3a, { age: 0.2 }).round([[0.32, 0.36], [0.2, 0.52], [0, 0.56]], 12)); // prettier-ignore
  g.at(-13.2, 0.05, -13.7, 0, 1, (g) => {
    g.ink('teak', 0x7a5a3c, { q: 1, age: 0.6 }).box(0, 0.62, 0, 1.9, 0.05, 0.8, { under: true });
    for (const x of [-0.85, 0.85]) for (const z of [-0.33, 0.33]) g.box(x, 0, z, 0.07, 0.62, 0.07);
    for (let i = 0; i < 9; i++) g.ink('cloth', i < 4 ? 0xeee8da : SHADES[2 + (i % 6)], { age: 0.1 }).box(-0.72 + (i % 3) * 0.6, 0.67 + Math.floor(i / 3) * 0.085, 0.02 * (i % 2), 0.5, 0.08, 0.5); // prettier-ignore
  });
  g.ink('teak', 0x9a8060, { q: 1, age: 0.5 });
  for (let i = 0; i < 4; i++) g.beam([-16.3 + i * 0.16, 0.05, -14.6], [-16.35 + i * 0.13, 1.75, -14.95], 0.05, 0.03);
  return g;
}
