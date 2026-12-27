// Karon Viewpoint: a round pavilion on a hill nearly two hundred metres over the sea, with a terrace round it and three bays below.
import { COPY } from '../kit/mats.js';
import { stall } from '../kit/houses.js';
import { inside } from '../kit/grounds.js';
import { any, counter } from '../kata/coast.js';
import { minibus, telescope } from '../promthep/things.js';
import { place, EDGE, STEP, UPPER, VIEW } from './place.js';
export { place };
const { sin, cos, PI, hypot, atan2, ceil } = Math;
const CREAM = 0xf2eee2, ROOF = 0xb8562e, SEA = 0x2f7f9f; // prettier-ignore
const ring = (r, n, from = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + from) / n) * 2 * PI; return [r * sin(a), r * cos(a)]; }); // prettier-ignore
/** a low wall one can sit on, from a to b */
function wall(g, a, b, y) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), t = (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI; // prettier-ignore
  g.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, t - 90, 1, (g) => {
    g.ink('paint', CREAM, { age: 0.45, glow: 0.4 }).box(0, -1.4, 0, l + 0.3, 1.9, 0.34).ink('terrazzo', 0xb8a890, { glow: 0.3 }).box(0, 0.5, 0, l + 0.4, 0.07, 0.48, { under: true }); // prettier-ignore
    g.ink('metal', 0x4f8a96, { age: 0.3 }).solid(false);
    for (let i = 0, n = ceil(l / 2); i <= n; i++) g.box(-l / 2 + (l * i) / n, 0.57, 0, 0.05, 0.5, 0.05);
    g.solid(true).box(0, 1.05, 0, l, 0.06, 0.07, { under: true });
  });
}
/** a frame to be photographed in, the bays behind */
function frame(g, P) {
  g.ink('paint', 0xe8557a, { age: 0.1, glow: 0.5 }).both((g) => g.box(1.5, 0, 0, 0.2, 2.6, 0.2)).box(0, 2.5, 0, 3.2, 0.2, 0.2, { under: true }).box(0, 0, 0, 3.2, 0.14, 0.2); // prettier-ignore
  g.at(0, 2.72, 0, 0, 1, (g) => P.sign(g, ['ภูเก็ต · สามหาด', 'PHUKET · 3 BAYS'], 2.9, 0.62, { back: 0xe8557a, ink: 0xffffff, night: 0.5, thick: 0.06 })); // prettier-ignore
}
export function build(P) {
  const low = (x, z) => [x, STEP + 0.06, z];
  P.part('terraces', { near: 260, close: 24 }, (g) => {
    g.ink('terrazzo', 0xc9bda6, { age: 0.3 }).flat(ring(UPPER, 40), 0.06);
    // a compass in the middle, the bays named round its edge
    if (g.fine) g.ink('granite', 0x5f6a70).flat(ring(3.1, 32), 0.07).ink('marble', 0xe9e4d8).flat(ring(2.8, 32), 0.075).ink('tile', SEA, { age: 0.1 }); // prettier-ignore
    if (g.fine) for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, l = i % 2 ? 1.5 : 2.6, w = 0.34; g.tri([l * sin(a), 0.085, l * cos(a)], [w * sin(a + PI / 4), 0.085, w * cos(a + PI / 4)], [w * sin(a - PI / 4), 0.085, w * cos(a - PI / 4)]); } // prettier-ignore
    // its rim, open to the steps in the south and the north
    const R = ring(UPPER, 40);
    for (let i = 0; i < 40; i++) { const a = R[i], b = R[(i + 1) % 40]; g.ink('concrete', 0xa89e8c, { age: 0.6 }).quad([a[0], STEP - 0.5, a[1]], [b[0], STEP - 0.5, b[1]], [b[0], 0.06, b[1]], [a[0], 0.06, a[1]]); } // prettier-ignore
    g.ink('slabs', 0xb4a894, { age: 0.5 }).flat([...EDGE, [20, 0], [16, 24], [-3, 26]], STEP + 0.05);
    for (const t of [0, 180, 90]) for (let i = 0; i < 9; i++) g.at(0, STEP, 0, t, 1, (g) => g.ink('concrete', 0xb8ae9c, { age: 0.4 }).box(0, 0, UPPER + 0.15 + (8 - i) * 0.34, 5, ((i + 1) * (0.06 - STEP)) / 9, 0.36)); // prettier-ignore
  });
  P.part('walls', { near: 200, close: 20 }, (g) => {
    for (let i = 1; i < EDGE.length; i++) wall(g, EDGE[i - 1], EDGE[i], STEP + 0.05);
    const R = ring(UPPER - 0.25, 40), skip = (i) => [0, 20, 10].some((k) => Math.min((i - k + 40.5) % 40, (k - i + 39.5) % 40) < 1.6); // prettier-ignore
    for (let i = 0; i < 40; i++) if (!skip(i)) wall(g, R[i], R[(i + 1) % 40], 0.06);
  });
  // the pavilion: ten columns, a cone of tiles in two tiers, open on all sides
  P.part('pavilion', { near: 420, close: 30 }, (g) => {
    for (const [x, z] of ring(8.6, 10, 0.5)) g.ink('paint', CREAM, { age: 0.3, glow: 0.6 }).at(x, 0, z, 0, 1, (g) => g.round([[0.44, 0.06], [0.44, 0.5], [0.3, 0.56], [0.27, 3.7], [0.42, 3.95], [0.42, 4.1]], g.sides(16, 7))); // prettier-ignore
    const S = g.sides(40, 20);
    g.ink('paint', CREAM, { age: 0.2, glow: 0.6 }).round(
      [
        [8.3, 4.05],
        [9.0, 4.05],
        [9.0, 4.5],
        [8.3, 4.5],
      ],
      S,
    );
    g.solid(false).ink('teak', 0x9a7048, { glow: 0.7 }).round([[0.1, 7.6], [10.7, 4.2]].reverse().map(([r, y]) => [r, y - 0.06]).reverse(), S); // prettier-ignore
    g.ink('pantile', ROOF, { age: 0.35, glow: 0.25 }).round([[10.8, 4.1], [10.8, 4.22], [4.4, 6.5]], S).ink('paint', CREAM, { age: 0.3, glow: 0.5 }).round([[4.2, 6.3], [4.2, 7.1]], S); // prettier-ignore
    g.ink('pantile', ROOF, { age: 0.35, glow: 0.25 }).round([[5.2, 6.95], [5.2, 7.07], [0.3, 9.3]], S).ink('gold').round([[0.3, 9.2], [0.42, 9.5], [0.12, 9.9], [0.05, 11]], g.sides(12, 6)).solid(true); // prettier-ignore
    // benches round the columns' feet
    for (const [i, [x, z]] of ring(7.4, 10, 1).entries()) if (i !== 9 && i !== 4 && i !== 1) g.at(x, 0.06, z, (atan2(x, z) * 180) / PI, 1, (g) => g.ink('terrazzo', 0xa8a090).box(0, 0.38, 0, 2.6, 0.1, 0.5, { under: true }).ink('concrete', 0x9a948a).both((g) => g.box(0.9, 0, 0, 0.3, 0.38, 0.4))); // prettier-ignore
  });
  P.part('what one is told', { near: 90, close: 16 }, (g) => {
    g.at(...low(-6, 22), 0, 1, (g) => {
      g.ink('paint', CREAM, { age: 0.3 })
        .box(0, 0, 0, 7.4, 1.7, 0.5)
        .ink('paint', ROOF)
        .box(0, 1.7, 0, 7.7, 0.14, 0.7, { under: true });
      for (const s of [0, 180]) g.at(0, 0.4, 0, s, 1, (g) => P.sign(g.push().move(0, 0, 0.27), ['จุดชมวิวกะรน', 'KARON VIEWPOINT'], 6.4, 1.1, { back: SEA, ink: 0xffffff, night: 0.5 }) ?? g.pop()); // prettier-ignore
    });
    // the bays by name on the wall of the lower terrace
    for (const [x, z, t, th, en] of [
      [-19.6, -14.6, 45, 'หาดกะตะน้อย', 'Kata Noi'],
      [-11, -19.7, 8, 'หาดกะตะ · เกาะปู', 'Kata · Ko Pu'],
      [-3, -20.8, 6, 'หาดกะรน', 'Karon'],
    ])
      // prettier-ignore
      g.at(...low(x, z), t, 1, (g) => {
        g.ink('paint', CREAM, { age: 0.2 }).box(0, 0, 0, 1.7, 0.86, 0.16);
        P.sign(g.push().move(0, 0.26, 0.09), [th, en], 1.56, 0.52, { back: SEA, ink: 0xffffff });
        g.pop();
      });
    g.at(...low(8, -16.4), 0, 1, (g) => frame(g, P));
  });
  const T = [[-22.4, -9.6, 55], [-14.6, -17.6, 30], [1.4, -19.8, 5]]; // prettier-ignore
  P.copies(
    'telescopes',
    { near: 60, close: 14 },
    telescope,
    T.map(([x, z, t]) => [...low(x, z), 180 + t]),
  );
  // ---- the car park and those who sell there ----
  const y = P.ground;
  P.part('stalls', { near: 90, close: 18 }, (g) => {
    [['fruit', 0xe8a030, 11, 19.6], ['drinks', 0x2f8a9a, 14.6, 17], ['fruit', 0x4a9a4a, 7.4, 22]].forEach(([goods, colour, x, z], i) => g.at(...low(x, z), 200, 1, (g) => stall(g, 2.4, { goods: goods === 'drinks' ? 'fruit' : goods, colour, seed: i }))); // prettier-ignore
    g.at(...low(16.4, 11.6), -70, 1, (g) => counter(g, P, ['มะพร้าวเย็น · ไอติม', 'COCONUTS · ICE CREAM'], 0xe8557a, 3));
  });
  P.copies('minibuses', { near: 70, close: 14, far: 500, solid: true }, (g) => minibus(g, COPY), [[27, 16, 250, 0xf0eee8], [28, 11.6, 250, 0xc8ccd0], [30, 1.6, 245, 0xf0eee8], [32, -3, 245, 0x2c3036]].map(([x, z, t, c]) => [x, y(x, z) + 0.03, z, t, 1, c])); // prettier-ignore
  // ---- green ----
  for (const [k, x, z, h] of [['frangipani', 17.6, 2, 4.4], ['frangipani', -14, 20.4, 4.2], ['fig', 24, 27, 9], ['rain', -34, 24, 9], ['coconut', 26, -16, 10], ['coconut', 30, -19, 12]]) P.tree(k, x, z, h, { turn: x * 31 }); // prettier-ignore
  // the hillside below: low bushes, nothing that reaches up into the picture
  for (let i = 0, n = 0; i < 1500 && n < 430; i++) {
    const x = -260 + 350 * any(i, 1), z = 20 - 440 * any(i, 2) ** 1.4, d = hypot(x, z); // prettier-ignore
    if (!inside(VIEW, x, z) || d < 33) continue;
    n++;
    P.tree('shrub', x, z, 1.3 + 1.7 * any(i, 3), { turn: i * 77, wide: 5 });
  }
  // ---- people: by day a few and those from the buses; for the sunset it fills ----
  const eve = (k) => ({ hours: [16.4 + 0.3 * k, 18.9 + 0.15 * k] });
  for (const [x, z, n, t, k] of [
    [-3, -8, 3, 180],
    [4, -9.4, 2, 170],
    [-18, -11, 2, 215],
    [8, -14, 2, 180],
    [9, 16, 3, 20],
    [15, 13, 2, 100],
    [0, 3, 3, 0],
    [-9, -6, 3, 200, 0],
    [-6, -17.6, 5, 190, 1],
    [-13, -14.6, 5, 205, 2],
    [-21, -8, 4, 235, 3],
    [-24, 3, 4, 250, 1],
    [4, -17.8, 4, 180, 2],
    [-6, 8, 3, 0, 0],
  ])
    // prettier-ignore
    P.crowd(x, z, n, 1.5, { y: hypot(x, z) < UPPER ? 0.06 : STEP + 0.05, turn: t, ...(k === undefined ? {} : eve(k)) });
  P.seat(ring(7.4, 10, 1).filter((_, i) => [0, 3, 5, 6, 7].includes(i)).map(([x, z]) => [x, 0.54, z, (atan2(x, z) * 180) / PI])); // prettier-ignore
  P.walk([[12, 20], [2, 21], [0, 14], [0, 8]].map(([x, z]) => [x, hypot(x, z) < UPPER ? 0.06 : STEP + 0.05, z]), { width: 1.6, perMetre: 0.1 }); // prettier-ignore
  P.lamp(0, 4.2, 0, 1.2, 0xffd8a0);
  for (const [x, z] of [[-8, 21], [-24, -8], [-4, -20], [13, 14]]) P.lamp(x, STEP + 3, z, 0.7, 0xffd8a0); // prettier-ignore
  P.sound('birds', -10, 3, -16, { r: 60, gain: 0.4 });
  P.point({ id: 'three-bays', name: 'The three bays', local: 'สามหาด', x: -10, z: -17, y: STEP, r: 6, kind: 'view', about: 'Nearest, under the hill, lies Kata Noi; behind the headland Kata, with the island of Pu, the crab, before it; then Karon, more than three kilometres of sand.' }); // prettier-ignore
}
