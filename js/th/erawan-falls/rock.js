// Lime rock and water of the falls: the face of a step with its sills and ledges, the water that runs down it, and the pool below with its rim.
import { curve } from '../kit/mesh.js';
import { outlet, shore } from './steps.js';
const { sin, cos, PI, max, min, abs, floor, sqrt, hypot } = Math;
export const LIME = 0xb9a582, // rock the water has built, and builds still
  GREY = 0x8d8676, // the old rock of the mountain
  RIM = 0xd8c9a2;
const MIDDLE = 0x3fa89b, SHALLOW = 0x8cc7ae; // prettier-ignore
const hash = (i, j) => {
  const s = sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - floor(s);
};
/** smooth chance from 0 to 1 over a plane */
export const noise = (x, y) => {
  const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); // prettier-ignore
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
export const ease = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// The lime grows like wax down a candle: round lips that stand out, and under each a drape that thins out downwards, one row hanging over the next.
// row, col: how far apart they are up and along; hang: how many rows a drape reaches down. -> how far the rock stands out there
function wax(x, y, row, col, hang = 1.5) {
  let m = 0;
  for (let j = floor(y / row) - 1; j <= floor(y / row) + 2; j++)
    for (let i = floor(x / col) - 1; i <= floor(x / col) + 1; i++) {
      const a = hash(i + 0.5, j), b = hash(j + 9, i), r = col * (0.5 + 0.38 * a), d = (x - (i + 0.5 + (b - 0.5) * 0.8 + (j & 1) * 0.5) * col) / r; // prettier-ignore
      if (d <= -1 || d >= 1) continue;
      const u = ((j + 0.7 * hash(i, j + 3)) * row - y) / (row * hang * (0.75 + 0.5 * b));
      if (u > 0 && u < 1) m = max(m, r * (0.62 + 0.3 * b) * sqrt(1 - d * d) * min(1, sqrt(u * 7)) * (1 - u) ** 0.65);
    }
  return m;
}
// how far the rock stands out before its lip, t 0 at the pool .. 1 at the lip, x along it
const FORM = {
  step: (q, x, t) => 0.7 * (1 - t ** 1.8) + 0.3 * (noise(x * 0.9, t * 2) - 0.5) + 0.62 * wax(x, t * q.drop - 0.12, 0.9, 1.5, 1.7),
  // the lime has grown out over the edge and hangs down in folds; behind it the rock is hollow
  curtain: (q, x, t) =>
    0.35 - 1.5 * sin(PI * min(1, t / 0.88)) ** 0.7 * (t < 0.88) + (0.4 * noise(x * 1.1, t * 0.8) + 0.8 * wax(x, t * q.drop - 0.3, 1.5, 1.9, 1.6)) * ease(0.25, 0.9, t), // prettier-ignore
  // round boulders side by side, polished by water and by those who slide down them
  domes: (q, x, t) => {
    const k = abs(sin(x * 0.52 + 0.6)) ** 0.6;
    return 3.7 * sqrt(max(0, 1 - t ** 2.3)) * (0.45 + 0.55 * k) + 0.35 * noise(x * 0.4, t * 3) + 0.4 * wax(x, t * q.drop - 0.3, 2.6, 3.1, 1.4); // prettier-ignore
  },
  // a wall hung all over with it
  cliff: (q, x, t) => {
    const y = t * q.drop, ribs = 2.4 * (noise(x * 0.17, y * 0.09) - 0.5) + 0.5 * (noise(x * 0.8, y * 0.4) - 0.5); // prettier-ignore
    return (
      (1 - t) * q.drop * 0.1 +
      ribs +
      max(wax(x + 1.3 * noise(y * 0.3, 4), y - 0.3, 3.1, 3.3), 0.75 * wax(x + 40, y - 0.2, 1.7, 1.8, 1.8))
    );
  },
};
// a wall of more than thirty metres: buttresses, broken by shelves on which things grow, and all of it hung with lime
FORM.wall = (q, x, t) => {
  const y = t * q.drop, big = 7.5 * (noise(x * 0.075 + 3, y * 0.022) - 0.5) + 2.2 * (noise(x * 0.24, y * 0.12) - 0.5); // prettier-ignore
  const row = 11, a = y + 5 * noise(x * 0.09, 7), k = a / row - floor(a / row), shelf = 1.9 * (1 - k) ** 1.6 * noise(x * 0.13 + floor(a / row) * 9, 2); // prettier-ignore
  return (1 - t) * q.drop * 0.2 + big + shelf + max(1.15 * wax(x, y - 0.3, 6.5, 6.2, 1.7), 0.8 * wax(x + 40, y, 2.9, 2.7, 1.8));
};
const dense = (g, q) => q.dense?.[g.level] ?? 1; // a wall as broad as Thi Lo Su's takes fewer corners to the metre: [far, near, close]
/** the shape of a step: lip(x) its height over the pool, wet(x) 0..1 is there water, face(x, y) how far out the rock stands */
export function shape(q) {
  const seed = q.at[0] * 0.31 + q.at[1] * 0.17,
    wet = (x) =>
      max(...q.veils.map(([a, b]) => ease(a - 0.03, a + 0.01, x / q.w + 0.5) * ease(b + 0.03, b - 0.01, x / q.w + 0.5))),
    side = (x) => max(0, abs(x) / q.w - 0.42), // over the ends of the lip the rock rises into the bank
    top = q.drop + (q.fed === 'pool' ? -0.05 : 0.12),
    // the wall of the seventh step has three heads
    heads = (x) => ((q.heads ?? q.drop > 25) ? 3.4 * max(0, cos((x / q.w) * 2 * PI * 1.5)) ** 0.7 * (1 - wet(x)) : 0);
  const lip = (x) => top + (1 - wet(x)) * (0.16 + 0.3 * noise(x * 0.8, seed) + min(1, q.drop / 8) * 0.8 * noise(x * 0.35, seed + 4)) + side(x) * (q.ends ?? 2 + q.drop * 0.25) * (0.6 + noise(x * 0.5, seed + 9)) + (q.ragged ?? 0) * (1 - wet(x)) * (noise(x * 0.085, seed + 6) - 0.35) + heads(x), // prettier-ignore
    line = (x) => (x / q.w) ** 2 * q.w * 0.16 + 0.5 * (noise(x * 0.3, seed + 2) - 0.5) - 0.6, // the lip bends round the pool
    face = (x, y) => line(x) + FORM[q.form](q, x + seed, max(0, min(1, y / lip(x))));
  return { lip, wet, line, face };
}
/** the rock of a step */
export function rock(g, q) {
  const { lip, wet, line, face } = shape(q), W = q.w * 0.8, tall = min(1, q.drop / 5); // prettier-ignore
  const damp = (x) => max(wet(x), 0.55 * wet(x - 0.9), 0.55 * wet(x + 0.9), 0.3 * wet(x - 1.8), 0.3 * wet(x + 1.8));
  const DOWN = -1.8,
    BACK = q.fed !== 'pool' ? 7.4 : 3.9, // under the land behind it, see the terraces of pads()
    F = 0.78; // the share of the sheet that is the face; the rest runs back over the top
  // at both ends the wall turns back into the hill
  const END = 1.5 + 5 * tall, turn = (u) => { const s = (u * 2 - 1) * (W + END), o = max(0, abs(s) - W); return [Math.sign(s) * (min(abs(s), W) + 0.35 * o), o * (o / END) ** 0.6 * 1.1]; }; // prettier-ignore
  g.ink('rock', q.drop > 12 ? 0xa2957a : LIME, { q: 0.32, age: 0.5 });
  g.sheet(
    (u, v) => {
      const [x, bend] = turn(u), h = lip(x); // prettier-ignore
      if (v <= F) {
        const y = DOWN + (h - DOWN) * (v / F);
        return [x, y, face(x, y) - bend];
      }
      const d = ((v - F) / (1 - F)) ** 1.4 * BACK, lower = q.fed === 'pool' ? q.drop - 0.5 : q.drop - 0.1; // prettier-ignore
      const dry = (1 - wet(x)) * (1 - ease(0.5, 2.4, d));
      // where the brook comes over the land it lies a hand over the land beside the water, whose edge would look like torn paper, and goes under it where that is level
      const back =
        q.ends < 0 && h < lower
          ? h + 0.5 * d
          : q.fed !== 'pool'
            ? lower + 0.56 * (1 - wet(x)) - 0.9 * ease(5.9, 7.2, d)
            : min(h, lower);
      return [x, wet(x) > 0.5 && d < 3 ? h - 0.02 * d : h * dry + (1 - dry) * back, face(x, h) - d - bend];
    },
    Math.round(q.w * (g.fine ? 2.2 + tall * 1.9 : 1.1) * dense(g, q)),
    Math.round(9 + min(56, q.drop * (g.fine ? 3.2 : 1.4)) * dense(g, q)),
    {
      ao: (u, v) => (v < F ? 0.55 + 0.45 * (v / F) ** 0.7 : 1),
      U: (u, v) => [
        (u * 2 - 1) * (W + END),
        v < F ? DOWN + (q.drop - DOWN) * (v / F) : q.drop + ((v - F) / (1 - F)) ** 1.4 * BACK,
      ],
      // wet beside the falling water, and a hand's breadth over the pool
      p: (u, v) => {
        const [x] = turn(u), y = DOWN + (lip(x) - DOWN) * min(1, v / F); // prettier-ignore
        return max(damp(x), 0.9 * ease(0.9, 0.1, y));
      },
    },
  );
  if (!g.fine) return;
  // blocks that came down, at both ends of the fall and in the pool
  const n = Math.round(5 + tall * 9);
  for (let i = 0; i < n; i++) {
    const s = i & 1 ? 1 : -1, a = hash(i, seed0(q)), b = hash(i, seed0(q) + 5), r = 0.35 + (0.5 + tall) * hash(i, 8) ** 2; // prettier-ignore
    boulder(g, s * (q.w * (0.36 + 0.36 * a)), -0.15, 0.4 + b * 4 * (0.4 + tall), r, i, i % 3 ? LIME : GREY);
  }
}
const seed0 = (q) => floor(q.at[0] * 3 + q.at[1]);
/** a block of lime rock, r in radius, half sunk: broken along flat faces, its edges worn round, a large one with ledges and hollows */
export function boulder(g, x, y, z, r, seed = 1, colour = GREY, n = r > 0.7 ? 20 : 12) {
  const cuts = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + hash(i, seed) * 1.4, b = -0.1 + 1.2 * hash(seed, i + 4), c = cos(b); return [sin(a) * c, sin(b), cos(a) * c, 0.7 + 0.2 * hash(i + 7, seed)]; }); // prettier-ignore
  g.push().move(x, y, z).turn(seed * 77); // prettier-ignore
  g.ink('rock', colour, { q: 0.45, age: 0.6 });
  g.sheet((u, v) => {
    const a = u * 2 * PI, b = (v - 0.32) * PI * 0.735, d = [sin(a) * cos(b), sin(b), cos(a) * cos(b)]; // prettier-ignore
    let k = 0.86 + 0.42 * noise(d[0] * 1.6 + seed * 3.1 + 9, d[2] * 1.6 + d[1] * 2.2 + 9);
    // a face takes off most of what stands out beyond it
    for (const [p, q, w, c] of cuts) { const t = p * d[0] + q * d[1] + w * d[2]; if (t > 0.2 && k * t > c) k += 0.88 * (c / t - k); } // prettier-ignore
    const rough = min(1, r); // nearly nothing on a cobble
    k += rough * (0.16 * (abs(noise(d[0] * 4 + seed, d[2] * 4 + d[1] * 3 + seed) - 0.5) - 0.22) - 0.05 * ease(0.75, 1, cos(d[1] * 17 + 2 * noise(d[0] * 2 + seed, d[2] * 2)))); // prettier-ignore
    return [d[0] * k * r * 1.25, d[1] * k * r * 0.8, d[2] * k * r * 0.95];
  }, n, n / 2, { wrap: true, U: (u, v) => [u * 2 * PI * r, v * 2.3 * r] }); // prettier-ignore
  g.pop();
}
/** the water that falls. Its look, and that of all water here, is in water.js */
export function falling(g, q) {
  const { lip, face } = shape(q);
  g.solid(false);
  q.veils.forEach(([a, b], i) => {
    const x0 = (a - 0.5) * q.w, x1 = (b - 0.5) * q.w, wide = x1 - x0, n = g.fine ? max(6, Math.round(wide * 2.4 * dense(g, q)) + 2) : q.dense ? 3 : 2, m = g.fine ? Math.round(8 + min(44, q.drop * 2.2) * dense(g, q)) : q.dense ? 9 : 5; // prettier-ignore
    const top = q.drop + (q.fed === 'pool' ? 0.02 : 0.2),
      spare = min(0.7, 0.12 + q.drop * 0.05); // room at both sides, in which the edge wanders
    // rows of points from the lip down: the water never goes back under a ledge, it falls past it
    const rows = [], hits = []; // prettier-ignore
    for (let j = 0; j <= m; j++) {
      hits.push([]);
      rows.push(
        Array.from({ length: n + 1 }, (_, k) => {
          const x = x0 - spare + ((wide + 2 * spare) * k) / n, y = top - ((top + 0.05) * j) / m, over = rows[j - 1]?.[k]; // prettier-ignore
          const h = min(y, lip(x)),
            own =
              max(
                face(x, h),
                ...(g.fine
                  ? [face(x - 0.22, h), face(x + 0.22, h), face(x, max(0, h - 0.24)), face(x, min(lip(x), h + 0.24))]
                  : []),
              ) + (g.close || !q.dense ? 0.11 : g.fine ? 0.4 : 1.5), // few corners: the rock between them must not look through
            fly = over ? over[2] + (q.form === 'step' ? 0.02 : 0.1 / (1 + j * 0.25)) : -9;
          // where a ledge stands in its way it bursts, and is white for a while below that
          hits[j].push(max(over ? 0.72 * hits[j - 1][k] : 0, over ? ease(0.05, 0.5, own - fly) : 0));
          return [x, y, max(own, fly)];
        }),
      );
    }
    // vX.x: how much water there is; e: metres fallen / 10, metres from the nearer edge, how it has burst, the wall's height
    const full = q.drop > 12 ? 0.86 : q.form === 'domes' ? 0.78 : 0.92;
    for (const layer of g.fine && q.drop > 1.6 ? [0, 1] : [0]) {
      // a second skin of loose drops a little before the first
      g.ink('marble', 0xe6f1ee, {
        q: layer ? 0.2 : 0,
        seed: q.seeds ? min(0.99, q.seeds[i] + layer * 0.2) : (i * 0.37 + layer * 0.5) % 1,
      });
      grid(g, n, m, (k, j) => {
        const p = rows[m - j][k], t = 1 - j / m, x = p[0], edge = min(x - x0, x1 - x), burst = hits[m - j][k]; // prettier-ignore
        return [[x + layer * (k / n - 0.5) * wide * 0.14 * t, p[1], p[2] + layer * (0.1 + 0.3 * t + 0.25 * burst)], [0, 0.35, 0.93], x, p[1], full, [(top - p[1]) * 0.1, edge, burst, q.drop]]; // prettier-ignore
      });
    }
    // where it strikes: foam that boils up and drifts away over the pool
    if (g.fine) {
      const W = wide + 2.4 + q.drop * 0.08, N = max(6, Math.round(W * 1.6 * dense(g, q))), D = min(4.6, 1.5 + q.drop * 0.22), M = 6; // prettier-ignore
      g.ink('marble', 0xf4f8f6, { q: 0.35, seed: (i * 0.41) % 1 });
      grid(g, N, M, (k, j) => {
        const x = (x0 + x1) / 2 + (k / N - 0.5) * W, t = 1 - j / M, foot = rows[m][max(0, min(n, Math.round(((x - x0 + spare) / (wide + 2 * spare)) * n)))][2]; // prettier-ignore
        const out = max(0, x0 - x, x - x1), z = foot - 0.35 + D * t, near = min(1, hypot(out * 0.9, max(0, z - foot - 0.1)) / D); // prettier-ignore
        return [
          [x, 0.03 + 0.1 * max(0, 1 - near * 3.5), z],
          [0, 1, 0],
          x,
          z,
          max(0, 1 - near) * min(1, 2.5 * t + 0.4),
          [near, 0, 0, 0],
        ];
      });
    }
    // over the sill it comes as a clear sheet
    const tongue = (d) => [0.12, max(0, 1.6 - d), 0.9, 1];
    g.ink('water', SHALLOW, { q: 1 });
    grid(g, n, 3, (k, j) => {
      const x = rows[0][k][0], z = rows[0][k][2] + 0.02; // prettier-ignore
      return [[x, top + 0.012, z - 3 * (j / 3)], [0, 1, 0], x, -j, 0, tongue(j)];
    });
  });
  g.solid(true);
}
/** for mist.js: where each veil strikes, [x, z, strength 0..1] in the frame of the step, one every metre and a half */
export function strikes(q) {
  const { face } = shape(q);
  return q.veils.flatMap(([a, b]) => {
    const w = (b - a) * q.w, n = max(1, Math.round(w / 1.6)); // prettier-ignore
    return Array.from({ length: n }, (_, i) => { const x = (a - 0.5) * q.w + ((i + 0.5) * w) / n; return [x, face(x, 0) + 0.55, min(1, 0.22 + q.drop * 0.075)]; }); // prettier-ignore
  });
}
// a mesh of n by m squares from f(k, j) -> [point, normal, u, w, p, four numbers for the shader]
export function grid(g, n, m, f) {
  const base = g.n;
  for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { const [p, N, u, w, own, e] = f(k, j); g.v(p, N, u, w, e, 1, own); } // prettier-ignore
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = base + j * (n + 1) + k, d = a + n + 1; g.face(a, a + 1, d + 1); g.face(a, d + 1, d); } // prettier-ignore
}
// what water.js wants to know of a corner of the water (instead of the distances from the edges): how deep it is, how near falling water
// strikes it (4 there, 0 from 8 m on), how fast it runs
const RINGS = [0, 0.18, 0.36, 0.52, 0.66, 0.78, 0.88, 0.95, 1, 1.04];
/** metres to where the water of a step strikes its pool */
export function struck(q) {
  const { face } = shape(q),
    S = q.veils.map(([a, b]) => [(a - 0.5) * q.w, (b - 0.5) * q.w]).map(([a, b]) => [a, b, face((a + b) / 2, 0) + 0.5]);
  return (x, z) => min(...S.map(([a, b, f]) => hypot(max(a - x, 0, x - b), z - f)));
}
/** the pool: clear over pale lime at its edge, emerald where it is deep; its rim is a sill the water has built */
export function pool(g, q) {
  const n = g.level ? 56 : 16, base = g.n, near = struck(q), R = g.level ? RINGS : [0, 0.5, 0.8, 1.02], full = min(3.2, 1.3 + q.drop * 0.16); // prettier-ignore
  g.solid(false).ink('water', MIDDLE, { q: 1 });
  for (const r of R)
    for (let i = 0; i <= n; i++) {
      const [x, z] = shore(q, i / n, r), d = near(x, z), out = ease(outlet(q) - 1, outlet(q) - 5, z); // prettier-ignore
      const deep = full * (1 - ease(0.35, 1.02, r)) * (0.35 + 0.65 * out) + 0.1 * (1 - ease(0.9, 1.03, r)) + 0.02; // prettier-ignore
      g.v([x, 0, z], [0, 1, 0], x, -z, [deep, max(0, 4 - d * 0.5), 0.12, 1]);
    }
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, d = a + n + 1; g.face(a, d, d + 1); if (j) g.face(a, d + 1, a + 1); } // prettier-ignore
  g.solid(true);
  // the rim: open where the brook leaves, and under water where it is the sill of the next step
  const gap = (k) => { const a = abs(((k + 0.5) % 1) - 0.5) * 2 * PI; return q.front ? ease(1.25, 0.85, a) : ease(0.36, 0.2, a); }; // prettier-ignore
  g.ink('rock', RIM, { q: 0.12, age: 0.35 });
  const LINE = [[0.97, -0.9], [1, -0.12], [1.02, 0.08], [1.07, 0.24], [1.15, 0.4], [1.27, 0.05], [1.36, -2.8]]; // prettier-ignore
  // the stuff is laid on in metres, the way round the same for every row: rows of unequal length would draw it out into stripes
  const [a, b] = q.pool, round_ = PI * (a + b) * 1.13, OVER = LINE.reduce((L, p, i) => [...L, i ? L[i - 1] + hypot((p[0] - LINE[i - 1][0]) * (a + b) * 0.5, p[1] - LINE[i - 1][1]) : 0], []); // prettier-ignore
  // (the last goes down into the slope: on the lower side the land falls away, and one could walk in under the rim)
  g.sheet((u, v) => {
    const [r, h] = LINE[Math.round(v * 6)], [x, z] = shore(q, 1 - u, r), b = noise(x * 0.9 + 40, z * 0.9 + 40), w = noise(x * 2.6 + 7, z * 2.6); // prettier-ignore
    return [x + (b - 0.5) * 0.4, (h + (h > 0 ? 0.16 * b + 0.07 * w : 0)) * (1 - gap(1 - u)) - 0.5 * gap(1 - u), z + (w - 0.5) * 0.3];
  }, n, 6 / [0.5, 1, 1.6][g.level], { wrap: true, U: (u, v) => [round_ * u, OVER[Math.round(v * 6)]] }); // prettier-ignore
}
/** the first metres of the brook that leaves the pool */
export function brook(g, q) {
  if (q.front) return;
  const z0 = outlet(q) - 1.2, n = 6; // prettier-ignore
  g.solid(false).ink('water', MIDDLE, { q: 1 });
  grid(g, 2, n, (k, j) => {
    const z = z0 + (1 - j / n) * 7.4, w = 1.7 + 0.6 * noise(z * 0.4, 2) + 1.2 * ease(z0 + 2.4, z0, z); // prettier-ignore
    return [
      [
        (k - 1) * w,
        -0.01 - 0.012 * (z - z0) - 0.45 * ease(5.6, 7.4, z - z0),
        z,
      ] /* it bows down into the bed that goes on from here */,
      [0, 1, 0],
      k,
      z,
      0,
      [0.3 - 0.22 * abs(k - 1), 0.3, 0.8, 1],
    ];
  });
  g.solid(true);
}
/** the brook between two levels, `line` from above to below: nowhere under its ground, nowhere uphill, and its edges dip into the banks */
export function stream(P, g, line, wide, lift, dip = 0.5) {
  const L = curve(line, 4), Q = [L[0]], step = g.fine ? 1 : 3; // prettier-ignore
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / step)); // prettier-ignore
    for (let k = 1; k <= n; k++) Q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const N = Q.map((_, i) => {
    const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; // prettier-ignore
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const at = (i, s) => [Q[i][0] + N[i][0] * s, Q[i][1] + N[i][1] * s];
  const bed = Q.map((_, i) => max(...[-0.6, 0, 0.6].map((s) => P.ground(...at(i, s)))));
  const Y = bed.map((y, i) => max(y, bed[i - 1] ?? y, bed[i + 1] ?? y) + lift);
  for (let i = Y.length - 2; i >= 0; i--) Y[i] = max(Y[i], Y[i + 1]);
  const S = [[-wide - dip, -dip], [-wide, 0], [wide, 0], [wide + dip, -dip]]; // prettier-ignore
  const p = (i, k) => { const [x, z] = at(i, S[k][0]); return [x, Y[i] + S[k][1], z]; }; // prettier-ignore
  let run = 0;
  for (let i = 0; i + 1 < Q.length; i++) {
    const l = hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]);
    for (let k = 0; k < 3; k++) g.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), { U: [[S[k][0], run], [S[k + 1][0], run], [S[k + 1][0], run + l], [S[k][0], run + l]] }); // prettier-ignore
    run += l;
  }
}
/** and the one that brings the water, on the terrace over the fall */
export function feeder(g, q) {
  if (q.fed === 'pool') return;
  g.solid(false).ink('water', MIDDLE, { q: 1 });
  const { lip, face } = shape(q), [a, b] = [q.veils[0][0], q.veils.at(-1)[1]].map((k) => (k - 0.5) * q.w), n = g.fine ? 16 : 8, far = -15; // prettier-ignore
  // wider than its bed on both sides, so that the land itself cuts it off along a shore. It begins under the clear sheet of falling(), whose
  // back edge bends with the lip
  const A = a - 2.6, B = b + 2.6, m = (a + b) / 2, start = (x) => face(x, lip(x)) - 2.5; // prettier-ignore
  grid(g, n, 6, (k, j) => {
    const t = j / 6, w = 1 - 0.62 * ease(0.15, 0.9, t), x = m + (A + ((B - A) * k) / n - m) * w, z0 = start(x), z = z0 + (far - z0) * t; // prettier-ignore
    return [[x, q.drop + 0.2, z], [0, 1, 0], x, z, 0, [0.25 - 0.2 * abs((2 * k) / n - 1) ** 2, 0, 0.7, 1]];
  });
  g.solid(true);
}
export const span = (q) => hypot(q.w, outlet(q));
/** a tuft of ferns, half a metre high: fronds that bend over */
export function fern(g) {
  g.solid(false).ink('plain', 0x3f6a26, { glow: 0.3 });
  const n = g.close ? 17 : g.fine ? 9 : 4, thin = g.fine ? 0.5 : 1; // prettier-ignore
  for (let i = 0; i < n; i++)
    g.at(0, 0, 0, i * 137.5, 0.8 + 0.4 * hash(i, 3), (g) => {
      const L = [[0, 0, 0.03], [0.3, 0.2, 0.1], [0.42, 0.46, 0.09], [0.36, 0.72, 0.01]]; // prettier-ignore
      for (let j = g.fine ? 0 : 1; j < 3; j++) {
        const [y, z, w0] = L[j], [Y, Z, W0] = L[j + 1], w = w0 * thin, W = W0 * thin; // prettier-ignore
        g.quad([-w, y, z], [w, y, z], [W, Y, Z], [-W, Y, Z], { E: false });
      }
    });
}
/** roots and creepers that hang from the edge of the rock, 1 m long */
export function creeper(g) {
  g.solid(false);
  const n = g.close ? 9 : g.fine ? 7 : 3;
  for (let i = 0; i < n; i++) {
    const x = (i / n - 0.45) * 0.55, l = 0.45 + 0.55 * hash(i, 21), z = 0.03 + 0.07 * hash(i, 22), at = (t) => [x + 0.03 * sin(t * 5 + i * 2.3), -t * l, z + 0.02 * sin(t * 4 + i)]; // prettier-ignore
    const m = g.close ? 15 : g.fine ? 10 : 4, big = g.fine ? 1 : 2.2; // prettier-ignore
    if (g.fine) {
      g.ink('plain', 0x4a3f2a);
      for (let k = 0; k < 3; k++) { const [a, b, c] = at(k / 3), [u, v, w] = at((k + 1) / 3); g.quad([u - 0.004, v, w], [u + 0.004, v, w], [a + 0.005, b, c], [a - 0.005, b, c], { E: false }); } // prettier-ignore
    }
    // leaves to the left and to the right by turns, each hanging from its stalk to a point, smaller towards the end
    for (let k = 0; k < m; k++) {
      const t = (k + 0.3 + 0.5 * hash(i, k)) / m, [a, b, c] = at(t), s = (k & 1 ? 1 : -1) * big * (0.75 + 0.5 * hash(k, i + 40)) * (1.1 - 0.5 * t), f = 0.03 * (hash(k, i + 60) - 0.3); // prettier-ignore
      g.ink('plain', [0x3a5e22, 0x4d7029, 0x2f4f20, 0x5f7a30][(i + k * 3) % 4], { glow: 0.2 });
      const p = [a, b, c], q = [a + 0.062 * s, b - 0.052 * abs(s), c + f + 0.02], r = [a + 0.05 * s, b + 0.004, c + f], o = [a + 0.014 * s, b - 0.036 * abs(s), c + 0.014]; // prettier-ignore
      s > 0 ? g.quad(p, o, q, r, { E: false }) : g.quad(p, r, q, o, { E: false });
    }
  }
  return g.solid(true);
}
/** where they hang: over the dry parts of the lip. -> rows [x, y, z, length] in the metres of the step */
export function hanging(q) {
  const { lip, wet, face } = shape(q), s0 = seed0(q), L = [], n = Math.round(q.w * (q.drop > 3 ? 1.3 : 0.5)); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = (((i + hash(i, s0 + 31)) / n) * 2 - 1) * q.w * 0.8, h = lip(x), l = min(h * 0.7, 0.7 + 3.4 * hash(i, s0 + 32) ** 2); // prettier-ignore
    if (wet(x) < 0.02) L.push([x, h + 0.05, max(face(x, h * 0.97), face(x, h - l * 0.5)) + 0.08, l]);
  }
  return L;
}
/** where ferns hold on: along the top of the rock beside the water, at its foot and on the banks. -> rows [x, y, z] in the metres of the step */
export function ferny(q) {
  const { lip, wet, face } = shape(q), L = [], s0 = seed0(q); // prettier-ignore
  const n = Math.round(q.w * 1.1 + q.drop * 1.5);
  for (let i = 0; i < n; i++) {
    const x = (hash(i, s0) * 2 - 1) * q.w * 0.78, a = hash(i, s0 + 1); // prettier-ignore
    if (wet(x) > 0.02) continue;
    const h = lip(x), y = a < 0.5 ? h - 0.03 : a * h * 0.95; // prettier-ignore
    L.push([x, y, face(x, y) - (a < 0.5 ? 0.35 : 0.12), 0.9 + 0.9 * hash(i, s0 + 2)]);
  }
  for (let i = 0; i < 16; i++) {
    const s = i & 1 ? 1 : -1, z = 1 + hash(i, s0 + 3) * outlet(q); // prettier-ignore
    L.push([s * (q.pool[0] * 1.25 + 0.8 + 3 * hash(i, s0 + 4)), 0.32, z, 1 + 1.1 * hash(i, s0 + 6)]);
  }
  return L;
}
