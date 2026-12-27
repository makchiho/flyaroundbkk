// Fourteen small tables under strips of cloth: white paper, a lamp, scales, stones in heaps. At the end of the lane a wooden terrace over the river.
import { bench, pot } from '../kit/parts.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const N = 7,
  STEP = 3.1,
  X = 3.1, // of the tables, off the middle of the lane
  Z = (i) => 18 - i * STEP,
  CLOTH = [0xe4572e, 0xf0b828, 0x2f8a8a, 0xf4efe2, 0xc8325a, 0x3f7a4a, 0x2f62a8],
  GEM = [0xc81838, 0x1a4ac0, 0x18a060, 0xf0b820, 0x9a30b0, 0xf07030, 0x30b8d8],
  DECK = 0.56,
  HOURS = [8, 17];
const TABLES = [-1, 1].flatMap((s) =>
  Array.from({ length: N }, (_, i) => ({ s, i, x: s * X, z: Z(i), k: i * 2 + (s > 0 ? 1 : 0) })),
);
// the last on the left is that of Hia Thien, who is in the story: nobody else sits there
const HIS = (t) => t.s < 0 && t.i === N - 1;

export function build(P) {
  // tables: legs, white cloth, a lamp on a bent arm, scales, paper packets and stones
  TABLES.forEach((t) =>
    P.part(`table ${t.k}`, { near: 55, close: 11, far: 160 }, (g) =>
      g.at(t.x, 0, t.z, t.s * -90, 1, (g) => {
        g.ink('metal', 0x8a8f94);
        for (const a of [-0.72, 0.72]) for (const b of [-0.32, 0.32]) g.box(a, 0, b, 0.035, 0.72, 0.035);
        g.ink('cloth', 0xf6f3ea).box(0, 0.72, 0, 1.6, 0.03, 0.78, { under: true });
        if (!g.level) return;
        g.quad([-0.8, 0.46, 0.392], [0.8, 0.46, 0.392], [0.8, 0.74, 0.392], [-0.8, 0.74, 0.392]);
        g.solid(false);
        // the lamp: gems are bought by daylight and looked at by this
        const L = t.k % 2 ? 0.58 : -0.58;
        if (!HIS(t)) {
          g.ink('metal', [0x1f5a4a, 0x8a1f1a, 0x20242c][t.k % 3]).at(L, 0.75, -0.2, 0, 1, (g) => g.round([[0.09, 0], [0.09, 0.03], [0, 0.03]], 10)); // prettier-ignore
          g.tube([[L, 0.78, -0.2, 0.011], [L, 1.12, -0.28, 0.011], [L * 0.75, 1.22, -0.02, 0.011]], 5); // prettier-ignore
          g.at(L * 0.72, 1.1, 0.0, 0, 1, (g) =>
            g.round(
              [
                [0.1, 0],
                [0.05, 0.12],
                [0, 0.13],
              ],
              12,
            ),
          );
          g.ink('lamp', 0xfff4dc, { p: 1 }).ball(L * 0.72, 1.11, 0, 0.045, 0.035, 0.045, 7);
        }
        // scales: a brass beam with two pans
        g.push().move(-L * 0.8, 0.75, -0.12);
        g.ink('bronze', 0xc8a04a)
          .box(0, 0, 0, 0.16, 0.03, 0.1)
          .box(0, 0.03, 0, 0.014, 0.24, 0.014)
          .box(0, 0.25, 0, 0.26, 0.012, 0.012);
        for (const s of [-1, 1]) {
          if (g.fine) for (const q of [-1, 1]) g.tube([[s * 0.13, 0.25, 0, 0.002], [s * 0.13 + q * 0.045, 0.1, 0, 0.002]], 3); // prettier-ignore
          g.at(s * 0.13, 0.09, 0, 0, 1, (g) =>
            g.round(
              [
                [0.02, 0],
                [0.055, 0.014],
              ],
              12,
            ),
          );
        }
        g.pop();
        // folded papers with stones on them
        for (let i = 0; i < 6; i++) {
          const x = -0.36 + (i % 3) * 0.3,
            z = 0.06 + 0.2 * ((i / 3) | 0),
            c = GEM[(t.k * 3 + i) % 7],
            a = 12 * sin(t.k * 5 + i * 7);
          g.at(x, 0.752, z, a, 1, (g) => {
            g.ink('plain', i % 2 ? 0xdfe8f0 : 0xffffff).box(0, 0, 0, 0.19, 0.004, 0.13);
            if (!g.fine) return g.ink('glaze', c).ball(0, 0.008, 0, 0.055, 0.012, 0.04, 6);
            for (let j = 0; j < 16; j++) {
              const r = 0.052 * Math.sqrt((j + 0.5) / 16),
                b = j * 2.4,
                q = 0.0075 + 0.003 * sin(j * 5 + i);
              // cut stones: a point below, a flat table above
              g.ink('glaze', c, { seed: j }).at(r * cos(b) * 1.3, 0.004, r * sin(b), j * 40, 1, (g) => g.round([[q * 0.3, 0], [q, q * 0.8], [q * 0.6, q * 1.4], [0, q * 1.4]], 6)); // prettier-ignore
            }
          });
        }
        g.solid(true);
      }),
    ),
  );
  // a plastic stool on either side
  const stool = (g, c) => {
    g.ink('plain', c).box(0, 0.4, 0, 0.32, 0.04, 0.32, { under: true });
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.beam([a * 0.16, 0, b * 0.16], [a * 0.12, 0.42, b * 0.12], 0.04);
  };
  const own = TABLES.map((t) => [t.x + t.s * 0.85, 0, t.z]),
    guest = TABLES.filter((t) => !HIS(t)).map((t) => [t.x - t.s * 0.85, 0, t.z + 0.2]);
  P.copies('stools', { near: 40, far: 120 }, (g) => stool(g, 0xc8322c), own);
  P.copies('stools of the buyers', { near: 40, far: 120 }, (g) => stool(g, 0x2f62a8), guest);
  P.seat(TABLES.filter((t) => !HIS(t)).map((t) => [t.x + t.s * 0.85, 0.44, t.z, t.s * -90]), { hours: HOURS }); // prettier-ignore
  P.seat(TABLES.filter((t) => !HIS(t) && t.k % 3).map((t) => [t.x - t.s * 0.85, 0.44, t.z + 0.2, t.s * 90]), { hours: [8.6, 16.4] }); // prettier-ignore
  P.crowd(0, 8, 7, 7, { hours: HOURS });

  // strips of cloth over the tables, each its own colour, on bamboo
  P.part('awnings', { near: 90, far: 320, solid: false }, (g) => {
    for (const s of [-1, 1])
      for (let i = 0; i < N; i++) {
        const z = Z(i),
          c = CLOTH[(i * 3 + (s > 0 ? 2 : 0)) % 7];
        g.ink('cloth', c, { p: 0.08 }).sheet(
          (u, v) => {
            const a = s > 0 ? u : 1 - u;
            return [
              s * (1.35 + a * 3.5),
              2.72 - a * 0.42 - 0.16 * sin(a * PI) * (1 + 0.25 * sin(v * PI)),
              z + (v - 0.5) * -(STEP - 0.12),
            ];
          },
          7,
          4,
          { thick: 0.012 },
        );
        if (g.level) for (let k = 0; k < 9; k++) g.tri([s * 1.35, 2.72, z - 1.45 + k * 0.33], [s * 1.35, 2.72, z - 1.12 + k * 0.33], [s * 1.35, 2.5, z - 1.29 + k * 0.33]); // prettier-ignore
      }
  });
  const posts = Array.from({ length: N + 1 }, (_, i) => Z(i) + STEP / 2).flatMap((z) => [[-1.35, 0, z], [1.35, 0, z], [-4.85, 0, z], [4.85, 0, z]]); // prettier-ignore
  P.copies('posts', { near: 60, far: 200 }, (g) => g.ink('bamboo').tube([[0, 0, 0, 0.04], [0, 2.75, 0, 0.032]], 7), posts); // prettier-ignore
  P.part('rails', { near: 60, far: 200, solid: false }, (g) => {
    g.ink('bamboo');
    for (const [x, y] of [[-1.35, 2.73], [1.35, 2.73], [-4.85, 2.3], [4.85, 2.3]]) g.tube([[x, y, Z(0) + STEP / 2, 0.03], [x, y, Z(N - 1) - STEP / 2, 0.03]], 6); // prettier-ignore
  });

  P.part('sign', { near: 120, far: 420 }, (g) => {
    g.ink('teak', 0x5a3a22, { age: 0.4 });
    for (const s of [-1, 1]) g.box(s * 2.7, 0, 22.4, 0.2, 4.2, 0.2);
    g.box(0, 3.9, 22.4, 6.2, 0.18, 0.26, { under: true });
    g.at(0, 2.95, 22.45, 0, 1, (g) => P.sign(g, ['ตลาดพลอย ศุกร์ เสาร์ อาทิตย์', 'GEM TABLES · FRIDAY TO SUNDAY'], 5, 0.86, { back: 0x1f3a5a, ink: 0xf6e6b0, night: true })); // prettier-ignore
    // a cut stone of glass, as large as a pumpkin
    g.at(0, 4.2, 22.4, 20, 1, (g) =>
      g.ink('mosaic', 0xc81838).round(
        [
          [0.03, 0],
          [0.5, 0.52],
          [0.5, 0.6],
          [0.32, 0.84],
          [0, 0.84],
        ],
        8,
      ),
    );
  });
  P.copies('pots', { near: 40, far: 140 }, (g) => pot(g, 0.8), [[-3.5, 0, 22.6], [3.5, 0, 22.6], [-5.4, 0, -7], [5.4, 0, -7]]); // prettier-ignore

  // the terrace: planks on posts out over the bank, a rail, a low roof over one half
  P.part('terrace', { near: 120, close: 24, far: 420 }, (g) => {
    g.ink('teak', 0x8a6442, { age: 0.5, q: 1 }).box(0, DECK - 0.1, -13.4, 11, 0.1, 9.6, { under: true });
    g.ink('teak', 0x5a4030, { age: 0.7 });
    for (const x of [-5.2, -1.8, 1.8, 5.2]) for (const z of [-10.4, -14.2, -17.9]) g.box(x, -4, z, 0.24, 4 + DECK - 0.1, 0.24);
    const rail = (a, b) => {
      g.ink('teak', 0x6a4a30, { age: 0.5 }).beam([a[0], DECK + 0.92, a[1]], [b[0], DECK + 0.92, b[1]], 0.1, 0.07).beam([a[0], DECK + 0.5, a[1]], [b[0], DECK + 0.5, b[1]], 0.05, 0.05); // prettier-ignore
      const n = Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.4);
      for (let i = 0; i <= n; i++) g.box(a[0] + ((b[0] - a[0]) * i) / n, DECK, a[1] + ((b[1] - a[1]) * i) / n, 0.09, 0.94, 0.09);
    };
    rail([-5.4, -18.1], [5.4, -18.1]);
    rail([-5.4, -18.1], [-5.4, -9.2]);
    rail([5.4, -18.1], [5.4, -9.2]);
    for (const x of [-5.1, -0.9]) for (const z of [-9.6, -14.4]) g.ink('teak', 0x5a4030, { age: 0.5 }).box(x, DECK, z, 0.13, 2.9 - (z < -12 ? 0.35 : 0), 0.13); // prettier-ignore
    g.ink('iron', 0xb0a498, { age: 0.75 }).quad([-5.7, 3.18, -9], [-0.5, 3.18, -9], [-0.5, 2.72, -15], [-5.7, 2.72, -15], { p: 0 }); // prettier-ignore
    // his table and chairs
    g.at(-1.9, DECK, -13.2, 0, 1, (g) => {
      g.ink('marble').at(0, 0.72, 0, 0, 1, (g) =>
        g.round(
          [
            [0.45, 0],
            [0.45, 0.035],
            [0, 0.035],
          ],
          20,
        ),
      );
      g.ink('metal', 0x26282a).box(0, 0, 0, 0.07, 0.72, 0.07).box(0, 0, 0, 0.5, 0.03, 0.06).box(0, 0, 0, 0.06, 0.03, 0.5);
      if (g.fine) for (const [x, z] of [[-0.14, 0.1], [0.2, -0.05]]) g.ink('china', 0xf4f0e6).at(x, 0.756, z, 0, 1, (g) => g.round([[0.03, 0], [0.042, 0.05], [0.036, 0.05], [0.024, 0.01]], 12)); // prettier-ignore
    });
    for (const [k, y] of [[0, 0.38], [1, 0.19]]) g.ink('teak', 0x6a4a30, { age: 0.6, q: 1 }).box(0, 0, -8.4 + k * 0.36, 5, y, 0.4); // prettier-ignore
  });
  P.copies('benches', { near: 40, far: 140 }, (g) => bench(g, 1.8, 'teak', 0x7a5636), [[3.4, DECK, -16.6, 180]]);
  P.lamp(-2.6, 2.6, -12, 0.5, 0xffcf90);
  for (const i of [0, 2, 4, 6]) P.lamp(0, 2.6, Z(i), 0.35, 0xffe2b4, { spark: false });
  P.tree('fig', 8.4, -9, 8);
  P.sound('market', 0, 1.5, 8, { r: 34, gain: 0.7 });
  P.point({ id: 'first', name: 'The first table', local: 'โต๊ะแรก', x: -1.2, z: Z(1), r: 3, kind: 'view', about: 'Whoever sits nearest to the street makes the lowest offers.' }); // prettier-ignore
  P.point({ id: 'second', name: 'A table in the middle', local: 'โต๊ะกลาง', x: 1.2, z: Z(3), r: 3, kind: 'view', about: 'Cash, now, no questions.' }); // prettier-ignore
  P.point({ id: 'thien', name: 'Hia Thien’s table', local: 'โต๊ะเฮียเทียน', x: -1.2, z: Z(6), r: 3, kind: 'view', about: 'Fifty years in stones, and one that is not for sale.' }); // prettier-ignore
  P.point({ id: 'terrace', name: 'The terrace', local: 'ระเบียงริมน้ำ', x: -0.4, y: DECK, z: -12.4, r: 4, kind: 'view', about: 'Across the water stand the two spires.' }); // prettier-ignore
}
