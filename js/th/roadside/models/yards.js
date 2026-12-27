// Behind and beside a country house: the hens and their basket, bananas, a tin roof for the pickup, a line of washing, firewood. Front is +z,
// away from the wall.
import { M, rnd, STEEL } from './parts.js';
const TAU = Math.PI * 2;
// a hen, beak to +x; peck: its head is at the ground
function hen(f, x, z, a, s, col, tail, peck = false) {
  f.push().move(x, 0, z).turn(a).size(s);
  const [hx, hy] = peck ? [0.25, 0.06] : [0.145, 0.37],
    n = f.q > 1 ? 5 : 10;
  // one skin from the rump over the breast to the head
  f.ink(col, M.leaf).hull(
    peck
      ? [[-0.17, 0.25, 0.02, 0.03], [-0.12, 0.23, 0.065, 0.075], [-0.02, 0.21, 0.092, 0.1], [0.07, 0.19, 0.08, 0.085], [0.13, 0.155, 0.05, 0.055], [0.19, 0.105, 0.034, 0.036], [0.235, 0.07, 0.03, 0.03], [0.275, 0.05, 0.012, 0.014]]
      : [[-0.17, 0.27, 0.02, 0.03], [-0.12, 0.235, 0.065, 0.075], [-0.02, 0.205, 0.092, 0.1], [0.06, 0.225, 0.08, 0.1], [0.1, 0.275, 0.05, 0.075], [0.118, 0.33, 0.034, 0.05], [0.15, 0.365, 0.03, 0.034], [0.18, 0.365, 0.012, 0.014]],
    n,
  );
  f.ink(tail, M.leaf);
  if (f.q < 2) for (const w of [-1, 1]) f.ball(-0.035, 0.215, w * 0.078, 0.1, 0.055, 0.024, 8);
  // the tail: a fan of feathers that curl over
  for (let i = 0; i < (f.q > 1 ? 2 : 6); i++) {
    const u = i / 5,
      k = (i % 2 ? 1 : -1) * 0.022,
      T = [[-0.12, 0.24], [-0.19 - 0.02 * u, 0.3 + 0.07 * u], [-0.25 - 0.03 * (1 - u), 0.3 + 0.1 * u], [-0.29, 0.22 + 0.12 * u]];
    for (let j = 0; j < 3; j++) f.quad([T[j][0], T[j][1] - 0.022, k * j], [T[j][0], T[j][1] + 0.022, k * j], [T[j + 1][0], T[j + 1][1] + (j < 2 ? 0.02 : 0.004), k * (j + 1)], [T[j + 1][0], T[j + 1][1] - (j < 2 ? 0.02 : 0.004), k * (j + 1)]);
  }
  if (f.q < 2) {
    f.ink(0xb8281c, M.plastic).ball(hx + 0.005, hy + 0.034, 0, 0.032, 0.02, 0.006, 6).ball(hx + 0.03, hy - 0.035, 0, 0.01, 0.02, 0.008, 5);
    f.ink(0xd8a030, M.plastic).rod([hx + 0.025, hy, 0], [hx + 0.065, hy - (peck ? 0.035 : 0.01), 0], 0.011, 0.002, 4);
    for (const w of [-0.035, 0.035]) {
      f.rod([0, 0.13, w], [0.012, 0, w], 0.007, undefined, 4);
      for (const t of [-0.03, 0, 0.03]) f.rod([0.01, 0.006, w], [0.06, 0.004, w + t], 0.005, undefined, 3);
    }
  }
  return f.pop();
} // prettier-ignore
// one leaf of a banana: a broad blade that arches over, its halves folded up from the rib, torn by the wind
function blade(f, y, a, len, up, col, R) {
  const n = f.q > 2 ? 2 : f.q > 1 ? 3 : f.q ? 5 : 10,
    W = len * R.in(0.13, 0.17),
    fold = R.in(-0.5, 0.1),
    P = (t) => [len * (0.25 * t + 0.75 * t * t * (1.35 - 0.35 * t)), y + up * (t * 1.9 - t * t * 1.05) - len * 0.42 * t ** 4],
    wide = (t) => W * Math.min(1, (t - 0.16) * 6) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (t - 0.45) / 0.57) ** 2.4));
  f.push().turn(a);
  for (let i = 0; i < n; i++) {
    const t0 = 0.18 + (0.82 * i) / n,
      t1 = 0.18 + (0.82 * (i + (f.q ? 1 : R.in(0.88, 1)))) / n,
      [x0, y0] = P(t0),
      [x1, y1] = P(t1);
    for (const s of [-1, 1]) {
      const g = fold + R.in(-0.16, 0.1),
        w0 = wide(t0 + 0.01),
        w1 = wide(t1);
      f.ink(col, M.leaf).quad([x0, y0, 0], [x1, y1, 0], [x1 + 0.04, y1 + g * w1, s * w1], [x0 + 0.04, y0 + g * w0, s * w0]);
    }
  }
  if (f.q < 2) f.ink(0xa3ac5c, M.leaf).tube([[0, y - 0.15, 0], [...P(0.18), 0], [...P(0.45), 0], [...P(0.75), 0]], 0.018, 4);
  return f.pop();
} // prettier-ignore
export const YARDS = {
  hens: (f) => {
    // the basket they are kept under: split bamboo, open at the top
    const n = f.q > 1 ? 8 : f.q ? 14 : 22,
      prof = [[0.46, 0], [0.47, 0.18], [0.42, 0.38], [0.29, 0.54], [0.13, 0.6]];
    f.ink(0xb8965a, M.wood);
    for (let i = 0; i < n; i++) {
      const c = Math.cos((i / n) * TAU),
        s = Math.sin((i / n) * TAU),
        w = f.q > 1 ? 0.022 : 0.011;
      for (let k = 0; k + 1 < prof.length; k++) f.rod([c * prof[k][0] - 0.35, prof[k][1], s * prof[k][0]], [c * prof[k + 1][0] - 0.35, prof[k + 1][1], s * prof[k + 1][0]], w, undefined, 3);
    }
    for (const [r, y] of f.q > 1 ? [prof[0], prof[4]] : [prof[0], [0.47, 0.13], [0.45, 0.28], [0.37, 0.46], prof[4]]) {
      const P = [];
      for (let i = 0; i <= 16; i++) P.push([Math.cos((i / 16) * TAU) * r - 0.35, y + 0.01, Math.sin((i / 16) * TAU) * r]);
      f.tube(P, 0.012, 3);
    }
    hen(f, -0.35, 0.02, 0.7, 1.12, 0x8a3a18, 0x16261e);
    hen(f, 0.5, 0.3, 2.4, 0.95, 0x7a5230, 0x3a2a1c, true);
    hen(f, 0.75, -0.35, -0.5, 0.9, 0x23201e, 0x1a1a1c);
    hen(f, 0.35, 0.85, 0.4, 0.95, 0xb98a50, 0x5a3a20, true);
    if (f.q < 2) for (const [x, z, a] of [[0.72, 0.52, 1], [0.86, 0.38, 2.9], [0.62, 0.68, 4], [0.9, 0.62, 5.2]]) f.ink(0xe0b84a, M.leaf).ball(x, 0.05, z, 0.036, 0.034, 0.03, 6).ball(x + 0.03 * Math.cos(a), 0.09, z - 0.03 * Math.sin(a), 0.02, 0.02, 0.02, 5);
    f.ink(0x9aa0a2, M.steel).lathe([[0.1, 0], [0.13, 0.05], [0.115, 0.05], [0.09, 0.015], [0, 0.015]], 12, 0.12, 0, 0.42);
  }, // prettier-ignore
  bananas: (f) => {
    const R = rnd(31);
    for (const [x, z, h, r] of [[0, 0, 2.5, 0.12], [0.75, 0.3, 1.9, 0.095], [-0.6, 0.35, 1.5, 0.08], [0.2, -0.5, 0.8, 0.05]]) {
      f.push().move(x, 0, z).tilt(R.in(-0.07, 0.07), R.in(-0.07, 0.07));
      f.ink(0x7d8a4a, M.leaf).lathe([[r * 1.25, 0], [r, h * 0.3], [r * 0.72, h * 0.8], [r * 0.4, h]], 9);
      // dead sheaths hang down the stem
      f.ink(0x5c4830, M.leaf);
      if (h > 1 && f.q < 3) for (let i = 0; i < (f.q > 1 ? 2 : 5); i++) f.push().turn(i * 1.9 + x).quad([r * 0.8, h * 0.85, -0.05], [r * 0.8, h * 0.85, 0.05], [r + 0.05, h * (0.42 + 0.05 * (i % 3)), 0.05], [r + 0.03, h * (0.38 + 0.06 * (i % 3)), -0.04]).pop();
      const n = Math.round((h > 1 ? 8 : 5) * (f.q > 2 ? 0.63 : 1));
      f.hang((px, py) => Math.max(0, Math.min(1, (py - h * 0.6) / (h * 0.9))) * 0.5, () => {
        for (let i = 0; i < n; i++) blade(f, h * 0.97, i * 2.4 + x * 3, (0.7 + h * 0.5) * R.in(0.8, 1.05), (0.4 + h * 0.4) * R.in(0.5, 1.05), [0x4f7f2c, 0x5f9236, 0x6fa040, 0x47742a][i % 4], R);
      });
      if (h > 2 && f.q < 3) {
        // the bunch, hand over hand, and the red heart below it
        f.ink(0x7d8a4a, M.leaf).tube([[0.03, h, 0], [0.32, h + 0.12, 0.1], [0.46, h - 0.3, 0.14], [0.47, h - 1.05, 0.14]], 0.022, 5);
        if (f.q < 2) for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + k * 0.4,
            c = Math.cos(a),
            s = Math.sin(a),
            y = h - 0.32 - k * 0.12;
          f.ink(k < 2 ? 0x9aa83a : 0x6f8f34, M.fruit).rod([0.465 + c * 0.03, y, 0.14 + s * 0.03], [0.465 + c * 0.12, y + 0.085, 0.14 + s * 0.12], 0.02, 0.013, 5);
        }
        else f.ink(0x7f9a36, M.fruit).ball(0.465, h - 0.55, 0.14, 0.13, 0.32, 0.13, 6);
        f.ink(0x6a1f38, M.fruit).ball(0.47, h - 1.16, 0.14, 0.055, 0.12, 0.055, 7);
      }
      f.pop();
    }
  }, // prettier-ignore
  // five metres and a half by three, the ridges run down to the front
  carport: (f) => {
    f.ink(0x8a7a62, M.wood);
    for (const x of [-2.6, 0, 2.6]) f.rod([x, 0, -1.35], [x, 2.62, -1.35], 0.05, 0.045, 7).rod([x, 0, 1.35], [x, 2.3, 1.35], 0.05, 0.045, 7).rod([x, 2.62, -1.5], [x, 2.27, 1.5], 0.035, undefined, 5);
    for (const [y, z] of [[2.67, -1.3], [2.51, 0], [2.35, 1.3]]) f.rod([-2.8, y, z], [2.8, y, z], 0.03, undefined, 5);
    const S = [0x9ea2a2, 0x8f9696, 0x8a6a52, 0xa3a6a4, 0x7c5a44, 0x989c9a];
    for (let k = 0; k < 6; k++) {
      const n = f.q > 1 ? 1 : f.q ? 6 : 12,
        x0 = -2.9 + k * 0.967,
        lift = (k % 2) * 0.012;
      f.ink(S[k], M.steel);
      for (let i = 0; i < n; i++) {
        const a = x0 + (i / n) * 1.0,
          b = x0 + ((i + 1) / n) * 1.0,
          ya = f.q > 1 ? 0 : (i % 2) * 0.03,
          yb = f.q > 1 ? 0 : ((i + 1) % 2) * 0.03;
        f.quad([a, 2.36 + ya + lift, 1.62], [b, 2.36 + yb + lift, 1.62], [b, 2.75 + yb + lift, -1.62], [a, 2.75 + ya + lift, -1.62]);
      }
    }
    // tyres and stones keep the sheets down
    for (const [x, z] of [[-1.7, 0.4], [1.3, -0.5]]) f.push().move(x, 2.62 - z * 0.12, z).tilt(0.12).ink(0x1c1d1f, M.rubber).lathe([[0.17, 0], [0.29, 0], [0.31, 0.06], [0.29, 0.13], [0.17, 0.13]], 14).pop();
    f.ink(0x3f342a, M.earth).disc(0, 0.012, 0, 0.55, 0, 10, 'y');
  }, // prettier-ignore
  washLine: (f) => {
    const R = rnd(47),
      sag = (x) => 1.72 - 0.16 * (1 - (x / 2.3) ** 2);
    f.ink(0x8a7a5c, M.wood);
    for (const s of [-1, 1]) f.rod([s * 2.3, 0, 0], [s * 2.36, 1.85, 0], 0.035, 0.028, 6).rod([s * 2.36, 1.72, -0.25], [s * 2.36, 1.72, 0.25], 0.018, undefined, 5);
    for (const z of [-0.2, 0.2]) {
      const P = [];
      for (let i = 0; i <= 8; i++) P.push([-2.36 + (i * 4.72) / 8, sag(-2.36 + (i * 4.72) / 8), z]);
      f.ink(0x2f7a8a, M.plastic).tube(P, 0.006, 3).ink(0x8a7a5c, M.wood);
      for (let x = -2.1; x < 1.75; ) {
        const sarong = R.is(0.4),
          w = sarong ? R.in(0.8, 1.0) : R.in(0.3, 0.48),
          h = sarong ? R.in(0.85, 1.0) : R.in(0.4, 0.62),
          c = R.pick([0x7a2438, 0x2a3f78, 0x2f6a58, 0xe4e0d4, 0xc8862a, 0x8a4a7a, 0x3a3a40, 0x9ab8c4, 0xb8402c]),
          y = sag(x + w / 2),
          a = x,
          b = x + w;
        f.hang((_, py) => ((y - py) / h) * 0.95, () => {
          const cloth = (y0, y1, col) => f.ink(col, M.cloth).sheet([a, y - y1, z], [b, y - y1, z], [b, y - y0, z], [a, y - y0, z], 4, 3, (u, v) => [0, 0, 0.035 * Math.sin(u * 9 + x * 5) * (y1 - v * (y1 - y0))]);
          cloth(0, sarong ? h * 0.8 : h, c);
          // the woven border of a sarong
          if (sarong) cloth(h * 0.8, h, 0xc9a040);
          else if (R.is(0.6)) for (const [e, s] of [[a, -1], [b, 1]]) f.ink(c, M.cloth).quad([e, y, z], [e, y - 0.16, z], [e + s * 0.12, y - 0.2, z], [e + s * 0.13, y - 0.07, z]);
        });
        if (f.q === 0) for (const p of [a + 0.04, b - 0.04]) f.ink(R.pick([0xc8321e, 0x2f6ea8, 0xf2c21c]), M.plastic).box(p, y - 0.02, z, 0.012, 0.05, 0.03);
        x = b + R.in(0.06, 0.35);
      }
    }
    f.ink(0xc8321e, M.plastic).lathe([[0.2, 0], [0.27, 0.22], [0.28, 0.22], [0.25, 0.2], [0.19, 0.02]], 16, -0.9, 0, 0.6);
  }, // prettier-ignore
  // split wood in a stack under a sheet of tin, an axe in the block
  firewood: (f) => {
    const R = rnd(9),
      n = f.q > 1 ? 5 : 9;
    for (let j = 0; j < (f.q > 1 ? 4 : 7); j++) for (let i = 0; i < n; i++) {
      const r = (f.q > 1 ? 0.1 : 0.066) * R.in(0.72, 1.12),
        x = -0.75 + ((i + (j % 2) * 0.5 + R.in(-0.12, 0.12)) * 1.5) / n,
        y = 0.07 + j * (f.q > 1 ? 0.17 : 0.103) + R.in(-0.014, 0.014),
        e = 0.24 + R.in(-0.03, 0.03);
      f.ink([0x6a5038, 0x5a4634, 0x7a6048][(i + j) % 3], M.wood).rod([x, y, -0.25], [x, y, e], r, undefined, 5).ink([0xc9a470, 0xb98f5c][i % 2], M.wood).disc(x, y, e + 0.003, r, 0, 5, 'z');
    }
    f.ink(0x8a6a52, M.steel).push().move(0, 0.82, 0).tilt(0.1).box(0, 0, 0, 1.75, 0.012, 0.75).pop();
    f.ink(0x6a543a, M.wood).lathe([[0.2, 0], [0.17, 0.05], [0.17, 0.36], [0, 0.36]], 10, 1.2, 0, 0.3).rod([1.2, 0.42, 0.3], [1.62, 0.78, 0.36], 0.016, undefined, 5).ink(STEEL, M.chrome).box(1.18, 0.35, 0.3, 0.05, 0.13, 0.16);
  }, // prettier-ignore
};
