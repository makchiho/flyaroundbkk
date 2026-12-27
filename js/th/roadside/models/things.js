// Planting along the road, and what is parked, dried, stacked or thrown away beside it. Front is +z, towards the road.
import { M, TINT, rnd, pick, print, sign, wheel, heap, basket, bottle, STEEL, WHITE, umbrella } from './parts.js';
const CONC = 0xb3aea2,
  LEAF = [0x35602a, 0x42732f, 0x4f8238, 0x2c5226];
// body of a car from its side outline: stations along x with [bottom, top, half width]
const loft = (f, col, rows, mat = M.sheen, pw = 5) => f.ink(col, mat).hull(rows.map(([x, lo, hi, w]) => [x, (lo + hi) / 2, w, (hi - lo) / 2]), 14, true, pw); // prettier-ignore
// a pick-up as half the country drives it: high on its wheels, four doors, an upright nose to +x; gives the height of the bed
export function pickup(f, col) {
  loft(f, col, [[-2.62, 0.6, 0.98, 0.87], [-2.58, 0.55, 1.02, 0.9], [-0.98, 0.48, 1.02, 0.92], [-0.95, 0.48, 1.18, 0.92], [1.0, 0.48, 1.18, 0.92], [1.6, 0.5, 1.17, 0.92], [2.3, 0.54, 1.12, 0.9], [2.5, 0.56, 1.06, 0.87], [2.6, 0.62, 0.96, 0.8]], M.sheen, 7); // prettier-ignore
  // the cabin leans in towards the roof
  const lean = (y) => 0.875 - (y - 1.14) * 0.25,
    ring = ([x, top]) => {
      const y = Math.max(1.15, top - 0.07),
        half = [[lean(1.12), 1.12], [lean(y), y], [lean(y) - 0.1, top]]; // prettier-ignore
      return [...half, ...half.map(([z, h]) => [-z, h]).reverse()].map(([z, h]) => [x, h, z]);
    },
    cabin = [[-0.99, 1.2], [-0.92, 1.75], [-0.3, 1.8], [0.36, 1.79], [0.46, 1.745], [1.28, 1.19]].map(ring); // prettier-ignore
  for (let k = 1; k < cabin.length; k++)
    for (let q = 0; q < 5; q++) f.quad(cabin[k - 1][q], cabin[k][q], cabin[k][q + 1], cabin[k - 1][q + 1]);
  f.ink(0x1a2226, M.glass);
  for (const s of [-1, 1]) {
    const at = (x, y) => [x, y, s * (lean(y) + 0.006)];
    f.quad(at(-0.86, 1.25), at(-0.2, 1.25), at(-0.2, 1.67), at(-0.8, 1.67)).quad(at(-0.1, 1.25), at(1.02, 1.25), at(0.44, 1.67), at(-0.1, 1.67));
  }
  f.quad([1.235, 1.235, -0.76], [1.235, 1.235, 0.76], [0.52, 1.72, 0.64], [0.52, 1.72, -0.64]).quad([-0.985, 1.28, 0.7], [-0.985, 1.28, -0.7], [-0.945, 1.66, -0.62], [-0.945, 1.66, 0.62]);
  if (f.q > 2) {
    // from afar: dark wheels and the bed as a hollow
    f.ink(0x15161a, M.dark).box(-1.79, 1.03, 0, 1.56, 0.02, 1.62, { sides: 16 });
    for (const x of [-1.62, 1.58]) for (const s of [-1, 1]) f.disc(x, 0.42, s * 0.93, 0.42, 0, 14);
    return 1.03;
  }
  // open bed: a floor and dark inner walls above the painted flank
  f.ink(0x23262a, M.paint).box(-1.79, 1.0, 0, 1.56, 0.03, 1.62);
  f.ink(col, M.sheen);
  for (const s of [-1, 1]) f.box(-1.79, 1.0, s * 0.865, 1.62, 0.3, 0.07, { r: 0.015 });
  f.box(-2.58, 1.0, 0, 0.06, 0.3, 1.74, { r: 0.015 }).box(-1.03, 1.0, 0, 0.05, 0.3, 1.7);
  for (const x of [-1.62, 1.58]) for (const s of [-1, 1]) {
    f.ink(0x0c0d0e, M.dark).disc(x, 0.47, s * 0.925, 0.47, 0, 20);
    wheel(f, x, 0.38, s * 0.83, 0.38, 0.24, 6);
  }
  f.ink(0x17191b, M.plastic).box(2.52, 0.44, 0, 0.24, 0.2, 1.74, { r: 0.04 }).box(2.585, 0.72, 0, 0.05, 0.3, 1.0, { r: 0.02 });
  f.ink(0xb9bfc1, M.chrome).box(2.605, 0.86, 0, 0.035, 0.045, 0.98, { r: 0.01 }).box(-2.68, 0.46, 0, 0.14, 0.13, 1.7, { r: 0.03 });
  // the nose: bars in the grille, lamps set in dark housings, the line of the bonnet
  if (f.q < 1) for (const y of [0.62, 0.67, 0.72, 0.77, 0.82]) f.ink(0x2c3033, M.steel).box(2.614, y, 0, 0.012, 0.018, 0.94);
  for (const s of [-1, 1]) {
    f.ink(0x23282b, M.glass).box(2.54, 0.77, s * 0.72, 0.16, 0.2, 0.36, { r: 0.04 }).ink(0xdfe8ea, M.chrome);
    for (const z of [0.65, 0.79]) f.rod([2.6, 0.775, s * z], [2.63, 0.775, s * z], 0.055, 0.062, f.q ? 7 : 14, true);
    f.ink(0xe88a1c, M.reflex).box(2.6, 0.7, s * 0.86, 0.05, 0.05, 0.07).ink(0xb01c14, M.reflex).box(-2.6, 0.74, s * 0.82, 0.07, 0.42, 0.13, { r: 0.01 });
    f.ink(0x17191b, M.plastic).box(1.06, 1.2, s * 1.0, 0.11, 0.17, 0.2, { r: 0.03 }).rod([-0.8, 0.42, s * 0.93], [0.95, 0.42, s * 0.93], 0.035, undefined, 6, true);
    for (const x of [-0.88, -0.14, 0.98]) f.box(x, 0.56, s * 0.921, 0.012, 0.6, 0.006);
    for (const x of [-0.7, 0.04]) f.box(x, 1.02, s * 0.93, 0.16, 0.035, 0.025, { r: 0.01 });
  }
  print(f, 2.65, 0.54, 0, 0.36, 0.14, 0, 'tag', 12);
  print(f, -2.76, 0.6, 0, 0.36, 0.14, 1, 'tag', 13);
  return 1.03;
} // prettier-ignore
// open at the front: a shell drawn down over the ears, a tinted visor lying on it, a dark hollow below
const helmet = (f, x, y, z, col) => {
  f.ink(col, M.sheen).lathe([[0.125, 0], [0.14, 0.08], [0.135, 0.14], [0.105, 0.2], [0.055, 0.232], [0, 0.24]], f.q ? 9 : 14, x, y, z);
  f.ink(0x17191b, M.glass).lathe([[0.138, 0.045], [0.148, 0.08], [0.143, 0.14], [0.13, 0.163]], f.q ? 6 : 12, x, y, z, { from: -0.19, to: 0.19 });
}; // prettier-ignore
export const THINGS = {
  // ---- planting ----
  // bougainvillea on the strip in the middle: a loose bush, more blossom than leaf
  bougain: (f) => {
    const R = rnd(5);
    f.ink(0x6a5c4a, M.bark);
    for (let i = 0; i < 5; i++) f.rod([R.in(-0.15, 0.15), 0, R.in(-0.1, 0.1)], [R.in(-0.7, 0.7), 1.0, R.in(-0.35, 0.35)], 0.03, 0.012, 5);
    f.ink(0, M.leaf);
    f.leaves(0, 0.62, 0, 0.82, 0.5, 0.5, 130, 0.17, LEAF, 3, 0.4).leaves(-0.4, 0.95, 0.05, 0.5, 0.36, 0.4, 100, 0.15, [TINT, TINT, TINT, 0x4f8238], 4, 0.3);
    f.leaves(0.42, 0.9, -0.03, 0.55, 0.4, 0.42, 110, 0.15, [TINT, TINT, TINT, 0x4f8238], 9, 0.3).leaves(0, 1.15, 0, 0.42, 0.3, 0.34, 80, 0.15, [TINT, TINT, 0x4f8238], 12, 0.3);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      f.leaves(Math.cos(a) * 0.95, 1.25 + (i % 3) * 0.12, Math.sin(a) * 0.45, 0.12, 0.2, 0.12, 12, 0.13, [TINT], i + 20, 0.4);
    }
  }, // prettier-ignore
  // a tree clipped into balls, one above the other
  topiary: (f) => {
    f.ink(0x6a5c4a, M.bark).tube([[0, 0, 0], [0.06, 0.6, 0.02], [-0.04, 1.2, 0], [0.03, 1.9, -0.02], [0, 2.4, 0]], [0.07, 0.06, 0.05, 0.04, 0.03], 7);
    for (const [x, y, z, r] of [[0, 2.55, 0, 0.36], [0.5, 1.85, 0.06, 0.29], [-0.52, 1.62, -0.05, 0.31], [0.46, 1.12, -0.12, 0.3], [-0.4, 0.95, 0.14, 0.27]]) {
      if (x) f.ink(0x6a5c4a, M.bark).rod([0, y - 0.3, 0], [x, y, z], 0.03, 0.02, 5);
      f.ink(0x3f7030, M.bush).ball(x, y, z, r * 0.95, r * 0.84, r * 0.95, 11).leaves(x, y, z, r, r * 0.88, r, 85, 0.1, LEAF, x * 9 + 7, 0.12);
    }
  }, // prettier-ignore
  // two metres of clipped hedge
  hedge: (f) => {
    // dark inside, a skin of small leaves over it, a few shoots that have grown since it was clipped
    f.ink(0x47762f, M.bush).box(0, 0, 0, 2.02, 0.58, 0.47, { top: 0.97, r: 0.05 });
    f.ink(0x5a4a38, M.bark);
    const R = rnd(8),
      less = [1, 0.45, 0.2, 0.08][f.q],
      n = Math.round(420 * less),
      big = 0.09 * Math.min(2.6, Math.sqrt(1 / less));
    for (let i = 0; i < n; i++) {
      const top = R() < 0.42,
        s = i % 2 ? 1 : -1,
        end = !top && R() < 0.16,
        x = end ? s * 1.0 : R.in(-1.02, 1.02),
        y = top ? R.in(0.55, 0.62) : 0.04 + 0.56 * Math.sqrt(R()),
        z = top || end ? R.in(-0.24, 0.24) : s * R.in(0.2, 0.26),
        N = top
          ? [R.in(-0.4, 0.4), 0.9, R.in(-0.4, 0.4)]
          : end
            ? [s * 0.9, 0.4, R.in(-0.3, 0.3)]
            : [R.in(-0.3, 0.3), 0.45, s * 0.9],
        L = big * R.in(0.7, 1.3) * (top && R() < 0.07 ? 1.9 : 1),
        a = R() * 6.283,
        u = [Math.cos(a), R.in(-0.1, 0.8), Math.sin(a)],
        v = [-Math.sin(a) * 0.32, 0.1, Math.cos(a) * 0.32],
        P = (k, w) => [x + (u[0] * k + v[0] * w) * L, y + (u[1] * k + v[1] * w) * L, z + (u[2] * k + v[2] * w) * L];
      f.ink(R.pick([...LEAF, 0x5f8f34, 0x7aa040, 0x3a6528]), M.leaf);
      f.hang(
        (_, py) => (py > y + L * 0.2 ? 0.5 : 0.1),
        () =>
          f.quad(
            P(0, 0),
            P(0.45, 1),
            P(1, 0),
            P(0.45, -1),
            [N, N, N, N],
            [
              [0.5, 0],
              [1, 0.45],
              [0.5, 1],
              [0, 0.45],
            ],
          ),
      );
    }
  },
  // concrete bowl with a plant
  planter: (f) => {
    f.ink(CONC, M.concrete).lathe([[0.3, 0], [0.34, 0.04], [0.42, 0.4], [0.46, 0.44], [0.46, 0.5], [0.4, 0.5], [0.38, 0.42]], 16);
    f.ink(0x4a3524, M.earth).disc(0, 0.43, 0, 0.39, 0, 12, 'y').ink(0, M.leaf).leaves(0, 0.78, 0, 0.42, 0.36, 0.42, 110, 0.17, [TINT, ...LEAF], 6, 0.5);
  }, // prettier-ignore
  // ---- parked ----
  // the family scooter; nose to +x, on its side stand
  scooter: (f) => {
    f.push().tilt(0.13);
    const F = 0.62, r = 0.28,
      // only the nearest is rich: they stand everywhere. at(a, b, c): for the nearest, the next, the two far ones; few: every second slice
      at = (a, b, c) => [a, b, c, c][f.q], few = (l) => (f.q > 0 ? l.filter((_, i) => i % 2 === 0 || i === l.length - 1) : l),
      // a mudguard: round the wheel at x from angle a to b, seen from the side, 0 = forwards
      guard = (x, a, b, w, n) => f.hull(Array.from({ length: n + 1 }, (_, i) => {
        const t = a + ((b - a) * i) / n, e = i && i < n ? 1 : 0.75;
        return [x + Math.cos(t) * 0.322, r + Math.sin(t) * 0.322, w * e, 0.014, 0, t - Math.PI / 2];
      }), at(6, 4, 4), true, 3);
    for (const x of [F, -F]) wheel(f, x, r, 0, r, 0.085, 5);
    f.ink(TINT, M.sheen);
    guard(F, 0.35, 2.75, 0.062, at(7, 5, 3));
    // from the lamp under the seat to its front: one closed body
    f.hull((f.q > 1 ? few : (l) => l)([[-0.92, 0.75, 0.03, 0.015], [-0.86, 0.74, 0.08, 0.045], [-0.64, 0.68, 0.13, 0.1], [-0.36, 0.59, 0.155, 0.165], [-0.13, 0.51, 0.15, 0.2], [-0.03, 0.49, 0.13, 0.2], [0.02, 0.475, 0.1, 0.17], [0.045, 0.465, 0.05, 0.1]]), at(10, 7, 6), true, 3);
    // the shield before the knees rises out of the footboard and carries the nose
    f.hull(few([[0.26, 0.3, 0.14, 0.02, 0, 0.1], [0.37, 0.34, 0.18, 0.03, 0, 0.75], [0.44, 0.47, 0.2, 0.045, 0, 1.3], [0.465, 0.66, 0.185, 0.065, 0, 1.6], [0.45, 0.84, 0.14, 0.065, 0, 1.75], [0.42, 0.97, 0.075, 0.05, 0, 1.85], [0.405, 1.02, 0.04, 0.03, 0, 1.85]]), at(9, 7, 5), true, 3);
    // round the handlebar
    f.hull(few([[0.31, 1.03, 0.05, 0.02], [0.35, 1.045, 0.13, 0.045], [0.44, 1.05, 0.15, 0.06], [0.5, 1.03, 0.11, 0.05], [0.53, 1.015, 0.05, 0.025]]), at(8, 5, 4), true, 3);
    f.ink(0x17191b, M.plastic);
    // footboard, belly, the guard over the back wheel with the plate on its end
    f.box(0.13, 0.27, 0, 0.42, 0.045, 0.3, { r: 0.015 });
    if (f.q < 2) f.hull([[-0.3, 0.3, 0.1, 0.06], [0.0, 0.26, 0.11, 0.04], [0.3, 0.27, 0.09, 0.03]], 6);
    if (f.q < 1) for (const s of [-1, 1]) f.rod([0.35, 1.075, s * 0.2], [0.41, 1.07, s * 0.33], 0.005, undefined, 4);
    if (f.q < 2) guard(-F, 1.5, 3.3, 0.06, at(5, 3, 3));
    if (f.q < 1) f.hull([[-0.96, 0.66, 0.05, 0.012, 0, 1.2], [-0.92, 0.72, 0.05, 0.02, 0, 0.9]], 6);
    // the seat lies on the body, higher for the one behind
    f.ink(0x1d1d1f, M.rubber).hull(few([[-0.83, 0.785, 0.07, 0.02], [-0.76, 0.795, 0.12, 0.05], [-0.52, 0.795, 0.14, 0.06], [-0.4, 0.765, 0.145, 0.055], [-0.16, 0.735, 0.135, 0.055], [-0.05, 0.715, 0.11, 0.05], [0.0, 0.695, 0.06, 0.025]]), at(8, 5, 4), true, 3);
    // engine and arm to the back wheel, its spring, the fork down to the front hub
    f.ink(0x6b7073, M.steel).hull([[-0.18, 0.3, 0.05, 0.05, 0.07], [-0.36, 0.3, 0.06, 0.08, 0.09], [-0.62, r, 0.03, 0.06, 0.1], [-0.68, r, 0.02, 0.03, 0.1]], at(8, 6, 4), true, 3);
    f.rod([-0.62, 0.3, 0.12], [-0.52, 0.64, 0.12], 0.022, undefined, 5);
    for (const s of [-1, 1]) f.rod([F, r, s * 0.072], [0.5, 0.66, s * 0.072], 0.019, undefined, 5);
    f.rod([F, r, -0.085], [F, r, 0.085], 0.02, undefined, 5, true);
    f.ink(0xe9f0f2, M.glass).ball(0.5, 1.035, 0, 0.034, 0.042, 0.085, at(8, 6, 5)).ink(0xb01c14, M.reflex).box(-0.915, 0.72, 0, 0.02, 0.05, 0.12);
    if (f.q < 1) for (const s of [-1, 1]) f.ink(0xe8841c, M.reflex).ball(0.495, 0.78, s * 0.115, 0.022, 0.022, 0.034, 6);
    f.ink(0x17191b, M.rubber);
    for (const s of [-1, 1]) f.rod([0.38, 1.05, s * 0.1], [0.32, 1.06, s * 0.34], 0.017, undefined, 5, true);
    for (const s of [-1, 1]) f.ink(0x33373a, M.steel).rod([0.39, 1.07, s * 0.2], [0.42, 1.23, s * 0.26], 0.005, undefined, 4).ink(0x17191b, M.plastic).ball(0.425, 1.27, s * 0.28, 0.014, 0.042, 0.062, at(7, 5, 4)).ink(0xaeb8bd, M.chrome).disc(0.41, 1.27, s * 0.28, 0.036, 0, 8, 'x');
    // the rail one holds on to, the exhaust, the stand
    if (f.q < 2) f.ink(0xb9bfc1, M.chrome).tube([[-0.55, 0.76, 0.135], [-0.78, 0.83, 0.15], [-0.93, 0.84, 0.07], [-0.93, 0.84, -0.07], [-0.78, 0.83, -0.15], [-0.55, 0.76, -0.135]], 0.012, at(5, 3, 3));
    f.ink(0xb9bfc1, M.chrome).rod([-0.2, 0.26, -0.13], [-0.45, 0.29, -0.15], 0.018, undefined, 6).rod([-0.42, 0.29, -0.15], [-0.86, 0.38, -0.155], 0.042, 0.05, 8, true).rod([0.0, 0.26, 0.1], [0.08, -0.02, 0.24], 0.01, undefined, 5);
    sign(f, -0.975, 0.585, 0, 0.19, 0.13, 1, 'number');
    f.pop();
  }, // prettier-ignore
  // the same with a rider's box behind and a helmet on its mirror; with a wire basket full of vegetables
  scooterBox: (f) => {
    THINGS.scooter(f);
    f.push().tilt(0.13).ink(0x17191b, M.steel).box(-0.72, 0.84, 0, 0.42, 0.03, 0.34);
    f.ink(0x2f8f4c, M.plastic).box(-0.74, 0.87, 0, 0.44, 0.42, 0.44, { r: 0.03 }).ink(0x1f6f38, M.plastic).box(-0.74, 1.24, 0, 0.46, 0.06, 0.46, { r: 0.02 }).ink(0xf0eee6, M.reflex).box(-0.74, 1.05, 0, 0.446, 0.03, 0.446);
    helmet(f, 0.42, 1.12, 0.28, 0xe9e6da);
    f.pop();
  }, // prettier-ignore
  scooterBasket: (f) => {
    THINGS.scooter(f);
    f.push().tilt(0.13).ink(0x8f9598, M.steel);
    for (const y of [0.8, 0.93, 1.06]) f.tube([[0.56, y, -0.17], [0.86, y, -0.17], [0.86, y, 0.17], [0.56, y, 0.17], [0.56, y, -0.17]], 0.005, 4);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) f.rod([0.56 + i * 0.06, 0.8, s * 0.17], [0.56 + i * 0.06, 1.06, s * 0.17], 0.0035, undefined, 3);
    for (let i = 0; i < 6; i++) f.rod([0.86, 0.8, -0.17 + i * 0.068], [0.86, 1.06, -0.17 + i * 0.068], 0.0035, undefined, 3);
    f.leaves(0.72, 1.0, 0, 0.13, 0.16, 0.13, 30, 0.09, [0x4f8a34, 0x7ab04a, 0x3f6f2c], 6, 0.6);
    f.hang((_, y) => (0.78 - y) * 2.5, () => f.ink(0xe9437a, M.plastic).sheet([0.22, 0.42, 0.16], [0.42, 0.42, 0.2], [0.4, 0.78, 0.12], [0.3, 0.78, 0.12], 3, 3, (u) => [0, 0, 0.05 * Math.sin(u * 3.14)]));
    helmet(f, -0.3, 0.8, 0, 0x2f5fa8);
    f.pop();
  }, // prettier-ignore
  // a pick-up that sells fruit from its bed
  fruitTruck: (f) => {
    const y = pickup(f, TINT);
    heap(f, -2.05, y, 0, 0.72, 1.4, 0.05, [0xf08a1c, 0xe87a14, 0xf59a2c], { rows: 5 });
    heap(f, -1.35, y, 0, 0.66, 1.4, 0.045, [0x7ab04a, 0xe2bb2a, 0x9ac45a], { rows: 5, sx: 1.4 });
    f.ink(STEEL, M.steel);
    for (const x of [-2.45, -1.0]) for (const s of [-1, 1]) f.rod([x - 0.04, 1.2, s * 0.865], [x - 0.04, 2.15, s * 0.865], 0.016, undefined, 5);
    f.ink(0x2f6ea8, M.cloth).sheet([-2.75, 2.12, 1.15], [-0.85, 2.12, 1.15], [-0.85, 2.16, -0.95], [-2.75, 2.16, -0.95], 4, 7, (u, v) => [0, 0.16 * Math.sin(v * 3.14) - 0.04 * Math.sin(u * 9), 0]);
    print(f, -1.79, 1.28, 0.965, 1.4, 0.44, 2, 'stall', 10);
    f.ink(0xd8d4c8, M.card).box(-1.79, 1.05, 0.95, 1.44, 0.47, 0.012);
    print(f, -2.2, 1.62, 0.72, 0.34, 0.13, 2, 'tag', 3);
    umbrella(f, -3.2, 0.5, 2.3, 1.1, 0xc8321e, 0xf2c21c);
    basket(f, -2.0, 0, 1.25, 0.24, 0.24);
    heap(f, -2.0, 0.14, 1.25, 0.34, 0.34, 0.045, [0xf08a1c, 0xe87a14], { rows: 3 });
  }, // prettier-ignore
  pickup: (f) => void pickup(f, TINT),
  // ten wheels and twelve tonnes of cane, in the cold season; nose to +x
  caneTruck: (f) => {
    const R = rnd(4);
    loft(f, TINT, [[2.35, 0.72, 2.5, 1.16], [2.5, 0.7, 2.68, 1.18], [3.6, 0.7, 2.7, 1.18], [4.0, 0.7, 2.0, 1.16], [4.12, 0.72, 1.4, 1.12]], M.sheen, 6);
    f.ink(0x1a2226, M.glass).quad([4.02, 1.78, -1.0], [4.02, 1.78, 1.0], [3.68, 2.52, 0.94], [3.68, 2.52, -0.94]);
    for (const s of [-1, 1]) f.quad([2.75, 1.72, s * 1.19], [3.75, 1.72, s * 1.19], [3.52, 2.42, s * 1.19], [2.75, 2.42, s * 1.19]);
    f.ink(0x23262a, M.paint).box(-0.9, 0.82, 0, 6.6, 0.24, 1.0).ink(0x9a6b3c, M.wood).box(-1.0, 1.06, 0, 6.6, 0.1, 2.4);
    f.ink(0xd8a01c, M.paint);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) f.box(-4.2 + i * 0.92, 1.0, s * 1.22, 0.09, 2.3, 0.07);
    for (const y of [1.4, 2.2]) for (const s of [-1, 1]) f.box(-1.0, y, s * 1.24, 6.6, 0.12, 0.05);
    for (const x of [3.0, -2.2, -3.5]) for (const s of [-1, 1]) wheel(f, x, 0.5, s * 0.98, 0.5, 0.34, 6);
    // the load: stalks lengthwise, their ends and dry leaves sticking out
    f.ink(0x6a6a34, M.dark).box(-1.0, 1.16, 0, 6.5, 2.35, 2.24, { top: 0.98, topZ: 0.9 });
    const n = f.q < 1 ? 240 : f.q < 2 ? 110 : 40;
    for (let i = 0; i < n; i++) {
      const side = i % 5,
        l = R.in(1.2, 2.4),
        x = R.in(-4.0, 2.0) - l * 0.2,
        y = side < 2 ? 3.45 + R.in(0, 0.2) : R.in(1.25, 3.5),
        z = side < 2 ? R.in(-1.05, 1.05) : (side === 2 ? -1 : 1) * R.in(1.06, 1.14);
      f.ink(R.pick([0x8a7a4a, 0x7a6a5a, 0x9a8a4c, 0x6a5a4a, 0xa89a5a]), M.wood).rod([x, y, z], [x + l, y + R.in(-0.12, 0.12), z + R.in(-0.05, 0.05)], 0.022, 0.018, f.q ? 3 : 5);
    }
    for (let i = 0; i < n; i++) f.ink(R.pick([0xb5a562, 0xa8985a, 0x7a8a3c]), M.leaf).push().move(R.in(-4.4, 2.2), R.in(1.4, 3.6), (R.is(0.5) ? -1 : 1) * R.in(1.1, 1.2)).turn(R() * 6).tilt(R.in(-0.9, 0.2)).flat(0.25, 0, 0, 0.7, 0.05).pop();
    for (let i = 0; i < 26; i++) f.ink(0xc9b87a, M.wood).disc(-4.28, 1.3 + R() * 2.1, R.in(-1, 1), 0.022, 0, 6, 'x');
    f.ink(0xc8321e, M.cloth).sheet([-4.7, 2.0, 0.6], [-4.7, 2.0, 0.95], [-4.6, 2.5, 0.95], [-4.6, 2.5, 0.6], 2, 2, (u) => [0, 0, 0.03 * Math.sin(u * 6)]);
    f.ink(0xb01c14, M.reflex).box(-4.3, 0.85, 0.9, 0.03, 0.14, 0.3).box(-4.3, 0.85, -0.9, 0.03, 0.14, 0.3).ink(WHITE, M.glass).box(4.13, 0.95, 0.8, 0.05, 0.2, 0.3).box(4.13, 0.95, -0.8, 0.05, 0.2, 0.3);
    print(f, 4.135, 0.84, 0, 0.44, 0.17, 0, 'tag', 13);
  }, // prettier-ignore
  // ---- drying, stacked ----
  // rice spread to dry on blue netting along the edge of the road, drawn into furrows; 6 m
  riceDry: (f) => {
    f.ink(0x2f5f9a, M.weave).box(0, 0.004, 0, 6.3, 0.004, 2.2, { sides: 16 });
    const n = f.q < 1 ? 34 : f.q < 2 ? 14 : 1;
    const bump = (u, v) => {
      const e = Math.min(u, 1 - u) * 6,
        g = Math.min(v, 1 - v) * 2.2,
        k = Math.min(1, e * 2.5) * Math.min(1, g * 3.5);
      return [0.03 * Math.sin(v * 17), k * (0.045 + (f.q < 2 ? 0.018 * Math.sin(v * 2 * Math.PI * 9 + 0.6 * Math.sin(u * 14)) : 0)), 0.05 * Math.sin(u * 13)];
    };
    f.ink(0xd2a552, M.grain).sheet([-3, 0.006, 0.97], [3, 0.006, 0.97], [3, 0.006, -0.97], [-3, 0.006, -0.97], f.q < 2 ? 16 : 2, n * 1.4, bump);
    // the rake lies where the work stopped
    f.ink(0xb9924e, M.wood).rod([1.2, 0.09, 0.6], [2.9, 0.07, 1.25], 0.016, undefined, 6).push().move(1.2, 0.06, 0.6).turn(-0.36).box(0, 0, 0, 0.05, 0.05, 0.7);
    for (let i = 0; i < 7; i++) f.box(0, -0.04, -0.3 + i * 0.1, 0.02, 0.06, 0.02);
    f.pop();
    for (const [x, z] of [[-3.05, 1], [3.05, 1], [-3.05, -1], [3.05, -1]]) f.ink(0x8a7f72, M.concrete).ball(x, 0.05, z, 0.12, 0.08, 0.09, 6);
  }, // prettier-ignore
  sacks: (f) => {
    const R = rnd(3);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) f.push().move(-0.9 + i * 0.6 + k * 0.3, k * 0.24, R.in(-0.05, 0.05)).turn(Math.PI / 2 + R.in(-0.12, 0.12)).ink(R.pick([0xe4dcc4, 0xd8ccb0, 0xe9e6da]), M.weave).hull([[-0.45, 0.13, 0.2, 0.07], [-0.36, 0.13, 0.27, 0.125], [0, 0.13, 0.29, 0.135], [0.36, 0.13, 0.27, 0.125], [0.45, 0.13, 0.2, 0.06]], 9, true, 3).pop();
  }, // prettier-ignore
  bin: (f) => {
    f.ink(TINT, M.plastic).box(0, 0.08, 0, 0.5, 0.86, 0.54, { top: 1.16, r: 0.03 }).box(0, 0.94, 0.0, 0.62, 0.07, 0.68, { r: 0.03, top: 0.94 });
    wheel(f, -0.2, 0.1, -0.28, 0.1, 0.05, 0, false);
    wheel(f, 0.2, 0.1, -0.28, 0.1, 0.05, 0, false);
    print(f, 0, 0.56, 0.31, 0.3, 0.3, 2, 'plate', 62);
  }, // prettier-ignore
  trash: (f) => {
    const R = rnd(6);
    for (let i = 0; i < 7; i++) {
      const x = R.in(-0.55, 0.55),
        z = R.in(-0.25, 0.25),
        r = R.in(0.18, 0.28);
      f.ink(R.pick([0x17191b, 0x17191b, 0x2a2c30, 0xe9e6da]), M.plastic).lathe([[r * 0.8, 0], [r, r * 0.5], [r * 0.85, r * 1.1], [r * 0.3, r * 1.5], [r * 0.12, r * 1.6], [r * 0.3, r * 1.85]], 9, x, 0, z, { ry: R.in(0.8, 1.1) });
    }
    f.ink(0xc9a46a, M.card).push().move(0.75, 0, 0.1).turn(0.4).box(0, 0, 0, 0.42, 0.3, 0.32).pop();
  }, // prettier-ignore
  // drinking water by the bottle for a coin
  waterBox: (f) => {
    f.ink(0xe9f2f4, M.sheen).box(0, 0.08, 0, 0.72, 1.72, 0.62, { r: 0.03 }).ink(0x2f6ea8, M.sheen).box(0, 1.55, 0.01, 0.74, 0.26, 0.64, { r: 0.02 });
    f.ink(0x101a20, M.dark).box(0, 0.62, 0.312, 0.46, 0.55, 0.01, { sides: 1 }).ink(0xc6cbcd, M.chrome).rod([0, 1.12, 0.33], [0, 1.02, 0.33], 0.02, undefined, 7).box(0, 0.62, 0.33, 0.46, 0.02, 0.1);
    print(f, 0, 1.68, 0.335, 0.62, 0.2, 2, 'tag', 20);
    f.ink(0x9aa0a2, M.steel).box(0.26, 1.28, 0.315, 0.1, 0.14, 0.012).ink(0x5aff7a, M.led).box(0.26, 1.46, 0.315, 0.09, 0.035, 0.006, { sides: 1 }).ink(0x9aa0a2, M.steel).box(0, 0, 0, 0.62, 0.08, 0.52);
    f.lamp(0, 1.4, 0.5, 0.35);
  }, // prettier-ignore
  // money for the telephone, an orange machine as outside every village shop
  topUp: (f) => {
    f.ink(0xe8641c, M.sheen).box(0, 0.1, 0, 0.5, 1.4, 0.4, { r: 0.03 }).ink(0x17191b, M.plastic).box(0, 0, 0, 0.42, 0.1, 0.34).ink(0x2fa8d8, M.led).box(0, 1.02, 0.202, 0.36, 0.3, 0.006, { sides: 1 });
    f.ink(0xf4f4f0, M.led).box(0, 1.1, 0.205, 0.24, 0.05, 0.005, { sides: 1 }).box(0, 1.2, 0.205, 0.3, 0.05, 0.005, { sides: 1 }).ink(0x9aa0a2, M.steel).box(0.0, 0.84, 0.205, 0.22, 0.05, 0.012);
    print(f, 0, 0.55, 0.206, 0.38, 0.38, 2, 'tag', 18);
  }, // prettier-ignore
  // jars that catch the rain, with the dragon of the kilns as a mere band of lighter glaze
  jars: (f) => {
    for (const [x, z, s, c] of [[-0.5, 0, 1.5, 0x5a2c14], [0.55, 0.05, 1.4, 0x6a3418]]) {
      f.ink(c, M.sheen).lathe([[0.16, 0], [0.3, 0.16], [0.36, 0.36], [0.33, 0.55], [0.22, 0.68], [0.23, 0.74], [0.2, 0.74]].map(([a, b]) => [a * s, b * s]), 20, x, 0, z);
      f.ink(0xb9883c, M.sheen).lathe([[0.352 * s, 0.4 * s], [0.352 * s, 0.46 * s]], 20, x, 0, z).ink(0x9aa0a2, M.steel).lathe([[0.25 * s, 0.75 * s], [0.03, 0.8 * s], [0, 0.81 * s]], 16, x, 0, z);
    }
  }, // prettier-ignore
  bench: (f) => {
    f.ink(0xc9c2b2, M.sheen)
      .box(0, 0.4, 0, 1.4, 0.07, 0.42, { r: 0.02 })
      .box(-0.48, 0, 0, 0.12, 0.4, 0.36, { r: 0.02 })
      .box(0.48, 0, 0, 0.12, 0.4, 0.36, { r: 0.02 });
    f.push().move(0, 0.46, -0.2).tilt(-0.16).box(0, 0, 0, 1.4, 0.42, 0.06, { r: 0.02 }).pop();
  },
  hydrant: (f) => {
    f.ink(0xc01c14, M.paint).lathe([[0.15, 0], [0.15, 0.05], [0.09, 0.06], [0.09, 0.55], [0.12, 0.57], [0.11, 0.66], [0.04, 0.72], [0.03, 0.77], [0, 0.78]], 14);
    f.rod([-0.18, 0.44, 0], [0.18, 0.44, 0], 0.045, undefined, 9, true).rod([0, 0.4, 0], [0, 0.4, 0.17], 0.055, undefined, 9, true);
  }, // prettier-ignore
  // wooden trestle with a gas bottle ring and sacks of charcoal: what stands behind a stall
  charcoal: (f) => {
    f.ink(0x2a2826, M.weave);
    for (const [x, z] of [[-0.35, 0], [0.3, 0.05]]) f.lathe([[0.24, 0], [0.27, 0.3], [0.22, 0.62], [0.08, 0.72], [0.14, 0.8]], 11, x, 0, z);
    f.ink(0x17181b, M.earth).ball(0.0, 0.04, 0.35, 0.1, 0.05, 0.07, 6).ball(0.2, 0.03, 0.4, 0.06, 0.04, 0.05, 6);
  }, // prettier-ignore
};
