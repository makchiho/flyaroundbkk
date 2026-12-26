// Vehicles that the street traffic does not have: a low sports car and a square cross-country car (built by car() in js/traffic/cars.js
// from these measurements), a larger motorbike, a bicycle and a samlor. Same axes and materials as in js/traffic. No real makes.
import { K } from '../../traffic/kinds.js';
import { mix } from '../../traffic/mesh.js';
import { BOX, wheel } from '../../traffic/cars.js';
import { hoop, guard, mirrors, bars, lens, plate, winkers, block, lite, rib } from '../../traffic/bikes.js';
import { PART } from './parts.js';
const BODY = [1, 1, 1],
  LOW = [1, 1, 0.5],
  BLACK = [0.013, 0.013, 0.014],
  GREY = [0.05, 0.05, 0.052],
  ALLOY = [0.3, 0.305, 0.31],
  STEEL = [0.7, 0.7, 0.7],
  DULL = [0.32, 0.32, 0.33],
  SEAT = [0.018, 0.017, 0.017],
  TAN = [0.2, 0.085, 0.03],
  s2 = [1, -1],
  TAU = 2 * Math.PI;
// what turns with the handlebar; a plain mesh knows no parts
const turns = (b, part, f) => (b.of ? b.of(part, f) : f(b));
export const SPORTS = {
  size: [4.42, 1.86, 1.24],
  ax: [1.28, -1.26],
  r: 0.335,
  flare: 0.034,
  nose: [0.78, 2.35],
  tail: [0.4, 3],
  top: [[2.21, 0.56], [2.0, 0.6], [1.65, 0.685], [1.28, 0.735], [0.8, 0.735], [0.2, 0.74], [-0.5, 0.775], [-1.15, 0.845], [-1.7, 0.865], [-2.05, 0.85], [-2.21, 0.82]], // prettier-ignore
  mid: [[2.21, 0.56], [2.0, 0.61], [1.7, 0.67], [1.35, 0.715], [1.0, 0.75], [-1.2, 0.93], [-1.7, 0.935], [-2.05, 0.915], [-2.21, 0.86]], // prettier-ignore
  low: [[2.21, 0.15], [1.8, 0.12], [-1.7, 0.13], [-2.21, 0.22]], // prettier-ignore
  cab: { front: [1.02, 0.84, -0.06, -0.17], rear: [-1.72, -1.5, -0.62, -0.52], zt: 0.5, bulge: 0.03 },
  side: [[0.84, -0.17, 'p'], [0.68, -0.27, 1], [-0.5, -0.46, 'b'], [-0.58, -0.475, 4], [-1.02, -0.49, 'p'], [-1.5, -0.52, 0]], // prettier-ignore
  edge: [[-0.06, 1.135], [-0.25, 1.16], [-0.45, 1.165], [-0.62, 1.15]], // prettier-ignore
  roof: [[-0.06, 1.16], [-0.25, 1.205], [-0.4, 1.225], [-0.62, 1.19]], // prettier-ignore
  head: [0.62, 0.47, 0.84, 0.44, 1.32, 0.545, 1.42, 0.625, 1.1, 0.6, 0.66, 0.525],
  tailp: [0.3, 0.7, 0.9, 0.7, 1.24, 0.73, 1.2, 0.79, 0.86, 0.775, 0.3, 0.765],
  grille: [0.42, 0.43, 0.1, 0.1, 2],
  intake: [0.2, 0.37, 0.5, 0.62],
  fog: [0.92, 0.29, 0.13, 0.075],
  door: [0.66, -0.52, -0.53, 0.67],
  plate: [0.36, 0.48],
  seats: [-0.42, -1.05, 0.31, 0.4],
};
export const OFFROAD = {
  size: [4.25, 1.84, 1.92],
  ax: [1.25, -1.25],
  r: 0.41,
  flare: 0.05,
  nose: [0.3, 4.5],
  tail: [0.14, 7],
  top: [[2.1, 1.06], [1.9, 1.08], [1.3, 1.1], [0.4, 1.11], [-2.1, 1.12]], // prettier-ignore
  mid: [[2.1, 1.08], [1.9, 1.14], [1.5, 1.165], [0.9, 1.18], [-2.1, 1.14]], // prettier-ignore
  low: [[2.1, 0.5], [1.8, 0.42], [-1.7, 0.43], [-2.1, 0.52]], // prettier-ignore
  tailRows: BOX,
  cab: { front: [0.98, 0.9, 0.62, 0.55], rear: [-2.06, -2.03, -1.97, -1.94], zt: 0.7, bulge: 0.012 },
  side: [[0.9, 0.55, 'p'], [0.78, 0.45, 1], [-0.2, -0.21, 'b'], [-0.31, -0.32, 2], [-1.16, -1.15, 'b'], [-1.28, -1.26, 4], [-1.86, -1.82, 'p'], [-2.03, -1.94, 0]], // prettier-ignore
  edge: [[0.62, 1.8], [0.3, 1.825], [-1.5, 1.83], [-1.97, 1.8]], // prettier-ignore
  roof: [[0.62, 1.83], [0.3, 1.89], [-1.5, 1.9], [-1.97, 1.85]], // prettier-ignore
  head: [0.6, 0.82, 0.68, 0.79, 0.94, 0.79, 1.0, 0.82, 1.0, 1.0, 0.6, 1.0],
  tailp: [0.76, 0.76, 0.9, 0.76, 0.92, 0.78, 0.92, 1.0, 0.9, 1.02, 0.76, 1.0],
  grille: [0.79, 0.99, 0.5, 0.5, 3],
  intake: [0.6, 0.7, 0.5, 0.5],
  fog: [0.8, 0.62, 0.08, 0.05],
  door: [0.76, -0.26, -1.18, 0.98],
  plate: [0.64, 0.7],
  seats: [-0.13, -0.98, 0.9, 0.66],
  clad: 1,
};
// spare wheel, snorkel, bars and a rack
export function expedition(b, lod, C) {
  const near = lod > 1,
    t = (p, r = 0.022) => b.tube(p, r, near ? 7 : 4),
    [L, W] = C.size;
  if (!lod) return;
  b.put([-L / 2 - 0.02, 1.0, -0.12], [Math.PI / 2, 0, 0], null, (m) =>
    m.put([0, -0.36, 0], null, null, () => wheel(b, 0, 0.36, -0.13, 0.22, lod)),
  );
  b.ink([0.02, 0.02, 0.021], K.dark);
  t([[1.32, 1.14, W / 2 - 0.1], [1.12, 1.24, W / 2 - 0.1], [0.9, 1.3, W / 2 - 0.08], [0.6, 1.86, 0.76], [0.6, 2.0, 0.76]], 0.035); // prettier-ignore
  b.soft(0.63, 2.05, 0.76, 0.09, 0.14, 0.09, 0.02);
  // bull bar without the bull: a hoop and a skid plate
  b.box(L / 2 + 0.02, 0.5, 0, 0.12, 0.17, 1.5);
  t([[L / 2 + 0.05, 0.62, 0.42], [L / 2 + 0.1, 0.92, 0.38], [L / 2 + 0.1, 0.92, -0.38], [L / 2 + 0.05, 0.62, -0.42]], 0.026); // prettier-ignore
  b.box(-L / 2 - 0.02, 0.5, 0, 0.1, 0.14, 1.6);
  for (const s of s2) t([[0.8, 0.44, s * 0.92], [-0.75, 0.44, s * 0.92]], 0.036); // prettier-ignore
  // rack with a box and a rolled tent
  const y = 1.99;
  for (const s of s2) {
    t([[0.3, y, s * 0.62], [-1.8, y, s * 0.62]], 0.014); // prettier-ignore
    for (const x of [0.1, -0.8, -1.6]) t([[x, 1.88, s * 0.62], [x, y, s * 0.62]], 0.012); // prettier-ignore
  }
  for (let i = 0; i < 6; i++) t([[0.3 - i * 0.42, y, 0.62], [0.3 - i * 0.42, y, -0.62]], 0.012); // prettier-ignore
  b.ink([0.05, 0.09, 0.05], K.vinyl);
  b.lathe([-1.35, y + 0.13, -0.5], 2, [[0.02, 0], [0.115, 0.02], [0.12, 0.5], [0.115, 0.98], [0.02, 1.0]], near ? 14 : 7); // prettier-ignore
  b.ink([0.24, 0.2, 0.12], K.rough);
  near ? b.soft(-0.75, y + 0.14, 0.2, 0.6, 0.26, 0.5, 0.03) : b.box(-0.75, y, 0.2, 0.6, 0.26, 0.5);
}
export function wing(b, lod, C) {
  if (!lod) return;
  const [L] = C.size,
    near = lod > 1;
  // lip at the tail, two pairs of pipes, a dark fin under the bumper
  b.ink(BLACK, K.flat).box(-L / 2 + 0.12, 0.17, 0, 0.3, 0.09, 1.2, 0.92);
  for (const z of [-0.5, -0.38, 0.38, 0.5]) b.ink([0.5, 0.5, 0.5], K.chrome).tube([[-L / 2 + 0.2, 0.26, z], [-L / 2 - 0.02, 0.26, z]], 0.043, near ? 12 : 6); // prettier-ignore
  const row = (x, y) => [0, 0.35, 0.62, 0.74].map((z) => [x - (z / 0.74) ** 3 * -0.05, y - (z / 0.74) ** 4 * 0.03, z]);
  b.ink(LOW, K.flat).sheet([row(-L / 2 + 0.34, 0.915), row(-L / 2 + 0.14, 0.945), row(-L / 2 + 0.03, 0.985), row(-L / 2 + 0.05, 0.93)], { mirror: true, out: [-L / 2 + 0.2, 0.8, 0] }); // prettier-ignore
}
// ---- the larger motorbike: a bare roadster with a round lamp ----
export function roadster(b, lod) {
  const f = 0.71,
    r = -0.69,
    R = 0.3,
    near = lod > 1,
    t = (p, q, o) => b.tube(p, q, near ? 8 : 4, o);
  hoop(b, f, R, 0.12, lod, 1);
  b.put([0, 0, 0], null, null, () => hoop(b, r, 0.31, 0.18, lod, 1));
  turns(b, PART.fork, () => {
    guard(b, f, R, R + 0.03, 0.9, 2.6, 0.07, lod, BLACK, K.flat);
    for (const s of s2) {
      b.ink([0.45, 0.33, 0.1], K.chrome);
      t([[f - 0.02, R, s * 0.105], [f - 0.12, 0.56, s * 0.105]], 0.029); // prettier-ignore
      b.ink(BLACK, K.flat);
      t([[f - 0.115, 0.55, s * 0.105], [f - 0.26, 0.93, s * 0.105]], 0.034); // prettier-ignore
      // discs and calipers
      if (near) {
        b.ink([0.5, 0.5, 0.5], K.chrome).lathe([f, R, s * 0.078], 2, [[0.09, 0], [0.155, 0], [0.155, s * 0.006], [0.09, s * 0.006]], 26, { out: s }); // prettier-ignore
        b.ink([0.42, 0.3, 0.05], K.flat).soft(f - 0.13, R + 0.05, s * 0.085, 0.07, 0.12, 0.05, 0.012);
      }
    }
    b.ink(BLACK, K.dark).box(0.47, 0.87, 0, 0.09, 0.03, 0.27).box(0.51, 0.76, 0, 0.09, 0.03, 0.27);
    b.ink(BLACK, K.flat).lathe([0.5, 0.86, 0], 0, [[0.02, -0.02], [0.07, 0.01], [0.092, 0.06], [0.096, 0.13], [0.09, 0.14]], near ? 18 : 8); // prettier-ignore
    lens(b, 0.635, 0.86, 0.086, lod);
    // two dials
    for (const s of s2) b.ink(BLACK, K.dark).put([0.46, 1.0, s * 0.055], [0, 0.9, 0], null, (m) => m.lathe([0, 0, 0], 1, [[0.05, -0.03], [0.053, 0.02], [0.046, 0.022], [0, 0.018]], near ? 14 : 7)); // prettier-ignore
    bars(b, lod, 0.45, 0.965, 0.37, 0.065);
    mirrors(b, lod, 0.42, 1.03, 0.25, 0.17);
    winkers(b, lod, 0.53, 0.8, 0.16);
  });
  // frame, tank, engine
  b.ink(BODY, K.flat);
  const tank = [rib(0.44, 0.74, 0.83, 0.07, 0.7), rib(0.36, 0.71, 0.945, 0.13), rib(0.2, 0.7, 0.99, 0.165), rib(0.0, 0.71, 0.955, 0.155), rib(-0.12, 0.72, 0.875, 0.11), rib(-0.16, 0.73, 0.83, 0.08)]; // prettier-ignore
  lite(b, tank, lod, K.flat);
  if (near) b.ink([0.5, 0.5, 0.5], K.chrome).lathe([0.18, 0.99, 0], 1, [[0.045, -0.004], [0.043, 0.008], [0, 0.01]], 14); // prettier-ignore
  b.ink([0.1, 0.1, 0.105], K.flat);
  for (const s of s2) {
    t([[0.46, 0.8, s * 0.04], [0.2, 0.66, s * 0.15], [-0.12, 0.56, s * 0.155], [-0.2, 0.38, s * 0.14]], 0.026); // prettier-ignore
    t([[0.44, 0.74, s * 0.04], [0.34, 0.42, s * 0.1], [0.24, 0.24, s * 0.12], [-0.12, 0.23, s * 0.12]], 0.02); // prettier-ignore
    t([[-0.16, 0.66, s * 0.11], [-0.55, 0.77, s * 0.1], [-0.82, 0.84, s * 0.08]], 0.018); // prettier-ignore
    // swinging arm, springs, pegs
    b.ink(ALLOY, K.chrome);
    t([[-0.12, 0.37, s * 0.13], [r, 0.31, s * 0.13]], 0.034); // prettier-ignore
    b.ink([0.55, 0.42, 0.04], K.flat);
    t([[r + 0.1, 0.36, s * 0.15], [-0.42, 0.74, s * 0.13]], 0.032); // prettier-ignore
    b.ink(BLACK, K.dark);
    t([[-0.02, 0.33, s * 0.15], [-0.02, 0.33, s * 0.29]], 0.017); // prettier-ignore
    t([[-0.42, 0.43, s * 0.12], [-0.42, 0.43, s * 0.26]], 0.015); // prettier-ignore
    b.ink([0.1, 0.1, 0.105], K.flat);
  }
  b.ink(GREY, K.flat);
  block(b, lod, 0.02, 0.36, 0, 0.46, 0.25, 0.3, 0.05);
  b.ink(ALLOY, K.dark);
  for (let i = 0; i < (near ? 7 : 2); i++) b.put([0.18, 0.5, 0], [0, -0.3, 0], null, (m) => (near ? m.soft(0, i * 0.03 - 0.03, 0, 0.22, 0.012, 0.34, 0.004) : m.box(0, i * 0.1 - 0.06, 0, 0.2, 0.08, 0.32))); // prettier-ignore
  if (near) {
    b.ink(ALLOY, K.chrome);
    for (const s of s2) {
      b.lathe([-0.04, 0.35, s * 0.15], 2, [[0.115, 0], [0.11, s * 0.03], [0.07, s * 0.04], [0, s * 0.04]], 18, { out: [-0.04, 0.35, 0] }); // prettier-ignore
      b.lathe([0.13, 0.35, s * 0.15], 2, [[0.07, 0], [0.066, s * 0.028], [0, s * 0.03]], 14, { out: [0.13, 0.35, 0] }); // prettier-ignore
    }
    // radiator
    b.ink([0.02, 0.02, 0.022], K.dark).put([0.42, 0.42, 0], [0, 0.22, 0], null, (m) => m.soft(0, 0.05, 0, 0.04, 0.24, 0.3, 0.01));
  }
  // two pipes sweeping down and one fat silencer on the right
  b.ink([0.42, 0.36, 0.28], K.chrome);
  for (const z of near ? [-0.07, 0.07] : [0.05]) t([[0.26, 0.5, z], [0.42, 0.42, z], [0.38, 0.22, z * 0.9], [0.1, 0.16, 0.08], [-0.25, 0.2, 0.15]], 0.022); // prettier-ignore
  b.ink(near ? [0.4, 0.4, 0.41] : DULL, K.chrome);
  b.tube([[-0.24, 0.2, 0.15], [-0.34, 0.24, 0.185], [-0.72, 0.42, 0.21]], [0.028, 0.062, 0.066], near ? 14 : 6); // prettier-ignore
  b.ink(BLACK, K.dark).tube([[-0.72, 0.42, 0.21], [-0.735, 0.427, 0.211]], [0.066, 0.03], near ? 14 : 6); // prettier-ignore
  // chain
  if (near) for (const y of [0.37, 0.25]) b.tube([[r, y, -0.14], [-0.14, mix(y, 0.34, 0.4), -0.14]], 0.011, 4); // prettier-ignore
  // seat and tail
  b.ink(TAN, K.vinyl);
  lite(b, [rib(-0.13, 0.76, 0.8, 0.07), rib(-0.22, 0.75, 0.83, 0.13), rib(-0.4, 0.77, 0.845, 0.145), rib(-0.52, 0.8, 0.89, 0.13), rib(-0.78, 0.85, 0.915, 0.105), rib(-0.84, 0.865, 0.89, 0.07)], lod, K.vinyl); // prettier-ignore
  b.ink(BODY, K.flat);
  lite(b, [rib(-0.2, 0.64, 0.74, 0.1), rib(-0.5, 0.74, 0.8, 0.115), rib(-0.8, 0.82, 0.87, 0.085), rib(-0.9, 0.85, 0.88, 0.05)], lod, K.flat); // prettier-ignore
  b.ink(BODY, K.tail).quad([-0.905, 0.835, -0.05], [-0.905, 0.835, 0.05], [-0.9, 0.875, 0.05], [-0.9, 0.875, -0.05], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  b.ink(BLACK, K.dark).sheet([[[-0.8, 0.8, 0.05], [-0.8, 0.8, -0.05]], [[-0.95, 0.66, 0.06], [-0.95, 0.66, -0.06]], [[-1.0, 0.5, 0.07], [-1.0, 0.5, -0.07]]], { out: [-0.5, 0.4, 0] }); // prettier-ignore
  plate(b, -0.99, 0.5, 0.03);
  winkers(b, lod, -0.9, 0.79, 0.13, -1);
}
// ---- bicycles ----
// a wheel with wires: rim, tyre and spokes, no disc
function wires(b, x, R, w, lod, z = 0) {
  const n = lod > 1 ? 32 : 14,
    ring = (r, q) =>
      Array.from({ length: n + 1 }, (_, k) => [x + Math.cos((k / n) * TAU) * r, R + Math.sin((k / n) * TAU) * r, z + q]);
  b.ink(BLACK, K.tyre).lathe([x, R, z], 2, [[R * 0.93, w * 0.45], [R * 0.97, w * 0.5], [R, 0], [R * 0.97, -w * 0.5], [R * 0.93, -w * 0.45]], n, { uv: (a, k) => [[0.93, 0.97, 1, 0.97, 0.93][a], k / n], out: [x, R, z] }); // prettier-ignore
  b.ink([0.55, 0.55, 0.55], K.chrome).tube(ring(R * 0.925, 0), 0.011, lod > 1 ? 5 : 3);
  b.tube([[x, R, z - 0.045], [x, R, z + 0.045]], 0.019, lod > 1 ? 8 : 4, { cap: true }); // prettier-ignore
  b.ink([0.5, 0.5, 0.5], K.chrome);
  const m = lod > 1 ? 28 : 9;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * TAU,
      c = a + (i & 1 ? 0.45 : -0.45),
      q = (i & 2 ? 0.032 : -0.032) + z;
    b.tube([[x + Math.cos(c) * 0.02, R + Math.sin(c) * 0.02, q], [x + Math.cos(a) * R * 0.92, R + Math.sin(a) * R * 0.92, z]], lod > 1 ? 0.0016 : 0.003, 3); // prettier-ignore
  }
}
function cranks(b, lod, x, y) {
  const n = lod > 1 ? 28 : 10;
  turns(b, PART.crank, () => {
    b.ink([0.5, 0.5, 0.5], K.chrome).lathe([x, y, 0.05], 2, [[0.075, 0], [0.092, 0], [0.092, 0.005], [0.075, 0.005]], n, { out: 1 }); // prettier-ignore
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.tube([[x, y, 0.052], [x + Math.cos(a) * 0.08, y + Math.sin(a) * 0.08, 0.052]], 0.006, 4); } // prettier-ignore
    b.tube([[x, y, -0.075], [x, y, 0.075]], 0.018, 7, { cap: true }); // prettier-ignore
    b.tube([[x, y, 0.075], [x + 0.17, y, 0.085]], 0.011, 5, { cap: true }); // prettier-ignore
    b.tube([[x, y, -0.075], [x - 0.17, y, -0.085]], 0.011, 5, { cap: true }); // prettier-ignore
  });
  // the pedals hang level: their part only moves, it does not turn; at rest they lie at the crank's ends
  turns(b, PART.pedalR, () => b.ink(BLACK, K.dark).soft(x + 0.17, y, 0.135, 0.085, 0.022, 0.085, 0.006));
  turns(b, PART.pedalL, () => b.ink(BLACK, K.dark).soft(x - 0.17, y, -0.135, 0.085, 0.022, 0.085, 0.006));
}
const chain = (b, x0, y0, x1, y1, z) => {
  b.ink([0.06, 0.055, 0.05], K.dark);
  for (const [u, v] of [[0.09, 0.036], [-0.09, -0.036]]) b.tube([[x0, y0 + u, z], [x1, y1 + v, z]], 0.005, 4); // prettier-ignore
};
export function bicycle(b, lod) {
  const f = 0.53,
    r = -0.52,
    R = 0.34,
    bb = [-0.06, 0.29, 0],
    near = lod > 1,
    t = (p, q, o) => b.tube(p, q, near ? 8 : 4, o);
  wires(b, f, R, 0.044, lod);
  wires(b, r, R, 0.044, lod);
  turns(b, PART.fork, () => {
    b.ink(BODY, K.flat);
    for (const s of s2) t([[f, R, s * 0.05], [f - 0.05, 0.56, s * 0.048], [f - 0.13, 0.74, s * 0.025]], 0.011); // prettier-ignore
    b.ink([0.55, 0.55, 0.55], K.chrome);
    t([[0.4, 0.74, 0], [0.35, 0.99, 0]], 0.014); // prettier-ignore
    t([[0.35, 0.985, 0], [0.4, 1.02, 0]], 0.014); // prettier-ignore
    t([[0.22, 1.05, 0.29], [0.33, 1.065, 0.26], [0.4, 1.05, 0.14], [0.4, 1.02, 0], [0.4, 1.05, -0.14], [0.33, 1.065, -0.26], [0.22, 1.05, -0.29]], 0.011); // prettier-ignore
    b.ink([0.12, 0.05, 0.025], K.dark);
    for (const s of s2) t([[0.31, 1.063, s * 0.267], [0.21, 1.05, s * 0.293]], 0.0165, { cap: true }); // prettier-ignore
    // bell, lamp, basket of wire
    b.ink([0.6, 0.6, 0.6], K.chrome).ball(0.39, 1.085, 0.1, 0.028, 0.022, 0.028, 10, 5);
    b.ink([0.4, 0.4, 0.4], K.chrome).lathe([0.44, 0.88, 0], 0, [[0.015, -0.03], [0.036, 0.0], [0.04, 0.03]], near ? 12 : 6); // prettier-ignore
    lens(b, 0.47, 0.88, 0.037, lod, K.head, 1, 0, 0.01);
    guard(b, f, R, R + 0.02, 0.9, 3.0, 0.028, lod);
    if (!near) return;
    b.ink([0.35, 0.36, 0.37], K.chrome);
    const at = (y, k, a) => { const c = Math.cos(a), s = Math.sin(a), q = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2; return [0.6 + c * q * 0.12 * k, y, s * q * 0.16 * k]; }; // prettier-ignore
    for (const [y, k] of [[0.78, 0.8], [0.85, 0.87], [0.92, 0.93], [0.99, 1]]) b.tube(Array.from({ length: 25 }, (_, i) => at(y, k, (i / 24) * TAU)), y > 0.98 ? 0.005 : 0.0022, 4); // prettier-ignore
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; b.tube([at(0.78, 0.8, a), at(0.99, 1, a)], 0.0022, 3); } // prettier-ignore
    for (let i = -3; i < 4; i++) b.tube([[0.51, 0.78, i * 0.035], [0.69, 0.78, i * 0.035]], 0.0022, 3); // prettier-ignore
  });
  // frame with a low step, saddle, carrier
  b.ink(BODY, K.flat);
  t([[0.4, 0.75, 0], [0.38, 0.9, 0]], 0.019); // prettier-ignore
  t([[0.39, 0.84, 0], [0.2, 0.62, 0], [-0.02, 0.42, 0], [-0.14, 0.46, 0]], 0.0145); // prettier-ignore
  t([[0.4, 0.77, 0], [0.18, 0.5, 0], bb], 0.0165);
  t([bb, [-0.2, 0.78, 0]], 0.0155);
  for (const s of s2) {
    t([[bb[0], bb[1], s * 0.03], [r, R, s * 0.055]], 0.009); // prettier-ignore
    t([[-0.19, 0.74, s * 0.015], [r, R, s * 0.055]], 0.008); // prettier-ignore
  }
  guard(b, r, R, R + 0.02, 0.35, 2.9, 0.028, lod);
  b.ink([0.55, 0.55, 0.55], K.chrome);
  t([[-0.19, 0.76, 0], [-0.225, 0.9, 0]], 0.0125); // prettier-ignore
  for (const s of s2) t([[-0.24, 0.74, s * 0.055], [-0.75, 0.74, s * 0.055], [-0.75, 0.74, 0]], 0.006); // prettier-ignore
  for (const s of s2) t([[-0.68, 0.74, s * 0.055], [r, R, s * 0.065]], 0.005); // prettier-ignore
  for (const x of [-0.35, -0.5, -0.65]) t([[x, 0.74, 0.055], [x, 0.74, -0.055]], 0.005); // prettier-ignore
  b.ink([0.09, 0.035, 0.016], K.vinyl);
  lite(b, [rib(-0.05, 0.93, 0.952, 0.018), rib(-0.14, 0.92, 0.955, 0.035), rib(-0.24, 0.915, 0.962, 0.085), rib(-0.31, 0.915, 0.972, 0.095), rib(-0.35, 0.93, 0.965, 0.07)], lod, K.vinyl); // prettier-ignore
  b.ink([1, 1, 1], K.tail).quad([-0.765, 0.64, -0.025], [-0.765, 0.64, 0.025], [-0.765, 0.69, 0.025], [-0.765, 0.69, -0.025], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  cranks(b, lod, bb[0], bb[1]);
  chain(b, bb[0], bb[1], r, R, 0.052);
}
// The country's bicycle taxi: the rider in front, a bench for two behind under a folding hood
export function samlor(b, lod) {
  const f = 1.0,
    r = -0.75,
    R = 0.34,
    bb = [0.36, 0.29, 0],
    near = lod > 1,
    t = (p, q, o) => b.tube(p, q, near ? 8 : 4, o);
  wires(b, f, R, 0.044, lod);
  for (const s of s2) wires(b, r, R, 0.044, lod, s * 0.47);
  turns(b, PART.fork, () => {
    b.ink(BODY, K.flat);
    for (const s of s2) t([[f, R, s * 0.055], [f - 0.05, 0.56, s * 0.05], [f - 0.14, 0.76, s * 0.025]], 0.013); // prettier-ignore
    b.ink([0.55, 0.55, 0.55], K.chrome);
    t([[0.86, 0.74, 0], [0.8, 1.03, 0]], 0.015); // prettier-ignore
    t([[0.64, 1.05, 0.3], [0.76, 1.065, 0.27], [0.82, 1.04, 0.13], [0.81, 1.03, 0], [0.82, 1.04, -0.13], [0.76, 1.065, -0.27], [0.64, 1.05, -0.3]], 0.0125); // prettier-ignore
    b.ink(BLACK, K.dark);
    for (const s of s2) t([[0.74, 1.063, s * 0.277], [0.63, 1.05, s * 0.303]], 0.0175, { cap: true }); // prettier-ignore
    b.ink([0.6, 0.6, 0.6], K.chrome).lathe([0.9, 0.9, 0], 0, [[0.02, -0.05], [0.055, 0.0], [0.06, 0.05]], near ? 14 : 7); // prettier-ignore
    lens(b, 0.95, 0.9, 0.056, lod, K.head, 1, 0, 0.012);
    b.ink([0.6, 0.6, 0.6], K.chrome).ball(0.8, 1.1, 0.1, 0.032, 0.024, 0.032, 10, 5);
    guard(b, f, R, R + 0.02, 0.8, 3.1, 0.032, lod);
  });
  b.ink(BODY, K.flat);
  t([[0.87, 0.76, 0], [0.84, 0.93, 0]], 0.021); // prettier-ignore
  t([[0.86, 0.88, 0], [0.24, 0.8, 0]], 0.017); // prettier-ignore
  t([[0.87, 0.78, 0], bb], 0.018);
  t([bb, [0.22, 0.86, 0]], 0.017);
  for (const s of s2) {
    t([[bb[0], bb[1], s * 0.03], [0.05, 0.3, s * 0.18], [r, R, s * 0.36]], 0.016); // prettier-ignore
    t([[0.24, 0.62, 0], [0.0, 0.56, s * 0.2], [-0.2, 0.56, s * 0.42]], 0.014); // prettier-ignore
  }
  b.ink([0.55, 0.55, 0.55], K.chrome);
  t([[0.23, 0.84, 0], [0.2, 0.92, 0]], 0.0135); // prettier-ignore
  t([[r, R, -0.52], [r, R, 0.52]], 0.014); // prettier-ignore
  b.ink([0.05, 0.02, 0.012], K.vinyl);
  lite(b, [rib(0.36, 0.93, 0.952, 0.02), rib(0.26, 0.92, 0.955, 0.04), rib(0.17, 0.915, 0.965, 0.095), rib(0.09, 0.915, 0.975, 0.105), rib(0.05, 0.93, 0.965, 0.07)], lod, K.vinyl); // prettier-ignore
  // the coach: curved sides of painted wood, chromed rails, buttoned bench
  const side = (x, y0, y1) => [[x, y0, 0.4], [x, mix(y0, y1, 0.5), 0.425], [x, y1, 0.43], [x, y1, 0.405], [x, y0, 0.38]]; // prettier-ignore
  b.ink(BODY, K.flat).sheet([side(-0.18, 0.42, 0.5), side(-0.28, 0.4, 0.62), side(-0.42, 0.4, 0.88), side(-0.62, 0.42, 0.98), side(-0.9, 0.46, 1.0), side(-1.12, 0.5, 1.02)], { mirror: true, out: [-0.6, 0.6, 0.41] }); // prettier-ignore
  b.ink([0.55, 0.36, 0.05], K.flat);
  for (const s of s2) b.quad([-0.5, 0.6, s * 0.432], [-1.05, 0.66, s * 0.432], [-1.05, 0.88, s * 0.436], [-0.5, 0.82, s * 0.436], null, [0, 0, s]); // prettier-ignore
  b.ink([0.16, 0.07, 0.03], K.rough);
  for (let i = 0; i < 5; i++) b.box(0.02 - i * 0.075, 0.4, 0, 0.066, 0.018, 0.8);
  b.ink(BODY, K.flat).box(-0.42, 0.42, 0, 0.04, 0.26, 0.8);
  b.quad([-1.12, 0.5, 0.42], [-1.12, 0.5, -0.42], [-1.14, 1.12, -0.42], [-1.14, 1.12, 0.42], null, [-1, 0, 0]);
  b.ink([0.3, 0.015, 0.018], K.vinyl);
  block(b, lod, -0.72, 0.73, 0, 0.5, 0.12, 0.78, 0.04);
  b.put([-1.05, 0.98, 0], [0, 0.14, 0], null, () => block(b, lod, 0, 0, 0, 0.11, 0.42, 0.78, 0.035));
  b.ink([0.6, 0.6, 0.6], K.chrome);
  for (const s of s2) t([[-0.3, 0.66, s * 0.44], [-0.44, 0.96, s * 0.45], [-0.75, 1.03, s * 0.45], [-1.1, 1.06, s * 0.44]], 0.011); // prettier-ignore
  // hood on four hoops
  const n = near ? 14 : 6,
    hoopAt = (x, y, w, h) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * Math.PI, c = Math.cos(a), q = 1 / (Math.abs(c) ** 3.4 + Math.sin(a) ** 3.4) ** (1 / 3.4); return [x, y + Math.sin(a) * q * h, c * q * w]; }), // prettier-ignore
    H = [hoopAt(-0.1, 1.5, 0.5, 0.26), hoopAt(-0.42, 1.46, 0.5, 0.33), hoopAt(-0.78, 1.42, 0.49, 0.35), hoopAt(-1.08, 1.32, 0.47, 0.32), hoopAt(-1.17, 1.08, 0.44, 0.42)]; // prettier-ignore
  b.ink([0.03, 0.09, 0.05], K.vinyl).sheet(H, { out: [-0.6, 1.2, 0] });
  b.sheet(H.map((R_) => R_.map(([x, y, z]) => [x + 0.004, y - 0.012, z * 0.985])), { out: [-0.6, 3.5, 0] }); // prettier-ignore
  b.ink([0.55, 0.55, 0.55], K.chrome);
  for (const P of H.slice(0, 4)) t(P.map(([x, y, z]) => [x, y - 0.014, z * 0.975]), 0.008); // prettier-ignore
  for (const s of s2) for (const x of [-0.1, -0.42, -0.78]) t([[-0.72, 1.03, s * 0.45], [x, x > -0.2 ? 1.5 : 1.45, s * 0.485]], 0.008); // prettier-ignore
  if (near) for (const s of s2) b.put([0, 0, s * 0.47], null, null, () => guard(b, r, R, R + 0.035, 0.3, 2.9, 0.04, lod, BODY, K.flat)); // prettier-ignore
  b.ink([1, 1, 1], K.tail).quad([-1.146, 0.62, 0.3], [-1.146, 0.62, 0.36], [-1.146, 0.68, 0.36], [-1.146, 0.68, 0.3], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  cranks(b, lod, bb[0], bb[1]);
  chain(b, bb[0], bb[1], r, R, 0.052);
}
