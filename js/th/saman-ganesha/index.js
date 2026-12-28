// The pink Ganesha who lies by the Bang Pakong at Wat Saman Rattanaram: on a bed of lotus petals over a base with thirty-two small images in niches,
// a yard of slabs before him, the river behind. Two mice hold a hand behind the ear: one whispers a wish to them (wish.js).
import { offerings, urn } from '../kit/halls.js';
import { lampPost, pot } from '../kit/parts.js';
import { lotus, mouse, reclining, small } from './figures.js';
import { wish } from './wish.js';
export { place } from './place.js';
const { sin, cos, PI, round, hypot } = Math;
const BED = [0, -6],
  HALF = [12.4, 4.7],
  TOP = 3; // the base: its middle, half its length and depth, its height // prettier-ignore
const GOLD = 0xe0a838, CREAM = 0xf2e6d2; // prettier-ignore
// points along the edge of a base with round corners, `out` metres outside of it: [x, z, turn]
const R = 2.2;
const rim = (out, n = 9) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].flatMap(([a, b], q) => Array.from({ length: n }, (_, i) => { const t = ((q + i / (n - 1)) * PI) / 2, r = R + out; return [a * (HALF[0] - R) + r * sin(t), b * (HALF[1] - R) + r * cos(t)]; })); // prettier-ignore
// steps of equal length along it: [x, z, turn in degrees], turn: the way out
const along = (out, gap) => {
  const E = rim(out), L = [...E, E[0]], S = [0]; // prettier-ignore
  for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const n = round(S.at(-1) / gap), o = []; // prettier-ignore
  for (let k = 0, i = 1; k < n; k++) {
    const s = ((k + 0.5) / n) * S.at(-1);
    while (S[i] < s) i++;
    const t = (s - S[i - 1]) / (S[i] - S[i - 1]), [a, b] = [L[i - 1], L[i]]; // prettier-ignore
    o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI]);
  }
  return o;
};
const inBed = ([x, z, t], y, o = 0) => [BED[0] + x + o * sin((t * PI) / 180), y, BED[1] + z + o * cos((t * PI) / 180), t]; // prettier-ignore
// niches: ten along each long side, six over each round end
const NICHES = [-1, 1].flatMap((s) => [
  ...Array.from({ length: 11 }, (_, i) => [(i - 5) * 1.96 * s, HALF[1] * s, s > 0 ? 0 : 180]),
  ...[-2, -1, 0, 1, 2].map((i) => (Math.abs(i) > 1 ? [s * (HALF[0] - R + R * 0.71), Math.sign(i) * (HALF[1] - R + R * 0.71), s * (90 - Math.sign(i) * 45)] : [s * HALF[0], i * 1.66, s * 90])), // prettier-ignore
]);
export function build(P) {
  P.flood(0xffe0cc, 1.25, 26, 0, { aloft: [0, 0], under: 0.1 });
  wish(P, mouse);
  P.part('ganesha', { near: 240, close: 24, cast: true }, (g) =>
    g.at(BED[0] - 1.7, TOP + 0.42, BED[1] - 0.5, 0, 8.5, (g) => reclining(g)),
  );
  P.part('base', { near: 160, close: 0, cast: true }, (g) => {
    g.push().move(BED[0], 0, BED[1]);
    const plan = rim(0, g.fine ? 9 : 3);
    const wall = (c, prof) => g.ink('paint', c, { age: 0.22 }).loft(prof, plan);
    wall(0xc85a80, [[1.05, 0], [1.05, 0.34], [1.03, 0.42]].map(([k, y]) => [k, y])); // prettier-ignore
    wall(CREAM, [[1.0, 0.42], [1.0, 2.35]]); // prettier-ignore
    wall(0xc85a80, [[1.03, 2.35], [1.045, 2.42], [1.045, 2.62], [1.02, 2.7]]); // prettier-ignore
    wall(0xf0b8c8, [
      [0.99, 2.7],
      [0.99, TOP],
    ]);
    g.ink('paint', 0xe890ac, { age: 0.2 }).flat(plan, TOP);
    if (g.fine) for (const y of [0.4, 2.36, 2.66]) g.ink('gold', GOLD, { age: 0.2 }).tube([...rim(y > 2.5 ? 0.42 : 0.3), rim(y > 2.5 ? 0.42 : 0.3)[0]].map(([x, z]) => [x, y, z, 0.05]), 5); // prettier-ignore
    g.pop();
  });
  // his bed: petals in two rows round the edge
  const petal = (c, h, w) => (g) => g.ink('paint', c, { age: 0.12 }).tube([[0, 0, 0, w * 0.55], [0, h * 0.35, 0.3, w], [0, h * 0.75, 0.42, w * 0.72], [0, h * 1.05, 0.3, w * 0.25], [0, h * 1.16, 0.2, 0]], g.fine ? 8 : 4, { flat: 0.24, smooth: g.fine ? 3 : 0 }); // prettier-ignore
  P.copies(
    'petals out',
    { near: 90, close: 0, far: 420 },
    petal(0xf088a8, 1.05, 0.56),
    along(-0.12, 1.02).map((p) => inBed(p, TOP - 0.34)),
  );
  P.copies(
    'petals in',
    { near: 90, close: 0, far: 420 },
    petal(0xf8c0d0, 1.0, 0.5),
    along(-0.5, 0.96).map((p) => inBed(p, TOP - 0.08)),
  );
  // the niches with the small ones
  const nook = (g) => {
    const arch = (w, h, z, r = 0) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [w * cos(a), h + w * 0.95 * sin(a) ** 0.8, z, r]; }); // prettier-ignore
    if (!g.fine) return void g.ink('paint', 0x7ab0b8).box(0, 0.1, 0.01, 1.3, 1.5, 0.02);
    g.ink('paint', 0x5a9aa8, { age: 0.2 }).quad([-0.7, 0.08, 0.02], [0.7, 0.08, 0.02], [0.7, 1.05, 0.02], [-0.7, 1.05, 0.02]);
    const A = arch(0.7, 1.05, 0.02);
    for (let i = 0; i < 8; i++) g.tri(A[i].slice(0, 3), A[i + 1].slice(0, 3), [0, 1.05, 0.02]);
    g.ink('gold', GOLD, { age: 0.2 }).tube([[0.73, 0.05, 0.06, 0.055], ...arch(0.73, 1.05, 0.06, 0.055), [-0.73, 0.05, 0.06, 0.055]], 6, { smooth: 1 }); // prettier-ignore
    g.ink('paint', 0xf6d8dc, { age: 0.2 }).box(0, -0.02, 0.3, 1.5, 0.12, 0.62, { under: true });
  };
  P.copies('niches', { near: 60, close: 0, far: 260, solid: true }, nook, NICHES.map((n) => inBed(n, 0.5, 0.01))); // prettier-ignore
  for (let k = 0; k < 8; k++) P.copies('small ' + k, { near: 26, close: 6, far: 130 }, (g) => g.at(0, 0.1, 0.27, 0, 1.2, (g) => small(g, k)), NICHES.map((n, i) => (i % 8 === k ? inBed(n, 0.5, 0.01) : null)).filter(Boolean)); // prettier-ignore
  // ---- the ground ----
  P.part('yard', { near: 170, close: 0, cast: false }, (g) => {
    P.paving(g, [[-19, -12.6], [20, -12.6], [20, 12], [-19, 12]], { mat: 'slabs', colour: 0xcfc4b2, lift: 0.06, kerb: 0 }); // prettier-ignore
    P.paving(g, [[-18.5, 20], [8, 20], [30, 23], [30, 48], [-18.5, 48]], { mat: 'slabs', colour: 0xbdb3a2, lift: 0.05 }); // prettier-ignore
  });
  // ---- before him: a long table, urns, lamps of lotus on either side ----
  P.part('table', { near: 60, close: 9 }, (g) => {
    g.push().move(0, 0.06, 2.4);
    g.ink('paint', 0xa8203c, { age: 0.2 })
      .box(0, 0, 0, 6.4, 0.86, 1.1)
      .ink('gold', GOLD, { age: 0.2 })
      .box(0, 0.86, 0, 6.6, 0.07, 1.26, { under: true });
    if (g.fine) {
      for (const x of [-2.1, 0, 2.1]) g.at(x, 0.93, 0.1, 0, 1, (g) => offerings(g, 1.7));
      for (let i = 0; i < 9; i++) g.at(-2.9 + i * 0.72, 0.93, -0.33, i * 40, 1, (g) => [heap, sweets, reds][i % 3](g, i));
    }
    g.pop();
    for (const x of [-3.9, 3.9]) g.at(x, 0.06, 4.2, 0, 1, (g) => urn(g, 0.52));
  });
  P.copies('stone lotus', { near: 45, close: 9, far: 200, solid: true }, (g) => {
    g.ink('paint', 0xf2e6d2, { age: 0.3 }).round([[0.42, 0], [0.42, 0.12], [0.26, 0.2], [0.2, 0.7], [0.28, 0.86], [0.1, 0.95]], g.fine ? 16 : 7); // prettier-ignore
    g.push().move(0, 0.9, 0);
    lotus(g, 0.62);
    g.pop();
  }, [[-10.5, 0.06, 2.2], [10.5, 0.06, 2.2], [-14.6, 0.06, 10.6], [14.6, 0.06, 10.6]].map((r) => [...r, 0])); // prettier-ignore
  // flags in pink and gold along the yard, pots, lamps
  P.copies('banners', { near: 60, close: 0, far: 260 }, (g) => {
    g.ink('metal', 0xd8d4c8, { age: 0.3 }).tube([[0, 0, 0, 0.04], [0, 6.4, 0, 0.03]], g.fine ? 7 : 4);
    g.ink('cloth', 0xf08cb0, { age: 0.1 }).sheet((u, v) => [0.05 + 0.95 * u, 2.6 + 3.6 * v + 0.25 * u * (1 - v), 0.05 * sin(u * 5 + v * 3)], g.fine ? 5 : 1, g.fine ? 8 : 2, { thick: 0.008, p: (u) => 0.35 * u }); // prettier-ignore
    g.ink('cloth', 0xf0c040, { age: 0.1 }).sheet((u, v) => [0.05 + 0.95 * u, 2.32 + 0.3 * v + 0.25 * u, 0.05 * sin(u * 5) + 0.004], g.fine ? 5 : 1, 1, { thick: 0.008, p: (u) => 0.35 * u }); // prettier-ignore
  }, [[-17.2, 0.05, 21.2, 0], [-17.2, 0.05, 30, 0], [-17.2, 0.05, 39, 0], [19, 0.05, 24.5, 180], [19, 0.05, 33, 180], [19, 0.05, 42, 180], [-17.6, 0.05, 1, 0], [17.6, 0.05, 1, 180]]); // prettier-ignore
  P.part('pots', { near: 40, close: 8 }, (g) => { for (const [x, z] of [[-13.4, 1.2], [13.4, 1.2],  [-17, 11], [17, 11]]) g.at(x, 0.06, z, x * 30, 1, (g) => pot(g, 0.8)); }); // prettier-ignore
  P.part('posts', { near: 60, close: 0 }, (g) => { for (const [x, z] of [[-17.6, 25.5], [-17.6, 35], [20.5, 28.5], [20.5, 38]]) g.at(x, 0.05, z, 0, 1, (g) => lampPost(g, 3.4)); }); // prettier-ignore
  for (const [x, z] of [
    [-17.6, 25.5],
    [-17.6, 35],
    [20.5, 28.5],
    [20.5, 38],
  ])
    P.lamp(x, 3.4, z, 0.5, 0xffdcb0);
  for (const x of [-10, -3.5, 3.5, 10]) P.lamp(x, 1.2, 1, 0.45, 0xffc8a8, { spark: false });
  stalls(P);
  for (const [k, x, z, h] of [['frangipani', -16.2, -3, 5], ['frangipani', 16.6, -4, 5.4], ['coconut', -16, -15.5, 11], ['coconut', 17.5, -15, 12.5], ['coconut', 22.5, -11, 10], ['rain', 27, 36, 11]]) P.tree(k, x, z, h); // prettier-ignore
  // ---- who comes ----
  P.crowd(0.5, 5.6, 7, 2.6, { turn: 180, y: 0.06, hours: [6.5, 19.5] });
  P.crowd(-8.6, 9, 3, 1, { turn: 160, y: 0.06, hours: [7, 19], snap: { share: 0.7, hours: [7, 19] } });
  P.crowd(8, 27, 4, 2, { turn: 185, hours: [7, 19], snap: { share: 0.6, hours: [7, 19] } });
  P.walk([[-16, 8.6], [-4, 9.4], [6, 9], [17, 8.4]], { width: 1.6, perMetre: 0.12, y: 0.06, hours: [6, 20] }); // prettier-ignore
  P.walk([[-12, 24], [6, 25], [16, 29], [14, 42], [-10, 42]], { width: 2.4, perMetre: 0.07, hours: [6, 20] }); // prettier-ignore
  P.smoke([[-3.9, 0.9, 4.2, 0.5, 2], [3.9, 0.9, 4.2, 0.5, 2]]); // prettier-ignore
  (P.sound('temple', 0, 2, 3, { r: 45 }), P.sound('birds', -14, 6, -10, { r: 40, gain: 0.5 }));
  P.point({ id: 'ganesha', name: 'The reclining Ganesha', local: 'พระพิฆเนศปางเสวยสุข', x: 0, y: 1, z: 9, r: 9, kind: 'temple', about: 'Sixteen metres high, twenty-two long, and pink. He removes obstacles, except the traffic on a holiday.' }); // prettier-ignore
  P.point({ id: 'niches', name: 'Thirty-two Ganeshas', local: 'พระพิฆเนศ ๓๒ ปาง', x: -13.4, y: 1, z: -6, r: 3.4, kind: 'temple', about: 'Round the base he sits thirty-two times more, a form for every kind of trouble.' }); // prettier-ignore
}
// what people bring
const heap = (g) => { g.ink('gold', GOLD).round([[0.12, 0], [0.05, 0.03], [0.17, 0.1]], 14); for (let i = 0; i < (g.close ? 9 : 4); i++) g.ink('plain', [0xe8a030, 0xd84830, 0xf0c848][i % 3]).ball(0.09 * sin(i * 2.4) * (i < 6 ? 1 : 0.4), i < 6 ? 0.13 : 0.2, 0.09 * cos(i * 2.4) * (i < 6 ? 1 : 0.4), 0.052, 0.05, 0.052, 7); }; // prettier-ignore
const sweets = (g) => { g.ink('gold', GOLD).round([[0.12, 0], [0.04, 0.03], [0.16, 0.08]], 14); for (let i = 0; i < 5; i++) g.at(0.085 * sin(i * 1.257), 0.08, 0.085 * cos(i * 1.257), 0, 1, (g) => g.ink('plain', 0xf4e6b8).round([[0.04, 0], [0.05, 0.025], [0.02, 0.06], [0, 0.085]], 7)); }; // prettier-ignore
const reds = (g) => { for (const x of [-0.05, 0.06]) g.ink('glaze', 0xc82030, { age: 0 }).round([[0.032, 0], [0.034, 0.13], [0.014, 0.16], [0.014, 0.19]], 9).ink('plain', 0xf4f0e4).tube([[0, 0.17, 0, 0.003], [0.02, 0.25, 0, 0.003]], 3).push().move(x, 0, 0).pop(); }; // prettier-ignore
// two carts under parasols with garlands and lotus buds
function stalls(P) {
  const S = [[-14.2, 24.5, 90, 0xe05a80], [-14.2, 29.2, 90, 0xf0b030], [-14.2, 33.9, 90, 0x3a9a90]]; // prettier-ignore
  P.part('carts', { near: 50, close: 9 }, (g) => {
    for (const [x, z, t, c] of S)
      g.at(x, 0.05, z, t, 1, (g) => {
        g.ink('teak', 0x8a5a38, { age: 0.5 }).box(0, 0, 0, 2.2, 0.8, 0.9).ink('steel', 0xc8ccc8, { age: 0.2 }).box(0, 0.8, 0, 2.3, 0.04, 1, { under: true }); // prettier-ignore
        g.ink('metal', 0xd8d4c8).tube(
          [
            [0, 0.8, -0.3, 0.025],
            [0, 2.75, -0.3, 0.025],
          ],
          6,
        );
        g.ink('cloth', c, { age: 0.15 }).round([[1.75, 2.3], [0.9, 2.62], [0, 2.8]], 8).round([[0, 2.77], [0.9, 2.59], [1.75, 2.28]], 8); // prettier-ignore
        if (!g.fine) return;
        for (let i = 0; i < 7; i++) g.at(-0.9 + i * 0.3, 0.84, 0.22, 0, 1, (g) => garland(g, i));
        for (let i = 0; i < 4; i++) g.at(-0.75 + i * 0.5, 0.84, -0.16, i * 50, 1, (g) => { g.ink('plain', 0x9ab8c0).round([[0.09, 0], [0.11, 0.2]], 10); for (let k = 0; k < 6; k++) { const a = k * 1.05; g.ink('plain', 0x5a8a48).tube([[0, 0.1, 0, 0.006], [0.07 * sin(a), 0.4, 0.07 * cos(a), 0.006]], 3).ink('paint', i % 2 ? 0xf0a0bc : 0xf6e8ec, { age: 0 }).tube([[0.07 * sin(a), 0.39, 0.07 * cos(a), 0.012], [0.078 * sin(a), 0.44, 0.078 * cos(a), 0.03], [0.085 * sin(a), 0.51, 0.085 * cos(a), 0]], 6, { smooth: 2 }); } }); // prettier-ignore
      });
  });
  for (const [x, z] of S) P.crowd(x - 1.1, z, 1, 0.1, { turn: 90, y: 0.05, who: 'market', hours: [6.5, 19] });
  P.lamp(-14, 2.2, 29, 0.4, 0xffd6a0, { spark: false });
}
const garland = (g, k) => { const n = g.close ? 15 : 8; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; g.ink('plain', k % 3 === 2 ? 0xf6f2e4 : i % 5 ? 0xf0a020 : 0xd83848, { age: 0 }).ball(0.1 * sin(a), 0.025, 0.12 * cos(a), 0.027, 0.024, 0.027, g.close ? 7 : 5); } }; // prettier-ignore
