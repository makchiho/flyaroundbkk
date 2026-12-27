// The road and the valley lie in the north (-z), the shed along the south, its open side towards the road.
import { cabbage, GREEN } from '../kit/cabbage.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos, sqrt } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
export function build(P) {
  P.part('shed', { near: 110, close: 22, far: 600, solid: true }, (g) => {
    g.ink('steel', 0x8c9290, { age: 0.5 });
    for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const [z, h] of [[2.6, 3.5], [8.6, 2.8]]) g.box(x, 0, z, 0.12, h, 0.12); // prettier-ignore
    g.box(0, 3.42, 2.6, 15.4, 0.14, 0.1).box(0, 2.74, 8.6, 15.4, 0.14, 0.1);
    g.ink('iron', 0x8fa0a0, { age: 0.6 }).quad([-8.2, 3.68, 1.7], [8.2, 3.68, 1.7], [8.2, 2.86, 9.3], [-8.2, 2.86, 9.3], {
      two: true,
    });
    // the back wall of boards
    g.ink('teak', 0x8a7458, { age: 0.7 });
    for (let i = 0; i < 30; i++) g.box(-7.4 + i * 0.51, 0, 8.7, 0.47, 2.5 + 0.12 * noise(i), 0.035);
    g.ink('concrete', 0xa09a90).box(0, 0, 5.6, 15.6, 0.06, 6.4);
    P.sign(g.push().move(0, 3.05, 2.5).turn(180), ['รับซื้อกะหล่ำ · ชั่งตรง ใจตรง', 'CABBAGES · HONEST SCALE, HONEST HEART'], 6.4, 0.72, { back: 0x2c6a3c, ink: 0xf6f2e0, thick: 0.03 }); // prettier-ignore
    g.pop();
  });
  // the scale: an iron plate and a tall round dial
  P.part('scale', { near: 60, close: 14, far: 180, solid: true }, (g) => {
    g.push().move(2.9, 0, -0.4);
    g.ink('metal', 0x3a6a4c, { age: 0.4 }).box(0, 0, 0, 1.15, 0.16, 0.95).box(0.5, 0.16, 0.42, 0.14, 1.15, 0.12);
    g.ink('steel', 0xa8aeae).box(0, 0.16, 0, 1.05, 0.02, 0.85);
    g.push().move(0.5, 1.52, 0.42).turn(180);
    g.ink('enamel', 0x3a6a4c).push().tilt(90).round([[0.3, -0.07], [0.32, -0.05], [0.32, 0.05], [0.29, 0.06]], 26).pop(); // prettier-ignore
    g.ink('enamel', 0xf4f0e4)
      .push()
      .tilt(90)
      .move(0, 0.052, 0)
      .round(
        [
          [0.285, 0],
          [0, 0.004],
        ],
        26,
      )
      .pop();
    if (g.fine) for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.283; g.ink('enamel', 0x24282a).beam([0.24 * sin(a), 0.24 * cos(a), 0.062], [0.27 * sin(a), 0.27 * cos(a), 0.062], 0.008, 0.004); } // prettier-ignore
    g.ink('enamel', 0xc0301c).beam([-0.05, -0.03, 0.068], [0.2, 0.12, 0.068], 0.014, 0.005);
    g.pop();
    for (let i = 0; i < 14; i++) { const k = i < 9 ? 0 : i < 13 ? 1 : 2; g.push().move(-0.3 + [i % 3, (i - 9) % 2 + 0.5, 1][k] * 0.27, 0.3 + k * 0.2, -0.28 + [(i / 3) | 0, (((i - 9) / 2) | 0) + 0.5, 1][k] * 0.27); cabbage(g, 0.135, i); g.pop(); } // prettier-ignore
    g.pop();
  });
  // the heap under the roof
  const heap = [];
  for (let k = 0, i = 0; k < 7; k++)
    for (let x = -2.6 + k * 0.3; x < 2.6 - k * 0.3; x += 0.27)
      for (let z = -1.35 + k * 0.19; z < 1.35 - k * 0.19; z += 0.27) {
        // only what one can see of it
        const edge = x < -2.2 + k * 0.3 || x > 2.2 - k * 0.3 || z < -0.95 + k * 0.19 || z > 0.95 - k * 0.19 || k > 5;
        if (!edge) continue;
        heap.push([-4.2 + x + 0.1 * noise(++i), 0.18 + k * 0.205, 5.4 + z + 0.1 * noise(i + 70), noise(i) * 360, 0.9 + 0.25 * noise(i + 9), GREEN[i % 3]]); // prettier-ignore
      }
  P.copies('heap', { near: 45, close: 9, far: 160, cast: false }, (g) => { g.push(); if (g.close) cabbage(g, 0.13, 1, COPY); else g.ink('leaf', COPY).ball(0, 0, 0, 0.13, 0.115, 0.13, 6); g.pop(); }, heap); // prettier-ignore
  P.part('core', { near: 40, far: 160, solid: true }, (g) =>
    g
      .ink('leaf', 0x6f9450)
      .box(-4.2, 0, 5.4, 4.5, 0.42, 1.9)
      .box(-4.2, 0.42, 5.4, 3.5, 0.42, 1.2)
      .box(-4.2, 0.84, 5.4, 2.7, 0.36, 0.7),
  );
  // baskets of plastic, full, in stacks
  const bins = [];
  for (let i = 0; i < 13; i++) for (let k = 0; k < 2 + ((noise(i) * 4) | 0); k++) bins.push([1.6 + (i % 7) * 0.86, 0.06 + k * 0.36, i < 7 ? 7.6 : 6.9, noise(i + k) * 5 - 2, 1, [0x3f78a8, 0xc8442c, 0x3a8a5a, 0xd8a02c][(i + k) % 4]]); // prettier-ignore
  P.copies('bins', { near: 50, close: 10, far: 180, solid: true }, (g) => {
    g.ink('enamel', COPY).box(0, 0, 0, 0.72, 0.03, 0.5);
    for (const s of [-1, 1]) for (let y = 0.04; y < 0.32; y += g.close ? 0.075 : 0.14) g.box(0, y, s * 0.245, 0.74, g.close ? 0.05 : 0.11, 0.02).box(s * 0.36, y, 0, 0.02, g.close ? 0.05 : 0.11, 0.5); // prettier-ignore
    if (g.fine) for (let i = 0; i < 6; i++) { g.push().move(-0.23 + (i % 3) * 0.23, 0.24, i < 3 ? -0.115 : 0.115); cabbage(g, 0.115, i); g.pop(); } // prettier-ignore
  }, bins); // prettier-ignore
  // leaves on the ground, where they are trimmed
  P.part('leaves', { near: 26, close: 12, far: 40, cast: false }, (g) => {
    for (let i = 0; i < 70; i++) { const a = i * 2.4, d = 0.5 + 2.6 * sqrt(noise(i)), x = -1.4 + d * cos(a), z = 3.6 + d * 0.6 * sin(a), c = 0.09 * cos(i), s = 0.09 * sin(i); g.ink('leaf', i % 3 ? 0x8ab05c : 0xb4c884).quad([x - c, 0.075, z - s], [x + s, 0.1, z - c], [x + c, 0.08, z + s], [x - s, 0.095, z + c], { two: true }); } // prettier-ignore
    // the one he came for
    g.push().move(-2.56, 0.11, -3.25);
    cabbage(g, 0.13, 4);
    g.pop();
  });
  P.seat([[-2.2, 0.3, 3.5, 200], [-0.9, 0.3, 3.9, 170], [0.4, 0.3, 3.7, 160]], { snap: false, hours: [5, 19] }); // prettier-ignore
  P.part('stools', { near: 30, close: 10, far: 60 }, (g) => { for (const [x, z] of [[-2.2, 3.5], [-0.9, 3.9], [0.4, 3.7]]) g.ink('teak', 0x8a6a44).box(x, 0.06, z, 0.34, 0.22, 0.26, { under: true }); }); // prettier-ignore
  P.lamp(0, 2.9, 4.5, 0.5, 0xffe0b0, { spark: false });
  P.point({ id: 'scale', name: 'At the scale', local: 'หน้าตาชั่ง', x: 0, z: -0.6, r: 4, kind: 'shop', about: 'Twelve kilos to the basket, a joke with every ton.' }); // prettier-ignore
}
