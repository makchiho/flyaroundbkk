// A grove of sugar palms. From common knowledge: a bamboo with the stumps of its branches left on is tied to the trunk as a ladder; tubes of
// bamboo hang from the flower stalks; the palms stand on the dykes between the paddies. Guessed: this grove, and the hut in it.
import { hash } from '../../land/noise.js';
import { jar } from '../kit/parts.js';
import { PALMS, TOP } from './place.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const CANE = 0xb39a5c, OLD = 0x8a7a5a; // prettier-ignore
/** a tube for the sap, hung by its loop at 0 */
export function tube(g) {
  g.ink('teak', 0xa58a50, { q: 1, age: 0.45 }).round([[0, -0.44], [0.052, -0.44], [0.055, -0.3], [0.058, -0.29], [0.055, -0.28], [0.054, -0.06], [0.045, -0.06], [0.045, -0.12]], g.sides(12, 5)); // prettier-ignore
  if (g.close) g.ink('rope', 0x6a5230).tube([[-0.05, -0.1, 0, 0.005], [-0.03, 0, 0, 0.005], [0.03, 0, 0, 0.005], [0.05, -0.1, 0, 0.005]], 4); // prettier-ignore
}
const CLIMBED = PALMS.filter((p) => p[3]);
/** which way the ladder of palm i stands from its trunk: towards the lane, a little to one side */
const round_ = (i) => 0.5 * sin(i * 2.1);
export function build(P) {
  PALMS.forEach(([x, z, h], i) => P.tree('sugar', x, z, h, { turn: i * 137, y: P.ground(x, z) }));
  // ---- ladders: a whole bamboo, its branches cut to stumps a foot can stand on ----
  P.copies('ladder', { near: 120, close: 18, solid: false }, (g) => {
    const L = 14, n = g.close ? 38 : g.fine ? 38 : 0; // prettier-ignore
    g.ink('teak', CANE, { q: 1, age: 0.4 }).tube(Array.from({ length: g.fine ? 8 : 2 }, (_, k, _a, m = g.fine ? 7 : 1) => [0.02 * sin(k * 1.7), (L * k) / m - 0.2, 0.012 * cos(k * 2.3), 0.05 - 0.014 * (k / m)]), g.sides(9, 4)); // prettier-ignore
    for (let k = 0; k < n; k++) {
      const y = 0.45 + k * 0.355, s = k % 2 ? 1 : -1; // prettier-ignore
      g.ink('teak', OLD, { q: 1, age: 0.5 }).tube([[0.03 * s, y, 0, 0.017], [0.21 * s, y + 0.05, 0.02, 0.013]], g.sides(6, 3)); // prettier-ignore
      if (g.close) g.ink('teak', 0x9a8450, { q: 1 }).push().move(0, y - 0.03, 0).round([[0.05, 0], [0.056, 0.015], [0.05, 0.03]], 9).pop(); // prettier-ignore
    }
    // bound to the trunk every few steps
    if (g.fine) for (let k = 0; k < 6; k++) g.push().move(0, 1.3 + k * 2.2, -0.2).ink('rope', 0x5c4a30).round([[0.27, -0.03], [0.285, 0], [0.27, 0.03]], 14).pop(); // prettier-ignore
  }, CLIMBED.map(([x, z, h], i) => { const a = round_(i), r = 0.27; return [x + r * sin(a), P.ground(x, z), z + r * cos(a), (a * 180) / PI, h / 15.4]; })); // prettier-ignore
  // ---- tubes under the crowns ----
  P.copies('tubes', { near: 70, close: 14, solid: false }, tube, CLIMBED.flatMap(([x, z, h], i) =>
    Array.from({ length: 5 }, (_, k) => { const a = k * 1.257 + i, r = 0.62 + 0.2 * hash(i, k, 3); return [x + r * sin(a), P.ground(x, z) + h - 0.75 - 0.35 * hash(i, k, 4), z + r * cos(a), a * 57, 1.25]; }))); // prettier-ignore
  // ---- the boards at the top of the first one ----
  P.part('perch', { near: 60, close: 16, solid: 'floor' }, (g) => {
    g.ink('teak', OLD, { q: 1, age: 0.5 });
    for (let k = 0; k < 3; k++) g.box(0, TOP - 0.05, 0.36 + k * 0.125, 1.1, 0.05, 0.12);
    g.solid(false);
    for (const x of [-0.42, 0.42]) g.beam([x, TOP - 0.07, 0.68], [x * 0.4, TOP - 0.9, 0.16], 0.045, 0.045).beam([x, TOP - 0.08, -0.3], [x, TOP - 0.08, 0.7], 0.045, 0.045); // prettier-ignore
  });
  // ---- dykes, and the stubble of the harvest between them ----
  P.part('dykes', { near: 160, close: 30, solid: false }, (g) => {
    const ridge = (a, b) => {
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (g.fine ? 2.5 : 9)));
      g.ink('mud', 0x7c7044, { age: 0.6 }).sheet((u, v) => { const t = v, w = (u - 0.5) * 1.5, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, l = Math.hypot(b[0] - a[0], b[1] - a[1]), X = x + ((b[1] - a[1]) / l) * w, Z = z - ((b[0] - a[0]) / l) * w; return [X, P.ground(X, Z) - 0.05 + 0.33 * (1 - (2 * u - 1) ** 2) + 0.04 * sin(t * 40 + x), Z]; }, g.fine ? 5 : 2, n, { E: false }); // prettier-ignore
    };
    for (const z of [-9.5, -24, -38]) ridge([-46, z - 1], [46, z + 1]);
    for (const x of [-30, -10, 20, 40]) ridge([x, 6], [x - 2, -46]);
  });
  const rows = [];
  for (let i = 0; i < 1500; i++) {
    const x = -45 + 90 * hash(i, 1),
      z = -46 + 51 * hash(i, 2);
    if (x > -9 && x < 15.5 && z > -8) continue;
    rows.push([x, P.ground(x, z) - 0.02, z, 360 * hash(i, 3), 0.7 + 0.6 * hash(i, 4)]);
  }
  P.copies('stubble', { near: 34, close: 9, solid: false }, (g) => {
    for (let k = 0; k < (g.close ? 9 : 4); k++) { const a = k * 2.4, r = 0.05 + 0.02 * (k % 3), h = 0.2 + 0.05 * (k % 4); g.ink('plain', [0xb8a45c, 0xa09450, 0x8a9a48][k % 3]).tri([r * cos(a) - 0.012, 0, r * sin(a)], [r * cos(a) + 0.012, 0, r * sin(a)], [1.9 * r * cos(a), h, 1.9 * r * sin(a)]); } // prettier-ignore
  }, rows); // prettier-ignore
  // ---- the hut of the field: four posts, a roof of palm leaves, a bench ----
  P.part('hut', { near: 90, close: 18 }, (g) => {
    g.at(9.6, 0, 3.4, -18, 1, (g) => {
      g.ink('teak', 0x7a6040, { q: 1, age: 0.7 });
      for (const x of [-1.5, 1.5]) for (const z of [-1.1, 1.1]) g.box(x, -0.3, z, 0.11, 2.55, 0.11);
      for (const z of [-1.1, 1.1]) g.beam([-1.8, 2.2, z], [1.8, 2.2, z], 0.08, 0.1);
      g.beam([-1.9, 2.95, 0], [1.9, 2.95, 0], 0.08, 0.08);
      // the floor one sits on
      if (g.close)
        for (let i = 0; i < 12; i++) g.ink('teak', [CANE, OLD, 0xa08850][i % 3], { q: 1, age: 0.5 }).box(-1.4 + i * 0.255, 0.48, 0, 0.24, 0.045, 2.3); // prettier-ignore
      else g.ink('teak', OLD, { q: 1, age: 0.5 }).box(0, 0.48, 0, 3.05, 0.045, 2.3);
      for (const s of [1, -1]) {
        const A = [[-2.05, 2.05, 1.55 * s], [2.05, 2.05, 1.55 * s], [2.05, 3.02, 0], [-2.05, 3.02, 0]], B = A.map((p) => [p[0], p[1] - 0.09, p[2]]); // prettier-ignore
        g.ink('thatch', 0x94815a, { age: 0.6 });
        s > 0 ? g.quad(...A).quad(B[1], B[0], B[3], B[2]) : g.quad(A[1], A[0], A[3], A[2]).quad(...B);
      }
      if (!g.fine) return;
      g.at(0.95, 0.525, -0.7, 0, 1, (g) => jar(g, 0.36, 0x7a4a34));
      g.ink('cloth', 0xb8433a, { age: 0.3 }).sheet((u, v) => [-1.0 + 0.62 * u, 2.18 - (v > 0.5 ? 1.4 * (v - 0.5) : 0.9 * (0.5 - v)), 1.17 + (v > 0.5 ? 0.07 : -0.06) + 0.02 * sin(u * 14)], 8, 8, { E: false, thick: 0.004 }); // prettier-ignore
    });
  });
  // ---- churns by the track and tubes on a rail, ready to go ----
  P.part('ready', { near: 45, close: 12 }, (g) => {
    for (const [x, z] of [[-3.6, 7.2], [-3.15, 7.5], [-3.7, 7.75], [-3.2, 8.05]]) g.at(x, 0, z, 0, 1, (g) => g.ink('steel', 0xb4babc, { age: 0.3 }).round([[0.17, 0], [0.18, 0.02], [0.18, 0.36], [0.12, 0.43], [0.11, 0.5], [0.135, 0.51], [0.13, 0.55], [0, 0.57]], 18)); // prettier-ignore
    g.ink('teak', OLD, { q: 1, age: 0.6 });
    for (const x of [-5.6, -4.2]) g.box(x, -0.2, 5.4, 0.08, 1.25, 0.08);
    g.beam([-5.8, 1.02, 5.4], [-4.0, 1.02, 5.4], 0.06, 0.06);
    g.solid(false);
    if (g.fine) for (let i = 0; i < 8; i++) g.at(-5.55 + i * 0.19, 1.0, 5.47, i * 30, 1.05, tube);
  });
  P.sound('birds', 0, 8, -10, { r: 90, gain: 0.8 });
  P.point({ id: 'palm', name: 'The tappers’ ladder', local: 'พะองตาล', x: 0.2, z: 1.4, r: 3.4, kind: 'craft', about: { en: 'One bamboo with the stumps of its branches left on. The tapper goes up it twice a day with a knife and an empty tube, and comes down with a full one.', th: 'ไม้ไผ่ทั้งลำ เหลือแขนงไว้เหยียบ คนปาดตาลขึ้นลงวันละสองรอบ ขาขึ้นถือมีดกับกระบอกเปล่า ขาลงได้น้ำตาลเต็มกระบอก' } }); // prettier-ignore
}
