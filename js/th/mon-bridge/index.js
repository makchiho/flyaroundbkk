// The Mon bridge. From the open map: its line and where it begins and ends. From common knowledge: some 440 m of timber that the people of the
// village put up by hand in 1986 and 1987, legs like a forest, a rail with crosses, the longest of its kind in the country. Guessed: how high the
// floor lies, how far apart the frames stand, the resting places. The lake is low here, as after the rains have been gone for some months.
import { hash } from '../../land/noise.js';
import { LINE, LONG, RUN, WIDE, at } from './line.js';
export { place } from './place.js';
const { ceil, floor, round, max, min } = Math;
const WOOD = [0x7d6c58, 0x8b7a66, 0x6f5e4b, 0x93836f, 0x75675a],
  HALF = WIDE / 2,
  lift = (p, y) => [p[0], p[1] + y, p[2]];
export function build(P) {
  const ground = (x, z) => P.ground(x, z);
  // ---- the frames: two legs that lean outwards, one in the middle, tied across and crossed. Each stands on its own piece of ground ----
  const frames = [], STEP = 4.2, n = round(LONG / STEP); // prettier-ignore
  for (let i = 1; i < n; i++) {
    const s = (LONG * i) / n,
      [x, y, z, a] = at(s),
      low =
        min(
          ground(x, z),
          ground(...[at(s, 2.4)].map((p) => [p[0], p[2]])[0]),
          ground(...[at(s, -2.4)].map((p) => [p[0], p[2]])[0]),
        ) - 0.8,
      tall = y - 0.32 - low;
    if (tall < 1.4) continue;
    frames.push([x, low, z, a, [1, tall, 1], WOOD[floor(5 * hash(i, 3))], tall]);
  }
  const frame = (tiers) => (g) => {
    const wide = (y, s) => s * (HALF + 0.05 + (1 - y) * 0.95),
      leg = (r) => g.sides(r, 4);
    g.ink('teak', 0xff00ff, { q: 1, age: 0.75 });
    for (const s of [-1, 1]) g.tube([[wide(0, s), 0, 0, 0.15], [wide(0.5, s) + 0.03 * s, 0.5, 0.02, 0.135], [wide(1, s), 1, 0, 0.12]], leg(9)); // prettier-ignore
    g.tube(
      [
        [0.05, 0, 0.05, 0.14],
        [0, 1, 0, 0.12],
      ],
      leg(8),
    );
    g.solid(false);
    for (let k = 0; k < tiers; k++) {
      const [a, b] = [0.1 + (0.88 * k) / tiers, 0.1 + (0.88 * (k + 1)) / tiers];
      g.beam([wide(a, -1.08), a, 0.14], [wide(a, 1.08), a, 0.14], 0.09, 0.16 / 7);
      if (!g.fine && k % 2) continue;
      g.beam([wide(a, -1), a, 0.15], [wide(b, 1), b, 0.15], 0.07, 0.15 / 7).beam([wide(a, 1), a, -0.15], [wide(b, -1), b, -0.15], 0.07, 0.15 / 7); // prettier-ignore
    }
    g.solid(true);
  };
  const rows = (f) => frames.filter((r) => f(r[6])).map((r) => r.slice(0, 6));
  P.copies('tall frames', { near: 70, close: 0, far: 1600, solid: true }, frame(3), rows((t) => t > 6.5)); // prettier-ignore
  P.copies('low frames', { near: 70, close: 0, far: 1600, solid: true }, frame(1), rows((t) => t <= 6.5)); // prettier-ignore
  // long poles from frame to frame, some way down: they keep the forest of legs from swaying
  P.part('ties', { near: 90, far: 1200, solid: false }, (g) => {
    g.ink('teak', 0x74634f, { q: 1, age: 0.75 });
    for (let i = 0; i + 1 < frames.length; i++) {
      const [a, b] = [frames[i], frames[i + 1]];
      if (min(a[6], b[6]) < 4) continue;
      for (const s of [-1, 1]) {
        const p = (r, k) => { const t = (r[3] * Math.PI) / 180, w = s * (HALF + 0.05 + (1 - k) * 0.95); return [r[0] + w * Math.cos(t), r[1] + r[4][1] * k, r[2] - w * Math.sin(t)]; }; // prettier-ignore
        g.beam(p(a, 0.62), p(b, 0.62), 0.09, 0.09);
        if (g.fine && i % 3 === 0) g.beam(p(a, 0.62), p(b, 0.98), 0.08, 0.08);
      }
    }
  });
  // ---- the floor and its rail, in lengths of about 28 m ----
  const cuts = [];
  RUN.slice(1).forEach((b, i) => { const a = RUN[i], m = ceil((b - a) / 28); for (let k = 0; k < m; k++) cuts.push([a + ((b - a) * k) / m, a + ((b - a) * (k + 1)) / m]); }); // prettier-ignore
  // neighbouring lengths meet on the bisector of a bend
  const edge = (s, side) => {
    const i = RUN.findIndex((r) => Math.abs(r - s) < 1e-6);
    if (i <= 0 || i >= RUN.length - 1) return at(s, side).slice(0, 3);
    const [a, b] = [at(s - 0.01, side), at(s + 0.01, side)];
    return [(a[0] + b[0]) / 2, at(s)[1], (a[2] + b[2]) / 2];
  };
  cuts.forEach(([s0, s1], c) =>
    P.part(`floor ${c}`, { near: 80, close: 14, far: 1800 }, (g) => {
      const m = g.fine ? round((s1 - s0) / 0.235) : 5,
        S = (i) => s0 + ((s1 - s0) * i) / m;
      for (let i = 0; i < m; i++) {
        const [a, b] = [S(i), S(i + 1)],
          h = hash(i, c, 1),
          ends = g.fine ? [0.09 * hash(i, c, 2), 0.09 * hash(i, c, 3)] : [0, 0],
          up = g.fine ? 0.012 * (hash(i, c, 4) - 0.5) : 0,
          gap = g.fine ? 0.014 : 0,
          F = [edge(a, -HALF - ends[0]), edge(a, HALF + ends[1]), edge(b, HALF + ends[1]), edge(b, -HALF - ends[0])].map((p) => lift(p, up)); // prettier-ignore
        // the last few centimetres stay open between two planks
        if (gap) for (const [p, q] of [[2, 1], [3, 0]]) F[p] = F[p].map((v, j) => v + ((F[q][j] - v) * gap) / (b - a)); // prettier-ignore
        g.ink('teak', h > 0.93 ? 0xb39a78 : WOOD[floor(h * 5.3) % 5], { q: 0, age: 0.45 + 0.4 * hash(i, c, 5) });
        const U = [[0, 0], [WIDE, 0], [WIDE, b - a], [0, b - a]].map(([u, v]) => [u + 5 * h, v + i * 0.31]); // prettier-ignore
        g.quad(...F, { U });
        const D = F.map((p) => lift(p, -0.06));
        g.solid(false).quad(D[3], D[2], D[1], D[0]).quad(D[3], D[0], F[0], F[3]).quad(D[1], D[2], F[2], F[1]);
        if (g.fine) g.quad(D[2], D[3], F[3], F[2]).quad(D[0], D[1], F[1], F[0]);
        g.solid(true);
      }
      // under the gaps something that carries: a foot is a point, and falls through a gap of a centimetre
      if (g.fine)
        for (let k = 0, M = round(s1 - s0); k < M; k++) {
          const [a, b] = [s0 + ((s1 - s0) * k) / M, s0 + ((s1 - s0) * (k + 1)) / M];
          g.ink('teak', 0x2c241c, { q: 1 }).quad(...[edge(a, -HALF), edge(a, HALF), edge(b, HALF), edge(b, -HALF)].map((p) => lift(p, -0.03))); // prettier-ignore
        }
      // three long beams under it
      g.solid(false).ink('teak', 0x5f5040, { q: 1, age: 0.7 });
      const M = g.fine ? 6 : 2, E = (k) => s0 + ((s1 - s0) * k) / M; // prettier-ignore
      for (const s of [-1.35, 0, 1.35]) for (let k = 0; k < M; k++) g.beam(lift(edge(E(k), s), -0.2), lift(edge(E(k + 1), s), -0.2), 0.16, 0.24); // prettier-ignore
      // the rail: a post every 2.1 m, a hand rail one can lean on, a lower one, and crosses between them
      const q = max(1, round((s1 - s0) / 2.1));
      for (const s of [-1, 1]) {
        const w = s * (HALF - 0.07), p = (i, y) => lift(edge(s0 + ((s1 - s0) * i) / q, w), y); // prettier-ignore
        g.ink('teak', 0x857460, { q: 1, age: 0.6 });
        if (!g.fine) {
          for (const y of [0.32, 1.08]) for (let i = 0; i < q; i += 4) g.beam(p(i, y), p(min(q, i + 4), y), 0.1, 0.1); // prettier-ignore
          for (let i = 0; i < q; i += 2) g.beam(p(i, 0), p(i, 1.1), 0.12, 0.12);
          continue;
        }
        for (let i = 0; i < q; i++) {
          const o = 0.03 * (hash(i, c, s, 7) - 0.5);
          g.ink('teak', WOOD[floor(5 * hash(i, c, s, 6))], { q: 1, age: 0.65 }).beam(p(i, -0.3), p(i, 1.06 + o), 0.11, 0.11);
          g.beam(p(i, 1.1 + o), p(i + 1, 1.1 - o), 0.15, 0.06).beam(p(i, 0.3), p(i + 1, 0.3 + o), 0.07, 0.09);
          g.beam(p(i, 0.34), p(i + 1, 1.04), 0.045, 0.08).beam(p(i, 1.04), p(i + 1, 0.34), 0.045, 0.08);
        }
      }
      g.solid(true);
    }),
  );
  // from the ground up to the floor
  P.part('ramps', { near: 120 }, (g) => {
    for (const [s, d] of [
      [0, -1],
      [LONG, 1],
    ]) {
      // prettier-ignore
      const [x, y, z, a] = at(s),
        t = (a * Math.PI) / 180,
        out = (u, w) => [x + d * u * Math.sin(t) + w * Math.cos(t), z + d * u * Math.cos(t) - w * Math.sin(t)],
        L = 7;
      g.ink('teak', 0x7d6c58, { q: 0, age: 0.7 });
      for (let i = 0; i < 14; i++) {
        const p = (k, w) => { const [X, Z] = out((L * k) / 14, w); return [X, y + (ground(...out(L, 0)) + 0.03 - y) * (k / 14), Z]; }, // prettier-ignore
          F = [p(i, -HALF), p(i, HALF), p(i + 1, HALF), p(i + 1, -HALF)];
        d > 0 ? g.quad(F[3], F[2], F[1], F[0]) : g.quad(F[0], F[1], F[2], F[3]);
      }
    }
  });
  // ---- both ends: a gate of three beams with the name, a bench ----
  for (const [s, t, k] of [
    [3, 180, 'a'],
    [LONG - 3, 0, 'b'],
  ])
    // prettier-ignore
    P.part('gate ' + k, { near: 140, close: 20 }, (g) => {
      const [x, y, z, a] = at(s);
      g.at(x, y, z, a + t, 1, (g) => {
        g.ink('teak', 0x6b5946, { q: 1, age: 0.6 });
        for (const u of [-1, 1]) g.tube([[u * (HALF + 0.12), -2.2, 0, 0.13], [u * (HALF + 0.12), 3.3, 0, 0.11]], g.sides(10, 5));
        g.beam([-HALF - 0.6, 3.05, 0], [HALF + 0.6, 3.05, 0], 0.16, 0.2).beam([-HALF - 0.4, 2.35, 0], [HALF + 0.4, 2.35, 0], 0.12, 0.12); // prettier-ignore
        P.sign(g.push().move(0, 2.7, 0.1), ['สะพานไม้มอญ', 'MON WOODEN BRIDGE'], 2.6, 0.56, { back: 0x4e3826, ink: 0xf4ead2 });
        g.pop();
      });
    });
  // ---- who is there: monks on their way for alms at first light, women with baskets, then everybody ----
  const mark = (s, side = 0) => at(s, side).slice(0, 3),
    // the floor rises and falls in a curve: whoever walks on it has to be told often enough how high it lies
    way = (a, b, side = 0) => Array.from({ length: ceil((b - a) / 9) + 1 }, (_, i, l = ceil((b - a) / 9)) => mark(a + ((b - a) * i) / l, side)); // prettier-ignore
  P.file(mark(RUN[2] - 4, 0.8), mark(RUN[1] + 6, 0.8), 6, { who: 'monk', gap: 2.4, pace: 0.6, at: 8, hours: [5.9, 7.7] });
  P.walk(way(6, 165), { width: 1.1, perMetre: 0.05, hours: [6, 19] });
  P.walk(way(180, LONG - 6), { width: 1.1, perMetre: 0.05, hours: [6, 19] });
  P.lamp(...lift(mark(4), 2.6), 0.4, 0xffd09a);
  P.lamp(...lift(mark(LONG - 4), 2.6), 0.4, 0xffd09a);
  P.sound('water', LINE[1][0], 0.5, -40, { r: 60, gain: 0.5 });
  P.sound('birds', -30, 6, 90, { r: 120, gain: 0.6 });
  P.point({ id: 'middle', name: 'The middle of the Mon bridge', local: 'กลางสะพานมอญ', x: mark(150)[0], z: mark(150)[2], y: mark(150)[1], r: 5, kind: 'view', about: 'Town on one side, the Mon village on the other. When the lake is low, what is left of the old village comes out of the water.' }); // prettier-ignore
}
