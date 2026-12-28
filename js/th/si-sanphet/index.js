// Wat Phra Si Sanphet and Viharn Phra Mongkhon Bophit. Outlines, bearing, trees and walks: the open map (OpenStreetMap through Overture). Dates: Wikipedia and the signs of the Fine
// Arts Department. The chedis are 17.5 m across on the map; their height, 38 m, is worked out from their proportions, like that of the hall beside.
import { square } from '../kit/outline.js';
import { hall, offerings, wall as plain } from '../kit/halls.js';
import { bargeboard } from '../kit/roof.js';
import { buddha } from '../kit/figures.js';
import { bench, lampPost } from '../kit/parts.js';
import { around, bellTower, chapelRuin, dice, door, enclosures, floodlight, gable, hallRuin, heaps, lerp, old, ruin, tower, tuft, tufts, wallLine, worn, wornColumn, wornStair } from '../ayutthaya/index.js'; // prettier-ignore
import { housings, skin } from '../ayutthaya/index.js';
export { place } from './place.js';
const TERRACE = 1.5, // on which the three stand
  STUCCO = { low: [0.62, 0.28, 0.85], mid: [0.8, 0.2, 0.85], bell: [0.88, 0.16, 0.8], top: [0.84, 0.18, 0.85] }; // much of their white is left, black with rain
/** one of the three: a bell on round tiers, four porches, on the ridge of each a little chedi */
function* great(g, seed, stairs) {
  yield* tower(g, bellTower(g, 38, 8.75, { base: 'round', terrace: 0, tiers: 3, bell: 1.14, ink: STUCCO, slim: 1.04 }), { seed, wear: 0.09, cell: 1.15, holes: 0.07, chips: 0.2 }); // prettier-ignore
  const y = 4.7,
    w = 4.4; // floor and width of the porches // prettier-ignore
  for (let i = 0; i < 4; i++) {
    g.push().turn(i * 90);
    old(g, ...STUCCO.low);
    yield* worn(g, [[2.7, 9.3], [2.7, 3], [-2.7, 3], [-2.7, 9.3]], [[0.25, 0], [0.25, 0.5], [0, 0.7], [0, y - 0.6], [0.18, y - 0.4], [0.18, y]], { seed: seed * 9 + i, wear: 0.1, cell: 1.2 }); // prettier-ignore
    old(g, ...STUCCO.mid);
    g.push().move(0, y, 0);
    yield* worn(g, [[w / 2, 8.5], [w / 2, 3], [-w / 2, 3], [-w / 2, 8.5]], [[0.12, 0], [0.12, 0.3], [0, 0.45], [0, 3.5], [0.22, 3.8], [0.22, 4.1]], { seed: seed * 9 + i + 4, wear: 0.07, cell: 1.2, lid: false }); // prettier-ignore
    // its roof runs back into the bell; two gables, one behind and over the other
    g.both((g) => g.quad([w / 2 + 0.25, 4.05, 8.6], [w / 2 + 0.25, 4.05, 3], [0, 6.5, 3], [0, 6.5, 8.6]));
    (gable(g.push().move(0, 0, 8.55), w + 0.7, 4, 2.9, seed + i), g.pop());
    (gable(g.push().move(0, 0, 8.95), w * 0.72, 3.1, 2.2, seed + i + 5, 0.3), g.pop());
    door(g, 1.6, 3.3, 8.62, 0.05, stairs.includes(i));
    g.push().move(0, 6, 6.6);
    if (!g.level)
      old(g, ...STUCCO.mid), g.round([[1.3, 0], [0.8, 1.6], [0.7, 2.6], [0.25, 3], [0, 6.3]], 5); // prettier-ignore
    else
      yield* tower(g, bellTower(g, 6.4, 1.35, { base: 'square', terrace: 0, tiers: 1, ink: STUCCO }), {
        seed: seed + i + 40,
        cell: 1.3,
        wear: 0.05,
      });
    g.pop();
    g.pop();
    old(g, 0.12, 0.35);
    if (stairs.includes(i))
      g.at(0, 0, 9.2, 0, 1, (g) => wornStair(g, 2.6, y - 0.05, 4.4, { seed: seed + i, rise: 0.3, cheeks: 0.55, ramp: true }));
    g.pop();
    yield;
  }
}
/** Viharn Phra Mongkhon Bophit: a nave under a steep roof in three laps, on both sides a broad aisle under a slope of its own */
function* bophit(g) {
  const F = 1.3, W = ['wash', undefined, { age: 0.14, glow: 0.12 }], IN = ['paint', 0xe9e2d2, { age: 0.2 }], tiles = { field: 0xb5522a, border: 'green', age: 0.3 }; // prettier-ignore
  g.ink('wash', undefined, { age: 0.5 }).courses(square(44.4, 37.2), [[0.3, 0], [0.3, 0.35], [0, 0.5], [0, F - 0.25], [0.16, F - 0.12], [0.16, F]], { lid: false }); // prettier-ignore
  g.ink('marble', 0xcfc8ba, {}).flat(square(44.6, 37.4), F);
  // the nave, 51 m from porch to porch
  hall(g, { style: 'central', w: 20.8, l: 51.4, floor: F, wall: 10.4, bays: 7, porch: [1, 1], aisles: g.level ? 2 : 0, open: true, steps: g.level ? 12 : 0, back: 1, columns: { r: 0.52, kind: g.level ? 'redent' : 'square', mat: 'stencil', colour: 0x6e1c12, o: { glow: 0.05 } }, floorMat: ['marble', 0xcfc8ba, {}], beam: ['lacquer', 0x7a1f14], roof: { laps: 3, front: 2, back: 2, h: 12.6, ...tiles }, altar: false }); // prettier-ignore
  yield;
  // walls: a wide door in the middle of each front, a door and windows for the aisles
  const X = 21.4, Z = 17.7, H = 6.1; // prettier-ignore
  g.push().move(0, F, 0);
  for (const s of [1, -1]) {
    g.at(s * X, 0, 0, s * 90, 1, (g) => plain(g, 2 * Z, H, 0.6, Array.from({ length: g.level ? 7 : 0 }, (_, i) => ({ x: (i - 3) * 4.7, y: 1.1, w: 1.5, h: 3.2 })), { mat: W[0], colour: W[1], o: W[2], inside: IN })); // prettier-ignore
    g.at(0, 0, s * Z, s > 0 ? 0 : 180, 1, (g) => {
      plain(g, 20.6, 10, 0.6, [{ x: 0, y: 0, w: 3.6, h: 5.6 }, { x: -6.4, y: 0, w: 2.2, h: 4.2 }, { x: 6.4, y: 0, w: 2.2, h: 4.2 }], { mat: W[0], colour: W[1], o: W[2], inside: IN }); // prettier-ignore
      for (const e of [-1, 1]) {
        g.at(e * 15.85, 0, 0, 0, 1, (g) => plain(g, 11.1, H, 0.6, [{ x: -2.6, y: 1.1, w: 1.5, h: 3.2 }, { x: 2.6, y: 1.1, w: 1.5, h: 3.2 }], { mat: W[0], colour: W[1], o: W[2], inside: IN })); // prettier-ignore
        // what closes the slope over the aisle
        const P = [[10.2, H], [21.4, H], [10.2, 10.6]].map(([x, y]) => [x * e, y]); // prettier-ignore
        g.ink(...W).plate(e > 0 ? P : P.reverse(), 0, 0.5);
      }
    });
  }
  g.pop();
  yield;
  // the slopes over the aisles: they lean against the nave, so they have no ridge of their own
  const lap = [9.9, F + 11.1, 22.8, F + 5.7], len = Math.hypot(lap[2] - lap[0], lap[1] - lap[3]), z = 18.8; // prettier-ignore
  g.both((g) => {
    g.ink('tile', tiles.field, { p: 0.46, q: 0, age: 0.3, glow: 0.12 });
    g.quad([lap[2], lap[3], z], [lap[2], lap[3], -z], [lap[0], lap[1], -z], [lap[0], lap[1], z], { U: [[-z, 0], [z, 0], [z, len], [-z, len]], s: [0, 0, 0, len] }); // prettier-ignore
    g.ink('teak', 0x7a1f14, { age: 0.1 }).quad([lap[2], lap[3] - 0.12, -z], [lap[2], lap[3] - 0.12, z], [lap[0], lap[1] - 0.12, z], [lap[0], lap[1] - 0.12, -z], { ao: 0.45 }); // prettier-ignore
    g.ink('wash', undefined, { age: 0.3 }).quad(
      [lap[2], lap[3] - 0.3, z],
      [lap[2], lap[3] - 0.3, -z],
      [lap[2], lap[3] + 0.02, -z],
      [lap[2], lap[3] + 0.02, z],
    );
  });
  for (const a of [0, 180]) g.at(0, 0, 0, a, 1, (g) => g.move(0, 0, z).both((g) => bargeboard(g, lap, 0.5, { comb: 0.8 })));
  if (!g.level) return; // nothing of the inside shows from afar
  // slim square piers along the outer walls
  g.ink(...W);
  for (const s of [1, -1]) for (let i = 0; i <= 7; i++) g.box(s * (X + 0.45), F, -16.45 + i * 4.7, 0.5, H - 0.4, 0.6);
  yield;
  // the great image, more than nine metres from knee to knee
  g.push().move(0, F, -7.5);
  g.ink('wash', 0xe4dccb, { age: 0.3 }).courses(square(14.5, 10.5), [[0.4, 0], [0.4, 0.5], [0.1, 0.8], [0.1, 1.2], [0.3, 1.5], [0.3, 1.9]]); // prettier-ignore
  g.move(0, 1.9, 0);
  buddha(g, 10.4, { pose: 'earth', skin: 'gold', manner: 'ayutthaya', robe: 0xd9962c });
  g.pop();
  g.ink('lacquer', 0x6a2014, { age: 0.2 }).box(0, F, 1.5, 7, 0.9, 1.2);
  if (g.fine) {
    // candles, incense and lotus three times, between them footed bowls with a little heap of marigolds
    for (const x of [-2.4, 0, 2.4]) g.at(x, F + 0.9, 1.6, 0, 1, (g) => offerings(g, 1.5));
    for (const x of [-3.2, -1.2, 1.2, 3.2])
      g.at(x, F + 0.9, 1.7, 0, 1, (g) => {
        g.ink('gold', undefined, { age: 0.2 }).round([[0.09, 0], [0.04, 0.03], [0.04, 0.08], [0.17, 0.14], [0.18, 0.16], [0.1, 0.15]], 14); // prettier-ignore
        for (let i = 0; i < 9; i++) g.ink('petal', i % 3 ? 0xf0a020 : 0xf6c93a).ball(i < 6 ? 0.1 * Math.sin(i * 1.05) : 0.045 * Math.sin(i * 2.1), i < 6 ? 0.18 : 0.235, i < 6 ? 0.1 * Math.cos(i * 1.05) : 0.045 * Math.cos(i * 2.1), 0.05); // prettier-ignore
      });
  }
}
// floodlights: the three chedis from both sides, the columns of the great viharn, the small chedis: [x, y, z, turn, strength, metres they carry, tilt]
// (of the two before each stair one is weak, or the bells would look flat)
const LIGHTS = [[23, 0, 39.7, 90, 1.12, 14, 56], [23, 0, 29.7, 90, 0.42, 14, 56], [-23, 0, 39.7, -90, 1.12, 14, 56], [-23, 0, 29.7, -90, 0.42, 14, 56], [23, 0, 5, 90, 1.12, 14, 56], [23, 0, -5, 90, 0.42, 14, 56], [-23, 0, 5, -90, 1.12, 14, 56], [-23, 0, -5, -90, 0.42, 14, 56], [23, 0, -31.8, 90, 1.12, 14, 56], [23, 0, -41.8, 90, 0.42, 14, 56], [-23, 0, -31.8, -90, 1.12, 14, 56], [-23, 0, -41.8, -90, 0.42, 14, 56], [-13, 0, 84, -90, 0.9, 9, 36], [13, 0, 84, 90, 0.9, 9, 36], [-13, 0, 116, -90, 0.9, 9, 36], [13, 0, 116, 90, 0.9, 9, 36], [4.4, 0, 137, 10, 0.9, 9, 36], [-6, 0, 62, 20, 0.9, 9, 36], [6, 0, 62, -20, 0.9, 9, 36], [45.7, 0, -30, -90, 0.9, 9, 36], [45.7, 0, 26, -90, 0.9, 9, 36], [45.7, 0, 82, -90, 0.9, 9, 36], [-44, 0, -30, 90, 0.9, 9, 36], [-44, 0, 26, 90, 0.9, 9, 36], [-44, 0, 82, 90, 0.9, 9, 36]]; // prettier-ignore
// walks of brick; earth and straw spread from them into the lawn (../ayutthaya/skin.js)
const WALKS = [[[-46, 18], [-46, -27], [-40, -27], [-40, -70], [-45, -70], [-44, -117], [45, -114], [43, 66], [42, 122], [46, 122], [45, 163], [12, 163], [12, 154], [-17, 154], [-17, 124], [-46, 123], [-46, 18]], [[-33, 18], [-66, 18]], [[12, 163], [12, 177], [21, 177], [21, 185]], [[-17, 154], [-17, 177], [-20, 177], [-20, 186]], [[-33, 66], [-46, 66]], [[42, 122], [13, 121]], [[43, 49], [65, 49]], [[-0.5, 154], [-0.5, 134]]]; // prettier-ignore
export function build(P) {
  P.skin(skin(LIGHTS, WALKS.map((l) => [l, 2.4])));
  P.flood(0xffc484, 1, 22);
  // ---- the ground ----
  P.part('ground', { near: 260, solid: false }, (g) => {
    P.paving(g, [[-67.3, -157], [64, -154.9], [65.4, 49], [66.4, 183.2], [-64.6, 185.4], [-65.5, 76.1], [-75.6, 76.1], [-77.3, 66.3], [-75.8, 56.6], [-65.7, 56.4], [-65.8, 17.6]], { mat: 'lawn', colour: 0x5f7a34, ink: { p: 0.16, age: 0.35 }, lift: 0.03, cell: 18 }); // prettier-ignore
    for (const l of WALKS) P.path(g, l, 2.4, { mat: 'bricks', colour: 0x9a5a40, ink: { age: 0.85 }, lift: 0.07, step: 14 }); // prettier-ignore
    P.paving(g, [[-27.4, -64], [27.4, -64], [27.6, 64], [-27.4, 64]], { mat: 'bricks', colour: 0x906048, ink: { age: 1 }, lift: 0.05, cell: 16 }); // prettier-ignore
    P.paving(g, [[-139, -106], [-133, -112], [-86, -112], [-80, -106], [-80, -57], [-85, -52], [-133, -51], [-139, -57]], { mat: 'slabs', colour: 0xb0a494, ink: { age: 0.6 }, lift: 0.06, cell: 14 }); // prettier-ignore
  });
  // ---- the three great chedis on one terrace; chapels stood between them ----
  P.part('terrace', { near: 320 }, function* (g) {
    g.push().move(0.2, 0, 2.9);
    old(g, 0.15, 0.5);
    yield* worn(g, square(33, 110.6), [[0.2, 0], [0.2, 0.4], [0, 0.5], [0, 1.1], [0.15, 1.25], [0.15, TERRACE]], { seed: 3, wear: 0.16, cell: 1.5, lid: 'kerb' }); // prettier-ignore
    g.ink('bricks', 0x96604a, { age: 0.95 }).flat(square(32.8, 110.4), TERRACE - 0.05);
    g.pop();
    for (const [z, a] of [[34.7, 90], [0, 90], [-36.8, 90], [34.7, -90], [0, -90], [-36.8, -90]]) g.at(a > 0 ? 16.8 : -16.4, 0, z, a, 1, (g) => (old(g, 0.05, 0.5), wornStair(g, 3, TERRACE - 0.04, 2.2, { seed: z + a, cheeks: 0.4, rise: 0.22 }))); // prettier-ignore
  });
  [
    [0.3, 34.7],
    [0.4, -0.1],
    [0.5, -36.8],
  ].forEach(([x, z], i) =>
    P.part(`great chedi ${i}`, { near: 280, close: 12 }, function* (g) {
      g.push().move(x, TERRACE - 0.05, z).roll([0.25, -0.2, 0.35][i]); // prettier-ignore
      yield* great(g, 11 + i * 10, [1, 3]);
      g.pop();
    }),
  );
  // the slope under the steps of their six stairs, which are too steep for the knees
  for (const [x, z] of [[0.3, 34.7], [0.4, -0.1], [0.5, -36.8]]) // prettier-ignore
    for (const e of [-1, 1]) {
      const [u, v, lo, hi] = [x + e * 14, x + e * 9, TERRACE - 0.03, TERRACE + 4.68], [a, b] = [z - 1.3 * e, z + 1.3 * e]; // prettier-ignore
      P.bump({ floors: [[[u, lo, a], [u, lo, b], [v, hi, b]], [[u, lo, a], [v, hi, b], [v, hi, a]]] }); // prettier-ignore
    }
  P.part('chapels between', { near: 150, close: 18 }, function* (g) {
    for (const [i, [z, l]] of [
      [51.2, 14.2],
      [17.1, 15.8],
      [-18.5, 15.8],
    ].entries()) {
      // prettier-ignore
      g.push().move(0, TERRACE - 0.05, z);
      old(g, 0.3, 0.4);
      yield* worn(g, square(15.6, l - 0.6), [[0.2, 0], [0.2, 0.4], [0, 0.55], [0, 1.1], [0.2, 1.3], [0.2, 1.7]], { seed: 60 + i, wear: 0.15, cell: 1.2, lid: 'kerb' }); // prettier-ignore
      g.ink('brick', 0x95583c, { p: 0.1, q: 0.7, age: 0.85 }).flat(square(15.6, l - 0.6), 1.65);
      old(g, 0.55, 0.35);
      g.push().move(0, 1.6, 0);
      const X = 5.6, Z = l / 2 - 2; // prettier-ignore
      for (const [k, L] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]].entries()) yield* wallLine(g, L, 1.8 + 2.4 * ((k * 5 + i * 3) % 4) * 0.33, 1.1, { seed: 70 + i * 5 + k, low: 0.12, wear: 0.12, gaps: [[-1.3, 1.3, 0.1]] }); // prettier-ignore
      g.pop();
      g.pop();
    }
  });
  // ---- the gallery round them, low, with stumps of its columns ----
  const r = dice(91);
  const sides = [[[-33.2, 67.6], [-8.6, 67.6]], [[7.9, 67.4], [33.6, 67.4]], [[30.6, 70], [30.2, -70.6]], [[33, -70.5], [7.4, -70.5]], [[-7.2, -70.3], [-33.6, -70.3]], [[-31, -70.4], [-30.3, 70.4]]]; // prettier-ignore
  sides.forEach((L, s) =>
    P.part(`gallery ${s}`, { near: 130, close: 14 }, function* (g) {
      const [a, b] = L, l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI; // prettier-ignore
      g.push()
        .move((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)
        .turn(turn);
      old(g, 0.08, 0.6);
      yield* worn(
        g,
        square(l, 5.4),
        [
          [0.12, 0],
          [0.12, 0.3],
          [0, 0.4],
          [0, 0.85],
        ],
        { seed: 100 + s, lid: 'kerb', cell: 1.5, wear: 0.14 },
      );
      g.ink('brick', 0x95583c, { p: 0.08, q: 0.8, age: 0.85 }).flat(square(l, 5.4), 0.8);
      old(g, 0.35, 0.5);
      g.push().move(0, 0.75, 0);
      yield* wallLine(g, [[-l / 2 + 0.6, 2.1], [l / 2 - 0.6, 2.1]], (k) => 0.9 + 1.7 * (((k * 7 + s * 3) % 5) / 4), 0.85, { seed: 110 + s, low: 0.1, cell: g.level ? 1.1 : 2.2, piece: g.level ? 12 : 36, gaps: l > 100 ? [[-52.6, -49.6, 0.05]] : [] }); // prettier-ignore
      g.pop();
      if (g.level)
        for (let c = -l / 2 + 2; c < l / 2 - 1; c += 3.9)
          if (r() > 0.35) {
            old(g, 0.15 + 0.4 * r(), 0.45);
            g.push().move(c, 0.75, -1.9);
            yield* wornColumn(g, 0.36, 0.25 + 1.7 * r() ** 2.6, { seed: 120 + s * 40 + Math.round(c), sides: 8 });
            g.pop();
          }
      g.pop();
    }),
  );
  // ---- the great viharn before them, with its columns; halls beside and in front ----
  P.part('great hall', { near: 180, close: 20 }, function* (g) {
    g.push().move(-0.45, 0, 102).turn(0.5);
    yield* hallRuin(g, 21.6, 63.2, { seed: 141, floor: 1.4, wall: 3.4, low: 0.1, columns: 7.4, fallen: 1.5, every: 4.4, thick: 1.1, ink: [0.5, 0.4], windows: true, front: 0.3 }); // prettier-ignore
    g.pop();
    // the way from the hall up to the terrace
    g.push().move(-0.3, 0, 64.4);
    old(g, 0.2, 0.5);
    yield* worn(
      g,
      square(16, 12.6),
      [
        [0.2, 0],
        [0.2, 0.5],
        [0, 0.6],
        [0, TERRACE],
      ],
      { seed: 142, wear: 0.16, lid: 'kerb' },
    );
    g.ink('brick', 0x95583c, { p: 0.08, q: 0.75, age: 0.85 }).flat(square(15.8, 12.4), TERRACE - 0.05);
    g.pop();
  });
  P.part('halls beside', { near: 130, close: 16 }, function* (g) {
    for (const [i, x] of [-27.9, 28.1].entries()) {
      g.push().move(x, 0, 85.6);
      yield* hallRuin(g, 21.8, 21.6, { seed: 150 + i, floor: 1, wall: 2.6, columns: 3.4, back: 0, image: i ? 0 : 2.4, imageOf: { left: 0.35, arms: 0, plaster: 0.5 } }); // prettier-ignore
      g.pop();
      g.push().move(x, 0, 105.4);
      yield* chapelRuin(g, 13.4, 17.2, { seed: 160 + i, wall: 2.8, floor: 0.9 });
      g.pop();
    }
  });
  P.part('halls in front', { near: 130, close: 16 }, function* (g) {
    g.push().move(-28.3, 0, 144.4);
    yield* hallRuin(g, 13.2, 31.4, { seed: 170, floor: 1.1, wall: 3, columns: 3, every: 3.8 });
    g.pop();
    g.push().move(24.8, 0, 141.1).turn(1.4);
    yield* hallRuin(g, 20.4, 30, { seed: 171, floor: 1.2, wall: 3.6, columns: 4, every: 4 });
    g.pop();
    g.push().move(0.3, 0, 165.1);
    yield* hallRuin(g, 14.4, 15.8, { seed: 172, floor: 0.9, wall: 1.6, columns: 0, altar: false });
    g.pop();
  });
  // the hall in the shape of a cross behind
  P.part('cross hall', { near: 130, close: 16 }, function* (g) {
    const O = [[27.4, -77.7], [27.4, -89.1], [21.3, -90.7], [7.4, -90.8], [7.4, -106], [5, -110.8], [-5.3, -110.8], [-7.1, -106], [-7.2, -90.8], [-21.5, -90.8], [-27, -89], [-27.1, -77.9], [-21.6, -76], [-7.2, -76], [-7.2, -60.4], [-3, -56.9], [4.2, -56.9], [7.3, -60.4], [7.4, -75.9], [21.3, -75.9]]; // prettier-ignore
    old(g, 0.15, 0.55);
    yield* worn(g, O, [[0, 0], [0, 0.4], [-0.2, 0.5], [-0.2, 1], [-0.05, 1.1], [-0.05, 1.25]], { seed: 180, wear: 0.15, cell: 1.2, lid: 'kerb' }); // prettier-ignore
    g.ink('lawn', 0x6b7a38, { p: 0.4, age: 0.4 });
    g.quad([-7.2, 1.2, -57.2], [7.3, 1.2, -57.2], [7.3, 1.2, -110.4], [-7.2, 1.2, -110.4]);
    for (const e of [-1, 1]) g.quad([e > 0 ? 7.3 : -26.9, 1.2, -76.1], [e > 0 ? 27.2 : -7.2, 1.2, -76.1], [e > 0 ? 27.2 : -7.2, 1.2, -90.6], [e > 0 ? 7.3 : -26.9, 1.2, -90.6]); // prettier-ignore
    old(g, 0.4, 0.45);
    g.push().move(0.1, 1.15, 0);
    const W = [[[5.8, -62], [5.8, -77.3]], [[5.8, -77.3], [25.4, -77.3]], [[25.4, -77.3], [25.4, -89.2]], [[25.4, -89.2], [5.8, -89.2]], [[5.8, -89.2], [5.8, -108]], [[5.8, -108], [-5.8, -108]], [[-5.8, -108], [-5.8, -89.2]], [[-5.8, -89.2], [-25.4, -89.2]], [[-25.4, -89.2], [-25.4, -77.3]], [[-25.4, -77.3], [-5.8, -77.3]], [[-5.8, -77.3], [-5.8, -62]], [[-5.8, -62], [5.8, -62]]]; // prettier-ignore
    for (const [i, L] of W.entries()) yield* wallLine(g, L, 1.2 + 3.4 * (((i * 7) % 5) / 4), 1, { seed: 181 + i, low: 0.15, wear: 0.1, gaps: [2, 5, 8, 11].includes(i) ? [[-1.4, 1.4, 0.1]] : [] }); // prettier-ignore
    g.pop();
    for (const [x, z, a] of [[0.5, -57.1, 0], [27.2, -83.4, 90], [0, -110.6, 180], [-26.9, -83.4, 270]]) g.at(x, 0, z, a, 1, (g) => (old(g, 0.05, 0.5), wornStair(g, 3, 1.2, 1.9, { seed: 200 + a, cheeks: 0.4, rise: 0.22 }))); // prettier-ignore
  });
  // ---- small chedis and chapels by turns along both sides, and in rows behind and in front ----
  const N = [-106.5, -78.7, -50.6, -22.9, 5.5, 32.7, 60, 88.9, 117.1, 144.3], M = [-107.9, -80.1, -52, -24.3, 4, 31.2, 58.8, 87.5, 115.7, 142.8], nc = [-120.2, -92.5, -64.4, -36.4, -8.8, 18.9, 46.3, 75.1, 102.3, 130.6, 157.1], mc = [-122, -94.2, -66.1, -38.1, -10.5, 44.6, 73.3, 101.3, 129.6, 156.5]; // prettier-ignore
  const row = (name, x, chedis, chapels, seed) => {
    const all = [...chedis.map((z) => [z, 1]), ...chapels.map((z) => [z, 0])].sort((a, b) => a[0] - b[0]), n = 4, q = Math.ceil(all.length / n); // prettier-ignore
    for (let k = 0; k < n; k++)
      P.part(`${name} ${k}`, { near: 120, close: 14 }, function* (g) {
        for (const [i, [z, round]] of all.slice(k * q, k * q + q).entries()) {
          const s = seed + k * 20 + i, u = dice(s * 3); // prettier-ignore
          g.push().move(x + (z + 107) * 0.0072 * (x > 0 ? 1 : 0.4), 0, z);
          if (round)
            yield* ruin(g, { r: 4.7, h: 17.5 + 2 * u(), seed: s, left: u() < 0.22 ? 1 : lerp(0.2, 0.75, u() ** 1.3), lean: 2.5 * u(), to: 360 * u(), kind: u() < 0.25 ? 'square' : 'bell', cell: 1.4 }); // prettier-ignore
          else yield* chapelRuin(g.turn(x > 0 ? 180 : 0), 8.2, 13.6, { seed: s, wall: 1.2 + 2 * u(), floor: 0.6 + 0.3 * u() });
          g.pop();
        }
      });
  };
  row('north row', 53.4, N, nc, 300);
  row('south row', -54, M, mc, 400);
  const field = (name, chedis, chapels) =>
    P.part(name, { near: 120, close: 14 }, function* (g) {
      for (const [x, z, R, left, kind = 'bell', lean = 1.4, to = x * 9] of chedis) {
        g.push().move(x, 0, z);
        yield* ruin(g, { r: R, left, kind, lean, to, seed: Math.round(x * 5 + z), cell: 1.35, h: R * 3.9 });
        g.pop();
      }
      for (const [x, z, w, l, a] of chapels) {
        g.push().move(x, 0, z).turn(a);
        yield* chapelRuin(g, w, l, { seed: Math.round(x + z * 3), wall: 1.8 });
        g.pop();
      }
    });
  field('row behind', [[-54.2, -136.4, 6.1, 0.55, 'redent'], [53.1, -136.2, 6.1, 1, 'redent'], [-26.8, -135.9, 4.8, 0.4], [24.6, -136, 4.8, 0.62], [13, -135.9, 3.9, 0.3], [-24.9, -123.4, 4.6, 0.66], [-14.8, -123.5, 3.8, 0.35], [12.5, -123, 3.8, 0.8], [23.7, -122.7, 4.7, 0.28], [-16.7, -107, 4.8, 0.5]], [[-40.3, -136.1, 9.3, 12.8, 90], [38.8, -136.4, 9.3, 12.8, 270], [0.4, -131.7, 6.2, 6.2, 0], [36.1, -123.1, 7, 7.6, 0]]); // prettier-ignore
  field('row in front', [[55.5, 172, 6.1, 0.45, 'redent'], [-53.6, 170.9, 6.1, 0.8, 'redent'], [26.9, 172.4, 4.4, 0.6], [-26, 170.9, 4.4, 0.34]], [[40.8, 172, 9.3, 12.8, 90], [-39.2, 170.6, 9.3, 12.6, 270]]); // prettier-ignore
  field('corners of the court', [[-22, 57.5, 3, 0.7], [22.6, 57.6, 3, 0.4], [-22.6, -59.3, 3, 0.35], [22.3, -59.6, 3, 1]], [[-22.6, 32.6, 5.2, 9.8, 90]]); // prettier-ignore

  // ---- the hall of the great bronze image, whole again ----
  P.part('viharn mongkhon bophit', { near: 230, close: 26 }, function* (g) {
    g.push().move(-109.7, 0, -81.8).turn(1.6);
    yield* bophit(g);
    g.pop();
  });

  // ---- the wall round the temple ----
  const wall = [[15.7, 188.2], [15.7, 184], [66.5, 183.4], [65.5, 49.1], [64.1, -155], [-0.1, -156.2], [-67.5, -157.3], [-65.9, 17.6], [-65.8, 56.2], [-76, 56.4], [-77.5, 66.3], [-75.8, 76.3], [-65.6, 76.2], [-64.7, 185.7], [-15.2, 184.7], [-15.1, 188.4], [15.7, 188.2]]; // prettier-ignore
  const o = { open: [[21, 184], [-20, 184.8], [65.5, 49.1], [-65.9, 17.6], [-0.1, -156.2]], thick: 1, ink: [0.25, 0.55] }; // prettier-ignore
  enclosures(P, 'wall north', [[wall.slice(1, 5), 1.9, 640, 0.25], [wall.slice(4, 6), 1.8, 680, 0.2]], o);
  enclosures(P, 'wall south', [[wall.slice(5, 14), 1.9, 720, 0.25], [wall.slice(13), 2, 600, 0.3]], o);

  // ---- small things ----
  P.part('fallen bricks', { near: 70 }, (g) => {
    heaps(g, [[-24, 46, 2.2], [24, 12, 2.4], [-23, -12, 2], [22, -44, 2.2], [-22, -30, 2], [23, 38, 2], [-43, 90, 2], [44, 20, 2.2], [-42, -40, 2.2], [38, -84, 2.4], [-36, -84, 2.2], [15, 112, 2], [-15, 88, 2], [12, 146, 2.2], [-12, 142, 1.8], [40, 110, 2], [-48, 130, 2.2]], 1200); // prettier-ignore
    for (const [x, z, a] of [[-44.2, -65.9, 90], [40.5, 58, 270], [40.5, 90, 270], [-43.4, 40, 90], [-9, 157, 180]]) g.at(x, 0.03, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    g.at(-9.5, 0, 180.6, -6, 1, (g) => { g.ink('teak', 0x4a3424, { age: 0.6 }).both((g) => g.box(1.25, 0, 0, 0.12, 1.75, 0.12)); P.sign(g.move(0, 0.85, 0.04), ['วัดพระศรีสรรเพชญ์', 'WAT PHRA SI SANPHET'], 2.4, 0.85, { back: 0x4a3424, ink: 0xf4ead0 }); }); // prettier-ignore
  });
  P.copies('tufts', { near: 22, far: 30 }, tuft, tufts([wall, around(16.9, 55.7, 0.2, 2.9), around(11.2, 32, -0.45, 102), around(33.6, 70.8, 0, -1.5), [[41, -118], [41, 150]], [[-48, -118], [-48, 150]]], 1.5)); // prettier-ignore
  P.copies('floodlight', { near: 30, far: 90 }, floodlight, housings(LIGHTS));
  const posts = [[10, 157], [-14, 172], [24, 178], [-49, 20], [-60, 20], [48, 51], [60, 51], [-84, -56], [-81.8, -110], [-135, -56], [-118, -53.5], [-101, -53.5]]; // prettier-ignore
  P.copies(
    'lamp',
    { near: 60, far: 400 },
    (g) => lampPost(g, 3),
    posts.map(([x, z]) => [x, 0, z]),
  );
  for (const [x, z] of posts) P.lamp(x, 3, z, 0.55);
  for (const [x, z, s] of [[24, 34, 0.8], [24, 0, 0.8], [24, -37, 0.8], [-24, 34, 0.8], [-24, 0, 0.8], [-24, -37, 0.8], [0, 84, 0.5], [0, 116, 0.5], [0, 142, 0.5]]) P.lamp(x, 1.6, z, s, 0xffb868, { spark: false }); // prettier-ignore
  for (const [x, z, s] of [[-109.5, -76, 0.32], [-109.5, -66, 0.2], [-109.5, -92, 0.3]]) P.lamp(x, 7, z, s, 0xffd090, { spark: false }); // prettier-ignore

  // ---- trees where the map has them ----
  for (const [i, [x, z]] of [[42, 128], [-43, 116], [46, 111], [48, 96], [-43, 60], [46, 82], [42, 144], [-14, 155], [-3, 178], [-43, -63], [38, -45], [-43, -54], [35, -29], [-39, -23], [-41, 36], [30, -104], [-39, -93], [35, -73], [-44, -145], [-9, -133], [-29, -112], [8, -152], [-26, -146], [-60, 178], [61, 178]].entries()) P.tree(['tamarind', 'rain', 'tamarind', 'fig'][i % 4], x, z, [11, 14, 10, 11][i % 4] + ((i * 7) % 3), { wide: i % 4 === 1 ? 5 : 4 }); // prettier-ignore
  for (const [x, z] of [
    [-86, -60],
    [-133, -60],
    [-133, -103],
    [-86, -103],
    [8, 171],
    [-9, 169],
  ])
    P.tree('frangipani', x, z, 4.8);

  // ---- people ----
  P.crowd(-2, 177, 6, 3, { turn: 180 });
  P.crowd(22, 18, 4, 2.4, { turn: 270 });
  P.crowd(-22, -18, 3, 2, { turn: 90 });
  P.crowd(0, 139, 4, 2.5, { turn: 180 });
  P.crowd(-109.5, -48.8, 6, 2.6, { turn: 180 });
  P.crowd(-109.5, -74, 5, 2, { y: 1.3, turn: 180, hall: true });
  P.crowd(44, 60, 2, 1.4);
  P.seat([[-44.2, 0.48, -65.9, 90], [40.5, 0.48, 58, 270], [-9.4, 0.48, 157, 180]]); // prettier-ignore
  P.walk([[21, 184], [21, 177], [12, 177], [12, 154], [-17, 154], [-17, 124], [-46, 123], [-46, -27], [-40, -27], [-40, -70], [-45, -70], [-44, -117], [45, -114], [43, 66], [42, 122], [46, 122], [45, 163], [12, 163]], { width: 1.8, perMetre: 0.035 }); // prettier-ignore
  P.walk([[21, 60], [21, -58], [-21, -58], [-21, 60]], { width: 2.5, perMetre: 0.05 }); // prettier-ignore
  P.walk([[-84, -54], [-109, -53], [-134, -54], [-135, -108], [-84, -108], [-84, -54]], { width: 3, perMetre: 0.04 }); // prettier-ignore
  P.sound('birds', -40, 8, 100, { r: 80 });
  P.sound('birds', 40, 8, -70, { r: 80 });
  P.point({ id: 'three', name: 'The three chedis', local: 'เจดีย์สามองค์', x: 24, z: 17, r: 5, kind: 'view', about: 'Two of them were built in 1492 and 1499, the third some forty years later. Each has four porches, and each porch a small chedi on its roof.' }); // prettier-ignore
  P.point({ id: 'columns', name: 'The great viharn', local: 'พระวิหารหลวง', x: 0, z: 138, r: 5, kind: 'view', about: 'A standing Buddha covered with gold, sixteen metres high, stood in this hall. In 1767 the city fell and the gold was melted off.' }); // prettier-ignore
  P.point({ id: 'bophit', name: 'Viharn Phra Mongkhon Bophit', local: 'วิหารพระมงคลบพิตร', x: -109.5, z: -52.5, r: 5, kind: 'shrine', about: 'One of the largest bronze images of the Buddha in the country. The roof burnt over it in 1767; the hall was built anew in the 1950s.' }); // prettier-ignore
}
