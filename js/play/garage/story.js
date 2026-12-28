// Three vehicles the stories live on, which no town street has: the farm truck of the paddies (รถอีแต๋น), whose engine sits in the open before the
// driver's knees; the sound truck of a merit fair (รถแห่), a wall of loudspeakers with a stage on top; and the rowing boat of the lotus lake,
// with one paddle that dips and comes back. Same axes and kinds as the rest of the garage.
import { K } from '../../traffic/kinds.js';
import { mix, curve } from '../../traffic/mesh.js';
import { truck } from '../../traffic/big.js';
import { hoop, guard, lens, block } from '../../traffic/bikes.js';
import { PART } from './parts.js';
const s2 = [1, -1],
  BODY = [1, 1, 1],
  SECOND = [1, 1, 0.5],
  IRON = [0.05, 0.05, 0.052],
  BLACK = [0.013, 0.013, 0.014],
  STEEL = [0.55, 0.55, 0.56],
  WOOD = [0.24, 0.125, 0.052],
  GREY = [0.3, 0.225, 0.15],
  GOLD = [0.72, 0.42, 0.03],
  CREAM = [0.7, 0.66, 0.55],
  RED = [0.42, 0.018, 0.014],
  // lamps: these keep their own colour (K.neon)
  GLOW = [
    [1, 0.08, 0.35],
    [0.05, 0.5, 1],
    [1, 0.5, 0.04],
    [0.15, 1, 0.3],
    [0.6, 0.12, 1],
  ];
const PLANK = 23; // see boats.js
const turns = (b, part, f) => (b.of ? b.of(part, f) : f(b));
// a row of lozenges, the painter's favourite: along x from a to c on the side s, or across the back when x is given
function lozenges(b, n, at, h, colours) {
  for (let i = 0; i < n; i++) {
    const [p, u, o] = at((i + 0.5) / n),
      w = at.len / n / 2,
      q = (k, y) => [p[0] + u[0] * k + o[0] * 0.004, p[1] + y, p[2] + u[2] * k + o[2] * 0.004];
    const r = (k, y) => q(k, y).map((v, j) => v + o[j] * 0.003),
      f = (u[2] * o[0] - u[0] * o[2] > 0 ? 1 : -1) * w; // seen from outside the corners go round against the clock
    b.ink(colours[i % colours.length], K.flat).quad(q(-f * 0.86, 0), q(0, -h), q(f * 0.86, 0), q(0, h), null, o);
    b.ink(CREAM, K.flat).quad(r(-f * 0.36, 0), r(0, -h * 0.42), r(f * 0.36, 0), r(0, h * 0.42), null, o);
  }
}
const along = (a, c, y, z) => Object.assign((k) => [[mix(a, c, k), y, z], [1, 0, 0], [0, 0, Math.sign(z)]], { len: Math.abs(c - a) }), // prettier-ignore
  across = (x, w, y) => Object.assign((k) => [[x, y, mix(-w, w, k)], [0, 0, 1], [-1, 0, 0]], { len: 2 * w }); // prettier-ignore

// ---- the farm truck ----
export function farmtruck(b, lod) {
  const near = lod > 1,
    t = (p, r = 0.018, o) => b.tube(p, r, near ? 8 : 4, o),
    F = 1.5,
    R = -1.3;
  for (const s of s2) {
    b.put([0, 0, s * 0.68], null, null, () => hoop(b, F, 0.35, 0.17, lod, 1));
    b.put([0, 0, s * 0.72], null, null, () => hoop(b, R, 0.4, 0.21, lod, 1));
  }
  // frame, axles on leaf springs
  b.ink(IRON, K.dark);
  for (const s of s2) b.box(-0.12, 0.5, s * 0.36, 4.5, 0.1, 0.07);
  for (const x of [2.1, 0.9, -0.3, -2.3]) b.box(x, 0.5, 0, 0.07, 0.09, 0.72);
  t([[F, 0.35, -0.66], [F, 0.35, 0.66]], 0.032); // prettier-ignore
  t([[R, 0.4, -0.7], [R, 0.4, 0.7]], 0.04); // prettier-ignore
  if (lod) {
    b.ball(R, 0.4, 0, 0.15, 0.13, 0.12, near ? 14 : 8, near ? 8 : 5);
    t([[1.0, 0.5, 0], [R + 0.12, 0.42, 0]], 0.027); // prettier-ignore
    for (const s of s2) for (const x of [F, R]) for (let k = 0; k < (near ? 4 : 1); k++) b.box(x, 0.415 + (x === R ? 0.05 : 0) + k * 0.018, s * 0.5, 0.86 - k * 0.17, 0.014, 0.055); // prettier-ignore
  }
  // the engine: one lying cylinder, bare between the front wheels; flywheel, hopper, belts, a pipe that looks at the sky
  b.ink([0.4, 0.035, 0.02], K.flat);
  block(b, lod, 1.62, 0.76, -0.02, 0.66, 0.36, 0.36, 0.04);
  block(b, lod, 1.72, 1.0, -0.03, 0.42, 0.16, 0.32, 0.05);
  b.ink([0.62, 0.6, 0.55], K.flat);
  block(b, lod, 1.36, 0.99, 0.02, 0.2, 0.18, 0.26, 0.03);
  b.ink(IRON, K.dark);
  const wheel = (x, y, r, z) => b.lathe([x, y, z], 2, [[0, 0.02], [r * 0.24, 0.035], [r * 0.3, 0.012], [r * 0.8, 0.006], [r * 0.85, 0.035], [r, 0.035], [r, -0.035], [0, -0.035]], near ? 24 : 10); // prettier-ignore
  wheel(1.7, 0.76, 0.235, 0.26);
  wheel(1.12, 0.62, 0.15, 0.26);
  if (near)
    for (const q of [-0.012, 0.012]) {
      t([[1.72, 0.992, 0.262 + q], [1.13, 0.768, 0.262 + q]], 0.008); // prettier-ignore
      t([[1.68, 0.528, 0.262 + q], [1.11, 0.472, 0.262 + q]], 0.008); // prettier-ignore
    }
  t([[1.5, 0.92, -0.2], [1.47, 1.05, -0.27], [1.47, 1.5, -0.28], [1.44, 1.56, -0.28]], 0.027); // prettier-ignore
  b.ink([0.3, 0.12, 0.05], K.rough).lathe([1.47, 1.14, -0.28], 1, [[0.027, 0], [0.058, 0.03], [0.058, 0.22], [0.027, 0.25]], near ? 14 : 6); // prettier-ignore
  b.ink(STEEL, K.chrome).lathe([1.8, 1.08, -0.05], 1, [[0.06, 0], [0.06, 0.05], [0.075, 0.06], [0.075, 0.08], [0, 0.09]], near ? 14 : 6); // prettier-ignore
  if (near) {
    for (let i = 0; i < 6; i++) b.ink(IRON, K.dark).box(1.965, 0.66 + i * 0.045, -0.02, 0.012, 0.016, 0.28);
    b.ink([0.02, 0.05, 0.16], K.flat).soft(1.42, 0.63, -0.26, 0.1, 0.16, 0.1, 0.03);
  }
  // bumper, lamps on their bar, mudguards on stays
  b.ink(BODY, K.flat).box(2.2, 0.5, 0, 0.06, 0.13, 1.5);
  if (near) for (let i = 0; i < 5; i++) b.ink(i & 1 ? BLACK : GOLD, K.flat).quad([2.232, 0.51, (i - 2) * 0.27 - 0.1], [2.232, 0.51, (i - 2) * 0.27 + 0.02], [2.232, 0.62, (i - 2) * 0.27 + 0.1], [2.232, 0.62, (i - 2) * 0.27 - 0.02], null, [1, 0, 0]); // prettier-ignore
  b.ink(STEEL, K.chrome);
  t([[2.12, 0.55, 0.46], [2.12, 1.02, 0.46], [2.1, 1.08, 0.4], [2.1, 1.08, -0.4], [2.12, 1.02, -0.46], [2.12, 0.55, -0.46]], 0.019); // prettier-ignore
  for (const s of s2) {
    b.ink(STEEL, K.chrome).lathe([2.06, 0.93, s * 0.46], 0, [[0, -0.06], [0.06, -0.04], [0.095, 0.05], [0.1, 0.07]], near ? 18 : 8); // prettier-ignore
    lens(b, 2.13, 0.93, 0.092, lod, K.head, 1, s * 0.46, 0.022);
    b.put([0, 0, s * 0.69], null, null, () => guard(b, F, 0.35, 0.43, 0.15, 3.05, 0.13, lod, BODY, K.flat));
    if (lod) {
      b.ink(GOLD, K.flat).put([0, 0, s * 0.69], null, null, () => guard(b, F, 0.35, 0.437, 1.1, 2.1, 0.05, lod, GOLD, K.flat));
      b.ink(IRON, K.dark);
      t([[F, 0.77, s * 0.69], [F, 0.72, s * 0.4]], 0.013); // prettier-ignore
    }
  }
  // the driver's place: a sheet before the knees, floor, bench over a box, the roof on four posts
  const X0 = 0.98,
    X1 = -0.36;
  b.ink(BODY, K.flat).sheet([[X0 + 0.04, 0.58], [X0 + 0.03, 0.9], [X0 - 0.02, 1.12], [X0 - 0.1, 1.19], [X0 - 0.24, 1.17]].map(([x, y]) => [-0.8, -0.74, 0.74, 0.8].map((z) => [x - (Math.abs(z) > 0.76 ? 0.05 : 0), y, z])), { out: [0.4, 0.6, 0] }); // prettier-ignore
  b.sheet([[X0 + 0.02, 0.58], [X0 - 0.02, 0.9], [X0 - 0.06, 1.09], [X0 - 0.24, 1.15]].map(([x, y]) => [-0.78, 0.78].map((z) => [x - 0.02, y, z])), { out: [3, 1.6, 0] }); // prettier-ignore
  if (lod) lozenges(b, 5, Object.assign((k) => [[X0 + 0.036, 0.8, mix(-0.68, 0.68, k)], [0, 0, 1], [1, 0, 0]], { len: 1.36 }), 0.13, [GOLD, SECOND]); // prettier-ignore
  b.ink(GREY, K.rough);
  for (let k = 0; k < (near ? 7 : 1); k++) b.box(X0 - (near ? 0.1 + k * 0.19 : 0.66), 0.56, 0, near ? 0.18 : 1.3, 0.035, 1.56);
  b.ink(WOOD, K.rough).box(0.02, 0.59, 0, 0.42, 0.3, 1.4);
  b.ink([0.03, 0.1, 0.09], K.vinyl);
  block(b, lod, 0.03, 0.95, 0, 0.5, 0.12, 1.44, 0.045);
  b.put([-0.25, 1.24, 0], [0, 0.14, 0], null, () => block(b, lod, 0, 0, 0, 0.09, 0.36, 1.44, 0.035));
  b.ink(STEEL, K.flat);
  for (const s of s2) {
    t([[X0 - 0.1, 1.15, s * 0.74], [X0 - 0.2, 2.06, s * 0.72]], 0.02); // prettier-ignore
    t([[X1 - 0.02, 0.6, s * 0.74], [X1 - 0.06, 2.06, s * 0.72]], 0.02); // prettier-ignore
    if (near) t([[X1, 1.38, s * 0.74], [0.0, 1.38, s * 0.76], [0.12, 1.3, s * 0.76], [0.12, 0.98, s * 0.74]], 0.014); // prettier-ignore
  }
  // the roof: painted sheet, a little round, with a scalloped board along its edges
  const n = near ? 10 : 4,
    roof = (x, d = 0) => Array.from({ length: n + 1 }, (_, k) => { const q = (k / n) * 2 - 1; return [x, 2.2 - 0.13 * q * q - d, q * (0.86 - d)]; }), // prettier-ignore
    A = X0 + 0.12,
    Z = X1 - 0.22;
  b.ink(BODY, K.flat).sheet([roof(A), roof(Z)], { out: [0.3, 0, 0] });
  b.ink([0.62, 0.62, 0.58], K.flat).sheet([roof(A, 0.02), roof(Z, 0.02)], { out: [0.3, 9, 0] });
  b.ink(GOLD, K.flat);
  for (const s of s2) {
    const m = near ? 18 : 3;
    b.sheet(Array.from({ length: m + 1 }, (_, i) => { const x = mix(A, Z, i / m); return [[x, 2.085, s * 0.868], [x, (i & 1 ? 1.985 : 2.02), s * 0.872]]; }), { out: [0.3, 2, 0] }); // prettier-ignore
  }
  for (const [x, o] of [[A, 1], [Z, -1]]) b.sheet(roof(x).map((p, k) => [[x + o * 0.006, p[1], p[2]], [x + o * 0.006, p[1] - (k & 1 ? 0.1 : 0.07), p[2]]]), { out: [0.3, 2, 0] }); // prettier-ignore
  // ---- the bed: boards between posts, painted along the top, with lozenges as on every farm truck of the northeast ----
  const x0 = X1 - 0.12,
    x1 = -2.42,
    xm = (x0 + x1) / 2,
    long = x0 - x1,
    w = 0.86,
    y = 0.84;
  b.ink(IRON, K.dark);
  for (const x of [x0 - 0.2, -1.0, -1.65, x1 + 0.15]) b.box(x, 0.72, 0, 0.06, 0.1, 1.7);
  if (near) for (let k = 0; k < 9; k++) b.ink(GREY, K.rough).box(xm, y, (k - 4) * 0.19, long, 0.035, 0.18);
  else b.ink(GREY, K.rough).box(xm, y, 0, long, 0.035, 2 * w);
  const boards = [WOOD, BODY, WOOD, SECOND];
  for (const s of s2) {
    for (let k = 0; k < 4; k++)
      b.ink(boards[k], k & 1 ? K.flat : K.rough).box(xm, y + 0.06 + k * 0.125, s * w, long, 0.112, 0.028);
    b.ink(WOOD, K.rough);
    for (const x of [x0 - 0.03, mix(x0, x1, 0.36), mix(x0, x1, 0.68), x1 + 0.03])
      b.box(x, y - 0.12, s * (w + 0.032), 0.06, 0.72, 0.04);
    if (lod) lozenges(b, 9, along(x0 - 0.1, x1 + 0.1, y + 0.24, s * (w + 0.015)), 0.052, [GOLD, RED, CREAM]);
    b.ink(IRON, K.dark).box(R, 0.795, s * 0.72, 0.9, 0.02, 0.27);
  }
  b.ink(WOOD, K.rough);
  for (const x of [x0, x1]) for (let k = 0; k < 4; k++) b.ink(boards[k], k & 1 ? K.flat : K.rough).box(x, y + 0.06 + k * 0.125, 0, 0.028, 0.112, 2 * w); // prettier-ignore
  if (lod) lozenges(b, 7, across(x1 - 0.015, w - 0.05, y + 0.24), 0.052, [GOLD, RED, CREAM]);
  b.ink(IRON, K.dark).box(x1 - 0.04, 0.6, 0, 0.05, 0.12, 1.66);
  b.ink(BODY, K.tail);
  for (const s of s2) b.quad([x1 - 0.068, 0.605, s * 0.72 - 0.08], [x1 - 0.068, 0.605, s * 0.72 + 0.08], [x1 - 0.068, 0.715, s * 0.72 + 0.08], [x1 - 0.068, 0.715, s * 0.72 - 0.08], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  if (near) {
    // mudflaps, a water can, a coil of rope and a straw hat on its nail
    b.ink(BLACK, K.dark);
    for (const s of s2) b.box(-1.86, 0.3, s * 0.74, 0.014, 0.44, 0.24);
    b.ink([0.02, 0.09, 0.28], K.vinyl).soft(-0.7, 1.0, -0.62, 0.24, 0.3, 0.2, 0.05);
    b.ink(BLACK, K.dark).tube([[-0.62, 1.15, -0.62], [-0.62, 1.2, -0.62], [-0.78, 1.2, -0.62], [-0.78, 1.15, -0.62]], 0.01, 5); // prettier-ignore
    b.ink([0.42, 0.34, 0.2], K.rough);
    for (let k = 0; k < 4; k++) b.lathe([-0.8, 0.88 + k * 0.03, 0.55], 1, [[0.12, -0.016], [0.155, 0], [0.12, 0.016], [0.09, 0], [0.12, -0.016]], 16); // prettier-ignore
  }
  // the lever at his left, wheel and column of the ones that others drive
  b.ink(STEEL, K.chrome);
  t([[0.55, 0.58, -0.02], [0.5, 1.0, 0.0]], 0.011); // prettier-ignore
  b.ink(BLACK, K.dark).ball(0.5, 1.02, 0, 0.03, 0.035, 0.03, near ? 10 : 6, near ? 6 : 4);
}

// ---- the sound truck ----
// a cabinet with one big cone: its front looks along +z; w, h its size
function cabinet(b, lod, w, h, glow, small = 0) {
  b.ink([0.02, 0.02, 0.022], K.dark).box(0, -h / 2, -0.24, w - 0.02, h - 0.02, 0.5);
  if (!lod) return;
  const near = lod > 1,
    r = Math.min(w, h) * 0.43,
    n = near ? 26 : 12;
  b.ink([0.07, 0.07, 0.074], K.dark);
  for (const y of s2) b.box(0, y * (h / 2 - 0.028) - 0.014, 0.015, w - 0.04, 0.028, 0.02);
  if (small) {
    // horns for the high notes, three beside each other
    for (let i = -1; i < 2; i++) {
      const c = i * w * 0.31,
        a = w * 0.135,
        q = h * 0.36;
      b.ink([0.045, 0.045, 0.05], K.vinyl).sheet([[1, 0.022], [0.92, 0.018], [0.5, -0.06], [0.28, -0.12]].map(([k, z]) => [[c - a * k, -q * k, z], [c + a * k, -q * k, z], [c + a * k, q * k, z], [c - a * k, q * k, z], [c - a * k, -q * k, z]]), { hardJ: [1, 2, 3], out: [c, 0, 2] }); // prettier-ignore
      b.ink(BLACK, K.dark).quad([c - a * 0.28, -q * 0.28, -0.12], [c + a * 0.28, -q * 0.28, -0.12], [c + a * 0.28, q * 0.28, -0.12], [c - a * 0.28, q * 0.28, -0.12], null, [0, 0, 1]); // prettier-ignore
    }
    return;
  }
  b.ink(STEEL, K.chrome).lathe([0, 0, 0], 2, [[r * 1.02, 0.012], [r * 0.99, 0.026], [r * 0.95, 0.024], [r * 0.94, 0.012]], n, { out: 1 }); // prettier-ignore
  b.ink(BLACK, K.vinyl).lathe([0, 0, 0], 2, [[r * 0.94, 0.014], [r * 0.89, 0.034], [r * 0.83, 0.014]], n, { out: 1 }); // prettier-ignore
  b.ink([0.075, 0.075, 0.08], K.rough).lathe([0, 0, 0], 2, [[r * 0.83, 0.014], [r * 0.55, -0.055], [r * 0.3, -0.12]], n, { out: 1 }); // prettier-ignore
  b.ink(glow, K.flat).lathe([0, 0, 0], 2, [[r * 0.32, -0.115], [r * 0.24, -0.075], [r * 0.12, -0.05], [0, -0.043]], n, { out: 1 }); // prettier-ignore
  b.ink(glow, K.neon).lathe([0, 0, 0], 2, [[r * 1.09, 0.012], [r * 1.065, 0.026], [r * 1.035, 0.012]], n, { out: 1 }); // prettier-ignore
}
// somebody up on the deck is js/th/folk's business; here only what they play on
function band(b, lod, y) {
  const near = lod > 1,
    n = near ? 18 : 8,
    drum = (x, h, z, r, d, c, ax = 1) => {
      b.ink(c, K.flat).lathe([x, h, z], ax, [[r, -d / 2], [r, d / 2]], n, { out: [x, h, z] }); // prettier-ignore
      for (const q of s2) {
        b.ink(CREAM, K.flat).lathe([x, h, z], ax, [[r, (q * d) / 2], [0, (q * d) / 2]], n, { out: q }); // prettier-ignore
        b.ink(STEEL, K.chrome).lathe([x, h, z], ax, [[r, q * (d / 2 - 0.02)], [r + 0.012, q * (d / 2 - 0.008)], [r, q * (d / 2 + 0.004)]], n, { out: [x, h, z] }); // prettier-ignore
      }
    };
  // the drums before the back wall, keys on their stand to the left, a phin and a khaen on their hooks
  drum(-2.62, y + 0.3, 0, 0.28, 0.42, RED, 0);
  drum(-2.72, y + 0.68, -0.18, 0.14, 0.17, RED);
  drum(-2.72, y + 0.68, 0.18, 0.14, 0.17, RED);
  drum(-2.95, y + 0.36, 0.52, 0.2, 0.36, RED);
  drum(-3.02, y + 0.58, -0.42, 0.17, 0.13, STEEL);
  b.ink([0.6, 0.42, 0.08], K.chrome);
  for (const [x, h, z, r] of [
    [-2.55, 1.02, -0.5, 0.21],
    [-2.62, 1.1, 0.5, 0.23],
    [-3.0, 0.84, -0.66, 0.17],
  ]) {
    // prettier-ignore
    b.lathe([x, y + h, z], 1, [[r, -0.016], [r * 0.3, 0], [r * 0.2, 0.02], [0, 0.026]], n, { out: 1 }); // prettier-ignore
    b.lathe(
      [x, y + h - 0.004, z],
      1,
      [
        [r, -0.016],
        [0, 0],
      ],
      n,
      { out: -1 },
    );
  }
  b.ink(STEEL, K.chrome);
  for (const [x, h, z] of [[-2.55, 1.02, -0.5], [-2.62, 1.1, 0.5], [-3.0, 0.84, -0.66]]) b.tube([[x, y, z], [x, y + h, z]], 0.009, near ? 6 : 3); // prettier-ignore
  for (const s of s2) b.tube([[-1.5 - s * 0.34, y, -0.92], [-1.5 + s * 0.34, y + 0.78, -0.76]], 0.013, near ? 6 : 3); // prettier-ignore
  b.ink([0.02, 0.02, 0.022], K.dark).box(-1.5, y + 0.78, -0.8, 1.08, 0.07, 0.3);
  if (near) {
    b.ink([0.75, 0.75, 0.72], K.vinyl).box(-1.5, y + 0.85, -0.74, 1.0, 0.012, 0.14);
    b.ink(BLACK, K.vinyl);
    for (let i = 0; i < 32; i++)
      if (![2, 6].includes(i % 7)) b.box(-1.98 + (i + 0.5) * 0.0303, y + 0.855, -0.77, 0.014, 0.014, 0.085);
  }
  for (const z of [0.35, -0.35]) {
    b.ink(STEEL, K.chrome).tube([[0.62, y, z], [0.62, y + 1.12, z], [0.5, y + 1.3, z]], 0.01, near ? 6 : 3); // prettier-ignore
    b.ink(BLACK, K.dark).tube([[0.53, y + 1.26, z], [0.42, y + 1.41, z]], [0.017, 0.022], near ? 8 : 4, { cap: true }); // prettier-ignore
    b.ink([0.4, 0.4, 0.42], K.chrome).ball(0.405, y + 1.435, z, 0.034, 0.034, 0.034, near ? 12 : 6, near ? 8 : 4);
  }
}
export const DECK = { y: 2.86, x0: 1.15, x1: -3.5, w: 1.05, roof: 4.8 }; // where the band stands
export function soundtruck(b, lod) {
  const near = lod > 1;
  if (b.sift) {
    truck(b, 2);
    b.sift((t) => Math.floor(b.v[t[0] * 12 + 9] / 32 + 0.001) === 0);
  } else {
    // for the street: the same cab without any of its loads
    b.only = () => b;
    truck(b, lod);
    delete b.only;
  }
  const x0 = 1.56,
    x1 = -3.58,
    long = x0 - x1,
    xm = (x0 + x1) / 2,
    D = DECK,
    y0 = 0.9;
  // platform and the box behind the loudspeakers
  b.ink(BODY, K.flat).box(xm, 0.74, 0, long, 0.16, 2.26);
  b.ink([0.03, 0.03, 0.033], K.dark).box(xm, y0, 0, long - 0.1, D.y - y0 - 0.08, 1.2);
  // six columns a side: two rows of big cones, horns over them
  const cols = 6,
    w = long / cols,
    H = [0.78, 0.7, 0.42];
  for (const s of s2)
    for (let i = 0; i < cols; i++) {
      let y = y0;
      H.forEach((h, k) => {
        b.put([x0 - (i + 0.5) * w, y + h / 2, s * 1.1], [s > 0 ? 0 : Math.PI], null, () => cabinet(b, lod, w, h, GLOW[(i + k * 2) % 5], k === 2)); // prettier-ignore
        y += h;
      });
    }
  // the back: four cones
  for (const s of s2)
    for (const k of [0, 1])
      b.put([x1 + 0.03, y0 + 0.39 + k * 0.74, s * 0.52], [-Math.PI / 2], null, () => cabinet(b, lod, 1.0, 0.76 - k * 0.06, GLOW[(k + (s > 0 ? 1 : 3)) % 5])); // prettier-ignore
  // strips of light between the rows, round the platform, up the corners
  const strip = (x, y, z, l, c) => b.ink(c, K.neon).box(x, y, z, l, 0.03, 0.02);
  for (const s of s2) {
    [0, H[0], H[0] + H[1], H[0] + H[1] + H[2]].forEach((h, k) => strip(xm, y0 + h - 0.015, s * 1.135, long - 0.04, GLOW[k % 5]));
    strip(xm, 0.75, s * 1.14, long - 0.1, GLOW[2]);
    for (const x of [x0 - 0.01, x1 + 0.01]) b.ink(GLOW[4], K.neon).box(x, y0, s * 1.115, 0.03, D.y - y0, 0.03);
  }
  for (const [y, c] of [[0.76, 2], [y0 + 0.77, 0], [y0 + 1.49, 1]]) b.ink(GLOW[c], K.neon).box(x1 - 0.02, y, 0, 0.02, 0.03, 2.1); // prettier-ignore
  // painted band under the deck, with lozenges
  for (const s of s2) if (lod) lozenges(b, 16, along(x0 - 0.05, x1 + 0.05, 0.825, s * 1.13), 0.062, [GOLD, RED, CREAM]); // prettier-ignore
  // ---- the deck over it all ----
  b.ink([0.1, 0.1, 0.105], K.rough).box((D.x0 + D.x1) / 2 + 0.17, D.y - 0.07, 0, long - 0.02, 0.07, 2.2);
  const rail = (p) => b.ink(STEEL, K.chrome).tube(p, 0.02, near ? 7 : 3);
  for (const h of [0.42, 0.78]) rail([[x0 - 0.05, D.y + h, -1.06], [x1 + 0.05, D.y + h, -1.06], [x1 + 0.05, D.y + h, 1.06], [x0 - 0.05, D.y + h, 1.06], [x0 - 0.05, D.y + h, -1.06]]); // prettier-ignore
  if (lod)
    for (const s of s2)
      for (let i = 0; i <= 6; i++) rail([[mix(x0 - 0.05, x1 + 0.05, i / 6), D.y, s * 1.06], [mix(x0 - 0.05, x1 + 0.05, i / 6), D.y + 0.78, s * 1.06]]); // prettier-ignore
  // four posts and a roof with lamps along its edge
  b.ink(BODY, K.flat);
  for (const s of s2) for (const x of [D.x0, x1 + 0.1]) b.box(x, D.y, s * 1.0, 0.07, D.roof - D.y, 0.07);
  b.box((D.x0 + x1) / 2, D.roof, 0, D.x0 - x1 + 0.3, 0.1, 2.3);
  for (const s of s2) {
    b.ink(GLOW[0], K.neon).box((D.x0 + x1) / 2, D.roof + 0.03, s * 1.16, D.x0 - x1 + 0.3, 0.035, 0.02);
    if (lod)
      for (let i = 0; i < 5; i++) {
        // cans that shine down on the band
        const x = mix(D.x0 - 0.3, x1 + 0.5, i / 4);
        b.ink(BLACK, K.dark).tube([[x, D.roof - 0.02, s * 0.8], [x, D.roof - 0.2, s * 0.7]], [0.06, 0.075], near ? 12 : 6); // prettier-ignore
        b.ink(GLOW[(i + (s > 0 ? 0 : 2)) % 5], K.neon).ball(
          x,
          D.roof - 0.2,
          s * 0.7,
          0.062,
          0.03,
          0.062,
          near ? 12 : 6,
          near ? 6 : 4,
        );
      }
  }
  for (const [x, o] of [[D.x0 + 0.16, 1], [x1 - 0.1, -1]]) b.ink(GLOW[1], K.neon).box(x + o * 0.01, D.roof + 0.03, 0, 0.02, 0.035, 2.3); // prettier-ignore
  // the painted board over the cab: a sun with rays, the sign of the troupe
  b.ink(BODY, K.flat).put([1.72, 2.42, 0], [0, -0.12, 0], null, () => {
    b.box(0, 0, 0, 0.06, 0.62, 2.1);
    if (!lod) return;
    const m = near ? 22 : 10;
    for (let i = 0; i < m; i++) {
      const a = (i / m) * Math.PI,
        e = ((i + 1) / m) * Math.PI,
        far = (q) => Math.min(1.0 / Math.max(Math.abs(Math.cos(q)), 0.01), 0.56 / Math.max(Math.sin(q), 0.01));
      b.ink(i & 1 ? GOLD : RED, K.flat);
      const p = (q, r) => [0.034, 0.04 + Math.sin(q) * r, Math.cos(q) * r];
      b.quad(p(a, 0.2), p(e, 0.2), p(e, far(e)), p(a, far(a)), null, [1, 0, 0]);
    }
    b.ink(CREAM, K.flat).lathe([0.036, 0.04, 0], 0, [[0.2, 0], [0, 0.012]], near ? 24 : 10, { out: 1 }); // prettier-ignore
    b.ink(GLOW[2], K.neon).box(0.036, 0.6, 0, 0.02, 0.03, 2.1);
  });
  // two benches along the rail for whoever comes along
  if (lod)
    for (const s of s2) {
      b.ink([0.27, 0.145, 0.066], K.flat).box(-0.45, D.y + 0.35, s * 0.78, 1.6, 0.04, 0.36);
      for (const x of [-1.15, 0.25]) b.ink(STEEL, K.chrome).box(x, D.y + 0.17, s * 0.78, 0.04, 0.34, 0.3);
    }
  band(b, lod, D.y);
}

// ---- the rowing boat ----
export function rowboat(b, lod) {
  const near = lod > 1,
    wide = curve([[-2.75, 0.2], [-2.2, 0.36], [-1, 0.47], [0.3, 0.48], [1.6, 0.36], [2.4, 0.17], [2.85, 0.03]]), // prettier-ignore
    top = curve([[-2.75, 0.5], [-2, 0.36], [-0.8, 0.29], [0.6, 0.29], [1.8, 0.37], [2.5, 0.5], [2.85, 0.62]]), // prettier-ignore
    keel = curve([[-2.75, 0.2], [-2.1, -0.06], [-1, -0.13], [0.8, -0.13], [2.0, -0.03], [2.5, 0.2], [2.85, 0.54]]), // prettier-ignore
    n = [7, 12, 24][lod],
    X = Array.from({ length: n }, (_, i) => mix(-2.75, 2.85, i / (n - 1))),
    ring = (x, d = 0) => {
      const w = Math.max(wide(x) - d, 0.01),
        t = top(x) - (d ? 0.01 : 0),
        k = keel(x) + d;
      return [[1, 1], [0.97, 0.66], [0.88, 0.34], [0.68, 0.1], [0.36, 0.01], [0, 0]].map(([u, v]) => [x, mix(k, t, v), w * u]); // prettier-ignore
    };
  const flat = PLANK;
  b.ink([0.21, 0.092, 0.036], flat).sheet(X.map((x) => ring(x)), { mirror: true, out: [0, 0.3, 0], uv: (i, j) => [X[i], j / 5] }); // prettier-ignore
  b.ink([0.27, 0.145, 0.066], flat).sheet(X.slice(1, -1).map((x) => ring(x, 0.026)), { mirror: true, out: [0, 6, 0], uv: (i, j) => [X[i + 1], j / 5] }); // prettier-ignore
  // the rail, worn pale by hands, and a painted line under it
  b.ink([0.36, 0.2, 0.09], flat).sheet(X.map((x) => { const w = wide(x), t = top(x); return [[x, t - 0.045, w + 0.002], [x, t - 0.036, w + 0.022], [x, t + 0.01, w + 0.022], [x, t + 0.014, w - 0.018], [x, t - 0.02, w - 0.03]]; }), { mirror: true, out: [0, 0.05, 0], uv: (i) => [X[i], 0.4] }); // prettier-ignore
  if (lod) b.ink(BODY, K.flat).sheet(X.map((x) => { const w = wide(x) * 0.985, t = top(x); return [[x, t - 0.085, w + 0.003], [x, t - 0.055, w + 0.007]]; }), { mirror: true, out: [0, 0.1, 0] }); // prettier-ignore
  if (!lod) return;
  // ribs, floor, thwarts
  b.ink([0.17, 0.08, 0.034], flat);
  for (let i = 0; i < (near ? 9 : 4); i++) {
    const x = -1.9 + i * (near ? 0.5 : 1.1),
      R = ring(x, 0.028);
    b.sheet([R.map((p) => [x - 0.016, p[1] + 0.01, p[2] * 0.97]), R.map((p) => [x + 0.016, p[1] + 0.01, p[2] * 0.97])], { mirror: true, out: [x, 6, 0] }); // prettier-ignore
  }
  b.ink([0.29, 0.165, 0.08], flat);
  for (const z of [-0.2, 0, 0.2]) b.box(-0.1, -0.055, z, 3.5, 0.018, 0.185);
  for (const x of [1.45, 0.25, -0.95]) b.box(x, 0.17, 0, 0.24, 0.026, 2 * wide(x) - 0.07);
  b.box(-1.98, 0.22, 0, 0.5, 0.03, 2 * wide(-1.98) - 0.05); // where one sits to paddle
  b.box(2.45, top(2.45) - 0.03, 0, 0.42, 0.022, 0.24);
  b.box(-2.55, top(-2.55) - 0.03, 0, 0.3, 0.022, 0.42);
  // what lies in it: a basket for the lotus stems, a bailer cut from a bottle, a rope at the bow
  b.ink([0.42, 0.29, 0.12], K.rough).lathe([0.86, -0.04, 0.02], 1, [[0.13, 0], [0.2, 0.17], [0.215, 0.19], [0.19, 0.19], [0.12, 0.02], [0, 0.02]], near ? 20 : 8, { out: 1 }); // prettier-ignore
  if (near) {
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        r = 0.045 + 0.012 * k,
        p = [0.86 + Math.cos(a) * r, 0.2 + (k % 3) * 0.035, 0.02 + Math.sin(a) * r];
      b.ink([0.12, 0.2, 0.05], K.vinyl).tube([[0.86 + Math.cos(a) * 0.04, -0.01, 0.02 + Math.sin(a) * 0.04], p], 0.006, 5); // prettier-ignore
      b.ink([0.62, 0.05, 0.24], K.vinyl).lathe(p, 1, [[0.006, 0], [0.03, 0.018], [0.034, 0.045], [0.004, 0.085]], 9, { out: [p[0], p[1] + 0.04, p[2]] }); // prettier-ignore
    }
    b.ink([0.55, 0.6, 0.62], K.vinyl).lathe([-0.45, -0.035, -0.22], 1, [[0.06, 0], [0.066, 0.13], [0.06, 0.13], [0.054, 0.012], [0, 0.012]], 14, { out: 1 }); // prettier-ignore
    b.ink([0.45, 0.37, 0.23], K.rough);
    for (let k = 0; k < 3; k++) b.lathe([1.95, -0.02 + k * 0.024, 0], 1, [[0.09, -0.012], [0.115, 0], [0.09, 0.012], [0.065, 0], [0.09, -0.012]], 14); // prettier-ignore
  }
  // the paddle: held high with the left hand, low with the right, the blade in the water on the right side
  turns(b, PART.fork, () => {
    const [h, l, e] = [PADDLE.high, PADDLE.low, PADDLE.end],
      at = (k) => l.map((q, i) => mix(q, e[i], k));
    b.ink([0.34, 0.19, 0.085], flat).tube([h, l, at(0.45)], [0.015, 0.017, 0.016], near ? 9 : 5); // prettier-ignore
    b.ball(h[0], h[1] + 0.01, h[2], 0.024, 0.02, 0.055, near ? 10 : 6, near ? 6 : 4);
    b.sheet([[0.4, 0.014], [0.5, 0.05], [0.66, 0.082], [0.86, 0.085], [0.97, 0.06], [1.02, 0.012]].map(([k, w]) => { const c = at(k); return [[c[0] - 0.009, c[1], c[2] - w * 0.94], [c[0] - 0.004, c[1], c[2]], [c[0] - 0.009, c[1], c[2] + w * 0.94]]; }), { out: -1 }); // prettier-ignore
    b.sheet([[0.4, 0.014], [0.5, 0.05], [0.66, 0.082], [0.86, 0.085], [0.97, 0.06], [1.02, 0.012]].map(([k, w]) => { const c = at(k); return [[c[0] + 0.009, c[1], c[2] - w * 0.94], [c[0] + 0.012, c[1], c[2]], [c[0] + 0.009, c[1], c[2] + w * 0.94]]; }), { out: 1 }); // prettier-ignore
  });
}
export const PADDLE = { high: [-1.52, 1.02, 0.12], low: [-1.4, 0.66, 0.42], end: [-1.24, -0.42, 0.66], at: [-1.46, 0.84, 0.27] }; // prettier-ignore
/** How the paddle lies t of the way through a stroke: [angle about the side axis, lift, inward tilt] */
export function stroke(t) {
  const u = t - Math.floor(t),
    pull = u < 0.55; // in the water from ahead to behind; then up and forward again
  const k = pull ? u / 0.55 : 1 - (u - 0.55) / 0.45,
    q = k * k * (3 - 2 * k);
  return [
    mix(0.42, -0.5, q),
    pull ? 0 : 0.2 * Math.sin(((u - 0.55) / 0.45) * Math.PI),
    pull ? 0 : -0.25 * Math.sin(((u - 0.55) / 0.45) * Math.PI),
  ];
}
