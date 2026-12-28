// The dive boat that lies at both rocks (js/th/richelieu uses it too), 17 m, bow to +z: a white wooden-looking hull with a rail, a wheelhouse with
// windows, a roof that is a sun deck, tanks in racks along both sides, crates of fins, masks on a table, wetsuits hung up to dry, a platform with a
// ladder at the stern. Its deck lies 1.13 m over the water. Also the body of a rock that is seen from miles away.
import { COPY } from '../kit/mats.js';
const { sin, cos, PI, max, min } = Math;
export const DECK = 1.13;
const L = 17,
  W = 4.3,
  WHITE = 0xf3f2ec;
const half = (t) => (W / 2) * (t < 0.5 ? 0.93 + 0.14 * t : max(0.02, 1 - ((t - 0.5) / 0.5) ** 2.4)),
  sheer = (t) => 1.62 + 0.75 * max(0, (t - 0.45) / 0.55) ** 2,
  keel = (t) => -0.75 + 1.35 * max(0, (t - 0.72) / 0.28) ** 2;
export function diveboat(g) {
  const n = g.sides(18, 8);
  g.push();
  // the hull: blue bottom, white side, a band in the boat's colour, and the bulwark from within
  const side =
    (s, a, b, off = 0) =>
    (u, q) => {
      const v = a + (b - a) * q, t = s > 0 ? 1 - u : u, y = keel(t) + (sheer(t) - keel(t)) * v; // prettier-ignore
      return [s * (half(t) * (0.3 + 0.7 * min(1, v * 1.55) ** 0.7) + off), y, (t - 0.5) * L + 0.5 * v * max(0, (t - 0.8) / 0.2)];
    };
  g.ink('glaze', 0x7a2f28)
    .sheet(side(1, 0, 0.36), n, 2)
    .sheet(side(-1, 0, 0.36), n, 2);
  g.ink('glaze', WHITE)
    .sheet(side(1, 0.36, 1), n, 2)
    .sheet(side(-1, 0.36, 1), n, 2);
  g.ink('glaze', COPY)
    .sheet(side(1, 0.79, 0.9, 0.012), n, 1)
    .sheet(side(-1, 0.79, 0.9, 0.012), n, 1);
  g.ink('plain', 0xe9e6db).both((g) =>
    g.sheet((u, q) => [(half(u) - 0.09) * 1, DECK + (sheer(u) - DECK) * q, (u - 0.5) * L], n, 1),
  );
  g.ink('teak', 0x9a6b42).both((g) => g.tube(Array.from({ length: n + 1 }, (_, i) => [half(i / n) - 0.04, sheer(i / n), (i / n - 0.5) * L, 0.065]), 6)); // prettier-ignore
  g.ink('teak', 0xb58d62, { q: 1 }).flat([...Array.from({ length: n + 1 }, (_, i) => [half(i / n) - 0.05, (i / n - 0.5) * L]), ...Array.from({ length: n + 1 }, (_, i) => [-half(1 - i / n) + 0.05, (0.5 - i / n) * L])], DECK); // prettier-ignore
  // the stern: closed under the deck, a gap in the bulwark, a platform just over the water and a ladder into it
  const a = half(0) - 0.02;
  g.ink('glaze', WHITE).quad([-a, DECK, -L / 2], [a, DECK, -L / 2], [a * 0.42, -0.6, -L / 2], [-a * 0.42, -0.6, -L / 2]);
  for (const s of [-1, 1]) g.box(s * (a - 0.42), DECK, -L / 2 + 0.04, 0.84, 0.49, 0.08);
  g.ink('teak', 0xa47c54, { q: 1 }).box(0, 0.32, -L / 2 - 0.55, 3, 0.08, 1.1, { under: true });
  for (let i = 0; i < 2; i++) g.box(0, 0.6 + i * 0.27, -L / 2 - 0.36 + i * 0.22, 1.1, 0.05, 0.24, { under: true });
  g.ink('steel');
  for (const x of [0.75, 1.2]) g.tube([[x, 1.25, -L / 2 - 0.95, 0.025], [x, 0.3, -L / 2 - 1.12, 0.025], [x, -1.5, -L / 2 - 1.3, 0.025]], 6); // prettier-ignore
  for (let i = 0; i < 6; i++) g.tube([[0.75, 0.15 - i * 0.29, -L / 2 - 1.13 - i * 0.03, 0.02], [1.2, 0.15 - i * 0.29, -L / 2 - 1.13 - i * 0.03, 0.02]], 5); // prettier-ignore
  // the wheelhouse, its front leaning back
  const h0 = DECK, h1 = 3.36, z0 = 1.7, z1 = 4.5, z2 = 4.0, w = 1.28; // prettier-ignore
  const wall = (y) => z1 + (z2 - z1) * ((y - h0) / (h1 - h0));
  g.ink('glaze', WHITE).quad([-w, h0, z1], [w, h0, z1], [w, h1, z2], [-w, h1, z2]);
  g.quad([w, h0, z1], [w, h0, z0], [w, h1, z0], [w, h1, z2]).quad([-w, h0, z0], [-w, h0, z1], [-w, h1, z2], [-w, h1, z0]);
  g.quad([w, h0, z0], [-w, h0, z0], [-w, h1, z0], [w, h1, z0]);
  const e = 0.015, pane = (x0, x1) => g.quad([x0, 2.1, wall(2.1) + e], [x1, 2.1, wall(2.1) + e], [x1, 3.02, wall(3.02) + e], [x0, 3.02, wall(3.02) + e]); // prettier-ignore
  g.ink('glass', 0x23343c);
  for (const x of [-0.8, 0, 0.8]) pane(x - 0.35, x + 0.35);
  for (const [p, q] of [
    [2.05, 2.85],
    [3.0, 3.85],
  ]) {
    // prettier-ignore
    g.quad([w + e, 2.1, q], [w + e, 2.1, p], [w + e, 3.02, p], [w + e, 3.02, min(q, wall(3.02) - 0.1)]);
    g.quad([-w - e, 2.1, p], [-w - e, 2.1, q], [-w - e, 3.02, min(q, wall(3.02) - 0.1)], [-w - e, 3.02, p]);
  }
  g.ink('teak', 0x8a5a34).quad([0.95, h0, z0 - e], [0.2, h0, z0 - e], [0.2, 3.05, z0 - e], [0.95, 3.05, z0 - e]);
  g.ink('glass', 0x23343c).quad(
    [0.82, 2.2, z0 - e * 2],
    [0.33, 2.2, z0 - e * 2],
    [0.33, 2.85, z0 - e * 2],
    [0.82, 2.85, z0 - e * 2],
  );
  g.ink('glaze', COPY).box(0, 1.55, z1 - 0.06, w * 2 + 0.06, 0.1, 0.1);
  // posts and the roof, which is a sun deck with a rail; its edge has the boat's colour
  const post = [-7.6, -5.3, -3, -0.7, 1.6];
  g.ink('glaze', WHITE).both((g) => { for (const z of post) g.tube([[W / 2 - 0.16, 1.5, z, 0.035], [W / 2 - 0.2, h1, z, 0.035]], 7); }); // prettier-ignore
  g.ink('plain', 0xf6f5f0).box(0, h1, -1.6, W - 0.1, 0.09, 12.9, { under: true });
  g.ink('glaze', COPY).both((g) => g.box(W / 2 - 0.04, h1 - 0.05, -1.6, 0.05, 0.19, 12.9, { under: true }));
  g.box(0, h1 - 0.05, 4.87, W - 0.1, 0.19, 0.05, { under: true }).box(0, h1 - 0.05, -8.07, W - 0.1, 0.19, 0.05, { under: true });
  const rail = (y, r) => g.tube([[W / 2 - 0.15, y, 1.5, r], [W / 2 - 0.15, y, -7.9, r], [-W / 2 + 0.15, y, -7.9, r], [-W / 2 + 0.15, y, 1.5, r]], 6); // prettier-ignore
  g.ink('steel');
  rail(4.35, 0.022);
  rail(3.92, 0.014);
  g.both((g) => { for (const z of [-7.9, -5.6, -3.2, -0.8, 1.5]) g.tube([[W / 2 - 0.15, 3.42, z, 0.02], [W / 2 - 0.15, 4.35, z, 0.02]], 6); }); // prettier-ignore
  // the rail of the bow
  g.both((g) => {
    const at = (t, y) => [half(t) * 0.94, sheer(t) + y, (t - 0.5) * L, 0.02];
    g.tube([at(0.74, 0), at(0.76, 0.62), at(0.84, 0.66), at(0.92, 0.7), at(0.985, 0.72)], 6);
    for (const t of [0.84, 0.92, 0.985]) g.tube([at(t, 0), at(t, 0.66 + (t - 0.84) * 0.4)], 5);
  });
  // mast, the flag of divers over the wheelhouse, that of the country at the stern
  g.tube([[0, 3.4, 3, 0.04], [0, 6.1, 3, 0.02]], 7).tube([[-0.7, 5.2, 3, 0.012], [0.7, 5.2, 3, 0.012]], 5).tube([[0, 1.6, -8.4, 0.02], [0, 1.7, -8.42, 0.02], [0, 3.2, -8.8, 0.014]], 6); // prettier-ignore
  // a flag blows aft: [from, to] as shares of its height, colour
  const at = (p, t) => (typeof p === 'function' ? p(t) : p);
  const flag = (x, y, z, l, h, rows) => {
    for (const [p, q, c] of rows) {
      const f = (back) => (u, v) => { const t = back ? 1 - u : u; return [x + 0.09 * sin(t * 7) * t, y + h * (at(p, t) + (at(q, t) - at(p, t)) * v) - 0.16 * t * t, z - l * t]; }; // prettier-ignore
      g.ink('cloth', c).sheet(f(false), 6, 1).sheet(f(true), 6, 1);
    }
  };
  const low = (t) => max(0, 0.86 - t), high = (t) => min(1, 1.14 - t); // prettier-ignore
  flag(0, 5.35, 2.98, 0.95, 0.62, [[0, low, 0xc8202c], [low, high, 0xf4f4f0], [high, 1, 0xc8202c]]); // prettier-ignore
  flag(0, 2.62, -8.68, 0.9, 0.58, [[0, 1 / 6, 0xb3202e], [1 / 6, 1 / 3, 0xf4f4f0], [1 / 3, 2 / 3, 0x2a2f5c], [2 / 3, 5 / 6, 0xf4f4f0], [5 / 6, 1, 0xb3202e]]); // prettier-ignore
  // benches with the tanks standing behind them in their racks
  const TANK = [0xe6c22c, 0xc9ced2, 0xe6c22c, 0x2f7fb8, 0xc9ced2, 0xe6c22c, 0xd9dcdc];
  for (const s of [-1, 1]) {
    g.ink('teak', 0xa87c50, { q: 1 }).box(s * 1.5, 1.52, -3.2, 0.44, 0.06, 7.2, { under: true });
    g.ink('plain', 0xdedbd0).box(s * 1.42, DECK, -3.2, 0.06, 0.39, 7.1);
    g.ink('teak', 0x8f6841).box(s * 1.7, 1.98, -3.2, 0.05, 0.08, 7.2, { under: true });
    for (let i = 0; i < 15; i++) {
      const z = -6.55 + i * 0.48, x = s * 1.83; // prettier-ignore
      if ((i * 7 + (s > 0 ? 3 : 0)) % 8 === 0) continue; // out with its diver
      g.ink('glaze', TANK[(i * 3 + (s > 0 ? 2 : 0)) % 7]).tube([[x, 1.5, z, 0.088], [x, 2.06, z, 0.09], [x, 2.13, z, 0.07], [x, 2.17, z, 0.03]], g.sides(9, 5)); // prettier-ignore
      g.ink('metal', 0x24282c).tube([[x, 2.15, z, 0.026], [x, 2.25, z, 0.026]], 6).tube([[x - 0.05, 2.22, z, 0.02], [x + 0.06, 2.22, z, 0.02]], 5); // prettier-ignore
      if (!g.level || i % 3) continue;
      // a vest on the tank with its regulator hanging down
      const c = [0x2f7fb8, 0xd8452f, 0x3a3f46][((i / 3) % 3) | 0];
      g.ink('cloth', 0x202328).box(x - s * 0.17, 1.6, z, 0.12, 0.5, 0.36, { under: true }).ink('cloth', c).box(x - s * 0.24, 1.66, z - 0.11, 0.05, 0.36, 0.1).box(x - s * 0.24, 1.66, z + 0.11, 0.05, 0.36, 0.1); // prettier-ignore
      g.ink('plain', 0x17191c).tube([[x, 2.22, z, 0.012], [x - s * 0.2, 2.3, z + 0.1, 0.012], [x - s * 0.3, 2.02, z + 0.2, 0.012], [x - s * 0.29, 1.62, z + 0.2, 0.012]], 5).ball(x - s * 0.29, 1.62, z + 0.2, 0.035, 0.035, 0.025, 7); // prettier-ignore
    }
  }
  // crates with fins, one tub with masks, a table with a water urn, towels and a slate
  const crate = (x, z, c) => {
    for (const s of [-1, 1]) g.ink('plain', c).box(x + s * 0.3, DECK, z, 0.03, 0.34, 0.42).box(x, DECK, z + s * 0.2, 0.6, 0.34, 0.03); // prettier-ignore
  };
  crate(-0.1, -5.7, 0x2f6fae);
  crate(0.02, -5.15, 0xd8a02c);
  if (g.level) {
    const fin = (x, z, turn, lean, c) => g.at(x, DECK + 0.08, z, turn, 1, (g) => { g.tilt(lean).ink('plain', c).box(0, 0, 0, 0.11, 0.24, 0.07, { top: 1.2 }).box(0, 0.24, 0, 0.15, 0.36, 0.022, { top: 1.35 }).ink('plain', 0x1a1c1f).box(0, 0.24, 0.016, 0.03, 0.36, 0.012).box(0.06, 0.24, 0.012, 0.02, 0.35, 0.02).box(-0.06, 0.24, 0.012, 0.02, 0.35, 0.02); }); // prettier-ignore
    const F = [0xe6c22c, 0x2f7fb8, 0x1c1e22, 0xd8452f, 0x1fa0a0];
    for (let i = 0; i < 9; i++) fin(-0.32 + (i % 5) * 0.12, -5.78 + (i > 4 ? 0.6 : 0) + 0.03 * (i % 3), 20 * sin(i * 5), 12 * sin(i * 3 + 1), F[(i >> 1) % 5]); // prettier-ignore
    const mask = (x, y, z, turn, c) => g.at(x, y, z, turn, 1, (g) => { g.ink('plain', c).box(0, 0, 0, 0.17, 0.09, 0.06).ink('glass', 0x3a5560).box(-0.042, 0.015, 0.032, 0.066, 0.06, 0.008).box(0.042, 0.015, 0.032, 0.066, 0.06, 0.008).ink('plain', 0x1a1c1f).tube([[0.085, 0.045, -0.02, 0.009], [0.06, 0.03, -0.14, 0.009], [-0.06, 0.03, -0.14, 0.009], [-0.085, 0.045, -0.02, 0.009]], 4).tube([[0.11, 0, -0.05, 0.012], [0.12, 0.01, 0.12, 0.012], [0.12, 0.03, 0.27, 0.012]], 5); }); // prettier-ignore
    g.ink('teak', 0xa87c50, { q: 1 }).box(0, 1.84, -3.35, 0.7, 0.05, 1.5, { under: true });
    for (const x of [-0.3, 0.3]) for (const z of [-4, -2.7]) g.ink('teak', 0x8f6841).box(x, DECK, z, 0.06, 0.72, 0.06);
    g.ink('plain', 0x1f7f8f).box(-0.05, 1.89, -3.8, 0.42, 0.02, 0.4);
    for (let i = 0; i < 5; i++)
      mask(-0.16 + (i % 2) * 0.24, 1.9 + (i > 3 ? 0.06 : 0), -3.93 + (i >> 1) * 0.17, i * 50, F[(i * 2) % 5]);
    g.ink('plain', 0xe8641e).round([[0.14, 1.89], [0.15, 2.2], [0.12, 2.26]], 12); // prettier-ignore
    g.at(0.05, 1.89, -2.85, 12, 1, (g) => g.ink('cloth', 0xf0efe8).box(0, 0, 0, 0.36, 0.07, 0.26).ink('cloth', 0xe0708a).box(0.01, 0.07, 0, 0.34, 0.06, 0.25)); // prettier-ignore
    // wetsuits on a rail before the wall of the wheelhouse, dripping
    g.ink('steel').tube(
      [
        [-1.95, 3.12, 1.35, 0.018],
        [0.1, 3.12, 1.35, 0.018],
      ],
      6,
    );
    [0x2f7fb8, 0xd8452f, 0x1fa0a0, 0xe6c22c, 0xe0708a].forEach((c, i) => {
      g.at(-1.75 + i * 0.36, 3.12, 1.35, 62 + 14 * sin(i * 4), 1, (g) => {
        g.ink('cloth', 0x1d2024);
        g.tube(
          [
            [0, 0, 0, 0.035],
            [0, -0.06, 0, 0.09],
            [0, -0.3, 0, 0.13],
            [0, -0.55, 0, 0.1],
            [0, -0.68, 0, 0.12],
          ],
          8,
        );
        for (const s of [-1, 1]) {
          g.ink('cloth', 0x1d2024).tube(
            [
              [s * 0.06, -0.62, 0, 0.075],
              [s * 0.075, -1, 0.02, 0.06],
              [s * 0.08, -1.36, 0, 0.045],
            ],
            7,
          );
          g.ink('cloth', c).tube(
            [
              [s * 0.08, -0.08, 0, 0.06],
              [s * 0.19, -0.3, 0.01, 0.052],
              [s * 0.21, -0.66, 0.04, 0.04],
            ],
            7,
          );
        }
        g.ink('cloth', c).box(0, -0.42, 0.115, 0.13, 0.24, 0.02);
      });
    });
    // a coil of rope on the foredeck, the line to the buoy, fenders, two life rings
    g.ink('rope', 0xd8c69a);
    for (let k = 0; k < 4; k++) g.tube(Array.from({ length: 15 }, (_, i) => [cos((i / 14) * 2 * PI) * (0.34 - k * 0.03), DECK + 0.035 + k * 0.055, 5.6 + sin((i / 14) * 2 * PI) * (0.34 - k * 0.03), 0.03]), 5); // prettier-ignore
    g.tube(
      [
        [0.1, sheer(0.98), 8.1, 0.022],
        [0.3, 1.2, 9.6, 0.022],
        [0.5, 0.1, 12, 0.022],
        [0.6, -1.6, 14, 0.022],
      ],
      5,
    );
    g.both((g) => { for (const z of [-6, -2, 2.4]) g.ink('plain', 0xe8641e).tube([[W / 2 + 0.1, 1.05, z, 0.03], [W / 2 + 0.12, 0.95, z, 0.11], [W / 2 + 0.12, 0.45, z, 0.11], [W / 2 + 0.1, 0.36, z, 0.04]], 8).ink('rope', 0xd8c69a).tube([[W / 2 - 0.02, 1.64, z, 0.012], [W / 2 + 0.1, 1.05, z, 0.012]], 4); }); // prettier-ignore
    g.both((g) => { for (let k = 0; k < 8; k++) g.ink('plain', k % 2 ? 0xf4f4f0 : 0xe8641e).tube([0, 0.5, 1].map((u) => { const a = ((k + u) / 8) * 2 * PI; return [W / 2 - 0.1, 3.85 + 0.27 * sin(a), -2 + 0.27 * cos(a), 0.05]; }), 6); }); // prettier-ignore
  }
  return g.pop();
}
/** a point on the deck of the boat that lies at row [x, z, turn]: metres to its left side, metres to the bow -> [x, z] of the place */
export const aboard = ([x, z, turn], u, v) => {
  const a = (turn * PI) / 180;
  return [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)];
};
/** the dive boats of a place: rows [x, z, turn, colour]. One stands on the deck, walks round the wheelhouse and along between the benches */
export function moor(P, rows) {
  P.copies('dive boats', { near: 90, far: 2600, rock: 140 }, diveboat, rows.map(([x, z, a, c]) => [x, 0, z, a, 1, c])); // prettier-ignore
  P.bump({
    boxes: rows.flatMap((r) => {
      const a = (r[2] * PI) / 180, b = (u, v, w, l, top) => [...aboard(r, u, v), a, w, l, -1, top]; // prettier-ignore
      return [b(0, -0.5, 2, 8, DECK), b(0, 3.1, 1.3, 1.4, 3.4), b(1.75, -3.2, 0.42, 3.6, 2.1), b(-1.75, -3.2, 0.42, 3.6, 2.1), b(0, -3.35, 0.35, 0.75, 1.9), b(0, -5.4, 0.35, 0.5, 1.5),
        [...aboard(r, 0, -1.6), a, 2, 6.45, 3.31, 3.45]]; // prettier-ignore
        // (the last: the roof, or the camera would rise into it)
    }),
  });
}
/** a rock whose ground is worked out nearby (js/th/animals/pinnacle.js) as one plain body for those who come from miles away, where the land knows
 *  only sea. r: metres round 0, 0 */
export function landmark(P, height, r, colour, near = 420) {
  P.part('from afar', { near, close: 0, solid: false, cast: false }, (g) => {
    if (g.level) return;
    const n = 40, m = 18; // prettier-ignore
    g.push()
      .ink('rock', colour, { q: 0.35, age: 0.5 })
      .sheet((u, v) => {
        const a = u * 2 * PI, d = r * (1 - v), x = cos(a) * d, z = sin(a) * d; // prettier-ignore
        return [x * 1.02, max(-1.5, height(x, z, false)) + 0.35, z * 1.02];
      }, n, m); // prettier-ignore
    g.pop();
  });
}
