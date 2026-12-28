import { shed } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { STEP, WAY } from './way.js';
export { place } from './place.js';
const { atan2, PI, round } = Math;
const noise = (i) => (((Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
/** s metres along the way, off metres to the right of it: x, y, z and its bearing */
const beside = (s, off) => {
  const [x, z, y, u, v] = WAY[Math.min(WAY.length - 1, round(s / STEP))];
  return [x - v * off, y, z + u * off, (atan2(u, v) * 180) / PI];
};
const LONG = (WAY.length - 1) * STEP;
export function build(P) {
  const down = (x, z) => P.ground(x, z);
  // ---- the way: a post with a hurricane lamp at every bend, stones along the edge, two ruts full of rain ----
  const lamps = [];
  for (let s = 6, k = 1; s < LONG - 8; s += 17, k = -k) {
    const [x, , z, w] = beside(s, 2.2 * k);
    lamps.push([x, down(x, z), z, w + (k > 0 ? 180 : 0)]);
  }
  P.copies('lamp posts', { near: 60, close: 14, far: 320 }, (g) => {
    g.ink('teak', 0x5a4632, { age: 0.8 }).box(0, -0.4, 0, 0.11, 2.35, 0.11);
    g.ink('teak', 0x5a4632, { age: 0.8 }).beam([0, 1.82, 0], [0, 1.9, 0.42], 0.05, 0.05);
    g.at(0, 1.42, 0.4, 0, 1, (g) => {
      g.ink('metal', 0x7a2f22, { age: 0.5 }).round([[0.085, 0], [0.09, 0.05], [0.05, 0.075], [0.05, 0.09]], 12);
      g.ink('lamp', 0xffc26a).round([[0.045, 0.09], [0.07, 0.15], [0.045, 0.23]], 12);
      g.ink('metal', 0x7a2f22, { age: 0.5 }).round([[0.085, 0.235], [0.03, 0.285], [0.03, 0.31], [0, 0.32]], 12);
      if (g.fine) for (const k of [-1, 1]) g.tube([[k * 0.095, 0.03, 0, 0.007], [k * 0.105, 0.2, 0, 0.007], [k * 0.05, 0.36, 0, 0.007], [0, 0.42, 0, 0.007]], 5);
    });
  }, lamps); // prettier-ignore
  for (const [x, y, z] of lamps) P.lamp(x, y + 1.6, z, 0.55, 0xffb45c);
  const stones = [];
  for (let s = 3, i = 0; s < LONG - 4; s += 1.7 + 2.6 * noise(i), i++) {
    const k = noise(i + 40) < 0.5 ? -1 : 1,
      [x, , z] = beside(s, k * (1.75 + 0.5 * noise(i + 80)));
    stones.push([x, down(x, z) - 0.04, z, 360 * noise(i + 9), 0.5 + 0.9 * noise(i + 21), [0x7d7a72, 0x8b877c, 0x6c6a63][i % 3]]);
  }
  P.copies('stones', { near: 40, close: 10, far: 90, solid: false }, (g) => {
    g.ink('sandstone', 0x7d7a72, { age: 0.7 }).loft([[0.2, 0], [0.24, 0.09], [0.15, 0.2], [0.03, 0.24]], [[1, 0.1], [0.55, 0.8], [-0.3, 0.95], [-1, 0.25], [-0.7, -0.75], [0.4, -0.9]]);
  }, stones); // prettier-ignore

  // ---- the terrace: the watchman's hut, open to the rails, a bench, his tools ----
  P.part('hut', { near: 140, close: 26, far: 600 }, (g) =>
    g.at(0.5, 0, -3.4, 0, 1, (g) => {
      g.push().turn(90);
      shed(g, 3, 4.4, { h: 2.35, colour: 0x8a4a36, age: 0.75, posts: 2.2 });
      g.pop();
      g.ink('teak', 0x6b5138, { age: 0.75 });
      g.box(0, 0, -1.2, 4, 2.3, 0.07).box(1.98, 0, -0.35, 0.07, 2.3, 1.7).box(-1.98, 0, -0.35, 0.07, 1.05, 1.7);
      g.ink('concrete', 0x8f8a7c, { age: 0.8 }).box(0, -0.3, 0, 4.6, 0.36, 3.2);
      if (!g.fine) return;
      g.at(0.7, 0.06, -0.85, 0, 1, (g) => bench(g, 2, 'teak', 0x7a5a3c));
      // red and green flag rolled up in a bracket, a shovel and a bar against the wall, a clock that has stopped, a kettle
      for (const [x, c] of [[-1.5, 0xb03028], [-1.3, 0x2f7a48]]) g.ink('teak', 0x8a6a44).tube([[x, 0.9, -1.1, 0.014], [x, 2, -1.12, 0.014]], 6).ink('cloth', c).tube([[x, 1.35, -1.1, 0.02], [x, 1.62, -1.11, 0.04], [x, 1.96, -1.12, 0.018]], 8);
      g.ink('metal', 0x54585a, { age: 0.8 }).beam([1.8, 0.06, -0.3], [1.88, 1.7, -0.6], 0.035, 0.035);
      g.ink('teak', 0x8a6a44).beam([1.78, 0.5, 0.1], [1.88, 1.6, -0.1], 0.03, 0.03).ink('metal', 0x54585a, { age: 0.7 }).beam([1.75, 0.08, 0.17], [1.78, 0.5, 0.1], 0.2, 0.02);
      g.at(0.2, 1.82, -1.14, 0, 1, (g) => {
        g.push().tilt(90);
        g.ink('teak', 0x4e3826).round([[0.19, 0], [0.19, 0.05], [0.16, 0.06]], 20).ink('plain', 0xe9e2cc).round([[0.16, 0.05], [0, 0.05]], 20);
        g.pop();
        g.ink('metal', 0x222222).beam([0, 0, 0.055], [0.05, 0.08, 0.055], 0.012, 0.006).beam([0, 0, 0.055], [-0.02, 0.13, 0.055], 0.008, 0.006);
      });
      g.ink('metal', 0x8a8f8c, { age: 0.5 }).at(-0.1, 0.51, -0.85, 0, 1, (g) => g.round([[0.08, 0], [0.1, 0.05], [0.09, 0.13], [0.03, 0.16], [0.012, 0.19], [0, 0.19]], 14));
      g.ink('metal', 0x7a2f22).box(0, 2.18, 0.1, 0.02, 0.2, 0.02).ink('lamp', 0xffc26a).ball(0, 2.05, 0.1, 0.07, 0.1, 0.07, 10);
    }),
  ); // prettier-ignore
  P.lamp(0.5, 2, -3.2, 0.9, 0xffb45c);
  // spare sleepers and a coil of old wire, where they were put down a long time ago
  P.part('sleepers', { near: 60, far: 220 }, (g) => {
    g.ink('teak', 0x54422f, { age: 0.9 });
    for (let k = 0, i = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++, i++) g.at(5.2 + 0.05 * noise(i), k * 0.15, 3.2 + (j + k / 2) * 0.27, 4 * (noise(i + 5) - 0.5), 1, (g) => g.box(0, 0, 0, 2, 0.145, 0.22)); // prettier-ignore
  });
  // boards: one at the end of the road, one by the rails
  const board = (id, x, z, turn, w, h, text, back, ink) =>
    P.part(id, { near: 90, far: 260 }, (g) =>
      g.at(x, down(x, z), z, turn, 1, (g) => {
        g.ink('concrete', 0xb8b2a2, { age: 0.7 });
        for (const k of [-1, 1]) g.box(k * (w / 2 - 0.14), -0.4, -0.06, 0.12, 2.5, 0.1);
        g.at(0, 1.35, 0.01, 0, 1, (g) => P.sign(g, text, w, h, { back, ink, frame: ink }));
      }),
    );
  const [bx, , bz, bw] = beside(13, -3.1);
  board('board road', bx, bz, bw + 180, 2.3, 0.72, ['ปากอุโมงค์ เดินขึ้น 260 ม.', 'TUNNEL MOUTH · 260 M'], 0x2f4a3a, 0xf4eeda);
  board('board rails', -7, 5.4, -52, 2.7, 0.86, ['อุโมงค์ขุนตาน 1,352 ม.', 'KHUN TAN TUNNEL · OPENED 1918'], 0xf2ecd8, 0x1f2a30);
  P.tree('bamboo', 9.5, -6.5, 8);
  P.tree('banana', 7.6, 7.6, 3.4);
  P.tree('jungle2', -4, -11.5, 15);
}
