// The Wheel of Life: one creeps in through a mouth and stands in a ring where a whole life sits round the wall, from the cradle to the grave.
// The ring is in the open map (eleven metres to the middle of its path); what stands in it is from general knowledge, its order and forms are guessed.
import { buddha } from '../kit/figures.js';
import { cement, folk } from './cement.js';
const { sin, cos, PI, max } = Math;
const OUT = 14.2, IN = 13.6, HIGH = 3.4; // prettier-ignore
const DOOR = -PI / 2; // in the west, where the path of the map comes to it
const hat = {
  cap: (g) => cement(1, 0.95)(g, 'hair').ball(0, 0.105, 0.005, 0.054, 0.035, 0.062, 9).box(0, 0.098, 0.066, 0.07, 0.008, 0.05),
  bun: (g) => cement(0, 0.95)(g, 'hair').ball(0, 0.13, -0.02, 0.03, 0.028, 0.03, 8),
  wide: (g) => cement(3, 0.8)(g, 'hair').round([[0.11, 0.1], [0.045, 0.13], [0.0, 0.16]], 12).round([[0.105, 0.098], [0, 0.1]], 12),
}; // prettier-ignore
const DOWN = [[0.17, 0.2, 0.02], [0.15, 0.06, 0.07]], LAP = [[0.17, 0.2, 0.05], [0.08, 0.1, 0.17]], ASK = [[0.17, 0.2, 0.08], [0.06, 0.24, 0.25]], UP = [[0.2, 0.3, 0.06], [0.12, 0.46, 0.13]], BOOK = [[0.16, 0.2, 0.08], [0.05, 0.22, 0.19]]; // prettier-ignore
const slab = (g, w, h, d, k = 1) => cement(k, 0.85)(g, 'skin').box(0, 0, 0, w, h, d);
// each: what stands at one station, looking to +z (into the ring)
const LIFE = [
  (g) => { slab(g, 1.5, 0.7, 0.9); cement(3)(g, 'skin').round([[0.3, 0.7], [0.55, 0.9], [0.6, 1.1], [0.5, 1.1], [0.42, 0.95]], 14); g.push().move(0, 0.9, 0.35); folk(g, 0.75, { key: 'child', pose: 'lie', arms: UP }); g.pop(); }, // the child
  (g) => { folk(g.push().move(-0.45, 0, 0), 1.65, { key: 'mother', arms: BOOK, skirt: true, hat: hat.bun, k: 2 }); g.pop(); folk(g.push().move(0.35, 0, 0.1), 1.05, { key: 'boy', arms: DOWN, left: UP }); g.pop(); },
  (g) => { slab(g, 1.4, 0.4, 0.5); folk(g.push().move(0, 0.05, 0.05), 1.5, { key: 'pupil', pose: 'sit', arms: BOOK, k: 1 }); g.pop(); cement(3, 0.5)(g, 'skin').box(0, 0.68, 0.38, 0.34, 0.03, 0.24); },
  (g) => { folk(g, 1.8, { key: 'soldier', arms: DOWN, left: UP, hat: hat.cap, k: 2 }); },
  (g) => { slab(g, 1.9, 0.44, 0.55, 2); for (const [x, k, key, a] of [[-0.4, 0, 'he', LAP], [0.4, 2, 'she', ASK]]) { folk(g.push().move(x, 0.02, 0).turn(-x * 45), 1.72, { key, pose: 'sit', arms: a, k, skirt: false, hat: x > 0 ? hat.bun : undefined }); g.pop(); } }, // two who love each other
  (g) => { folk(g, 1.78, { key: 'trader', arms: DOWN, left: BOOK, k: 1 }); cement(0, 0.95)(g, 'hair').box(0.27, 0.62, 0.12, 0.12, 0.3, 0.42); },
  (g) => { folk(g, 1.6, { key: 'farmer', arms: DOWN, skirt: true, hat: hat.wide, k: 3 }); cement(1, 0.95)(g, 'hair').tube([[0.26, 0.02, 0.14, 0.02], [0.24, 1.6, 0.1, 0.02]], 5).box(0.25, 1.52, 0.2, 0.18, 0.05, 0.24); },
  (g) => { folk(g, 1.65, { key: 'beggar', pose: 'kneel', arms: ASK, k: 0 }); cement(1)(g, 'hair').round([[0.06, 0.6], [0.15, 0.7], [0.12, 0.7], [0.04, 0.63]], 10); },
  (g) => { folk(g.push().tilt(9), 1.55, { key: 'old', arms: DOWN, left: ASK, skirt: true, hat: hat.bun, k: 3 }); g.pop(); cement(1, 0.95)(g, 'hair').tube([[-0.1, 0, 0.5, 0.02], [-0.1, 0.85, 0.42, 0.022]], 6); },
  (g) => { slab(g, 0.95, 0.55, 2.1, 2); folk(g.push().move(0, 0.55, 0.1), 1.65, { key: 'ill', pose: 'lie', arms: LAP, k: 1 }); g.pop(); },
  (g) => { slab(g, 1.0, 0.4, 2.2, 0); cement(2, 0.95)(g, 'skin').box(0, 0.4, 0, 0.8, 0.42, 2.0).box(0, 0.82, 0, 0.9, 0.08, 2.1); }, // the coffin
]; // prettier-ignore
export function* wheel(g) {
  const a0 = DOOR + 0.07, span = 2 * PI - 0.14, ink = cement(2, 0.85); // prettier-ignore
  const ring = (r, turn, h0, h1) => g.sheet((u, v) => { const a = a0 + span * (turn ? 1 - u : u); return [sin(a) * r, h0 + (h1 - h0) * v, cos(a) * r]; }, g.sides(72, 20), 3); // prettier-ignore
  ink(g, 'skin');
  // the wall: outside, inside, its coping
  ring(OUT, false, -1, HIGH);
  ring(IN, true, -0.6, HIGH);
  ink(g, 'hair').tube(Array.from({ length: g.sides(73, 21) }, (_, i, n = g.sides(73, 21)) => { const a = a0 + (span * i) / (n - 1); return [sin(a) * (OUT + IN) / 2, HIGH, cos(a) * (OUT + IN) / 2, 0.42]; }), g.sides(8, 4), { flat: 0.5, up: [0, 1, 0] }); // prettier-ignore
  yield;
  if (g.level) {
    // spokes in the wall outside: pilasters, with a lotus between
    for (let i = 1; i < 24; i++) { const a = a0 + (span * i) / 24; g.push().move(sin(a) * OUT, 0, cos(a) * OUT).turn((a * 180) / PI); ink(g, 'hair').box(0, -0.8, 0.02, 0.34, HIGH + 0.7, 0.2); if (i < 23) { g.turn(7.5).move(1.75, 0, 0.06); for (let j = 0; j < 8; j++) g.push().move(0, 1.7, 0).roll(j * 45).ink('concrete', 0x8c877b).sheet((u, v) => [(u - 0.5) * 0.42 * sin(PI * (0.1 + 0.9 * v)), 0.62 * v, 0.1 * sin(PI * v)], 3, 3, { thick: 0.04 }).pop(); } g.pop(); } // prettier-ignore
    yield;
  }
  // floor, and the island in the middle with one who has left the wheel
  g.ink('concrete', 0xa19b8e, { age: 0.6 }).round(
    [
      [IN, 0.04],
      [0, 0.05],
    ],
    g.sides(48, 14),
  );
  ink(g, 'skin').round(
    [
      [6.2, 0],
      [6.2, 0.5],
      [5.8, 0.5],
      [5.7, 0.25],
      [0, 0.4],
    ],
    g.sides(40, 12),
  );
  g.push().move(0, 0.4, 0).turn(-90);
  ink(g, 'skin').round(
    [
      [2.2, 0],
      [2.1, 0.5],
      [1.7, 0.8],
      [1.6, 1.4],
      [1.9, 1.8],
      [0, 1.8],
    ],
    g.sides(20, 8),
  );
  g.move(0, 1.8, 0);
  buddha(g, 5.4, { pose: 'walking', skin: cement(0, 0.65), manner: 'sukhothai', flame: 2.2 });
  g.pop();
  yield;
  // the mouth: a face of cement whose lips one walks through; the way is 1.5 m wide and 2.4 m high
  const door = (g) => {
    ink(g, 'skin');
    const lip = (z, r, w) => g.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * PI; return [cos(a) * (0.78 + w), max(-0.4, sin(a) * (2.35 + w) - 0.1), z, r]; }), g.sides(10, 5), { smooth: 1 }); // prettier-ignore
    lip(0.55, 0.42, 0.42);
    lip(0.1, 0.5, 0.8);
    lip(-0.5, 0.5, 0.6);
    // the face above: nose, eyes, brows, a crown of flames
    g.sheet((u, v) => { const a = PI * u, r = 1 + 1.35 * v; return [cos(a) * (1.35 * r), sin(a) * (2.5 + 2.6 * v) - 0.1, 0.25 - 0.9 * v * v]; }, g.sides(24, 8), 5, { thick: 0.3 }); // prettier-ignore
    if (!g.level) return;
    g.tube(
      [
        [0, 3.0, 0.6, 0.34],
        [0, 3.35, 0.72, 0.3],
        [0, 4.1, 0.25, 0.14],
      ],
      9,
      { smooth: 3 },
    );
    g.both((g) => {
      ink(g, 'skin').ball(0.95, 3.75, 0.25, 0.42, 0.36, 0.3, 12).tube([[0.25, 4.15, 0.2, 0.08], [0.95, 4.45, 0.2, 0.13], [1.75, 4.0, 0, 0]], 7, { smooth: 4 }); // prettier-ignore
      ink(g, 'eye').ball(0.95, 3.73, 0.5, 0.17, 0.17, 0.08, 9);
      g.ink('concrete', 0xb4ae9f, { age: 0.5 }).tube(
        [
          [0.62, 2.5, 0.72, 0.1],
          [0.6, 2.2, 0.82, 0.07],
          [0.56, 1.95, 0.8, 0],
        ],
        7,
        { smooth: 2 },
      );
    });
    ink(g, 'hair');
    for (let i = -4; i <= 4; i++) { const a = i * 0.3; g.push().move(sin(a) * 2.7, 0.6 + cos(a) * 4.2, -0.5).roll(-i * 14).tube([[0, -0.2, 0, 0.34], [0, 0.45, 0.05, 0.3], [0, 1.0, -0.1, 0.13], [0, 1.4, -0.35, 0]], 6, { smooth: 3, flat: 0.5, up: [1, 0, 0] }).pop(); } // prettier-ignore
  };
  g.push()
    .move(sin(DOOR) * 13.9, 0, cos(DOOR) * 13.9)
    .turn((DOOR * 180) / PI);
  door(g);
  g.pop();
}
/** the stations of a life, one after the other round the wall: each a part of its own, so that only the nearest ones are finest */
export const STATIONS = LIFE.map((make, i) => (g) => {
  if (!g.level) return;
  const a = DOOR + 0.5 + ((2 * PI - 1) * i) / (LIFE.length - 1);
  g.push()
    .move(sin(a) * 12.3, 0.05, cos(a) * 12.3)
    .turn((a * 180) / PI + 180);
  slab(g, 2.5, 0.6, 1.7, 3);
  g.move(0, 0.6, 0).size(1.3);
  make(g);
  g.pop();
});
