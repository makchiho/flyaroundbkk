// What fishermen keep between their houses: nets hung up and heaped, traps for crabs, squid drying on lines and frames, boxes of ice, a boat
// on trestles. Front is +z, towards the lane.
import { M, TINT, rnd, stool, basket, stain } from './parts.js';
import { hull, long } from './beach.js';
const { sin, cos, PI } = Math,
  BAMBOO = 0xa48a58,
  ROPE = 0x2f6fae,
  FLOATS = [0xe8641c, 0xf2ead8, 0xe8641c, 0xd8341c, 0xf0b81c];
const post = (f, x, z, h, lean = 0) => f.ink(BAMBOO, M.wood).rod([x, 0, z], [x + lean, h, z], 0.032, 0.026, 6);
// the rope along the head of a net with its floats
function headline(f, P, col, R) {
  f.ink(col, M.plastic).tube(P, 0.011, 4);
  for (let i = 1; i < P.length - 1; i++) {
    const [x, y, z] = P[i];
    f.ink(R.pick(FLOATS), M.card).ball(x, y, z, 0.07, 0.042, 0.042, 8);
  }
}
// a net dropped in folds: ropes and floats lie over it
function folds(f, x, z, l, w, h, col, R) {
  const top = (u, v) => h * Math.max(0, 1 - (u * u + v * v)) ** 0.6 * (0.82 + 0.18 * sin(u * 9 + v * 7 + x * 5));
  const n = [16, 10, 6, 4][f.q],
    at = (i, j) => {
      const a = (i / n) * 2 * PI,
        r = j / 5,
        q = 1 + 0.1 * sin(a * 5 + x) + 0.06 * sin(a * 11);
      return [x + cos(a) * r * l * q * 0.5, j === 5 ? 0.01 : top(cos(a) * r, sin(a) * r) + 0.02, z - sin(a) * r * w * q * 0.5];
    };
  for (const [k, c, m] of [
    [0.9, 0x1d3a34, M.cloth],
    [1, col, M.net],
  ])
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 5; j++) {
        const P = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)].map(([a, b, d]) => [
          x + (a - x) * k,
          b * k,
          z + (d - z) * k,
        ]);
        f.ink(c, m).quad(...P);
      }
  for (let k = 0; k < 3; k++) {
    const P = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        u = -0.8 + 1.6 * t,
        v = 0.55 * sin(t * 7 + k * 2.1) * (0.5 + 0.25 * k);
      P.push([x + (u * l) / 2, top(u, v) + 0.05, z + (v * w) / 2]);
    }
    if (k) f.ink(ROPE, M.plastic).tube(P, 0.012, 4);
    else headline(f, P, ROPE, R);
  }
}
// a folding trap: a cage of wire in netting, 60 x 45 x 20 cm, a mouth at either end
function trap(f, x, y, z, a, col) {
  f.push().move(x, y, z).turn(a);
  if (f.q < 2)
    for (const h of [0.008, 0.192]) {
      f.ink(0x6a4a34, M.steel);
      for (const s of [-1, 1]) f.box(0, h - 0.005, s * 0.22, 0.6, 0.01, 0.01).box(s * 0.3, h - 0.005, 0, 0.01, 0.01, 0.45);
    }
  if (f.q < 1) for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(s * 0.3, 0, t * 0.22, 0.01, 0.2, 0.01);
  f.ink(col, M.net);
  const [l, w, h] = [0.3, 0.22, 0.2];
  for (const s of [-1, 1]) f.quad([-l, 0, s * w], [l, 0, s * w], [l, h, s * w], [-l, h, s * w]).quad([s * l, 0, -w], [s * l, 0, w], [s * l, h, w], [s * l, h, -w]);
  f.flat(0, h, 0, 0.6, 0.44);
  if (f.q < 1) f.ink(0x23302c, M.cloth).box(0, 0.03, 0, 0.1, 0.03, 0.07);
  f.pop();
} // prettier-ignore
// opened along the belly and flat: a pointed mantle, its two fins at the tip, head and arms at the other end; hung by the tip, in the plane z = 0
function squid(f, x, y, z, s, R, flat) {
  const c = R.pick([0xd9b48c, 0xcf9f74, 0xe2c8a4, 0xc48f68]),
    P = (u, v) => (flat ? [x + u * s, y, z + v * s] : [x + u * s, y - v * s, z + 0.012 * sin(u * 30)]);
  f.ink(c, M.cloth);
  f.tri(P(-0.036, 0.09), P(0.036, 0.09), P(0, 0)).quad(P(-0.03, 0.235), P(0.03, 0.235), P(0.036, 0.09), P(-0.036, 0.09));
  if (f.q > 1) return;
  f.ink(R.pick([0xb9805c, 0xc9966e]), M.cloth).tri(P(-0.004, 0.005), P(-0.078, 0.062), P(-0.034, 0.1)).tri(P(0.004, 0.005), P(0.034, 0.1), P(0.078, 0.062));
  f.ink(0x96604c, M.cloth);
  if (f.q > 0) return f.quad(P(-0.022, 0.36), P(0.022, 0.36), P(0.016, 0.235), P(-0.016, 0.235));
  f.quad(P(-0.016, 0.268), P(0.016, 0.268), P(0.018, 0.235), P(-0.018, 0.235));
  for (let i = -2; i <= 2; i++) f.tri(P(i * 0.007 - 0.004, 0.266), P(i * 0.013, 0.4 - 0.014 * i * i), P(i * 0.007 + 0.004, 0.266));
} // prettier-ignore
// a box of white foam as fish travels in, tape round it
function foam(f, x, y, z, a, lid = true) {
  f.push().move(x, y, z).turn(a).ink(0xf0efe9, M.card).box(0, 0, 0, 0.62, 0.34, 0.42, { r: 0.012, top: 1.04 });
  if (lid) f.box(0, 0.34, 0, 0.66, 0.05, 0.46, { r: 0.012 }).ink(0xb08a4a, M.plastic).box(0.12, 0.1, 0, 0.05, 0.294, 0.465);
  else f.ink(0xdfeef4, M.ice).box(0, 0.3, 0, 0.56, 0.04, 0.36);
  f.pop();
}
// silver bodies in a row on ice or in a tray
function catches(f, x, y, z, l, w, n, R) {
  for (let i = 0; i < n; i++) {
    const s = R.in(0.8, 1.15),
      px = x + ((i + 0.5) / n - 0.5) * l;
    f.push().move(px, y, z + R.in(-0.03, 0.03)).turn(PI / 2 + R.in(-0.25, 0.25)).size(s);
    f.ink(R.pick([0xa9b4b8, 0x8f9da4, 0xb9b6a6, 0xc48a7a]), M.fruit).ball(0, 0.02, 0, w * 0.42, 0.026, 0.045, 8);
    if (f.q < 1) f.quad([-w * 0.4, 0.02, 0.006], [-w * 0.4, 0.022, -0.006], [-w * 0.56, 0.022, -0.05], [-w * 0.56, 0.02, 0.05]);
    f.pop();
  }
} // prettier-ignore

export const FISHING = {
  // a gill net over a rail to dry and to be mended: 5 m, the floats along the top, the foot gathered on the ground
  netDry: (f) => {
    const R = rnd(61),
      sag = (x) => 1.82 - 0.12 * (1 - (x / 2.5) ** 2);
    for (const x of [-2.5, 0, 2.5]) post(f, x, 0, 1.95, x * 0.012);
    if (f.q < 2) for (const x of [-2.5, 2.5]) f.rod([x, 1.5, 0], [x * 1.0, 0, -0.75], 0.02, undefined, 5);
    f.rod([-2.62, 1.84, 0], [2.62, 1.84, 0], 0.028, 0.024, 6);
    for (const [z, col, a, b, foot] of [
      [0.05, 0x2f8f7a, -2.42, 1.3, 0.42],
      [-0.05, 0x2f8f7a, -2.3, 1.5, 0.3],
      [0.09, 0x3a7fb4, 0.7, 2.44, 0.36],
    ]) {
      const n = 14,
        k = z > 0 ? 1 : -1;
      f.ink(col, M.net).sheet([a, 0.03, z + foot * k], [b, 0.03, z + foot * k], [b, 1.84, z], [a, 1.84, z], n, 7, (u, v) => {
        const fold = (1 - v) ** 0.6;
        return [0.1 * sin(u * 21 + 2 * k) * fold, (sag(a + (b - a) * u) - 1.82) * v, (0.1 * sin(u * 34) + 0.06 * sin(u * 13 + k)) * fold - k * foot * 0.75 * sin(v * PI * 0.5) * (1 - v)];
      });
      if (z < 0) continue;
      const P = [];
      for (let i = 0; i <= 13; i++) P.push([a + ((b - a) * i) / 13, 1.86 - 0.05 * Math.abs(sin(i * 1.7)), z + 0.04]);
      headline(f, P, col === 0x3a7fb4 ? 0xe8e2d2 : ROPE, R);
    }
    folds(f, -1.1, 0.52, 1.5, 0.6, 0.2, 0x2f8f7a, R);
    f.ink(0xc8321e, M.plastic).lathe([[0.19, 0], [0.26, 0.22], [0.27, 0.22], [0.24, 0.2], [0.18, 0.02]], 14, 1.5, 0, 0.62);
    f.ink(ROPE, M.plastic).lathe([[0.1, 0.03], [0.17, 0.12], [0.1, 0.2]], 10, 1.5, 0, 0.62);
  }, // prettier-ignore
  // where somebody mends: the heap, a stool, floats threaded and waiting, flags on bamboo that mark a net at sea
  netHeap: (f) => {
    const R = rnd(17);
    f.ink(0x2f5f9a, M.cloth).sheet([-1.35, 0.012, 0.85], [1.25, 0.012, 0.9], [1.3, 0.012, -0.8], [-1.3, 0.012, -0.85], 6, 4, (u, v) => [0, 0.012 * (1 + sin(u * 19 + v * 11)), 0]);
    folds(f, -0.3, -0.05, 1.7, 1.25, 0.55, 0x2f8f7a, R);
    folds(f, 0.65, 0.3, 0.9, 0.75, 0.26, 0x9ab4a4, R);
    stool(f, 1.0, 0.95, 0xc8321e);
    for (let i = 0; i < 3; i++) {
      const x = -1.15 + i * 0.13;
      f.ink(BAMBOO, M.wood).rod([x, 0, -0.7], [x - 0.5 + i * 0.1, 2.7 - i * 0.2, -0.95], 0.016, 0.01, 5);
      const c = [x - 0.5 + i * 0.1, 2.68 - i * 0.2, -0.95];
      f.hang((X) => (X - c[0]) / 0.45, () => f.ink([0x1c1c1e, 0xd8341c, 0x1c1c1e][i], M.cloth).sheet([c[0], c[1] - 0.34, c[2]], [c[0] + 0.42, c[1] - 0.34, c[2]], [c[0] + 0.42, c[1], c[2]], [c[0], c[1], c[2]], 3, 2, (u) => [0, 0, 0.03 * sin(u * 7)]));
      f.ink(0xf2ead8, M.card).lathe([[0.1, 0.9], [0.12, 0.95], [0.12, 1.12], [0.1, 1.17]], 10, x - 0.19 + i * 0.03, 0, -0.79);
    }
    for (let i = 0; i < 9; i++) f.ink(R.pick(FLOATS), M.card).ball(1.15 + R.in(-0.22, 0.22), 0.05 + R() * 0.07, -0.35 + R.in(-0.25, 0.25), 0.085, 0.055, 0.055, 8);
  }, // prettier-ignore
  // crab traps: two piles of them and one just put down, the long line they hang on in a basket
  crabTraps: (f) => {
    const R = rnd(29);
    for (const [x, z, n] of [[-0.95, -0.24, 7], [-0.3, -0.24, 8], [0.35, -0.24, 6], [-0.62, 0.26, 4], [0.05, 0.25, 5]])
      for (let i = 0; i < n; i++) trap(f, x + R.in(-0.03, 0.03), i * 0.2, z + R.in(-0.025, 0.025), R.in(-0.07, 0.07), R.pick([0x2f7a5a, 0x2f7a5a, 0x2a6a8a, 0x3f8f5a]));
    trap(f, 0.75, 0, 0.42, 0.5, 0x2f7a5a);
    basket(f, 1.2, 0, -0.18, 0.3, 0.34, 0x2f6ea8, M.plastic);
    f.ink(0xe8dfc8, M.weave);
    for (let i = 0; i < 4; i++) f.lathe([[0.12, 0.2 + i * 0.05], [0.2, 0.22 + i * 0.05], [0.21, 0.26 + i * 0.05], [0.12, 0.28 + i * 0.05]], 12, 1.2 + 0.02 * sin(i * 2), 0, -0.18 + 0.02 * cos(i * 3));
    for (let i = 0; i < 6; i++) f.ink(R.pick(FLOATS), M.card).ball(1.05 + R.in(-0.2, 0.3), 0.06, 0.3 + R.in(-0.18, 0.2), 0.1, 0.06, 0.06, 8);
  }, // prettier-ignore
  // squid pegged to lines between bamboo, three lines one above the other
  squidLine: (f) => {
    const R = rnd(83);
    for (const x of [-2.2, 0, 2.2]) for (const z of [-0.45, 0.45]) post(f, x, z, 1.9, 0);
    for (const z of [-0.45, 0.45]) f.rod([-2.35, 1.86, z], [2.35, 1.86, z], 0.024, undefined, 5);
    for (const x of [-2.2, 0, 2.2]) f.rod([x, 1.8, -0.55], [x, 1.8, 0.55], 0.022, undefined, 5);
    for (const [z, y0] of [[-0.42, 1.78], [0, 1.74], [0.42, 1.78], [0.46, 1.24]])
      for (const s of [-1, 1]) {
        const at = (x) => y0 - 0.05 * (1 - ((x - s * 1.1) / 1.1) ** 2),
          P = [];
        for (let i = 0; i <= 6; i++) P.push([s * 1.1 - 1.1 + (i * 2.2) / 6, at(s * 1.1 - 1.1 + (i * 2.2) / 6), z]);
        f.ink(ROPE, M.plastic).tube(P, 0.005, 3);
        for (let x = s * 1.1 - 0.98; x < s * 1.1 + 1.0; x += R.in(0.12, 0.19)) {
          if (R.is(0.08)) continue;
          const y = at(x);
          f.hang((_, py) => (y - py) * 1.4, () => squid(f, x, y, z, R.in(1.1, 1.5), R, false));
          if (f.q < 1) f.ink(R.pick([0xc8321e, 0x2f6ea8, 0xf2c21c, 0x3a8a4a]), M.plastic).box(x, y - 0.03, z, 0.012, 0.055, 0.03);
        }
      }
    stain(f, 0, 0, 3.6, 1.2, 0x3a3228);
  }, // prettier-ignore
  // small fish and squid spread on netting over a slanting frame
  squidRack: (f) => {
    const R = rnd(37);
    for (const x of [-1.5, 0, 1.5]) (post(f, x, 0.62, 0.72), post(f, x, -0.62, 1.12));
    f.push().move(0, 0.93, 0).tilt(0.31);
    f.ink(BAMBOO, M.wood);
    for (const z of [-0.68, 0, 0.68]) f.rod([-1.65, -0.02, z], [1.65, -0.02, z], 0.024, undefined, 5);
    for (const x of [-1.62, -0.54, 0.54, 1.62]) f.rod([x, -0.04, -0.72], [x, -0.04, 0.72], 0.02, undefined, 5);
    f.ink(0x2a6a9a, M.net).flat(0, 0.008, 0, 3.26, 1.4).flat(0, 0.002, 0, 3.26, 1.4, [0.03, 0.03, 3.29, 1.43]);
    for (let r = 0; r < 4; r++)
      for (let x = -1.5; x < 1.52; x += r === 3 ? 0.13 : 0.17) {
        if (R.is(0.1)) continue;
        if (r < 3) squid(f, x + R.in(-0.015, 0.015), 0.018, -0.66 + r * 0.38, R.in(0.85, 1.05), R, true);
        else if (f.q < 2) f.push().move(x, 0.018, 0.58).turn(PI / 2 + R.in(-0.15, 0.15)).ink(R.pick([0xb8a27a, 0xa98f68, 0xc4b08a]), M.crisp).ball(0, 0, 0, 0.1, 0.012, 0.032, 7).pop();
      }
    f.pop();
    stain(f, 0, 0.1, 2.8, 1.2, 0x3a3228);
  }, // prettier-ignore
  // the catch: foam boxes piled up, one open on ice, the big insulated box, baskets, a spring balance on its stand
  iceBoxes: (f) => {
    const R = rnd(53);
    f.ink(0x2f7fb6, M.plastic).box(-0.75, 0.06, -0.15, 1.1, 0.62, 0.72, { r: 0.04, top: 1.03 }).ink(0xe9eef0, M.plastic).box(-0.75, 0.68, -0.15, 1.17, 0.09, 0.78, { r: 0.035 });
    f.ink(0x17181b, M.rubber);
    for (const x of [-1.15, -0.35]) f.box(x, 0, -0.15, 0.12, 0.06, 0.7);
    foam(f, 0.25, 0, -0.3, 0.04);
    foam(f, 0.26, 0.39, -0.29, -0.06);
    foam(f, 0.24, 0.78, -0.31, 0.1);
    foam(f, 0.95, 0, -0.28, -0.08);
    foam(f, 0.94, 0.39, -0.27, 0.05, false);
    catches(f, 0.94, 0.74, -0.27, 0.5, 0.3, 5, R);
    basket(f, 0.35, 0, 0.38, 0.29, 0.2, 0x2f8f5a, M.plastic);
    catches(f, 0.35, 0.16, 0.38, 0.42, 0.34, 6, R);
    basket(f, -0.35, 0, 0.5, 0.26, 0.24, 0xc8321e, M.plastic);
    f.ink(0x3a4a50, M.liquid).disc?.(-0.35, 0.18, 0.5, 0.22, 0, 12, 'y');
    f.ink(0x3f6fa0, M.plastic).tube([[1.35, 0.02, 0.5], [0.95, 0.02, 0.7], [0.7, 0.02, 0.45], [1.0, 0.02, 0.2], [1.3, 0.02, 0.35], [1.1, 0.02, 0.62], [0.7, 0.02, 0.8]], 0.014, 5);
    stain(f, 0.2, 0.45, 2.6, 1.3, 0x2a2622);
  }, // prettier-ignore
  // a small boat out of the water, on trestles, half of it painted anew
  boatUp: (f) => {
    f.push().move(0, 0.62, 0).size(0.74);
    hull(f, long, [[0.42, 0x7a3c30, M.paint], [0.8, TINT, M.paint], [0.92, 0xe8e2d2, M.paint], [1, TINT, M.paint]], 0x9a6c40, { n: 16, floor: 0.32 });
    f.ink(0x7a4c28, M.wood).tube([[4.75, 0.55, 0], [5.15, 1.1, 0], [5.5, 1.75, 0], [5.72, 2.35, 0]], [0.1, 0.095, 0.08, 0.06], f.q > 1 ? 4 : 7, true);
    // what the sun and the shells have left of the paint
    f.pop();
    for (const x of [-2.3, 0.3, 2.2]) {
      f.ink(0x8a6a44, M.wood).box(x, 0.52, 0, 0.12, 0.12, 1.5);
      for (const s of [-1, 1]) f.rod([x - 0.02, 0.56, s * 0.6], [x - 0.28, 0, s * 0.72], 0.035, undefined, 5).rod([x + 0.02, 0.56, s * 0.6], [x + 0.28, 0, s * 0.72], 0.035, undefined, 5);
    }
    // tins, a brush, a ladder of three steps, an anchor
    for (const [x, z, c] of [[0.9, 0.95, 0x2f6ea8], [1.12, 1.02, 0xf2ead8], [0.98, 1.2, 0xc8321e]]) f.ink(0xb6babb, M.steel).lathe([[0.085, 0], [0.085, 0.19]], 12, x, 0, z).ink(c, M.liquid).lathe([[0.08, 0.18], [0, 0.18]], 12, x, 0, z);
    f.ink(0x8a6a44, M.wood);
    for (const s of [-0.2, 0.2]) f.rod([-1.1 + s, 0, 1.25], [-1.1 + s, 1.25, 0.74], 0.025, undefined, 5);
    for (const t of [0.25, 0.5, 0.75]) f.rod([-1.3, 1.25 * t, 1.25 - 0.51 * t], [-0.9, 1.25 * t, 1.25 - 0.51 * t], 0.018, undefined, 5);
    f.ink(0x5a3a2c, M.steel).rod([-2.6, 0.03, 1.0], [-1.9, 0.05, 1.1], 0.025, undefined, 5).tube([[-2.75, 0.2, 0.75], [-2.62, 0.04, 0.9], [-2.6, 0.03, 1.05], [-2.62, 0.14, 1.28]], 0.022, 5);
  }, // prettier-ignore
};
