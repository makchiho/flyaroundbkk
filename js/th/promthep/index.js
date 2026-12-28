// Promthep Cape: the terrace over the sea, the round shrine of Brahma among its elephants, the lighthouse, the path to the last rocks.
// Relied on: outlines, paths and heights of the open map and the open height model; the published height of the lighthouse (50 feet) and year (1996).
// Worked out or guessed: the lighthouse's openings and ornament, the tiers of the shrine, where each palm and boulder stands.
import { hall, stair, tower, museum, ROOF, LANTERN, FLOOR, LONG, HIGH } from './lighthouse.js';
import { boulder, crag, brahma, telescope, minibus, yacht, rough } from './things.js';
import { shore, cliff, fallen, outcrops, standing, SKIN } from './cliffs.js';
import { column } from '../kit/halls.js';
import { pyramid } from '../kit/roof.js';
import { elephant } from '../kit/figures.js';
import { bench, pot, lampPost } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { boat } from '../kit/town.js';
import { curve } from '../kit/mesh.js';
import { square, indented } from '../kit/outline.js';
import { COPY } from '../kit/mats.js';
import { place } from './place.js';
export { place };
const SEA = -place.level; // the sea lies so far under the way up
const { PI, sin, cos, atan2, max, hypot } = Math;
const LIGHT = [40, 48], LEVEL = 7.6, SHRINE = [-0.5, -25.6], TERRACE = 15.7; // prettier-ignore
const TRAIL = [[-15, 60], [-23, 64], [-27, 79], [-18, 81], [-19, 88], [-20, 95], [-27, 97], [-30, 102], [-22, 106], [-22, 112], [-25, 116], [-40, 132], [-44, 146], [-49, 155], [-54, 161], [-54, 171], [-52, 174], [-57, 181], [-62, 186], [-69, 202], [-78, 207], [-80, 216], [-77, 226], [-81, 231], [-89, 260], [-105, 274], [-113, 284], [-125, 302], [-144, 322], [-159, 346], [-191, 380], [-211, 391], [-240, 410], [-262, 424]]; // prettier-ignore
const LIFT = 0.16; // so high the trail lies over the land
const WAY = curve(TRAIL, 4); // as its finer model runs
const onTrail = (x, z) =>
  WAY.some(([c, d], i) => {
    if (!i) return false;
    const [a, b] = WAY[i - 1], u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); // prettier-ignore
    return Math.hypot(a + u * t - x, b + v * t - z) < 0.9;
  });
const EDGE = [
  [-16, 63],
  [-18, 72],
  [-17.4, 80],
  [-14.6, 87],
  [-10.4, 92.6],
  [-4, 96.6],
  [3, 98.2],
  [10, 98.2],
  [16.6, 96.8],
  [22.6, 93.4],
  [27.4, 88.4],
  [29.6, 82],
]; // prettier-ignore the wall round the terrace

const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > z !== d > z && x < a + ((z - b) / (d - b)) * (c - a)) on = !on; } return on; }; // prettier-ignore
const toLine = ([a, b], [c, d], x, z) => { const u = c - a, v = d - b, t = max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return hypot(x - a - u * t, z - b - v * t); }; // prettier-ignore

const offTrail = (x, z) => { let d = 99; for (let i = 1; i < TRAIL.length; i++) d = Math.min(d, toLine(TRAIL[i - 1], TRAIL[i], x, z)); return d; }; // prettier-ignore
export function build(P) {
  const y = P.ground, sea = (x, z) => y(x, z) < SEA + 0.35; // prettier-ignore
  P.skin(SKIN);
  P.flood(0xffd8a0, 0.7, 24);

  // ---- the lighthouse ----
  const at = (g, f) => g.at(LIGHT[0], LEVEL, LIGHT[1], 0, 1, f);
  P.part('lighthouse', { near: 300, close: 26 }, function* (g) {
    for (const f of [hall, stair, tower]) (at(g, f), yield);
    if (g.fine) for (let i = 0; i < 4; i++) g.ink('granite', undefined, { age: 0.3 }).box(LIGHT[0] - LONG - 0.35 - 1.1 + i * 0.16, LEVEL - 0.2, LIGHT[1], 2.4 - i * 0.32, 0.2 + ((i + 1) * FLOOR) / 5, 4 - i * 0.3, { no: 'x' }); // prettier-ignore
  });
  P.part('museum', { near: 40, close: 14, cast: false }, (g) => { if (g.fine) at(g, museum); }); // prettier-ignore
  P.moves('lens', { at: [LIGHT[0], LEVEL + LANTERN, LIGHT[1]], far: 2600, cast: false }, (g) => g.ink('lamp', 0xfff0c8, { p: 1 }).both((g) => g.ball(0.18, 0, 0, 0.3, 0.42, 0.1, 10)).ink('bronze').box(0, -0.62, 0, 0.3, 0.3, 0.3), (o, t) => { o.rotation.y = t * 0.7; }); // prettier-ignore
  P.lamp(LIGHT[0], LEVEL + LANTERN + 0.2, LIGHT[1], 1.4, 0xfff0d0);
  for (const x of [-7, -2])
    P.lamp(LIGHT[0] + x, LEVEL + FLOOR + HIGH - 0.6, LIGHT[1], 0.8, 0xffe0b0, {
      spark: false,
      r: 9,
    });

  // ---- Brahma among the elephants ----
  const [sx, sz] = SHRINE, sy = -4.4; // prettier-ignore
  const TIER = [
    [6.9, 0.35],
    [5.4, 0.75],
    [4, 1.15],
  ]; // radius, height
  P.part('shrine', { near: 180, close: 24 }, (g) => {
    g.push().move(sx, sy, sz);
    const n = g.sides(48, 14), ring = (r, q = n) => Array.from({ length: q }, (_, i) => [r * cos((-i / q) * 2 * PI), r * sin((-i / q) * 2 * PI)]); // prettier-ignore
    g.ink('wash', 0xf0e8d8, { age: 0.35 }).round([[12.4, -2.4], [12.4, 0.02], [12, 0.06]], n).ink('terrazzo', 0xb88a70, { age: 0.25 }).flat(ring(12.05), 0.05); // prettier-ignore
    TIER.forEach(([r, h], i) => { g.ink('wash', 0xf2ead8, { age: 0.3 }).round([[r, 0], [r, h - 0.08], [r + 0.08, h - 0.04], [r + 0.08, h]], n).ink('marble', [0x9a4a3a, 0xc8b090, 0x9a4a3a][i]).flat(ring(r + 0.06), h); }); // prettier-ignore
    // steps through the tiers on the four sides
    g.ring(4, (g) => { g.ink('granite', undefined, { age: 0.2 }); for (let i = 0; i < 7; i++) g.box(0, 0, 7.4 - i * 0.3 - (i > 2 ? 0.5 : 0) - (i > 4 ? 0.4 : 0) - 1.4, 1.5, 0.165 * (i + 1), 2.8, { no: 'z' }); }); // prettier-ignore
    // the open house of the image: four pillars, a roof in tiers, a gilded spire
    g.move(0, 1.15, 0).ink('mosaic', 0x2a6a5a, { glow: 0.6 }).courses(square(4.4), [[0, 0], [0, 0.18], [-0.12, 0.22], [-0.12, 0.45], [0, 0.55], [0, 0.6]]); // prettier-ignore
    for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.fine ? g.at(i * 1.75, 0.6, j * 1.75, 0, 1, (g) => column(g, 0.18, 3, { kind: 'redent', mat: 'mosaic', colour: 0xd8b050 })) : g.ink('gold').box(i * 1.75, 0.6, j * 1.75, 0.36, 3, 0.36, { no: 'yY' }); // prettier-ignore
    g.ink('lacquer', 0x7a1f18).box(0, 3.5, 0, 3.9, 0.3, 3.9, { under: true });
    pyramid(g, 5.2, 5.2, 3.6, 1, 2.8, 2.8, { field: 0xc0501c });
    g.ink('lacquer', 0x7a1f18).box(0, 4.5, 0, 2.7, 0.35, 2.7, { no: 'yY' });
    pyramid(g, 3.6, 3.6, 4.75, 0.9, 1.6, 1.6, { field: 0xc0501c });
    g.ink('gold', undefined, { glow: 1 }).push().move(0, 5.55, 0).loft([[0.95, 0], [0.95, 0.25], [0.75, 0.35], [0.8, 0.55], [0.6, 1], [0.45, 1.35], [0.52, 1.42], [0.3, 1.6]], g.fine ? indented(2, 2, 0.13) : square(2)).round([[0.28, 1.6], [0.3, 1.7], [0.2, 1.95], [0.23, 2.05], [0.12, 2.5], [0.04, 3.5], [0.08, 3.58], [0, 4.1]], g.sides(10, 4)).pop(); // prettier-ignore
    g.ink('gold').box(0, 0.6, 0, 1.9, 0.5, 1.7);
    g.pop();
    g.at(sx, sy + 2.25, sz, 0, 1, (g) => brahma(g, 1.9));
    for (const s of [-1, 1]) g.at(sx + s * 2.4, sy + 0.05, sz + 10.4, 0, 1, (g) => { g.ink('wash', 0xf0e8d8, { age: 0.3 }).box(0, 0, 0, 1.5, 0.5, 2.6); g.at(0, 0.5, 0, 0, 1, (g) => elephant(g, 1.75, { skin: 'stucco', colour: 0x6a6862, saddle: true })); }); // prettier-ignore
  });
  // the elephants people have brought: rings of them on the tiers and round them, of every size and colour
  const herd = [], COLOUR = [0x8a8680, 0x3a3836, 0xe8e0d0, 0x8a5434, 0x6a6660, 0xc89a40, 0x4a3426, 0xb8b0a4]; // prettier-ignore
  const put = (r, h, n, size, off) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * 2 * PI, d = Math.abs(((a / (PI / 2) + 0.5) % 1) - 0.5) * (PI / 2) * r; // prettier-ignore
      if (d < 1.15) continue; // the steps stay free
      const q = rough(i * 1.7 + r, r * 3.1), s = size * (0.72 + 0.62 * q); // prettier-ignore
      herd.push([sx + r * sin(a), sy + h, sz + r * cos(a), (a * 180) / PI + 24 * (rough(i * 2.3, r) - 0.5), s, COLOUR[Math.floor(rough(i * 5.1 + r, 9 + i) * 7.99)], 0.4]); // prettier-ignore
    }
  };
  put(3.35, 1.15, 26, 0.5, 0.5);
  put(4.72, 0.75, 34, 0.55, 0.2);
  put(6.2, 0.35, 38, 0.66, 0.5);
  put(8, 0.05, 36, 0.95, 0.3);
  P.copies('elephant', { ...(P.small ? { near: 9, close: 1.2 } : { near: 26, close: 3 }), far: 150, solid: true }, (g) => !g.fine ? g.ink('stucco', COPY, { glow: 0.3, age: 0.35 }).box(0, 0, -0.1, 0.42, 1, 0.85, { no: 'Y' }).box(0, 0.35, 0.5, 0.34, 0.6, 0.35, { no: 'zY' }) : elephant(g, 1, { skin: 'stucco', colour: COPY, saddle: true, o: { glow: 0.3, age: 0.35 } }), herd); // prettier-ignore

  // ---- the terrace over the sea, its wall to sit on ----
  const L = [
    [-15.4, 66],
    [-12.6, 88],
    [8.6, 96.4],
    [24.8, 89.6],
    [4.8, 30],
    [0, 6],
    [-12, 24],
    [-13, 46],
    [27, 44],
    [-20, -30],
    [11, -18],
    [9, -34],
    [-10.6, -19],
  ]; // prettier-ignore the lamps
  const up = TERRACE + 0.12;
  P.part('terrace', { near: 260, close: 26 }, (g) => {
    P.paving(g, [[2, 66.4], [18.8, 72.4], [29.6, 80.2], ...EDGE.slice().reverse()], { mat: 'tiles', colour: 0xb98a6c, ink: { age: 0.55 }, y: TERRACE, lift: 0.12 }); // prettier-ignore
    g.ink('wash', 0xf4efe2, { age: 0.62, glow: 0.7 }).sweep([[-0.25, -1.4], [0.25, -1.4], [0.25, 0.42], [0.32, 0.44], [0.32, 0.55], [-0.32, 0.55], [-0.32, 0.44], [-0.25, 0.42], [-0.25, -1.4]].reverse(), EDGE.map(([x, z]) => [x, TERRACE + 0.05, z])); // prettier-ignore
    if (!g.fine) return;
    // a compass laid into the floor: eight points, the long one to the north
    g.solid(false)
      .push()
      .move(5, up + 0.012, 83.5);
    const ring = (r) => Array.from({ length: 40 }, (_, i) => [r * cos((-i / 40) * 2 * PI), r * sin((-i / 40) * 2 * PI)]);
    g.ink('terrazzo', 0x8a5a48, { age: 0.4 }).flat(ring(3.4), 0).ink('terrazzo', 0xe0d4bc, { age: 0.4 }).flat(ring(3.15), 0.004);
    for (const [n, l, w, dark, pale] of [[4, 2.1, 0.5, 0x4a6a78, 0xa8c0c4], [4, 3, 0.62, 0x7a2f24, 0xd8a860]]) for (let i = 0; i < n; i++) { g.push().turn(i * 90 + (l < 3 ? 45 : 0)).move(0, l < 3 ? 0.008 : 0.012, 0); const q = l + (l === 3 && i === 2 ? 0.6 : 0); g.ink('terrazzo', dark).tri([0, 0, 0], [0, 0, q], [w, 0, w]).ink('terrazzo', pale).tri([0, 0, 0], [-w, 0, w], [0, 0, q]).pop(); } // prettier-ignore
    g.pop().solid(true);
    [['fruit', 21, 74.6, 215, 0xd8443a], ['food', 17.4, 72.4, 208, 0xe8a030], ['food', 13, 70.4, 205, 0x2a8a7a]].forEach(([goods, x, z, a, colour], i) => g.nook((g) => g.at(x, up, z, a - 180, 1, (g) => stall(g, 2.3, { goods, cover: 'parasol', colour, seed: i + 4 })), 26)); // prettier-ignore
    for (const [x, z, a] of [[-12, 78, -100], [-7.4, 89, -140], [6, 94.4, 180], [18, 92.4, 160]]) g.at(x, up, z, a + 180, 1, (g) => bench(g, 2.2)); // prettier-ignore
    for (const [x, z] of [[-13.4, 64.6], [27.4, 80.8], [6.6, 68.6], [12.4, 71]]) g.at(x, up, z, 0, 1, (g) => pot(g, 0.8)); // prettier-ignore
    for (const [x, z, a] of [
      [-15.6, 80, -100],
      [0, 96, 188],
      [20, 93.4, 150],
    ])
      g.at(x, up, z, a, 1, telescope);
    // what people have put down beside them on the wall: bottles, a flask, a bag, slippers under it
    if (g.close) for (let i = 0; i < 26; i++) { const e = 1 + (i * 7) % 10, k = rough(i * 3.3, 2), [a, b] = [EDGE[e], EDGE[e + 1]], x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; i % 3 ? g.ink('glaze', [0xe8f0f0, 0xd8542a, 0x3a8a5a][i % 3 + (i % 2)] ?? 0x3a8a5a).at(x, TERRACE + 0.6, z, 0, 1, (g) => g.round([[0.035, 0], [0.035, 0.15], [0.014, 0.19], [0.014, 0.22], [0, 0.22]], 7)) : g.ink('cloth', [0x2a3a5a, 0xc87a3a, 0x5a5a4a][i % 4] ?? 0x4a3a3a).at(x, TERRACE + 0.6, z, i * 40, 1, (g) => g.box(0, 0, 0, 0.34, 0.24, 0.2, { top: 0.75 })); } // prettier-ignore
    for (const [x, z] of L.slice(0, 4)) g.at(x, up, z, 0, 1, (g) => lampPost(g, 3.4));
  });

  // ---- the ways, the trail down the back of the cape, and what stands along them ----
  P.part('ways', { near: 420, solid: false, cast: false }, (g) => {
    const o = {
      mat: 'slabs',
      colour: 0xa8957e,
      edge: g.fine ? 0.1 : 0,
      lift: 0.09,
      ink: { age: 0.5 },
    };
    // the car park: worn concrete round its lane, drains across it
    P.paving(g, [[73.4, -76], [79.2, -96.4], [114, -101], [108, -66], [95.6, -18], [84, -20], [77.4, -40]], { mat: 'concrete', colour: 0x8c8982, ink: { age: 0.8 }, lift: 0.07, cell: 3 }); // prettier-ignore
    P.path(g, [[1.7, -13.5], [1.6, -4], [1.4, 7.2], [3.4, 24], [6, 42], [9, 56], [9.6, 69]], 3, { ...o, smooth: 2 }); // prettier-ignore
    P.path(g, [[-15, 10], [-14.6, 30], [-14.8, 48], [-14.4, 62.5]], 3.4, o); // prettier-ignore
    P.path(g, [[-15, 10], [-18.6, -4.4], [-23.8, -14.8], [-23.8, -19.3], [-21.8, -52.4]], 3.4, o); // prettier-ignore
    P.path(g, [[-23.8, -19.3], [-12.4, -21.7]], 2.4, o); // prettier-ignore
    P.path(g, [[-2.4, -37], [-9.1, -38.6], [-13.1, -61.1], [-5.4, -72.5], [-2.9, -81.6], [6.9, -99.5], [24.6, -93.4], [61.7, -81.1], [75, -77.1]], 2.2, { ...o, edge: 0 }); // prettier-ignore
    P.path(g, [[8, 50], [20, 47.4], [28, 48]], 2.4, o); // prettier-ignore
    P.path(g, TRAIL, 1.5, {
      mat: 'gravel', // trodden earth with grit in it
      colour: 0x97734c,
      ink: { age: 0.35 },
      // the land is drawn in larger triangles than the way: with less lift it comes up through it in shards
      lift: LIFT,
      smooth: g.fine ? 4 : 0,
      step: g.fine ? 1.5 : 6,
    });
  });
  // the trail is trodden, not cut: tufts from both sides reach over its edge, thick here and sparse there
  const TUFTS = [];
  TRAIL.slice(1).forEach((b, i) => {
    const a = TRAIL[i], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; // prettier-ignore
    for (let q = 0.2; q < l; q += 0.34)
      for (const m of [-1, 1]) {
        const n = TUFTS.length + i * 31 + q * 7, r = (k) => { const v = sin(n * 12.9898 + k * 78.233 + m) * 43758.5453; return v - Math.floor(v); }; // prettier-ignore
        const x = a[0] + d[0] * q, z = a[1] + d[1] * q; // prettier-ignore
        if (r(1) > 0.3 + 0.65 * rough(x * 0.21 + m * 5, z * 0.21)) continue;
        const e = m * (0.58 + 0.42 * r(2)), X = x - d[1] * e, Z = z + d[0] * e; // prettier-ignore
        // its blades lean over the way, more or less
        TUFTS.push([X, y(X, Z) + 0.1, Z, (atan2(d[1] * m, -d[0] * m) * 180) / PI + 70 * (r(3) - 0.5), 0.7 + 0.8 * r(4), [0x7d8a35, 0x94903f, 0x66782c, 0xa8964a][Math.floor(r(5) * 4)]]);
      }
  }); // prettier-ignore
  // stones the feet have laid bare, mostly at the sides
  const STONES = [];
  TUFTS.forEach(([x, , z], i) => {
    if (i % 9 !== 4) return;
    const v = sin(i * 7.77) * 43758.5453, r = v - Math.floor(v), s = 0.05 + 0.07 * r * r; // prettier-ignore
    STONES.push([x, y(x, z) + 0.06, z, i * 77, [s * 1.6, s * 0.8, s * 1.25], [0x8d8172, 0x9c8a70, 0x7a7266][i % 3], 0.4]);
  });
  P.copies('stones in the trail', { near: 9, close: 0, far: 45, cast: false }, (g) => {
    const Q = [[1, 0.1], [0.35, 0.95], [-0.6, 0.75], [-0.95, -0.15], [-0.3, -0.9], [0.65, -0.7]]; // prettier-ignore
    g.solid(false).ink('granite', COPY).loft([[1, -0.6], [0.94, 0.25], [0.5, 0.75], [0.02, 0.8]], Q);
  }, STONES); // prettier-ignore
  P.copies('tufts by the trail', { near: 9, close: 0, far: 55, cast: false }, (g) => {
    const n = g.far ? 5 : g.fine ? 13 : 8; // prettier-ignore
    g.solid(false).ink('plain', COPY, { glow: 0.55 });
    for (let i = 0; i < n; i++) {
      const A = i * 2.4, r = 0.05 + 0.012 * (i % 6), u = [sin(A) * r * 1.5, cos(A) * r], h = 0.17 + 0.05 * ((i * 5) % 4), out = [sin(A) * 0.12, 0.1 + cos(A) * 0.09 + 0.02 * (i % 4)], w = 0.011; // prettier-ignore
      const p = [u[0], -0.08, u[1]], c = [u[0] + out[0] * 0.4, h * 0.72, u[1] + out[1] * 0.4], t = [u[0] + out[0] * 1.2, h, u[1] + out[1] * 1.5], s = [cos(A) * w, -sin(A) * w]; // prettier-ignore
      const L = [p[0] - s[0], p[1], p[2] - s[1]], R = [p[0] + s[0], p[1], p[2] + s[1]], l = [c[0] - s[0] * 0.8, c[1], c[2] - s[1] * 0.8], q = [c[0] + s[0] * 0.8, c[1], c[2] + s[1] * 0.8]; // prettier-ignore
      g.quad(L, R, q, l).quad(R, L, l, q).tri(l, q, t).tri(q, l, t);
    }
  }, TUFTS); // prettier-ignore
  // a rail along the way on the western edge
  const LINE = [[-24.4, -52], [-26.4, -20], [-21, -5], [-17.6, 10], [-17.2, 30], [-17.4, 48], [-17.4, 61]], posts = []; // prettier-ignore
  LINE.slice(1).forEach((b, i) => { const a = LINE[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.6); for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; posts.push([x, y(x, z), z, atan2(b[0] - a[0], b[1] - a[1]) * (180 / PI)]); } }); // prettier-ignore
  P.part('along the way', { near: 170, close: 20 }, (g) => {
    g.ink('wash', 0xf2ede0, { age: 0.6 });
    if (g.fine) for (const [x, b, z, a] of posts) g.at(x, b - 0.3, z, a, 1, (g) => g.box(0, 0, 0, 0.2, 1.3, 0.2));
    for (const h of g.fine ? [0.45, 0.88] : [0.88]) g.tube(posts.map(([x, b, z]) => [x, b + h, z, 0.05]), g.sides(6, 3)); // prettier-ignore
    g.at(15.4, y(15.4, 34) - 0.1, 34.1, -90, 1, (g) => { g.ink('wash', 0xeee4d0, { age: 0.4 }).box(0, -0.8, 0, 10.2, 3.8, 4.4); pyramid(g, 11.6, 5.8, 2.9, 1.7, 6, 0.2, { field: 0xa04a2c }); if (g.fine) { g.ink('teak', 0x4a6a7a); for (const x of [-3.4, 3.4]) g.box(x, 0, 2.22, 0.95, 2.05, 0.06); g.ink('room', 0x506a70, { seed: 0.3 }).box(0, 0.95, 2.2, 3, 1.2, 0.05); } }); // prettier-ignore
    [['cloth', 27, -30.4, 0x3a6ab0], ['fruit', 31.4, -32.8, 0x4a9a4a], ['food', 35.8, -35.2, 0xd8443a], ['cloth', 40.2, -37.6, 0xe8a030]].forEach(([goods, x, z, colour], i) => g.nook((g) => g.at(x, y(x, z), z, -28, 1, (g) => stall(g, 2.8, { goods, cover: 'awning', colour, seed: i + 11 })), 20)); // prettier-ignore
    if (g.fine) for (const [x, z] of L.slice(4)) g.at(x, y(x, z), z, 0, 1, (g) => lampPost(g, 3.4));
  });
  for (const [x, z] of L) P.lamp(x, y(x, z) + 3.4, z, 0.6, 0xffdca8);

  // ---- the cape: palms along its back, rock where it meets the sea, the last crags ----
  const palms = [], back = [[-50, 100], [-20, 104], [-14, 130], [-34, 180], [-50, 240], [-90, 300], [-140, 345], [-190, 400], [-250, 432], [-280, 420], [-180, 345], [-140, 300], [-128, 250], [-100, 200], [-92, 150]]; // prettier-ignore
  P.scatter(back, 8.5, (x, z, q, r) => palms.push([x, y(x, z), z, r() * 360, 0.66 + 0.7 * r() ** 1.3]), { seed: 5, keep: (x, z) => y(x, z) > SEA + 9 && rough(x * 0.035 + 3, z * 0.035) > 0.44 && offTrail(x, z) > 2.4 }); // prettier-ignore
  for (const [x, z, s] of [[-24, 86, 1.05], [-27, 70, 0.9], [34, 88, 1], [37, 79, 0.85], [31, 70, 1.1], [-30, 44, 0.9], [-28, 20, 1], [22, 60, 0.95], [-33, 92, 0.8], [-38, 110, 1.1], [-31, 121, 0.7], [-52, 128, 0.95], [-46, 98, 1.15]]) palms.push([x, y(x, z), z, x * 31, s]); // prettier-ignore
  // tall grass, gold in the dry months, over the back and down the western side; the trail is trodden into it
  const FIELD = place.ground.find((q) => q.kind === 3).poly,
    TOP = place.pads[3].poly;
  P.part('meadow', { near: 420, close: 0, solid: false, cast: false }, (g) => {
    const s = g.fine ? 3 : 11, lift = g.fine ? 0.8 : 1.6, id = new Map(), X0 = -306, Z0 = -72, n = Math.ceil(376 / s), m = Math.ceil(536 / s), H = new Map(); // prettier-ignore
    const h = (i, j) => { const k = i * 4096 + j; if (!H.has(k)) H.set(k, y(X0 + i * s, Z0 + j * s)); return H.get(k); }; // prettier-ignore
    // q: how far from the trail, for the shader, which opens the grass there and near the eye, where the blades of the land take over
    const v = (i, j) => { const k = i * 4096 + j; if (!id.has(k)) { const N = [h(i - 1, j) - h(i + 1, j), 2 * s, h(i, j - 1) - h(i, j + 1)], l = hypot(...N), x = X0 + i * s, z = Z0 + j * s; let d = 6; for (let t = 1; t < TRAIL.length; t++) d = Math.min(d, toLine(TRAIL[t - 1], TRAIL[t], x, z)); FIELD.forEach((p, t) => (d = Math.min(d, 0.5 * toLine(FIELD.at(t - 1), p, x, z)))); g.ink('lawn', 0x8f8440, { p: 0.55, q: d / 6, age: 0.8 }); id.set(k, g.v([x, h(i, j) + lift, z], N.map((q) => q / l), x, -z)); } return id.get(k); }; // prettier-ignore
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const x = X0 + (i + 0.5) * s, z = Z0 + (j + 0.5) * s; // prettier-ignore
      if (!inside(FIELD, x, z) || inside(TOP, x, z)) continue;
      const q = [h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)], low = Math.min(...q); // prettier-ignore
      // where it is steep, and down by the shore, the shader wears it away to bare rock
      if (low < SEA + 1.2 || max(...q) - low > s * 5) continue;
      g.face(v(i, j), v(i, j + 1), v(i + 1, j)), g.face(v(i + 1, j), v(i, j + 1), v(i + 1, j + 1));
    }
  }); // prettier-ignore
  // the country's own sugar palms, eight to seventeen metres high
  for (const [x, , z, turn, s] of palms) P.tree('sugar', x, z, 12.4 * s, { turn, lamp: 0 });
  // bushes in the grass, thicker towards the wind's lee in the east
  const BUSH = [[-60, 100], [40, 104], [54, 150], [0, 180], [-60, 250], [-110, 310], [-190, 396], [-260, 424], [-190, 350], [-130, 250], [-110, 150]]; // prettier-ignore
  let bush = 0;
  P.scatter(BUSH, 15, (x, z, q, r) => P.tree(q > 0.86 ? 'tamarind' : 'shrub', x, z, q > 0.86 ? 4 + 2 * r() : 0.9 + 1.5 * r(), { turn: bush++ * 61, wide: 5 }), { seed: 8, keep: (x, z) => y(x, z) > SEA + 8 && rough(x * 0.03 + 9, z * 0.03) + (x > -20 ? 0.12 : 0) > 0.52 && hypot(x + 4, z - 90) > 28 && offTrail(x, z) > 3 }); // prettier-ignore
  let line = null; // the shore, found once and only where models are worked out
  const foot = () => (line ??= shore(y, SEA, [-315, -65, 75, 475]));
  const HALVES = [[0, 0.5], [0.5, 1]]; // prettier-ignore
  HALVES.forEach(([a, b], i) =>
    P.part('cliffs ' + (i + 1), { near: 620, close: 0 }, function* (g) {
      const F = foot();
      for (const [p, q] of [[a, (a + b) / 2], [(a + b) / 2, b]]) (cliff(g, y, SEA, F, p, q), yield); // prettier-ignore
      if (g.fine) for (const [x, h, z, s, k] of fallen(y, SEA, F)) if (k / F.length >= a && k / F.length < b) g.at(x, h, z, k * 77, [s * (0.8 + 0.6 * rough(k, 1)), s * (0.5 + 0.7 * rough(k, 2)), s], (g) => boulder(g, [0x8a7d6c, 0x7a6a56, 0x776c60, 0x94826a][k % 4])); // prettier-ignore
      if (!i) return;
      crag(g, [-256, 420], [-338, 520], [21, 8], [17, 4], SEA, 2);
      crag(g, [-236, 428], [-262, 486], [13, 6], [12, 2.6], SEA, 5);
      crag(g, [-352, 534], [-366, 552], [6, 4], [5, 2], SEA, 8);
      crag(g, [-128, 150], [-164, 172], [15, 6], [9, 2.4], SEA, 11);
      crag(g, [-8, 196], [24, 226], [13, 6], [8, 2.4], SEA, 14);
    }),
  );
  // rock that stands up out of the western shore, in three stretches
  for (const k of [0, 1, 2]) P.part('outcrops ' + (k + 1), { near: 260, close: 0 }, function* (g) { const all = outcrops(foot()), n = Math.ceil(all.length / 3); yield* standing(g, SEA, all.slice(k * n, k * n + n)); }); // prettier-ignore
  // the green flash: a screen far out in the west that shows nothing for all but a few seconds of the day
  P.moves('green flash', { at: [0, SEA, 0], far: 3000, cast: false }, (g) => { const R = 1500; g.ink('plain', 0xffffff, { p: 1, q: 1 }); for (let a = 230; a < 310; a += 10) { const [p, q] = [a, a + 10].map((d) => [R * sin((d * PI) / 180), -R * cos((d * PI) / 180)]); g.quad([p[0], -20, p[1]], [q[0], -20, q[1]], [q[0], 140, q[1]], [p[0], 140, p[1]], { E: false }); } }, () => {}); // prettier-ignore

  // ---- trees, people, boats, sounds ----
  const T = [['frangipani', 13, -22, 5], ['frangipani', -13, -32, 4.6], ['coconut', 20, -10, 11], ['coconut', 26, -4, 10], ['tamarind', 16, 14, 8], ['shrub', -8, 20, 2], ['shrub', 9, 16, 2.2], ['shrub', 12, 58, 2], ['flame', 30, 26, 8], ['frangipani', 24, 38, 4.5], ['coconut', 52, 42, 9], ['shrub', 26, 57, 1.8], ['royal', -4, -84, 9], ['mango', 34, -72, 9]]; // prettier-ignore
  T.forEach(([k, x, z, h], i) => P.tree(k, x, z, h, { turn: i * 47 }));
  P.walk([[1.6, -12], [2, 8], [6, 42], [9.4, 60], [9.2, 66.5, 1], [5, 78, 1], [-8, 84, 1], [-13, 72, 1], [-14.4, 64.5, 1], [-15, 56], [-15, 40], [-15, 12]].map(([x, z, on]) => [x, on ? up : y(x, z) + 0.03, z]), { width: 2.2, perMetre: 0.14 }); // prettier-ignore
  P.walk(
    TRAIL.filter((_, i) => i % 2 === 0),
    { width: 0.8, perMetre: 0.035 },
  );
  P.walk(
    [
      [70, -78],
      [40, -88],
      [8, -98],
      [-4, -76],
      [-12, -60],
      [-8, -39],
    ],
    { width: 1.6, perMetre: 0.06 },
  );
  // the car park below, on its real outline: minibuses with their noses to the hedge, waiting for the sun to go down
  const VAN = [0xf2f0ea, 0xd8dadb, 0xf2f0ea, 0x9aa2a8, 0xf4f2ec, 0xe8e2d2, 0x2c3440]; // prettier-ignore
  P.copies('minibus', { near: 45, close: 0, far: 420, solid: true }, (g) => minibus(g, COPY), Array.from({ length: 11 }, (_, i) => i).filter((i) => i !== 6).map((i) => { const z = -90 + i * 3.4, x = 5.9 + 0.5 * rough(i, 3) + (z < -77 ? 80 - ((z + 94) * 5) / 17 : z < -65 ? 75 + (z + 77) / 6 : 77 + (z + 65) * 0.4); return [x, y(x, z) + 0.02, z, -90 + 4 * (rough(i, 5) - 0.5), 1, VAN[i % 7]]; })); // prettier-ignore
  // Everybody waits for the sun, two hundred of them: in a row on the wall, two and three deep behind it, and out on the grass. It goes down
  // between 246 and 294 degrees from north, by the season
  const day = (Date.now() / 864e5 + 10) % 365.25, set = 270 - 23.6 * cos((day / 365.25) * 2 * PI), west = 180 - set; // prettier-ignore
  // The sun goes down between 18:12 and 18:48. The first come at half past four, from a quarter to six it is full, half an hour after sunset the last
  // have gone; by day only a few stand about. hours and snap (a phone held up now and then): see kit/place.js
  const down = 18.5 - 0.3 * cos((day / 365.25) * 2 * PI);
  const stay = (i, k) => ({
    hours: [16.5 + 1.25 * rough(i * 1.7, k), down + 0.2 + 0.3 * rough(i * 2.3, k + 5)].map((h) => Math.round(h * 10) / 10),
  });
  const SNAP = { share: 0.5, hours: [17.5, Math.round((down + 0.2) * 10) / 10] };
  const wall = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((i) => [0.14, 0.38, 0.66, 0.88].map((k, j) => { if (rough(i * 3 + j, 4) < 0.22) return null; const [a, b] = [EDGE[i], EDGE[i + 1]], nx = b[1] - a[1], nz = -(b[0] - a[0]), out = atan2(-nx, -nz) * (180 / PI), t = ((west - out + 540) % 360) - 180; return [a[0] + (b[0] - a[0]) * k, TERRACE + 0.6, a[1] + (b[1] - a[1]) * k, out + max(-55, Math.min(55, t))]; }).filter(Boolean)); // prettier-ignore
  for (let k = 0; k < 5; k++)
    P.seat(
      wall.filter((_, i) => i % 5 === k),
      { snap: SNAP, ...(k ? stay(k, 31) : {}) },
    );
  [[-15, 70, 5, 1.4], [-15, 76, 6, 1.5], [-13, 82, 7, 1.7], [-10, 87, 7, 1.8], [-5, 91, 7, 1.8], [1, 94, 6, 1.6], [-9, 79, 5, 2], [-3, 85, 5, 2.2], [9, 94, 5, 1.8], [16, 91, 4, 1.8], [-4, 72, 5, 1.6], [2, 80, 4, 1.5], [9, 86, 5, 1.7], [15, 81, 4, 1.6], [21, 86, 5, 1.8], [11, 76, 3, 1.2], [-12, 80, 7, 1.7], [-8.5, 84.6, 7, 1.7], [-5.4, 88, 6, 1.5], [-1.6, 91, 7, 1.6], [4.6, 93, 7, 1.7], [7.6, 90, 6, 1.6], [12.6, 92.8, 7, 1.6], [19.4, 90, 6, 1.6], [24, 86.6, 6, 1.5], [25.6, 82.4, 5, 1.5], [-13, 67, 4, 1.4]].forEach(([x, z, n, r], i) => P.crowd(x, z, n, r, { y: up, turn: west, snap: SNAP, ...(i % 9 === 4 ? {} : stay(i, 47)) })); // prettier-ignore
  // friends who sit on the warm tiles
  P.seat([[-9, 74], [-8.1, 74.7], [-7.4, 75.6], [4.2, 90], [5.1, 90.4], [6.1, 90.5], [13.2, 88.6], [14.1, 88.4]].map(([x, z], i) => [x, up + 0.12, z, west + 26 * (rough(i, 2) - 0.5)])); // prettier-ignore
  for (const [x, z, n, r] of [
    [-28, 100, 4, 2],
    [-36, 124, 5, 2.5],
    [-45, 146, 4, 2],
    [-60, 190, 4, 2],
    [-80, 222, 3, 2],
    [-108, 278, 3, 2],
    [-250, 416, 5, 3],
  ])
    // each on the ground under the own feet
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + x,
        d = r * Math.sqrt((k + 0.4) / n);
      const X = x + d * cos(a), Z = z + d * sin(a); // prettier-ignore
      P.crowd(X, Z, 1, 0.05, { y: P.ground(X, Z) + (onTrail(X, Z) ? LIFT : 0), turn: west + 30 * (rough(k * 3 + x, 7) - 0.5) });
    }
  P.crowd(sx, sz + 9, 5, 2, { y: sy + 0.05, turn: 180 });
  [[-215, 130, 0.4], [-238, 168, 0.9], [-205, 205, 0.1]].forEach(([x, z, a], i) => P.moves('long-tail ' + i, { at: [x, SEA, z], far: 900, cast: false }, (g) => boat(g, 10.5, { colour: [0xe0a030, 0x2a7ab0, 0x3a9a5a][i] }), (o, t) => { o.position.y = SEA + 0.07 * sin(t * 0.9 + i * 2); o.rotation.set(0.02 * sin(t * 0.7 + i), a + 0.15 * sin(t * 0.07 + i), 0.035 * sin(t * 1.1 + i * 2)); })); // prettier-ignore
  // two yachts on a slow round before the cape: where they are depends on the clock alone
  [[-560, 620, 260, 0.012, 0], [-700, 260, 200, 0.015, 2.4]].forEach(([cx, cz, r, w, f], i) => P.moves('yacht ' + i, { at: [cx, SEA, cz], far: 2600, cast: false }, yacht, (o, t) => { const a = t * w + f; o.position.set(cx + r * cos(a), SEA + 0.12 * sin(t * 0.8 + i), cz + r * 1.4 * sin(a)); o.rotation.set(0, atan2(-r * sin(a), r * 1.4 * cos(a)), 0.1 + 0.02 * sin(t * 0.6)); })); // prettier-ignore
  P.sound('water', -150, SEA + 4, 200, { r: 120, gain: 0.5 });
  P.sound('water', -290, SEA + 4, 440, { r: 90, gain: 0.7 });
  P.sound('birds', 10, 4, 10, { r: 60, gain: 0.35 });
  P.sound('bell', sx, sy + 3, sz, { r: 26, gain: 0.25 });
  P.point({ id: 'sunset', name: 'The terrace of the evening', local: 'จุดชมพระอาทิตย์ตก', x: 0, z: 90, r: 9, kind: 'view', about: 'Every evening the wall fills with people who wait for the sun to touch the sea. On clear days the outline of far islands stands under it.' }); // prettier-ignore
  P.point({ id: 'elephants', name: 'Brahma and the elephants', local: 'ศาลพระพรหม', x: sx, z: sz + 8.6, r: 5, kind: 'shrine', about: 'Whoever has had a wish granted here brings an elephant, of wood, stone or plaster. By now there are hundreds, in rings round the four-faced god.' }); // prettier-ignore
  P.point({ id: 'lighthouse', name: 'The lighthouse', local: 'ประภาคารแหลมพรหมเทพ', x: LIGHT[0] - LONG - 2.4, z: LIGHT[1], r: 5, kind: 'door', about: 'Built in 1996, some fifteen metres high, with a small museum of the sea in the hall at its foot. A stair behind leads up to the terrace round the tower.' }); // prettier-ignore
  P.point({ id: 'last-rock', name: 'The last rocks', local: 'ปลายแหลม', x: -258, z: 421, r: 10, kind: 'view', about: 'The end of the path and of the island. The old name on sailors’ charts was Jungceylon, and this was the corner they steered by.' }); // prettier-ignore
  void ROOF;
}
