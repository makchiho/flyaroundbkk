// Promthep Cape: the terrace over the sea, the round shrine of Brahma among its elephants, the lighthouse, the path to the last rocks.
// Relied on: outlines, paths and heights of the open map and the open height model; the published height of the lighthouse (50 feet) and year (1996).
// Worked out or guessed: the lighthouse's openings and ornament, the tiers of the shrine, where each palm and boulder stands.
import { hall, stair, tower, museum, ROOF, LANTERN, FLOOR, LONG, HIGH } from './lighthouse.js';
import { sugarPalm, boulder, crag, brahma, telescope, yacht, rough } from './things.js';
import { column } from '../kit/halls.js';
import { pyramid } from '../kit/roof.js';
import { elephant } from '../kit/figures.js';
import { bench, pot, lampPost } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { boat } from '../kit/town.js';
import { square, indented } from '../kit/outline.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { PI, sin, cos, atan2, max, hypot } = Math;
const SEA = -42.3; // the sea lies so far under the way up
const LIGHT = [40, 48], LEVEL = 7.6, SHRINE = [-0.5, -25.6], TERRACE = 15.7; // prettier-ignore
const TRAIL = [[-15, 60], [-23, 64], [-27, 79], [-18, 81], [-19, 88], [-20, 95], [-27, 97], [-30, 102], [-22, 106], [-22, 112], [-25, 116], [-40, 132], [-44, 146], [-49, 155], [-54, 161], [-54, 171], [-52, 174], [-57, 181], [-62, 186], [-69, 202], [-78, 207], [-80, 216], [-77, 226], [-81, 231], [-89, 260], [-105, 274], [-113, 284], [-125, 302], [-144, 322], [-159, 346], [-191, 380], [-211, 391], [-240, 410], [-262, 424]]; // prettier-ignore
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

export function build(P) {
  const y = P.ground, sea = (x, z) => y(x, z) < SEA + 0.35; // prettier-ignore
  P.flood(0xffd8a0, 0.7, 24);

  // ---- the lighthouse ----
  const at = (g, f) => g.at(LIGHT[0], LEVEL, LIGHT[1], 0, 1, f);
  P.part('lighthouse hall', { near: 240, close: 24 }, (g) => at(g, hall));
  P.part('lighthouse stair', { near: 160, close: 20 }, (g) => at(g, stair));
  P.part('lighthouse tower', { near: 340, close: 34 }, (g) => at(g, tower));
  P.part('museum', { near: 40, close: 14 }, (g) => { if (g.fine) at(g, museum); }); // prettier-ignore
  P.part('lighthouse steps', { near: 140 }, (g) => { for (let i = 0; i < 4; i++) g.ink('granite', undefined, { age: 0.3 }).box(LIGHT[0] - LONG - 0.35 - 1.1 + i * 0.16, LEVEL - 0.2, LIGHT[1], 2.4 - i * 0.32, 0.2 + ((i + 1) * FLOOR) / 5, 4 - i * 0.3, { no: 'x' }); }); // prettier-ignore
  P.moves('lens', { at: [LIGHT[0], LEVEL + LANTERN, LIGHT[1]], far: 2600 }, (g) => g.ink('lamp', 0xfff0c8, { p: 1 }).both((g) => g.ball(0.18, 0, 0, 0.3, 0.42, 0.1, 10)).ink('bronze').box(0, -0.62, 0, 0.3, 0.3, 0.3), (o, t) => { o.rotation.y = t * 0.7; }); // prettier-ignore
  P.lamp(LIGHT[0], LEVEL + LANTERN + 0.2, LIGHT[1], 1.4, 0xfff0d0);
  for (const x of [-7, -2]) P.lamp(LIGHT[0] + x, LEVEL + FLOOR + HIGH - 0.6, LIGHT[1], 0.8, 0xffe0b0, { spark: false, r: 9 });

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
  });
  P.part('image', { near: 70, close: 7 }, (g) => g.at(sx, sy + 2.25, sz, 0, 1, (g) => brahma(g, 1.9)));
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
  P.copies('elephant', { near: 40, close: 9, far: 150, solid: true }, (g) => !g.fine ? g.ink('stucco', COPY, { glow: 0.3, age: 0.35 }).box(0, 0, -0.1, 0.42, 1, 0.85, { no: 'Y' }).box(0, 0.35, 0.5, 0.34, 0.6, 0.35, { no: 'zY' }) : elephant(g, 1, { skin: 'stucco', colour: COPY, saddle: true, o: { glow: 0.3, age: 0.35 } }), herd); // prettier-ignore
  P.part('two great elephants', { near: 120, close: 16 }, (g) => { for (const s of [-1, 1]) g.at(sx + s * 2.4, sy + 0.05, sz + 10.4, 0, 1, (g) => { g.ink('wash', 0xf0e8d8, { age: 0.3 }).box(0, 0, 0, 1.5, 0.5, 2.6); g.at(0, 0.5, 0, 0, 1, (g) => elephant(g, 1.75, { skin: 'stucco', colour: 0x6a6862, saddle: true })); }); }); // prettier-ignore

  // ---- the terrace over the sea, its wall to sit on, the ways ----
  P.part('terrace', { near: 260, close: 26 }, (g) => {
    P.paving(g, [[-15.8, 62.4], [-17.6, 78], [-10.6, 92], [2, 97.8], [16, 96.8], [26.8, 89.8], [29.6, 80.2], [18.8, 72.4], [2, 66.4]].reverse(), { mat: 'slabs', colour: 0xc8b8a0, ink: { age: 0.3 }, lift: 0.05 }); // prettier-ignore
    g.ink('wash', 0xf4efe2, { age: 0.35, glow: 0.7 }).sweep([[-0.25, -1.4], [0.25, -1.4], [0.25, 0.42], [0.32, 0.44], [0.32, 0.55], [-0.32, 0.55], [-0.32, 0.44], [-0.25, 0.42], [-0.25, -1.4]].reverse(), EDGE.map(([x, z]) => [x, TERRACE + 0.05, z])); // prettier-ignore
  });
  // a compass laid into the floor: eight points, the long one to the north
  P.part('compass', { near: 90, solid: false }, (g) => {
    if (!g.fine) return;
    g.push().move(5, TERRACE + 0.065, 83.5);
    const ring = (r) => Array.from({ length: 40 }, (_, i) => [r * cos((-i / 40) * 2 * PI), r * sin((-i / 40) * 2 * PI)]);
    g.ink('terrazzo', 0x8a5a48).flat(ring(3.4), 0).ink('terrazzo', 0xe0d4bc).flat(ring(3.15), 0.004);
    for (const [n, l, w, dark, pale] of [[4, 2.1, 0.5, 0x4a6a78, 0xa8c0c4], [4, 3, 0.62, 0x7a2f24, 0xd8a860]]) for (let i = 0; i < n; i++) { g.push().turn(i * 90 + (l < 3 ? 45 : 0)).move(0, l < 3 ? 0.008 : 0.012, 0); const q = l + (l === 3 && i === 2 ? 0.6 : 0); g.ink('terrazzo', dark).tri([0, 0, 0], [0, 0, q], [w, 0, w]).ink('terrazzo', pale).tri([0, 0, 0], [-w, 0, w], [0, 0, q]).pop(); } // prettier-ignore
    g.pop();
  });
  P.part('ways', { near: 240, solid: false }, (g) => {
    const o = { mat: 'slabs', colour: 0xb8a48c, edge: g.fine ? 0.1 : 0, lift: 0.05 };
    P.path(
      g,
      [
        [1.7, -13.5],
        [1.6, -4],
        [1.4, 7.2],
        [3.4, 24],
        [6, 42],
        [9, 56],
        [9.6, 69],
      ],
      3,
      { ...o, smooth: 2 },
    );
    P.path(
      g,
      [
        [-24, 15],
        [-15, 10],
        [-14.6, 30],
        [-14.8, 48],
        [-14.4, 62.5],
      ].slice(1),
      3.4,
      o,
    );
    P.path(g, [[-23.8, 0.7], [-12.4, -20.6]].slice(0, 0).concat([[-15, 10], [-18.6, -4.4], [-23.8, -14.8], [-23.8, -19.3], [-21.8, -52.4]]), 3.4, o); // prettier-ignore
    P.path(
      g,
      [
        [-23.8, -19.3],
        [-12.4, -21.7],
      ],
      2.4,
      o,
    );
    P.path(g, [[-2.4, -37], [-9.1, -38.6], [-13.1, -61.1], [-5.4, -72.5], [-2.9, -81.6], [6.9, -99.5], [24.6, -93.4], [61.7, -81.1], [75, -77.1]], 2.2, { ...o, edge: 0 }); // prettier-ignore
    P.path(
      g,
      [
        [8, 50],
        [20, 47.4],
        [28, 48],
      ],
      2.4,
      o,
    );
  });
  P.part('trail', { near: 420, solid: false }, (g) => P.path(g, TRAIL, 1.3, { mat: 'mud', colour: 0xa8845c, lift: 0.045, smooth: g.fine ? 2 : 0, step: g.fine ? 3 : 6 })); // prettier-ignore
  // a rail along the way on the western edge
  const LINE = [[-24.4, -52], [-26.4, -20], [-21, -5], [-17.6, 10], [-17.2, 30], [-17.4, 48], [-17.4, 61]], posts = []; // prettier-ignore
  LINE.slice(1).forEach((b, i) => { const a = LINE[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.6); for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; posts.push([x, y(x, z), z, atan2(b[0] - a[0], b[1] - a[1]) * (180 / PI)]); } }); // prettier-ignore
  P.copies('post', { near: 80, far: 420, solid: false }, (g) => g.ink('wash', 0xf2ede0, { age: 0.4 }).box(0, -0.3, 0, 0.2, 1.3, 0.2, g.fine ? {} : { no: 'yY' }), posts); // prettier-ignore
  P.part('rail', { near: 160 }, (g) => { g.ink('wash', 0xf2ede0, { age: 0.4 }); for (const h of g.fine ? [0.45, 0.88] : [0.88]) g.tube(posts.map(([x, b, z]) => [x, b + h, z, 0.05]), g.sides(6, 3)); }); // prettier-ignore
  P.part('small house', { near: 120, close: 18 }, (g) => g.at(15.4, y(15.4, 34) - 0.1, 34.1, -90, 1, (g) => { g.ink('wash', 0xeee4d0, { age: 0.4 }).box(0, -0.8, 0, 10.2, 3.8, 4.4); pyramid(g, 11.6, 5.8, 2.9, 1.7, 6, 0.2, { field: 0xa04a2c }); if (g.fine) { g.ink('teak', 0x4a6a7a); for (const x of [-3.4, 3.4]) g.box(x, 0, 2.22, 0.95, 2.05, 0.06); g.ink('room', 0x506a70, { seed: 0.3 }).box(0, 0.95, 2.2, 3, 1.2, 0.05); } })); // prettier-ignore

  // ---- stalls, seats, lamps ----
  P.part('stalls', { near: 90, close: 14 }, (g) => {
    [['fruit', 21, 74.6, 215, 0xd8443a], ['food', 17.4, 72.4, 208, 0xe8a030], ['food', 13, 70.4, 205, 0x2a8a7a]].forEach(([goods, x, z, a, colour], i) => g.at(x, TERRACE + 0.05, z, a - 180, 1, (g) => stall(g, 2.3, { goods, cover: 'parasol', colour, seed: i + 4 }))); // prettier-ignore
    [['cloth', 27, -30.4, 0x3a6ab0], ['fruit', 31.4, -32.8, 0x4a9a4a], ['food', 35.8, -35.2, 0xd8443a], ['cloth', 40.2, -37.6, 0xe8a030]].forEach(([goods, x, z, colour], i) => g.at(x, y(x, z), z, -28, 1, (g) => stall(g, 2.8, { goods, cover: 'awning', colour, seed: i + 11 }))); // prettier-ignore
    for (const [x, z, a] of [[-12, 78, -100], [-7.4, 89, -140], [6, 94.4, 180], [18, 92.4, 160]]) g.at(x, TERRACE + 0.05, z, a + 180, 1, (g) => bench(g, 2.2)); // prettier-ignore
    for (const [x, z] of [
      [-13.4, 64.6],
      [27.4, 80.8],
      [6.6, 68.6],
      [12.4, 71],
    ])
      g.at(x, TERRACE + 0.05, z, 0, 1, (g) => pot(g, 0.8));
  });
  P.copies('telescope', { near: 50, close: 10, far: 160 }, telescope, [[-15.6, 80, -100], [0, 96, 188], [20, 93.4, 150]].map(([x, z, a]) => [x, TERRACE + 0.05, z, a - 180 + 180])); // prettier-ignore
  const L = [[-15.4, 66], [-12.6, 88], [8.6, 96.4], [24.8, 89.6], [4.8, 30], [0, 6], [-12, 24], [-13, 46], [27, 44], [-20, -30], [11, -18], [9, -34], [-10.6, -19]]; // prettier-ignore
  P.copies(
    'lamp post',
    { near: 60, far: 300 },
    (g) => lampPost(g, 3.4),
    L.map(([x, z]) => [x, y(x, z), z]),
  );
  for (const [x, z] of L) P.lamp(x, y(x, z) + 3.4, z, 0.6, 0xffdca8);

  // ---- the cape: palms along its back, boulders at its foot, the last crag in the sea ----
  const palms = [], back = [[-50, 100], [-20, 104], [-14, 130], [-34, 180], [-50, 240], [-90, 300], [-140, 345], [-190, 400], [-250, 432], [-280, 420], [-180, 345], [-140, 300], [-128, 250], [-100, 200], [-92, 150]]; // prettier-ignore
  P.scatter(back, 9.5, (x, z, q, r) => palms.push([x, y(x, z), z, r() * 360, 0.62 + 0.5 * r()]), { seed: 5, keep: (x, z) => y(x, z) > SEA + 9 && rough(x * 0.035 + 3, z * 0.035) > 0.46 && TRAIL.every(([a, b]) => hypot(a - x, b - z) > 2.4) }); // prettier-ignore
  for (const [x, z, s] of [[-24, 86, 1.05], [-27, 70, 0.9], [34, 88, 1], [37, 79, 0.85], [31, 70, 1.1], [-30, 44, 0.9], [-28, 20, 1], [22, 60, 0.95]]) palms.push([x, y(x, z), z, x * 31, s]); // prettier-ignore
  P.copies('sugar palm', { near: 130, close: 22, far: 1600, solid: false }, sugarPalm, palms);
  const stones = [];
  P.scatter([[-330, 470], [40, 470], [175, 250], [175, 160], [-60, 90], [-200, 90], [-200, 300]], 9, (x, z, q, r) => { const s = 0.8 + 2.6 * q * q; stones.push([x, max(y(x, z), SEA) - 0.2, z, r() * 360, [s * (0.8 + 0.6 * r()), s * (0.5 + 0.7 * r()), s], [0x8a7d6c, 0x9a8a74, 0x776c60, 0xa39884][Math.floor(q * 97) % 4], 0.4]); }, { seed: 3, keep: (x, z) => sea(x, z) && [[7, 0], [-7, 0], [0, 7], [0, -7]].some(([a, b]) => !sea(x + a, z + b)) }); // prettier-ignore
  P.copies('boulder', { near: 170, close: 30, far: 1500, solid: true }, boulder, stones);
  P.part('last rock', { near: 420, close: 60 }, (g) => crag(g, [-262, 424], [-338, 520], [21, 8], [19, 4], SEA, 2));
  P.part('rock beside it', { near: 420, close: 60 }, (g) => { crag(g, [-236, 428], [-262, 486], [13, 6], [13, 2.6], SEA, 5); crag(g, [-352, 534], [-366, 552], [6, 4], [5, 2], SEA, 8); }); // prettier-ignore
  P.part('rocks under the terrace', { near: 420, close: 60 }, (g) => { crag(g, [-128, 150], [-164, 172], [15, 6], [9, 2.4], SEA, 11); crag(g, [-8, 196], [24, 226], [13, 6], [8, 2.4], SEA, 14); }); // prettier-ignore

  // ---- trees, people, boats, sounds ----
  const T = [['frangipani', 13, -22, 5], ['frangipani', -13, -32, 4.6], ['coconut', 20, -10, 11], ['coconut', 26, -4, 10], ['tamarind', 16, 14, 8], ['shrub', -8, 20, 2], ['shrub', 9, 16, 2.2], ['shrub', 12, 58, 2], ['flame', 30, 26, 8], ['frangipani', 24, 38, 4.5], ['coconut', 52, 42, 9], ['shrub', 26, 57, 1.8], ['royal', -4, -84, 9], ['mango', 34, -72, 9]]; // prettier-ignore
  T.forEach(([k, x, z, h], i) => P.tree(k, x, z, h, { turn: i * 47 }));
  P.walk(
    [
      [1.6, -12],
      [2, 8],
      [6, 42],
      [9, 60],
      [4, 78],
      [-9, 84],
      [-14, 70],
      [-15, 40],
      [-15, 12],
    ],
    { width: 2.4, perMetre: 0.12 },
  );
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
  P.seat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((i) => [0.2, 0.55].map((k) => { const [a, b] = [EDGE[i], EDGE[i + 1]], nx = b[1] - a[1], nz = -(b[0] - a[0]), l = hypot(nx, nz), s = hypot(a[0] - 6, a[1] - 80) && 1; return [a[0] + (b[0] - a[0]) * k, TERRACE + 0.6, a[1] + (b[1] - a[1]) * k, atan2((-nx / l) * s, (-nz / l) * s) * (180 / PI)]; }))); // prettier-ignore
  for (const [x, z, n, r, a] of [[-8, 82, 7, 4, 215], [8, 90, 8, 4, 190], [20, 86, 6, 3, 170], [-60, 190, 4, 2, 220], [-250, 416, 5, 3, 230]]) P.crowd(x, z, n, r, { y: y(x, z) + 0.05, turn: a }); // prettier-ignore
  P.crowd(sx, sz + 9, 5, 2, { y: sy + 0.05, turn: 180 });
  [[-215, 130, 0.4], [-238, 168, 0.9], [-205, 205, 0.1]].forEach(([x, z, a], i) => P.moves('long-tail ' + i, { at: [x, SEA, z], far: 900 }, (g) => boat(g, 10.5, { colour: [0xe0a030, 0x2a7ab0, 0x3a9a5a][i] }), (o, t) => { o.position.y = SEA + 0.07 * sin(t * 0.9 + i * 2); o.rotation.set(0.02 * sin(t * 0.7 + i), a + 0.15 * sin(t * 0.07 + i), 0.035 * sin(t * 1.1 + i * 2)); })); // prettier-ignore
  // two yachts on a slow round before the cape: where they are depends on the clock alone
  [[-560, 620, 260, 0.012, 0], [-700, 260, 200, 0.015, 2.4]].forEach(([cx, cz, r, w, f], i) => P.moves('yacht ' + i, { at: [cx, SEA, cz], far: 2600 }, yacht, (o, t) => { const a = t * w + f; o.position.set(cx + r * cos(a), SEA + 0.12 * sin(t * 0.8 + i), cz + r * 1.4 * sin(a)); o.rotation.set(0, atan2(-r * sin(a), r * 1.4 * cos(a)), 0.1 + 0.02 * sin(t * 0.6)); })); // prettier-ignore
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
