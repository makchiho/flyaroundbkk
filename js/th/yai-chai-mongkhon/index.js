// Wat Yai Chai Mongkhon. Outlines, bearing, walls and walks: the open map (OpenStreetMap through Overture). Dates: Wikipedia. The great chedi: 62.1 m high, its base 15 m, the four chedis on
// its corners 12 m (mthai.com, after the Fine Arts Department). How the rest is shared between the tiers, the size of the reclining image and of the seated ones are worked out from proportions.
import { lion, lotus, octagon, square } from '../kit/outline.js';
import { altar, hall, offerings } from '../kit/halls.js';
import { buddha } from '../kit/figures.js';
import { bench, jar, lampPost } from '../kit/parts.js';
import { around, before, bellTower, chapelRuin, dice, enclosures, floodlight, gable, hallRuin, heaps, lerp, old, robed, ruin, tower, tuft, tufts, wallLine, whole, worn, wornColumn, wornStair } from '../ayutthaya/index.js'; // prettier-ignore
import { housings, swifts, skin } from '../ayutthaya/index.js';
export { place } from './place.js';
const TOP = 15, // the terrace the bell stands on
  C = 0.1; // z of the middle of the chedi
const PALE = { low: [0.16, 0.3, 0.7], mid: [0.3, 0.2, 0.75], bell: [0.42, 0.14, 0.75], top: [0.5, 0.14, 0.8] }; // brick with a breath of old lime
const YELLOW = 0xe6a21c;
/** a robed image on a low seat of its own, for the rows */
const LOOKS = [
  { seed: 1, tone: 0xd9d0be, cell: 1.3 },
  { seed: 2, tone: 0xcfc4b0, age: 0.6, cell: 1.3, robe: 0xe0941a },
  { seed: 3, tone: 0xdad3c4, age: 0.35, cell: 1.3, robe: 0xeaae2a },
];
// floodlights: the great chedi from its court and from the corners, the stair, the viharn, the reclining image: [x, y, z, turn, strength, metres they carry, tilt]
const LIGHTS = [[19.6, 0, 8, 90, 0.6, 12, 50], [19.6, 0, -8, 90, 0.6, 12, 50], [-19.6, 0, 8, -90, 0.6, 12, 50], [-19.6, 0, -8, -90, 0.6, 12, 50], [8, 0, -19.4, 180, 0.6, 12, 50], [-8, 0, -19.4, 180, 0.6, 12, 50], [5, 0, 32.4, 0, 0.7, 13, 44], [-5, 0, 32.4, 0, 0.7, 13, 44], [-11.4, 0, -40, -90, 0.8, 9, 34], [12, 0, -40, 90, 0.8, 9, 34], [44, 0, 95.6, 0, 0.8, 9, 34], [55, 0, 95.6, 0, 0.8, 9, 34], [36, 0, 1, -90, 0.8, 9, 34], [-38, 0, 8, 90, 0.8, 9, 34], [-38, 0, -28, 90, 0.8, 9, 34], [27, 0.6, 31, 42, 0.85, 34, 58], [-27, 0.6, 31, -42, 0.85, 34, 58], [27, 0.6, -26, 136, 0.85, 34, 58], [-27, 0.6, -26, -136, 0.85, 34, 58]]; // prettier-ignore
// walks of brick; earth and straw spread from them into the lawn (../ayutthaya/skin.js)
const WALKS = [[[60, 68], [60, -71], [-54, -73], [-54, 52], [-10, 52]], [[14, -72], [15, -29]], [[-13, -72], [-13, -30]], [[0, -84], [0, -72]], [[-13, -36], [-54, -36]], [[60, -56], [68, -55.5]]]; // prettier-ignore
export function* build(P) {
  P.skin(skin(LIGHTS, WALKS.map((l) => [l, 2.2])));
  P.flood(0xffc484, 0.9, 34);
  yield* before(LOOKS, robed);
  // ---- the ground ----
  P.part('ground', { near: 280, solid: false }, (g) => {
    P.paving(g, [[-65.2, -83.4], [68, -83], [68.6, 101.6], [-66, 100.8]], { mat: 'lawn', colour: 0x5f7c34, ink: { p: 0.1, age: 0.3 }, lift: 0.03, cell: 18 }); // prettier-ignore
    P.paving(g, [[-23, -22.6], [23, -22.6], [23, 37], [-23, 37]], { mat: 'bricks', colour: 0x94604a, ink: { age: 0.95 }, lift: 0.05, cell: 14 }); // prettier-ignore
    P.paving(g, [[-13, 44], [13, 44], [13, 101], [-13, 101]], { mat: 'slabs', colour: 0xa89a88, ink: { age: 0.7 }, lift: 0.05, cell: 12 }); // prettier-ignore
    const o = { mat: 'bricks', colour: 0x9a5e44, ink: { age: 0.8 }, lift: 0.07, step: 14 };
    for (const l of WALKS) P.path(g, l, 2.2, o); // prettier-ignore
    P.path(
      g,
      [
        [-54, 90],
        [0, 90],
        [21, 89],
        [30, 85],
        [40, 75],
        [60, 68],
        [69, 65],
      ],
      4.4,
      { ...o, mat: 'slabs', colour: 0xb0a698, smooth: 2, lift: 0.11 },
    );
    P.path(
      g,
      [
        [21, 89],
        [29, 93],
        [36, 96],
        [64, 95],
        [64, 76],
        [60, 68],
      ],
      2,
      o,
    );
    for (const x of [-10.2, 12.2])
      P.path(
        g,
        [
          [x, 101],
          [x, 120],
        ],
        3.2,
        { ...o, mat: 'slabs', colour: 0xb0a698 },
      );
  });

  // ---- the great chedi: three square tiers, eight-sided ones, the bell, sixty-two metres ----
  P.part('base of the chedi', { near: 280, close: 15 }, function* (g) {
    g.push().move(0, 0, C);
    old(g, ...PALE.low);
    let y = 0;
    for (const [i, [w, h, o]] of [
      [33.1, 5.8, 0.3],
      [30.2, 4.8, 0.26],
      [27.6, 4.4, 0.24],
    ].entries()) {
      g.push().move(0, y, 0);
      yield* worn(g, square(w - 2 * o), i ? lotus(h, o) : lion(h, o), {
        seed: 5 + i,
        wear: 0.12,
        cell: 1.5,
        lid: 'kerb',
        holes: 0.06,
      });
      g.ink('bricks', 0x96604a, { age: 0.95 }).flat(square(w), h - 0.04);
      old(g, ...PALE.low);
      g.pop();
      y += h;
      yield;
    }
    // small chedis on the four corners of the terrace
    for (const [i, [x, z]] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].entries()) {
      g.push().move(x * 11.3, TOP - 0.05, z * 11.3); // prettier-ignore
      yield* tower(g, bellTower(g, 12, 2.1, { base: 'square', terrace: 0, tiers: 2, ink: PALE }), { seed: 20 + i, cell: 1.2, wear: 0.06 }); // prettier-ignore
      g.pop();
    }
    g.pop();
  });
  P.part('bell of the chedi', { near: 900, close: 46 }, function* (g) {
    g.push().move(0, TOP - 0.05, C);
    yield* tower(g, bellTower(g, 62 - TOP, 9.9, { base: 'octagon', terrace: 0, tiers: 3, bell: 1.18, slim: 1.18, ink: PALE }), { seed: 9, cell: 1.5, wear: 0.09, holes: 0.06, chips: 0.2 }); // prettier-ignore
    // yellow cloth wound round it over the rings
    if (g.level) g.ink('cloth', YELLOW, { glow: 0.6 }).round([[6.25, 15.1], [6.3, 15.5], [6.2, 16.5], [6.0, 16.9]], 32); // prettier-ignore
    g.pop();
  });
  // the stair and the porch at its head, with a chamber one can step into
  P.part('stair and porch', { near: 260, close: 12 }, function* (g) {
    g.at(0, 0, 13.4, 0, 1, (g) => (old(g, 0.05, 0.25), wornStair(g, 4.6, TOP, 17.1, { seed: 31, rise: 0.27, cheeks: 0.9, ramp: true })));
    yield;
    g.push().move(0, TOP - 0.05, 0);
    const X = 2.7, H = 4.4; // prettier-ignore
    old(g, ...PALE.mid);
    for (const s of [-1, 1]) {
      yield* wallLine(g, [[s * X, 12.6], [s * X, 6.5]], H, 0.9, { seed: 40 + s, low: 0.97, wear: 0.05 }); // prettier-ignore
      yield* wallLine(g, [[s * X, 12.6], [s * 0.95, 12.6]], H, 0.9, { seed: 44 + s, low: 0.97, wear: 0.05 }); // prettier-ignore
    }
    g.box(0, 3.2, 12.6, 2.2, H - 3.2, 0.9, { under: true });
    // the vault over it, two gables one before the other
    g.both((g) => g.quad([X + 0.8, H - 0.1, 13.2], [X + 0.8, H - 0.1, 5.5], [0, H + 3, 5.5], [0, H + 3, 13.2]));
    (gable(g.push().move(0, 0, 13.15), 7.2, H - 0.15, 3.4, 50), g.pop());
    (gable(g.push().move(0, 0, 13.45), 5, H - 0.9, 2.5, 51, 0.3), g.pop());
    if (g.level) {
      g.ink('room', 0x2c221a).quad([X, H - 0.12, 7], [-X, H - 0.12, 7], [-X, H - 0.12, 12.4], [X, H - 0.12, 12.4]);
      g.ink('concrete', 0xb8ab94, { age: 0.6, glow: 0.05 }).box(0, 0, 10.6, 4.4, 0.7, 0.9);
      if (g.fine) for (const x of [-1.25, 0, 1.25]) g.at(x, 0.7, 10.6, 0, 1, (g) => buddha(g, x ? 0.85 : 1.2, { pose: 'earth', skin: 'gold', manner: 'ayutthaya', robe: YELLOW, base: false, o: { glow: 0.04 } })); // prettier-ignore
    }
    g.pop();
  });

  P.bump({ floors: [[[-2.3, 0, 30.6], [2.3, 0, 30.6], [2.3, TOP + 0.02, 13.35]], [[-2.3, 0, 30.6], [2.3, TOP + 0.02, 13.35], [-2.3, TOP + 0.02, 13.35]]] }); // the slope under its steps

  // ---- two chapels beside the stair, each with a great seated image ----
  for (const [i, x] of [-11.4, 11.6].entries())
    P.part(`chapel beside the stair ${i}`, { near: 150, close: 9 }, function* (g) {
      g.push().move(x, 0, 24.2);
      old(g, 0.12, 0.4);
      yield* worn(g, square(9.9, 10.5), [[0.18, 0], [0.18, 0.5], [0, 0.65], [0, 1.2], [0.18, 1.4], [0.18, 1.7]], { seed: 60 + i, wear: 0.12, cell: 1.2, lid: 'kerb' }); // prettier-ignore
      g.ink('bricks', 0x96604a, { age: 0.95 }).flat(square(10, 10.6), 1.66);
      old(g, 0.04, 0.3);
      wornStair(g.push().move(0, 0, 5.2), 2.6, 1.65, 2.3, { seed: 62 + i, cheeks: 0.35, rise: 0.22 });
      g.pop();
      g.push().move(0, 1.6, 0);
      old(g, 0.35, 0.3);
      yield* wallLine(g, [[-4.2, -4.4], [4.2, -4.4]], 5.4, 1, { seed: 64 + i, low: 0.5 }); // prettier-ignore
      for (const s of [-1, 1]) yield* wallLine(g, [[s * 4.2, -4.4], [s * 4.2, 4.2]], 4.4, 1, { seed: 66 + i * 2 + s, low: 0.12 }); // prettier-ignore
      old(g, 0.6, 0.2);
      g.push().move(0, 0, -1.5);
      yield* worn(g, square(6, 3.9), lotus(1.3, 0.2), { seed: 70 + i, wear: 0.06 });
      g.move(0, 1.25, -0.2);
      yield* robed(g, 5.2, { seed: 6 + i, tone: 0xddd6c8, age: 0.4, cell: 0.8, glow: 0.016 });
      g.pop();
      g.ink('lacquer', 0x561a12, { age: 0.4 }).box(0, 0, 1.6, 2.4, 0.75, 0.7);
      g.pop();
      g.pop();
    });

  P.copies('offerings', { near: 22, close: 3.6, far: 60, cast: false }, (g) => offerings(g, 2), [[-11.4, 2.35, 25.8, 0], [11.6, 2.35, 25.8, 0]]);

  // ---- the gallery: a low wall round the court, before it the rows of images in their robes ----
  const rows = [], q = dice(77); // prettier-ignore
  const seats = [[[-26.6, 33], [-26.6, -26.4], 90], [[26.4, -26.4], [26.4, 33], -90], [[-23.5, 40.2], [-6.5, 40.2], 180], [[6.5, 40.2], [23.5, 40.2], 180], [[-23.5, -26.4], [-11, -26.4], 0], [[11, -26.4], [23.5, -26.4], 0]]; // prettier-ignore
  for (const [a, b, t] of seats) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.55); // prettier-ignore
    for (let i = 0; i <= n; i++) {
      if (q() < 0.05) continue; // a few seats have stood empty for long
      rows.push([lerp(a[0], b[0], i / n), 1.34, lerp(a[1], b[1], i / n), t + (q() - 0.5) * 5, 1.62 + q() * 0.16, undefined, Math.floor(q() * 3)]); // prettier-ignore
    }
  }
  LOOKS.forEach((o, k) => P.copies(`image ${k}`, { near: 20, close: 4, far: 190 }, (g) => whole(robed(g, 1, o)), rows.filter((r) => r[6] === k).map((r) => r.slice(0, 5)))); // prettier-ignore
  const ring = [[[-29, 42.6], [-4.8, 42.6]], [[4.8, 42.6], [28.8, 42.6]], [[28.8, 42.6], [28.8, -28.6]], [[28.8, -28.6], [9.8, -28.6]], [[-9.4, -28.6], [-29, -28.6]], [[-29, -28.6], [-29, 42.6]]]; // prettier-ignore
  ring.forEach((L, s) =>
    P.part(`gallery ${s}`, { near: 140, close: 14 }, function* (g) {
      const [a, b] = L, l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI; // prettier-ignore
      g.push().move((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2).turn(turn); // prettier-ignore
      // the inner side is -z here: first the floor of the gallery, on it the long seat, behind that the wall
      old(g, 0.08, 0.5);
      g.push().move(0, 0, -3);
      yield* worn(g, square(l, 6.6), [[0.1, 0], [0.1, 0.25], [0, 0.35], [0, 0.6]], { seed: 100 + s, lid: 'kerb', cell: 1.6, wear: 0.12 }); // prettier-ignore
      g.ink('bricks', 0x96604a, { age: 0.95 }).flat(square(l, 6.6), 0.56);
      g.pop();
      old(g, 0.42, 0.35);
      g.push().move(0, 0.5, -2.35);
      yield* worn(g, square(l - 2.6, 1.7), lotus(0.86, 0.1), { seed: 110 + s, cell: 1.4, wear: 0.07, lid: g.level > 0 });
      g.pop();
      old(g, 0.3, 0.45);
      g.push().move(0, 0.5, 0);
      yield* wallLine(g, [[-l / 2, 0], [l / 2, 0]], (k) => 1.5 + 1.1 * (((k * 7 + s * 3) % 5) / 4), 0.8, { seed: 120 + s, low: 0.3, cell: g.level ? 1.1 : 2.2, piece: g.level ? 12 : 36 }); // prettier-ignore
      g.pop();
      // stumps of the columns that carried its roof
      if (g.level)
        for (let c = -l / 2 + 4.6; c < l / 2 - 4; c += 4.2)
          if (q() > 0.4) {
            old(g, 0.2 + 0.4 * q(), 0.35);
            g.push().move(c, 0.5, -5.4);
            yield* wornColumn(g, 0.34, 0.3 + 1.5 * q() ** 2.4, { seed: 130 + s * 40 + Math.round(c), sides: 8 });
            g.pop();
          }
      g.pop();
    }),
  );
  // steps through the gallery on the axis of the stair
  P.part('gate of the gallery', { near: 200, close: 18, solid: true }, function* (g) {
    for (const [z, a] of [[43.4, 0], [33.2, 180]]) g.at(0, 0, z, a, 1, (g) => (old(g, 0.05, 0.4), wornStair(g, 6, 0.6, 1.1, { seed: 140 + z, rise: 0.2, cheeks: 0.4 }))); // prettier-ignore
    g.ink('bricks', 0x96604a, { age: 0.95 }).box(0, 0, 38.3, 9.8, 0.6, 10.3, { no: 'y' });
    for (const s of [-1, 1]) {
      old(g, 0.45, 0.3);
      g.push().move(s * 4.4, 0.55, 42.4);
      yield* worn(g, square(1.5), [[0.12, 0], [0.12, 0.4], [0, 0.55], [0, 2.4], [0.15, 2.6], [0.15, 2.85], [-0.25, 3.1], [-0.55, 3.7]], { seed: 145 + s, wear: 0.06, cell: 1 }); // prettier-ignore
      g.pop();
    }
  });

  // ---- the great viharn behind: its altar reaches into the gallery ----
  P.part('great viharn', { near: 160, close: 18 }, function* (g) {
    g.push().move(0.2, 0, -44.7).turn(180);
    yield* hallRuin(g, 18.2, 47.6, { seed: 151, floor: 1.3, wall: 3.4, low: 0.12, columns: 5.6, fallen: 1.7, every: 4.2, thick: 1.1, windows: true, ink: [0.45, 0.35] }); // prettier-ignore
    g.pop();
  });

  // ---- the ordination hall, in use, under a roof of tiles ----
  P.part('ubosot', { near: 200, close: 4 }, function* (g) {
    g.push().move(0, 0, 66.7);
    hall(g, { style: 'central', w: 12.6, l: 34, floor: 1.3, wall: 6.6, bays: 7, porch: [1, 1], aisles: g.level ? 2 : 0, front: 2, back: 1, steps: g.level ? 6 : 0, columns: { r: 0.36, kind: g.level ? 'redent' : 'square' }, floorMat: ['marble', 0xd6cfc0, {}], roof: { laps: 2, front: 2, back: 2, field: 0xb84a24, border: 'green', age: 0.25 }, altar: false, P }); // prettier-ignore
    yield;
    g.pop();
    // boundary stones round it, each on a small lotus
    for (const [x, z] of [
      [-9.6, 48.8],
      [0, 46.6],
      [9.6, 48.8],
      [9.9, 67],
      [9.6, 85.4],
      [0, 87.2],
      [-9.6, 85.4],
      [-9.9, 67],
    ]) {
      g.push().move(x, 0.05, z); // prettier-ignore
      g.ink('stucco', 0xd8cfbf, { age: 0.5 }).courses(octagon(0.9), [[0.12, 0], [0.12, 0.2], [0, 0.35], [0, 0.75], [0.14, 0.95]]); // prettier-ignore
      g.ink('sandstone', 0x8f8474, { age: 0.6 }).plate([[-0.26, 0], [0.26, 0], [0.33, 0.5], [0.2, 0.72], [0, 0.98], [-0.2, 0.72], [-0.33, 0.5]].map(([a, b]) => [a, b + 0.95]), 0, 0.12); // prettier-ignore
      g.pop();
    }
  });

  // its altar is a part of its own: nobody sees it from outside, and it is three quarters of the whole hall
  P.part('altar', { near: 17, close: 4 }, (g) => g.level && g.at(0, 1.3, 57.40, 0, 1, (g) => altar(g, 12.6 * 0.42, 6.6 * 0.62)));

  // ---- the reclining Buddha, under the open sky since its hall fell ----
  P.part('reclining buddha', { near: 160, close: 18 }, function* (g) {
    g.push().move(49.5, 0, 87);
    old(g, 0.1, 0.45);
    yield* worn(g, square(24.2, 11.6), [[0.16, 0], [0.16, 0.35], [0, 0.45], [0, 0.8]], { seed: 170, wear: 0.14, cell: 1.3, lid: 'kerb' }); // prettier-ignore
    g.ink('bricks', 0x96604a, { age: 0.95 }).flat(square(24.2, 11.6), 0.76);
    old(g, 0.05, 0.4);
    for (const x of [-6, 6])
      g.at(x, 0, 5.75, 0, 1, (g) => wornStair(g, 2.4, 0.76, 1.1, { seed: 171 + x, cheeks: 0.3, rise: 0.2 }));
    old(g, 0.3, 0.4);
    g.push().move(0, 0.7, 0);
    yield* wallLine(g, [[-11.4, -5.2], [11.4, -5.2]], 3.4, 1, { seed: 172, low: 0.14 }); // prettier-ignore
    for (const s of [-1, 1]) yield* wallLine(g, [[s * 11.4, -5.2], [s * 11.4, 5]], 2.2, 1, { seed: 174 + s, low: 0.12 }); // prettier-ignore
    for (let i = 0; i < 6; i++)
      for (const z of [-3.9, 3.9]) {
        old(g, 0.3, 0.3);
        g.push().move(-9 + i * 3.6, 0, z);
        yield* wornColumn(g, 0.42, z > 0 ? 0.4 + 0.5 * (i % 3) : 1 + 0.8 * ((i * 2) % 3), { seed: 180 + i + z, sides: 4 });
        g.pop();
      }
    old(g, 0.65, 0.15);
    g.push().move(0, 0, -0.6);
    yield* worn(g, square(13, 3.4), lotus(1, 0.18), { seed: 190, wear: 0.05 });
    g.pop();
    // limewashed, with a cloth of yellow from the shoulder to the feet
    g.at(0.3, 0.96, -0.6, 0, 1, (g) => buddha(g, 11.6, { pose: 'reclining', manner: 'ayutthaya', skin: (g, what) => (what === 'robe' ? g.ink('cloth', YELLOW, { glow: 0.6 }) : g.ink('concrete', what === 'hair' ? 0x5a5249 : what === 'pupil' ? 0x3a2c22 : 0xe0d9cb, { age: what === 'hair' ? 0.2 : 0.35, glow: 0.7 })) })); // prettier-ignore
    g.ink('lacquer', 0x561a12, { age: 0.4 }).box(0, 0, 2.1, 3, 0.75, 0.7);
    offerings(g.push().move(0, 0.75, 2.1), 2.6);
    g.pop();
    g.pop();
    g.pop();
  });

  // ---- small chedis in rows outside the gallery, eight-sided on one side, square on the other ----
  const field = (name, list) => {
    for (const [i, [x, z, r, left, kind = 'bell', lean = 1.2]] of list.entries())
      P.part(`${name} ${i}`, { near: 110, close: 12 }, function* (g) {
        g.push().move(x, 0, z);
        yield* ruin(g, { r, left, kind, lean, to: x * 11 + z, seed: Math.round(x * 5 + z), cell: 1.35, h: r * 3.9, ragged: 2 });
        g.pop();
      });
  };
  field('chedis south', [[-44.6, 7.9, 4.6, 1], [-45.1, 46.7, 4.6, 0.62], [-45.5, 30.3, 3.6, 0.34], [-44.2, -12, 3.5, 0.5], [-45.1, -27.6, 4.4, 0.86, 'bell', 2.2], [-45.3, -44.8, 4.5, 0.42]]); // prettier-ignore
  field('chedis north', [[43.6, -46.2, 7.3, 0.6, 'square'], [44.1, 1.5, 6.2, 1, 'redent'], [45.1, 48.6, 6.5, 0.46, 'square'], [43.8, 28.7, 3.8, 0.8, 'square'], [43.9, 16.6, 3.8, 0.38, 'square'], [43.9, -26.9, 3.7, 0.55]]); // prettier-ignore
  field('chedis by the halls', [[-30.7, -44.9, 3.6, 1], [-17.2, -57.2, 2.9, 0.5], [18.6, -57.2, 3, 0.72], [-30.2, 48.3, 2.9, 0.4], [-13.2, 61.3, 2.3, 1], [23.5, 51.3, 3.5, 0.66], [31.9, 51.3, 3.5, 0.3], [17.5, 56.9, 2.2, 0.85], [17.6, 64.3, 2.2, 0.5]]); // prettier-ignore
  P.part('hall beside', { near: 220, close: 20 }, function* (g) {
    g.push().move(-40.5, 0, -64.6).turn(90);
    yield* chapelRuin(g, 12.4, 24.8, { seed: 210, wall: 2.2, floor: 0.8 });
    g.pop();
  });

  // ---- where the monks and nuns live: small white houses along the wall ----
  const cell = (g) => {
    g.ink('wash', 0xe6e0d4, { age: 0.3 }).box(0, 0.35, 0, 4.2, 2.7, 4.6, { no: 'y' });
    g.ink('slabs', 0xa89a88, { age: 0.5 }).box(0, 0, 0.3, 4.8, 0.36, 5.6);
    g.ink('tile', 0xb4532a, { p: 0.46, q: 8, age: 0.4 });
    g.both((g) => g.quad([2.75, 2.75, 3.1], [2.75, 2.75, -2.8], [0, 4.7, -2.8], [0, 4.7, 3.1], { U: [[0, 0], [5.9, 0], [5.9, 3.4], [0, 3.4]] })); // prettier-ignore
    g.ink('wash', 0xe6e0d4, { age: 0.3 }).plate([[-2.1, 3], [2.1, 3], [0, 4.5]], 2.3, 0.12); // prettier-ignore
    g.at(0, 0, -2.3, 180, 1, (g) => g.plate([[-2.1, 3], [2.1, 3], [0, 4.5]], 0, 0.12)); // prettier-ignore
    if (!g.fine) return;
    g.ink('teak', 0x6a4226, { age: 0.4 }).box(-0.7, 0.36, 2.32, 0.95, 2, 0.08).box(1.05, 1.2, 2.32, 0.95, 1, 0.08);
    g.both((g) => g.box(2.1, 0.36, 2.9, 0.12, 2.45, 0.12));
  };
  const cells = [...[-55.3, -61, -66.7, -72.4, -78.4].map((z) => [-60.9, 0, z, 90, 0.95]), ...[-54.9, -48.9, -42.8, -36.6, -30.6, -24.5, -18.2].map((x) => [x, 0, -78.8, 0, 0.95]), ...[-43.7, -32.6, -23.4, -12.7, -4.3, 8.1, 16.1, 23.9, 35, 46.5].map((z) => [-60, 0, z, 90, 1.12])]; // prettier-ignore
  P.copies('cell', { near: 60, far: 900, solid: true }, cell, cells);
  for (const [i, [x, z, w, l, a]] of [[-57.8, 66, 9, 15, 90], [-42.3, 72.6, 12, 18, 0], [-28, 61.5, 6.4, 12.5, 0], [-57.8, 88, 8.6, 15, 90], [-37, 95.6, 5.6, 13.5, 90]].entries())
    P.part(`hall of the monks ${i}`, { near: 45, close: 5 }, (g) => g.at(x, 0, z, a, 1, (g) => hall(g, { style: 'central', w, l, floor: 0.6, wall: 3.4, bays: 5, porch: [1, 0], aisles: 0, open: x > -45 && z < 80 ? 'half' : false, steps: 3, altar: false, columns: { r: 0.17, kind: 'square' }, roof: { laps: 1, front: 1, back: 1, field: 0xb0502a, border: 'none', age: 0.4 } }))); // prettier-ignore

  // ---- two bridges over the canal to the front ----
  P.part('bridges', { near: 300 }, (g) => {
    for (const x of [-9.7, 11.9]) {
      const L = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [118.4 + 27.4 * t, 0.12 + 1.15 * Math.sin(Math.PI * t)]; }); // prettier-ignore
      for (let i = 0; i < 10; i++) {
        const [a, b] = [L[i], L[i + 1]];
        g.ink('slabs', 0xb4aa9c, { age: 0.6 }).quad([x - 1.4, b[1], b[0]], [x - 1.4, a[1], a[0]], [x + 1.4, a[1], a[0]], [x + 1.4, b[1], b[0]]); // prettier-ignore
        g.ink('wash', 0xe2dccf, { age: 0.55 });
        for (const s of [-1, 1]) {
          g.beam([x + s * 1.5, a[1] - 0.2, a[0]], [x + s * 1.5, b[1] - 0.2, b[0]], 0.24, 0.5);
          g.beam([x + s * 1.5, a[1] + 0.95, a[0]], [x + s * 1.5, b[1] + 0.95, b[0]], 0.16, 0.14);
          g.box(x + s * 1.5, a[1], a[0], 0.18, 0.95, 0.18);
          if (g.fine) for (let k = 1; k < 5; k++) g.box(x + s * 1.5, lerp(a[1], b[1], k / 5), lerp(a[0], b[0], k / 5), 0.07, 0.92, 0.07); // prettier-ignore
        }
        g.quad(
          [x - 1.5, a[1] - 0.4, a[0]],
          [x - 1.5, b[1] - 0.4, b[0]],
          [x + 1.5, b[1] - 0.4, b[0]],
          [x + 1.5, a[1] - 0.4, a[0]],
        );
      }
      for (const z of [124.4, 129.6, 134.6, 139.8]) g.box(x, -4, z, 2.6, 4.3, 0.4);
    }
  });

  // ---- the wall round the temple ----
  const wall = [[68.8, 101.8], [68.6, 57.6], [68.4, -1.2], [68.1, -83.4], [-0.1, -83.6], [-65.1, -83.9], [-65.4, -30], [-65.6, 12.2], [-65.9, 50], [-66.1, 101], [-12.4, 101.5], [12.7, 101.7], [68.8, 101.8]]; // prettier-ignore
  const o = { open: [[68.7, 64.6], [68.2, -55.4], [-0.1, -83.6], [-10.2, 101.5], [12.2, 101.7]], wide: 4.6, thick: 0.8, ink: [0.3, 0.4] }; // prettier-ignore
  enclosures(P, 'wall north', [[wall.slice(0, 5), 1.7, 300, 0.7], [wall.slice(11), 1.7, 420, 0.75]], o);
  enclosures(P, 'wall south', [[wall.slice(4, 12), 1.7, 380, 0.7]], o);

  // ---- small things ----
  P.part('small things', { near: 80 }, (g) => {
    heaps(g, [[-38, 20, 1.8], [36, -14, 2], [37, 38, 2], [-37, -20, 1.8], [30, -60, 2], [-20, 53, 1.6], [16, -34, 1.8], [52, -30, 2], [-50, -8, 1.8]], 1300); // prettier-ignore
    for (const [x, z, a] of [[57.6, 20, 270], [57.6, -20, 270], [-51.6, -20, 90], [-51.6, 22, 90], [30, 80, 200], [15, 95, 180]]) g.at(x, 0.03, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    for (const [x, z] of [[-6.8, 45.6], [6.8, 45.6], [-7.6, 88.6], [7.6, 88.6], [42.8, 94.2], [56.2, 94.2]]) g.at(x, 0.05, z, 0, 1, (g) => jar(g, 0.62)); // prettier-ignore
    g.at(8, 0, 98.6, 0, 1, (g) => { g.ink('teak', 0x4a3424, { age: 0.6 }).both((g) => g.box(1.25, 0, 0, 0.12, 1.75, 0.12)); P.sign(g.move(0, 0.85, 0.04), ['วัดใหญ่ชัยมงคล', 'WAT YAI CHAI MONGKHON'], 2.4, 0.85, { back: 0x4a3424, ink: 0xf4ead0 }); }); // prettier-ignore
  });
  P.copies('tufts', { near: 22, far: 30 }, tuft, tufts([wall, around(29.6, 36.2, 0, 7), around(16.8, 16.8, 0, C), around(9.3, 24, 0.2, -44.7), around(12.3, 6, 49.5, 87)], 1.6)); // prettier-ignore
  P.copies('floodlight', { near: 30, far: 90 }, floodlight, housings(LIGHTS));
  const posts = [[58, 60], [58, 30], [58, 0], [58, -30], [58, -68], [16, -70], [-15, -70], [-52, -70], [-52, -34], [-52, 0], [-52, 34], [-14, 54], [14, 52], [14, 88], [-14, 88], [-12.4, 112], [14.4, 112], [34, 92], [66, 78]]; // prettier-ignore
  P.copies(
    'lamp',
    { near: 60, far: 400 },
    (g) => lampPost(g, 3),
    posts.map(([x, z]) => [x, 0, z]),
  );
  for (const [x, z] of posts) P.lamp(x, 3, z, 0.5);
  for (const [x, z, s] of [[20, 10, 0.35], [20, -10, 0.35], [-20, 10, 0.35], [-20, -10, 0.35], [0, -20, 0.35], [0, 33, 0.4], [0, -44, 0.5], [49.5, 92.6, 0.7]]) P.lamp(x, 1.4, z, s, 0xffb868, { spark: false }); // prettier-ignore
  for (const [x, y, z, s] of [[0, TOP + 2.6, 11.4, 0.07], [0, 6.4, 58, 0.8], [0, 6.4, 72, 0.7]]) P.lamp(x, y, z, s, 0xffd090, { spark: false }); // prettier-ignore

  // ---- trees: the open map has none here; they stand along the walks, clear of the ruins ----
  for (const [i, [x, z]] of [[52, 34], [53, 9], [52, -14], [53, -36], [30, -66], [40, -62], [54, -64], [-22, -68], [-49, -53], [-50, -4], [-50, 20], [-50, 38], [-36, -8], [-37, 38], [36, -8], [35, 8], [32, 66], [54, 60], [24, 74], [-19, 72], [-19, 92], [62, 88], [-52, 100], [30, 99]].entries()) P.tree(['tamarind', 'fig', 'mango', 'rain'][(i * 3) % 4], x, z, [10, 11, 9, 13][(i * 3) % 4] + ((i * 7) % 3), { wide: 4 }); // prettier-ignore
  for (const [x, z] of [[-32, 24], [-33, -2], [-32, -20], [33, 20], [32, -22], [33, 38], [-15, 48], [15, 47], [-15, 82], [15, 80], [38, 82], [61, 84], [12, -76], [-10, -76]]) P.tree('frangipani', x, z, 4.6); // prettier-ignore

  swifts(P, [[0, 0.1, 15, 30, 58], [0, 0.1, 11, 40, 66]], 28);

  // ---- people ----
  P.crowd(0, 46.4, 5, 3, { turn: 180 });
  P.crowd(-8, 32.2, 4, 2.2, { turn: 210 });
  P.crowd(9, 32.4, 4, 2.2, { turn: 150 });
  P.crowd(49, 90.6, 5, 2.4, { y: 0.78, turn: 180 });
  P.crowd(0, 62, 6, 3, { y: 1.3, turn: 180, hall: true });
  P.crowd(-20, 14, 3, 1.6, { turn: 270 });
  P.crowd(57, -52, 3, 2);
  P.seat([[57.6, 0.48, 20, 270], [-51.6, 0.48, 22, 90], [30, 0.48, 80, 200]]); // prettier-ignore
  P.walk([[60, 66], [60, -70], [-54, -72], [-54, 52], [-12, 52], [-12, 90], [24, 89], [40, 75], [60, 66]], { width: 1.8, perMetre: 0.03 }); // prettier-ignore
  P.walk([[19.6, -19.5], [19.6, 31], [-19.6, 31], [-19.6, -19.5], [19.6, -19.5]], { width: 2, perMetre: 0.07 }); // prettier-ignore
  P.walk(
    [
      [-10, 116],
      [-10, 100],
      [-11, 90],
      [12, 90],
      [12, 116],
    ],
    { width: 2, perMetre: 0.05 },
  );
  P.sound('birds', -48, 8, 0, { r: 80 });
  P.sound('birds', 52, 8, 30, { r: 80 });
  P.point({ id: 'stair', name: 'The great chedi', local: 'พระเจดีย์ชัยมงคล', x: 0, z: 33.4, r: 5, kind: 'view', about: 'The tallest chedi of the old capital, built in 1592. The stair leads up to a small chamber in the brick.' }); // prettier-ignore
  P.point({ id: 'rows', name: 'The rows of images', local: 'พระระเบียง', x: -20.5, z: 6, r: 5, kind: 'view', about: 'A gallery with a roof once ran round the court. The images that sat in it still do, and people bring them new robes.' }); // prettier-ignore
  P.point({ id: 'reclining', name: 'The reclining Buddha', local: 'พระพุทธไสยาสน์', x: 49.5, z: 95, r: 5, kind: 'shrine', about: 'It lies under the open sky since its hall fell. The image was repaired in 1965.' }); // prettier-ignore
}
