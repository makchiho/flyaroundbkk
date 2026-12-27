// The dancer has the mats in the middle, the players sit in the west, the bench behind, and those who watch in the south (+z).
import { drum } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
export function build(P) {
  P.part('mats', { near: 50, close: 14, far: 200, solid: 'floor', cast: false }, (g) => {
    g.ink('mud', 0x9a8468, { age: 0.4 }).flat([[-8, -7], [8, -7], [8, 10], [-8, 10]], 0.03); // prettier-ignore
    for (let i = 0; i < 4; i++)
      g.ink('carpet', i % 2 ? 0xc0964e : 0xb0523a, { p: 0.4 }).box(-3 + i * 2, 0.03, -2.4, 1.96, 0.025, 6);
    for (let i = 0; i < 5; i++) g.ink('bamboo', i % 2 ? 0xc8b078 : 0xb8a068).box(-5.4 + i * 2.7, 0.03, 5.4, 2.5, 0.02, 4.4);
  });
  P.part('roof', { near: 90, close: 20, far: 420 }, (g) => {
    g.ink('teak', 0x6e543c, { age: 0.6 });
    for (const x of [-4.6, 0, 4.6]) for (const [z, h] of [[-6, 3.1], [0.9, 3.5]]) if (x || z < 0) g.tube([[x, 0, z, 0.09], [x, h, z, 0.075]], 9); // prettier-ignore
    for (const [z, y] of [
      [-6, 3.1],
      [0.9, 3.5],
    ])
      g.box(0, y, z, 9.8, 0.13, 0.12);
    g.ink('thatch').quad([-5.3, 3.1, 1.7], [0, 4.9, 1.7], [0, 4.9, -6.8], [-5.3, 3.0, -6.8], { two: true }).quad([0, 4.9, 1.7], [5.3, 3.1, 1.7], [5.3, 3.0, -6.8], [0, 4.9, -6.8], { two: true }); // prettier-ignore
    // a cloth behind in the colours of the beads
    const C = [0xc8342c, 0xe8b82c, 0x2c7a5a, 0xf0e8d8, 0x24508a];
    for (let i = 0; i < 18; i++) g.ink('cloth', C[i % 5]).quad([-4.5 + i * 0.5, 0.3, -5.9 + 0.07 * (i % 2)], [-4 + i * 0.5, 0.3, -5.9 + 0.07 * ((i + 1) % 2)], [-4 + i * 0.5, 3.1, -5.95], [-4.5 + i * 0.5, 3.1, -5.95], { two: true }); // prettier-ignore
    // a fringe along the front edge
    for (let i = 0; i < 36; i++) g.ink('cloth', C[(i * 2) % 5]).tri([-4.6 + i * 0.256, 3.5, 0.98], [-4.35 + i * 0.256, 3.5, 0.98], [-4.47 + i * 0.256, 3.12, 1], { two: true }); // prettier-ignore
    // the bench on which a Nora sits between two dances
    g.ink('teak', 0x8a5a34).box(0, 0.05, -4.7, 1.7, 0.42, 0.55, { under: true });
    g.ink('kanok', 0xd8a02c, { p: 0.3 }).box(0, 0.47, -4.7, 1.84, 0.06, 0.66);
  });
  P.part('music', { near: 45, close: 12, far: 120 }, (g) => {
    g.push().move(-3.9, 0.06, -3.4).turn(70);
    drum(g, 0.62);
    g.pop(); // prettier-ignore
    // two hand drums, a pair of gongs in their box
    for (const z of [-2.2, -1.6]) { g.push().move(-3.7, 0.07, z); g.ink('teak', 0x7a4a2c).round([[0.09, 0], [0.07, 0.16], [0.13, 0.3], [0.15, 0.42]], 16); g.ink('cloth', 0xe8dcc0).round([[0.15, 0.42], [0, 0.43]], 16); g.pop(); } // prettier-ignore
    g.ink('teak', 0x6e4a30).box(-3.8, 0.06, -0.5, 0.45, 0.26, 0.9);
    for (const z of [-0.72, -0.28]) g.ink('bronze', 0xb88a3a).push().move(-3.8, 0.33, z).round([[0.17, 0], [0.18, 0.05], [0.09, 0.07], [0.05, 0.12], [0, 0.13]], 18).pop(); // prettier-ignore
  });
  const bulbs = [];
  for (const [a, b] of [[[-4.6, 3.5, 1], [-8, 3.4, 9.6]], [[4.6, 3.5, 1], [8, 3.4, 9.6]], [[-4.6, 3.5, 1], [4.6, 3.5, 1]]]) for (let i = 0; i < 13; i++) { const t = i / 12; bulbs.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, 0, 1, i % 3 ? 0xffd890 : 0xff9a60]); } // prettier-ignore
  P.copies('bulbs', { near: 120, far: 300, cast: false }, (g) => g.ink('lamp', COPY).round([[0, -0.07], [0.04, -0.02], [0.03, 0.04], [0, 0.06]], 6), bulbs); // prettier-ignore
  P.part('poles', { near: 60, far: 200 }, (g) => { g.ink('bamboo', 0xb09a5a); for (const x of [-8, 8]) g.tube([[x, 0, 9.6, 0.05], [x, 3.5, 9.6, 0.035]], 7); }); // prettier-ignore
  P.lamp(0, 3, -1.2, 1.5, 0xffc880, { spark: false });
  P.lamp(-2.6, 2.7, -3.6, 0.8, 0xffb060, { spark: false });
  P.lamp(0, 3, 6, 0.7, 0xffc880, { spark: false });
  // the players, and those who came early
  P.seat([[-4.5, 0.07, -3.4, 90], [-4.35, 0.07, -2.2, 90], [-4.35, 0.07, -1.5, 90], [-4.5, 0.07, -0.5, 90]], { snap: false, hours: [16, 24] }); // prettier-ignore
  P.crowd(-4, 6, 8, 1.7, { turn: 180, hours: [16, 24] });
  P.crowd(4.2, 6.2, 8, 1.7, { turn: 180, hours: [16, 24] });
  P.point({ id: 'mat', name: 'At the edge of the mat', local: 'หน้าโรงโนรา', x: 0, z: 1.8, r: 3, kind: 'view', about: 'Half human, half bird: the oldest dance of the south.' }); // prettier-ignore
}
