// What lies in the back of a pickup while it is being carried. Metres, in the frame of the car: x forwards, y up, z to the right.
// The bed goes from x -2.55 to -0.95, its sides stand at z ±0.7. What is drawn last is lost first: things.load() draws less of it with every knock.
import { dragonJar } from '../../th/jar-landing/jar.js';
import { drum } from '../../th/kit/parts.js';
import { boat } from '../../th/kit/town.js';
import { cabbage } from '../../th/kit/cabbage.js';
import { bowwave } from '../../th/kolae-yard/boat.js';
const { sin, cos, PI, max, min, hypot, sqrt, abs } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
export const FLOOR = 0.72;
/** where the lamps of a squid boat hang, metres from the middle of its water line */
export const SQUID = [-5.3, -3.3, 3.3, 5.3].flatMap((x) =>
  [-3.8, -2.4, -1, 0.4, 1.8].map((z) => [x, Math.abs(x) > 4 ? 3.42 : 3.0, z]),
);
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
// open, with an engine on its long pole; bow to z, y 0 the water
function classboat(g, colour) {
  boat(g, 6.8, { kind: 'paddle', colour, wood: 0x6a4a30 });
  g.ink('metal', 0x5a6064, { age: 0.4 }).box(0, 0.42, -2.75, 0.3, 0.3, 0.44).ink('steel', 0x8a8e90).tube([[0, 0.62, -2.9, 0.026], [0, -0.3, -5.1, 0.02]], 6).tube([[0.02, 0.66, -2.6, 0.016], [0.1, 0.74, -1.5, 0.014]], 5); // prettier-ignore
}
export const LOADS = {
  /** three heaps of it, one over the other, each with as many triangles as the next: a third of them is one heap (find in engine.js) */
  salt(g) {
    const N = 26, M = 7; // prettier-ignore
    for (let k = 0; k < 3; k++) {
      const [a, b, w, h] = [
        [-2.45, -1.7, 0.6, 0.34],
        [-2.5, -1.08, 0.64, 0.42],
        [-2.52, -0.98, 0.67, 0.72],
      ][k];
      const at = (u, v) => { const r = u / M, t = (v / N) * 2 * PI, c = cos(t), s = sin(t), q = 1 / max(abs(c), abs(s)) ** 0.75; return [(a + b) / 2 + ((b - a) / 2) * r * c * q, FLOOR + 0.01 + h * (1 - r) ** 0.85 * (1 + 0.1 * noise(u * 31 + v + k * 7)), w * r * s * q]; }; // prettier-ignore
      g.ink('sand', 0xf3f3ef);
      for (let u = 0; u < M; u++) for (let v = 0; v < N; v++) g.quad(at(u, v), at(u, v + 1), at(u + 1, v + 1), at(u + 1, v), { two: true }); // prettier-ignore
    }
  },
  bowwave, // the last line on the last boat of Sai Buri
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
    for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const a = P[k], b = P[(k + 1) % 10], c = [-1.75 + 0.2 * s, FLOOR + 1.75, 0]; g.ink('lamp', k % 2 ? 0xff7a4a : 0xffd070, { p: 1 }); g.tri([-1.75, a[1], a[2]], [-1.75, b[1], b[2]], c, { two: true }); } // prettier-ignore
    g.ink('bamboo', 0x8a5a2c);
    for (let k = 0; k < 10; k++) g.tube([[-1.75, P[k][1], P[k][2], 0.014], [-1.75, P[(k + 1) % 10][1], P[(k + 1) % 10][2], 0.014]], 5); // prettier-ignore
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) g.ink('cloth', k % 2 ? 0xd8442e : 0xf0e8d0).quad([-1.75, FLOOR + 1.38 + 0.01 * k, s * 0.5], [-1.75, FLOOR + 1.36 + 0.01 * k, s * 0.56], [-1.8 - 0.05 * k, FLOOR + 0.8, s * (0.42 + 0.05 * k)], [-1.8 - 0.05 * k, FLOOR + 0.8, s * (0.38 + 0.05 * k)], { two: true }); // prettier-ignore
  },
  // ---- what stands in fields and lies on rails: metres, the ground at 0 ----
  /** a moon kite, about the knot of its string, its face to +z: two horns of a moon below, wings, a small head; paper cut in vines, laid on both
   *  sides; a bow on its back that hums. 2.4 m from tip to tip */
  moonkite(g) {
    const leaf = (w, y, up, down, n = 14) => { const P = []; for (let i = 0; i <= n; i++) { const u = -1 + (2 * i) / n; P.push([u * w, y + up * (1 - Math.abs(u) ** 1.7) + 0.05 * u * u]); } for (let i = n - 1; i > 0; i--) { const u = -1 + (2 * i) / n; P.push([u * w, y - down * (1 - Math.abs(u) ** 1.5) + 0.05 * u * u]); } return P; }, // prettier-ignore
      // a moon lying on its back: outer circle r about y, the bite q about y + h
      moon = (y, r, q, h, n = 20) => { const P = [], a = Math.asin(Math.max(-1, Math.min(1, (r * r - q * q + h * h) / (2 * h * r)))), b = Math.atan2(r * sin(a) - h, r * cos(a)); for (let i = 0; i <= n; i++) { const t = PI - a + ((PI + 2 * a) * i) / n; P.push([r * cos(t), y + r * sin(t)]); } for (let i = 1; i < n; i++) { const t = b - ((PI + 2 * b) * i) / n; P.push([q * cos(t), y + h + q * sin(t)]); } return P; }, // prettier-ignore
      disc = (x, y, r, n = 10) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]), // prettier-ignore
      flower = (x, y, r, c, e) => { for (let k = 0; k < 6; k++) g.ink('plain', c).plate(disc(x + r * 0.62 * cos(k * 1.047), y + r * 0.62 * sin(k * 1.047), r * 0.36, 8), 0, 0.026); g.ink('gold', 0xe8b83a).plate(disc(x, y, r * 0.34, 8), 0, 0.03); }; // prettier-ignore
    // the paper, one colour laid over the other
    g.ink('plain', 0x14161c).plate(leaf(1.22, 0.36, 0.3, 0.27), 0, 0.008);
    g.ink('plain', 0xb3202a).plate(leaf(1.12, 0.365, 0.26, 0.23), 0, 0.012);
    g.ink('gold', 0xe0ac34).plate(leaf(0.86, 0.36, 0.2, 0.17), 0, 0.016);
    g.ink('plain', 0x17683f).plate(leaf(0.8, 0.36, 0.175, 0.145), 0, 0.02);
    g.ink('plain', 0x14161c).plate(moon(-0.5, 0.64, 0.5, 0.3), 0, 0.008);
    g.ink('plain', 0xb3202a).plate(moon(-0.505, 0.59, 0.52, 0.27), 0, 0.012);
    g.ink('gold', 0xe0ac34).plate(moon(-0.52, 0.53, 0.53, 0.2), 0, 0.016);
    g.ink('plain', 0x17683f).plate(moon(-0.535, 0.495, 0.525, 0.175), 0, 0.02);
    // the body between them, and the head
    const body = [[-0.05, 0.2], [-0.1, 0.02], [-0.07, -0.2], [0, -0.32], [0.07, -0.2], [0.1, 0.02], [0.05, 0.2]], head = [[-0.05, 0.6], [-0.17, 0.72], [-0.12, 0.86], [0, 1.04], [0.12, 0.86], [0.17, 0.72], [0.05, 0.6]]; // prettier-ignore
    for (const P of [body, head]) { const m = P.reduce((s, p) => s + p[1], 0) / P.length; g.ink('plain', 0x14161c).plate(P, 0, 0.008).ink('gold', 0xe0ac34).plate(P.map(([x, y]) => [x * 0.78, m + (y - m) * 0.82]), 0, 0.012).ink('plain', 0xb3202a).plate(P.map(([x, y]) => [x * 0.58, m + (y - m) * 0.66]), 0, 0.016); } // prettier-ignore
    for (const [x, y, r, c] of [[0, 0.38, 0.13, 0xf2e8d2], [0.34, 0.38, 0.1, 0xe86a8a], [-0.34, 0.38, 0.1, 0xe86a8a], [0.6, 0.385, 0.066, 0xf2e8d2], [-0.6, 0.385, 0.066, 0xf2e8d2], [0, -1.0, 0.075, 0xf2e8d2], [0.24, -0.945, 0.062, 0xe86a8a], [-0.24, -0.945, 0.062, 0xe86a8a], [0.42, -0.8, 0.045, 0xf2e8d2], [-0.42, -0.8, 0.045, 0xf2e8d2]]) flower(x, y, r, c); // prettier-ignore
    // its bones, on the back
    g.ink('bamboo', 0xc8a868).tube(
      [
        [0, -1.13, -0.016, 0.009],
        [0, 1.02, -0.016, 0.007],
      ],
      6,
    );
    for (const [y, k] of [[0.36, 0.3], [0.36, -0.27]]) g.tube(Array.from({ length: 9 }, (_, i) => { const u = -1 + i / 4; return [u * 1.2, y + k * (1 - Math.abs(u) ** 1.7) + 0.05 * u * u, -0.014, 0.006]; }), 5); // prettier-ignore
    // the bow that sings, and tassels at the tips of the wings
    g.tube(Array.from({ length: 9 }, (_, i) => { const u = -1 + i / 4; return [u * 0.62, 0.78 - 0.11 * u * u, -0.05 - 0.07 * (1 - u * u), 0.008]; }), 6).ink('rope', 0xe8dcc0).tube([[-0.62, 0.67, -0.05, 0.004], [0.62, 0.67, -0.05, 0.004]], 4); // prettier-ignore
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) g.ink('cloth', k % 2 ? 0xe0ac34 : 0xb3202a).quad([s * 1.2 + 0.014 * (k - 2) - 0.008, 0.41, 0.006 * k], [s * 1.2 + 0.014 * (k - 2) + 0.008, 0.41, 0.006 * k], [s * 1.2 + 0.03 * (k - 2) + 0.008, 0.16, 0.012 * k - 0.01], [s * 1.2 + 0.03 * (k - 2) - 0.008, 0.16, 0.012 * k - 0.01]); // prettier-ignore
  },
  /** what it leans on */
  kitepole(g) {
    g.ink('bamboo', 0xb39a60).tube([[0, -0.15, -1.15, 0.022], [0, 1.95, -0.42, 0.017]], 7, { cap: true }); // prettier-ignore
  },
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
  /** small boats of the lake, for the class of 1986 */
  classboat: (g) => classboat(g, 0x2a6a9a),
  classboat2: (g) => classboat(g, 0xb8412c),
  classboat3: (g) => classboat(g, 0x3a8a58),
  /** a squid boat of the Gulf, bow to z, y 0 the water: booms to both sides with rows of green lamps (SQUID says where they hang) */
  squidboat(g) {
    const l = 15, w = 4.1, hull = 0x1f7a86, line = 0xc8402c, white = 0xe8e2d2; // prettier-ignore
    // t 0 stern .. 1 stem: half as wide as it is there, the rail, the keel
    const half = (t) => (w / 2) * min(1, 0.8 + t * 0.7) * (t > 0.55 ? sqrt(max(0, 1 - ((t - 0.55) / 0.45) ** 2.4)) : 1),
      rail = (t) => 0.95 + 1.5 * max(0, (t - 0.45) / 0.55) ** 2 + 0.12 * (1 - t),
      keel = (t) => -0.75 + 1.5 * max(0, (t - 0.72) / 0.28) ** 2,
      at = (t) => (t - 0.5) * l,
      // the side of the hull, u 0 at the rail .. 1 at the keel
      side =
        (k, a = 0, b = 1) =>
        (u, v) => {
          const q = a + (b - a) * u, y = rail(v) + (keel(v) - rail(v)) * q, x = half(v) * (1 - 0.12 * q) * sqrt(max(0, 1 - q ** 5)); // prettier-ignore
          return [k * x, y, at(v) + (v > 0.7 ? (1 - q) * 0.9 * (v - 0.7) : 0)];
        };
    g.push();
    for (const k of [1, -1]) {
      const both = (c, a, b, o = {}) => g.ink('paint', c, { age: 0.45, ...o }).sheet(k > 0 ? side(k, a, b) : (u, v) => side(k, a, b)(1 - u, v), 5, 22); // prettier-ignore
      both(white, 0, 0.13);
      both(hull, 0.13, 0.5);
      both(line, 0.5, 1);
      g.ink('teak', 0x5a3c26, { age: 0.4 }).tube(Array.from({ length: 17 }, (_, i) => { const [x, y, z] = side(k)(0, i / 16); return [x, y + 0.03, z, 0.075]; }), 6); // prettier-ignore
    }
    // transom, deck, and the stem with a scarf round it
    g.ink('paint', hull, { age: 0.5 }).box(0, -0.6, at(0) + 0.04, w * 0.76, 1.6, 0.1);
    g.ink('teak', 0x7a5a3c, { age: 0.6 }).sheet((u, v) => [(1 - 2 * u) * half(v * 0.96) * 0.96, rail(v * 0.96) - 0.5, at(v * 0.96)], 2, 14); // prettier-ignore
    g.ink('teak', 0x5a3c26, { age: 0.3 }).tube([[0, keel(1) - 0.3, at(1) - 0.3, 0.11], [0, rail(1) - 0.2, at(1) + 0.3, 0.1], [0, rail(1) + 0.75, at(1) + 0.55, 0.07]], 7); // prettier-ignore
    [0xe0457a, 0xf0c030, 0xf4f0e4].forEach((c, i) => g.ink('cloth', c).tube([[0, rail(1) + 0.1 + 0.13 * i, at(1) + 0.36 + 0.04 * i, 0.15], [0, rail(1) + 0.2 + 0.13 * i, at(1) + 0.4 + 0.04 * i, 0.14]], 8)); // prettier-ignore
    // wheelhouse aft, its windows lit
    const z0 = -4.9, z1 = -1.5, y0 = 0.5, y1 = 3.05; // prettier-ignore
    g.ink('paint', white, { age: 0.4 }).box(0, y0, (z0 + z1) / 2, 2.5, y1 - y0, z1 - z0);
    g.ink('paint', hull, { age: 0.4 }).box(0, y1, (z0 + z1) / 2 + 0.15, 3.0, 0.12, z1 - z0 + 0.9, { under: true });
    g.ink('lamp', 0xffc070, { p: 1 });
    for (const x of [-0.78, 0, 0.78]) g.box(x, 1.95, z1 + 0.02, 0.6, 0.62, 0.05);
    for (const k of [1, -1]) for (const z of [-2.2, -3.4]) g.box(k * 1.26, 1.95, z, 0.05, 0.6, 0.8);
    g.ink('plain', 0x1c1c1e, { age: 0.3 });
    for (const k of [1, -1]) for (const t of [0.2, 0.42, 0.62]) { const [x, y, z] = side(k)(0.32, t); g.tube(Array.from({ length: 13 }, (_, i) => [x + k * 0.1, y + 0.3 * sin((i * PI) / 6), z + 0.3 * cos((i * PI) / 6), 0.09]), 6, { caps: false }); } // prettier-ignore
    // mast, booms and their stays
    g.ink('steel', 0x8c9094, { age: 0.5 }).tube([[0, 3.1, -1.9, 0.07], [0, 7.4, -1.9, 0.045]], 7); // prettier-ignore
    for (const k of [1, -1]) {
      for (const z of [-3.6, 1.6]) {
        g.ink('steel', 0x8c9094, { age: 0.5 }).tube([[k * 1.2, 2.7, z, 0.05], [k * 5.4, 3.6, z, 0.035]], 6); // prettier-ignore
        g.ink('rope', 0xb8b0a0).tube([[0, 7.1, -1.9, 0.014], [k * 5.3, 3.6, z, 0.014]], 4); // prettier-ignore
      }
      g.ink('steel', 0x8c9094, { age: 0.5 }).tube([[k * 5.3, 3.62, -4.0, 0.03], [k * 5.3, 3.62, 2.0, 0.03]], 6).tube([[k * 3.3, 3.2, -4.0, 0.03], [k * 3.3, 3.2, 2.0, 0.03]], 6); // prettier-ignore
    }
    for (const [x, y, z] of SQUID) g.at(x, y, z, 0, 1, (g) => g.ink('metal', 0x50565a).round([[0.07, 0.1], [0.06, 0.2], [0, 0.23]], 8)); // prettier-ignore
    // nets, floats and baskets on the foredeck
    for (let i = 0; i < 9; i++) g.ink('cloth', [0x2a7a5a, 0x356a8a, 0x2f6a50][i % 3], { age: 0.4 }).ball(0.9 * (noise(i) - 0.5) * 2, 0.75 + 0.12 * noise(i + 4), 1.1 + 1.9 * noise(i + 8), 0.5, 0.26, 0.45, 9); // prettier-ignore
    for (let i = 0; i < 7; i++) g.ink('plain', i % 2 ? 0xf08a2a : 0xf4f0e4).ball(1.1 * (noise(i + 20) - 0.5) * 2, 1.05, 1.0 + 2.2 * noise(i + 30), 0.15, 0.15, 0.15, 8); // prettier-ignore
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
  /** the pole of an awning, bamboo with an iron fork at the end that holds the cloth up; along z, the hand at 0, the foot ahead */
  pole(g) {
    const at = (z) => 0.012 * Math.sin(z * 1.3);
    g.ink('bamboo', 0xb8924e).tube(Array.from({ length: 13 }, (_, i) => { const z = -0.85 + i * 0.25; return [at(z), 0, z, 0.021 - 0.0004 * i]; }), 10, { cap: true }); // prettier-ignore
    for (let z = -0.7; z < 2.1; z += 0.31) g.ink('bamboo', 0xa07c42).tube([[at(z), 0, z - 0.008, 0.0225], [at(z), 0, z + 0.008, 0.0225]], 10, { cap: true }); // prettier-ignore
    g.ink('iron', 0x6e6c66).tube([[0, 0, 1.98, 0.0195], [0, 0, 2.16, 0.0195]], 10, { cap: true }); // prettier-ignore
    for (const s of [-1, 1]) g.tube([[0, 0, 2.14, 0.007], [s * 0.03, 0, 2.18, 0.007], [s * 0.035, 0, 2.25, 0.006]], 6, { cap: true }); // prettier-ignore
    // ten years of string have left their colours on it, and the train a red rag
    for (const [z, c] of [[1.2, 0x2f7ab8], [1.27, 0xd8d2c0], [1.5, 0x2f7ab8]]) g.ink('rope', c).tube([[at(z), 0, z - 0.03, 0.024], [at(z), 0, z + 0.03, 0.024]], 10, { cap: true }); // prettier-ignore
    g.ink('cloth', 0xc8302a).quad([-0.03, 0, 1.92], [0.03, 0, 1.98], [0.05, -0.3, 1.99], [-0.02, -0.26, 1.9], { two: true });
  },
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
