// What drives in villages and provincial towns: the walking tractor, unhooked from the plough and put before a cart, with the farmer at the end of
// its long handles; and the bicycle taxi with somebody on its saddle. Local axes and colour keys as in bikes.js.
import { K } from './kinds.js';
import { person, SHIRT, SHIRT2, LEGS2 } from './rider.js';
import { hoop, lens, block } from './bikes.js';
import { samlor } from '../play/garage/shapes.js';
import { farmtruck } from '../play/garage/story.js';
const BODY = [1, 1, 1],
  IRON = [0.05, 0.05, 0.052],
  STEEL = [0.42, 0.42, 0.42],
  WOOD = [0.2, 0.105, 0.045],
  GREY = [0.27, 0.2, 0.135],
  HAT = [0.52, 0.39, 0.17],
  SACK = [0.62, 0.58, 0.47],
  OWN = [0, 0, 1], // a shirt of anybody's; the one with a trade's colours would be a motorbike taxi's vest
  GRASS = [0.07, 0.17, 0.03];
const s2 = [1, -1];
export function etan(b, lod) {
  const near = lod > 1,
    t = (p, r = 0.018, o) => b.tube(p, r, near ? 7 : 4, o),
    // a wheel with its middle z metres to the right
    wheel = (x, z, r, w) => b.put([0, 0, z], null, null, () => hoop(b, x, r, w, lod, 0));
  // ---- the engine on its two wheels ----
  const ax = 1.32;
  for (const s of s2) wheel(ax, s * 0.4, 0.36, 0.17);
  b.ink(IRON, K.flat);
  t([[ax, 0.36, -0.4], [ax, 0.36, 0.4]], 0.035); // prettier-ignore
  block(b, lod, ax - 0.02, 0.5, 0, 0.42, 0.36, 0.26, 0.03); // the gearbox, and the rails that carry the engine
  for (const s of s2) t([[ax - 0.1, 0.52, s * 0.13], [2.02, 0.5, s * 0.13], [2.08, 0.62, s * 0.13]], 0.022); // prettier-ignore
  b.ink(BODY, K.flat);
  block(b, lod, 1.72, 0.7, 0, 0.5, 0.36, 0.36, 0.03);
  block(b, lod, 1.78, 0.95, -0.03, 0.4, 0.15, 0.3, 0.05); // its fuel tank
  block(b, lod, ax - 0.03, 0.76, 0.1, 0.34, 0.24, 0.07, 0.03); // the guard over the belts
  b.ink(IRON, K.flat);
  // flywheel on the right side, water hopper, exhaust pipe that points at the sky
  b.lathe([1.72, 0.7, 0.235], 2, [[0, 0.03], [0.05, 0.035], [0.17, 0.02], [0.2, 0.035], [0.2, -0.035], [0, -0.035]], near ? 22 : 10); // prettier-ignore
  t([[1.55, 0.84, -0.15], [1.52, 0.98, -0.2], [1.52, 1.3, -0.2]], 0.026); // prettier-ignore
  b.ink(STEEL, K.chrome).lathe([1.62, 0.9, 0.06], 1, [[0.06, 0], [0.06, 0.1], [0.075, 0.115], [0, 0.12]], near ? 12 : 6); // prettier-ignore
  lens(b, 2.02, 0.86, 0.065, lod, K.head, 1, 0, 0.015);
  // the handles: a metre and a half, up to the farmer's hands
  b.ink(STEEL, K.flat);
  for (const s of s2)
    t([[ax - 0.12, 0.6, s * 0.12], [0.95, 0.72, s * 0.2], [0.5, 1.0, s * 0.3], [0.24, 1.07, s * 0.31]], 0.019); // prettier-ignore
  t([[0.72, 0.87, -0.25], [0.72, 0.87, 0.25]], 0.014); // prettier-ignore
  b.ink(IRON, K.dark);
  for (const s of s2) t([[0.36, 1.045, s * 0.307], [0.22, 1.075, s * 0.311]], 0.026, { cap: true }); // prettier-ignore
  b.ink(STEEL, K.chrome);
  for (const s of s2) t([[0.42, 0.98, s * 0.3], [0.24, 0.99, s * 0.33]], 0.008); // prettier-ignore
  // ---- the cart ----
  const x0 = -0.12,
    x1 = -2.16,
    xm = (x0 + x1) / 2,
    long = x0 - x1,
    y = 0.68,
    w = 0.64;
  for (const s of s2) wheel(-1.22, s * 0.74, 0.34, 0.17);
  b.ink(IRON, K.flat);
  t([[-1.22, 0.34, -0.74], [-1.22, 0.34, 0.74]], 0.035); // prettier-ignore
  for (const s of s2) t([[ax - 0.2, 0.42, 0], [0.5, 0.44, s * 0.06], [x0, 0.6, s * 0.34], [x1, 0.6, s * 0.34]], 0.03); // prettier-ignore
  b.box(-1.22, 0.36, 0.34, 0.1, 0.26, 0.06).box(-1.22, 0.36, -0.34, 0.1, 0.26, 0.06);
  // planks to stand the feet on, then the bed and its sides of three boards between posts
  b.ink(GREY, K.rough).box(0.36, 0.47, 0, 0.3, 0.03, 0.62);
  if (near) for (let k = 0; k < 7; k++) b.box(xm, y, (k - 3) * 0.183, long, 0.035, 0.17);
  else b.box(xm, y, 0, long, 0.035, 2 * w);
  for (const s of s2) {
    b.ink(WOOD, K.rough);
    for (const x of [x0 - 0.03, xm + 0.3, xm - 0.36, x1 + 0.03]) b.box(x, 0.6, s * (w + 0.03), 0.06, 0.56, 0.045);
    for (let k = 0; k < 3; k++) {
      b.ink(k === 2 ? BODY : k ? GREY : WOOD, k === 2 ? K.flat : K.rough);
      b.box(xm, 0.75 + k * 0.145, s * w, long, 0.115, 0.026);
    }
  }
  b.ink(WOOD, K.rough);
  for (let k = 0; k < 3; k++) b.box(x1, 0.75 + k * 0.145, 0, 0.026, 0.115, 2 * w);
  b.box(x0 - 0.12, 0.86, 0, 0.26, 0.035, 2 * w); // the board he sits on
  b.ink([1, 1, 1], K.tail);
  for (const s of s2) b.quad([x1 - 0.016, 0.62, s * 0.5 - 0.04], [x1 - 0.016, 0.62, s * 0.5 + 0.04], [x1 - 0.016, 0.7, s * 0.5 + 0.04], [x1 - 0.016, 0.7, s * 0.5 - 0.04], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  // ---- who and what is on it ----
  b.only(7, () => person(b, lod, { hip: [x0 - 0.08, 0.98, 0], lean: 0.1, hand: [0.45, 0.1, 0.31], foot: [0.52, -0.44, 0.15], shirt: SHIRT, helmet: false, cap: HAT, long: 1 })); // prettier-ignore
  // the family, home from the field
  b.only(1, () => {
    person(b, lod, { hip: [-1.0, 0.85, 0.3], lean: 0.08, hand: [0.3, 0.05, 0.16], foot: [0.52, -0.08, 0.12], shirt: SHIRT2, legs: LEGS2, helmet: false, cap: HAT, knee: [0.2, 1, 0.3] }); // prettier-ignore
    person(b, lod, { hip: [-1.62, 0.85, -0.28], lean: 0.05, hand: [0.28, 0.06, 0.15], foot: [0.5, -0.08, 0.12], shirt: LEGS2, legs: SHIRT2, helmet: false, look: -0.4, knee: [0.2, 1, 0.3], size: 0.94 }); // prettier-ignore
    b.ink([0.32, 0.17, 0.05], K.rough).lathe([-1.5, 0.72, 0.36], 1, [[0.13, 0], [0.2, 0.2], [0.21, 0.22], [0.17, 0.2], [0, 0.16]], near ? 14 : 7); // prettier-ignore
  });
  loads(b, lod);
}
// what comes off the fields, on a bed from -.4 to -2.12 and 1.24 wide: also under the farm truck's boards
function loads(b, lod) {
  const near = lod > 1;
  // rice in sacks, two layers
  b.only(2, () => {
    b.ink(SACK, K.rough);
    for (let k = 0; k < (lod ? 11 : 0); k++) {
      const up = k > 6,
        i = up ? k - 7 : k,
        x = up ? -0.86 - (i >> 1) * 0.62 : -0.68 - (i >> 1) * 0.42;
      if (!up && i > 6) continue;
      b.put([x, up ? 1.03 : 0.83, (i & 1 ? 1 : -1) * 0.29], [((k * 7) % 5) * 0.05 - 0.1], null, () => b.ball(0, 0, 0, up ? 0.33 : 0.25, 0.14, up ? 0.24 : 0.3, near ? 12 : 7, near ? 7 : 4)); // prettier-ignore
    }
    if (!lod) b.box(-1.25, 0.72, 0, 1.7, 0.42, 1.15, 0.85);
  });
  // cut grass for the buffaloes, heaped over the sides
  b.only(3, () => {
    b.ink(GRASS, K.rough);
    if (!lod) return void b.box(-1.25, 0.72, 0, 1.75, 0.68, 1.2, 0.6);
    const n = near ? 16 : 9,
      m = near ? 12 : 7;
    b.sheet(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, k) => {
      const u = i / n, v = k / m, q = Math.sin(u * Math.PI) ** 0.35 * Math.sin(v * Math.PI) ** 0.45,
        j = Math.sin(i * 12.99 + k * 78.2) * 43758.5, r = j - Math.floor(j) - 0.5;
      return [-0.4 - u * 1.72 + r * 0.05, 0.72 + q * 0.62 + r * 0.09 * q, (v - 0.5) * 1.24 + (v < 0.5 ? -1 : 1) * 0.05 * q + r * 0.04];
    })), { out: [-1.25, 0.4, 0] }); // prettier-ignore
  });
}
/** The samlor of the garage, with the man who pedals it, and now and then somebody on the bench */
export function peddler(b, lod) {
  samlor(b, lod);
  b.only(7, () => person(b, lod, { hip: [0.18, 1.0, 0], lean: 0.17, hand: [0.5, 0.06, 0.29], foot: [0.2, -0.72, 0.1], shirt: SHIRT, helmet: false, cap: HAT })); // prettier-ignore
  b.only(1, () => person(b, lod, { hip: [-0.74, 0.88, 0.05], lean: -0.03, hand: [0.3, 0.02, 0.14], foot: [0.46, -0.42, 0.1], shirt: SHIRT2, legs: LEGS2, helmet: false, look: 0.3 })); // prettier-ignore
}
/** The farm truck as others drive it: a wheel to hold, the farmer behind it, and on the bed the family, sacks of rice, cut grass or nothing */
export function dok(b, lod) {
  const near = lod > 1;
  farmtruck(b, lod);
  b.ink(IRON, K.dark).tube([[0.94, 0.62, 0.3], [0.56, 1.24, 0.3]], 0.02, near ? 8 : 4); // prettier-ignore
  b.put([0.55, 1.26, 0.3], [0, 0.55, 0], null, () => b.lathe([0, 0, 0], 1, [[0.18, -0.012], [0.2, 0], [0.18, 0.012], [0.165, 0], [0.18, -0.012]], near ? 22 : 9)); // prettier-ignore
  b.only(10, () => person(b, lod, { hip: [0.02, 1.04, 0.3], lean: 0.06, hand: [0.5, 0.2, 0.15], foot: [0.62, -0.44, 0.14], shirt: OWN, helmet: false, cap: HAT, long: 1 })); // prettier-ignore
  b.only(1, () => {
    person(b, lod, { hip: [0.0, 1.04, -0.34], lean: -0.04, hand: [0.32, 0.03, 0.14], foot: [0.56, -0.44, 0.1], shirt: [0.4, 0.1, 0.13], legs: [0.05, 0.05, 0.08], helmet: false, look: 0.4 }); // prettier-ignore
    person(b, lod, { hip: [-0.82, 0.96, 0.42], lean: 0.08, hand: [0.3, 0.05, 0.16], foot: [0.52, -0.07, 0.12], shirt: [0.05, 0.13, 0.26], legs: LEGS2, helmet: false, cap: HAT, knee: [0.2, 1, 0.3] }); // prettier-ignore
    person(b, lod, { hip: [-1.66, 0.96, -0.4], lean: 0.05, hand: [0.28, 0.06, 0.15], foot: [0.5, -0.07, 0.12], shirt: [0.5, 0.44, 0.34], legs: LEGS2, helmet: false, look: -0.4, knee: [0.2, 1, 0.3], size: 0.92 }); // prettier-ignore
  });
  b.put([-0.08, 0.03, 0], null, [1.05, 1.15, 1.32], () => loads(b, lod));
}
