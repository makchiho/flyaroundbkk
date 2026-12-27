// What is sold in the aisle: a flat basket with grilled chicken between split bamboo, bags of sticky rice and of sauce. x forward, y up,
// 0 where the hands hold it. Runs in Node.
import { HIGH, SEG } from './rope.js';
import { Shape } from './shape.js';
import { K } from './kinds.js';
const ball = (S, x, y, z, r, flat, n = 8) => {
  const ring = (a) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a) * Math.cos((i / n) * 6.2832), y + r * flat * Math.sin(a), z - r * Math.cos(a) * Math.sin((i / n) * 6.2832)]); // prettier-ignore
  S.loft([ring(-1.3), ring(-0.7), ring(0), ring(0.7), ring(1.3)]);
};
function basket(lod) {
  const S = new Shape(),
    n = lod ? 12 : 22,
    ring = (y, r) =>
      Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 6.2832), y, -r * 1.25 * Math.sin((i / n) * 6.2832)]);
  S.ink(K.boards, 0xc79a55).loft([
    ring(-0.05, 0.02),
    ring(-0.05, 0.17),
    ring(0.02, 0.235),
    ring(0.035, 0.24),
    ring(0.03, 0.222),
    ring(-0.03, 0.165),
    ring(-0.03, 0.01),
  ]);
  S.ink(K.hull, 0x3f7a35).loft([ring(-0.022, 0.18), ring(-0.018, 0.01)]);
  // half chickens, flattened and tied between two sticks, one leaning on the next
  for (let i = 0; i < 5; i++) {
    const z = -0.17 + i * 0.075;
    S.put(0.015, 0.012 + 0.006 * (i & 1), z, 0.25 * Math.sin(i * 2.1), () => {
      S.ink(K.hull, [0xa9561c, 0x94460f, 0xb5651f][i % 3]);
      ball(S, 0.055, 0.025, 0, 0.058, 0.42);
      ball(S, -0.02, 0.022, 0.012, 0.05, 0.42);
      S.ink(K.hull, 0x7c360c);
      ball(S, -0.075, 0.02, -0.014, 0.03, 0.5, 6);
      ball(S, 0.075, 0.034, 0.032, 0.024, 0.5, 6);
      if (lod) return;
      S.ink(K.boards, 0xd9b878).rod([-0.2, 0.048, 0.004], [0.13, 0.05, 0.004], 0.005, { n: 5 });
      S.rod([-0.2, 0.004, 0.004], [0.13, 0.004, 0.004], 0.005, { n: 5 });
    });
  }
  // rice in small clear bags, tied with a red band, and the sauce
  for (let i = 0; i < 6; i++) {
    const x = -0.13 + (i % 3) * 0.055,
      z = 0.17 + Math.floor(i / 3) * 0.05;
    S.ink(K.hull, i === 4 ? 0x8a2a14 : 0xf1ead8);
    ball(S, x, 0.012, z, 0.03, 0.8, 7);
    if (!lod) S.ink(K.hull, 0xd0392b).box(x - 0.008, 0.033, z - 0.008, x + 0.008, 0.041, z + 0.008);
  }
  return S;
}
// a piece of the rope that a boat is held with, and a coil of it as it hangs from the hand or lies round a bollard
const HEMP = 0xc9b487;
const rope = () => new Shape().ink(K.net, HEMP).rod([-SEG / 2, 0, 0], [SEG / 2, 0, 0], 0.016, { n: 5 });
/** of cast iron, y = 0 at its foot */
export function bollard(S = new Shape()) {
  S.ink(K.gear, 0x2c3a44).box(-0.18, 0, -0.18, 0.18, 0.03, 0.18, 'y');
  return S.rod([0, 0, 0], [0, HIGH, 0], 0.09, { n: 9 }).rod([0, HIGH - 0.02, 0], [0, HIGH + 0.05, 0], 0.14, { n: 9, cap: true });
}
function coil() {
  const S = new Shape().ink(K.net, HEMP);
  for (let q = 0; q < 3; q++) S.pipe(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 * Math.PI, r = 0.15 + 0.012 * q; return [Math.cos(a) * r, 0.026 * (q - 1), Math.sin(a) * r]; }), 0.015, 5); // prettier-ignore
  return S;
}
export const SNACKS = {
  basket: { make: basket, half: 0.3, walk: null },
  rope: { make: rope, half: 0.2, walk: null },
  bollard: { make: () => bollard(), half: 0.2, walk: null },
  coil: { make: coil, half: 0.2, walk: null },
};
