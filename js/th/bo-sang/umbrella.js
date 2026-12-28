// Umbrellas of paper on ribs of bamboo, with what is painted on them. A canopy has its peak at 0, 0, 0 and opens downwards; r: its radius.
const { sin, cos, PI, hypot } = Math;
export const PAPER = [0xc4261c, 0xe4642a, 0xf0b02c, 0x8ab038, 0x2c8648, 0x2a96a0, 0x2a56ac, 0x6c3c9c, 0xc83a7c, 0xf0a4b8, 0xf2ead6]; // prettier-ignore
const RISE = 0.36, CANE = 0xb89456, plain = { E: false }; // prettier-ignore
const fall = (q) => -RISE * q ** 1.18; // how far the paper has come down at q = 0 .. 1 of the way to the rim
const turned = (a, x, z) => [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)];
/** a flat shape [[x, z], ...] in units of the radius, laid on the paper like paint; k: which coat, the later over the earlier */
function lay(g, r, c, pts, k = 1) {
  const up = (p) => [p[0] * r, fall(hypot(...p)) * r + (0.006 + 0.0025 * k) * (r > 1 ? r : 1), p[1] * r];
  g.ink('cloth', c, { age: 0.05 });
  for (let i = 1; i + 1 < pts.length; i++) {
    const [a, b, d] = [pts[0], pts[i], pts[i + 1]], way = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]); // prettier-ignore
    way > 0 ? g.tri(up(a), up(b), up(d), plain) : g.tri(up(a), up(d), up(b), plain);
  }
}
// a petal or a leaf from x, z along the angle a, l long and w wide
const petal = (x, z, a, l, w, fine) =>
  (fine ? [[0, 0], [0.5, 0.3], [0.95, 0.66], [0.6, 0.94], [0, 1], [-0.6, 0.94], [-0.95, 0.66], [-0.5, 0.3]] : [[0, 0], [1, 0.62], [0, 1.02], [-1, 0.62]]).map(([u, v]) => { const p = turned(a, (u * w) / 2, v * l); return [x + p[0], z + p[1]]; }); // prettier-ignore
const blade = (x, z, a, l, w) => [[0, 0], [1, 0.35], [0, 1], [-1, 0.35]].map(([u, v]) => { const p = turned(a, (u * w) / 2, v * l); return [x + p[0], z + p[1]]; }); // prettier-ignore
function flower(g, r, x, z, s, [outer, inner, eye], fine, seed = 0) {
  for (let i = 0; i < 5; i++) lay(g, r, outer, petal(x, z, seed + (i * 2 * PI) / 5, s, s * 0.86, fine), 2);
  if (fine) for (let i = 0; i < 5; i++) lay(g, r, inner, petal(x, z, seed + (i * 2 * PI) / 5, s * 0.58, s * 0.36, true), 3); // prettier-ignore
  lay(g, r, eye, petal(x, z - s * 0.16, 0, s * 0.32, s * 0.32, fine), 4);
}
function stem(g, r, c, pts, w = 0.014) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]; // prettier-ignore
    lay(g, r, c, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 1); // prettier-ignore
  }
}
const ROSE = [0xf6e4e4, 0xe0668a, 0xf0c030], GOLD = [0xf8d860, 0xe08a28, 0x7a3018], SNOW = [0xfbf6ea, 0xb8c8e4, 0xe8b030], LEAF = 0x2e6a3a; // prettier-ignore
export const MOTIFS = [
  // a branch in flower on one side, a smaller one across
  (g, r, f) => {
    for (const [a, k] of [
      [0, 1],
      [PI, 0.72],
    ]) {
      // prettier-ignore
      const at = (x, z) => turned(a, x * k, z * k + 0.46 * (1 - k));
      if (f) stem(g, r, 0x5a3a22, [at(-0.62, 0.34), at(-0.3, 0.5), at(0.06, 0.52), at(0.42, 0.42), at(0.6, 0.22)]);
      for (const [x, z, b] of [[-0.52, 0.42, 2.4], [-0.2, 0.54, 0.4], [0.24, 0.5, 2.7], [0.5, 0.36, 1.2], [-0.36, 0.44, -0.4]]) lay(g, r, LEAF, blade(...at(x, z), a + b, 0.2 * k, 0.11 * k)); // prettier-ignore
      for (const [x, z, s] of [[-0.36, 0.52, 0.15], [0.04, 0.48, 0.2], [0.4, 0.42, 0.14], [0.2, 0.66, 0.11], [-0.14, 0.72, 0.1]]) flower(g, r, ...at(x, z), s * k, SNOW, f, x * 9); // prettier-ignore
    }
  },
  // one great peony with its leaves
  (g, r, f) => {
    for (const b of [-2.2, -1.5, 1.4, 2.1, 0.2, -0.5]) lay(g, r, LEAF, blade(sin(b) * 0.1, 0.46 + cos(b) * 0.1, b, 0.4, 0.17));
    flower(g, r, 0, 0.46, 0.34, ROSE, f, 0.3);
    if (f) flower(g, r, 0, 0.46, 0.2, [0xf0a8ba, 0xc83a68, 0xf0c030], f, 0.9);
    flower(g, r, 0.5, -0.36, 0.16, ROSE, f, 1);
    for (const b of [1.2, 2.6]) lay(g, r, LEAF, blade(0.5, -0.36, b, 0.26, 0.11));
  },
  // a wreath near the rim between two rings
  (g, r, f) => {
    const n = f ? 48 : 16, ring = (a, b, c) => { for (let i = 0; i < n; i++) { const [p, q] = [(i * 2 * PI) / n, ((i + 1) * 2 * PI) / n]; lay(g, r, c, [[sin(p) * a, cos(p) * a], [sin(q) * a, cos(q) * a], [sin(q) * b, cos(q) * b], [sin(p) * b, cos(p) * b]], 1); } }; // prettier-ignore
    (ring(0.9, 0.96, 0xe8c050), ring(0.42, 0.46, 0xe8c050));
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      flower(g, r, sin(a) * 0.68, cos(a) * 0.68, 0.13, i & 1 ? GOLD : SNOW, f, a);
      lay(g, r, 0xd8e0a0, blade(sin(a + 0.24) * 0.62, cos(a + 0.24) * 0.62, a + 0.9, 0.17, 0.07));
    }
  },
  // bamboo and two birds
  (g, r, f) => {
    for (const [x, b] of [[-0.42, 0.1], [-0.28, -0.06], [-0.55, 0.2]]) for (let i = 0; i < 4; i++) stem(g, r, 0x2a4a30, [[x + b * i * 0.32, -0.56 + i * 0.29], [x + b * (i * 0.32 + 0.28), -0.56 + i * 0.29 + 0.265]], 0.02); // prettier-ignore
    for (let i = 0; i < 13; i++)
      lay(g, r, 0x35603a, blade(-0.4 + 0.17 * sin(i * 2.4), -0.42 + i * 0.075, 1.2 + sin(i * 1.9) * 1.1, 0.2, 0.05), 2);
    for (const [x, z, a, s] of [[0.36, 0.3, 0.7, 1], [0.5, -0.24, 1.3, 0.8]]) for (const [b, l, w] of [[0, 0.24, 0.1], [2.1, 0.26, 0.1], [-2.0, 0.22, 0.09], [PI, 0.2, 0.05]]) lay(g, r, b ? 0x1c2230 : 0xfbf6ea, blade(x, z, a + b, l * s, w * s), 2); // prettier-ignore
  },
  // butterflies
  (g, r, f) => {
    for (const [x, z, a, s, c] of [
      [0.1, 0.56, 0.4, 1, 0xf4c838],
      [-0.56, 0.12, 2, 0.8, 0xfaf4e6],
      [0.52, -0.1, -0.8, 0.9, 0xfaf4e6],
      [-0.1, -0.56, 1.2, 0.95, 0xf4c838],
    ]) {
      // prettier-ignore
      for (const [b, l] of [[0.9, 0.26], [-0.9, 0.26], [2.1, 0.19], [-2.1, 0.19]]) { lay(g, r, 0x2a1c24, petal(x, z, a + b, l * s, l * s * 0.8, f), 1); lay(g, r, c, petal(x, z, a + b, l * s * 0.84, l * s * 0.6, f), 2); } // prettier-ignore
      lay(g, r, 0x2a1c24, blade(x - sin(a) * 0.12 * s, z - cos(a) * 0.12 * s, a, 0.28 * s, 0.035 * s), 3);
    }
  },
];
/** the ribs, their struts and the threads between them, without paper; n of them */
export function ribs(g, r, n = 16) {
  g.ink('bamboo', CANE, { age: 0.1 });
  const at = (a, q, d = 0) => [sin(a) * q * r, (fall(q) - 0.012 - d) * r, cos(a) * q * r];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * 2 * PI) / n;
    g.beam(at(a, 0.05), at(a, 0.5), 0.014 * r, 0.02 * r, { ends: false }).beam(at(a, 0.5), at(a, 1), 0.014 * r, 0.02 * r).beam([0, -0.62 * r, 0], at(a, 0.5, 0.02), 0.012 * r, 0.016 * r, { ends: false }); // prettier-ignore
  }
  return g.round([[0.05 * r, -0.66 * r], [0.05 * r, -0.58 * r], [0, -0.58 * r]], 8).round([[0.05 * r, -0.08 * r], [0.05 * r, 0.02 * r], [0, 0.05 * r]], 8); // prettier-ignore
}
/** r: radius, c: its colour, motif: which picture or null, stick: length of the handle in radii, detail: the picture in full */
export function umbrella(g, r, c, motif = null, { stick = 1.15, detail = g.close, cane = detail } = {}) {
  const n = g.sides(20, 10), rim = 0.94; // prettier-ignore
  // the paper falls nearly as straight as a cone: with half the rings it is out by less than a hundredth of the radius, and the picture lies over it
  const prof = (g.close ? [1, 0.75, 0.5, 0.25, 0] : [1, 0.5, 0]).map((q) => [q * r, fall(q) * r]);
  g.ink('cloth', c, { age: 0.08 }).round(prof, n);
  // the lining; without ribs nobody is meant to look into it
  g.round((g.close && (cane || !g.thrift) ? prof : [prof[0], prof.at(-1)]).map(([x, y]) => [x * 0.995, y - 0.008 * r]).reverse(), n); // prettier-ignore
  if (g.fine) g.ink('cloth', 0x2a1a14).round([[r * 1.003, fall(1) * r - 0.012 * r], [r * rim, fall(rim) * r + 0.004]], n).round([[0.07 * r, fall(0.07) * r + 0.004], [0.05 * r, 0.05 * r], [0, 0.07 * r]], 8); // prettier-ignore
  if (stick)
    g.ink('bamboo', CANE).tube(
      [
        [0, 0.02 * r, 0, 0.022 * r],
        [0, -stick * r, 0, 0.022 * r],
      ],
      6,
    );
  if (cane) ribs(g, r * 0.985);
  if (motif !== null && g.fine) MOTIFS[motif](g, r, detail);
  return g;
}
/** left to dry: it rests on its rim and the end of its stick, the picture towards +z and up */
export function drying(g, r, c, motif) {
  g.push()
    .move(0, 0.9 * r, 0)
    .tilt(39);
  umbrella(g, r, c, motif);
  return g.pop();
}
/** closed, l long, standing on its tip */
export const closed = (g, l, c) => g.ink('cloth', c, { age: 0.1 }).round([[0.012, l * 0.12], [0.05, l * 0.2], [0.032, l * 0.8], [0.012, l * 0.86]], g.sides(8, 5)).ink('bamboo', CANE).tube([[0, 0, 0, 0.011], [0, l, 0, 0.011]], 5); // prettier-ignore
