// Lime rock and water of the falls: the face of a step with its sills and ledges, the water that runs down it, and the pool below with its rim.
import { outlet, shore } from './steps.js';
const { sin, cos, PI, max, min, abs, floor, sqrt, hypot } = Math;
export const LIME = 0xb9a582, // rock the water has built, and builds still
  GREY = 0x8d8676, // the old rock of the mountain
  RIM = 0xd8c9a2;
const DEEP = 0x1f8583, MIDDLE = 0x3fa89b, SHALLOW = 0x8cc7ae; // prettier-ignore
const hash = (i, j) => {
  const s = sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - floor(s);
};
/** smooth chance from 0 to 1 over a plane */
export const noise = (x, y) => {
  const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); // prettier-ignore
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
const ease = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// how far the rock stands out before its lip, t 0 at the pool .. 1 at the lip, x along it
const FORM = {
  step: (q, x, t) => 0.95 * (1 - t ** 1.8) + 0.3 * (noise(x * 0.9, t * 2) - 0.5),
  // the lime has grown out over the edge and hangs down in folds; behind it the rock is hollow
  curtain: (q, x, t) =>
    0.35 - 1.5 * sin(PI * min(1, t / 0.88)) ** 0.7 * (t < 0.88) + 0.55 * noise(x * 1.1, t * 0.8) * ease(0.3, 0.9, t),
  // round boulders side by side, polished by water and by those who slide down them
  domes: (q, x, t) => {
    const k = abs(sin(x * 0.52 + 0.6)) ** 0.6;
    return 3.9 * sqrt(max(0, 1 - t ** 2.3)) * (0.5 + 0.5 * k) + 0.35 * noise(x * 0.4, t * 3);
  },
  // ledge over ledge, each a small sill of its own
  cliff: (q, x, t) => {
    const n = q.drop / 3.6, s = t * n + 1.1 * noise(x * 0.12, 3) + 0.25 * noise(x * 0.5, 11), f = s - floor(s); // prettier-ignore
    const sill = 1.25 * (1 - f ** 3) * ease(0, 0.12, f) * (0.35 + 0.65 * noise(x * 0.2, 5)), ribs = 2.6 * (noise(x * 0.19, t * n * 0.22) - 0.5) + 0.7 * (noise(x * 0.7, t * n * 0.9) - 0.5); // prettier-ignore
    return (1 - t) * q.drop * 0.15 + sill + ribs;
  },
};
/** the shape of a step: lip(x) its height over the pool, wet(x) 0..1 is there water, face(x, y) how far out the rock stands */
export function shape(q) {
  const seed = q.at[0] * 0.31 + q.at[1] * 0.17,
    wet = (x) =>
      max(...q.veils.map(([a, b]) => ease(a - 0.03, a + 0.01, x / q.w + 0.5) * ease(b + 0.03, b - 0.01, x / q.w + 0.5))),
    side = (x) => max(0, abs(x) / q.w - 0.42), // over the ends of the lip the rock rises into the bank
    top = q.drop + (q.fed === 'pool' ? -0.05 : 0.12),
    // the wall of the seventh step has three heads
    heads = (x) => (q.drop > 25 ? 3.4 * max(0, cos((x / q.w) * 2 * PI * 1.5)) ** 0.7 * (1 - wet(x)) : 0);
  const lip = (x) => top + (1 - wet(x)) * (0.16 + 0.3 * noise(x * 0.8, seed) + min(1, q.drop / 8) * 0.8 * noise(x * 0.35, seed + 4)) + side(x) * (2 + q.drop * 0.25) * (0.6 + noise(x * 0.5, seed + 9)) + heads(x), // prettier-ignore
    line = (x) => (x / q.w) ** 2 * q.w * 0.16 + 0.5 * (noise(x * 0.3, seed + 2) - 0.5) - 0.6, // the lip bends round the pool
    face = (x, y) => line(x) + FORM[q.form](q, x + seed, max(0, min(1, y / lip(x))));
  return { lip, wet, line, face };
}
/** the rock of a step */
export function rock(g, q) {
  const { lip, wet, line, face } = shape(q), W = q.w * 0.8, tall = min(1, q.drop / 5); // prettier-ignore
  const DOWN = -1.8,
    BACK = 3.9,
    F = 0.78; // the share of the sheet that is the face; the rest runs back over the top
  g.ink('rock', q.drop > 12 ? 0xa2957a : LIME, { q: 0.32, age: 0.5 });
  g.sheet(
    (u, v) => {
      const x = (u * 2 - 1) * W, h = lip(x); // prettier-ignore
      if (v <= F) {
        const y = DOWN + (h - DOWN) * (v / F);
        return [x, y, face(x, y)];
      }
      const d = ((v - F) / (1 - F)) ** 1.4 * BACK, lower = q.fed === 'pool' ? q.drop - 0.5 : q.drop - 0.1; // prettier-ignore
      const dry = (1 - wet(x)) * (1 - ease(0.5, 2.4, d));
      return [x, wet(x) > 0.5 && d < 3 ? h - 0.02 * d : h * dry + (1 - dry) * min(h, lower), face(x, h) - d];
    },
    Math.round(q.w * (g.fine ? 1.6 + tall * 1.4 : 1.1)),
    Math.round(9 + min(40, q.drop * (g.fine ? 2.4 : 1.4))),
    { ao: (u, v) => (v < F ? 0.55 + 0.45 * (v / F) ** 0.7 : 1) },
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
/** a rounded block of lime rock, r in radius, half sunk */
export function boulder(g, x, y, z, r, seed = 1, colour = GREY) {
  g.push().move(x, y, z).turn(seed * 77); // prettier-ignore
  g.ink('rock', colour, { q: 0.45, age: 0.6 });
  g.sheet((u, v) => {
    const a = u * 2 * PI, b = (v - 0.32) * PI * 0.735, k = r * (0.8 + 0.42 * noise(cos(a) * 1.6 + seed * 3.1 + 9, sin(a) * 1.6 + v * 2.2 + 9)); // prettier-ignore
    return [sin(a) * cos(b) * k * 1.25, sin(b) * k * 0.8, cos(a) * cos(b) * k * 0.95];
  }, 12, 6, { wrap: true }); // prettier-ignore
  g.pop();
}
/** the water that falls, and the foam where it comes down */
export function falling(g, q) {
  const { lip, face } = shape(q);
  g.solid(false);
  q.veils.forEach(([a, b], i) => {
    const x0 = (a - 0.5) * q.w, x1 = (b - 0.5) * q.w, wide = x1 - x0, n = g.fine ? max(3, Math.round(wide * 1.6)) : 2, m = g.fine ? Math.round(8 + min(30, q.drop * 1.9)) : 5, foot = []; // prettier-ignore
    const top = q.drop + (q.fed === 'pool' ? 0.02 : 0.2);
    // rows of points from the lip down: the water never goes back under a ledge, it falls past it
    const rows = [];
    for (let j = 0; j <= m; j++)
      rows.push(
        Array.from({ length: n + 1 }, (_, k) => {
          const x = x0 + (wide * k) / n, y = top - ((top + 0.05) * j) / m, over = rows[j - 1]?.[k]; // prettier-ignore
          const z = max(face(x, min(y, lip(x))) + 0.09, over ? over[2] + (q.form === 'step' ? 0.02 : 0.1 / (1 + j * 0.25)) : -9);
          return [x, y, z];
        }),
      );
    for (let k = 0; k <= n; k++) foot.push(rows[m][k]);
    // it narrows and frays towards the sides; p is how much water there is
    const full = q.drop > 12 ? 0.62 : q.form === 'domes' ? 0.7 : 0.8;
    const at = (u, v) => rows[Math.round((1 - v) * m)][Math.round(u * n)];
    g.ink('marble', 0xe6f1ee, { q: 0, seed: (i * 0.37) % 1 });
    grid(g, n, m, (k, j) => {
      const p = at(k / n, j / m), s = min(1, (min(k, n - k) / n) * 5 + 0.25); // prettier-ignore
      return [p, [0, 0.35, 0.93], p[0], p[1], full * s];
    });
    // a tongue of clear water over the sill
    g.ink('water', SHALLOW);
    grid(g, n, 3, (k, j) => {
      const x = x0 + (wide * k) / n, z = rows[0][k][2] + 0.02; // prettier-ignore
      return [[x, top + 0.012, z - 3 * (j / 3)], [0, 1, 0], x, z, 0];
    });
    // foam spreads from the foot
    const reach = 1.6 + min(3.2, q.drop * 0.28);
    g.ink('marble', 0xe9f4f0, { q: 1 });
    grid(g, n, 4, (k, j) => {
      const f = foot[k], t = 1 - j / 4, wideF = 1 + 0.25 * t; // prettier-ignore
      return [[(x0 + x1) / 2 + (f[0] - (x0 + x1) / 2) * wideF, 0.02, f[2] - 0.3 + reach * t], [0, 1, 0], f[0], f[2] + reach * t, 0.78 * (1 - t) ** 0.8 * min(1, (min(k, n - k) / n) * 4 + 0.2)]; // prettier-ignore
    });
  });
  g.solid(true);
}
// a mesh of n by m squares from f(k, j) -> [point, normal, u, w, p]
function grid(g, n, m, f) {
  const base = g.n;
  for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { const [p, N, u, w, own] = f(k, j); g.v(p, N, u, w, undefined, 1, own); } // prettier-ignore
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = base + j * (n + 1) + k, d = a + n + 1; g.face(a, a + 1, d + 1); g.face(a, d + 1, d); } // prettier-ignore
}
/** the pool: blue as milk with a drop of ink in the middle, pale over the lime at its edge; its rim is a sill the water has built */
export function pool(g, q) {
  const n = g.level ? 56 : 16, base = g.n; // prettier-ignore
  const RINGS = [[0, DEEP], [0.45, DEEP], [0.78, MIDDLE], [0.95, SHALLOW], [1.03, SHALLOW]]; // prettier-ignore
  g.solid(false);
  for (const [r, colour] of RINGS) {
    g.ink('water', colour);
    for (let i = 0; i <= n; i++) {
      const [x, z] = shore(q, i / n, r);
      g.v([x, 0, z], [0, 1, 0], x, -z);
    }
  }
  for (let j = 0; j + 1 < RINGS.length; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, d = a + n + 1; g.face(a, d, d + 1); if (j) g.face(a, d + 1, a + 1); } // prettier-ignore
  g.solid(true);
  // the rim: open where the brook leaves, and under water where it is the sill of the next step
  const gap = (k) => { const a = abs(((k + 0.5) % 1) - 0.5) * 2 * PI; return q.front ? ease(1.25, 0.85, a) : ease(0.36, 0.2, a); }; // prettier-ignore
  g.ink('rock', RIM, { q: 0.12, age: 0.35 });
  const LINE = [[0.97, -0.9], [1, -0.12], [1.02, 0.07], [1.065, 0.16], [1.13, 0.36], [1.24, 0.12]]; // prettier-ignore
  g.sheet((u, v) => {
    const [r, h] = LINE[Math.round(v * 5)], [x, z] = shore(q, 1 - u, r), b = noise(x * 0.9 + 40, z * 0.9 + 40), w = noise(x * 2.6 + 7, z * 2.6); // prettier-ignore
    return [x + (b - 0.5) * 0.4, (h + (h > 0 ? 0.16 * b + 0.07 * w : 0)) * (1 - gap(1 - u)) - 0.5 * gap(1 - u), z + (w - 0.5) * 0.3];
  }, n, 5 / [0.5, 1, 1.6][g.level], { wrap: true }); // prettier-ignore
}
/** the first metres of the brook that leaves the pool */
export function brook(g, q) {
  if (q.front) return;
  const z0 = outlet(q) - 1.2, n = 6; // prettier-ignore
  g.solid(false).ink('water', MIDDLE);
  grid(g, 2, n, (k, j) => {
    const z = z0 + (1 - j / n) * 9, w = 1.7 + 0.6 * noise(z * 0.4, 2) + 1.2 * ease(z0 + 2.4, z0, z); // prettier-ignore
    return [[(k - 1) * w, -0.01 - 0.012 * (z - z0), z], [0, 1, 0], k, z, 0];
  });
  g.solid(true);
}
/** and the one that brings the water, on the terrace over the fall */
export function feeder(g, q) {
  if (q.fed === 'pool') return;
  g.solid(false).ink('water', MIDDLE);
  const [a, b] = [q.veils[0][0], q.veils.at(-1)[1]].map((k) => (k - 0.5) * q.w), n = 8; // prettier-ignore
  grid(g, n, 6, (k, j) => {
    const t = j / 6, w = 1 - 0.72 * ease(0.1, 0.9, t), m = (a + b) / 2, x = m + (a + ((b - a) * k) / n - m) * w, z = -3 - t * 12; // prettier-ignore
    return [[x + (t > 0.2 ? noise(k * 3, j) - 0.5 : 0), q.drop + 0.2, z], [0, 1, 0], x, z, 0];
  });
  g.solid(true);
}
export const span = (q) => hypot(q.w, outlet(q));
/** a tuft of ferns, half a metre high: fronds that bend over */
export function fern(g) {
  g.solid(false).ink('leaf', 0x4c7a30);
  const n = g.close ? 11 : g.fine ? 7 : 4; // prettier-ignore
  for (let i = 0; i < n; i++)
    g.at(0, 0, 0, i * 137.5, 0.8 + 0.4 * hash(i, 3), (g) => {
      const L = [[0, 0, 0.03], [0.3, 0.2, 0.1], [0.42, 0.46, 0.09], [0.36, 0.72, 0.01]]; // prettier-ignore
      for (let j = g.fine ? 0 : 1; j < 3; j++) {
        const [y, z, w] = L[j], [Y, Z, W] = L[j + 1]; // prettier-ignore
        g.quad([-w, y, z], [w, y, z], [W, Y, Z], [-W, Y, Z], { E: false });
      }
    });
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
