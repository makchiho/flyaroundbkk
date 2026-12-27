// Su Tong Pae. From the open map: the line of the bridge, the steps up the hill, where the temple stands. From articles: two metres wide, some five
// hundred with the way up, a floor of bamboo on posts that were given and are all different, about seven monks who come over at six in the morning,
// a hall with a golden image as the Burmese make them, open since 2012. Guessed: the rail, the shelter at the bend, the flags, the
// huts, how the hall on the hill looks, how high the floor lies.
import { hash } from '../../land/noise.js';
import { chong, lace } from '../mae-hong-son/shan.js';
import { buddha } from '../kit/figures.js';
import { offerings } from '../kit/halls.js';
import { stall, stilt } from '../kit/houses.js';
import { LINE, LONG, RUN, UP, WIDE, at } from './line.js';
export { place } from './place.js';
const { hypot, ceil, floor, PI, atan2, max, round } = Math;
const POLE = 0xb8985a, OLD = 0x8f7a52; // prettier-ignore
const TEMPLE = [214, 14.6, -76, -90];
const BEND = RUN[4];
/** a cane of bamboo between two points, with its knots */
const cane = (g, a, b, r = 0.035, colour = POLE) => {
  g.ink('teak', colour, { q: 1, age: 0.35 });
  const n = g.close ? 5 : 2;
  g.tube(Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n - (g.close ? 0.02 * (i % n ? 1 : 0) : 0), a[2] + ((b[2] - a[2]) * i) / n, r]), g.sides(7, 4)); // prettier-ignore
};
const shadeOf = (c, f) =>
  (Math.round(((c >> 16) & 255) * f) << 16) | (Math.round(((c >> 8) & 255) * f) << 8) | Math.round((c & 255) * f);
export function build(P) {
  const ground = (x, z) => P.ground(x, z);
  // ---- the posts: whatever people had to spare, thick and thin, short and tall, every two and a half metres ----
  const posts = [];
  const EVERY = 2.5, n = round(LONG / EVERY); // prettier-ignore
  for (let i = 0; i <= n; i++)
    for (const s of [-1, 1]) {
      const [x, y, z] = at((LONG * i) / n, s * (WIDE / 2 + 0.07)), r = 0.5 + 0.85 * hash(i, s, 3) ** 1.6, up = 0.92 + 0.5 * hash(i, s, 4) ** 2, low = ground(x, z) - 0.9; // prettier-ignore
      posts.push([
        x,
        low,
        z,
        360 * hash(i, s, 5),
        [r, y + up - low, r],
        [0x8a7a62, 0x75614a, 0x9a8c78, 0x6a5240][floor(4 * hash(i, s, 6))],
      ]);
    }
  P.copies('posts', { near: 45, close: 0, far: 420, solid: true }, (g) => g.ink('teak', 0xff00ff, { q: 1, age: 0.75 }).tube([[0, 0, 0, 0.095], [0.02, 0.5, 0.01, 0.088], [0, 1, 0, 0.08]], g.sides(8, 5), { cap: true }), posts); // prettier-ignore
  // ---- the floor: bamboo split and woven, on beams, and a rail of canes on either side ----
  for (let k = 0; k + 1 < LINE.length; k++) {
    const cuts = k === 4 ? 2 : 1;
    for (let c = 0; c < cuts; c++)
      P.part(`bridge ${k}${c || ''}`, { near: 90, close: 16 }, (g) => {
        const s0 = RUN[k] + ((RUN[k + 1] - RUN[k]) * c) / cuts, s1 = RUN[k] + ((RUN[k + 1] - RUN[k]) * (c + 1)) / cuts, m = g.fine ? max(1, ceil((s1 - s0) / 2.5)) : 1; // prettier-ignore
        // neighbouring lengths meet on the bisector of the bend, so that no gap opens there
        const edge = (s, side) => {
          const i = RUN.findIndex((r) => Math.abs(r - s) < 1e-6);
          if (i <= 0 || i >= RUN.length - 1) return at(s, side);
          const [a, b] = [at(s - 0.01, side), at(s + 0.01, side)], p = at(s), u = [(a[0] + b[0]) / 2 - p[0], (a[2] + b[2]) / 2 - p[2]], q = (side * side) / (u[0] * u[0] + u[1] * u[1]); // prettier-ignore
          return [p[0] + u[0] * q, p[1], p[2] + u[1] * q];
        };
        for (let i = 0; i < m; i++) {
          const a = s0 + ((s1 - s0) * i) / m, b = s0 + ((s1 - s0) * (i + 1)) / m, h = WIDE / 2, F = [edge(a, -h), edge(a, h), edge(b, h), edge(b, -h)].map((p) => p.slice(0, 3)); // prettier-ignore
          const mat = hash(i, k, c, 8), old = hash(i, k, c, 11), sag = !g.fine ? 0 : old > 0.6 ? 0.03 + 0.09 * (old - 0.6) : 0.012; // prettier-ignore
          // new mats are straw yellow, those that have seen a few rains grey or brown
          const tint = old > 0.86 ? 0x5e4c34 : old > 0.6 ? [0x8a7450, 0x7d6e58][floor(mat * 2)] : [0xb89c62, 0xa89064, 0xc4a86a, 0x9c8860][floor(mat * 4)]; // prettier-ignore
          const on = (u, v, up = 0) => { const l = F[0].map((q, n) => q + (F[3][n] - q) * v), r = F[1].map((q, n) => q + (F[2][n] - q) * v), wave = Math.sin(Math.PI * u) * Math.sin(Math.PI * v); return [l[0] + (r[0] - l[0]) * u, l[1] + (r[1] - l[1]) * u + up - sag * wave * (0.8 + 0.4 * Math.sin(5 * u + 9 * mat)), l[2] + (r[2] - l[2]) * u]; }; // prettier-ignore
          // every mat begins its weave somewhere else, and one in three was laid the other way about
          const o = 7 * mat, L = b - a, weave = (u, v) => (mat * 3 - floor(mat * 3) < 0.34 ? [v * L + o, u * WIDE + 3 * old] : [u * WIDE + 3 * old, v * L + o]); // prettier-ignore
          const nu = g.fine ? 5 : 1, nv = g.fine ? 3 : 1; // prettier-ignore
          for (let p = 0; p < nu; p++) {
            // where people walk, in the middle, it is darker and smoother than at the edges
            g.ink('bamboo', nu > 1 && (p === 1 || p === 2) ? shadeOf(tint, 0.86) : tint, { age: 0.32 + 0.3 * old });
            for (let q = 0; q < nv; q++) { const c4 = [[p, q], [p + 1, q], [p + 1, q + 1], [p, q + 1]].map(([x, y]) => [x / nu, y / nv]); g.quad(...c4.map(([u, v]) => on(u, v)), { U: c4.map(([u, v]) => weave(u, v)) }); } // prettier-ignore
          }
          if (g.fine) {
            // its end lies over the next one, never quite square, and frays
            const lap = [0, 1, 2, 3, 4, 5].map((q) => 1 + (0.02 + 0.1 * hash(i, k, c, 20) * (hash(i, k, c, 21) < 0.5 ? q / 5 : 1 - q / 5) + 0.035 * hash(i, k, q, 22)) / L); // prettier-ignore
            g.solid(false).ink('bamboo', shadeOf(tint, 0.93), { age: 0.4 });
            for (let q = 0; q < 5; q++) { const c4 = [[q / 5, 0.95, 0.003], [(q + 1) / 5, 0.95, 0.003], [(q + 1) / 5, lap[q + 1], 0.012], [q / 5, lap[q], 0.012]]; g.quad(...c4.map(([u, v, y]) => on(u, v, y)), { U: c4.map(([u, v]) => weave(u, v)) }); } // prettier-ignore
            g.solid(true);
            // mended: a piece laid over the hole, held by a lath
            if (hash(i, k, c, 12) < 0.3) {
              const u = 0.12 + 0.4 * hash(i, k, c, 13), v = 0.15 + 0.4 * hash(i, k, c, 14), w = 0.28 + 0.12 * mat, l = 0.2 + 0.16 * old, t = 0.05 * (mat - 0.5); // prettier-ignore
              const q = [[u, v + t], [u + w, v - t], [u + w + t * 0.5, v + l - t], [u + t * 0.5, v + l + t]]; // prettier-ignore
              g.solid(false).ink('bamboo', old > 0.6 ? 0xc8ac70 : 0x7c6440, { age: 0.4 }).quad(...q.map(([u, v]) => on(u, v, 0.014)), { U: q.map(([u, v]) => [v * L * 1.1 + 2 * o, u * WIDE * 1.1]) }); // prettier-ignore
              cane(g, on(u - 0.03, v + l * 0.5, 0.02), on(u + w + 0.03, v + l * 0.5, 0.02), 0.011);
              g.solid(true);
            }
            // straw: ends of the weave that have come loose at the edges, and what the feet have carried there
            if (g.close) {
              g.solid(false);
              for (let q = 0; q < 30; q++) {
                const side = q % 2, u = side ? 0.995 - 0.16 * hash(i, k, q, 15) ** 2 : 0.005 + 0.16 * hash(i, k, q, 15) ** 2, v = hash(i, k, q, 16), len = 0.07 + 0.16 * hash(i, k, q, 17), out = q % 3 ? 0.4 : 1; // prettier-ignore
                const p0 = on(u, v, 0.008), p1 = on(u + ((side ? 1 : -1) * len * out) / WIDE, Math.min(1, v + (len * (hash(i, k, q, 18) - 0.3)) / L), q % 3 ? 0.012 : -0.03 - 0.05 * mat); // prettier-ignore
                g.ink('bamboo', [0xd8c084, 0xb89a5c, 0x8c7448][q % 3], { age: 0.2 }).beam(p0, p1, 0.013, 0.006);
              }
              g.solid(true);
            }
          }
          g.ink('bamboo', tint, { age: 0.6 });
          const D = F.map(([x, y, z]) => [x, y - 0.07, z]);
          g.quad(D[3], D[2], D[1], D[0]).quad(D[0], D[1], F[1], F[0]).quad(D[1], D[2], F[2], F[1]).quad(D[3], D[0], F[0], F[3]);
          if (!g.fine) continue;
          // the beams under it, and laths across that hold the mats down
          for (const s of [-0.8, 0.8]) cane(g, edge(a, s).map((v, j) => (j === 1 ? v - 0.14 : v)), edge(b, s).map((v, j) => (j === 1 ? v - 0.14 : v)), 0.06, OLD); // prettier-ignore
          cane(g, D[0].map((v, j) => (j === 1 ? v - 0.06 : v)), D[1].map((v, j) => (j === 1 ? v - 0.06 : v)), 0.06, OLD); // prettier-ignore
          for (const s of [-1, 1]) {
            if (Math.abs((a + b) / 2 - BEND) < 3.4) continue; // the shelter opens here
            const lift = (p, y) => [p[0], p[1] + y, p[2]], [p, q] = [edge(a, s * 1.02), edge(b, s * 1.02)]; // prettier-ignore
            const w = 0.03 * (hash(i, k, s, 9) - 0.5);
            cane(g, lift(p, 0.86 + w), lift(q, 0.86 - w), 0.036);
            cane(g, lift(p, 0.46 - w), lift(q, 0.46 + w), 0.03, OLD);
          }
        }
        if (!g.fine)
          for (const s of [-1, 1]) {
            const [p, q] = [edge(s0, s), edge(s1, s)];
            for (const y of [0.46, 0.86]) g.ink('teak', POLE, { q: 1 }).beam([p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], 0.07, 0.07); // prettier-ignore
          }
      });
  }
  // from the lane of the village up to the floor, and down from it to the steps of the hill
  P.part('ends', { near: 90, close: 12 }, (g) => {
    const [x, y, z, a] = at(0);
    P.steps(g, { x, z, turn: a + 180, w: WIDE, y, rise: 0.17, tread: 0.32, mat: 'teak', colour: 0x8a7050, cheeks: 0 });
    // the board at the beginning, under a small roof of leaves
    g.at(x - 1.6, ground(x - 1.6, z - 3), z - 3, -80, 1, (g) => {
      g.ink('teak', 0x5a4030, { q: 1, age: 0.6 }).both((g) => g.tube([[1.45, -0.5, 0, 0.09], [1.45, 2.3, 0, 0.08]], g.sides(9, 5))); // prettier-ignore
      P.sign(g.push().move(0, 1, 0.08), ['สะพานซูตองเป้', 'SU TONG PAE BRIDGE'], 2.7, 0.95, { back: 0x4a2f1c, ink: 0xf6ead0 });
      g.pop();
      g.ink('thatch').quad([-1.8, 2.15, 0.6], [1.8, 2.15, 0.6], [1.8, 2.65, 0], [-1.8, 2.65, 0]).quad([1.8, 2.15, -0.6], [-1.8, 2.15, -0.6], [-1.8, 2.65, 0], [1.8, 2.65, 0]); // prettier-ignore
    });
  });
  // ---- the shelter at the bend: a floor as wide as the way is twice, a roof of leaves, a bench on two sides ----
  const [, Y] = at(BEND), T = 100; // prettier-ignore
  P.part('shelter', { near: 110, close: 14 }, (g) =>
    g.at(0, Y - 0.005, 0, T, 1, (g) => {
      g.ink('bamboo', 0xb09560, { age: 0.4 }).box(0, -0.08, 0, 5.4, 0.08, 5.4, { under: true });
      for (const x of [-2.6, 0, 2.6]) for (const z of [-2.6, 2.6]) g.ink('teak', 0x76604a, { q: 1, age: 0.7 }).tube([[x, -2.6, z, 0.1], [x, 2.45, z, 0.085]], g.sides(9, 5)); // prettier-ignore
      hood(g, 6.8, 6.8, 2.3, 2.7);
      if (g.fine) for (const s of [-1, 1]) for (const y of [2.35]) cane(g, [-2.6, y, 2.6 * s], [2.6, y, 2.6 * s], 0.06, OLD); // prettier-ignore
    }),
  );
  // ---- flags of cloth on tall canes, as the Shan put them up for a wish ----
  const flags = [];
  for (let i = 0; i < 11; i++) { const [x, , z, a] = at(BEND + 14 + i * 10.4, i % 2 ? 1.5 : -1.5); flags.push([x, ground(x, z) - 0.3, z, a + (i % 2 ? 180 : 0) + 20 * (hash(i, 21) - 0.5), 0.92 + 0.2 * hash(i, 22), [0xe8b030, 0xd8573a, 0xf0ece0, 0x4a8a5a, 0xc8508a][i % 5]]); } // prettier-ignore
  P.copies('flag canes', { near: 45, close: 0, far: 380, solid: true }, (g) => g.ink('teak', POLE, { q: 1, age: 0.3 }).tube([[0, 0, 0, 0.045], [0, 4, 0, 0.035], [0.12, 6.3, 0, 0.02], [0.75, 6.75, 0, 0.01]], g.sides(7, 4)), flags.map((f) => f.slice(0, 5))); // prettier-ignore
  P.copies('flags', { near: 45, close: 0, far: 380 }, (g) => {
    const m = g.fine ? 9 : 2;
    g.ink('cloth', 0xff00ff, { age: 0.1, p: 0.5 });
    for (let j = 0; j < m; j++) {
      const p = (k) => [0.72 + 0.1 * Math.sin(k * 1.3), 6.7 - (3.1 * k) / m, 0.09 * Math.sin(k * 0.9)], [a, b] = [p(j), p(j + 1)], w = 0.19; // prettier-ignore
      const Q = [[b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]], [a[0] + w, a[1], a[2]], [a[0] - w, a[1], a[2]]]; // prettier-ignore
      g.quad(...Q).quad(Q[1], Q[0], Q[3], Q[2]);
    }
  }, flags); // prettier-ignore
  // ---- huts in the fields, where the map has a small house: a floor on posts, a roof of leaves ----
  P.copies('huts', { near: 70, close: 12, far: 600, solid: true }, (g) => {
    for (const x of [-1.5, 1.5]) for (const z of [-1.3, 1.3]) g.ink('teak', 0x6e5a44, { q: 1, age: 0.8 }).tube([[x, -0.8, z, 0.08], [x, 2.7, z, 0.07]], g.sides(8, 4)); // prettier-ignore
    g.ink('bamboo', OLD, { age: 0.6 }).box(0, 0.78, 0, 3.3, 0.1, 2.9, { under: true }).box(0, 0.88, -1.35, 3.1, 1, 0.05).box(-1.5, 0.88, 0, 0.05, 1, 2.6); // prettier-ignore
    hood(g, 4.4, 4, 2.5, 1.7);
  }, [[-47, 73, 30], [-56, 74, 10], [87, -11, 200], [103, -5, 180], [40, 62, 120], [-40, -58, -30]].map(([x, z, a]) => [x, ground(x, z), z, a])); // prettier-ignore
  // ---- the way up the hill ----
  P.part('steps', { near: 130, close: 14 }, (g) => {
    g.ink('concrete', 0xb4aea0, { age: 0.6 });
    for (let i = 1; i < UP.length; i++) {
      const [a, b] = [UP[i - 1], UP[i]], l = hypot(b[0] - a[0], b[1] - a[1]), m = ceil(l / 1.1), t = (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI; // prettier-ignore
      for (let j = 0; j < m; j++) {
        const x = a[0] + ((b[0] - a[0]) * (j + 0.5)) / m, z = a[1] + ((b[1] - a[1]) * (j + 0.5)) / m; // prettier-ignore
        const y = i === 1 && j < 2 ? max(ground(x, z), 4.95) : ground(x, z);
        g.at(x, y + 0.07, z, t, 1, (g) => g.box(0, -0.55, 0, 2.1, 0.55, l / m + 0.06, { no: 'y' }));
      }
    }
  });
  // ---- the hall on the hill ----
  const O = { near: 260, close: 40 }, SPEC = { w: 15.6, l: 16.4, T: [[3, 0.44, 0.8, 0.7], [2.4, 0.52, 0.7, 0.6], [2, 0.62, 0.3, 0.1]], spire: [3.2, 5, 0, 0.35], porches: [{ x: 0, w: 7, d: 3, n: 4 }], cols: ['stencil', 0x7a1a12], inside }; // prettier-ignore
  for (const only of ['house', 'roof', 'inside'])
    P.part(`hall ${only}`, { ...O, ...(only === 'inside' ? { near: 40, close: 12 } : {}) }, function* (g) {
      g.push().move(...TEMPLE.slice(0, 3)).turn(TEMPLE[3]); // prettier-ignore
      yield* chong(g, { ...SPEC, only });
      g.pop();
    });
  function inside(g, r) {
    g.at(0, 0, -r.z + 1.6, 0, 1, (g) => {
      g.ink('gold').box(0, 0, 0, 4.4, 0.5, 2.2).box(0, 0.5, 0, 3.6, 0.45, 1.8);
      if (g.fine) lace(g, 4.4, 2.2, 0.5, { h: 0.16, light: false, crest: 0 });
      g.at(0, 0.95, 0, 0, 1, (g) => buddha(g, 2.5, { manner: 'lanna', pose: 'earth', flame: 0.5 }));
    });
    g.ink('door', 0x5a1410, { age: 0.2 }).box(0, 0, -r.z + 3.5, 2.8, 0.55, 0.55);
    g.at(0, 0.55, -r.z + 3.5, 0, 1, (g) => offerings(g, 2.6));
  }
  P.part('court', { near: 200, solid: false }, (g) => P.paving(g, [[199, -91], [229, -91], [229, -61], [199, -61]], { mat: 'slabs', colour: 0xb8b2a4, lift: 0.06 })); // prettier-ignore
  P.part('coffee', { near: 80, close: 14 }, (g) => g.at(203, 14.6, -88, 60, 1, (g) => stall(g, 2.4, { goods: 'food', cover: 'awning', colour: 0x4a7a5a }))); // prettier-ignore
  P.part('huts of the monks', { near: 110, close: 14 }, (g) => {
    for (const [x, z, a, k] of [[132, -36, -70, 1], [150, -33, -85, 2], [152, -82, -100, 3]]) g.at(x, ground(x, z), z, a, 1, (g) => stilt(g, { style: 'lanna', w: 3.6, l: 4.4, h: 1.5, veranda: 1.8, roofMat: 'thatch', roofColour: 0x8a7650, seed: k })); // prettier-ignore
  });
  // ---- light: small lamps under the shelter and at the hall; the bridge itself lies in the dark ----
  P.lamp(0, Y + 2.1, 0, 0.35, 0xffc98a);
  P.lamp(204, 17.6, -71, 0.4, 0xffd9a0);
  P.lamp(204, 17.6, -81, 0.4, 0xffd9a0);
  P.lamp(214, 18.4, -76, 0.6, 0xffd9a0, { spark: false });
  // ---- trees along the stream, few enough to see over the rice ----
  for (const [x, z, k, h] of [[-26, -92, 'bamboo', 8], [-14, -72, 'angsana', 9], [66, 30, 'bamboo', 7], [84, 58, 'angsana', 10], [8, -58, 'banana', 3], [52, 14, 'banana', 3], [96, 76, 'bamboo', 8]]) P.tree(k, x, z, h); // prettier-ignore
  // ---- who is there: seven monks at six, those who wait for them with rice, later those who come to look ----
  const mark = (s, side = 0) => at(s, side).slice(0, 3);
  P.file(mark(LONG - 2), mark(BEND + 5), 7, { who: 'monk', gap: 2.2, pace: 0.6, at: 10, hours: [5.7, 7.6] });
  const seat = (u, v) => { const t = (T * PI) / 180; return [u * Math.cos(t) + v * Math.sin(t), Y, -u * Math.sin(t) + v * Math.cos(t)]; }; // prettier-ignore
  P.seat(
    [-1.9, -1.1, -0.3, 0.6].map((u) => [...seat(u, 2.05), T + 180]),
    { hours: [5.4, 7.8], snap: { share: 0 } },
  );
  P.walk([[...mark(6)], [...mark(RUN[1])], [...mark(RUN[2])], [...mark(RUN[3])], [...mark(BEND - 3)]], { width: 1, perMetre: 0.055, hours: [6.5, 18.5] }); // prettier-ignore
  P.walk([mark(BEND + 3), mark(LONG - 1)], { width: 1, perMetre: 0.05, hours: [7.7, 18.5] });
  P.crowd(1.2, -0.6, 3, 1.2, { y: Y, hours: [7.9, 18.4], snap: { share: 0.5 } });
  P.crowd(202, -76, 5, 2.4, { y: 14.66, hours: [7, 18] });
  P.sound('birds', -40, 3, -30, { r: 90, gain: 0.6 });
  P.sound('bamboo floor', 0, 0, 0, { r: 150 });
  P.sound('soft masts', 0, 0, 0, { r: 320 }); // at six the bridge belongs to the monks
  P.sound('bell', 214, 16, -76, { r: 120 }); // over the fields
  P.sound('water', 28, -3, -15, { r: 26, gain: 0.5 });
  P.point({ id: 'bridge', name: 'The bridge of odd posts', local: 'สะพานซูตองเป้', x: 0, z: 0, r: 4, kind: 'view', about: 'Everybody in Kung Mai Sak gave a post, thick or thin. About six in the morning the monks come over from the hill, barefoot, one behind the other, and the village waits with rice.' }); // prettier-ignore
  P.point({ id: 'temple', name: 'Phu Sama', local: 'สวนธรรมภูสมะ', x: 203, z: -76, r: 5, kind: 'temple', about: 'The temple on the hill to which the bridge leads. The golden image in its hall is made as the Burmese make them. Take off your shoes before you go in.' }); // prettier-ignore
}
/** a roof of leaves, hipped, w x l at its eaves, h high */
function hood(g, w, l, y, h) {
  const a = w / 2, b = l / 2, r = max(0.1, (l - w * 0.55) / 2), A = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], F = [0, y + h, r], B = [0, y + h, -r]; // prettier-ignore
  g.ink('thatch', 0x9a8456, { age: 0.5 });
  g.tri(A[0], A[1], F).quad(A[1], A[2], B, F).tri(A[2], A[3], B).quad(A[3], A[0], F, B);
  g.ink('thatch', 0x6e5a3a, { age: 0.6 });
  const d = (p) => [p[0], p[1] - 0.12, p[2]];
  g.tri(d(A[1]), d(A[0]), d(F)).quad(d(A[2]), d(A[1]), d(F), d(B)).tri(d(A[3]), d(A[2]), d(B)).quad(d(A[0]), d(A[3]), d(B), d(F));
  for (let i = 0; i < 4; i++) g.quad(d(A[i]), d(A[(i + 1) % 4]), A[(i + 1) % 4], A[i]);
}
