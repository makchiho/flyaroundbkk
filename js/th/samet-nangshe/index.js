// Samet Nangshe viewpoint: a ridge over the mangroves of Phang Nga bay, where people sleep in tents to see the sun rise behind the rocks. Where
// it is, the track and the path up are from the open map; the white frame with its bench before the great rock is from a picture on Commons
// ("Samet Nangshe Viewpoint"). Guessed: the plan of the decks, the tents, the hut that sells coffee. The bay itself is the country's own land.
import { COPY } from '../kit/mats.js';
import { flag, pot } from '../kit/parts.js';
import { bulbs } from '../andaman.js';
import { country, guests } from '../andaman-life.js';
import { minibus, telescope } from '../promthep/things.js';
import { pickup, shuttle } from './shuttle.js';
import { place, TENTS } from './place.js';
export { place };
const { sin, cos, PI, hypot, max, round } = Math;
const TOP = 2.2,
  LOW = 0.2,
  CAMP = 5.66,
  LOOK = 72; // the decks, the grass of the tents, the bearing of the great rock // prettier-ignore
const dice = (i, k = 0) => (((sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;
const WOOD = 0x9a7a52, POST = 0x5f4a34, BAM = 0xb79c62; // prettier-ignore
// a floor of planks from x0 to x1, z0 to z1, on posts that go down to the slope
function deck(g, P, x0, x1, z0, z1, y, colour = WOOD) {
  g.ink('teak', colour, { age: 0.35 }).box((x0 + x1) / 2, y - 0.08, (z0 + z1) / 2, x1 - x0, 0.078, z1 - z0, { under: true });
  // boards of a hand's breadth and a half: the picture of teak has them wider
  const U = (x, z) => [x * 1.6, z * 1.2];
  g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { U: [U(x0, z1), U(x1, z1), U(x1, z0), U(x0, z0)] });
  g.ink('teak', POST, { age: 0.6 });
  const nx = max(1, round((x1 - x0) / 3.4)), nz = max(1, round((z1 - z0) / 3.4)); // prettier-ignore
  for (let i = 0; i <= nx; i++) {
    const x = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / nx;
    g.box(x, y - 0.32, (z0 + z1) / 2, 0.12, 0.24, z1 - z0, { under: true });
    for (let j = 0; j <= nz; j++) {
      const z = z0 + 0.15 + ((z1 - z0 - 0.3) * j) / nz, d = P.ground(x, z) - 0.5; // prettier-ignore
      if (d < y - 0.5) {
        g.box(x, d, z, 0.2, y - 0.3 - d, 0.2);
        if (g.fine && i === nx && j < nz && y - d > 2.4) g.beam([x, d + 0.6, z], [x, y - 0.4, z + (z1 - z0 - 0.3) / nz], 0.08, 0.1); // prettier-ignore
      }
    }
  }
}
// a rail of bamboo along points, lashed with cord
function rail(g, pts, y) {
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k], n = max(1, round(hypot(bx - ax, bz - az) / 1.5)); // prettier-ignore
    g.ink('bamboo', BAM, { age: 0.4 });
    for (let i = k > 1 ? 1 : 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; // prettier-ignore
      g.tube([[x, y - 0.2, z, 0.05], [x, y + 1.08, z, 0.045]], g.fine ? 8 : 5); // prettier-ignore
      if (g.fine)
        g.ink('rope', 0x4a3a28)
          .box(x, y + 0.92, z, 0.12, 0.09, 0.12)
          .ink('bamboo', BAM, { age: 0.4 });
    }
    for (const h of [0.5, 0.96]) g.tube([[ax, y + h, az, 0.04], [(ax + bx) / 2, y + h - 0.02, (az + bz) / 2, 0.042], [bx, y + h, bz, 0.036]], 6); // prettier-ignore
  }
}
// broad steps of logs down a bank, along x from x0 (high) to x1
function steps(g, x0, y0, x1, y1, z, w) {
  const n = Math.ceil((y0 - y1) / 0.17);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, y = y0 - ((y0 - y1) * (i + 1)) / n, d = (x1 - x0) / n; // prettier-ignore
    g.ink('mud', 0x9a7350, { age: 0.3 }).box(x, y - 0.6, z, d, 0.6, w);
    if (g.level) g.ink('bark', 0x6a553c, { age: 0.5 }).tube([[x + d / 2 - 0.05, y - 0.06, z - w / 2 - 0.1, 0.085], [x + d / 2 - 0.05, y - 0.06, z + w / 2 + 0.1, 0.075]], 7); // prettier-ignore
  }
}
// a dome tent, its door to +z; the fly has the colour of the copy
const tent = (g) => {
  const n = [8, 14, 22][g.level], m = [3, 5, 9][g.level], R = 1.25, L = 1.4, H = 1.32; // prettier-ignore
  const at = (a, b, k = 1) => [R * k * cos(b) ** 0.8 * sin(a), H * k * sin(b), L * k * cos(b) ** 0.8 * cos(a)];
  g.ink('cloth', COPY, { p: 0, age: 0.2 });
  g.sheet((u, v) => at(u * 2 * PI, v * (PI / 2) * 0.999), n, m, { wrap: true });
  if (!g.level) return;
  // the poles in their sleeves, the door: mosquito net behind a rolled-up flap, the porch of the fly
  for (const s of [-1, 1]) g.ink('cloth', 0xd8dad8, { p: 0 }).tube(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * PI, q = at(s * 0.76 + (t > PI / 2 ? PI : 0), t > PI / 2 ? PI - t : t, 1.012); return [...q, 0.022]; }), 5); // prettier-ignore
  g.ink('cloth', 0x23282c, { p: 0 });
  const door = Array.from({ length: 13 }, (_, i) => at(-0.5 + i / 12, 0.02, 1.01)), arch = (i) => 0.02 + 0.82 * sin((i / 12) * PI) ** 0.6; // prettier-ignore
  for (let i = 0; i < 12; i++) { const a = -0.5 + i / 12, b = -0.5 + (i + 1) / 12; g.quad(door[i], door[i + 1], at(b, arch(i + 1), 1.012), at(a, arch(i), 1.012)); } // prettier-ignore
  if (g.fine) {
    g.ink('cloth', 0xe8e6dc, { p: 0 }).tube(
      [at(0.52, 0.1, 1.04), at(0.44, 0.5, 1.05), at(0.26, 0.8, 1.05)].map((q, i) => [...q, 0.05 - 0.008 * i]),
      7,
    );
    g.solid(false).ink('rope', 0xe0a030);
    for (const [a, r] of [[0.8, 2.1], [2.4, 2.1], [-0.8, 2.1], [-2.4, 2.1]]) { const q = at(a, 0.75, 1.01); g.tube([[...q, 0.006], [r * sin(a), 0.02, r * cos(a), 0.006]], 4); } // prettier-ignore
    // shoes before the door
    g.solid(true);
    for (const [x, z, t] of [
      [0.34, 1.75, 0.2],
      [0.5, 1.78, -0.1],
      [-0.4, 1.8, 0.5],
    ])
      g.ink('plain', 0x30343a).box(x, 0, z + t * 0.1, 0.1, 0.07, 0.26);
  }
};
// a low folding chair
const chair = (g) => {
  g.ink('cloth', COPY, { p: 0 }).quad([-0.26, 0.4, 0.24], [0.26, 0.4, 0.24], [0.26, 0.34, -0.18], [-0.26, 0.34, -0.18]).quad([-0.26, 0.34, -0.18], [0.26, 0.34, -0.18], [0.26, 0.86, -0.34], [-0.26, 0.86, -0.34]); // prettier-ignore
  g.quad([0.26, 0.34, -0.2], [-0.26, 0.34, -0.2], [-0.26, 0.86, -0.36], [0.26, 0.86, -0.36]);
  g.ink('steel', 0x3a3e42);
  g.both((g) => g.tube([[0.27, 0, 0.26, 0.012], [0.27, 0.36, -0.2, 0.012], [0.27, 0.88, -0.35, 0.012]], 5).tube([[0.27, 0, -0.3, 0.012], [0.27, 0.41, 0.25, 0.012]], 5)); // prettier-ignore
};
// the nest: branches laid round and round, a floor of boards in it, cushions
function nest(g) {
  const N = g.level > 1 ? 110 : g.level ? 46 : 14;
  g.solid(false);
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996, h = 0.05 + 0.95 * (i / N), r = 1.75 + 0.22 * dice(i) + 0.16 * h, w = 0.5 + 0.35 * dice(i, 2), q = (t, s) => { const b = a + w * t; return [(r + s) * sin(b), h + 0.13 * (dice(i, 3) - 0.5) * t * 2, (r + s) * cos(b)]; }; // prettier-ignore
    // open towards the walk, -x
    if (sin(a) < -0.72 && h > 0.12) continue;
    g.ink('bark', [0x6b5640, 0x7d6749, 0x57452f][i % 3], { age: 0.4 }).tube([[...q(-1, 0.16 * dice(i, 5)), 0.014], [...q(-0.4, 0), 0.032], [...q(0.4, -0.02), 0.034], [...q(1.1, 0.2 * dice(i, 6)), 0.01]], g.fine ? 5 : 4); // prettier-ignore
  }
  g.solid(true).ink('teak', WOOD, { age: 0.4 }).flat(Array.from({ length: 20 }, (_, i) => [1.8 * sin((i / 20) * 2 * PI), 1.8 * cos((i / 20) * 2 * PI)]), 0); // prettier-ignore
  if (g.level) for (const [x, z, c] of [[0.7, -0.7, 0xb8472f], [0.9, 0.5, 0xd9c08a], [0.1, 1, 0x4a7a6a]]) g.ink('cloth', c, { p: 0 }).ball(x, 0.12, z, 0.36, 0.13, 0.36, 12); // prettier-ignore
}
// the frame every visitor stands in: white iron, a bench before it
function frame(g, P) {
  g.ink('metal', 0xe6dfcc, { age: 0.45 });
  g.both((g) => g.box(1.45, 0, 0, 0.09, 2.75, 0.09).beam([1.45, 1.1, 0], [1.45, 0, -0.75], 0.05, 0.05)); // prettier-ignore
  g.box(0, 2.66, 0, 2.99, 0.09, 0.09, { under: true });
  g.ink('paint', 0xf0ebdc, { age: 0.3 }).box(0, 0, -0.62, 2.5, 0.42, 0.5);
  g.at(0, 2.78, 0, 180, 1, (g) =>
    P.sign(g, ['เสม็ดนางชี', 'SAMET NANGSHE'], 2.4, 0.42, { back: 0x4a3826, ink: 0xf6ead0, night: 0.6 }),
  );
}
// where the coffee comes from: a hut of bamboo under leaves, its counter to the bay (+x)
function hut(g, P) {
  // a lean-to of palm leaf that falls away from the bay: whoever lies in the tents 14 m behind and 3 m above it looks over it, so its top stays under 2.8 m
  const under = (x) => 2.0 + ((x + 3.3) / 8.6) * 0.68; // the roof's lower side
  g.ink('bamboo', 0xa88c56, { age: 0.5 });
  g.box(-2.4, 0, 0, 0.08, under(-2.4), 6);
  for (const z of [-3, 3]) g.plate([[-2.4, 0], [2.4, 0], [2.4, under(2.4)], [-2.4, under(-2.4)]], z, 0.08); // prettier-ignore
  g.ink('teak', POST, { age: 0.5 });
  for (const x of [-2.4, 2.4, 4.4]) for (const z of [-3, 3]) g.box(x, 0, z, 0.14, under(x), 0.14);
  if (g.level) for (const x of [-2.4, 0.2, 2.4, 4.4]) g.box(x, under(x) - 0.1, 0, 0.09, 0.1, 6.9, { under: true });
  g.ink('teak', 0x8a6540, { age: 0.3 }).box(2.35, 0, 0, 0.5, 1.02, 5.4).box(2.4, 1.02, 0, 0.72, 0.06, 5.7, { under: true });
  // five lengths of thatch, each over the one below it
  const N = g.level ? 5 : 1;
  g.ink('thatch', 0x7a6a4c, { age: 0.7 });
  for (let i = 0; i < N; i++) {
    const x0 = -3.3 + (8.6 * i) / N - (i ? 0.12 : 0), x1 = -3.3 + (8.6 * (i + 1)) / N, a = under(x0) + (i ? 0.13 : 0.08), b = under(x1) + 0.08; // prettier-ignore
    g.quad([x0, a, 3.7], [x1, b, 3.7], [x1, b, -3.7], [x0, a, -3.7]);
    if (g.level) g.quad([x0, a, -3.7], [x0, a - 0.12, -3.7], [x0, a - 0.12, 3.7], [x0, a, 3.7]);
  }
  if (g.level) {
    const [a, b] = [under(-3.3), under(5.3)];
    g.quad([-3.3, a, -3.7], [5.3, b, -3.7], [5.3, b, 3.7], [-3.3, a, 3.7]); // from below
    g.quad([5.3, b - 0.04, 3.7], [5.3, b - 0.04, -3.7], [5.3, b + 0.08, -3.7], [5.3, b + 0.08, 3.7]);
    g.quad([-3.3, a, 3.7], [5.3, b, 3.7], [5.3, b + 0.08, 3.7], [-3.3, a + 0.1, 3.7]);
    g.quad([5.3, b, -3.7], [-3.3, a, -3.7], [-3.3, a + 0.1, -3.7], [5.3, b + 0.08, -3.7]);
  }
  if (!g.level) return;
  g.at(4.5, 1.86, 0, 90, 1, (g) =>
    P.sign(g, ['กาแฟ โจ๊ก ไข่ลวก', 'COFFEE BEFORE SUNRISE'], 3.6, 0.5, { back: 0x2f4a3a, ink: 0xf4e8c8, night: 0.9 }),
  );
  if (!g.fine) return;
  g.solid(false);
  // the urn, the cloth filter, glasses, eggs, jars, a gas ring with its pot, the blackboard
  g.ink('steel', 0xc4c8ca).round([[0, 1.08], [0.24, 1.08], [0.25, 1.5], [0.2, 1.58], [0.05, 1.62], [0, 1.64]], 16, { at: [2.4, -1.9] }).round([[0, 1.08], [0.2, 1.08], [0.22, 1.32], [0.23, 1.33], [0, 1.31]], 16, { at: [2.35, 1.9] }); // prettier-ignore
  for (let i = 0; i < 14; i++) g.ink('glass', 0xcfe0dc).round([[0.03, 1.08], [0.036, 1.19]], 8, { at: [2.25 + 0.1 * (i % 2), -1.3 + 0.1 * i] }); // prettier-ignore
  for (let i = 0; i < 5; i++) g.ink('glaze', [0xb8482e, 0xd8b040, 0x4a7a4a, 0xe8e0cc, 0x6a3a22][i]).round([[0, 1.08], [0.07, 1.08], [0.07, 1.25], [0.05, 1.28], [0, 1.28]], 10, { at: [2.5, 0.6 + 0.19 * i] }); // prettier-ignore
  g.ink('plain', 0xd8c0a0);
  for (let i = 0; i < 12; i++) g.ball(2.62 + 0.07 * (i % 3), 1.12, -0.55 + 0.075 * (i >> 1), 0.03, 0.04, 0.03, 7);
  g.at(2.62, 0.2, -1.6, 90, 1, (g) =>
    P.sign(g, ['กาแฟ 40 · โอวัลติน 40', 'โจ๊ก 50 · ขนมปังสังขยา 45'], 1.7, 0.66, { back: 0x22302a, ink: 0xf0efe6 }),
  );
  g.ink('lamp', 0xffd090, { p: 1 });
  for (const z of [-1.8, 0, 1.8]) g.ball(1.2, 2.3, z, 0.07, 0.1, 0.07, 8);
  g.solid(true);
}
export function build(P) {
  shuttle(P);
  P.flood(0xffd8a8, 0.6, 8);
  P.part('upper deck', { near: 170, close: 20 }, (g) => {
    deck(g, P, -13.5, 9, -14.5, 13, TOP);
    deck(g, P, -13.5, 0.6, -28.5, -14.5, TOP);
    rail(g, [[9, 5.4], [9, 13], [-13, 13]].slice(0, 1).concat([[9, 6]]), TOP); // prettier-ignore
    rail(
      g,
      [
        [9, 12.2],
        [9, 13],
        [-6, 13],
      ],
      TOP,
    );
    rail(g, [[9, -7.6], [9, -10.6]], TOP), rail(g, [[9, -13], [9, -14.5], [0.6, -14.5], [0.6, -28.5], [-9, -28.5]], TOP); // prettier-ignore
  });
  P.part('lower deck', { near: 170, close: 20 }, (g) => {
    deck(g, P, 9, 17.2, -7.6, 5.4, LOW, 0xa5845a);
    // broad steps down to it, to sit on
    for (let i = 0; i < 5; i++) g.ink('teak', 0x8f7048, { age: 0.35 }).box(9.35 + i * 0.6, LOW, -1.1, 0.6, (TOP - LOW) * (1 - (i + 1) / 6), 9); // prettier-ignore
    (rail(
      g,
      [
        [9.1, 5.4],
        [17.2, 5.4],
        [17.2, -2.8],
      ],
      LOW,
    ),
      rail(
        g,
        [
          [17.2, -6.6],
          [17.2, -7.6],
          [9.1, -7.6],
        ],
        LOW,
      ));
  });
  P.part('frame', { near: 200, close: 18 }, (g) => g.at(16.5, LOW, -4.7, 180 - LOOK, 1, (g) => frame(g, P)));
  // a net to lie in over the slope
  P.part('net', { near: 90, close: 14 }, (g) => {
    const x0 = 9, x1 = 14.2, z0 = 6.2, z1 = 12, y = TOP - 0.1, n = g.fine ? 26 : g.level ? 12 : 4, sag = (u, v) => y - 1.3 * u * (1 - u) * v * (1 - v) * 4 * 0.45; // prettier-ignore
    g.ink('teak', POST, { age: 0.5 });
    for (const [x, z] of [[x1, z0], [x1, z1]]) { const d = P.ground(x, z) - 0.5; g.box(x, d, z, 0.2, y + 0.1 - d, 0.2); } // prettier-ignore
    g.beam([x0, y, z0], [x1, y, z0], 0.14, 0.14)
      .beam([x0, y, z1], [x1, y, z1], 0.14, 0.14)
      .beam([x1, y, z0], [x1, y, z1], 0.14, 0.14);
    if (!g.level) return;
    g.solid(false).ink('rope', 0xe6dfcb);
    for (let i = 1; i < n; i++)
      for (const w of [0, 1]) g.tube(Array.from({ length: 7 }, (_, k) => { const a = i / n, b = k / 6, [u, v] = w ? [a, b] : [b, a]; return [x0 + (x1 - x0) * u, sag(u, v), z0 + (z1 - z0) * v, 0.012]; }), 3); // prettier-ignore
  });
  P.bump({ floors: Array.from({ length: 16 }, (_, k) => { const u = (k % 4) / 4, v = (k >> 2) / 4, q = (a, b) => [9 + 5.2 * a, TOP - 0.1 - 2.34 * a * (1 - a) * b * (1 - b), 6.2 + 5.8 * b], d = 0.25; return [[q(u, v), q(u, v + d), q(u + d, v + d)], [q(u, v), q(u + d, v + d), q(u + d, v)]]; }).flat() }); // prettier-ignore
  P.part('nest', { near: 90, close: 14 }, (g) => {
    g.at(12.6, TOP - 0.05, -11.8, 0, 1, nest);
    g.ink('teak', WOOD, { age: 0.35 })
      .box(10, TOP - 0.08, -11.8, 2.4, 0.08, 1.3, { under: true })
      .ink('teak', POST, { age: 0.5 });
    for (const [x, z] of [[11.6, -13], [11.6, -10.6], [13.8, -13], [13.8, -10.6]]) { const d = P.ground(x, z) - 0.5; g.box(x, d, z, 0.18, TOP - 0.1 - d, 0.18); } // prettier-ignore
    (rail(
      g,
      [
        [9, -11.15],
        [11, -11.15],
      ],
      TOP,
    ),
      rail(
        g,
        [
          [9, -12.45],
          [11, -12.45],
        ],
        TOP,
      ));
  });
  P.part('coffee', { near: 150, close: 16 }, (g) => g.at(-10.4, TOP, -22.5, 0, 1, (g) => hut(g, P)));
  P.part('tables', { near: 90, close: 14 }, (g) => {
    for (const [x, z] of [
      [-2.2, -26],
      [-2.2, -22.6],
      [-2.2, -19.2],
    ]) {
      g.ink('teak', 0x8a6540, { age: 0.35 })
        .box(x, TOP + 0.68, z, 0.8, 0.06, 1.5, { under: true })
        .box(x, TOP, z, 0.12, 0.68, 1);
      for (const s of [-1, 1])
        g.box(x + s * 0.8, TOP + 0.4, z, 0.32, 0.05, 1.5, { under: true }).box(x + s * 0.8, TOP, z, 0.2, 0.4, 1.1);
      if (g.fine) for (const [u, v] of [[0.2, 0.4], [-0.2, -0.35]]) g.ink('glass', 0x9a6a3a).round([[0, 0.75 + TOP], [0.032, 0.75 + TOP], [0.036, 0.85 + TOP]], 8, { at: [x + u, z + v] }).ink('glaze', 0xeeeae0).round([[0, 0.745 + TOP], [0.1, 0.76 + TOP]], 12, { at: [x + u, z + v - 0.2] }); // prettier-ignore
    }
    // benches along the back of the deck
    for (const z of [-10, 6, 10]) g.ink('teak', 0x84603c, { age: 0.4 }).box(-12.4, TOP + 0.4, z, 0.5, 0.07, 3, { under: true }).box(-12.4, TOP, z - 1.1, 0.4, 0.4, 0.1).box(-12.4, TOP, z + 1.1, 0.4, 0.4, 0.1); // prettier-ignore
  });
  // mats and low tables, where people sit on the boards with their coffee
  const MATS = [[-1.5, 8.6, 6], [3.4, -9.2, -8], [-7.4, 4.6, 3], [-6.8, -8.8, -4], [-1.8, -3.4, 5]]; // prettier-ignore
  P.copies('mats', { near: 60, close: 12, solid: 'floor' }, (g) => {
    g.ink('bamboo', COPY, { age: 0.2 }).box(0, 0, 0, 3, 0.025, 2.4);
    g.ink('teak', 0x7a5636, { age: 0.3 }).box(0, 0.3, 0, 0.95, 0.05, 0.6, { under: true });
    for (const x of [-0.4, 0.4]) g.box(x, 0, 0, 0.07, 0.3, 0.5);
    if (!g.level) return;
    for (const [x, z, c] of [[-0.95, 0.5, 0xb8472f], [0.95, 0.4, 0xd9c08a], [0.9, -0.6, 0x3f7a78], [-0.9, -0.55, 0x8a4a6a]]) g.ink('cloth', c, { p: 0 }).ball(x, 0.1, z, 0.3, 0.1, 0.3, 10); // prettier-ignore
    if (g.fine) for (const [x, z] of [[-0.2, 0.1], [0.25, -0.1]]) g.ink('glass', 0x9a6a3a).round([[0, 0.35], [0.03, 0.35], [0.036, 0.45]], 8, { at: [x, z] }).ink('steel', 0xc8ccd0).round([[0, 0.35], [0.05, 0.35], [0.05, 0.5], [0.03, 0.53], [0, 0.53]], 10, { at: [0, 0.18] }); // prettier-ignore
  }, MATS.map(([x, z, t], i) => [x, TOP, z, 90 + t, 1, [0xc9a86a, 0xa8683a, 0x6f8a58][i % 3]])); // prettier-ignore
  // plants in pots along the edge and the back
  P.copies('pots', { near: 50, far: 260, solid: true }, (g) => pot(g, 0.62), [[-12.8, 12.4], [-6.6, 12.5], [8.5, -14], [1.1, -13.9], [-12.9, -13.8], [8.5, 12.5], [-12.9, 2.2], [-12.9, -6.2]].map(([x, z], i) => [x, TOP, z, i * 50, 0.85 + 0.3 * dice(i, 8)])); // prettier-ignore
  P.part('notice', { near: 70, close: 10 }, (g) =>
    g.at(-12.9, TOP, 3.9, 90, 1, (g) => {
      g.ink('teak', POST, { age: 0.5 }).both((g) => g.box(0.95, 0, 0, 0.1, 1.9, 0.1));
      P.sign(g.push().move(0, 0.85, 0.06), ['ตะวันขึ้นราวหกโมงครึ่ง', 'SUNRISE ABOUT HALF PAST SIX', 'เก็บขยะกลับด้วยนะคะ · TAKE YOUR RUBBISH DOWN'], 1.8, 0.95, { back: 0x2f4a3a, ink: 0xf4e8c8 }); // prettier-ignore
      g.pop();
    }),
  );
  P.part('steps', { near: 160, close: 16 }, (g) => {
    steps(g, -20.5, CAMP, -13.4, TOP, -2, 4.4);
    // the way up from where the cars stop
    for (let i = 0; i < 26; i++) {
      const t = (i + 0.5) / 26, z = 78 - 33 * t, x = -26.5 - 4.5 * sin((t * PI) / 2), y = max(P.ground(x, z), 0) + 0.05; // prettier-ignore
      g.ink('mud', 0x9a7350, { age: 0.3 }).box(x, y - 0.5, z, 2.2, 0.5, 1.32);
      if (g.level) g.ink('bark', 0x6a553c, { age: 0.5 }).tube([[x - 1.2, y - 0.03, z + 0.6, 0.08], [x + 1.2, y - 0.03, z + 0.6, 0.07]], 6); // prettier-ignore
    }
  });
  // ---- the tents ----
  const COL = [0xd8602a, 0x2f7f8a, 0x7a9a3a, 0xd8a428, 0x4a5f9a, 0xa8443c];
  P.copies('boards under the tents', { near: 60, far: 500, close: 0, solid: true }, (g) => g.ink('teak', 0x8f7850, { age: 0.6 }).box(0, -0.4, 0.3, 3, 0.52, 3.9), TENTS.map(([x, z, r]) => [x, CAMP, z, 90 + (r - 0.5) * 14])); // prettier-ignore
  P.copies('tents', { near: 80, close: 15, far: 900, solid: true }, tent, TENTS.map(([x, z, r], i) => [x, CAMP + 0.12, z, 90 + (r - 0.5) * 14, 0.94 + 0.12 * r, COL[(i * 5 + round(r * 3)) % 6]])); // prettier-ignore
  const CHAIRS = TENTS.filter((_, i) => i % 3 !== 1).flatMap(([x, z, r], i) => [[x + 2.8, CAMP, z - 0.7 + r, 78 + 20 * r, 1, COL[(i + 2) % 6]], [x + 2.7, CAMP, z + 0.5 + r, 92, 1, COL[(i + 4) % 6]]]).slice(0, 16); // prettier-ignore
  P.copies('chairs', { near: 45, close: 10, far: 220 }, chair, CHAIRS);
  P.part('camp', { near: 120, close: 16 }, (g) => {
    // lanterns on posts, the arch at the top of the path
    g.ink('teak', POST, { age: 0.5 });
    g.at(-31, CAMP, 45.5, 0, 1, (g) => {
      g.both((g) => g.box(1.9, -0.6, 0, 0.22, 3.6, 0.22)).box(0, 2.9, 0, 4.8, 0.2, 0.26, { under: true });
      P.sign(g.push().move(0, 2.45, 0.02), ['จุดชมวิวเสม็ดนางชี', 'SAMET NANGSHE VIEWPOINT'], 3.4, 0.62, { back: 0x4a3826, ink: 0xf6ead0, night: 0.8, both: true }); // prettier-ignore
      g.pop();
    });
    for (const [x, z] of [
      [-20.8, 2.9],
      [-20.8, -2.9],
    ])
      g.at(x, CAMP, z, 0, 1, (g) => pot(g, 0.6));
    // the fire that burned last night, stones and ash, logs round it
    g.at(-29.3, CAMP, -0.6, 0, 1, (g) => {
      for (let i = 0; i < 11; i++)
        g.ink('rock', 0x7a736a, { age: 0.7 }).ball(0.7 * sin(i * 0.571), 0.06, 0.7 * cos(i * 0.571), 0.17, 0.13, 0.15, 7);
      g.ink('mud', 0x4a4540).ball(0, 0, 0, 0.6, 0.09, 0.6, 10);
      for (let i = 0; i < 4; i++) g.ink('bark', 0x2f2823).tube([[0.5 * sin(i * 1.6), 0.05, 0.5 * cos(i * 1.6), 0.05], [-0.1 * sin(i * 1.6), 0.22, -0.1 * cos(i * 1.6), 0.045]], 6); // prettier-ignore
      for (const a of [40, 160, 280]) g.at(0, 0, 0, a, 1, (g) => g.ink('bark', 0x6a553c, { age: 0.5 }).tube([[-0.9, 0.19, 1.9, 0.2], [0.9, 0.19, 1.85, 0.18]], 9, { caps: true })); // prettier-ignore
    });
  });
  P.copies('telescopes', { near: 60, far: 300, solid: true }, telescope, [
    [8.2, TOP, 5.2, 90],
    [8.2, TOP, -9.2, 76],
  ]);
  P.part('flag', { near: 200 }, (g) => g.at(-15.6, 3.4, -9.5, 0, 1, (g) => flag(g, 7, 1.8)));
  P.copies('shuttles', { near: 90, far: 500, solid: true }, (g) => minibus(g, COPY), [[-36.6, 0.25, 91, 178, 1, 0xe8e6de], [-33.2, 0.25, 91.6, 182, 1, 0x9aa8b0]]); // prettier-ignore
  // the foot of the hill: a roof, benches, the board with the times, one pickup that is being washed
  const LOW_Y = -223.38;
  P.part('halt', { near: 120, close: 16 }, (g) => g.at(608, LOW_Y, 393.6, 180, 1, (g) => {
    g.ink('concrete', 0xb4aa98, { age: 0.5 }).box(0, -0.3, 0, 6.4, 0.42, 3.2);
    g.ink('teak', POST, { age: 0.5 });
    for (const x of [-2.9, 0, 2.9]) for (const z of [-1.35, 1.35]) g.box(x, 0.12, z, 0.14, 2.5 - z * 0.14, 0.14);
    for (const s of [-1, 1]) g.quad(...(s > 0 ? [[-3.5, 2.42, 2], [3.5, 2.42, 2], [3.5, 3.0, -2], [-3.5, 3.0, -2]] : [[-3.5, 2.97, -2], [3.5, 2.97, -2], [3.5, 2.39, 2], [-3.5, 2.39, 2]])); // prettier-ignore
    g.ink('iron', 0x7a8a8c, { age: 0.6 }).quad([-3.6, 2.46, 2.1], [3.6, 2.46, 2.1], [3.6, 3.06, -2.1], [-3.6, 3.06, -2.1]);
    g.ink('teak', 0x84603c, { age: 0.4 }).box(0, 0.5, -1.1, 5.4, 0.07, 0.46, { under: true });
    for (const x of [-2.4, 0, 2.4]) g.box(x, 0.12, -1.1, 0.1, 0.4, 0.4);
    g.at(0, 1.72, 1.52, 0, 1, (g) => P.sign(g, ['รถขึ้นจุดชมวิวเสม็ดนางชี', 'PICKUPS TO THE VIEWPOINT'], 4.4, 0.62, { back: 0x2f4a3a, ink: 0xf4e8c8, night: 0.9 })); // prettier-ignore
    g.at(2.1, 1.0, -1.3, 0, 1, (g) => P.sign(g, ['รถออกทุกสองนาที', 'EVERY FEW MINUTES'], 1.3, 0.5, { back: 0xf0ead8, ink: 0x3a3026 })); // prettier-ignore
  })); // prettier-ignore
  P.copies('pickups at rest', { near: 90, far: 400, solid: true }, (g) => pickup(g, COPY, true), [
    [599.4, LOW_Y, 391.6, 160, 1, 0x4a6a4a],
  ]);
  P.lamp(608, LOW_Y + 2.2, 392.6, 0.6);
  P.seat([[606.4, 180], [607.6, 180], [609.6, 180]].map(([x, t]) => [x, LOW_Y + 0.57, 394.7, t]), { hours: [4, 18] }); // prettier-ignore
  P.crowd(613, 391, 3, 1.2, { y: LOW_Y, hours: [4.2, 17.5] });
  // ---- light before the sun ----
  bulbs(P, 'bulbs', [[[-13, 12.6], [8.6, 12.6]], [[-13, -14], [8.6, -14]], [[0.2, -28], [0.2, -15]]], { y: () => TOP, h: 2.7, every: 7, light: 0.3, near: 200 }); // prettier-ignore
  for (const [x, z] of [
    [-29.6, -28],
    [-29.6, 14],
    [-29.6, 34],
  ])
    P.lamp(x, CAMP + 1.2, z, 0.3, 0xffb060);
  P.lamp(-8, TOP + 2.3, -22.5, 0.5);
  (P.lamp(-30, 6, 60, 0.3), P.lamp(-20, 4, 84, 0.4));
  // ---- trees at the sides, as frames for the bay ----
  for (const [k, x, z, h] of [['mango', 5, 27, 7], ['shower', -9, 24, 6.5], ['fig', 4, -40, 9], ['mango', -12, -38, 7], ['bamboo', 12, 36, 8], ['bamboo', 14, -44, 8]]) P.tree(k, x, z, h, { lamp: 0 }); // prettier-ignore
  // ---- who is there: a crowd at dawn, few by day, some again for the evening ----
  const T = 90; // turn towards the bay
  const DAWN = [5.2, 8.4], EVE = [16.5, 18.8], snap = { share: 0.35, hours: [6.2, 7.6] }; // prettier-ignore
  P.crowd(7.4, -5, 4, 1.1, { y: TOP, turn: T, hours: DAWN, snap });
  P.crowd(6.4, 9.4, 5, 1.7, { y: TOP, turn: T, hours: DAWN, snap });
  P.crowd(5, -11, 5, 1.8, { y: TOP, turn: T, hours: DAWN, snap });
  P.crowd(14.8, 2.8, 5, 1.7, { y: LOW, turn: T, hours: DAWN, snap });
  P.crowd(-6.4, -22.5, 3, 1, { y: TOP, turn: -90, hours: [5, 10] });
  P.crowd(4.5, 1.6, 3, 1.4, { y: TOP, turn: T, hours: [8.4, 16.5] });
  P.crowd(6, -10, 6, 2, { y: TOP, turn: T, hours: EVE, snap: { share: 0.3, hours: EVE } });
  P.seat([[-3.0, -26, 90], [-1.4, -22.3, -90], [-3.0, -19.4, 90], [-3.0, -22.9, 90]].map(([x, z, t]) => [x, TOP + 0.45, z, t]), { hours: [5.4, 18] }); // prettier-ignore
  P.seat([[10, -4.8, 90], [10, -4.1, 90], [10.6, 1.8, 90], [11.2, 0.6, 90], [11.2, 1.3, 90]].map(([x, z, t]) => [x, LOW + (TOP - LOW) * (1 - (round((x - 9.35) / 0.6) + 1) / 6), z, t]), { hours: DAWN }); // prettier-ignore
  P.seat(
    CHAIRS.slice(0, 11).map(([x, y, z, t]) => [x, y + 0.38, z, t]),
    { hours: [5, 8] },
  );
  P.seat(MATS.slice(0, 4).flatMap(([x, z]) => [[x + 0.1, z + 0.95], [x + 0.1, z - 0.9]]).map(([x, z]) => [x, TOP + 0.2, z, T]), { hours: [5, 9.5] }); // prettier-ignore
  // on the edge of the lower deck, the legs under the rail over the slope: at dawn, and again for the evening
  for (const [k, hours] of [DAWN, EVE].entries())
    guests(
      P,
      [16.9, 1],
      hours,
      (folk, say) =>
      [4.5, 3.75, 1.1, 0.4].slice(k).forEach((z, i) => say({ ...country(P, 16.98, LOW - 0.42, z, 90), id: `samet edge ${k} ${i}`, sit: 0.42, role: 'tourist', wear: { gear: 0 } })), // prettier-ignore
    );
  P.crowd(-10.4, -22.5, 1, 0.3, { y: TOP, turn: 90, hours: [4.5, 18.5] });
  P.walk([[-26.5, 0.9, 76], [-30.6, CAMP, 45], [-29.6, CAMP, 20], [-22, CAMP, -2]], { width: 1.2, perMetre: 0.07, hours: [4.6, 9.5] }); // prettier-ignore
  P.sound('birds', 30, -6, 20, { r: 120 });
  P.sound('birds', -40, 8, -10, { r: 90 });
  // ---- to be found ----
  P.point({ id: 'dawn', name: 'The frame', local: 'กรอบรูปรับตะวัน', x: 14.9, z: -4.2, y: LOW, r: 3, kind: 'view', about: { en: 'Everybody gets one turn. Most of the year the sun comes up to the right of the great rock; from May to the beginning of August it climbs out behind it.', th: 'ทุกคนได้ถ่ายคนละรอบ เกือบทั้งปีตะวันขึ้นทางขวาของเขาลูกใหญ่ ช่วงพฤษภาถึงต้นสิงหาโผล่จากข้างหลังเขาพอดี' } }); // prettier-ignore
  P.point({ id: 'bay', name: 'Phang Nga Bay', local: 'อ่าวพังงา', x: 7, z: 3, y: TOP, r: 4, kind: 'view', about: { en: 'Mangroves first, with their creeks shining in them, then the bay and its rocks, dozens on a clear morning. The hills lie in Krabi, on the other side of the water.', th: 'ใกล้ตาคือป่าชายเลนกับลำคลองที่คดเคี้ยว ถัดไปคืออ่าวพังงากับภูเขาหินปูนนับสิบลูก ไกลสุดคือทิวเขาฝั่งกระบี่' } }); // prettier-ignore
  P.point({ id: 'coffee', name: 'Coffee before sunrise', local: 'กาแฟก่อนตะวันขึ้น', x: -7.4, z: -22.5, y: TOP, r: 3, kind: 'food', about: { en: 'Coffee through a cloth, a soft egg, rice porridge with ginger. Lit since half past four.', th: 'กาแฟถุงผ้า ไข่ลวก โจ๊กขิง เปิดไฟรอตั้งแต่ตีสี่ครึ่ง' } }); // prettier-ignore
}
