// What lies in the back of a pickup while it is being carried. Metres, in the frame of the car: x forwards, y up, z to the right.
// The bed goes from x -2.55 to -0.95, its sides stand at z ±0.7. What is drawn last is lost first: things.load() draws less of it with every knock.
import { dragonJar } from '../../th/jar-landing/jar.js';
import { drum } from '../../th/kit/parts.js';
const { sin, cos, PI } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
export const FLOOR = 0.72;
const [BACK, FRONT, SIDE] = [-2.5, -1.0, 0.66];
// round things in a heap: rows from below, each a little smaller
function heap(r, layers, f) {
  let i = 0;
  for (let k = 0; k < layers; k++)
    for (let x = BACK + r * (1 + k); x < FRONT - r * (0.6 + k * 0.8); x += r * 1.86)
      for (let z = -SIDE + r * (1 + k * 0.9); z < SIDE - r * (0.7 + k * 0.9); z += r * 1.86) f(x + 0.3 * r * (noise(++i) - 0.5), FLOOR + r * (0.95 + k * 1.5), z + 0.3 * r * (noise(i + 50) - 0.5), i); // prettier-ignore
}
// a rope from side to side over what stands there
const rope = (g, x, y) => g.ink('rope', 0xb89a62).tube([[x, 1.1, -0.8, 0.012], [x + 0.02, y, -0.4, 0.012], [x, y + 0.02, 0, 0.012], [x + 0.02, y, 0.4, 0.012], [x, 1.1, 0.8, 0.012]], 5); // prettier-ignore
export const LOADS = {
  cabbage(g) {
    heap(0.135, 5, (x, y, z, i) => {
      const r = 0.13 + 0.02 * noise(i + 9);
      g.ink('leaf', [0xa9c97a, 0xb9d48e, 0x97bd6a][i % 3]).ball(x, y, z, r, r * 0.88, r, 11);
      // the outer leaves stand off
      for (let k = 0; k < 3; k++) { const a = i * 2.4 + k * 2.1, c = cos(a), s = sin(a), q = r * 1.13; g.ink('leaf', 0x7fa855).quad([x + q * c - r * 0.6 * s, y - r * 0.5, z + q * s + r * 0.6 * c], [x + q * c + r * 0.6 * s, y - r * 0.5, z + q * s - r * 0.6 * c], [x + q * c + r * 0.42 * s, y + r * 0.45, z + q * s - r * 0.42 * c], [x + q * c - r * 0.42 * s, y + r * 0.45, z + q * s + r * 0.42 * c], { two: true }); } // prettier-ignore
    });
  },
  durian(g) {
    heap(0.17, 3, (x, y, z, i) => {
      const r = 0.15;
      g.push()
        .move(x, y, z)
        .turn(i * 57);
      g.ink('bark', [0x8a9a3e, 0x9aa548, 0x7c8c38][i % 3]).ball(0, 0, 0, r * 0.95, r * 0.95, r * 1.2, 10);
      for (let k = 0; k < 34; k++) { const v = 1 - (2 * (k + 0.5)) / 34, a = k * 2.4, w = Math.sqrt(1 - v * v), n = [w * cos(a), v, w * sin(a)], p = (d, u, t) => [n[0] * d + u * -sin(a) + t * -v * cos(a), n[1] * d + t * w, (n[2] * d + u * cos(a) + t * -v * sin(a)) * 1.2]; g.tri(p(r * 0.9, -0.022, -0.013), p(r * 1.22, 0, 0), p(r * 0.9, 0.022, -0.013), { two: true }).tri(p(r * 0.9, 0.022, -0.013), p(r * 1.22, 0, 0), p(r * 0.9, 0, 0.025), { two: true }).tri(p(r * 0.9, 0, 0.025), p(r * 1.22, 0, 0), p(r * 0.9, -0.022, -0.013), { two: true }); } // prettier-ignore
      g.ink('bark', 0x6a5a34).tube([[0, 0, r * 1.05, 0.016], [0.01, 0.02, r * 1.6, 0.013]], 6).pop(); // prettier-ignore
    });
  },
  dimsum(g) {
    let i = 0;
    for (let k = 0; k < 8; k++)
      for (let x = -2.32; x < -1; x += 0.4)
        for (let z = -0.42; z < 0.5; z += 0.42) {
          if (k > 4 && noise(++i) < 0.45) continue;
          g.push().move(x, FLOOR + k * 0.115, z).turn(i * 40).ink('bamboo', k % 2 ? 0xc8a468 : 0xd4b47c).round([[0.18, 0], [0.19, 0.08], [0.196, 0.084], [0.196, 0.1], [0.12, 0.114], [0, 0.118]], 16).pop(); // prettier-ignore
        }
    for (const x of [-2.1, -1.35]) rope(g, x, FLOOR + 0.97);
  },
  jar(g) {
    // the one jar, eleven years late, bedded in straw and tied to all four corners
    g.ink('thatch', 0xc8a860).box(-1.75, FLOOR - 0.02, 0, 1.5, 0.16, 1.3);
    g.push()
      .move(-1.75, FLOOR + 0.1, 0)
      .turn(-70);
    dragonJar(g, 1.12);
    g.pop();
    g.ink('rope', 0xb89a62);
    for (const x of [-2.5, -1]) for (const z of [-0.74, 0.74]) g.tube([[x, 1.08, z, 0.013], [-1.75 + Math.sign(x + 1.75) * 0.24, FLOOR + 1.02, z * 0.32, 0.013]], 5); // prettier-ignore
    g.tube(
      Array.from({ length: 17 }, (_, k) => [-1.75 + 0.34 * cos((k * PI) / 8), FLOOR + 1.02, 0.34 * sin((k * PI) / 8), 0.015]),
      6,
    );
  },
  drum(g) {
    g.ink('teak', 0x7a5a3a);
    for (const x of [-2.1, -1.4]) g.box(x, FLOOR, 0, 0.12, 0.1, 1.2);
    g.push()
      .move(-1.75, FLOOR + 0.02, 0)
      .turn(90);
    drum(g, 0.92);
    g.pop();
    for (const x of [-2.12, -1.38]) rope(g, x, FLOOR + 1.52);
  },
  sap(g) {
    for (let x = -2.28; x < -1; x += 0.42)
      for (let z = -0.42; z < 0.5; z += 0.42) {
        g.push().move(x, FLOOR, z);
        g.ink('steel', 0xb4babc).round([[0.17, 0], [0.18, 0.02], [0.18, 0.36], [0.12, 0.43], [0.11, 0.5], [0.135, 0.51]], 18); // prettier-ignore
        g.ink('steel', 0x9aa2a6)
          .round(
            [
              [0.13, 0.5],
              [0.13, 0.55],
              [0, 0.57],
            ],
            16,
          )
          .pop();
        g.ink('steel', 0x8a9296).tube(
          [
            [x - 0.13, FLOOR + 0.44, z, 0.009],
            [x - 0.17, FLOOR + 0.52, z, 0.009],
          ],
          5,
        );
      }
    rope(g, -2.08, FLOOR + 0.6);
  },
  tea(g) {
    // flat baskets of leaves on sacks
    for (const [x, z] of [[-2.15, -0.33], [-2.15, 0.33], [-1.4, -0.33], [-1.4, 0.33]]) g.ink('cloth', 0xd8ccb0).ball(x, FLOOR + 0.16, z, 0.37, 0.19, 0.33, 14); // prettier-ignore
    for (const [x, y, z, s] of [[-2.1, 0.32, -0.3, 1], [-2.1, 0.33, 0.33, 0.95], [-1.42, 0.32, -0.31, 0.95], [-1.42, 0.32, 0.32, 1], [-1.75, 0.55, 0, 1.05]]) { g.push().move(x, FLOOR + y, z).size(s); g.ink('bamboo', 0xb89a5c).round([[0.24, 0], [0.33, 0.15], [0.345, 0.17], [0.32, 0.165]], 22); g.ink('leaf', 0x4e7a34).round([[0.32, 0.14], [0.22, 0.23], [0, 0.28]], 18); for (let k = 0; k < 46; k++) { const a = k * 2.4, r = 0.3 * Math.sqrt(k / 46), y0 = 0.28 - r * r * 1.5; g.ink('leaf', k % 3 ? 0x6a9a44 : 0x86b456).quad([r * cos(a) - 0.03, y0, r * sin(a)], [r * cos(a), y0 + 0.03, r * sin(a) - 0.014], [r * cos(a) + 0.045, y0 + 0.02, r * sin(a)], [r * cos(a), y0 + 0.01, r * sin(a) + 0.014], { two: true }); } g.pop(); } // prettier-ignore
  },
  star(g) {
    // a star of cloth on bamboo, taller than the cab, with a lamp in it
    g.ink('bamboo', 0xb09a5a).tube([[-1.75, FLOOR, 0, 0.03], [-1.75, FLOOR + 1.0, 0, 0.026]], 7); // prettier-ignore
    for (const s of [-1, 1]) g.tube([[-1.75, FLOOR + 0.75, 0, 0.016], [-1.75 + 0.3 * s, FLOOR, 0.5 * s, 0.018]], 6); // prettier-ignore
    const P = Array.from({ length: 10 }, (_, k) => { const a = (k * PI) / 5, r = k % 2 ? 0.34 : 0.84; return [0, FLOOR + 1.75 + r * cos(a), r * sin(a)]; }); // prettier-ignore
    for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const a = P[k], b = P[(k + 1) % 10], c = [-1.75 + 0.2 * s, FLOOR + 1.75, 0]; g.ink('lamp', k % 2 ? 0xff7a4a : 0xffd070); g.tri([-1.75, a[1], a[2]], [-1.75, b[1], b[2]], c, { two: true }); } // prettier-ignore
    g.ink('bamboo', 0x8a5a2c);
    for (let k = 0; k < 10; k++) g.tube([[-1.75, P[k][1], P[k][2], 0.014], [-1.75, P[(k + 1) % 10][1], P[(k + 1) % 10][2], 0.014]], 5); // prettier-ignore
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) g.ink('cloth', k % 2 ? 0xd8442e : 0xf0e8d0).quad([-1.75, FLOOR + 1.38 + 0.01 * k, s * 0.5], [-1.75, FLOOR + 1.36 + 0.01 * k, s * 0.56], [-1.8 - 0.05 * k, FLOOR + 0.8, s * (0.42 + 0.05 * k)], [-1.8 - 0.05 * k, FLOOR + 0.8, s * (0.38 + 0.05 * k)], { two: true }); // prettier-ignore
  },
};
