// The beach of stones: thousands of them in patches that turn and overlap, the wet ones at the edge darker and shining; small towers that visitors
// pile up, driftwood, and the board that asks one to leave them where they are. Towers, wood and board are made up.
import { hash } from '../../land/noise.js';
import { longtail } from '../andaman.js';
import { block, boulder, granite } from '../granite.js';
import { BEACH } from './place.js';
export { place } from './place.js';
const { sin, cos, hypot, PI, max, min } = Math;
const inside = (P, x, z) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; }; // prettier-ignore
const TONES = [0x1b1d20, 0x24272b, 0x2f3236, 0x3c3e40, 0x1e2226, 0x4a4844, 0x2a2623, 0x565450];
// half round one: what lies in the gravel nobody sees, and it was nearly half of the stones near by
const NEAR = [[0.84, -0.6], [1, -0.05], [0.88, 0.5], [0.5, 0.87], [1e-5, 1]], FINE = [[0.86, -0.6], [0.99, 0.24], [0.56, 0.86], [1e-5, 1]]; // prettier-ignore
/** one patch of stones, some 1.7 m across: n of them, no two alike. wet: they mirror the sky */
const patch = (seed, wet) => (g) => {
  const n = g.close ? 42 : g.fine ? 30 : 17;
  for (let i = 0; i < n; i++) {
    const a = 2.39996 * i, r = 0.86 * Math.sqrt((i + 0.5) / n), h = (k) => hash(i, seed, k), s = (0.075 + 0.1 * h(1) ** 1.6) * (n < 20 ? 1.45 : 1), t = h(2) * PI, y = 0.35 * s + 0.05 * h(3); // prettier-ignore
    g.ink(wet ? 'glaze' : 'plain', TONES[(h(4) * TONES.length) | 0], { age: 0.1 });
    g.at(r * cos(a) + 0.05 * h(5), y, r * sin(a) + 0.05 * h(6), (t * 180) / PI, 1, (g) => {
      if (n < 20) {
        // from afar a stone is five faces: a top and four slopes
        const at = (m, y) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * s * m, y, b * s * 0.72 * m]), [low, top] = [at(1.05, -0.06), at(0.55, s * 0.55)]; // prettier-ignore
        for (let i = 0; i < 4; i++) g.quad(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]);
        return void g.quad(...top);
      }
      g.at(0, 0, 0, 0, [s * 1.25, s * 0.52, s * 0.88], (g) => g.round(g.close ? NEAR : FINE, g.close ? 9 : 6, { full: true }));
      // a vein of quartz runs round one in nine
      if (g.close && h(7) < 0.11) g.ink('plain', 0xd6d2c6).tube(Array.from({ length: 13 }, (_, k) => [s * 0.3 * (2 * h(8) - 1), s * 0.525 * sin((k * PI) / 6), s * 0.885 * cos((k * PI) / 6), s * 0.055]), 4, { caps: false }); // prettier-ignore
    });
  }
};
export function build(P) {
  P.skin?.({ main: granite() });
  const y = (x, z) => (P.flat ? 0.8 : P.ground(x, z));
  const sets = [[], [], [], [], [], []]; // three dry, three wet // prettier-ignore
  // the bed they lie in, small dark gravel: a net over the ground that runs into it at its rim, and one walks on it
  const wide = BEACH.map(([a, b]) => [a * 1.16 + 0.4, b * (b > 0 ? 1.34 : 1.04)]), bed = (x, z) => y(x, z) + (inside(wide, x, z) ? 0.09 : -0.35), M = 1.6; // prettier-ignore
  P.part('bed', { near: 260, far: 900, solid: 'floor', cast: false }, (g) => {
    g.ink('plain', 0x1d1f21, { age: 0.3 });
    for (let i = -28; i < 30; i++)
      for (let j = -17; j < 18; j++) {
        const c = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([a, b]) => [a * M, bed(a * M, b * M), b * M]); // prettier-ignore
        if (c.some(([x, , z]) => inside(wide, x, z)) && c.every((v) => v[1] < 3.4)) g.quad(...c);
      }
  });
  let k = 0;
  for (let x = -40; x <= 44; x += 1.42)
    for (let z = -26; z <= 26; z += 1.42) {
      const i = k++, X = x + 0.5 * (hash(i, 1) - 0.5) + (((z / 1.42) | 0) % 2) * 0.7, Z = z + 0.5 * (hash(i, 2) - 0.5); // prettier-ignore
      if (
        !inside(
          BEACH.map(([a, b]) => [a * 1.13 + 0.4, b * (b > 0 ? 1.28 : 1)]),
          X,
          Z,
        )
      )
        continue;
      // lifted a little where it slopes: the ground is drawn in larger facets than these
      const low = y(X, Z) + 0.07, h = low + min(0.05, max(0, y(X - 0.7, Z) + 0.07 - low, y(X, Z - 0.7) + 0.07 - low)); // prettier-ignore
      if (h > 3.2 || h < -0.9) continue;
      const wet = h < 0.55 + 0.25 * (hash(i, 3) - 0.5);
      sets[(wet ? 3 : 0) + ((hash(i, 4) * 3) | 0)].push([X, h - 0.03, Z, hash(i, 5) * 360, 1 + 0.25 * (hash(i, 6) - 0.5)]);
    }
  // (no shadows of these: they lie flat on dark gravel, and it was half of all that a phone drew here)
  sets.forEach((rows, i) => P.copies((i > 2 ? 'wet ' : 'dry ') + (i % 3), { near: 11, close: 4.5, far: 420, solid: false, cast: false }, patch(i, i > 2), rows)); // prettier-ignore
  // larger ones between them, and what fell from the cliff
  const shapes = [boulder(block(4)), boulder(block(9))];
  shapes.forEach((s, j) => P.copies('blocks ' + j, { near: 50, close: 10, far: 400, solid: true }, s, Array.from({ length: 13 }, (_, i) => { const x = -30 + 62 * hash(i, j, 1), z = i % 3 ? -23 + 5 * hash(i, j, 2) : 12 + 9 * hash(i, j, 2); return [x, y(x, z) - 0.2, z, hash(i, j, 3) * 360, 0.45 + 1.1 * hash(i, j, 4) ** 2]; }).filter(([x, h, z]) => h < 2.4 && hypot(x - 2, z - 14) > 9))); // prettier-ignore
  // ---- small towers ----
  const towers = [[-3.2, 1.6], [-4.4, 0.4], [-2.2, -1.2], [-6.1, 2.3], [6.8, -2.4], [8.2, -1.1], [-9, -3.6], [12.4, -5.2], [-13.6, -2], [7.4, -5.8], [-5.2, -3.4]]; // prettier-ignore
  P.part('towers', { near: 60, close: 14, far: 180 }, (g) =>
    towers.forEach(([x, z], i) => {
      let h = y(x, z) + 0.06, r = 0.2 + 0.08 * hash(i, 1); // prettier-ignore
      for (let k = 0; k < 4 + 4 * hash(i, 2); k++) {
        const t = r * 0.42;
        g.ink('plain', TONES[(hash(i, k, 3) * TONES.length) | 0], { age: 0.1 }).at(x + 0.03 * (hash(i, k, 4) - 0.5), h + t, z + 0.03 * (hash(i, k, 5) - 0.5), hash(i, k, 6) * 360, 1, (g) => g.ball(0, 0, 0, r * 1.15, t, r * 0.86, g.close ? 13 : 8)); // prettier-ignore
        h += t * 1.86;
        r = max(0.05, r * (0.72 + 0.2 * hash(i, k, 7)));
      }
    }),
  );
  P.part('wood', { near: 60, close: 14, far: 240 }, (g) => {
    g.ink('bark', 0x9a8d7a, { age: 0.6 }).tube([[-15, y(-15, 3) + 0.2, 3, 0.2], [-12, y(-12, 4) + 0.26, 4, 0.17], [-9.4, y(-9.4, 4.2) + 0.3, 4.2, 0.1], [-8, y(-8, 5) + 0.7, 5, 0.04]], 9, { smooth: 3 }); // prettier-ignore
    g.tube(
      [
        [-11.6, y(-12, 4) + 0.3, 4, 0.08],
        [-11, y(-11, 3) + 1.0, 3.1, 0.03],
      ],
      6,
    );
  });
  P.part('board', { near: 90, close: 14, far: 300 }, (g) =>
    g.at(3.6, y(3.6, -9.5), -9.5, 8, 1, (g) => {
      g.ink('teak', 0x5f4630, { q: 1, age: 0.6 }).both((g) => g.box(1.15, -0.4, 0, 0.13, 2.5, 0.13));
      P.sign(g.push().move(0, 1.4, 0.1), ['หินทุกก้อนมีบ้าน', 'EVERY STONE LIVES HERE'], 2.6, 0.9, { back: 0x34483c, ink: 0xf0e8d2 });
      g.pop();
    }),
  );
  P.copies('long-tail', { near: 60, close: 12, far: 900, solid: true }, longtail, [[-19, 0, 25, 160, 1, 0x2a7ab0]]); // prettier-ignore
  P.sound('surf', 2, 0, 16, { r: 60 });
  P.point({ id: 'stones', name: 'The stones', local: 'หินงาม', x: 3, z: 6, r: 4, kind: 'view', about: { en: 'Wait for a wave to run back, and listen.', th: 'รอให้คลื่นถอย แล้วฟัง' } }); // prettier-ignore
}
