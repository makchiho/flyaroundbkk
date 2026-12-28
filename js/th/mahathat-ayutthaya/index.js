// Wat Mahathat. Outlines, bearing, trees, walks and the spot of the stone head: the open map (OpenStreetMap through Overture). History and dates: Wikipedia and the signs of the
// Fine Arts Department. Heights of what still stands are judged from the size on the ground and from photographs described on Wikimedia Commons.
import { square } from '../kit/outline.js';
import { COPY } from '../kit/mats.js';
import { bench, lampPost } from '../kit/parts.js';
import { groups } from '../groups.js';
import { around, before, bodhiRoots, broken, dice, door, enclosures, floodlight, hallRuin, headInRoots, heaps, noise, old, ruin, seated, steps, tower, tuft, tufts, worn, wornColumn, wornStair, wornWall } from '../ayutthaya/index.js'; // prettier-ignore
import { housings, skin } from '../ayutthaya/index.js';
import { low } from '../../play/low.js';
export { place } from './place.js';
// the great prang on the map: a cross with cut corners
const CROSS = [[-5, -14.9], [-3.5, -16.4], [3.5, -16.4], [5, -14.9], [5, -8.4], [8.5, -4.9], [14.2, -4.9], [15.7, -3.5], [15.7, 3.9], [14.2, 5.3], [8.5, 5.3], [5, 8.8], [5, 15.2], [3.6, 16.7], [-3.6, 16.7], [-5, 15.2], [-5, 8.8], [-8.5, 5.3], [-14.4, 5.3], [-15.9, 3.9], [-15.9, -3.4], [-14.4, -4.9], [-8.5, -4.9], [-5, -8.4]].reverse(); // prettier-ignore
const spine = (x, z) =>
  Math.abs(x) > Math.abs(z) ? [Math.sign(x) * Math.min(Math.abs(x), 11), 0] : [0, Math.sign(z) * Math.min(Math.abs(z), 12)]; // the middle line of its arms
const T1 = 0.9, // of the outer terrace
  T2 = 2.1; // of the inner one
// floodlights: the great prang, the towers of its court, the halls, the towers along the sides: [x, y, z, turn, strength, metres they carry, tilt]
const LIGHTS = [[-14, 0, 30, -30, 1.4, 14, 42], [14, 0, 30, 30, 1.4, 14, 42], [28, 0, 8, 80, 1.4, 14, 42], [-28, 0, 8, -80, 1.4, 14, 42], [27, 0, -20, 120, 1.4, 14, 42], [-27, 0, -20, -120, 1.4, 14, 42], [0, 0, -29, 180, 1.4, 14, 42], [12.4, 0, 60, 90, 0.8, 8, 28], [-11.4, 0, 60, -90, 0.8, 8, 28], [12.4, 0, 86, 90, 0.8, 8, 28], [-11.4, 0, 86, -90, 0.8, 8, 28], [43.5, 0, 42, -90, 1, 9, 42], [43.5, 0, 12, -90, 1, 9, 42], [43.5, 0, -16, -90, 1, 9, 42], [-43.5, 0, 26, 90, 1, 9, 42], [-43.5, 0, -14, 90, 1, 9, 42], [-43, 0, 57, 45, 1, 9, 42], [25, 0, 42, -160, 1, 9, 42], [-22, 0, 45, 130, 1, 9, 42], [22, 0, -43.6, 40, 1, 9, 42], [-25, 0, -43, -40, 1, 9, 42]]; // prettier-ignore
// walks of brick; earth and straw spread from them into the lawn (../ayutthaya/skin.js)
const WALKS = [[[14, 43], [14, 107], [-13, 106], [-13, 43]], [[-13, -40], [-13, -90.5], [-60, -91], [-59, -36], [-69, -36], [-67, 25], [-65, 88], [-39, 88], [-38, 82.5], [-13, 83]], [[12, -40], [12, -45], [15.4, -44.6], [15.4, -42], [54, -42], [54, 57], [57, 57], [57, 84], [14, 83]], [[12, -45], [10, -97], [-13, -96]], [[13, -91], [38, -91], [38, -42]], [[-12, -44], [-16, -44], [-16, -41], [-59, -40]], [[-72, 25], [-67, 25]], [[1, 107], [1, 111]]]; // prettier-ignore
export function* build(P) {
  P.skin(skin(LIGHTS, WALKS.map((l) => [l, 2.4])));
  P.flood(0xffbc74, 1, 13);
  // every one is a part of its own: only the one before the eye is drawn at its finest, not the whole row it belongs to
  const many = (name, list, o = {}) => {
    for (const [i, q] of list.entries()) {
      const [x, z, r, left, kind = 'bell', lean = 0, to = 0, more = {}] = q;
      P.part(`${name} ${i}`, { near: 110, close: 12, ...o }, function* (g) {
        g.push().move(x, more.y ?? 0, z);
        yield* ruin(g, { r, left, kind, lean, to, seed: Math.round(x * 7 + z * 3) + i + 500, ...more });
        g.pop();
      });
    }
  };
  // ---- the ground ----
  P.part('ground', { near: 260, solid: false }, (g) => {
    P.paving(g, [[-73, -99], [75, -101], [77, 103], [31, 107], [23, 112], [-22, 111], [-30, 107], [-72, 102]], { mat: 'lawn', colour: 0x5f7a34, ink: { p: 0.16, age: 0.35 }, lift: 0.03, cell: 16 }); // prettier-ignore
    const way = (line, w = 2.4) =>
      P.path(g, line, w, { mat: 'bricks', colour: 0x9a5a40, ink: { age: 0.85 }, lift: 0.07, step: 12 });
    for (const l of WALKS) way(l); // prettier-ignore
    // trodden earth in the court of the great prang and before the stone head
    P.paving(g, [[-33, -31], [33, -31], [33, 35], [-33, 35]], { mat: 'bricks', colour: 0x8c6048, ink: { age: 1 }, lift: 0.05 }); // prettier-ignore
    P.paving(g, [[-42.6, 72], [-36, 72], [-36, 84], [-42.6, 84]], { mat: 'slabs', colour: 0xa09078, ink: { age: 0.8 }, lift: 0.06 }); // prettier-ignore
  });
  // ---- the great prang: its foot, and on it what the falls of 1904 and 1911 have left ----
  P.part('great prang', { near: 260, close: 30 }, function* (g) {
    old(g, 0.05, 0.5, 0.85);
    yield* worn(g, square(44.6, 46), [[0.2, 0], [0.2, 0.35], [0, 0.45], [0, 0.72], [0.1, 0.78], [0.1, T1]], { seed: 1, lid: 'kerb', wear: 0.16, cell: 1.2 }); // prettier-ignore
    g.ink('lawn', 0x6b7a38, { p: 0.45, age: 0.4 }).flat(square(44.4, 45.8), T1 - 0.05);
    g.push().move(0, T1 - 0.05, 0);
    old(g, 0.05, 0.45, 0.85);
    yield* worn(g, square(35, 36.4), [[0.16, 0], [0.16, 0.3], [0, 0.4], [0, 0.95], [0.12, 1.05], [0.12, 1.25]], { seed: 2, lid: 'kerb', wear: 0.16, cell: 1.1 }); // prettier-ignore
    g.ink('brick', 0x8c5840, { p: 0.04, q: 0.7, age: 0.9 }).flat(square(34.8, 36.2), 1.2);
    g.pop();
    // tiers of laterite below, brick above; steep flights at the ends of the arms
    g.push().move(0, T2, 0);
    old(g, 0.04, 0.35, 0.9, 'laterite', 0x8a5a44);
    yield* worn(g, CROSS, [[0, -0.08], [0, 0.5], [-0.35, 0.7], [-0.35, 1.5], [-0.1, 1.75], [-0.1, 2.2], [-0.9, 2.3]], { seed: 3, wear: 0.24, lid: false, holes: 0.24 }); // prettier-ignore
    old(g, 0.07, 0.4, 0.85);
    yield* worn(g, CROSS, [[-1, 2.2], [-1, 2.7], [-1.35, 2.9], [-1.35, 3.9], [-1.1, 4.1], [-1.1, 4.6], [-2, 4.7]], { seed: 4, wear: 0.24, holes: 0.26 }); // prettier-ignore
    const top = broken(5, 5, 9, { side: 200, tilt: 0.5, lobes: 1.6, step: 0.6 });
    old(g, 0.1, 0.45, 0.85);
    yield* worn(g, CROSS, [[-2.1, 4.6], [-2.1, 5.2], [-2.3, 5.4], [-2.3, 7.2], [-2, 7.5], [-2, 8], [-2.4, 9.6]], { seed: 5, wear: 0.26, holes: 0.3, bite: 0.5, top, core: spine, heart: (x, z) => 6 + 0.8 * noise(x * 0.3, z * 0.3, 1, 5) }); // prettier-ignore
    // the stump of the cell in the middle
    g.push().move(-0.6, 6.2, -0.4);
    yield* worn(g, square(8.6), [[0, 0], [0, 6]], { seed: 6, wear: 0.3, holes: 0.3, bite: 0.6, top: broken(7, 0.6, 5.6, { side: 235, tilt: 0.6 }), heart: 1.2 }); // prettier-ignore
    g.pop();
    for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90, 1, (g) => (old(g, 0.03, 0.45, 0.9), g.at(0, 0, 13.6, 0, 1, (g) => wornStair(g, 3.2, 4.6, 4.4, { seed: 10 + i, rise: 0.3, cheeks: 0.5, wear: 0.09 })))); // prettier-ignore
    g.pop();
    // ways up to the terraces, and in front the two chapels that flank the great stair
    for (const [x, z, a, w] of [[0, 23.1, 0, 5], [22.4, 0, 90, 3], [0, -23.1, 180, 3], [-22.4, 0, 270, 3]]) g.at(x, 0, z, a, 1, (g) => (old(g, 0.04, 0.5), wornStair(g, w, T1, 1.4, { seed: a + 1, cheeks: 0.4, rise: 0.22 }), g.at(0, T1 - 0.05, -4.85 + (a % 180 ? 0 : 0.1), 0, 1, (g) => wornStair(g, w, 1.25, 1.8, { seed: a + 2, cheeks: 0.4, rise: 0.22 })))); // prettier-ignore
    for (const x of [-7.6, 8.8]) {
      g.push().move(x, 0, 23.6);
      old(g, 0.14, 0.45);
      yield* worn(g, square(3.8, 10.2), [[0.12, 0], [0.12, 0.5], [0, 0.6], [0, 3.2]], { seed: 20 + x, wear: 0.16, top: broken(21 + x, 1.2, 3.1, { side: 90 }), heart: 1.9 }); // prettier-ignore
      g.pop();
    }
  });
  // ---- towers round it: four at the corners, a ring of small ones, four at the corners of the court ----
  many('corner towers', [[-11.6, 12.7, 3.6, 0.52, 'bell', 1.5, 40], [11.9, 12.6, 3.7, 1, 'bell', 2.2, 120], [-11.8, -12.3, 3.7, 0.7, 'bell', 1.2, 250], [11.7, -12.4, 3.7, 0.43, 'bell', 0.8, 10]].map((q) => [...q, { y: T2 - 0.05, h: 15.5, cell: 1.7 }]), { near: 180 }); // prettier-ignore
  const small = [[-19.6, 20.8, 0.38], [-11.6, 21, 0.55], [-3.3, 20.9, 0.22], [4.7, 21.1, 0.3], [12.9, 20.9, 0.72], [19.8, 20.6, 0.42], [-19.6, 13, 0.3], [-19.6, 5.3, 0.6], [-19.6, -4.9, 0.36], [-19.6, -12.7, 0.2], [-19.7, -20.1, 0.5], [-12.4, -20.3, 0.28], [-4.9, -20.4, 0.62], [4.6, -20.2, 0.34], [12, -20.4, 0.46], [19.7, -20.3, 0.25], [19.8, -5.1, 0.66], [19.9, -12.9, 0.4], [19.9, 5.1, 0.24], [19.9, 12.8, 0.52]]; // prettier-ignore
  const ringed = ([x, z, left], i) => [
    x,
    z,
    2.15,
    left,
    'bell',
    (i * 7) % 4,
    i * 67,
    { y: T1 - 0.05, h: 8.6, tiers: 1, terrace: 0.05, cell: 3.8 },
  ];
  many('small towers', small.map(ringed), { near: 110 });
  many('towers of the court', [[-29.1, 31.6, 3.5, 0.86, 'prang', 2.6, 60], [29.8, 31.9, 3.1, 1, 'prang', 0.8, 200], [-29.5, -26, 3.6, 0.5, 'prang', 1.4, 300], [29.9, -28.2, 2.9, 0.95, 'prang', 3.4, 20]].map((q) => [...q, { h: q[2] * 4.6, cell: 1.35 }]), { near: 180 }); // prettier-ignore

  // ---- the gallery round the court: outer wall, stumps of columns, images along the wall ----
  const images = [],
    r = dice(77);
  for (let s = 0; s < 4; s++)
    P.part(`gallery ${s}`, { near: 130, close: 8 }, function* (g) {
      g.push().turn(s * 90);
      // the court is a little longer to the front
      const d = [43, 40.6, 39.4, 40.7][s], half = s % 2 ? 41.2 : 40.6, mid = s === 1 ? -1.8 : s === 3 ? 1.8 : 0, inner = [36, 33.6, 32.4, 33.8][s]; // prettier-ignore
      const gap = s === 0 ? 8.4 : 2.2; // the great hall stands in the front side
      for (const e of [-1, 1]) {
        const a = e > 0 ? gap : -half, b = e > 0 ? half : -gap, l = b - a, x = (a + b) / 2 + mid; // prettier-ignore
        old(g, 0.08, 0.6);
        g.push().move(x, 0, (d + inner) / 2);
        yield* worn(
          g,
          square(l, d - inner),
          [
            [0.12, 0],
            [0.12, 0.25],
            [0, 0.32],
            [0, 0.62],
          ],
          { seed: 40 + s * 2 + e, lid: 'kerb', cell: 1.2 },
        );
        g.ink('brick', 0x95583c, { p: 0.06, q: 0.8, age: 0.85 }).flat(square(l, d - inner), 0.58);
        g.pop();
        const n = Math.round(l / 11);
        for (let k = 0; k < n; k++) {
          old(g, 0.3, 0.45);
          g.push().move(a + mid + ((k + 0.5) * l) / n, 0.5, d - 0.6);
          yield* wornWall(g, l / n + 0.05, 1.4 + 3.2 * r(), 0.9, {
            seed: 50 + s * 20 + k + e * 5,
            low: 0.12,
            foot: 0.12,
            wear: 0.1,
          });
          g.pop();
        }
        for (let c = a + 1.4; c < b - 1; c += 3.5)
          if (r() > 0.25 && g.level) {
            old(g, 0.1 + 0.45 * r(), 0.4);
            g.push()
              .move(c + mid, 0.55, inner + 0.6)
              .roll(r() * 5 - 2.5);
            yield* wornColumn(g, 0.36, 0.25 + 2.1 * r() ** 2.4, { seed: 60 + s * 40 + Math.round(c), sides: 8 });
            g.pop();
          }
      }
      g.pop();
    });
  const q = dice(78);
  for (const [s, from, to, d] of [
    [0, -39, -12, 43],
    [0, 12, 39, 43],
    [1, -36, -5, 40.6],
    [2, 6, 37, 39.4],
    [3, 4, 34, 40.7],
    [3, -30, -8, 40.7],
  ])
    // prettier-ignore
    for (let c = from; c < to; c += 1.7) {
      if (q() < 0.22) continue;
      const a = (s * Math.PI) / 2, z = d - 2.1; // prettier-ignore
      images.push([c * Math.cos(a) + z * Math.sin(a), 0.98, z * Math.cos(a) - c * Math.sin(a), s * 90 + 180 + (q() - 0.5) * 7, 1.3 + 0.35 * q(), [0xb09c80, 0xa08c74, 0xb5a78e, 0xa88468][Math.floor(q() * 4)], q() * 0.3, [0, 1, 0, 1, 2, 0, 1, 0, 1][Math.floor(q() * 9)]]); // prettier-ignore
    }
  const kinds = [{ left: 0.69, arms: 2 }, { left: 0.6, arms: 0 }, { left: 0.32, arms: 0 }].map((o, i) => ({ ...o, seed: i + 11, mat: 'concrete', colour: COPY, age: 0.5, worn: 1.1 })); // prettier-ignore
  yield* before(kinds);
  kinds.forEach((o, k) => P.copies(`image ${k}`, { near: 24, close: 6, far: 150 }, (g) => seated(g, 1, o), images.filter((q) => q[7] === k).map((q) => q.slice(0, 7)))); // prettier-ignore
  P.copies('seat', { near: 60, far: 160, solid: true }, (g) => old(g, 0.2, 0.5, 0.85, 'brick').box(0, -0.45, 0, 1.3, 0.47, 0.95).box(0, -0.08, 0, 1.42, 0.1, 1.05), images.map(([x, y, z, a]) => [x, y, z, a, 1, undefined, q() * 0.4])); // prettier-ignore

  // ---- the great hall of prayer in front, the ordination hall behind ----
  P.part('great hall', { near: 160, close: 20 }, function* (g) {
    g.push().move(0.8, 0, 72.6);
    yield* hallRuin(g, 19.8, 59.4, { seed: 31, floor: 1.5, wall: 4.6, low: 0.2, columns: 6.2, every: 4.1, thick: 1.2, windows: true, image: 2.7, imageOf: { left: 0.6, arms: 0, cell: 1.6, mat: 'concrete', colour: 0x978570, plaster: 0, worn: 1.3 }, ink: [0.3, 0.45] }); // prettier-ignore
    g.pop();
    // the porch at its back reaches into the court
    g.push().move(0.35, 0, 37.6);
    old(g, 0.12, 0.5);
    yield* worn(
      g,
      square(13.3, 11.2),
      [
        [0.2, 0],
        [0.2, 0.5],
        [0, 0.6],
        [0, 1.45],
      ],
      { seed: 32, wear: 0.16, lid: 'kerb' },
    );
    g.ink('brick', 0x95583c, { p: 0.05, q: 0.75, age: 0.85 }).flat(square(13.1, 11), 1.4);
    old(g, 0.3, 0.4);
    for (const e of [-1, 1]) { g.push().move(e * 5.7, 1.35, 0).turn(90); yield* wornWall(g, 10.8, 5.2, 1.1, { seed: 33 + e, low: 0.3, wear: 0.12 }); g.pop(); } // prettier-ignore
    g.at(0, 0, -5.6, 180, 1, (g) => (old(g, 0.05, 0.45), wornStair(g, 4, 1.42, 2.2, { seed: 34, cheeks: 0.4, rise: 0.22 })));
    g.pop();
  });
  P.part('ordination hall', { near: 140, close: 18 }, function* (g) {
    g.push().move(-0.2, 0, -67.3);
    yield* hallRuin(g, 16.6, 48, { seed: 35, floor: 1.2, wall: 3.4, low: 0.12, columns: 3.6, every: 4.2, thick: 1, image: 1.9, imageOf: { left: 0.55, arms: 0, cell: 1.6, mat: 'concrete', colour: 0x978570, plaster: 0 } }); // prettier-ignore
    g.pop();
  });
  // ---- towers in rows along both sides; no two stand alike or straight ----
  many('towers north', [[46.9, 51.8, 4.5, 0.62, 'bell', 1.5, 20], [49, 34.3, 3.9, 0.9, 'bell', 3.1, 80], [49.5, 19.9, 3.9, 0.45, 'bell', 1, 0], [49.6, 6.1, 3.9, 0.3, 'bell', 2, 200], [49.2, -8.6, 3.9, 1, 'bell', 2.4, 260], [49.3, -21.4, 3.9, 0.55, 'bell', 1.4, 130], [48.9, -35.1, 3.9, 0.36, 'bell', 1, 10], [31, 49.3, 4, 0.74, 'bell', 4.2, 330]]); // prettier-ignore
  many('towers south', [[-48.8, -6.6, 4.1, 0.95, 'bell', 3.6, 290], [-49.5, -19.8, 3.9, 0.4, 'bell', 1, 0], [-49.6, -32.7, 3.9, 0.66, 'bell', 2, 180], [-47.8, 20.1, 3.2, 0.85, 'redent', 2.8, 100, { h: 13 }], [-47.5, 32.6, 3.2, 0.42, 'redent', 1, 30, { h: 13 }], [-48.1, 7.2, 3.2, 0.3, 'square', 1, 0, { h: 13 }], [-28, 51.3, 5, 0.48, 'bell', 1.2, 60], [-36.8, 50.4, 2.1, 0.7, 'redent', 3, 200, { h: 9 }], [-18.4, 50.8, 2.3, 0.5, 'bell', 2, 0], [-58.8, 58.2, 1.9, 0.6, 'bell', 2, 90]]); // prettier-ignore
  many('towers west', [[18.3, -48.8, 3.9, 0.8, 'bell', 2.2, 170], [31.2, -49.1, 3.9, 0.34, 'bell', 1, 0], [-19, -49.2, 3.9, 0.58, 'bell', 1.8, 60], [-32.1, -48.2, 4.2, 0.7, 'square', 1.6, 220], [48.5, -50.8, 5.7, 0.34, 'redent', 1, 0, { h: 20 }], [-50.6, -48.3, 4.9, 0.5, 'redent', 1.6, 300, { h: 19 }], [21.4, -96, 2.3, 0.4, 'bell', 2, 0], [34.2, -94.9, 2.2, 0.75, 'bell', 3, 140], [-18.9, -95.3, 2, 0.6, 'square', 2, 90], [-24.1, -95.7, 1.7, 0.35, 'square', 1, 0]]); // prettier-ignore
  // the chedi of eight sides that goes up in four storeys
  P.part('eight sides', { near: 170, close: 18 }, function* (g) {
    g.push().move(-49.9, 0, 49.8).tilt(0.7);
    const oct = (r) => Array.from({ length: 8 }, (_, i) => ((a) => [Math.cos(a) * r, Math.sin(a) * r])(((i + 0.5) * Math.PI) / 4)), L = []; // prettier-ignore
    L.push({ h: 1.3, plan: square(11.8), prof: steps(3, 1.3, 0.4), ink: [0.06, 0.55] });
    let q = 5.1;
    for (const h of [3.4, 2.9, 2.5, 2.1]) {
      L.push({ h, plan: oct(q), prof: [[0.14, 0], [0.14, 0.25], [0, 0.4], [0, h * 0.74], [0.14, h * 0.8], [0.14, h * 0.86], [0.3, h * 0.94], [0.3, h]], ink: [0.32, 0.35], wear: 0.14 }); // prettier-ignore
      q *= 0.77;
    }
    yield* tower(g, L, { seed: 90, cut: 11.8, ragged: 1.6 });
    // a blind niche on each side of each storey
    let y = 1.3;
    q = 5.1;
    for (const h of [3.4, 2.9, 2.5]) {
      for (let i = 0; i < 8; i++) if ((i * 5 + Math.round(h * 3)) % 7) g.at(0, 0, 0, i * 45, 1, (g) => door(g, q * 0.34, h * 0.5, q * 0.925, y + h * 0.16, false)); // prettier-ignore
      y += h;
      q *= 0.77;
    }
    g.pop();
  });
  // ---- lesser halls among the towers ----
  const halls = (name, list) => {
    for (const [i, [x, z, w, l, back]] of list.entries())
      P.part(`${name} ${i}`, { near: 100, close: 14 }, function* (g) {
        g.push().move(x, 0, z).turn(back ? 180 : 0); // prettier-ignore
        yield* hallRuin(g, w, l, { seed: Math.round(x + z * 2) + 300 + i, floor: 0.55 + 0.1 * (i % 4), wall: 1.5 + ((i * 7) % 5) * 0.4, columns: 1.6, stairs: 1, back: 0, image: i % 2 ? 1.5 : 0, imageOf: { left: 0.66, arms: 0, plaster: 0.4, cell: 1.9 } }); // prettier-ignore
        g.pop();
      });
  };
  halls('halls south', [[-50.2, 72.1, 11, 21.8], [-29.4, 68.6, 9.4, 15.2], [-58.1, 25.9, 8.8, 19.2], [-58.7, -1.9, 9.8, 20.8]]); // prettier-ignore
  halls('halls north', [[30.6, 63, 9.6, 18.6], [49.5, 71.9, 9.6, 18.8], [61.5, 32.5, 11.2, 21.8], [61.4, 1, 8.3, 15.8], [61, 16.3, 4.6, 4.8], [59.8, 50, 5.9, 6.5]]); // prettier-ignore
  halls('halls west', [[48.3, -72.5, 11.5, 24.2, 1], [-50.6, -70.4, 13, 28.6, 1], [-31.2, -77.5, 9.2, 19.5, 1], [26.7, -80.8, 16.2, 15, 1], [-40.5, -81.7, 4.4, 6.8, 1], [48.1, -93.3, 6.4, 6.4, 1]]); // prettier-ignore
  halls('halls east', [[-25.7, 93.1, 17.8, 10.8], [31.2, 92.8, 24.2, 12.2], [56.3, 92.7, 15.4, 9.2]]); // prettier-ignore

  // ---- the stone head in the roots of the bodhi tree, on the north side of the hall ----
  const TREE = [-44.1, 77.8];
  P.part('bodhi roots', { near: 60, close: 13 }, function* (g) {
    g.move(TREE[0], 0, TREE[1]).turn(90);
    yield* bodhiRoots(g);
  });
  P.part('stone head', { near: 70, close: 0, solid: false }, (g) => headInRoots(g.move(TREE[0], 0, TREE[1]).turn(90)));
  P.tree('rain', TREE[0] - 0.95, TREE[1] - 0.05, 15.2, { wide: 2, y: -0.4, lamp: 0 }); // the crown on the limbs of roots.js; its own trunk stands inside, the foot under the soil: planted higher up, the engine's roots hang in the air. The fig brings props
  P.part('before the head', { near: 80 }, (g) => {
    // a rope at the height of a knee: one sits down here
    const line = [[-44.4, 73.4], [-41.2, 73.4], [-41.2, 82.2], [-44.4, 82.2]]; // prettier-ignore
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6); // prettier-ignore
      for (let k = 0; k < n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], e = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]; // prettier-ignore
        g.ink('teak', 0x5a4632, { age: 0.6 }).box(p[0], 0, p[1], 0.09, 0.55, 0.09);
        g.ink('rope', 0xb8a888).tube([[p[0], 0.5, p[1], 0.014], [(p[0] + e[0]) / 2, 0.4, (p[1] + e[1]) / 2, 0.014], [e[0], 0.5, e[1], 0.014]], 4); // prettier-ignore
      }
    }
    g.at(-40.9, 0, 83.6, 90, 1, (g) => { g.ink('teak', 0x4a3424, { age: 0.6 }).both((g) => g.box(0.62, 0, 0, 0.08, 1.35, 0.08)); P.sign(g.move(0, 0.78, 0.04), ['กรุณานั่งลงเมื่อถ่ายภาพ', 'Please sit down for pictures'], 1.2, 0.5, { back: 0x4a3424, ink: 0xf4ead0 }); }); // prettier-ignore
    for (const [x, z, a] of [[-33.7, 85.5, 180], [-23.6, 79.6, 90], [-19.2, 86.3, 180]]) g.at(x, 0.03, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
  });
  // ---- the wall round all of it, stepped forward at the front ----
  const wall = [[1.4, 111.6], [14, 111.9], [23.3, 112.1], [23.4, 108.3], [30.6, 108.4], [30.7, 104.1], [76.4, 103.5], [74.9, -102.4], [12.6, -100.8], [-1.2, -100.4], [-14.3, -100], [-74.3, -98.5], [-72.9, 24.8], [-71.9, 102.8], [-30, 103.3], [-30, 107.4], [-22.3, 107.5], [-22.3, 111], [-11.8, 111.3], [1.4, 111.6]]; // prettier-ignore
  const o = { open: [[1.4, 111.6], [-11.8, 111.3], [14, 111.9], [-72.9, 24.8], [-1.2, -100.4]], thick: 1 }; // prettier-ignore
  enclosures(P, 'wall front', [[[...wall.slice(13), ...wall.slice(1, 7)], 1.9, 600, 0.3], [wall.slice(11, 14), 1.7, 680, 0.2]], o); // prettier-ignore
  enclosures(P, 'wall behind', [[wall.slice(6, 8), 1.7, 640, 0.2], [wall.slice(7, 12), 1.7, 660, 0.2]], o);
  // walls that lead from the gallery to the back
  enclosures(P, 'inner walls', [[[[-14.2, -99.5], [-13.6, -40.5]], 1.3, 700, 0.15], [[[12.6, -100], [13.8, -40.5]], 1.3, 710, 0.15]], { open: [[-14.1, -90.5], [-13.6, -44], [12.8, -91], [13.8, -44.7]] }); // prettier-ignore

  // ---- small things ----
  // in groups, for the board is all of it there is from afar: so far from that, phones never drew the heaps
  groups(P, 'fallen bricks', { near: 70, within: 30 }, (g) => {
    for (const [x, z, wide] of [[-24, 26, 2.4], [25, 27, 2.2], [-26, -8, 2], [27, 12, 2.4], [26, -16, 2], [-8, -28, 2.2], [10, -27, 2.6], [-56, 12, 2], [41, 27, 1.8], [56, -3, 2.2], [42, -14, 2], [-55, -26, 2.2], [24, 56, 2.4], [-19, 60, 2], [40, 60, 2], [-40, 62, 1.8], [22, -60, 2.4], [-20, -62, 2.2], [40, -88, 2], [-57, 44, 2]]) g.at(x, 0, z, 0, 1, (g) => heaps(g, [[0, 0, wide]], 900 + x * 31 + z * 7)); // prettier-ignore
  });
  P.part('board', { near: 70 }, (g) => {
    g.at(5.5, 0, 107, 8, 1, (g) => { g.ink('teak', 0x4a3424, { age: 0.6 }).both((g) => g.box(1.05, 0, 0, 0.12, 1.75, 0.12)); P.sign(g.move(0, 0.85, 0.04), ['วัดมหาธาตุ', 'WAT MAHATHAT'], 2, 0.85, { back: 0x4a3424, ink: 0xf4ead0 }); }); // prettier-ignore
  });
  P.copies('tufts', { near: 22, far: 30 }, tuft, tufts([wall, around(22.7, 23.4), around(41, 41.4, 0, 1.8), around(8.6, 24.4, -0.2, -67.3), around(10.2, 30, 0.8, 72.6)], 1.2)); // prettier-ignore
  P.copies('floodlight', { near: 30, far: 90 }, floodlight, housings(LIGHTS));
  const posts = [[-34, 90], [-40, 66], [18, 88], [-62, 88], [40, 82], [57, 60], [-17, 106]]; // prettier-ignore
  P.copies(
    'lamp',
    { near: 60, far: 400 },
    (g) => lampPost(g, 3),
    posts.map(([x, z]) => [x, 0, z]),
  );
  for (const [x, z] of posts) P.lamp(x, 3, z, 0.55);
  P.lamp(-41.5, 1.6, 77.6, 0.16, 0xffc890, { spark: false });
  for (const [x, z, s] of [[0, 28, 0.7], [27, 0, 0.6], [-27, 0, 0.6], [0, -28, 0.6], [1, 60, 0.5], [1, 84, 0.5], [49, 28, 0.4], [-49, 26, 0.4]]) P.lamp(x, 1.4, z, s, 0xffa850, { spark: false }); // prettier-ignore

  // ---- trees where the map has them ----
  for (const [k, x, z, h, w] of [['tamarind', 44.7, 59.5, 12], ['rain', -14.2, 51.2, 13], ['tamarind', 20.5, 64, 11], ['tamarind', -18.2, 58.5, 11], ['fig', -39.3, 59.1, 12], ['tamarind', -70, 10.8, 12], ['fig', -28.5, 20.9, 9], ['tamarind', -11.6, 69.7, 10], ['rain', -19.9, 71.8, 14], ['tamarind', 66.2, -17.2, 12], ['rain', 68.8, -28.1, 14], ['fig', 60.7, -28.7, 11], ['tamarind', -30.9, -61.8, 12], ['fig', 26.7, -55.6, 10], ['rain', 66, 66, 15, 6], ['tamarind', -68, 41, 12], ['fig', -62, 66, 12], ['tamarind', 30, 76, 11], ['rain', -18, 79, 13], ['tamarind', 71, -45, 12], ['tamarind', 62, -76, 13], ['rain', -69, -38, 14, 6], ['rain', -66, -80, 16, 6], ['tamarind', 70, 90, 12], ['frangipani', -36, 96, 4.5], ['frangipani', 17, 103, 4.5], ['frangipani', -17, 103, 4.5]]) P.tree(k, x, z, h, { wide: w ?? 4 }); // prettier-ignore

  // ---- people ----
  P.crowd(-38.6, 73.4, 3, 1, { turn: 300 }); // they leave the way to the head free
  P.crowd(-37.6, 82, 2, 0.9, { turn: 240 });
  P.crowd(14, 60, 3, 2);
  P.crowd(0, 40, 2, 1.4, { y: 1.4, turn: 180 });
  P.crowd(27, -8, 3, 2);
  P.crowd(-54, 16, 2, 1.5);
  P.crowd(2, 106, 5, 3, { turn: 180 });
  P.seat([[-33.7, 0.48, 85.5, 180], [-23.6, 0.48, 79.6, 90], [-19.6, 0.48, 86.3, 180]]); // prettier-ignore
  P.walk([[1.4, 110], [14, 106], [14, 83], [57, 84], [57, 57], [54, 57], [54, -42], [15.4, -42], [12, -45], [10, -97], [-13, -96], [-13, -44], [-59, -40], [-59, -36], [-69, -36], [-67, 25], [-65, 88], [-39, 88], [-38, 82.5], [-13, 83], [-13, 106], [1.4, 110]], { width: 1.8, perMetre: 0.04 }); // prettier-ignore
  P.walk([[-28, 28], [28, 28], [28, -26], [-26, -26], [-28, 28]], { width: 2.5, perMetre: 0.04 }); // prettier-ignore
  P.sound('birds', -40, 8, 70, { r: 70 });
  P.sound('birds', 60, 8, -30, { r: 70 });
  low(P, [[-39, 77.8, 3.2]]); // one keeps one's own head below the image's
  P.point({ id: 'head', name: 'The head in the roots', local: 'เศียรพระในรากโพธิ์', x: -39, z: 77.8, r: 4, kind: 'shrine', about: 'Nobody knows how the head came to lie here; the roots of the bodhi tree grew round it. People sit down for a picture, so that no one stands higher than the Buddha.' }); // prettier-ignore
  P.point({ id: 'prang', name: 'The fallen prang', local: 'พระปรางค์ประธาน', x: 0, z: 31, r: 4, kind: 'view', about: 'The great prang broke down twice, in 1904 and in 1911. Its foot of laterite and brick still carries the stairs.' }); // prettier-ignore
  P.point({ id: 'images', name: 'Images along the gallery', local: 'พระพุทธรูปในระเบียงคด', x: 30, z: 38, r: 4, kind: 'shrine', about: 'Rows of seated images lined the gallery. The city was burnt in 1767; most have been without heads since then or since the years of the treasure hunters.' }); // prettier-ignore
  P.point({ id: 'octagon', name: 'The chedi of eight sides', local: 'เจดีย์แปดเหลี่ยม', x: -42, z: 42, r: 4, kind: 'view', about: 'Eight sides and four storeys that grow smaller upwards: there is no other like it in the old city.' }); // prettier-ignore
}
