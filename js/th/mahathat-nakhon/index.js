// Wat Phra Mahathat in Nakhon Si Thammarat: the white bell with the golden tip, the gallery round its foot with the elephants, the three halls of the
// stair, the small chedis and the long cloister. Plan and the height of the chedi: the open map (OpenStreetMap, Overture). Heights of the parts, the
// number and places of the small chedis and everything small are made up after the way such temples are built.
import { chedi, bellShape, rings } from '../kit/chedi.js';
import { altar, bud, cloister, column, hall, offerings, sala } from '../kit/halls.js';
import { buddha, elephant, singha } from '../kit/figures.js';
import { bench, lampPost, pot } from '../kit/parts.js';
import { square, lotus } from '../kit/outline.js';
import { COPY } from '../kit/mats.js';
import { shack } from '../andaman.js';
import { place } from './place.js';
export { place };
const { sin, cos, max, round, PI, floor, hypot } = Math;
const WHITE = 0xece7dc,
  ROOF = 0x984226,
  SAFFRON = 0xf0b428;
const hash = (i, j) => {
  const s = sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - floor(s);
};
const lime = (g, age = 0.2) => g.ink('wash', WHITE, { age: age * 0.55, glow: 0.28 });
const gold = (g) => g.ink('gold', undefined, { age: 0.12, glow: 1 });
const LAWNS = [[48.9, 12, 67.1, 38.2], [48.9, 41.8, 67.1, 70.5], [71.4, 12, 83.5, 32], [46, -58, 83, -4.5]]; // prettier-ignore
/** half the square of its foot, half the gallery's; the terrace over it */
const BASE = 15.4,
  WALK = 20,
  UP = 8.2;
export function* build(P) {
  P.flood(0xffe0b0, 2, 30, 1);
  // ---- the great chedi ----
  P.part('chedi', { near: 420, close: 0 }, great); // nobody comes nearer to its bell than thirty metres
  // the eight who walk round its neck, 27 metres up: whole only for those who look up from the court
  P.copies(
    'disciples',
    { near: 75, far: 420 },
    (g) => buddha(g.base(-27).lit(1), 2.9, { pose: 'walking', manner: 'sukhothai', skin: 'wash', robe: undefined }),
    Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4; return [2.85 * sin(a), 27.25, 2.85 * cos(a), i * 45 + 90]; }), // prettier-ignore
  );
  yield;
  P.part('gallery at its foot', { near: 200, close: 30 }, (g) => {
    for (let a = 0; a < 360; a += 90) g.at(0, 0, 0, a, 1, (g) => side(g, a === 180));
  });
  // merlons round the terrace, shaped like the stones that bound a temple
  const merlons = [];
  for (let a = 0; a < 4; a++)
    for (let i = 0; i < 24; i++) {
      const u = -BASE + 0.65 + i * 1.28, c = cos((a * PI) / 2), s = sin((a * PI) / 2), z = BASE - 0.35; // prettier-ignore
      merlons.push([u * c + z * s, UP + 0.55, z * c - u * s, a * 90]);
    }
  P.copies('merlon', { ground: 0, near: 60, far: 420, close: 0 }, (g) => {
    lime(g, 0.55);
    if (g.fine) g.plate([[-0.36, 0], [0.36, 0], [0.4, 0.55], [0.26, 0.85], [0, 1.15], [-0.26, 0.85], [-0.4, 0.55]], 0, 0.26); // prettier-ignore
    else g.quad([-0.38, 0, 0.1], [0.38, 0, 0.1], [0.2, 1, 0.1], [-0.2, 1, 0.1]);
  }, merlons); // prettier-ignore
  // twenty-two elephants look out of the base, golden images stand between them
  const heads = [], images = []; // prettier-ignore
  for (let a = 0; a < 4; a++) {
    const c = cos((a * PI) / 2), s = sin((a * PI) / 2), put = (L, u, y, z) => L.push([u * c + z * s, y, z * c - u * s, a * 90]); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const u = -12.75 + i * 5.1;
      if (a === 2 && (i === 2 || i === 3)) continue; // the stair
      put(heads, u, 0.62, BASE - 0.1);
    }
    for (let i = 0; i < 7; i++)
      if (a !== 2 || i < 2 || i > 4) put(images, -15.3 + i * 5.1 + (i === 0 ? 1.1 : i === 6 ? -1.1 : 0), 0.6, BASE + 0.55);
  }
  P.copies('elephants', { near: 26, far: 90, close: 0, solid: true }, (g) => elephant(g, 2.1, { half: true, skin: 'wash', colour: 0xe8e2d4, o: { age: 0.2 } }), heads); // prettier-ignore
  P.copies('standing images', { near: 10, far: 80, close: 0, solid: true }, (g) => {
    lime(g, 0.3).courses(square(1, 0.8), lotus(0.5, 0.08));
    g.at(0, 0.5, 0, 0, 1, (g) => buddha(g, 2.1, { pose: 'standing', manner: 'sukhothai', skin: 'gold' }));
  }, images); // prettier-ignore
  // the cloth the town winds round the bell once a year
  P.part('cloth', { near: 200, close: 0, solid: false }, (g) => {
    const n = g.fine ? 72 : 30;
    for (const [r, y, h, c, seed] of [
      [10.62, 11.35, 0.85, SAFFRON, 0],
      [10.42, 12.3, 0.55, 0xf6ead0, 2],
    ]) {
      g.ink('cloth', c, { age: 0.1, glow: 0.4 });
      g.sheet((u, v) => { const a = u * 2 * PI, sag = 0.09 * sin(a * 16 + seed) ** 2; return [r * sin(a), y + v * h - sag * (1 - v * 0.5), r * cos(a)]; }, n * 2, 2, { wrap: true }); // prettier-ignore
    }
  });
  yield;
  // ---- north of it: the stair hall and the three halls side by side before it ----
  const inner = ['wash', 0xefe6d2, { age: 0.08, glow: 0.5 }];
  const roof = { field: ROOF, colour: ROOF, age: 0.65 };
  P.part('stair hall', { near: 90, close: 6 }, (g) =>
    g.at(0, 0, -33.4, 180, 1, (g) => {
      hall(g, { w: 12, l: 24.4, floor: 0.6, wall: 6.4, bays: 6, porch: [0, 0], aisles: 0, front: 1, back: 0, steps: 0, altar: false, inner, shoes: false, roof: { ...roof, laps: 3, front: 1, back: 0 } }); // prettier-ignore
      // the stair up to the terrace: its doors are shut, only the wardens go up
      const n = 22, rise = 3.6 / n, t = 0.32; // prettier-ignore
      g.ink('granite', undefined, { age: 0.4 });
      if (g.fine)
        for (let i = 0; i < n; i++) g.box(0, 0.6, -10.6 + ((n - i) * t) / 2, 4.4, rise * (i + 1), (n - i) * t, { no: 'z' });
      else g.quad([-2.2, 0.6, -3.6], [2.2, 0.6, -3.6], [2.2, 4.2, -10.6], [-2.2, 4.2, -10.6]);
      g.at(0, 4.2, -11.65, 0, 1, (g) => {
        lime(g, 0.2).box(0, -3.6, 0, 6.4, 7.4, 0.5);
        g.ink('carved', 0x7a3418, { age: 0.2, glow: 0.4 }).both((g) => g.box(0.72, 0, 0.27, 1.38, 3, 0.1));
        gold(g).both((g) => g.box(1.55, 0, 0.3, 0.22, 3.2, 0.16));
        g.box(0, 3.1, 0.3, 3.5, 0.28, 0.2, { under: true });
        g.tri([-1.9, 3.38, 0.36], [1.9, 3.38, 0.36], [0, 5.1, 0.36]);
      });
      // low walls beside it, and those who keep it
      for (const s of [-1, 1]) {
        g.ink('stucco', 0xd8b46a, { age: 0.3, glow: 0.5 });
        g.at(s * 2.5, 0.6, 0, -90, 1, (g) => g.plate([[-10.6, 0], [-3.2, 0], [-3.2, 0.9], [-10.6, 4.7]].map(([z, y]) => [z, y]), 0.25, 0.5)); // prettier-ignore
        g.at(s * 3.5, 0.6, -2.6, 0, 1, (g) => {
          lime(g, 0.3).courses(square(1.5, 1.7), lotus(0.6, 0.1));
          g.at(0, 0.6, 0, 0, 1, (g) => singha(g, 1.9, { skin: 'wash', colour: 0xd9b25a }));
        });
      }
    }),
  );
  for (const [x, w, wall, name] of [[0, 9.8, 6.2, 'middle hall'], [-9.6, 8.6, 5, 'western hall'], [9.6, 8.6, 5, 'eastern hall']])
    P.part(name, { near: 40, close: 1.5 }, (g) =>
      g.at(x, 0, -58.6, 180, 1, (g) =>
        hall(g, { w, l: 25.4, floor: 0.6, wall, bays: 7, porch: [1, 0], aisles: x ? 0 : 2, front: 1, back: x ? 0 : 1, steps: 3, inner, roof: { ...roof, laps: x ? 2 : 3, front: 1, back: 0 }, altar: x ? (g) => altar(g, 3.6, 2.1, { manner: 'sukhothai' }) : false }), // prettier-ignore
      ),
    ); // prettier-ignore
  yield;
  // ---- the long cloister ----
  const D = 5.6, wing = { d: D, h: 3.5, bay: 3.6, floor: 0.6, style: 'south', walls: ['wash', WHITE, { age: 0.2, glow: 0.4 }], roof: { field: ROOF, colour: ROOF, age: 0.65, gable: 'wash', ground: 0xe4dccb } }; // prettier-ignore
  const W = -42,
    E = 43.2,
    N = -86,
    S = 44.2,
    GATE = 3.8; // prettier-ignore  outer faces, and the middle of the way in
  const wings = [
    [(W + E) / 2, S, 180, E - W, 'south'],
    [(W + E) / 2, N, 0, E - W, 'north'],
    [W, (N + S) / 2, 90, S - N - 2 * D, 'west'],
    [E, (N + D + GATE - 3.4) / 2, -90, GATE - 3.4 - N - D, 'east, north of the gate'],
    [E, (GATE + 3.4 + S - D) / 2, -90, S - D - GATE - 3.4, 'east, south of the gate'],
  ];
  const seats = [];
  for (const [x, z, a, l, name] of wings) {
    P.part('cloister, ' + name, { near: 110, close: 0 }, (g) => g.at(x, 0, z, a, 1, (g) => cloister(g, l, wing)));
    const n = round((l - (a === 0 || a === 180 ? 2 * D : 0)) / 2.4), c = cos((a * PI) / 180), s = sin((a * PI) / 180); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2) * 2.4;
      seats.push([x + u * c + 1.15 * s, 0.6, z - u * s + 1.15 * c, a]);
    }
  }
  P.copies('images in the cloister', { near: 11, far: 90, close: 0, solid: true }, (g) => {
    lime(g, 0.3).courses(square(1.7, 1.2), lotus(0.75, 0.1));
    if (!g.fine) return void g.at(0, 0.75, 0, 0, 1, seated);
    g.at(0, 0.75, 0, 0, 1, (g) => buddha(g, 1.65, { pose: 'earth', manner: 'sukhothai', skin: 'gold' }));
  }, seats); // prettier-ignore
  yield;
  // ---- the small chedis: gifts of many centuries, no two alike ----
  const small = [[], [], []], taken = [[-7, -80, 7, -20], [-16, -75, 16, -44], [22, 0.6, 45, 7]]; // prettier-ignore
  const HALLS = [[24.5, -44.4, 7, 8, 180], [26, -66.5, 7, 9, -90], [-29, -68, 6.6, 8, 90], [-28.6, -33, 6.6, 7.4, 90], [29.6, 31, 6.6, 7.4, -90]]; // prettier-ignore
  let k = 0;
  const grid = (x0, z0, x1, z1, dx, dz) => {
    for (let x = x0; x <= x1 + 0.01; x += dx)
      for (let z = z0; z <= z1 + 0.01; z += dz) {
        const i = k++, h = 4.4 + 4.4 * hash(i, 3) ** 1.6; // prettier-ignore
        if (hash(i, 7) < 0.06 || taken.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) continue;
        if (HALLS.some(([a, b, w, l]) => hypot(x - a, z - b) < max(w, l) / 2 + 2.4)) continue;
        small[i % 3].push([
          x + 0.3 * (hash(i, 4) - 0.5),
          0,
          z + 0.3 * (hash(i, 5) - 0.5),
          0,
          h / 6,
          [WHITE, 0xe4ded0, 0xd8d0c0][floor(hash(i, 6) * 3)],
        ]);
      }
  };
  grid(26, -36, 34.4, 24, 4.2, 4.3); // east
  grid(-34.4, -28, -26, 35, 4.2, 4.3); // west
  grid(-21, 26, 24, 34.6, 4.5, 4.3); // south
  grid(-34.4, -62, -20, -41, 4.6, 4.3); // north-west
  grid(20, -76, 33, -73, 4.4, 4.3);
  for (let i = 0; i < 3; i++) P.copies('small chedis ' + i, { near: 30, far: 900, close: 4.5, solid: true }, (g) => gift(g, i), small[i]); // prettier-ignore
  for (const [i, [x, z, w, l, a]] of HALLS.entries())
    P.part('small hall ' + i, { near: 30, close: 3 }, (g) =>
      g.at(x, 0, z, a, 1, (g) => hall(g, { w, l, floor: 0.5, wall: 3.4, bays: 3, porch: [1, 0], aisles: 0, steps: 2, windows: false, roof: { ...roof, laps: 2, front: 0, back: 0 }, altar: (g) => altar(g, 2.4, 1.5, { manner: 'sukhothai', attend: false }) })), // prettier-ignore
    ); // prettier-ignore
  yield;
  // ---- the way in from the street, and the great hall south of the cloister ----
  P.part(
    'hall of the gate',
    { near: 80, close: 4 },
    (g) =>
    g.at(55, 0, GATE, 90, 1, (g) => hall(g, { w: 11.2, l: 23.6, floor: 0.6, wall: 5.2, bays: 6, porch: [1, 0], aisles: 2, front: 1, back: 1, steps: 4, inner, altar: false, roof: { ...roof, laps: 3, front: 2, back: 0 } })), // prettier-ignore
  );
  P.part(
    'great hall',
    { near: 80, close: 4 },
    (g) =>
    g.at(1.3, 0, 57.4, 90, 1, (g) => hall(g, { w: 19, l: 60, floor: 1.1, wall: 7.4, bays: 13, porch: [1, 1], colonnade: true, aisles: 2, front: 3, back: 1, steps: 6, roof: { ...roof, laps: 3, front: 2, back: 2 }, altar: (g) => altar(g, 6, 4.6, { manner: 'sukhothai' }) })), // prettier-ignore
  );
  // a carpet all the way to the stair, where people kneel before the shut doors
  P.part('carpets', { near: 50, close: 0, solid: 'floor' }, (g) => {
    for (const [z, l] of [[-59, 21], [-39, 12]]) g.ink('carpet', undefined, { age: 0.4 }).box(0, 0.6, z, 3, 0.025, l); // prettier-ignore
  });
  // ---- paving ----
  P.part('court', { near: 200, solid: false }, (g) => {
    P.paving(g, [[-36, -80], [37.4, -80], [37.4, 38.4], [-36, 38.4]], { mat: 'slabs', colour: 0xb4a890, lift: 0.03 }); // prettier-ignore
    P.paving(g, [[66, -1.5], [84, -1.5], [84, 9], [66, 9]], { mat: 'slabs', colour: 0xa89c88, lift: 0.04 }); // prettier-ignore
    P.paving(g, [[44, 10], [48.5, 10], [48.5, 71], [32.6, 71], [32.6, 46], [44, 46]], { mat: 'slabs', colour: 0xa89c88, lift: 0.03 }); // prettier-ignore
    P.paving(g, [[67.5, 9], [71, 9], [71, 71], [67.5, 71]], { mat: 'slabs', colour: 0xa89c88, lift: 0.03 }); // prettier-ignore
    P.paving(g, [[48.5, 38.6], [67.5, 38.6], [67.5, 41.4], [48.5, 41.4]], { mat: 'slabs', colour: 0xa89c88, lift: 0.03 }); // prettier-ignore
    // lawns between kerbs
    for (const [a, b, c, d] of LAWNS) P.paving(g, [[a, b], [c, b], [c, d], [a, d]], { mat: 'lawn', ink: { p: 0.25 }, lift: 0.07, kerb: 0.12, kerbMat: 'granite' }); // prettier-ignore
  });
  // ---- in front of the chedi: where candles are lit and gold leaf is laid ----
  // (a part for each table: together their box would hold the whole chedi, and one would always be near)
  for (const [i, [x, z, a]] of [
    [22.6, 3.8, 90],
    [22.6, -6, 90],
    [-22.6, 0, -90],
  ].entries())
    // prettier-ignore
    P.part('offerings ' + i, { near: 40, close: 5 }, (g) =>
      g.at(x, 0, z, a, 1, (g) => {
        g.ink('lacquer', 0x7a1c14).box(0, 0, 0, 3.2, 0.85, 0.8);
        offerings(g.push().move(0, 0.85, 0), 2.8);
        g.pop();
        g.ink('bronze', undefined, { age: 0.5 }).at(0, 0, 1.3, 0, 1, (g) => g.round([[0.2, 0], [0.22, 0.3], [0.45, 0.45], [0.52, 0.8], [0.46, 0.8], [0.4, 0.6]], 16)); // prettier-ignore
      }),
    );
  // ---- the lawn by the street ----
  for (const z of [-22, -36])
    P.part('sala ' + z, { near: 80, close: 18 }, (g) => g.at(66, 0, z, 90, 1, (g) => sala(g, { w: 4.6, l: 6, roof: { field: ROOF, colour: ROOF } })));
  P.part('stalls', { near: 80, close: 18 }, (g) => {
    g.at(74, 0, 38, -90, 1, (g) => shack(P, g, 'shop', { w: 7, d: 4.4, sign: ['เครื่องถมนคร', 'NIELLO WARE'], seed: 3, roof: false })); // prettier-ignore
    g.at(74, 0, 47.5, -90, 1, (g) => shack(P, g, 'shop', { w: 7, d: 4.4, sign: ['ผ้าห่มพระธาตุ', 'CLOTH FOR THE CHEDI'], seed: 8, roof: false })); // prettier-ignore
    g.at(74, 0, 57, -90, 1, (g) => shack(P, g, 'food', { w: 7, d: 4.4, sign: ['ขนมจีนเมืองคอน', 'RICE NOODLES'], seed: 13, roof: false })); // prettier-ignore
  });
  P.copies('lamp post', { near: 34, far: 320, solid: true }, (g) => lampPost(g, 3.4, { style: 'globe', colour: 0x2c4a36 }), [[70, 0, -3], [70, 0, 10.6], [81, 0, -3], [81, 0, 10.6], [52, 0, 20], [52, 0, 36], [70, 0, 28], [70, 0, -28]]); // prettier-ignore
  for (const [x, z] of [[70, -3], [70, 10.6], [81, -3], [81, 10.6], [52, 20], [52, 36], [70, 28], [70, -28]]) P.lamp(x, 3.4, z, 0.7, 0xffdca4); // prettier-ignore
  P.copies('bench', { near: 26, far: 120, solid: true }, (g) => bench(g, 1.8, 'granite'), [[60, 0, 24, 90], [60, 0, 31, 90], [60, 0, -14, 90], [78, 0, -16, -90]]); // prettier-ignore
  P.copies('pots', { near: 26, far: 140, solid: true }, (g) => pot(g, 0.85, 0x4a7a34), [[68.4, 0, 0.2, 0], [68.4, 0, 7.4, 0], [22.4, 0, 14], [22.4, 0, -14], [-22.4, 0, 14], [-22.4, 0, -14], [14, 0, 22.4], [-14, 0, 22.4]]); // prettier-ignore
  for (const [kind, x, z, h] of [['rain', 56, 52, 10], ['rain', 58, -48, 12], ['fig', 76, -46, 10], ['tamarind', 74, -12, 8], ['frangipani', 50, 27, 4.5], ['frangipani', 64, 14, 3.6], ['frangipani', 64, -8, 4.6], ['tamarind', 54, -30, 8.5], ['rain', 62, 66, 11]]) P.tree(kind, x, z, h, { y: 0 }); // prettier-ignore
  // ---- light: the bell is lit from its terrace ----
  for (const a of [0, 90, 180, 270]) for (const u of [-9, 9]) { const c = cos((a * PI) / 180), s = sin((a * PI) / 180); P.lamp(u * c + 13.4 * s, UP + 1, 13.4 * c - u * s, 1.3, 0xffe2b0, { spark: false }); } // prettier-ignore
  for (const [x, z] of [[18, 10], [18, -10], [-18, 10], [-18, -10], [8, 18], [-8, 18]]) P.lamp(x, 3.4, z, 0.6, 0xffd090, { spark: false }); // prettier-ignore
  for (const [x, z] of [[0, -58], [0, -40], [55, 3.8], [1, 57], [-18, 57], [20, 57]]) P.lamp(x, 4.6, z, 0.8, 0xffd090, { spark: false }); // prettier-ignore
  for (const z of [-70, -46, -22, 26]) for (const x of [-39, 40]) P.lamp(x, 3.6, z, 0.5, 0xffd090, { spark: false }); // prettier-ignore
  // ---- who is there ----
  P.crowd(25, 3.8, 9, 2.6, { turn: 270 });
  P.crowd(24.4, -6, 5, 1.8, { turn: 270 });
  P.crowd(-24.4, 0, 5, 2, { turn: 90 });
  P.crowd(8, 57.4, 12, 4.5, { y: 1.1, turn: 270, hall: true });
  P.crowd(0, -39.5, 8, 3, { y: 0.625, turn: 180, hall: true });
  P.crowd(0, -60, 5, 3, { y: 0.625, turn: 180, hall: true });
  P.crowd(74, 4, 8, 4);
  P.crowd(70.5, 47, 7, 3);
  P.walk(
    [
      [22.8, undefined, -19],
      [22.8, undefined, 22.8],
      [-22.8, undefined, 22.8],
      [-22.8, undefined, -22],
    ],
    { width: 1.8, perMetre: 0.12 },
  );
  P.walk(
    [
      [83, undefined, 3.8],
      [68, undefined, 3.8],
    ],
    { width: 3, perMetre: 0.2 },
  );
  P.walk(
    [
      [47, undefined, 12],
      [47, undefined, 58],
      [36, undefined, 58],
    ],
    { width: 2.4, perMetre: 0.1 },
  );
  P.sound('chant', 1, 2.5, 57, { r: 45 });
  P.sound('bell', 24, 2, 20, { r: 60, every: 19 });
  P.sound('still', 0, 0, 0, { r: 90 }); // the street stays outside the walls
  P.sound('birds', 60, 8, 30, { r: 80 });
  // ---- to find ----
  P.point({ id: 'bell', name: 'The great chedi', local: 'พระบรมธาตุเจดีย์', x: 24, z: 3.8, r: 6, kind: 'shrine', about: 'Fifty-six metres of white lime over brick, in the shape that came from Lanka with the monks. The tip is laid with gold that people have given over the centuries. In the third month they carry a cloth round it, hundreds of metres long, and wind it about the foot of the bell.' }); // prettier-ignore
  P.point({ id: 'elephants', name: 'The elephants in the base', local: 'วิหารทับเกษตร', x: 0, z: 18.4, y: 0.6, r: 5, kind: 'view', about: 'Heads of elephants come out of the wall as if the animals carried the chedi. Between them stand golden images.' }); // prettier-ignore
  P.point({ id: 'small', name: 'The small chedis', local: 'เจดีย์บริวาร', x: 24, z: 22, r: 5, kind: 'view', about: 'Families have put them here for their dead, century after century, close as trees in a wood.' }); // prettier-ignore
}
/** the great chedi, 55.78 metres from the court to the tip */
function great(g) {
  const seg = g.fine ? 72 : 32;
  lime(g, 0.5).courses(square(2 * BASE), [[0, 0], [0, UP - 1.1], [0.25, UP - 0.9], [0.45, UP - 0.55], [0.45, UP - 0.2], [0.2, UP]]); // prettier-ignore
  g.at(0, UP, 0, 0, 1, (g) => { for (let a = 0; a < 360; a += 90) g.at(0, 0, 0, a, 1, (g) => g.box(0, 0, BASE - 0.35, 2 * BASE, 0.55, 0.4)); }); // prettier-ignore
  // four small ones keep the corners
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * 12.7, UP, z * 12.7, 0, 1, (g) => chedi(g, 8.8, { skin: (g, w) => (w === 'tip' ? gold(g) : lime(g)), terraces: 1, base: 'square', ringCount: g.fine ? 12 : 5, foot: 0.46 })); // prettier-ignore
  g.base(UP).lit(1); // its floodlights stand on the terrace
  const shone = (g, age) => g.ink('wash', WHITE, { age: age * 0.55, glow: 1 }); // prettier-ignore
  shone(g, 0.5);
  g.round([[11.5, UP], [11.5, UP + 0.7], [11.2, UP + 0.95], [11.2, UP + 1.3], ...rings(11.2, 10.1, 3.9, 3, UP + 1.3, 0.34), [9.9, UP + 5.3], [9.6, UP + 5.45]], seg); // prettier-ignore
  g.round(bellShape(9.35, 10.4, 0.5, UP + 5.3), seg);
  // the square house over the bell
  g.push().move(0, 23.5, 0);
  shone(g, 0.4).courses(square(7.2), [[0.35, 0], [0.35, 0.5], [0.1, 0.75], [0, 0.95], [0, 2.7], [0.12, 2.9], [0.45, 3.2], [0.45, 3.6], [0.1, 3.75]]); // prettier-ignore
  if (g.fine) for (let a = 0; a < 360; a += 90) g.at(0, 0, 0, a, 1, (g) => { for (let i = -2; i <= 2; i++) g.box(i * 1.42, 0.95, 3.6, 0.4, 1.8, 0.2, { no: 'Y' }); }); // prettier-ignore
  g.pop();
  // the neck: eight disciples walk round it for ever
  shone(g, 0.4).round([[2.3, 27.2], [2.3, 30.6]], 24); // prettier-ignore
  shone(g, 0.4).round([[2.6, 30.4], [3.55, 30.8], [3.6, 31.2], [3.2, 31.6]], 36); // prettier-ignore
  const n = g.fine ? 52 : 9, H = 13, L = []; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const q = i / n, r = 3.1 * (1 - q) ** 1.05 + 1.05 * q ** 0.8, y = 31.5 + H * q, h = H / n; // prettier-ignore
    L.push([r * 0.9, y, 0.7], [r, y + h * 0.3], [r, y + h * 0.65], [r * 0.9, y + h, 0.8]);
  }
  g.round(L, 28);
  // and the gold: a bud in long leaves, a ring of pearls, the point
  gold(g).round([[0.95, 44.4], [1.35, 44.7], [1.42, 45.1], [1.05, 45.5], [1.2, 46], [1.24, 47], [1.12, 48.6], [0.86, 50.4], [0.56, 52], [0.4, 52.8], [0.62, 53.05], [0.66, 53.35], [0.4, 53.65], [0.5, 53.95], [0.34, 54.4], [0.15, 55.1], [0, 55.78]], 20); // prettier-ignore
  return g;
}
/** one of the small chedis, six metres high: a square foot, a round, stepped or eight-sided waist, the bell, the rings */
function gift(g, kind) {
  const fine = g.fine, seg = kind === 2 ? 8 : g.close ? 40 : fine ? 18 : 8, ink = () => g.ink('wash', COPY, { age: 0.27, glow: 0.25 }); // prettier-ignore
  ink();
  const foot = (w, y, h) => fine ? g.push().move(0, y, 0).courses(square(w), [[0.1, 0], [0.1, h * 0.25], [0, h * 0.4], [0, h * 0.7], [0.1, h * 0.82], [0.1, h]]).pop() : g.box(0, y, 0, w + 0.1, h, w + 0.1); // prettier-ignore
  foot(2.3, 0, 0.75);
  if (kind === 1) foot(1.75, 0.75, 0.55);
  const y = kind === 1 ? 1.3 : 0.75, r = [0.98, 0.86, 1.02][kind], b = [1.5, 1.25, 1.35][kind]; // prettier-ignore
  g.round(fine ? rings(r * 1.08, r * 0.96, 0.62, 3, y, 0.4) : [[r * 1.08, y], [r * 0.94, y + 0.62]], seg); // prettier-ignore
  g.round(fine ? [[r * 0.98, y + 0.58], ...bellShape(r * 0.86, b, 0.5, y + 0.6)] : [[r * 0.86, y + 0.62], [r * 0.72, y + 0.62 + b * 0.5], [r * 0.6, y + 0.62 + b * 0.82], [r * 0.3, y + 0.62 + b]], seg); // prettier-ignore
  const t = y + 0.62 + b, left = 5.55 - t; // prettier-ignore
  g.box(0, t - 0.06, 0, r * 0.82, 0.3, r * 0.82);
  if (fine) g.box(0, t + 0.24, 0, r * 0.96, 0.08, r * 0.96);
  g.round(fine ? rings(0.3, 0.09, left - 0.3, 14, t + 0.32, 0.36) : [[0.3, t + 0.24], [0.07, 5.55]], g.close ? 20 : fine ? 10 : 5); // prettier-ignore
  if (kind === 1) gold(g);
  g.round(fine ? [[0.09, 5.5], [0.12, 5.58], [0.08, 5.7], [0, 6]] : [[0.08, 5.52], [0, 6]], 6); // prettier-ignore
  if (!g.close) return;
  // what a family leaves at the foot: sand and incense in a jar, a lotus
  g.solid(false).ink('glaze', 0x4a3a2c, { age: 0.4 }).round([[0.07, 0], [0.12, 0.05], [0.13, 0.13], [0.1, 0.17], [0.09, 0.14], [0, 0.14]], 16, { at: [0.25, 1.36] }); // prettier-ignore
  g.ink('plain', 0x8a2a22);
  for (let i = 0; i < 5; i++) g.tube([[0.25 + 0.03 * cos(i * 2.4), 0.13, 1.36 + 0.03 * sin(i * 2.4), 0.003], [0.25 + 0.06 * cos(i * 2.4), 0.3 + 0.02 * (i % 3), 1.36 + 0.06 * sin(i * 2.4), 0.003]], 4); // prettier-ignore
  g.at(-0.12, 0, 1.36, 0, 1, (g) => bud(g, 0.2, 0xf0b8c8));
}
/** a seated image as one sees it from across the court, 1.65 m high: there are a hundred and seventy of them */
function seated(g) {
  gold(g);
  g.round(
    [
      [0.5, 0],
      [0.62, 0.1],
      [0.52, 0.24],
      [0.3, 0.32],
    ],
    9,
    { sz: 0.62 },
  ); // the crossed legs
  g.round([[0.27, 0.26], [0.23, 0.5], [0.33, 0.86], [0.3, 0.98], [0.1, 1.06], [0.09, 1.12]], 8, { sz: 0.66 }); // prettier-ignore
  for (const s of [-1, 1]) g.beam([s * 0.34, 0.92, 0], [s * 0.42, 0.5, 0.06], 0.13, 0.13);
  g.round([[0.09, 1.1], [0.16, 1.2], [0.165, 1.32], [0.1, 1.45], [0.06, 1.52], [0, 1.65]], 7); // prettier-ignore
}
/** one side of the gallery at its foot, looking to +z; open: the stair comes in there */
function side(g, open) {
  const a = BASE, b = WALK, F = 0.6, E = 4.1; // prettier-ignore
  const edge = (r, y) => [[-r, y, r], [r, y, r]]; // prettier-ignore
  lime(g, 0.5).quad([-b, 0, b], [b, 0, b], [b, F, b], [-b, F, b]);
  g.ink('tiles', 0xa85a40, { age: 0.3 }).flat(
    [
      [-b, b],
      [b, b],
      [a, a],
      [-a, a],
    ],
    F,
  );
  if (!open)
    g.ink('granite', undefined, { age: 0.4 })
      .box(0, 0, b + 0.35, 4, 0.3, 0.7)
      .box(0, 0, b + 0.15, 4, 0.45, 0.35);
  // columns, a beam on them
  const n = 11;
  for (let i = 0; i < n; i++) {
    const x = -b + 0.4 + (i * (2 * b - 0.8)) / (n - 1);
    if (open && Math.abs(x) < 6) continue;
    g.at(x, F, b - 0.4, 0, 1, (g) => column(g, 0.24, E - F - 0.1, { kind: 'square', colour: WHITE }));
  }
  lime(g, 0.4).box(0, E - 0.4, b - 0.4, 2 * b, 0.4, 0.42, { under: true });
  // the roof in two tiers, hipped at the corners
  const tier = (r0, y0, r1, y1) => { const [p, q] = edge(r0, y0), [s, t] = edge(r1, y1); g.ink('tile', ROOF, { p: 0.12, q: 0, age: 0.4, glow: 0.4 }).quad(p, q, t, s); g.ink('lacquer', 0x6a2418, { age: 0.3 }).quad([q[0], q[1] - 0.1, q[2]], [p[0], p[1] - 0.1, p[2]], [s[0], s[1] - 0.1, s[2]], [t[0], t[1] - 0.1, t[2]]); }; // prettier-ignore
  tier(b + 1, E - 0.35, 17.9, 5.55);
  tier(18.2, 5.85, a + 0.1, 7.3);
  if (g.fine) {
    lime(g, 0.3);
    for (const s of [-1, 1]) g.beam([s * (b + 1), E - 0.25, b + 1], [s * 17.9, 5.65, 17.9], 0.3, 0.26).beam([s * 18.2, 5.95, 18.2], [s * (a + 0.1), 7.4, a + 0.1], 0.3, 0.26); // prettier-ignore
  }
}
