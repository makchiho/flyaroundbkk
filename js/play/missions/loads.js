// What lies in the back of a pickup while it is being carried. Metres, in the frame of the car: x forwards, y up, z to the right.
// The bed goes from x -2.55 to -0.95, its sides stand at z ±0.7. What is drawn last is lost first: things.load() draws less of it with every knock.
import { dragonJar } from '../../th/jar-landing/jar.js';
import { drum } from '../../th/kit/parts.js';
import { cabbage } from '../../th/kit/cabbage.js';
const { sin, cos, PI, max, hypot } = Math;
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
      g.push().move(x, y, z);
      cabbage(g, 0.13 + 0.02 * noise(i + 9), i);
      g.pop();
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
  // ---- what stands in fields and lies on rails: metres, the ground at 0 ----
  /** a rocket of the rain festival, about its middle: the pipe wound with paper, small pipes round it, a tail of bamboo */
  bangfai(g) {
    const R = 0.13;
    g.ink('bamboo', 0xb89a58).tube([[0, -5.4, 0.02, 0.018], [0.01, -2, 0.02, 0.028], [0, 1.5, 0.02, 0.036], [0, 5.0, 0.02, 0.03]], 8); // prettier-ignore
    for (let i = 0; i < 6; i++) g.push().move(0.005, -4.2 + i * 1.0, 0.02).round([[0.03, 0], [0.043, 0.02], [0.043, 0.06], [0.03, 0.08]], 8).pop(); // prettier-ignore
    g.push().move(0, 1.7, -R - 0.02);
    g.ink('plain', 0x2456a8).round([[R * 0.72, 0], [R, 0.05], [R, 3.1], [R * 1.12, 3.14], [R * 1.12, 3.2], [R * 0.9, 3.42], [R * 0.5, 3.72], [0.02, 3.95], [0, 3.95]], 24); // prettier-ignore
    // paper cut into patterns, wound round in bands
    [[0.16, 0.22, 0xe8b83a], [0.5, 0.08, 0xd83a2c], [0.62, 0.3, 0xf4ecd8], [0.96, 0.08, 0xd83a2c], [1.3, 0.12, 0xe8b83a], [1.72, 0.34, 0xd83a2c], [2.1, 0.07, 0xe8b83a], [2.42, 0.3, 0xf4ecd8], [2.78, 0.2, 0xe8b83a]].forEach(([y, h, c]) =>
      g.ink(c === 0xe8b83a ? 'gold' : 'cloth', c).push().move(0, y, 0).round([[R + 0.004, 0], [R + 0.008, 0.01], [R + 0.008, h - 0.01], [R + 0.004, h]], 24).pop()); // prettier-ignore
    for (let k = 0; k < 12; k++) g.push().turn(k * 30).ink('cloth', k % 2 ? 0xd83a2c : 0x2a8a4a).quad([-0.03, 0.66, R + 0.012], [0.03, 0.66, R + 0.012], [0.0, 0.9, R + 0.012], [0.0, 0.9, R + 0.012]).pop(); // prettier-ignore
    for (let k = 0; k < 7; k++) g.push().turn(k * 51 + 20).move(0, 0.95, R + 0.045).ink('plain', k % 2 ? 0xf0ece0 : 0xd8402c).round([[0, 0], [0.032, 0], [0.032, 1.2], [0.01, 1.32], [0, 1.32]], 10).pop(); // prettier-ignore
    // streamers of paper at its foot
    for (let k = 0; k < 9; k++) { const a = k * 0.7; g.ink('cloth', [0xe8b83a, 0xd83a2c, 0xf4ecd8][k % 3]).quad([R * cos(a), 0.06, R * sin(a)], [R * cos(a + 0.3), 0.06, R * sin(a + 0.3)], [1.6 * R * cos(a + 0.4), -0.65 - 0.2 * noise(k), 1.6 * R * sin(a + 0.4)], [1.6 * R * cos(a + 0.2), -0.6 - 0.2 * noise(k), 1.6 * R * sin(a + 0.2)], { two: true }); } // prettier-ignore
    g.pop();
  },
  /** the tower it hangs on, a step behind it; strings of flags down to the ground */
  tower(g) {
    const top = 12.6, Z = 0.95, w = (y) => 0.95 - 0.045 * y; // prettier-ignore
    g.push().move(0, 0, Z + 0.1);
    const pole = (a, b, r) => g.tube([[...a, r], [...b, r * 0.85]], 7, { cap: true }); // prettier-ignore
    g.ink('bamboo', 0xb39a60);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pole([sx * w(0), -0.3, sz * w(0) * 0.8], [sx * w(top), top + 0.5 * noise(sx + 2 * sz + 4), sz * w(top) * 0.8], 0.055); // prettier-ignore
    for (let k = 0, y = 0.7; y < top; y += 1.15, k++) {
      const a = w(y) + 0.12, b = a * 0.8, n = w(y + 1.15), s = k % 2 ? 1 : -1; // prettier-ignore
      g.ink('bamboo', k % 3 ? 0xa88e54 : 0xbfa76c);
      for (const q of [-1, 1]) (pole([-a, y, q * b * 0.92], [a, y + 0.03, q * b * 0.92], 0.034), pole([q * a * 0.92, y + 0.09, -b], [q * a * 0.92, y + 0.07, b], 0.034)); // prettier-ignore
      if (y + 1.15 < top) for (const q of [-1, 1]) pole([-s * w(y), y, q * w(y) * 0.8], [s * n, y + 1.15, q * n * 0.8], 0.026); // prettier-ignore
      // the rungs one climbs up by
      g.ink('rope', 0xc8b88c);
      for (const q of [-1, 1]) g.push().move(q * w(y), y, -w(y) * 0.76).round([[0.075, -0.05], [0.082, 0], [0.075, 0.07]], 8).pop(); // prettier-ignore
    }
    // the rail the rocket slides along, and the pegs that hold it
    g.ink('bamboo', 0x8f7a48);
    for (const x of [-0.17, 0.17]) pole([x, 1.4, -w(0) * 0.8 + 0.02], [x, top + 0.3, -w(0) * 0.8 + 0.02], 0.03); // prettier-ignore
    // flags on strings, down to four pegs in the field
    [
      [-7, -4],
      [7.5, -3.4],
      [-5.5, 6.5],
      [6, 7],
    ].forEach(([x, z], j) => {
      g.ink('rope', 0xe8e0cc).tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x * t, top * (1 - t) - 1.3 * 4 * t * (1 - t) * 0.5, z * t, 0.008]; }), 4); // prettier-ignore
      for (let i = 1; i < 19; i++) {
        const t = i / 19.5, y = top * (1 - t) - 2.6 * t * (1 - t), l = hypot(x, z), u = [(x / l) * 0.17, (z / l) * 0.17], f = 0.08 * sin(i * 2.1 + j); // prettier-ignore
        g.ink('cloth', [0xd83a2c, 0xf0c030, 0x2a62b8, 0xf4f0e4, 0x2a8a4a][(i + j) % 5]).quad([x * t - u[0], y + 0.17, z * t - u[1]], [x * t + u[0], y - 0.17, z * t + u[1]], [x * t + f, y - 0.52, z * t - f], [x * t + f, y - 0.52, z * t - f], { two: true }); // prettier-ignore
      }
    });
    g.pop();
  },
  /** the hand lamp of a railwayman, green side to the front (z): hangs from its ring at 0, 0, 0 */
  signal(g) {
    const tin = 0x3a3f3c;
    g.push().move(0, -0.36, 0);
    g.ink('metal', tin, { age: 0.5 }).round([[0.075, 0], [0.085, 0.02], [0.085, 0.19], [0.06, 0.225], [0.045, 0.23], [0.05, 0.27], [0.02, 0.285], [0, 0.285]], 18); // prettier-ignore
    g.tube([[-0.085, 0.15, 0, 0.005], [-0.09, 0.3, 0, 0.005], [-0.03, 0.36, 0, 0.007], [0.03, 0.36, 0, 0.007], [0.09, 0.3, 0, 0.005], [0.085, 0.15, 0, 0.005]], 6); // prettier-ignore
    for (const [turn, c] of [
      [0, 0x35ff8a],
      [180, 0x35ff8a],
      [90, 0xff4030],
    ])
      g.at(0, 0.11, 0, turn, 1, (g) => {
        // prettier-ignore
        g.push().tilt(90);
        g.ink('metal', 0x8c7a44, { age: 0.3 }).round(
          [
            [0.062, 0.06],
            [0.066, 0.105],
            [0.055, 0.108],
          ],
          18,
        );
        g.ink('lamp', c, { p: 1 }).round(
          [
            [0.055, 0.1],
            [0.035, 0.114],
            [0, 0.12],
          ],
          18,
        );
        g.pop();
      });
    g.pop();
  },
  /** a branch the storm has torn off, along x, as long as a car is wide twice over */
  branch(g) {
    const bark = 0x5a4634, limb = (a, b, r, q) => g.ink('teak', bark, { age: 0.5 }).tube([[...a, r], [(a[0] + b[0]) / 2 + 0.05, (a[1] + b[1]) / 2 + 0.07, (a[2] + b[2]) / 2 - 0.04, r * 0.8], [...b, q]], 8, { cap: true }); // prettier-ignore
    limb([-1.7, 0.12, 0], [0.3, 0.2, 0.06], 0.1, 0.075);
    limb([0.3, 0.2, 0.06], [2.0, 0.42, -0.15], 0.075, 0.03);
    const twigs = [[-0.5, 0.17, 0.02, 0.4, 0.75, 0.9], [0.1, 0.2, 0.05, 0.9, 0.3, -1.0], [0.6, 0.24, 0.02, 1.4, 1.0, 0.6], [1.0, 0.29, -0.03, 1.7, 0.2, 0.9], [1.3, 0.32, -0.06, 2.3, 0.8, -0.7]]; // prettier-ignore
    twigs.forEach(([x, y, z, a, b, c], i) => {
      limb([x, y, z], [a, b, c], 0.035, 0.012);
      for (let k = 0; k < 46; k++) {
        const t = 0.35 + 0.75 * noise(k + i * 60), p = [x + (a - x) * t, y + (b - y) * t, z + (c - z) * t], h = noise(k * 3 + i) * 2 * PI, l = 0.1 + 0.07 * noise(k + 7), e = 0.3 * (noise(k + 90) - 0.5); // prettier-ignore
        const d = [cos(h), e * 1.4 - 0.15, sin(h)], o = [p[0] + d[0] * 0.06, max(0.03, p[1] + 0.25 * (noise(k + 33) - 0.4)), p[2] + d[2] * 0.06]; // prettier-ignore
        g.ink('leaf', [0x4c7434, 0x5f8a3e, 0x3f6630][k % 3]).quad(o, [o[0] + d[0] * l - d[2] * 0.045, o[1] + d[1] * l * 0.6 + 0.02, o[2] + d[2] * l + d[0] * 0.045], [o[0] + d[0] * l * 2, o[1] + d[1] * l, o[2] + d[2] * l * 2], [o[0] + d[0] * l + d[2] * 0.045, o[1] + d[1] * l * 0.6 + 0.02, o[2] + d[2] * l - d[0] * 0.045], { two: true }); // prettier-ignore
      }
    });
  },
};
