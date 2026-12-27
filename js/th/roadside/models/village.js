// What stands along the roads of the villages: the shop that has everything, open and with its boards up. Front is +z, towards the road.
import {
  M,
  rnd,
  print,
  sign,
  bottle,
  jar,
  basket,
  crate,
  gas,
  icebox,
  tube,
  stain,
  tuft,
  bulbs,
  stool,
  STEEL,
  WHITE,
  BLACK,
} from './parts.js';
import { CONC } from './shrines.js';
const TIMBER = 0x7a5636,
  L = 5.2, // length of the front
  D = 3.4,
  HIGH = 2.55,
  FLOOR = 0.14,
  WARES = [0xc8321e, 0xf2b81c, 0x2f7fb6, 0x3a8a4a, 0xe8e2d2, 0xd0641c, 0x8a3ab0, 0xe9437a, 0x1f3f6a, 0xe8e2d2];
// corrugated iron from the back up to the front, sheets of different age, the lip over the road a little bent
function iron(f, x0, x1, z0, y0, z1, y1) {
  const n = Math.round((x1 - x0) / 0.76),
    R = rnd(12);
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      b = x0 + ((x1 - x0) * (i + 1)) / n + 0.04,
      N = [14, 5, 1, 1][f.q],
      lift = (i % 2) * 0.012,
      sag = R.in(-0.03, 0.02),
      P = (t) => 0.014 * Math.cos(t * 34.6) * (f.q < 2 ? 1 : 0) + lift;
    f.ink([0x8a5a3c, 0xa7a9a6, 0x9aa09e, 0x7d4a30, 0xb0b2ae, 0x94613f, 0xa2a5a3][i % 7], M.steel);
    for (let k = 0; k < N; k++) {
      const s = k / N,
        t = (k + 1) / N,
        p = a + (b - a) * s,
        q = a + (b - a) * t;
      f.quad([p, y1 + P(s) + sag, z1], [q, y1 + P(t) + sag, z1], [q, y0 + P(t), z0], [p, y0 + P(s), z0]);
    }
  }
}
// floor, back, sides of boards, posts, roof, and the awning of the front on its two poles
function house(f) {
  f.ink(0x9a968c, M.concrete).box(0, 0, 0.35, L + 0.3, FLOOR, D + 0.9, { r: 0.015 });
  stain(f, 0, 2.6, L * 1.1, 1.8, 0x2a2119);
  for (const s of [-1, 1]) tuft(f, s * (L / 2 + 0.25), -0.6 + s * 0.9, 0.24, 16, 0.2);
  const w = f.q < 1 ? 0.19 : f.q < 2 ? 0.45 : 9,
    R = rnd(5),
    wood = () => R.pick([0x7a5636, 0x6c4a2e, 0x86623f, 0x74573c, 0x5f4730]);
  for (let x = -L / 2; x < L / 2 - 0.01; x += w) {
    const b = Math.min(w, L / 2 - x);
    f.ink(wood(), M.wood).box(x + b / 2, FLOOR, -D / 2, b - 0.008, HIGH - 0.35, 0.03, { sides: 63 });
  }
  for (const s of [-1, 1])
    for (let z = -D / 2; z < D / 2 - 0.01; z += w) {
      const b = Math.min(w, D / 2 - z);
      f.ink(wood(), M.wood).box((s * L) / 2, FLOOR, z + b / 2, 0.03, HIGH - 0.36 + (z + D / 2) * 0.1, b - 0.008);
    }
  f.ink(TIMBER, M.wood);
  for (const x of [-L / 2, -L / 6, L / 6, L / 2]) f.box(x, FLOOR, D / 2, 0.1, HIGH + 0.02, 0.1);
  f.box(0, HIGH + 0.08, D / 2, L + 0.2, 0.12, 0.08);
  iron(f, -L / 2 - 0.35, L / 2 + 0.35, -D / 2 - 0.35, HIGH - 0.22, D / 2 + 0.3, HIGH + 0.28);
  // the lower roof before it
  iron(f, -L / 2 - 0.2, L / 2 + 0.2, D / 2 + 0.05, HIGH + 0.02, D / 2 + 1.35, HIGH - 0.38);
  f.ink(STEEL, M.steel);
  for (const s of [-1, 1]) f.rod([s * (L / 2), 0, D / 2 + 1.2], [s * (L / 2), HIGH - 0.36, D / 2 + 1.2], 0.024, undefined, 6);
  f.rod([-L / 2 - 0.1, HIGH - 0.4, D / 2 + 1.2], [L / 2 + 0.1, HIGH - 0.4, D / 2 + 1.2], 0.02, undefined, 5);
  f.ink(TIMBER, M.wood).box(-0.9, HIGH - 0.02, D / 2 + 1.36, 2.35, 0.03, 0.03).box(-0.9, HIGH + 0.62, D / 2 + 1.36, 2.35, 0.03, 0.03);
  f.rod([-1.8, HIGH - 0.4, D / 2 + 1.33], [-1.8, HIGH + 0.66, D / 2 + 1.33], 0.02).rod([0, HIGH - 0.4, D / 2 + 1.33], [0, HIGH + 0.66, D / 2 + 1.33], 0.02);
  f.ink(0x6a6e70, M.steel).quad([-2.05, HIGH + 0.63, D / 2 + 1.365], [0.25, HIGH + 0.63, D / 2 + 1.365], [0.25, HIGH - 0.02, D / 2 + 1.365], [-2.05, HIGH - 0.02, D / 2 + 1.365]);
  sign(f, -0.9, HIGH + 0.31, D / 2 + 1.38, 2.25, 0.62, 2);
  print(f, L / 2 + 0.02, 1.35, 0.9, 0.42, 0.62, 0, 'poster', 3);
  // rain butt under the corner
  f.ink(0x7a4a34, M.sheen).lathe([[0.24, 0], [0.38, 0.2], [0.42, 0.5], [0.34, 0.76], [0.31, 0.8], [0.34, 0.84], [0.29, 0.84]], 18, L / 2 + 0.55, 0, 0.2);
  f.ink(0xb9bec0, M.steel).lathe([[0.35, 0.85], [0.1, 0.89], [0, 0.89]], 14, L / 2 + 0.55, 0, 0.2);
} // prettier-ignore
// packets in strips of a dozen, clipped one under the other, as they hang in every such shop
function strips(f, x0, x1, y, z, n, seed) {
  const R = rnd(seed);
  for (let i = 0; i < n; i += f.q > 1 ? 3 : 1) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n,
      c = R.pick(WARES),
      m = 3 + Math.floor(R() * 4),
      h = R.in(0.1, 0.15),
      w = Math.min(R.in(0.09, 0.13), ((x1 - x0) / n) * 0.92),
      label = R.pick([0xf4efe0, 0xf2c21c, 0xfafafa]);
    f.hang((_, py) => Math.max(0, (y - py) * 1.1), () => {
      for (let k = 0; k < m; k++) {
        const t = y - k * (h + 0.012);
        f.ink(c, M.plastic).box(x, t - h, z, w * (f.q > 1 ? 2.4 : 1), h, 0.028, { sides: 15 });
        if (!f.q) f.ink(label, M.card).box(x, t - h * 0.62, z + 0.0155, w * 0.72, h * 0.3, 0.002, { sides: 1 });
      }
    });
  }
} // prettier-ignore
export const VILLAGE = {
  grocer: (f) => {
    house(f);
    const R = rnd(21),
      back = -D / 2 + 0.24;
    // shelves to the ceiling along the back and one side: tins, packets, bottles, washing powder
    const shelf = (x0, x1, z, y, d) => {
      f.ink(0x8a6a44, M.wood).box((x0 + x1) / 2, y - 0.025, z, x1 - x0, 0.025, d, { sides: 63 });
      if (f.q > 1) return f.ink(R.pick(WARES), M.card).box((x0 + x1) / 2, y, z, x1 - x0 - 0.1, 0.2, d * 0.7);
      for (let x = x0 + 0.05; x < x1 - 0.08; ) {
        const w = R.in(0.07, 0.17),
          h = R.in(0.12, 0.29),
          c = R.pick(WARES),
          l = R.pick([0xf4efe0, 0xf2c21c, 0x20242a, 0xf4efe0]),
          sort = R(),
          n = 1 + Math.floor(R() * 5);
        for (let i = 0; i < n && x < x1 - w; i++, x += w + 0.01) {
          if (R.is(0.06)) continue; // sold
          const z1 = z + R.in(-0.02, 0.03);
          if (sort < 0.22) f.ink(c, M.sheen).lathe([[w * 0.42, 0], [w * 0.42, h * 0.6], [0, h * 0.6]], 9, x + w / 2, y, z1);
          else if (sort < 0.4 && f.q < 1) bottle(f, x + w / 2, y, z1, Math.min(0.045, w * 0.42), 0.27, [0x3a1a10, 0xc8b04a, 0x7a2a14, 0xe9e2c0][n % 4], c, l);
          else f.ink(c, sort < 0.7 ? M.card : M.plastic).box(x + w / 2, y, z1, w, h, d * 0.6, { sides: 21 });
          if (!f.q && sort >= 0.4) f.ink(l, M.card).box(x + w / 2, y + h * 0.42, z1 + d * 0.3 + 0.001, w * 0.8, h * 0.26, 0.002, { sides: 1 });
        }
        x += R.in(0, 0.06);
      }
    };
    for (let k = 0; k < 5; k++) shelf(-L / 2 + 0.1, L / 2 - 0.1, back, FLOOR + 0.2 + k * 0.4, 0.3);
    f.push().move(-L / 2 + 0.24, 0, 0.1).turn(Math.PI / 2);
    for (let k = 0; k < 4; k++) shelf(-1.3, 1.1, 0, FLOOR + 0.25 + k * 0.42, 0.28);
    f.pop();
    // the counter of glass jars, scales, a fan of sweets on strings above it
    f.ink(0x7a5636, M.wood).box(0.75, FLOOR, 0.75, 2.5, 0.78, 0.5).ink(0xa88a5c, M.wood).box(0.75, FLOOR + 0.78, 0.75, 2.6, 0.03, 0.58);
    const top = FLOOR + 0.81;
    for (let i = 0; i < 8; i++) jar(f, -0.32 + i * 0.19, top, 0.88 - (i % 2) * 0.17, 0.075, 0.19, R.pick([0xe9437a, 0xf2c21c, 0x7a3a1a, 0x6abf4a, 0xe8741c, 0xf0e2c0]), R.pick([0xc8321e, 0x2f6ea8, 0xb9bec0]));
    f.ink(0x2f8f8a, M.paint).box(1.55, top, 0.78, 0.24, 0.17, 0.2, { top: 0.8 }).ink(WHITE, M.card).disc(1.55, top + 0.1, 0.875, 0.062, 0, 14).ink(0xc6cbcd, M.chrome).lathe([[0.03, 0.17], [0.03, 0.2], [0.17, 0.22], [0.19, 0.25]], 16, 1.55, top, 0.78);
    f.ink(0xf4f1e6, M.sheen);
    if (f.q < 2) for (let i = 0; i < 20; i++) f.ink(i % 5 ? 0xd8a878 : 0xf0e0cc, M.fruit).ball(1.83 + (i % 5) * 0.052, top + 0.03 + Math.floor(i / 10) * 0.045, 0.72 + (Math.floor(i / 5) % 2) * 0.055, 0.023, 0.029, 0.023, 7);
    strips(f, -L / 2 + 0.15, -L / 6 - 0.1, HIGH - 0.03, D / 2 - 0.02, 12, 3);
    strips(f, -L / 6 + 0.1, L / 6 - 0.1, HIGH - 0.03, D / 2 - 0.02, 12, 4);
    strips(f, L / 6 + 0.1, L / 2 - 0.5, HIGH - 0.03, D / 2 - 0.02, 9, 5);
    // balls, brooms and buckets under the awning
    const P = [0xe0301c, 0x2f8fd0, 0xf2c21c, 0x3fa84a];
    f.hang((_, y) => Math.max(0, (HIGH - 0.45 - y) * 0.8), () => {
      // a net of balls: a few cords round them, drawn together at the hook
      f.ink(0xe8e2d2, M.plastic);
      if (f.q < 2) for (let i = 0; i < 9; i++) {
        const a = i * 0.698, b = a + 0.5, c = Math.cos(a), s = Math.sin(a);
        f.tube([[2, HIGH - 0.4, D / 2 + 1], [2 + c * 0.15, HIGH - 0.62, D / 2 + 1 + s * 0.13], [2 + Math.cos(b) * 0.2, HIGH - 0.84, D / 2 + 1 + Math.sin(b) * 0.17], [2 + c * 0.1, HIGH - 1.06, D / 2 + 1 + s * 0.09]], 0.004, 3);
      }
      for (let i = 0; i < 4; i++) f.ink(P[i], M.plastic).lathe([[0.09, -0.36], [0.13, -0.14], [0.14, -0.14], [0.13, -0.15]], 13, -2.25 + i * 0.3, HIGH - 0.3 - (i % 2) * 0.18, D / 2 + 1.12);
    });
    for (let i = 0; i < 5; i++) f.ink(P[i % 4], M.plastic).ball(1.92 + (i % 2) * 0.15, HIGH - 0.98 + Math.floor(i / 2) * 0.15, D / 2 + 1.0 + (i % 3) * 0.04, 0.085, 0.085, 0.085, 9);
    // before the counter: rice in open sacks, onions, dried chilies, ice, bottles going back
    for (let i = 0; i < 4; i++) {
      const x = -2.1 + i * 0.52;
      f.ink([0xd8d0bc, 0xc9b99a, 0xdcd6c6, 0xb9a888][i], M.weave).lathe([[0.17, 0], [0.24, 0.12], [0.23, 0.36], [0.255, 0.43], [0.22, 0.44], [0.2, 0.36]], 14, x, FLOOR, 1.38);
      f.ink([0xf4f1e4, 0xefe9d8, 0xb9482c, 0xd8b27a][i], M.grain).lathe([[0.215, 0.38], [0.12, 0.43], [0, 0.45]], 14, x, FLOOR, 1.38);
      print(f, x, FLOOR + 0.55, 1.4, 0.2, 0.075, 2, 'tag', [1, 6, 2, 26][i]);
      f.ink(0x8a6a44, M.wood).rod([x, FLOOR + 0.4, 1.39], [x, FLOOR + 0.52, 1.39], 0.006, undefined, 4);
    }
    f.push().move(0, FLOOR);
    icebox(f, 2.05, 1.3, 0xc8321e, false, 0.8, 0.5, 0.5);
    gas(f, -0.02, 1.48);
    f.pop();
    crate(f, 0.55, FLOOR, 1.45, 0xc8321e, 0.05);
    crate(f, 0.57, FLOOR + 0.31, 1.44, 0xf2b81c, -0.06);
    if (f.q < 2) for (let i = 0; i < 6; i++) bottle(f, 0.4 + (i % 3) * 0.15, FLOOR + 0.35, 1.37 + Math.floor(i / 3) * 0.14, 0.036, 0.27, [0x2f5a2a, 0x3a1a10][i % 2], 0xb9bec0);
    // the bench of the village before it, somebody's glass still on it
    f.ink(0x8a6a44, M.wood).box(-1.45, 0.42, D / 2 + 0.95, 1.7, 0.04, 0.36, { r: 0.008 });
    for (const x of [-2.15, -0.75]) f.ink(TIMBER, M.wood).box(x, 0, D / 2 + 0.95, 0.06, 0.42, 0.3);
    f.ink(0xc9d8d8, M.glass).lathe([[0.025, 0], [0.032, 0.1]], 10, -0.95, 0.46, D / 2 + 0.98);
    stool(f, 0.05, D / 2 + 0.98, 0x2f6ea8);
    basket(f, 1.15, 0, D / 2 + 0.62, 0.22, 0.2);
    f.ink(0, M.leaf).leaves(1.15, 0.24, D / 2 + 0.62, 0.17, 0.09, 0.17, 50, 0.12, [0x4f8238, 0x6f9a3c, 0x3f7030], 4, 0.4);
    tube(f, 0, HIGH - 0.02, 0.3, 1.2, 2.6);
    bulbs(f, [-1.7, HIGH - 0.42, D / 2 + 1.0], [1.4, HIGH - 0.42, D / 2 + 1.0], 2, 0.05, 1.2);
    f.lamp(0, 1.9, 0.1, 3);
  }, // prettier-ignore
  // a place to wait that the village has built itself: posts on stones, a tin roof, benches worn smooth, a jar of water with its dipper
  salaWood: (f) => {
    const W = 3.4, B = 1.9, H = 2.25, R = rnd(31);
    f.ink(0x8f8a7e, M.concrete).box(0, 0, 0, W + 0.5, 0.09, B + 0.6, { r: 0.02 });
    stain(f, 0, 0.9, W, 1.2, 0x2a2119);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      f.ink(CONC, M.concrete).box((s * W) / 2, 0.09, (t * B) / 2, 0.24, 0.2, 0.24, { top: 0.8 });
      f.ink(TIMBER, M.wood).box((s * W) / 2, 0.28, (t * B) / 2, 0.12, H - 0.28 + (t > 0 ? 0.32 : 0), 0.12, { sides: 63 });
    }
    f.box(0, H - 0.1, -B / 2, W + 0.5, 0.12, 0.07).box(0, H + 0.2, B / 2, W + 0.5, 0.12, 0.07);
    for (const s of [-1, 1]) f.rod([(s * W) / 2, H - 0.03, -B / 2], [(s * W) / 2, H + 0.28, B / 2], 0.045, undefined, 5);
    iron(f, -W / 2 - 0.4, W / 2 + 0.4, -B / 2 - 0.45, H - 0.08, B / 2 + 0.6, H + 0.45);
    // seats: two planks along the back, two along the left; slats to lean on, painted long ago
    for (let i = 0; i < 2; i++) {
      f.ink([0x9a7650, 0x8a6844][i], M.wood).box(0.08, 0.5, -B / 2 + 0.2 + i * 0.21, W - 0.2, 0.04, 0.19, { r: 0.008 });
      f.ink([0x92704a, 0x9c7a54][i], M.wood).box(-W / 2 + 0.2 + i * 0.21, 0.5, 0.2, 0.19, 0.04, 1.3, { r: 0.008 });
    }
    f.ink(TIMBER, M.wood);
    for (const x of [-1.2, 0.1, 1.4]) f.box(x, 0.09, -B / 2 + 0.3, 0.08, 0.41, 0.32);
    f.box(-W / 2 + 0.3, 0.09, 0.7, 0.32, 0.41, 0.08);
    for (let k = 0; k < 4; k++) f.ink(R.pick([0x5f94a0, 0x6a9ca6, 0x578a96]), M.wood).box(0, 0.8 + k * 0.17, -B / 2 - 0.02, W - 0.12, 0.12, 0.022);
    for (let k = 0; k < 2; k++) f.ink(R.pick([0x5f94a0, 0x6a9ca6]), M.wood).box(-W / 2 - 0.02, 0.8 + k * 0.17, 0, 0.022, 0.12, B - 0.12);
    // the name, a calendar and a notice, a clock that has stopped
    f.ink(TIMBER, M.wood).box(0, H + 0.1, B / 2 + 0.05, 2.3, 0.3, 0.025);
    sign(f, 0, H + 0.25, B / 2 + 0.066, 2.24, 0.26, 2);
    print(f, -0.5, 1.6, -B / 2 + 0.005, 0.3, 0.45, 2, 'poster', 3);
    print(f, 0.1, 1.62, -B / 2 + 0.005, 0.27, 0.4, 2, 'menu', 15);
    f.ink(0xe9e2c8, M.plastic).box(0.85, 1.5, -B / 2 - 0.005, 0.26, 0.26, 0.03, { r: 0.012 }).ink(BLACK, M.dark).rod([0.85, 1.63, -B / 2 + 0.014], [0.85, 1.72, -B / 2 + 0.014], 0.006, undefined, 4).rod([0.85, 1.63, -B / 2 + 0.014], [0.92, 1.6, -B / 2 + 0.014], 0.006, undefined, 4);
    // water for whoever comes by, a broom, a chair from somebody's kitchen
    f.ink(TIMBER, M.wood).box(W / 2 - 0.2, 0.09, B / 2 - 0.25, 0.4, 0.42, 0.4);
    f.ink(0xa8572e, M.sheen).lathe([[0.1, 0.51], [0.17, 0.62], [0.18, 0.76], [0.1, 0.9], [0.11, 0.94], [0, 0.94]], 16, W / 2 - 0.2, 0, B / 2 - 0.25);
    f.ink(0xb9bec0, M.steel).lathe([[0.045, 0.95], [0.055, 1.01], [0.05, 1.01]], 10, W / 2 - 0.2, 0, B / 2 - 0.25);
    f.ink(0xb9945a, M.wood).rod([-W / 2 + 0.05, 0.4, -B / 2 + 0.52], [-W / 2 + 0.02, 1.45, -B / 2 + 0.3], 0.012, undefined, 5);
    f.ink(0xc8a45c, M.weave).lathe([[0.13, 0.1], [0.05, 0.42], [0, 0.44]], 9, -W / 2 + 0.05, 0, -B / 2 + 0.54);
    stool(f, 0.75, 0.55, 0x3f7fb8);
    tuft(f, W / 2 + 0.3, -B / 2 - 0.2, 0.24, 16, 0.2);
    tuft(f, -W / 2 - 0.3, B / 2 + 0.25, 0.2, 12, 0.18);
    bulbs(f, [-0.3, H - 0.1, 0.2], [0.3, H - 0.1, 0.2], 1, 0.03, 1.0);
  }, // prettier-ignore
  // after nine: folding boards across the front, the bench left out
  grocerShut: (f) => {
    house(f);
    const R = rnd(8),
      n = 13,
      w = (L - 0.1) / n;
    for (let i = 0; i < n; i++) {
      const fold = f.q < 2 ? (i % 2 ? 0.012 : -0.012) : 0;
      f.ink(R.pick([0x3f6f8a, 0x44748c, 0x3a6880, 0x4a7a8e]), M.paint).box(-L / 2 + 0.05 + w * (i + 0.5), FLOOR, D / 2 - 0.03 + fold, w - 0.01, HIGH - 0.02, 0.035);
      if (f.q < 1) for (const y of [0.55, 1.5]) f.ink(0x355e74, M.paint).box(-L / 2 + 0.05 + w * (i + 0.5), y, D / 2 - 0.012 + fold, w * 0.7, 0.7, 0.006, { sides: 1 });
    }
    f.ink(0xa88a3a, M.steel).box(0.02, 1.12, D / 2 + 0.03, 0.06, 0.07, 0.03);
    f.ink(0x8a6a44, M.wood).box(-1.45, 0.42, D / 2 + 0.95, 1.7, 0.04, 0.36, { r: 0.008 });
    for (const x of [-2.15, -0.75]) f.ink(TIMBER, M.wood).box(x, 0, D / 2 + 0.95, 0.06, 0.42, 0.3);
    crate(f, 0.55, FLOOR, 1.95, 0xc8321e, 0.05);
    crate(f, 0.57, FLOOR + 0.31, 1.94, 0xf2b81c, -0.06);
    stool(f, 1.4, D / 2 + 0.75, 0x2f6ea8);
    stool(f, 1.4, D / 2 + 0.75, 0x2f6ea8, 0.52);
    bulbs(f, [-0.6, HIGH - 0.42, D / 2 + 1.0], [0.6, HIGH - 0.42, D / 2 + 1.0], 1, 0.03, 0.9);
  }, // prettier-ignore
};
