import { boat } from '../kit/town.js';
import { bell, bench, jar, tung } from '../kit/parts.js';
import { buddha } from '../kit/figures.js';
import { offerings } from '../kit/halls.js';
import { square } from '../kit/outline.js';
import { L, TOP, W } from './place.js';
export { place } from './place.js';
const { sin, cos, PI, floor } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const STONE = [0x8a6a52, 0x7c5e4a, 0x96755a, 0x856b58];
export function build(P) {
  P.flood(0xffc890, 0.8, 7);
  // ---- the island: rough stones out of the water, a wall of laterite, a terrace of slabs ----
  P.part('terrace', { near: 200, close: 40, far: 2600 }, (g) => {
    g.ink('laterite', 0x8a6048, { age: 0.75 });
    const wall = (x, z, w, d) => g.box(x, -2.6, z, w, TOP + 2.56, d);
    wall(-W + 0.35, 0, 0.7, 2 * L);
    for (const k of [-1, 1]) wall(0, k * (L - 0.35), 2 * W, 0.7);
    // open towards the town, where one comes up from the boats
    for (const k of [-1, 1]) wall(W - 0.35, k * (L / 2 + 1.1), 0.7, L - 2.2);
    g.ink('laterite', 0x94694f, { age: 0.6 });
    for (let i = 0; i < 6; i++) g.box(W - 0.5 + i * 0.36, -2.4, 0, 0.36, TOP + 2.4 - i * 0.2, 4.4);
  });
  P.part('floor', { near: 160, far: 900, cast: false }, (g) =>
    P.paving(g, [[-W + 0.5, -L + 0.5], [W - 0.4, -L + 0.5], [W - 0.4, L - 0.5], [-W + 0.5, L - 0.5]], { mat: 'slabs', y: TOP }),
  ); // prettier-ignore
  const stones = [];
  for (let i = 0; i < 190; i++) {
    const t = (i / 190) * 4,
      k = floor(t),
      u = (t - k) * 2 - 1,
      out = 0.5 + 1.9 * noise(i + 300) ** 1.4,
      [x, z] = [[u * W, -L - out], [W + out, u * L], [-u * W, L + out], [-W - out, -u * L]][k]; // prettier-ignore
    if (k === 1 && Math.abs(z) < 3.1) continue;
    stones.push([
      x,
      -0.35 - 0.32 * out + 0.4 * noise(i),
      z,
      360 * noise(i + 9),
      0.6 + 0.9 * noise(i + 21),
      STONE[i % 4],
      0.6 + 0.4 * noise(i + 70),
    ]);
  }
  P.copies('stones', { near: 90, close: 22, far: 700 }, (g) => {
    g.ink('sandstone', 0x85705c, { age: 0.8 }).loft([[0.42, -0.4], [0.62, 0.05], [0.5, 0.42], [0.18, 0.6]], [[1, 0.12], [0.55, 0.82], [-0.35, 0.95], [-1, 0.3], [-0.72, -0.72], [0.35, -0.95]]);
  }, stones); // prettier-ignore
  // a low rail of stone posts, a lamp of clay on every one
  const posts = [];
  const row = (x0, z0, x1, z1, n) => { for (let i = 0; i <= n; i++) posts.push([x0 + ((x1 - x0) * i) / n, TOP, z0 + ((z1 - z0) * i) / n, 0]); }; // prettier-ignore
  const [a, b] = [W - 0.45, L - 0.45];
  row(-a, -b, a, -b, 10);
  row(-a, b, a, b, 10);
  row(-a, -b + 2.4, -a, b - 2.4, 6);
  for (const k of [-1, 1]) row(a, k * 2.6, a, k * (b - 2.3), 2);
  P.copies('posts', { near: 70, close: 14, far: 500, solid: true }, (g) => {
    g.ink('sandstone', 0x9a8570, { age: 0.6 }).courses(square(0.19), [[1, 0], [1, 0.62], [1.25, 0.68], [1.25, 0.78], [0.7, 0.86]]);
    g.ink('tile', 0xa8603a).round([[0.05, 0.85], [0.1, 0.89], [0.115, 0.93], [0.1, 0.925]], 12);
    g.ink('lamp', 0xffb450).ball(0, 0.975, 0, 0.026, 0.055, 0.026, 7);
  }, posts); // prettier-ignore
  P.part('rail', { near: 90, far: 500 }, (g) => {
    g.ink('sandstone', 0x927d69, { age: 0.6 });
    for (const k of [-1, 1]) {
      g.box(0, TOP + 0.36, k * b, 2 * a, 0.14, 0.13, { under: true });
      g.box(a, TOP + 0.36, k * (b / 2 + 1.3), 0.13, 0.14, b - 2.6, { under: true });
    }
    g.box(-a, TOP + 0.36, 0, 0.13, 0.14, 2 * b, { under: true });
  });
  for (const [x, z] of [[-W, -L], [W, -L], [-W, L], [W, L], [0, -L], [0, L]]) P.lamp(x * 0.94, TOP + 1.2, z * 0.94, 0.5, 0xffb060); // prettier-ignore

  // ---- the altar under the open sky: three steps of laterite, the image, a canopy of nine tiers behind it ----
  P.part('altar', { near: 140, close: 22, far: 1400 }, (g) =>
    g.at(-2.6, TOP, 0, 90, 1, (g) => {
      g.base(0).ink('laterite', 0x9a6c50, { age: 0.6 });
      g.courses(square(3.1), [[1, 0], [1, 0.34], [0.86, 0.34], [0.86, 0.68], [0.71, 0.68], [0.71, 1.0], [0, 1.0]]); // prettier-ignore
      g.ink('sandstone', 0x9c8672, { age: 0.5 }).courses(square(1.25), [[1, 1], [1.08, 1.06], [1.08, 1.16], [0.9, 1.26], [0.9, 1.5], [1.08, 1.6], [1.08, 1.72], [0, 1.72]]); // prettier-ignore
      g.at(0, 1.72, -0.12, 0, 1, (g) => buddha(g, 1.75, { pose: 'earth', manner: 'lanna', skin: 'stone', robe: 0x8a4a12 }));
      // the canopy
      g.ink('gold').tube([[0, 1, -1.35, 0.05], [0, 6.1, -1.35, 0.035]], 8);
      for (let i = 0; i < 7; i++) {
        const r = 0.98 * 0.8 ** i,
          y = 4.3 + 0.36 * i * 0.94 ** i;
        g.at(0, y, -1.35, 0, 1, (g) => {
          g.ink('gold').round([[r, 0], [r * 1.02, 0.03], [r * 0.9, 0.1], [0.05, 0.24 * 0.92 ** i + 0.05]], 20);
          g.ink('cloth', i % 2 ? 0xe8b83c : 0xf2e8cc).round([[r * 0.99, -0.16], [r, 0.01]], 20, { two: true });
        });
      }
      g.at(0, 0.68, 2.55, 0, 1, (g) => offerings(g, 2.4));
      if (!g.fine) return;
      for (const k of [-1, 1]) g.at(k * 2.65, 0, 2.65, 0, 1, (g) => jar(g, 0.62, 0x5c4032)).at(k * 1.95, 0.68, 1.9, 0, 1, (g) => jar(g, 0.4, 0x3f5a4a));
      // candles on the lowest step, all round
      for (let k = 0; k < 4; k++)
        g.at(0, 0.34, 0, k * 90, 1, (g) => {
          g.solid(false);
          for (let i = 0; i < 17; i++) {
            const x = -2.5 + (5 * i) / 16,
              h = 0.1 + 0.1 * noise(i + k * 20);
            g.ink('plain', 0xf4d890, { glow: 0.5 }).box(x, 0, 2.86, 0.035, h, 0.035).ink('lamp', 0xffb850, { p: 1 }).ball(x, h + 0.035, 2.86, 0.018, 0.042, 0.018, 5);
          }
          g.solid(true);
        });
    }),
  ); // prettier-ignore
  P.lamp(0.8, TOP + 1.6, 0, 0.9, 0xffb868);
  // ---- round about: long banners, a bell to be rung three times, benches, two frangipanis ----
  P.part('banners', { near: 120, far: 700, solid: false }, (g) => {
    for (const [x, z, c] of [[-10.5, -7.6, 0xf0c040], [-10.5, 7.6, 0xe8563a], [8.8, -7.6, 0xe8563a], [8.8, 7.6, 0xf0c040]]) g.at(x, TOP, z, 90, 1, (g) => tung(g, 6.4, 0.5, c)); // prettier-ignore
  });
  P.part('bell', { near: 60, far: 240 }, (g) =>
    g.at(4.6, TOP, -6.6, 0, 1, (g) => {
      g.ink('teak', 0x5a3a24, { age: 0.5 });
      g.both((g) => g.box(0.72, 0, 0, 0.14, 2.25, 0.14)).box(0, 2.12, 0, 1.9, 0.14, 0.16, { under: true });
      g.at(0, 1.1, 0, 0, 1, (g) => bell(g, 0.95));
    }),
  );
  P.part('benches', { near: 40, far: 140 }, (g) => {
    for (const x of [-1.5, 2.2]) g.at(x, TOP, 7.9, 180, 1, (g) => bench(g, 1.9, 'teak', 0x6a4a30));
  });
  P.tree('frangipani', -8.6, -5.4, 4.6, { y: TOP });
  P.tree('frangipani', -8.6, 5.4, 4.2, { y: TOP });
  // ---- on the water: candles in leaves, and the boats of those who are praying ----
  const lights = [];
  for (let i = 0; i < 126; i++) {
    const w = 2.399 * i,
      r = 18 + 21 * noise(i + 500) ** 1.3;
    if (cos(w) > 0.72) continue; // the way of the boats stays open
    lights.push([r * 1.15 * cos(w), 0.02, r * sin(w), 360 * noise(i + 3), 0.8 + 0.5 * noise(i + 5)]);
  }
  P.copies('floating candles', { near: 60, close: 12, far: 900, solid: false, rock: 200 }, (g) => {
    g.ink('leaf', 0x4f7a3a).round([[0.05, -0.02], [0.17, 0], [0.2, 0.06], [0.16, 0.05], [0, 0.05]], g.fine ? 16 : 7);
    g.ink('plain', 0xe89ab0).round([[0.12, 0.05], [0.13, 0.1], [0.06, 0.07]], g.fine ? 12 : 6);
    g.ink('lamp', 0xffb850, { p: 1 }).ball(0, 0.17, 0, 0.03, 0.06, 0.03, 6);
  }, lights); // prettier-ignore
  P.part('moored', { near: 120, far: 700 }, (g) => {
    for (const [x, z, t, c] of [[-4, -12.9, 86, 0x7a5030], [3.5, 13.1, 94, 0x6a4a34]]) g.at(x, 0, z, t, 1, (g) => boat(g, 5.6, { kind: 'paddle', wood: c })); // prettier-ignore
  });
  // on either side: the steps of the altar begin at x 0.5, and nobody stands on those
  P.crowd(3, -4.3, 4, 1.4, { y: TOP, turn: 270, hours: [6, 21] });
  P.crowd(3, 4.5, 3, 1.4, { y: TOP, turn: 270, hours: [6, 21] });
  P.point({
    id: 'image', name: 'Luang Pho Sila', local: 'หลวงพ่อศิลา', x: 0.6, z: 0, r: 4, kind: 'shrine',
    about: {
      en: 'An image of sandstone, some five hundred years old. It lay on the bottom of the lake for decades and was brought up again; since then the temple under the water has had visitors once more.',
      th: 'พระพุทธรูปหินทรายอายุราวห้าร้อยปี จมอยู่ก้นกว๊านหลายสิบปีก่อนอัญเชิญขึ้นมา วัดใต้น้ำจึงมีคนมากราบไหว้อีกครั้ง',
    },
  }); // prettier-ignore
}
