import { growing, cabbage, GREEN } from '../kit/cabbage.js';
import { COPY } from '../kit/mats.js';
import { spot } from './place.js';
export { place } from './place.js';
const { sin, cos, PI, floor } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const [ROW, STEP, FIRST, LAST, HALF] = [1.2, 0.68, 17.5, 82, 38];
export function build(P) {
  // the beds: low ridges along the slope, green from afar
  P.part('beds', { near: 260, close: 40, far: 1200, cast: false }, (g) => {
    const len = g.fine ? 4 : 9.5;
    for (let v = FIRST, r = 0; v < LAST; v += ROW * (g.fine ? 1 : 2), r++)
      for (let u = -HALF; u < HALF - 0.1; u += len) {
        const p = (a, b, up) => { const [x, z] = spot(a, b); return [x, P.ground(x, z) + up, z]; }, // prettier-ignore
          w = g.fine ? 0.34 : 0.75;
        g.ink(g.close ? 'mud' : 'leaf', g.close ? 0x7a5236 : noise(r * 3 + floor(u / 19)) < 0.3 ? 0x7f9a5c : 0x6f9a5a, {
          age: 0.2,
        });
        g.quad(p(u, v - w, 0.02), p(u, v, 0.1), p(u + len, v, 0.1), p(u + len, v - w, 0.02), { two: true });
        g.quad(p(u, v, 0.1), p(u, v + w, 0.02), p(u + len, v + w, 0.02), p(u + len, v, 0.1), { two: true });
      }
  });
  const rows = [];
  for (let v = FIRST, r = 0; v < LAST; v += ROW, r++)
    for (let u = -HALF, k = 0; u < HALF; u += STEP, k++) {
      const n = noise(r * 211 + k);
      // the first rows by the yard are cut already
      if (n < 0.05 || (r < 5 && u > -26 + r * 5 && u < 22 - r * 3)) continue;
      const [x, z] = spot(u + 0.1 * (n - 0.5), v);
      rows.push([
        x,
        P.ground(x, z) + 0.06,
        z,
        n * 360,
        0.85 + 0.35 * noise(k * 7 + r),
        [0x9cc48a, 0x8ab87c, 0xa8cc8c, 0x7fae78][floor(n * 97) % 4],
      ]);
    }
  P.copies('cabbages', { near: 60, close: 11, far: 130, cast: false }, (g) => growing(g, COPY), rows);
  // what was cut this morning: a heap, and baskets for the shoulder
  P.part('cut', { near: 60, close: 18, far: 200, solid: true }, (g) => {
    let i = 0;
    for (let k = 0; k < 4; k++)
      for (let a = 0; a < 6.28; a += 0.27 / (1.15 - k * 0.27))
        for (let d = 1.15 - k * 0.27; d > 0.05; d -= 0.27) {
          if (k < 3 && d < 0.75 - k * 0.27) break;
          if (noise(++i) < 0.12) continue;
          g.push().move(-4.4 + d * cos(a + k), 0.12 + k * 0.21, 1.6 + d * sin(a + k)); // prettier-ignore
          cabbage(g, 0.13 + 0.015 * noise(i), i);
          g.pop();
        }
    for (const [x, z] of [
      [-2.6, 3.4],
      [-1.9, 4.2],
      [3.4, 3.6],
    ]) {
      g.push().move(x, 0, z);
      g.ink('bamboo', 0xb8945a).round([[0.24, 0], [0.33, 0.42], [0.345, 0.44], [0.31, 0.43], [0.2, 0.2]], 18); // prettier-ignore
      for (let k = 0; k < 6; k++) { g.push().move(0.17 * cos(k * 1.25) * (k ? 1 : 0), 0.45 + (k ? 0 : 0.1), 0.17 * sin(k * 1.25) * (k ? 1 : 0)); cabbage(g, 0.12, k + 3); g.pop(); } // prettier-ignore
      g.pop();
    }
  });
  // the hut: four posts, a thatched slope, a bench of split bamboo, and the box the drone came in
  P.part('hut', { near: 90, close: 20, far: 500, solid: true }, (g) => {
    g.push().move(4.6, 0, -2.6).turn(-38);
    g.ink('teak', 0x7a6248, { age: 0.6 });
    for (const x of [-1.7, 1.7]) for (const [z, h] of [[-1.2, 2.05], [1.2, 2.6]]) g.tube([[x, 0, z, 0.06], [x, h, z, 0.05]], 7); // prettier-ignore
    g.ink('thatch').quad([-2.2, 2.62, 1.75], [2.2, 2.62, 1.75], [2.2, 1.98, -1.7], [-2.2, 1.98, -1.7], { two: true }).quad([-2.2, 2.74, 1.75], [2.2, 2.74, 1.75], [2.2, 2.1, -1.7], [-2.2, 2.1, -1.7], { two: true }); // prettier-ignore
    g.quad([-2.2, 2.6, 1.75], [2.2, 2.6, 1.75], [2.2, 2.74, 1.75], [-2.2, 2.74, 1.75], { two: true });
    g.ink('bamboo', 0xc0a468).box(0, 0.4, -0.6, 3, 0.06, 0.9);
    for (const x of [-1.3, 1.3]) for (const z of [-0.95, -0.25]) g.box(x, 0, z, 0.08, 0.4, 0.08); // prettier-ignore
    if (g.fine) {
      g.ink('metal', 0x5c6a72).box(1.1, 0.46, -0.6, 0.5, 0.24, 0.36, { under: true });
      g.ink('enamel', 0x3f78a8).push().move(0.45, 0.46, -0.7).round([[0.07, 0], [0.085, 0.16], [0.04, 0.22], [0.05, 0.24], [0, 0.26]], 14).pop(); // prettier-ignore
      g.ink('bamboo', 0xd0b070).push().move(-1.72, 1.7, 1.28).tilt(80).round([[0.26, 0], [0.1, 0.05], [0.08, 0.12], [0, 0.14]], 16).pop(); // prettier-ignore
    }
    g.pop();
  });
  // the grandson's drone, over the first rows
  P.moves(
    'drone',
    { at: [1.5, 3, 12], far: 160 },
    (g) => {
      g.ink('enamel', 0xe8e8e4).box(0, 0, 0, 0.42, 0.16, 0.34);
      g.ink('enamel', 0x3f78a8).box(0, -0.2, 0, 0.3, 0.2, 0.26);
      g.ink('metal', 0x2c3034);
      for (const a of [45, 135, 225, 315]) {
        const [x, z] = [0.62 * cos((a * PI) / 180), 0.62 * sin((a * PI) / 180)];
        g.tube([[0, 0.1, 0, 0.022], [x, 0.12, z, 0.018]], 6).push().move(x, 0.1, z).round([[0.035, 0], [0.035, 0.09], [0, 0.1]], 10).round([[0.3, 0.1], [0.3, 0.103], [0, 0.104]], 20).pop(); // prettier-ignore
      }
      for (const s of [-1, 1]) g.tube([[-0.3, -0.34, s * 0.24, 0.014], [0.3, -0.34, s * 0.24, 0.014]], 5).tube([[0, 0, s * 0.14, 0.014], [0, -0.34, s * 0.24, 0.014]], 5); // prettier-ignore
    },
    (o, t) => {
      const k = (t % 60) / 60, u = 16 * sin(k * 2 * PI), [x, z] = spot(u, 22); // prettier-ignore
      o.position.set(x, P.ground(x, z) + 3.1 + 0.08 * sin(t * 1.7), z);
      o.rotation.set(0.06 * sin(t), 0.7, -0.1 * cos(k * 2 * PI));
    },
  );
  const [gx, gz] = [4.6 + 0.35, -2.6 - 0.45];
  P.seat([[gx, 0.46, gz, -38]], { snap: false, hours: [5, 19] });
  for (const [u, v] of [[-19, 31], [14, 40], [22, 25]]) P.crowd(...spot(u, v), 2, 1.4, { turn: 20, snap: false, hours: [5.5, 17] }); // prettier-ignore
  P.point({ id: 'rows', name: 'Above the rows', local: 'หัวไร่กะหล่ำ', x: 0, z: 0, r: 4, kind: 'view', about: 'Row after row down into the fog. Somebody planted every single one by hand.' }); // prettier-ignore
}
