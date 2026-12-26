// The white lighthouse of Promthep Cape: a hall with a round end, a terrace on its roof, the tower with its gilded cap.
// x runs along the hall, the tower stands over the middle of the round end.
import { wall, frame, column } from '../kit/halls.js';
const { PI, sin, cos, round } = Math;
export const R = 5.3, LONG = 11.2, FLOOR = 0.75, HIGH = 4.3; // prettier-ignore
export const ROOF = FLOOR + HIGH + 0.35;
export const LANTERN = ROOF + 9.3;
const WHITE = 0xf6f2e8;
const white = (g, o) => g.ink('wash', WHITE, { age: 0.25, glow: 0.9, ...o }), gold = (g) => g.ink('gold', undefined, { glow: 1, age: 0.2 }); // prettier-ignore
const plan = (g, r = R, l = LONG) => { const n = g.sides(18, 6); return [...Array.from({ length: n + 1 }, (_, i) => { const a = PI / 2 - (PI * i) / n; return [r * cos(a), r * sin(a)]; }), [-l, -r], [-l, r]]; }; // prettier-ignore
/** the hall and the terrace on it */
export function hall(g) {
  const P = plan(g);
  white(g).courses(P, [
    [0.7, -1.2],
    [0.7, 0.3],
    [0.5, 0.36],
    [0.35, 0.36],
    [0.35, FLOOR - 0.12],
    [0.45, FLOOR - 0.06],
    [0.45, FLOOR],
  ]);
  g.ink('terrazzo', 0xc8b8a0).flat(P, FLOOR + 0.01);
  const o = { mat: 'wash', colour: WHITE, o: { age: 0.25, glow: 0.8 }, inside: ['paint', 0xdce6e8, { glow: 0.4 }] }, t = 0.35, win = { y: 1.0, w: 1.3, h: 2.1, arch: 1 }; // prettier-ignore
  if (g.fine) {
    for (const s of [0, 1]) g.at(-LONG / 2, FLOOR, s ? -R : R, s * 180, 1, (g) => { const H = (s ? [3.6] : [-3.6, 0, 3.6]).map((x) => ({ x, ...win })); wall(g, LONG, HIGH, t, H, o); }); // prettier-ignore
    g.at(-LONG, FLOOR, 0, -90, 1, (g) => { wall(g, R * 2, HIGH, t, [{ x: 0, y: 0, w: 2.2, h: 3.1 }, { x: -3.4, ...win }, { x: 3.4, ...win }], o); frame(g, 2.2, 3.1, { crown: 'flame', leaves: 'open', t, sill: false, doorColour: 0x2a4a6a }); }); // prettier-ignore
    const w = 2 * R * sin(PI / 12), r = R * cos(PI / 12); // prettier-ignore
    for (let i = 0; i < 6; i++) { const a = 15 + i * 30, q = (a * PI) / 180; g.at(r * sin(q), FLOOR, r * cos(q), a, 1, (g) => wall(g, w, HIGH, t, [{ x: 0, ...win }], o)); } // prettier-ignore
    // half pillars with gilded heads between the windows
    const at = (x, z, a) => g.at(x, FLOOR, z, a, 1, (g) => { white(g).box(0, 0, 0.08, 0.42, HIGH, 0.2, { no: 'zyY' }); gold(g).box(0, HIGH - 0.5, 0.1, 0.5, 0.36, 0.24, { no: 'z', under: true, top: [1.15, 1.2] }); }); // prettier-ignore
    for (let i = 0; i <= 6; i++) at(R * sin((i * PI) / 6), R * cos((i * PI) / 6), i * 30);
    for (const x of [-3.8, -7.4, -LONG + 0.25]) (at(x, R, 0), at(x, -R, 180));
  } else {
    white(g).courses(
      P,
      [
        [0, FLOOR],
        [0, FLOOR + HIGH],
      ],
      { lid: false },
    );
    g.ink('room', 0x4a6a80).quad([-LONG - 0.02, FLOOR, -1.1], [-LONG - 0.02, FLOOR, 1.1], [-LONG - 0.02, FLOOR + 3.1, 1.1], [-LONG - 0.02, FLOOR + 3.1, -1.1]); // prettier-ignore
  }
  // cornice, terrace, parapet
  const y = FLOOR + HIGH;
  white(g).courses(
    P,
    [
      [0, y - 0.12],
      [0.12, y],
      [0.12, y + 0.08],
      [0.5, y + 0.2],
      [0.5, y + 0.35],
      [0, y + 0.35],
    ],
    { lid: false },
  );
  g.ink('terrazzo', 0xc0a890, { age: 0.3 }).flat(P, ROOF).ink('paint', 0xf0ede4).flat(plan(g, R - 0.3, LONG - 0.3), y, { down: true, ao: 0.7 }); // prettier-ignore
  g.solid(true);
  // the parapet, open where the stair arrives
  const Q = plan(g, R + 0.25, LONG + 0.25), k = Q.length, rail = [[-4.4, R - 2 * R - 0.25], ...[Q[k - 2]], Q[k - 1], ...Q.slice(0, k - 2), [-2.7, -R - 0.25]].map(([x, z]) => [x, ROOF, z]); // prettier-ignore
  white(g).sweep([[-0.12, 0], [0.12, 0], [0.12, 0.25], [0.07, 0.3], [0.07, 0.62], [0.13, 0.7], [0.13, 0.82], [-0.13, 0.82], [-0.13, 0.7], [-0.07, 0.62], [-0.07, 0.3], [-0.12, 0.25], [-0.12, 0]].reverse(), rail); // prettier-ignore
  if (g.fine) rail.forEach(([x, , z], i) => { if (i > 3 && i < rail.length - 2 && i % 3) return; white(g).box(x, ROOF, z, 0.36, 1, 0.36, { under: false }); gold(g).round([[0.13, 0], [0.17, 0.12], [0.1, 0.28], [0, 0.42]].map(([r, h]) => [r, h]), 8); }); // prettier-ignore
}
/** the stair to the terrace, along the wall at the back */
export function stair(g) {
  const n = round((ROOF + 0.2) / 0.175), x0 = -LONG - 0.6, d = 0.27; // prettier-ignore
  g.ink('granite', 0xb8b0a4);
  const h = (ROOF + 0.35) / n, zc = -R - 1.25; // prettier-ignore
  if (g.fine) for (let i = 0; i < n; i++) g.box(x0 + d * (i + 0.5), -0.35, zc, d, (i + 1) * h, 1.4, { no: 'y' });
  white(g).plate([[x0, -0.8], [x0 + n * d + 1.6, -0.8], [x0 + n * d + 1.6, ROOF + 0.85], [x0 + n * d, ROOF + 0.85], [x0, 0.75]], zc - 0.7, 0.2); // prettier-ignore
  g.ink('granite', 0xb8b0a4).box(x0 + n * d + 0.8, -0.35, zc + 0.05, 1.6, ROOF + 0.35, 1.5);
  white(g).box(x0 + n * d + 1.6, -0.35, zc, 0.2, ROOF + 1.2, 1.6);
}
/** the tower, from the terrace up */
export function tower(g) {
  const n = g.sides(28, 8);
  g.push().move(0, ROOF, 0);
  white(g).round([[2.75, 0], [2.75, 0.35], [2.55, 0.45], [2.4, 0.5], [2.4, 0.95], [2.25, 1.1], [2.08, 1.15], [1.95, 3], [1.82, 5.2], [1.74, 7.3], [1.9, 7.5], [1.9, 7.62], [2.2, 7.85], [2.55, 8.1], [2.55, 8.35], [1.5, 8.35]], n); // prettier-ignore
  if (g.fine) {
    gold(g).round([[2.13, 1.12], [2.18, 1.2], [2.12, 1.3], [2.06, 1.3]], n).round([[1.78, 6.9], [1.85, 6.95], [1.85, 7.1], [1.78, 7.15]], n).round([[2.57, 8.13], [2.62, 8.18], [2.62, 8.28], [2.57, 8.33]], n); // prettier-ignore
    // ribs up the shaft, petals of gold at their feet and under the gallery
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + PI / 8; white(g).tube([[2.07 * cos(a), 1.3, 2.07 * sin(a), 0.1], [1.8 * cos(a), 5.4, 1.8 * sin(a), 0.085], [1.74 * cos(a), 6.95, 1.74 * sin(a), 0.08]], 5); } // prettier-ignore
    g.ink('petal', undefined, { glow: 0.9 })
      .round(
        [
          [2.08, 1.3],
          [2.12, 1.85],
        ],
        n,
      )
      .round(
        [
          [1.82, 7.52],
          [2.28, 7.86],
        ],
        n,
      );
    for (const [a, y] of [[180, 2], [-90, 3.4], [0, 4.6], [90, 5.8]]) g.push().turn(a).move(0, y, 2.16 - y * 0.062).ink('glass', 0x3a5a6a, { p: 0.3 }).plate([[-0.28, 0], [0.28, 0], [0.28, 0.75], [0.16, 0.95], [0, 1.05], [-0.16, 0.95], [-0.28, 0.75]], 0.04, 0.05).pop(); // prettier-ignore
    g.push().turn(-90).move(0, 0.5, 2.3).ink('teak', 0x2a4a6a).box(0, 0, 0, 0.95, 2, 0.24).pop();
    // the rail of the gallery
    g.solid(false).ink('metal', 0xe8e8e4);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; g.tube([[2.4 * cos(a), 8.35, 2.4 * sin(a), 0.025], [2.4 * cos(a), 9.35, 2.4 * sin(a), 0.025]], 4); } // prettier-ignore
    for (const y of [8.85, 9.35])
      g.tube(
        Array.from({ length: 25 }, (_, i) => [2.4 * cos((i * PI) / 12), y, 2.4 * sin((i * PI) / 12), 0.03]),
        4,
      );
    g.solid(true);
  }
  // the lantern under its gilded cap
  white(g).round(
    [
      [1.4, 8.35],
      [1.4, 8.8],
      [1.3, 8.85],
    ],
    n,
  );
  g.ink('glass', 0xc8dce0, { p: 0.75 }).round(
    [
      [1.28, 8.85],
      [1.28, 10.4],
    ],
    g.sides(16, 6),
  );
  if (g.fine) { g.ink('metal', 0x3a4448); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; g.tube([[1.3 * cos(a), 8.85, 1.3 * sin(a), 0.035], [1.3 * cos(a), 10.4, 1.3 * sin(a), 0.035]], 4); } } // prettier-ignore
  gold(g).round([[1.3, 10.36], [1.68, 10.4], [1.72, 10.5], [1.6, 10.62], [1.5, 10.9], [1.2, 11.35], [0.8, 11.7], [0.5, 11.85], [0.56, 11.98], [0.36, 12.1], [0.42, 12.25], [0.26, 12.4], [0.3, 12.52], [0.16, 12.8], [0.06, 13.8], [0.13, 13.95], [0, 14.2]], n); // prettier-ignore
  g.pop();
}
/** what is shown inside: charts, a wheel, a lamp, models under glass */
export function museum(g) {
  g.push().move(0, FLOOR + 0.01, 0);
  for (const [x, z] of [
    [-7.6, 0],
    [-4, 2.2],
    [-4, -2.2],
  ]) {
    g.ink('teak', 0x6a4426)
      .box(x, 0, z, 1.9, 0.85, 0.9)
      .ink('glass', 0xc0d0d0, { p: 0.7 })
      .box(x, 0.85, z, 1.8, 0.6, 0.8, { no: 'y' });
    // a small sailing junk under the glass
    g.ink('teak', 0x8a5a30).at(x, 0.95, z, 90, 0.13, (g) => g.loft([[1, 1.2], [0.8, 0.3], [0.3, 0]], [[-1.1, -4], [1.1, -4], [1.4, 0], [0.9, 3], [0, 4.6], [-0.9, 3], [-1.4, 0]].reverse()).ink('cloth', 0xb8502a).box(0.05, 1.3, 1, 0.06, 2.6, 2.2).box(-0.05, 1.3, -1.8, 0.06, 2.2, 1.8)); // prettier-ignore
  }
  // the wheel of a ship before the round end
  g.push().move(1.4, 0, 0).turn(-90).ink('teak', 0x5a3418).box(0, 0, 0, 0.3, 1, 0.4);
  g.ink('teak', 0x7a4a24).tube(
    Array.from({ length: 21 }, (_, i) => [0.5 * cos((i * PI) / 10), 1.3 + 0.5 * sin((i * PI) / 10), 0.26, 0.04]),
    6,
  );
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; g.tube([[0, 1.3, 0.26, 0.025], [0.7 * cos(a), 1.3 + 0.7 * sin(a), 0.26, 0.022]], 5); } // prettier-ignore
  g.ink('bronze').ball(0, 1.3, 0.26, 0.09, 0.09, 0.08, 8).pop();
  // four pillars carry the tower
  for (const [x, z] of [[1.9, 1.9], [1.9, -1.9], [-1.9, 1.9], [-1.9, -1.9]]) g.at(x, 0, z, 0, 1, (g) => column(g, 0.28, HIGH, { kind: 'round', mat: 'wash', colour: 0xf0ede4 })); // prettier-ignore
  // charts of the sea on the walls: blue sheets with an island of buff
  for (const [x, s] of [[-7.4, 1], [-3.8, 1], [-7.4, -1], [-3.8, -1]]) g.at(x, 1.1, s * (R - 0.36), s > 0 ? 180 : 0, 1, (g) => { g.ink('teak', 0x3a2a1a).box(0, 0, 0.03, 1.5, 1.7, 0.06); g.ink('paint', 0x9ac0d0).quad([-0.68, 0.07, 0.07], [0.68, 0.07, 0.07], [0.68, 1.63, 0.07], [-0.68, 1.63, 0.07]).ink('paint', 0xd8c890).plate([[-0.1, 0.3], [0.12, 0.35], [0.25, 0.7], [0.15, 1.2], [-0.05, 1.45], [-0.2, 1], [-0.28, 0.6]], 0.075, 0.005); }); // prettier-ignore
  g.pop();
}
