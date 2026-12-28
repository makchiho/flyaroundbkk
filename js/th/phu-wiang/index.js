// The pits of Phu Wiang. From the open map: the road into the park, the gate, the office at the end of it. From common knowledge: the first dinosaur
// of the country was found here in 1976, a thigh as long as a man's leg; Phuwiangosaurus, 15 m; Siamotyrannus, 6.5 m; roofs over the pits, a way of
// boards round them. Guessed: where along the road the concrete ones stand, the shape of the roof. The real pits lie on the hill behind.
import { hash } from '../../land/noise.js';
import { LAST, bed, hunter, long, longneck, skeleton } from './bones.js';
import { HUNTER, NECK } from './place.js';
export { place } from './place.js';
const RX = 5.9,
  RZ = 3.2; // the pit // prettier-ignore
export function build(P) {
  // ---- the roof over the pit ----
  P.part('roof', { near: 160, close: 30 }, (g) => {
    const W = 9, D = 6.4, H = 3.7, T = 5.9; // prettier-ignore
    g.ink('concrete', 0xc9c3b4, { age: 0.5 });
    for (const x of [-7.6, -2.55, 2.55, 7.6]) for (const z of [-4.9, 4.9]) {
      g.ink('concrete', 0xc9c3b4, { age: 0.5 }).box(x, -0.2, z, 0.5, 0.75, 0.5);
      g.ink('steel', 0x4a6a58, { age: 0.4 }).box(x, 0.55, z, 0.16, H - 0.5, 0.16);
    } // prettier-ignore
    g.solid(false);
    for (const x of [-7.6, -2.55, 2.55, 7.6]) {
      g.ink('steel', 0x4a6a58, { age: 0.4 }).beam([x, H, -D], [x, T, 0], 0.12, 0.2).beam([x, H, D], [x, T, 0], 0.12, 0.2).beam([x, H + 0.1, -4.9], [x, H + 0.1, 4.9], 0.1, 0.14); // prettier-ignore
      if (g.fine) for (const s of [-1, 1]) g.beam([x, H + 0.1, 2.4 * s], [x, T - 1.0, 2.4 * s], 0.07, 0.07).beam([x, H + 0.1, 2.4 * s], [x, T - 0.1, 0], 0.07, 0.07); // prettier-ignore
    }
    if (g.fine) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const k = i / 5.2; g.ink('steel', 0x4a6a58).beam([-W, T - (T - H) * k - 0.02, D * k * s], [W, T - (T - H) * k - 0.02, D * k * s], 0.06, 0.08); } // prettier-ignore
    for (const s of [-1, 1]) {
      const A = [[-W, H, D * s], [W, H, D * s], [W, T, 0], [-W, T, 0]].map((p) => [p[0], p[1] + 0.12, p[2]]), B = A.map((p) => [p[0], p[1] - 0.05, p[2]]); // prettier-ignore
      g.ink('ribbed', 0x9a4a34, { age: 0.5 });
      s > 0 ? g.quad(...A) : g.quad(A[1], A[0], A[3], A[2]);
      g.ink('ribbed', 0xb8b4aa, { age: 0.3 });
      s > 0 ? g.quad(B[1], B[0], B[3], B[2]) : g.quad(...B);
    }
    g.solid(true);
  });
  // ---- the pit: walls of earth cut straight, the bed of rock, the way round it ----
  P.part('pit', { near: 90, close: 16 }, (g) => {
    const n = g.close ? [84, 44] : g.fine ? [42, 22] : [12, 6];
    g.ink('sandstone', 0x9c6a4e, { age: 0.55 }).sheet((u, v) => { const x = (u - 0.5) * 2 * RX, z = (0.5 - v) * 2 * RZ; return [x, -1 + bed(x, z), z]; }, ...n, { U: (u, v) => [u * 2 * RX, v * 2 * RZ] }); // prettier-ignore
    const wall = (a, b) => g.ink('sandstone', 0x8a5236, { age: 0.7 }).quad([a[0], -1.05, a[1]], [b[0], -1.05, b[1]], [b[0], 0.1, b[1]], [a[0], 0.1, a[1]]); // prettier-ignore
    const [X, Z] = [RX - 0.03, RZ - 0.03]; // a finger's breadth before the concrete of the boards
    wall([-X, -Z], [X, -Z]);
    wall([X, Z], [-X, Z]);
    wall([-X, Z], [-X, -Z]);
    wall([X, -Z], [X, Z]);
    // boards all round, on a frame
    for (const [x, z, l, w] of [
      [0, RZ + 0.95, 15.6, 1.9],
      [0, -RZ - 0.95, 15.6, 1.9],
      [-RX - 0.95, 0, 1.9, 2 * RZ],
      [RX + 0.95, 0, 1.9, 2 * RZ],
    ]) {
      // prettier-ignore
      g.ink('concrete', 0xaaa496, { age: 0.6 }).box(x, -0.3, z, l, 0.42, w);
      if (!g.close) { g.ink('teak', 0x8a7458, { q: 1, age: 0.6 }).box(x, 0.12, z, l, 0.04, w); continue; } // prettier-ignore
      const long_ = l > w, m = Math.round((long_ ? w : l) / 0.145); // prettier-ignore
      for (let i = 0; i < m; i++) { const o = ((i + 0.5) / m - 0.5) * (long_ ? w : l); g.ink('teak', [0x8a7458, 0x7c684e, 0x967f62][Math.floor(3 * hash(i, x, z))], { q: 1, age: 0.6 }).box(x + (long_ ? 0 : o), 0.12, z + (long_ ? o : 0), long_ ? l : 0.137, 0.04, long_ ? 0.137 : w); } // prettier-ignore
    }
  });
  P.part('rail', { near: 60, close: 14 }, (g) => {
    // open on the side of the road, where one steps down to the bones
    const Y = 0.16, R = [[-1.1, RZ + 0.1], [-RX - 0.1, RZ + 0.1], [-RX - 0.1, -RZ - 0.1], [RX + 0.1, -RZ - 0.1], [RX + 0.1, RZ + 0.1], [0.5, RZ + 0.1]]; // prettier-ignore
    g.ink('steel', 0xd8d4c8, { age: 0.3 });
    for (let i = 0; i + 1 < R.length; i++) {
      const [a, b] = [R[i], R[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); // prettier-ignore
      for (const y of [0.45, 0.95])
        g.tube(
          [
            [a[0], Y + y, a[1], 0.022],
            [b[0], Y + y, b[1], 0.022],
          ],
          g.sides(7, 4),
        );
      for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; g.tube([[x, Y, z, 0.022], [x, Y + 0.95, z, 0.022]], g.sides(7, 4)); } // prettier-ignore
      g.bar(
        [
          [a[0], Y, a[1]],
          [b[0], Y, b[1]],
        ],
        0.95,
      );
    }
    // three steps down
    for (let i = 0; i < 4; i++) g.ink('teak', 0x7c684e, { q: 1, age: 0.6 }).box(-0.3, -1 + 0.22 * i, RZ - 0.98 + 0.27 * i, 1.4, 0.24, 0.3); // prettier-ignore
  });
  P.part('skeleton', { near: 60, close: 14 }, (g) => g.at(0, -1, 0, 0, 1, skeleton));
  // the piece that was missing lies where it belongs, a little lighter than the rest: it was in a shoe box, not in the rock
  P.part('bone 207', { near: 40, close: 10 }, (g) => {
    const y = -1 + bed(...LAST) + 0.14;
    g.ink('sandstone', 0xa08c74, { age: 0.2 }).tube([[LAST[0] - 0.11, y, LAST[1] - 0.015, 0.108], [LAST[0], y, LAST[1], 0.17], [LAST[0] + 0.08, y, LAST[1] + 0.01, 0.185], [LAST[0] + 0.15, y, LAST[1] + 0.02, 0.12]], g.sides(12, 5), { caps: true }); // prettier-ignore
  });
  // ---- tools, numbers, a table ----
  P.part('work', { near: 40, close: 12, solid: false }, (g) => {
    const lie = (x, z) => -1 + bed(x, z);
    for (const [x, z, n] of [[-3.6, 1.15, '205'], [-1.9, 1.28, '207'], [0.6, 1.9, '188'], [3.6, -0.9, '142'], [-4.4, -1.1, '211']]) // prettier-ignore
      g.at(x, lie(x, z) + 0.02, z, 8, 1, (g) => { g.ink('paint', 0xf2ead4).box(0, 0, 0, 0.26, 0.17, 0.02); P.sign(g.push().move(0, 0.02, 0.012), [n], 0.24, 0.13, { back: 0xf2ead4, ink: 0x1c1c1c }); g.pop(); }); // prettier-ignore
    for (const [x, z, c] of [[-1.2, 2.1, 0x2f6db0], [4.4, 0.7, 0xc23a30]]) g.at(x, lie(x, z), z, 0, 1, (g) => g.ink('paint', c).round([[0.12, 0], [0.155, 0.28], [0.16, 0.28], [0.14, 0.27], [0.11, 0.03]], 14)); // prettier-ignore
    for (const [x, z, a] of [[-1.5, 1.95, 30], [-1.35, 2.0, 60], [0.4, 0.95, 100]]) g.at(x, lie(x, z) + 0.03, z, a, 1, (g) => g.ink('teak', 0xb08a50).beam([0, 0, 0], [0.2, 0, 0], 0.025, 0.02).ink('cloth', 0x2a2420).beam([0.2, 0, 0], [0.28, 0, 0], 0.05, 0.02)); // prettier-ignore
    // string across the bed, square by square
    g.ink('rope', 0xe8e0c8);
    for (const x of [-4, -2, 0, 2, 4]) g.beam([x, -0.32, -RZ], [x, -0.32, RZ], 0.006, 0.006);
    for (const z of [-1.6, 0, 1.6]) g.beam([-RX, -0.31, z], [RX, -0.31, z], 0.006, 0.006);
  });
  P.part('boards', { near: 90, close: 20 }, (g) => {
    const post = (x, z, turn, w, lines, o) => g.at(x, P.ground(x, z), z, turn, 1, (g) => {
      g.ink('teak', 0x5c4632, { q: 1, age: 0.5 }).both((g) => g.box(w / 2 - 0.1, -0.4, 0, 0.12, 1.75 + (o?.up ?? 0), 0.12));
      P.sign(g.push().move(0, 0.75 + (o?.up ?? 0), 0.08), lines, w, 0.85, { back: 0x3d2c1e, ink: 0xf2e6c8 });
      g.pop();
    }); // prettier-ignore
    post(5.2, 8.4, 0, 2.6, ['หลุมขุดค้นที่ 3', 'QUARRY 3']);
    post(-5.4, 9.2, 0, 2.2, ['ภูเวียง ๒๕๑๙', 'PHU WIANG 1976']);
  });
  // ---- the two of concrete by the road ----
  for (const [name, at, f, lines] of [
    ['long neck', NECK, longneck, ['คอยาว ๑๕ เมตร', 'LONG NECK, 15 M']],
    ['hunter', HUNTER, hunter, ['กินเนื้อ', 'ATE MEAT']],
  ])
    // prettier-ignore
    P.part(name, { near: 150, close: 26, far: 1600 }, (g) => {
      const [x, z, turn] = at;
      g.at(x, P.ground(x, z) + 0.35, z, turn, 1, (g) => {
        f(g);
        g.at(name === 'hunter' ? 0.6 : 1.4, -0.4, 2.3, 0, 1, (g) => {
          g.ink('concrete', 0xb9b2a2, { age: 0.5 }).box(0, -0.3, -0.12, 2.0, 1.1, 0.16);
          P.sign(g.push().move(0, 0.12, 0), lines, 1.8, 0.6, { back: 0x2f4a34, ink: 0xf4ecd4 });
          g.pop();
        });
      });
    });
  // ---- light, trees, people ----
  P.lamp(-2.5, 3.5, 0, 0.5, 0xffe2b0);
  P.lamp(2.5, 3.5, 0, 0.5, 0xffe2b0);
  for (const [k, x, z, h] of [['angsana', -13, -4, 11], ['angsana', 12, -8, 12], ['teak', -10, -12, 12], ['teak', 4, -13, 13], ['bamboo', 15, 3, 8], ['teak', -17, 7, 11]]) P.tree(k, x, z, h); // prettier-ignore
  P.crowd(6.9, 1.5, 2, 0.6, { y: 0.16, hours: [8, 17] });
  P.crowd(-3, -4.15, 3, 0.6, { y: 0.16, hours: [8.5, 16.5] });
  P.sound('birds', 0, 6, -14, { r: 120, gain: 0.7 });
  P.point({ id: 'pit', name: 'Quarry 3', local: 'หลุมขุดค้นที่ 3', x: 0, z: RZ + 1, y: 0.16, r: 4, kind: 'view', about: 'A long-necked dinosaur in the rock where the stream left it, some 130 million years ago. Its thigh was the first bone.' }); // prettier-ignore
}
