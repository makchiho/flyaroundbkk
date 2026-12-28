// The way up Phu Thok: where its boards and stairs lie, and how they are made. Points are [x, y, z] of the middle of the boards.
import { at, clearOf, FIVE, FOOT, FOUR, LONG, SIX, top, wall } from './rock.js';
import { smooth } from '../../land/noise.js';
const { hypot, atan2, PI, floor, ceil, max, min, abs } = Math;
export const WIDE = 1.5;
const p = (s, d, y) => { const [x, z] = at(s, d); return [x, y, z]; }; // prettier-ignore
const mix = (a, b, t) => a + (b - a) * t;
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// how far out a walkway lies, with its little unevenness worn off
const kept = new Map();
export function lies(s, y) {
  const k = Math.round(((s % LONG) + LONG) % LONG) + ' ' + y;
  if (!kept.has(k)) { let d = 0; for (let i = -3; i <= 3; i++) d += clearOf(s + i * 1.5, y) / 7; kept.set(k, d); } // prettier-ignore
  return kept.get(k);
}
export const ring = (y, s0 = 0, s1 = LONG) => line(ceil((s1 - s0) / 1.2), (t) => { const s = mix(s0, s1, t); return p(s, lies(s, y) + WIDE / 2, y); }); // prettier-ignore
const beside = (s, y) => lies(s, y) + WIDE * 1.5 + 0.12;
/** the stairs from one level to the next: along the wall, outside the walkway they begin on */
export const UP = {
  four: line(26, (t) => { const s = mix(12, 31, t); return p(s, mix(beside(31, FOUR) + 0.6, beside(31, FOUR), smooth(0, 0.6, t)), mix(FOOT + 0.05, FOUR, smooth2(t))); }), // prettier-ignore
  five: line(24, (t) => { const s = mix(120, 137, t); return p(s, max(beside(s, FOUR), wall(s, -1) + 0.9), mix(FOUR, FIVE + 0.04, smooth2(t))); }), // prettier-ignore
  six: line(24, (t) => { const s = mix(LONG - 92, LONG - 108, t); return p(s, max(beside(s, SIX), wall(s, 5) + 0.9, wall(s, -0.5) + 0.85), mix(FIVE + 0.04, SIX, smooth2(t))); }), // prettier-ignore
}; // prettier-ignore
function smooth2(t) {
  return min(1, max(0, (t - 0.06) / 0.88));
} // a step to stand on at both ends // prettier-ignore
// the last one: along the wall, then in over the edge of the top
UP.seven = (() => {
  const s0 = 292, s1 = 276, y1 = 17.4, a = line(18, (t) => { const s = mix(s0, s1, t); return p(s, beside(s, SIX), mix(SIX, y1, smooth2(t))); }), d0 = beside(s1, SIX); // prettier-ignore
  return [
    ...a,
    ...line(30, (t) => {
      const d = mix(d0 - 0.5, -11.5, t);
      return p(s1 - 0.8, d, max(y1, top(s1 - 0.8, d) + 0.14 + 0.55 * smooth(-7, -3.5, d)));
    }),
  ];
})();
export const SUMMIT = [...UP.seven[UP.seven.length - 1]];
/** from the gate at the foot of the hill to the rock; the heights come from the land */
export const CLIMB = [[-6, 214], [4, 186], [22, 160], [26, 132], [16, 106], [24, 80], [44, 58], [52, 34], [56, 22]]; // prettier-ignore
/** boards along a line of points. rails: [left, right], struts: down to the wall on that side (-1 left, 1 right), o.sink: legs down to P.ground */
export function boards(g, pts, o = {}) {
  const { w = WIDE, rails = [1, 1], strut = 0, legs = null, stair = false, rock = strut, open = 0, brace = null } = o; // open: metres without a rail at the beginning; rock: the side it lies on, 1 left
  const run = [0]; // prettier-ignore
  for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
  const all = run[run.length - 1];
  const on = (q) => {
    q = min(all - 1e-4, max(0, q));
    let i = 0;
    while (run[i + 1] < q) i++;
    const f = (q - run[i]) / (run[i + 1] - run[i]), a = pts[i], b = pts[i + 1], l = hypot(b[0] - a[0], b[2] - a[2]) || 1; // prettier-ignore
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, (b[0] - a[0]) / l, (b[2] - a[2]) / l]; // prettier-ignore
  };
  // k metres to the left of the way at q
  const off = (q, k, y = 0) => { const [x, h, z, u, v] = on(q); return [x + v * k, h + y, z - u * k]; }; // prettier-ignore
  const WOOD = [0x8a6a4c, 0x7d6450, 0x94755a, 0x6f5a48];
  if (stair && g.level) {
    // treads: each one level, close enough to leave no gap
    const steps = []; // prettier-ignore
    for (let q = 0; q < all;) {
      let e = q + 0.12;
      while (e < all && abs(on(e)[1] - on(q)[1]) < 0.21 && e - q < 0.62) e += 0.04;
      steps.push([q, min(e, all)]);
      q = e;
    }
    steps.forEach(([a, b], i) => {
      const m = (a + b) / 2, [x, , z, u, v] = on(m), y = max(on(a)[1], on(b)[1]); // prettier-ignore
      g.ink('teak', WOOD[(i * 7) % 4], { q: 1, age: 0.6 }).at(x, y, z, (atan2(u, v) * 180) / PI, 1, (g) => g.box(0, -0.06, 0, w, 0.06, b - a + 0.05, { under: true })); // prettier-ignore
    });
  } else if (stair) {
    // from afar one band that slopes: single treads far apart would hang on the rock like shelves
    const n = max(1, ceil(all / 2.4)),
      into = 2.6 * abs(rock); // the reason for it stands below
    g.ink('teak', WOOD[1], { q: 1, age: 0.6 });
    for (let i = 0; i < n; i++) g.beam(off((all * i) / n, (rock * into) / 2, -0.05), off((all * (i + 1)) / n, (rock * into) / 2, -0.05), w + into, 0.12); // prettier-ignore
  } else {
    const n = max(1, ceil(all / (g.level ? 1.2 : 6)));
    for (let i = 0; i < n; i++) {
      const a = (all * i) / n, b = (all * (i + 1)) / n, m = (a + b) / 2, [x, y, z, u, v] = on(m), turn = (atan2(u, v) * 180) / PI; // prettier-ignore
      // the kit keeps a wall only where the coarse model has a floor within its squares of 3 m: so there the boards reach on into the rock
      const into = g.level ? 0 : 2.6 * abs(rock);
      if (!g.close) g.ink('teak', WOOD[i % 4], { q: 1, age: 0.6 }).at(x, y, z, turn, 1, (g) => g.box((rock * into) / 2, -0.06, 0, w + into, 0.06, b - a + 0.08, { under: true })); // prettier-ignore
      else for (let j = 0; j < 5; j++) g.ink('teak', WOOD[(i * 5 + j * 3) % 4], { q: 1, age: 0.6 }).at(...((q) => [q[0], q[1] - 0.012 * ((i + j) % 2), q[2]])(on(a + ((b - a) * (j + 0.5)) / 5)), turn + 1.6 * (((i * 3 + j * 5) % 5) - 2) * 0.5, 1, (g) => g.box(0.02 * ((j % 3) - 1), -0.055, 0, w + 0.05 * ((i + j) % 3), 0.055, (b - a) / 5 - 0.018, { under: true })); // prettier-ignore
    }
  }
  if (!g.level) return;
  // two timbers under it, posts and rails of peeled branches, struts or legs
  const n = max(1, Math.round(all / 2.3)), step = all / n; // prettier-ignore
  g.ink('teak', 0x5f4a3a, { q: 1, age: 0.7 });
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) g.beam(off(i * step, k * (w / 2 - 0.12), -0.16), off((i + 1) * step, k * (w / 2 - 0.12), -0.16), 0.1, 0.18); // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const q = i * step;
    if (strut) {
      const y = on(q)[1], out = off(q, -strut * (w / 2 - 0.1), -0.25), wal = off(q, strut * (w / 2 + 0.25), -1.7); // prettier-ignore
      g.beam(off(q, -strut * (w / 2), -0.29), off(q, strut * (w / 2 + 0.5), -0.29), 0.12, 0.13).beam(out, wal, 0.11, 0.11);
      if (o.foot) for (const d of [0.3]) g.beam([wal[0], y - 1.72, wal[2]], off(q, strut * (w / 2 + 0.25 + d), -1.9), 0.13, 0.13); // prettier-ignore
    }
    if (legs) for (const k of [-1, 1]) { const a = off(q, k * (w / 2 - 0.1), -0.2), y = legs(a[0], a[2]) - 0.4; if (a[1] - y > 0.25) g.beam([a[0], y, a[2]], a, 0.12, 0.12); } // prettier-ignore
    const hold = brace && brace(q / all, on(q)); // where in the wall its timber stands
    if (hold) for (const k of [-1, 1]) { const a = off(q, k * (w / 2 - 0.12), -0.25); g.beam(a, [hold[0] + (a[0] - on(q)[0]) * 0.4, hold[1], hold[2] + (a[2] - on(q)[2]) * 0.4], 0.13, 0.13); } // prettier-ignore
    for (const [j, k] of [[0, 1], [1, -1]]) if (rails[j] && q >= open - 0.01) g.tube([[...off(q, k * (w / 2 - 0.04), -0.1), 0.035], [...off(q, k * (w / 2 + 0.01), 1.06), 0.028]], g.close ? 6 : 4); // prettier-ignore
  }
  for (const [j, k] of [[0, 1], [1, -1]]) if (rails[j]) g.bar(line(max(1, ceil(all / 1.15)), (t) => off(open + (all - open) * t, k * (w / 2 - 0.03)))); // prettier-ignore
  g.ink('teak', 0x9a7c60, { q: 1, age: 0.5 });
  for (const [j, k] of [
    [0, 1],
    [1, -1],
  ])
    if (rails[j])
      for (const h of [0.55, 1.0]) {
        const m = max(1, ceil(all / 1.15));
        g.tube(Array.from({ length: m + 1 }, (_, i) => [...off(open + ((all - open) * i) / m, k * (w / 2 - 0.03), h + 0.012 * ((i * 7) % 3)), 0.027]), g.close ? 6 : 4); // prettier-ignore
      }
}
/** where a stair along the wall meets its level: a square of boards from the walkway out, rails where it ends. dir: which way along the wall it lies from s */
export const LANDINGS = [
  [FOUR, 31, 1, (s) => lies(s, FOUR) + WIDE - 0.02, UP.four, -1],
  [FOUR, 120, -1, (s) => lies(s, FOUR) + WIDE - 0.02, UP.five, 0],
  [FIVE + 0.03, 137, 1, (s) => wall(s, -0.05) - 0.7, UP.five, -1],
  [FIVE + 0.03, LONG - 92, 1, (s) => wall(s, -0.05) - 0.7, UP.six, 0],
  [SIX, LONG - 108, -1, (s) => wall(s, SIX - 0.05) - 0.7, UP.six, -1],
  [SIX, 292, 1, (s) => wall(s, SIX - 0.05) - 0.7, UP.seven, 0],
].map(([y, s, dir, from, L, i]) => {
  const [x, , z] = L.at(i), [ax, az, u, v] = at(s), d1 = (x - ax) * u + (z - az) * v + 0.68, m = s + dir * 0.8, d0 = min(from(m), d1 - 1); // prettier-ignore
  return { y, s: m, dir, d0, d1, pts: line(4, (t) => p(m, mix(d0, d1, t), y)) };
}); // prettier-ignore
export function landing(g, { y, s, dir, d0, d1, pts }) {
  boards(g, pts, { w: 1.66, rails: dir > 0 ? [1, 0] : [0, 1], open: y === FOUR ? 0.05 : 0.75 });
  if (!g.level) return;
  const on = (k, h, d = d1) => { const [x, , z] = p(s + k, d, 0); return [x, y + h, z]; }; // prettier-ignore
  for (const k of [-0.7, 0.7]) g.ink('teak', 0x5f4a3a, { q: 1, age: 0.7 }).beam(on(k, -0.25, d1 - 0.15), on(k, -2.3, wall(s + k, y - 2.3) - 0.2), 0.13, 0.13); // prettier-ignore
  g.ink('teak', 0x9a7c60, { q: 1, age: 0.5 });
  g.bar([on(-0.8, 0, d1 - 0.05), on(0.8, 0, d1 - 0.05)]);
  // and on the side of the stair from the edge of the ledge to where the stair begins
  const e0 = d0 + (y === FOUR ? 0.05 : 0.75), e1 = d1 - 1.32, k = -dir * 0.8; // prettier-ignore
  if (e1 > e0 + 0.15) {
    g.bar([on(k, 0, e0), on(k, 0, e1)]);
    for (const h of [0.55, 1.0]) g.tube([[...on(k, h, e0), 0.027], [...on(k, h, e1), 0.027]], g.close ? 6 : 4); // prettier-ignore
    for (const d of [e0, e1]) g.tube([[...on(k, -0.1, d), 0.035], [...on(k, 1.06, d), 0.028]], g.close ? 6 : 4); // prettier-ignore
  }
  for (const h of [0.55, 1.0]) g.tube([[...on(-0.8, h, d1 - 0.05), 0.027], [...on(0.8, h, d1 - 0.05), 0.027]], g.close ? 6 : 4); // prettier-ignore
}
/** the timbers under a stair along the wall: from its boards down into the rock */
export const brace = (_, [x, y, z]) => {
  let best = null, near = 1e9; // prettier-ignore
  for (let s = 0; s < LONG; s += 0.5) { const [a, , b] = p(s, 0, 0), h = hypot(x - a, z - b); if (h < near) ((near = h), (best = s)); } // prettier-ignore
  const [a, b, u, v] = at(best), d = (x - a) * u + (z - b) * v, low = y - 0.6 - max(1.2, (d - wall(best, y - 2.6)) * 0.9), e = wall(best, low); // prettier-ignore
  return d - e < 0.3 || d - e > 6 ? null : p(best, e - 0.25, low);
};
