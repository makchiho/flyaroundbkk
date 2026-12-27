// Wat Chong Klang and Wat Chong Kham on the lake of Mae Hong Son. The plan comes from the open map: the lake, the way round it and its two round
// jetties, the wall, every house within the wall, the ring of the big chedi. From articles on the temples: tiered roofs and white walls, 1827, the
// gilded columns of Wat Chong Kham, the seated image 4.85 m wide, the pictures on glass and the wooden figures brought from Burma. Guessed: heights,
// number of tiers, which house is which behind the two halls, colours of doors. The pictures on glass are plain patterns.
import { chong, gilt, shanChedi, tiers, tower, white } from './shan.js';
import { buddha, singha } from '../kit/figures.js';
import { altar, column, offerings } from '../kit/halls.js';
import { jetty } from '../kit/town.js';
import { bench, flag, lampPost, pier, pot, precinct } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { lotus, polygon, square, step } from '../kit/outline.js';
import { lilies } from '../white-temple/lilies.js';
import { breath } from './breath.js';
import { reeds } from './reeds.js';
import { LAKE as SHORE, place } from './place.js';
export { place };
const { sin, cos, max, min, round, hypot, PI } = Math;
const LAKE = SHORE, WATER = -1.45, PARK = -0.8; // prettier-ignore
// the way round the lake, from the road in the north-west to the road in the south-east
const WAY = [[-50.3, -139.5], [-34.4, -136.3], [-6.7, -138.8], [11.7, -141.3], [25.1, -140.3], [37, -137], [48.9, -134.5], [63.4, -127], [72.2, -118], [80.6, -111.6], [106.4, -98.7], [112.9, -92.9], [117.3, -85.9], [123.1, -65.2], [124, -50.2], [121.4, -33], [115, -24.6], [101.8, -18.7], [87.5, -15.4], [80.7, -12.4], [73.5, -4.5]]; // prettier-ignore
const WALLS = [
  [[-27.8, 5.6], [-43.3, 6.7], [-40.6, 26]],
  [[-24.2, 5.2], [-1.7, 3.5], [22.3, 1.1]],
  [[27.1, 0.6], [43.2, -1.1], [73.3, -0.5], [84.8, 2.6], [86, 17], [93.8, 28.4], [87.4, 57.9], [62.8, 77.5], [52, 87.4], [34.5, 95.1], [-32.9, 81.1], [-39.7, 31]],
]; // prettier-ignore

// ---- what stands in the halls ----
// a screen of gilded scrolls round an altar, w wide and h high
const screen = (g, w, h) =>
  g.ink('kanok', undefined, { age: 0.1, glow: 0.8 }).both((g) => g.plate([[w * 0.36, 0], [w * 0.5, 0], [w * 0.5, h * 0.66], [w * 0.42, h * 0.8], [w * 0.2, h * 0.94], [0, h], [0, h * 0.82], [w * 0.16, h * 0.76], [w * 0.31, h * 0.62], [w * 0.34, h * 0.4]], 0, 0.12)); // prettier-ignore
// three seated images on a stepped throne; small ones before them
function threeImages(g, h, o = {}) {
  for (const [w, d, y, k] of [[h * 3.6, h * 1.7, 0, 0.5], [h * 3.3, h * 1.3, 0.5, 0.45]]) (g.ink(y ? 'kanok' : 'stencil', y ? undefined : 0x7a1a12, { age: 0.1, glow: 0.7 }).push().move(0, y, 0).courses(square(w, d), lotus(k, 0.08)), g.pop()); // prettier-ignore
  screen(g.push().move(0, 0.5, -h * 0.5), h * 3.4, h * 1.75);
  g.pop();
  if (!g.fine) return; // from afar nobody sees them under their roof
  const img = (x, y, z, q, skin) => g.at(x, y, z, 0, 1, (g) => buddha(g, q, { skin, manner: 'lanna', pose: 'earth', base: 0.12, robe: 0xc8741a, o: { glow: 0.8, age: 0.08 }, ...o })); // prettier-ignore
  img(0, 0.95, 0, h, 'gold');
  g.both((g) =>
    g.at(h * 1.12, 0.95, 0, 0, 1, (g) =>
      buddha(g, h * 0.74, { skin: 'bronze', manner: 'lanna', pose: 'earth', base: 0.12, o: { glow: 0.8, age: 0.08 } }),
    ),
  );
  g.ink('lacquer', 0x7a1a12).box(0, 0.35, h * 1.25, h * 2.6, 0.4, 0.7, { under: true }).both((g) => g.box(h * 1.2, 0, h * 1.25, 0.12, 0.35, 0.6)); // prettier-ignore
  offerings(g.push().move(0, 0.75, h * 1.25), h * 2.3);
  g.pop();
  g.ink('carpet', undefined, { age: 0.4 }).box(0, 0, h * 2.4, h * 2.6, 0.015, h * 1.4);
}
// pictures on glass in a wooden frame along l metres of a wall at z = 0, two rows high
function panes(g, l) {
  const n = round(l / 0.62), TINT = [0x2a5a88, 0x3a7a5a, 0x8a5a2a, 0x6a2a3a, 0x3a6a8a]; // prettier-ignore
  g.ink('teak', 0x5a2e1a, { age: 0.1 }).box(0, 0.85, 0.05, l + 0.16, 1.5, 0.08, { under: true });
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < n; i++) g.ink('mural', TINT[(i * 3 + k * 2) % 5], { age: 0, glow: 1 }).quad([((i + 0.08) / n - 0.5) * l, 0.92 + k * 0.72, 0.1], [((i + 0.92) / n - 0.5) * l, 0.92 + k * 0.72, 0.1], [((i + 0.92) / n - 0.5) * l, 1.56 + k * 0.72, 0.1], [((i + 0.08) / n - 0.5) * l, 1.56 + k * 0.72, 0.1], { E: false }); // prettier-ignore
}
// small standing figures of old wood on two shelves behind a rail, along l metres
function figures(g, l) {
  g.ink('teak', 0x4a2a1a, { age: 0.2 }).box(0, 0, 0.35, l, 0.5, 0.7).box(0, 0.5, 0.2, l, 0.4, 0.36);
  const COAT = [0x8a5a34, 0x6a3a2a, 0x7a6a3a, 0x9a7a4a, 0x5a4a3a]; // prettier-ignore
  for (let i = 0; i < l / 0.42; i++) {
    const x = (i + 0.5) * 0.42 - l / 2, back = i % 2, h = 0.5 + ((i * 5) % 7) * 0.05; // prettier-ignore
    g.push()
      .move(x, back ? 0.9 : 0.5, back ? 0.2 : 0.52)
      .size(h);
    g.ink('carving', COAT[i % 5], { age: 0.3 }).round([[0.17, 0], [0.15, 0.3], [0.1, 0.52], [0.15, 0.66], [0.13, 0.75], [0.05, 0.79]], 8).ball(0, 0.87, 0, 0.075, 0.09, 0.08, 8); // prettier-ignore
    if (g.close) g.both((g) => g.tube([[0.13, 0.72, 0, 0.035], [0.2, 0.52, 0.03, 0.03], [0.08, 0.46, 0.13, 0.025]], 5)).ink('gold', undefined, { age: 0.4 }).round([[0.07, 0.93], [0.05, 0.99], [0, 1.12]], 7); // prettier-ignore
    g.pop();
  }
  g.ink('teak', 0x6a3a20).box(0, 0.62, 0.86, l, 0.06, 0.06, { under: true }).both((g) => g.box(l / 2, 0, 0.86, 0.08, 0.68, 0.08)); // prettier-ignore
}
// the great image, 4.85 m across its knees
function greatImage(g) {
  g.ink('stencil', 0x7a1a12, { age: 0.1, glow: 0.7 }).courses(square(6.6, 4.6), lotus(0.7, 0.16));
  g.ink('petal', undefined, { age: 0.1, glow: 0.9 }).push().move(0, 0.7, 0).courses(square(6, 4.1), lotus(0.5, 0.14)).pop();
  if (!g.fine) return;
  g.at(0, 1.2, -0.1, 0, 1, (g) =>
    buddha(g, 5.6, { skin: 'gold', manner: 'sukhothai', pose: 'earth', o: { glow: 0.9, age: 0.06 } }),
  );
  g.ink('lacquer', 0x7a1a12).box(0, 0.35, 3.2, 3.6, 0.42, 0.7, { under: true }).both((g) => g.box(1.6, 0, 3.2, 0.12, 0.35, 0.6)); // prettier-ignore
  offerings(g.push().move(0, 0.77, 3.2), 3.3);
  g.pop();
  g.ink('carpet', undefined, { age: 0.5 }).box(0, 0, 5.6, 4, 0.015, 3);
}

// ---- small houses of the temples: white or wooden, two tiers of zinc ----
function kuti(g, w, l, { h = 3.1, wood = false, open = false, raise = 0.4 } = {}) {
  const W = w - 1.8, L = l - 1.8, a = W / 2, b = L / 2; // prettier-ignore
  g.ink('concrete', 0xb8b2a6, { age: 0.4 }).box(0, 0, 0, W + 0.4, raise, L + 0.4);
  if (open)
    for (const x of [-a, a]) for (let i = 0, n = max(1, round(L / 3.4)); i <= n; i++) column(g.push().move(x, raise, -b + (L * i) / n), 0.13, h - raise + 0.3, { mat: 'teak', colour: 0x7a4a2a, lotus: false }), g.pop(); // prettier-ignore
  else {
    (wood ? g.ink('teak', 0x8a5a38, { age: 0.3 }) : white(g, { age: 0.3 })).box(0, raise, 0, W, h - raise + 0.3, L, { no: 'yY' });
    for (const [t, d, s] of [
      [0, b, W],
      [90, a, L],
      [180, b, W],
      [270, a, L],
    ]) {
      // prettier-ignore
      const n = max(1, round(s / 2.7));
      g.push().turn(t);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * s, door = t === 0 && i === n >> 1; // prettier-ignore
        g.ink('teak', wood ? 0x4a2c1c : 0x2f6a5c, { age: 0.2 }).box(
          x,
          raise + (door ? 0 : 0.9),
          d + 0.02,
          door ? 1.3 : 1.2,
          door ? 2.1 : 1.25,
          0.08,
          { under: true },
        );
        if (g.fine) g.ink('teak', 0xcfc4a8, { age: 0.1 }).box(x, raise + (door ? 2.1 : 2.15), d + 0.05, 1.5, 0.12, 0.12, { under: true }); // prettier-ignore
      }
      g.pop();
    }
  }
  const m = min(w, l);
  tiers(g, w, l, h, m > 5.5 ? [[m * 0.27, 0.46, 0.5, 0.5], [m * 0.5, 0.58, 0, 0]] : [[m * 0.5, 0.6, 0, 0]], { light: false, h: 0.24, crest: 0.7 }); // prettier-ignore
}
// a gate: two piers, a roof of two tiers and a small tower
function gate(g, w) {
  g.both((g) => (white(g, { age: 0.3 }).push().move(w / 2 + 0.4, 0, 0).courses(square(0.8, 1.1), [[0.12, 0], [0.12, 0.3], [0, 0.4], [0, 2.9], [0.12, 3], [0.12, 3.2]]), g.pop())); // prettier-ignore
  g.ink('stencil', 0x7a1a12, { age: 0.1 }).box(0, 2.75, 0, w, 0.35, 0.5, { under: true });
  const [y] = tiers(g, w + 2.4, 2.4, 3.15, [[0.55, 0.8, 0.35, 0.25]], { h: 0.22 });
  tower(g, 1.5, y - 0.35, 3);
}
// ---- the edge of the lake: a wall of stone with a coping, as high as the ground behind it ----
function quay(P, g) {
  const n = LAKE.length, top = ([x, z]) => (z > -11.5 && x > -46 && x < 75 ? 0.12 : PARK + 0.12); // prettier-ignore
  const out = LAKE.map((b, i) => {
    const a = LAKE[(i + n - 1) % n], c = LAKE[(i + 1) % n], u = [a, c].map((q) => { const l = hypot(q[0] - b[0], q[1] - b[1]); return [(q[0] - b[0]) / l, (q[1] - b[1]) / l]; }); // prettier-ignore
    const m = [-(u[1][1] - u[0][1]), u[1][0] - u[0][0]],
      l = hypot(...m) || 1; // the plan runs so that outside lies to this side
    return [m[0] / l, m[1] / l];
  });
  const s = SIGN(LAKE);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b] = [LAKE[i], LAKE[j]], y = top(a), w = top(b), p = (k, d, h) => [LAKE[k][0] + out[k][0] * d * s, h, LAKE[k][1] + out[k][1] * d * s]; // prettier-ignore
    const face = (A, B, C, D) => (s > 0 ? g.quad(A, B, C, D) : g.quad(B, A, D, C)); // prettier-ignore
    g.ink('laterite', 0x9a8a78, { age: 0.6 });
    face(p(j, 0, -2.6), p(i, 0, -2.6), p(i, 0, y), p(j, 0, w));
    g.ink('granite', 0xb0a898, { age: 0.4 });
    face(p(j, 0, w), p(i, 0, y), p(i, 3.6, y), p(j, 3.6, w));
    if (g.fine) face(p(j, 3.6, w), p(i, 3.6, y), p(i, 3.6, y - 0.5), p(j, 3.6, w - 0.5));
    if (y < 0 || w < 0) continue;
    // before the temples a flight of steps leads down into the water: it hides the bank of the road, and swimmers walk out by it (on the grounds
    // of a temple nobody climbs higher than 0.7 m)
    const from = top(LAKE[(i + n - 1) % n]) < 0, to = top(LAKE[(j + 1) % n]) < 0; // prettier-ignore
    for (let k = 1; k < 15; k++) {
      const h = 0.12 - 0.21 * k, d0 = -0.38 * (k - 1), d1 = -0.38 * k; // prettier-ignore
      face(p(j, d1, h), p(i, d1, h), p(i, d0, h), p(j, d0, h));
      face(p(j, d1, h - 0.21), p(i, d1, h - 0.21), p(i, d1, h), p(j, d1, h));
      for (const [q, on, turn] of [
        [i, from, s > 0],
        [j, to, s < 0],
      ]) {
        // prettier-ignore
        if (!on) continue;
        const Q = [p(q, d0, -3.2), p(q, d1, -3.2), p(q, d1, h), p(q, d0, h)];
        g.quad(...(turn ? Q : Q.reverse()));
      }
    }
  }
}
const SIGN = (Q) => (Q.reduce((s, p, i) => { const q = Q[(i + 1) % Q.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? -1 : 1); // prettier-ignore

export function build(P) {
  P.skin(breath({ x: 27, z: -64, w: 104, d: 74, y: WATER, high: 2.1 }));
  P.flood(0xffd9a0, 1.2, 20);
  P.still(-70, -136, 121, 1, WATER);
  P.part('lake', { near: 400, close: 0 }, (g) => {
    g.solid(false).ink('water', 0x1c2c28, { p: 0.95 }).flat(LAKE, WATER).solid(true);
    quay(P, g);
  });

  // ---- Wat Chong Klang, the western temple ----
  P.part('white chedi', { near: 320, close: 8 }, (g) => {
    g.push().move(-12.2, 0, 16);
    white(g, { age: 0.3 }).courses(
      square(21.4, 20.4),
      [
        [0.15, 0],
        [0.15, 0.2],
        [0, 0.35],
        [0, 0.9],
        [0.14, 1],
        [0.14, 1.2],
      ],
      { lid: false },
    );
    g.ink('terrazzo', 0xd8d2c4, { age: 0.2 }).flat(square(21.6, 20.6), 1.2);
    g.pop();
    g.at(-10.7, 1.2, 15.8, 0, 1, (g) => shanChedi(g, 6));
    // four small ones at the corners, a balustrade between them, stairs to the north and the west with lions
    for (const [x, z] of [[-21, 7.6], [-3.4, 7.6], [-21, 24.4], [-3.4, 24.4]]) g.at(x, 1.2, z, 0, 1, (g) => shanChedi(g, 1.5, { niches: false, light: false })); // prettier-ignore
    if (g.fine)
      for (const [x, z, l, w] of [[-17.4, 6, 4.4, 0.16], [-7, 6, 4.4, 0.16], [-12.2, 26, 14.8, 0.16], [-22.7, 11, 0.16, 4], [-22.7, 21, 0.16, 4]]) { white(g).box(x, 1.2, z, l, 0.18, w).box(x, 1.82, z, l, 0.13, w * 1.3, { under: true }); const n = round(max(l, w) / 0.42); for (let i = 0; i <= n; i++) white(g).box(x + (l > 1 ? (i / n - 0.5) * l : 0), 1.38, z + (w > 1 ? (i / n - 0.5) * w : 0), 0.12, 0.44, 0.12, { no: 'yY' }); } // prettier-ignore
    g.ink('terrazzo', 0xc8c0b0, { age: 0.3 });
    for (let i = 0; i < 6; i++) g.box(-23 - (6 - i) * 0.15, 0, 15.8, (6 - i) * 0.3, 0.2 * (i + 1), 3, { no: 'yX' });
    g.at(-24.8, 0, 13.6, -90, 1, (g) => singha(g, 1.9, { skin: 'wash', colour: 0xf4f1e8 }));
    g.at(-24.8, 0, 18, -90, 1, (g) => singha(g, 1.9, { skin: 'wash', colour: 0xf4f1e8 }));
  });
  P.part('chapel by the chedi', { near: 220, close: 4 }, (g) => {
    g.push().move(3.9, 0, 16.4).turn(180);
    white(g, { age: 0.3 }).courses(square(9.8, 7), step(1.2, 0.1));
    g.ink('tiles', 0x9a5a40, { age: 0.2 }).flat(square(9.8, 7), 1.21);
    for (const x of [-4.3, -1.5, 1.5, 4.3]) for (const z of [-2.9, 2.9]) column(g.push().move(x, 1.2, z), 0.17, 3.5, { colour: 0xf4f1e8 }), g.pop(); // prettier-ignore
    g.ink('kanok', undefined, { age: 0.1, glow: 0.8 });
    if (g.fine) for (const [x, w] of [[-2.9, 2.5], [0, 2.7], [2.9, 2.5]]) g.push().move(x, 4.7, 2.9).plate([[-w / 2, 0], [-w / 2, -0.9], [-w * 0.36, -0.42], [-w * 0.2, -0.3], [0, -0.5], [w * 0.2, -0.3], [w * 0.36, -0.42], [w / 2, -0.9], [w / 2, 0]], 0, 0.05).pop(); // prettier-ignore
    const [y] = tiers(g, 10.8, 8.2, 4.6, [
      [1.4, 0.55, 0.6, 0.5],
      [1.5, 0.7, 0.4, 0.4],
    ]);
    tower(g, 3.1, y - 0.4, 5);
    g.at(0, 1.2, -1.4, 0, 1, (g) => threeImages(g, 1.3));
    g.ink('terrazzo', 0xc8c0b0, { age: 0.3 });
    for (let i = 0; i < 6; i++) g.box(0, 0, 3.6 + (6 - i) * 0.15, 3, 0.2 * (i + 1), (6 - i) * 0.3, { no: 'yZ' });
    g.pop();
  });
  P.part('small chedi', { near: 200, close: 10 }, (g) => {
    g.at(-34.5, 0, 10.8, 0, 1, (g) => shanChedi(g, 3.7, { niches: false }));
  });
  // a hall in three parts: what one touches, what stands in it, and the roofs, which nobody sees from very near
  const shanHall = (name, [x, y, z, turn], spec) => {
    for (const [title, only, o] of [
      [name, 'house', { near: 240, close: 7 }],
      ['images in the ' + name, 'inside', { near: 26, close: 4 }],
      ['roofs of the ' + name, 'roof', { near: 320, close: 0 }],
    ])
      P.part(title, o, function* (g) {
        g.push().move(x, y, z).turn(turn);
        yield* chong(g, { ...spec, only });
        g.pop();
      });
  };
  const PORCH = { w: 9, d: 3.5, n: 4 };
  shanHall('hall of Chong Klang', [-8, 0, 49.5, 175.2], {
    w: 23.4, l: 30.2, T: [[4.2, 0.42, 0.9, 0.8], [3.2, 0.5, 0.8, 0.7], [3.4, 0.62, 0.35, 0.1]], spire: [4, 5, 0, 0.35],
    porches: [{ ...PORCH, x: 6.4 }], cols: ['stencil', 0x7a1a12],
    inside: (g, r) => {
      g.at(0, 0, -r.z + 1, 0, 1, (g) => threeImages(g, 2.4));
      // pictures on glass along the eastern wall, wooden figures before the western one
      for (const z of [-7.4, 0, 7.4]) g.at(-r.w / 2, 0, z, 90, 1, (g) => panes(g, 1.75));
      for (const z of [-4.6, 2]) g.at(r.w / 2, 0, z, -90, 1, (g) => figures(g, 4.4));
    },
  }); // prettier-ignore
  P.part('west wing', { near: 240, close: 12 }, (g) => {
    g.push().move(-23.3, 0, 48.3).turn(175.2);
    kuti(g, 8.4, 30.4, { h: 4.2, raise: 1.4 });
    g.pop();
  });

  // ---- Wat Chong Kham, the eastern temple ----
  shanHall('hall of Chong Kham', [48.4, 0, 62, 167.4], {
    w: 28.4, l: 29.4, T: [[4.8, 0.4, 0.9, 0.8], [4, 0.46, 0.8, 0.7], [4, 0.56, 0.35, 0.1]], spire: [5, 6, -1.5, 0.35], trim: 0xc89a34, pane: 0x7a3a22,
    porches: [{ x: 7.4, w: 8.5, d: 4.9, n: 5 }, { x: -6.4, w: 8.5, d: 4.9, n: 5 }],
    inside: (g, r) => {
      g.at(0, 0, -r.z + 1.2, 0, 1, (g) => threeImages(g, 2.8));
      g.both((g) => g.at(r.w * 0.36, 0, -r.z + 0.6, 0, 1, (g) => threeImages(g, 1.2)));
    },
  }); // prettier-ignore
  shanHall('hall of the great image', [15.6, 0, 41.7, 166.5], {
    w: 11.8, l: 19.6, floor: 0.7, high: 5.2, over: 1.1, T: [[2.3, 0.55, 1.1, 0.7], [2.4, 0.66, 0.4, 0.2]], spire: [2.7, 5, 0, 0.3], cols: ['gold'], trim: 0xe0d4b8, pane: 0x7a3a22,
    porches: [{ x: 0, w: 5.6, d: 2.2, n: 3 }], inside: (g, r) => g.at(0, 0, -r.z + 1.5, 0, 1, greatImage),
  }); // prettier-ignore
  shanHall('ordination hall', [43.5, 0, 25.9, 167.4], {
    w: 7.2, l: 15.6, floor: 0.9, high: 3.4, over: 0.8, T: [[1.4, 0.6, 0.6, 0.5], [1.4, 0.7, 0.4, 0.2]], spire: [2.5, 6, 0, 0.3], cols: ['wash', 0xf4f1e8],
    porches: [{ x: 0, w: 5, d: 1.6, n: 3 }], inside: (g, r) => g.at(0, 0, -r.z + 1, 0, 1, (g) => threeImages(g, 1.25)),
  }); // prettier-ignore
  // ---- the other houses within the wall ----
  P.part('houses of the monks', { near: 200, close: 20 }, function* (g) {
    for (const [x, z, a, w, l, o] of [
      [18.9, 63.1, 257.5, 15.4, 26.4, { h: 5.6 }],
      [17.6, 79.2, 257.5, 10, 23.6, { h: 3.4, wood: true }],
      [-11.5, 71.9, 266, 12.2, 24.8, { h: 5.4, wood: true }],
      [37.4, 86.2, 167, 9, 9.6, { h: 3, wood: true }],
      [81.3, 40.5, 167.4, 11.6, 23.6, { h: 5.2 }],
      [73.6, 34.8, 257, 7.6, 7, { h: 3.2, open: true }],
      [79.1, 22.4, 170, 6.8, 6.4, { h: 2.9, open: true }],
      [15.4, 22.1, 178, 6.8, 9, { h: 3, open: true }],
      [-31.9, 41, 175, 7.8, 17.2, { h: 3.4, wood: true }],
    ]) {
      // prettier-ignore
      g.push().move(x, 0, z).turn(a);
      kuti(g, w, l, o);
      g.pop();
      yield;
    }
  });
  P.part('walls and gates', { near: 200, close: 0 }, (g) => {
    for (const w of WALLS)
      precinct(P, g, w, { h: 1.35, t: 0.32, coping: 'flat', posts: 3.6, cap: 'bud', colour: 0xf4f1e8, ink: { age: 0.25, glow: 0.35 } }); // it has its own small lamps
    g.at(-26, 0, 5.4, 176, 1, (g) => gate(g, 2.6));
    g.at(24.7, 0, 0.9, 175, 1, (g) => gate(g, 3.8));
    g.at(-40.2, 0, 28.5, -82, 1, (g) => gate(g, 3.8));
  });

  // ---- the ground ----
  P.part('ground', { near: 260, close: 0, solid: false }, (g) => {
    P.paving(g, [[-42.6, 7.4], [-27.8, 6.2], [-1.7, 4], [31.5, 0.6], [43.2, -0.5], [73, 0], [84.2, 3], [85.4, 17], [93, 28.4], [86.8, 57.4], [62.4, 77], [51.6, 86.8], [34.5, 94.4], [-32.4, 80.6], [-39.6, 28.5]], { mat: 'concrete', colour: 0xb4aea0, ink: { age: 0.35 }, lift: 0.04, y: 0 }); // prettier-ignore
    for (const [plan, y] of [
      [[[26.5, 6], [36.5, 5], [36.5, 24], [28, 22]], 0], [[[50, 4], [72, 4], [72, 16], [66, 26], [51, 24]], 0], [[[-37.5, 17], [-28.5, 16.5], [-28.5, 26], [-37, 26.6]], 0], [[[64, 62], [70, 52], [84, 56], [66, 72]], 0],
    ]) P.paving(g, plan, { mat: 'lawn', lift: 0.08, y, kerb: g.fine ? 0.14 : 0, kerbMat: 'concrete' }); // prettier-ignore
    P.path(g, WAY, 2.8, { mat: 'bricks', colour: 0xb06a50, lift: 0.1, smooth: 2, edge: 0.14, ink: { age: 0.2 } });
  });

  // ---- the lake: two round jetties, benches, lamps, trees ----
  P.part('jetties', { near: 160 }, (g) => {
    for (const [x, z, line] of [
      [
        -54.4,
        -56.5,
        [
          [-64.6, -59.3],
          [-58, -57.5],
        ],
      ],
      [
        108.6,
        -53.7,
        [
          [122.2, -53.6],
          [112.2, -53.7],
        ],
      ],
    ]) {
      // prettier-ignore
      jetty(g, line, PARK + 0.16, 1.8, { down: 2, rail: 0.95 });
      g.ink('teak', 0x8a7258, { age: 0.6 }).flat(polygon(4, 24).map(([a, b]) => [x + a, z + b]), PARK + 0.17); // prettier-ignore
      g.push().move(x, 0, z);
      g.ink('teak', 0x6e5a44, { age: 0.6 }).round([[4, PARK - 0.1], [4, PARK + 0.17]], 24); // prettier-ignore
      const gap = Math.atan2(line[1][0] - x, line[1][1] - z);
      for (let i = 0; i < 16; i++) {
        const a = gap + ((i + 1) / 17) * 2 * PI, b = gap + ((i + 2) / 17) * 2 * PI, p = [sin(a) * 3.9, cos(a) * 3.9], q = [sin(b) * 3.9, cos(b) * 3.9]; // prettier-ignore
        g.ink('teak', 0x7a6248, { age: 0.5 }).box(p[0], -2.6, p[1], 0.14, 2.6 + PARK + 1.15, 0.14);
        if (i < 15) g.beam([p[0], PARK + 1.1, p[1]], [q[0], PARK + 1.1, q[1]], 0.1, 0.07).beam([p[0], PARK + 0.65, p[1]], [q[0], PARK + 0.65, q[1]], 0.05, 0.07); // prettier-ignore
      }
      g.pop();
    }
  });
  // the middle of the lake and the view from the north bank stay open
  lilies(P, 'lilies', LAKE, WATER + 0.01, { every: 0.8, reach: 7, seed: 11, open: (x, z) => z > -14 || (x > -24 && x < 14 && z < -100) }); // prettier-ignore
  reeds(P, LAKE, WATER, { seed: 3, open: (x, z) => z > -20 || (x > -26 && x < 12 && z < -100) || hypot(x + 60, z + 57) < 9 || hypot(x - 115, z + 54) < 11 }); // prettier-ignore
  const posts = [[-55, -112, 0], [-66, -78, 0], [-74, -40, 0], [-20, -131, 0], [10, -133.6, 0], [36, -131, 0], [60, -109, 0], [92, -101, 0], [115, -80, 0], [124, -58, 0], [122, -36, 0], [106, -20, 0], [86, -16, 0], [20, 8, 0], [50, 14, 0], [66, 30, 0], [-30, 27, 0], [26, 27, 0]]; // prettier-ignore
  P.copies('lamp posts', { near: 60, close: 0, far: 400, solid: true }, (g) => lampPost(g, 3.4, { colour: 0x2a2620 }), posts.map(([x, z]) => [x, P.ground(x, z), z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, P.ground(x, z) + 3.4, z, 0.35, 0xffd9a0);
  const seats = [[80.5, -15.6, 40], [85, -19, 20], [90.5, -22.6, 12], [101.8, -98.2, -135], [55.4, -108.8, 200], [37.6, -116, -90], [-52.6, -118, 100], [-14, -129, 180], [2, -130, 170], [15, -139.6, 180], [122.8, -45, -95]]; // prettier-ignore
  P.copies('benches', { near: 50, far: 200, solid: true }, (g) => bench(g, 1.7, 'granite', 0xb0aaa0), seats.map(([x, z, a]) => [x, P.ground(x, z), z, a + 180])); // prettier-ignore
  P.seat(seats.slice(5, 9).map(([x, z, a]) => [x, P.ground(x, z) + 0.45, z, a + 180]));
  for (const [kind, x, z, h, wide] of [
    ['rain', -34, -132, 13], ['angsana', 4, -146, 11], ['rain', 44, -116, 14, 1.2], ['royal', 36, -112, 9], ['royal', 50, -106, 9], ['angsana', 60, -118, 10], ['flame', 76, -122, 8], ['angsana', 98, -108, 10],
    ['trumpet', 118, -94, 7], ['angsana', 128, -76, 9], ['rain', 130, -48, 12], ['flame', 126, -26, 8], ['coconut', 108, -13, 10], ['coconut', 96, -11, 11], ['angsana', -58, -124, 9],
    ['frangipani', 31, 9, 4.4], ['frangipani', 33, 18, 4.2], ['frangipani', 56, 9, 4.6], ['mango', 66, 12, 7], ['coconut', 60, 20, 12], ['coconut', 68, 20, 10.5], ['coconut', -33, 21, 11], ['mango', 74, 62, 8], ['tamarind', 66, 64, 9],
    ['coconut', 29, 92, 12], ['mango', 2, 92, 8], ['tamarind', -30, 90, 10], ['mango', 56, 92, 9], ['coconut', 90, 40, 12], ['shrub', 48, 7, 1.1], ['shrub', -36, 17.8, 1.1], ['shrub', 29, 6.8, 1],
  ]) P.tree(kind, x, z, h, { wide }); // prettier-ignore
  P.copies('pots', { near: 40, close: 0, far: 90, solid: true }, (g) => pot(g, 0.7, 0x4a7a34), [[-3, 0, 28.6], [-21, 0, 28.8], [11.4, 0, 29.4], [20.6, 0, 31.6], [37.6, 0, 38.8], [52.4, 0, 41.4], [50.6, 0, 15.8], [46, 0, 15.6]]); // prettier-ignore

  // ---- people ----
  P.part('evening stalls', { near: 90, close: 14 }, (g) => {
    for (const [x, z, a, c] of [[-8, -132.6, 180, 0xc8402a], [-3.6, -133.2, 180, 0x2a6a9a], [1, -134.4, 180, 0xe0a030], [-26, -132.6, 180, 0x3a8a5a]]) g.at(x, PARK, z, a, 1, (g) => stall(g, 2.8, { colour: c })); // prettier-ignore
  });
  // lamps on the wall towards the water, every second bay: their light runs along the wall and lies in the lake
  const along = WALLS.slice(0, 3).flatMap((w, k) =>
    (k ? w.slice(0, k > 1 ? 4 : 3) : w.slice(0, 2)).flatMap((b, i, L) => {
      if (!i) return [];
      const a = L[i - 1], len = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(len / 3.6)); // prettier-ignore
      return Array.from({ length: n }, (_, j) => (j + 0.5) / n)
        .filter((_, j) => j % 2 === 0)
        .map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }),
  );
  P.copies('lamps on the wall', { near: 50, close: 0, far: 300 }, (g) => {
    g.ink('iron', 0x3a3026, { age: 0.2 }).box(0, 0, 0, 0.16, 0.05, 0.16).box(0, 0.05, 0, 0.05, 0.14, 0.05).box(0, 0.44, 0, 0.26, 0.04, 0.26, { under: true });
    g.ink('lamp', 0xffc878, { glow: 1 }).box(0, 0.19, 0, 0.18, 0.25, 0.18);
  }, along.map(([x, z]) => [x, P.ground(x, z) + 1.4, z])); // prettier-ignore
  for (const [x, z] of along) P.lamp(x, P.ground(x, z) + 1.75, z - 0.5, 0.05, 0xffb868, { r: 3.4 }); // a pool each, with dusk between them
  // evening on the bank: those who sit on the top step with their feet to the water, and those who stand and look
  const bank = (x) => 0.3 - (x + 45.2) * 0.1057;
  P.seat([-33, -31.8, -17, -8.4, -7.2, -6, 6.5, 14, 15.1, 31].map((x) => [x, 0.12, bank(x) + 0.15, 186]));
  P.crowd(-12, bank(-12) + 1.8, 5, 1.5, { y: 0.12 });
  P.crowd(20, bank(20) + 1.8, 5, 1.5, { y: 0.12 });
  P.crowd(-37, bank(-37) + 1.8, 3, 1.4, { y: 0.12 });
  // the light within the halls
  for (const [x, y, z, k] of [[-8, 5.4, 52, 0.7], [-9, 4.6, 60, 0.6], [48.4, 5.6, 62, 0.8], [51, 4.8, 72.5, 0.6], [17, 6, 45, 0.7], [45, 4.4, 30, 0.4], [3.6, 4.6, 17.6, 0.4]]) P.lamp(x, y, z, k, 0xffcf90, { r: 12 }); // prettier-ignore
  P.crowd(-4, -130.4, 8, 3);
  P.crowd(-12, 30.2, 5, 2.4);
  P.crowd(24, 26, 5, 2.4);
  P.crowd(110, -54, 3, 2, { y: PARK + 0.17 });
  P.crowd(50, 38, 4, 2);
  P.walk(WAY, { width: 2, perMetre: 0.09 });
  P.walk([[24.7, -1], [24.6, 14], [24, 27], [4, 28.6], [-26, 28.6], [-39, 28.5]], { width: 2, perMetre: 0.1 }); // prettier-ignore
  P.sound('bell', -12, 9, 16, { r: 60, gain: 0.5, every: 24 });
  P.point({ id: 'lake', name: 'Nong Chong Kham', local: 'หนองจองคำ', x: 6, z: -128.8, r: 6, kind: 'view', about: 'From this bank both temples lie in the water with their roofs down. Come at first light, when the mist lifts, or after dark, when the roofs are lit.' }); // prettier-ignore
  P.point({ id: 'chong-klang', name: 'Wat Chong Klang', local: 'วัดจองกลาง', x: -14.4, z: 29, r: 5, kind: 'temple', about: 'It keeps pictures of the life of the Buddha painted on glass, and old carved wooden figures brought here from Burma.' }); // prettier-ignore
  P.point({ id: 'chong-kham', name: 'Wat Chong Kham', local: 'วัดจองคำ', x: 50, z: 39, r: 5, kind: 'temple', about: 'Built by Shan settlers in 1827, the oldest temple in town. It has its name from its columns, covered with gold leaf.' }); // prettier-ignore
  P.point({ id: 'luang-pho-to', name: 'Luang Pho To', local: 'หลวงพ่อโต', x: 13.4, z: 31, r: 4, kind: 'temple', about: 'The seated image within is 4.85 metres wide. Burmese craftsmen made it after the great image of Wat Suthat in Bangkok.' }); // prettier-ignore
}
