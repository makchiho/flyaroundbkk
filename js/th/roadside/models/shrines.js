// Houses for the guardian spirits, a tree held in honour, offerings; salas under tiled gables. Front is +z, towards the road.
import { M, rnd, print, sign, heap, garland, tube } from './parts.js';
export const CONC = 0xb3aea2,
  GOLD = 0xd9a441;
const TAU = Math.PI * 2;
// a Thai roof: gables one behind and above the other, steep over a flatter skirt, gilded edges, a hook at each end of the ridge
export function thaiRoof(f, l, w, y, h, { tiers = 2, tile = 0xb5442a, edge = 0x1f6a3f, rim = GOLD, along = 'x' } = {}) {
  f.push().move(0, y, 0);
  if (along === 'z') f.turn(Math.PI / 2);
  for (let t = 0; t < tiers; t++) {
    const L = l * (1 - t * 0.24),
      up = t * h * 0.17,
      W = w * (1 - t * 0.06);
    for (const s of [-1, 1]) {
      const a = [W * 0.5 * s, up],
        b = [W * 0.26 * s, h * 0.42 + up],
        c = [0, h + up],
        dip = (u, v) => [0, -0.05 * h * Math.sin(v * Math.PI), 0];
      for (const [p, q, col] of [[a, b, edge], [b, c, tile]]) {
        f.ink(col, M.tile).sheet([(-L / 2) * s, p[1], p[0]], [(L / 2) * s, p[1], p[0]], [(L / 2) * s, q[1], q[0]], [(-L / 2) * s, q[1], q[0]], 1, 3, dip);
      }
      for (const e of [-1, 1]) {
        const x = (e * L) / 2,
          half = (p, q) => [x, (p[1] + q[1]) / 2 - 0.03 * h, (p[0] + q[0]) / 2];
        f.ink(rim, M.gold).tube([[x, a[1], a[0]], half(a, b), [x, b[1], b[0]], half(b, c), [x, c[1], c[0]]], h * 0.035, 5);
        f.tube([[x, a[1], a[0]], [x, a[1] + h * 0.06, a[0] + s * h * 0.1], [x, a[1] + h * 0.2, a[0] + s * h * 0.12]], [h * 0.03, h * 0.028, h * 0.006], 5);
      }
    }
    for (const e of [-1, 1]) {
      const x = (e * L) / 2 - e * 0.02,
        g = [[x, up, -W * 0.46], [x, up, W * 0.46], [x, h * 0.4 + up, W * 0.24], [x, h * 0.94 + up, 0], [x, h * 0.4 + up, -W * 0.24]];
      f.ink(0x8a1f1c, M.paint);
      for (let i = 1; i + 1 < g.length; i++) f.tri(...(e > 0 ? [g[0], g[i + 1], g[i]] : [g[0], g[i], g[i + 1]]));
      const X = (e * L) / 2;
      f.ink(rim, M.gold).tube([[X, h + up, 0], [X + e * h * 0.07, h * 1.2 + up, 0], [X - e * h * 0.02, h * 1.42 + up, 0], [X + e * h * 0.06, h * 1.62 + up, 0]], [h * 0.04, h * 0.035, h * 0.02, h * 0.004], 5);
    }
  }
  return f.pop();
} // prettier-ignore
// red soda with its straw
function soda(f, x, y, z, s = 1) {
  const P = [[0.026, 0], [0.028, 0.02], [0.028, 0.1], [0.012, 0.155], [0.012, 0.19]].map((a) => [a[0] * s, a[1] * s]);
  f.ink(0xe01c2a, M.liquid).lathe(P, 9, x, y, z);
  f.ink(0xf4f4f0, M.plastic).rod([x, y + 0.17 * s, z], [x + 0.018 * s, y + 0.27 * s, z], 0.004 * s, undefined, 4);
} // prettier-ignore
// what people bring: incense, red soda, fruit, candles, small dancers
function offerings(f, y, z, l, seed = 1) {
  const R = rnd(seed);
  f.ink(0x2f5f9a, M.sheen).lathe([[0.035, 0], [0.055, 0.03], [0.05, 0.07], [0.046, 0.07]], 11, 0, y, z);
  f.ink(0xc9b48a, M.earth).disc(0, y + 0.062, z, 0.046, 0, 9, 'y');
  for (let i = 0; i < 9; i++) {
    const a = R() * TAU,
      r = R() * 0.03,
      x = Math.cos(a) * r,
      q = Math.sin(a) * r,
      h = R.in(0.09, 0.17);
    f.ink(0xb0301c, M.wood).rod([x, y + 0.06, z + q], [x * 1.5, y + h, z + q * 1.5], 0.0022, undefined, 3);
    if (i % 3 === 0) f.ink(0xffffff, M.ember).ball(x * 1.5, y + h, z + q * 1.5, 0.004, 0.004, 0.004, 4);
  }
  for (let i = 0; i < 3; i++) soda(f, -l * 0.36 + i * 0.07, y, z + R.in(-0.02, 0.03), 0.92);
  f.ink(0xc6cbcd, M.chrome).lathe([[0.03, 0], [0.075, 0.03], [0.07, 0.03]], 12, l * 0.27, y, z);
  heap(f, l * 0.27, y + 0.025, z, 0.1, 0.1, 0.022, [0xf08a1c, 0xe2bb2a, 0xc8301c], { rows: 2 });
  for (const x of [-0.09, 0.09]) f.ink(0xf0e2a0, M.fruit).rod([x, y, z + 0.03], [x, y + 0.07, z + 0.03], 0.008, undefined, 6);
  for (const [x, c] of [[-l * 0.42, 0xd8a03a], [l * 0.42, 0xc0341a]]) {
    f.ink(c, M.paint).lathe([[0.022, 0], [0.018, 0.05], [0.01, 0.075], [0.016, 0.1], [0.009, 0.12]], 7, x, y, z - 0.04);
    f.ink(0xe0b48a, M.paint).ball(x, y + 0.13, z - 0.04, 0.012, 0.014, 0.012, 6).ink(GOLD, M.gold).rod([x, y + 0.14, z - 0.04], [x, y + 0.18, z - 0.04], 0.009, 0.001, 5);
  }
} // prettier-ignore
// a small stone elephant
const elephant = (f, x, y, z, a, s, col = 0xd8d4c8) =>
  f.at(x, y, z, a, () => {
    f.size(s);
    f.ink(col, M.sheen).hull([[-0.3, 0.42, 0.05, 0.06], [-0.24, 0.42, 0.13, 0.14], [0.1, 0.42, 0.14, 0.15], [0.22, 0.46, 0.09, 0.11]], 9);
    for (const u of [-0.2, 0.13]) for (const v of [-0.08, 0.08]) f.rod([u, 0.36, v], [u, 0, v], 0.05, 0.05, 6);
    f.ball(0.34, 0.56, 0, 0.12, 0.13, 0.11, 9).tube([[0.42, 0.54, 0], [0.52, 0.4, 0], [0.54, 0.2, 0], [0.6, 0.12, 0]], [0.05, 0.038, 0.026, 0.018], 7);
    for (const v of [-0.12, 0.12]) f.ball(0.28, 0.58, v, 0.08, 0.1, 0.015, 8);
  }); // prettier-ignore
export const SHRINES = {
  // the house for the guardian of the place, on its one pillar, dressed for the day
  spirit: (f) => {
    f.ink(0x8a8f8c, M.sheen).box(0, 0, 0, 1.3, 0.16, 1.3, { r: 0.02 }).ink(0x9a9f9c, M.sheen).box(0, 0.16, 0, 0.9, 0.1, 0.9, { r: 0.02 });
    f.ink(0xf0ece0, M.sheen).lathe([[0.17, 0.26], [0.19, 0.32], [0.11, 0.4], [0.09, 0.62], [0.13, 0.7], [0.09, 0.78], [0.12, 0.98], [0.24, 1.1]], 16);
    f.ink(GOLD, M.gold);
    for (const y of [0.33, 0.7, 0.99]) f.lathe([[0.1, 0], [0.16, 0.012], [0.16, 0.03], [0.1, 0.045]], 16, 0, y, 0);
    f.ink(0xf0ece0, M.sheen).box(0, 1.1, 0, 0.92, 0.07, 0.86, { r: 0.012 }).ink(0xb3201a, M.paint).box(0, 1.17, 0, 0.86, 0.02, 0.8);
    f.ink(GOLD, M.gold).box(0, 1.27, -0.4, 0.86, 0.014, 0.014);
    for (const s of [-1, 1]) {
      f.box(0, 1.19, s * 0.4, 0.86, 0.014, 0.014).box(s * 0.43, 1.27, 0, 0.014, 0.014, 0.8);
      for (let i = 0; i < 7; i++) f.lathe([[0.008, 0], [0.013, 0.03], [0.008, 0.08]], 6, s * 0.43, 1.19, -0.39 + i * 0.13);
    }
    // the hall
    f.ink(0xf4f0e4, M.sheen).box(0, 1.19, -0.08, 0.44, 0.34, 0.36).ink(0x7a1c12, M.dark).box(0, 1.2, 0.102, 0.17, 0.26, 0.006, { sides: 1 });
    f.ink(GOLD, M.gold).box(0, 1.19, -0.08, 0.47, 0.03, 0.39).box(0, 1.5, -0.08, 0.47, 0.03, 0.39);
    for (const x of [-0.24, 0.24]) for (const z of [-0.28, 0.12, 0.24]) f.lathe([[0.018, 0], [0.013, 0.02], [0.013, 0.31], [0.02, 0.34]], 8, x, 1.19, z);
    for (const x of [-0.13, 0.13]) f.plate([[x - 0.035, 1.22], [x + 0.035, 1.22], [x + 0.035, 1.4], [x, 1.46], [x - 0.035, 1.4]], 0.104, 0.008);
    f.push().move(0, 0, -0.03);
    thaiRoof(f, 0.66, 0.68, 1.53, 0.34, { tiers: 3, tile: 0xb5381c });
    thaiRoof(f, 0.74, 0.44, 1.53, 0.3, { along: 'z', tile: 0xb5381c });
    f.ink(GOLD, M.gold).lathe([[0.1, 1.84], [0.07, 1.92], [0.085, 1.94], [0.05, 2.02], [0.06, 2.04], [0.03, 2.14], [0.035, 2.16], [0.008, 2.36], [0, 2.44]], 12);
    f.pop();
    offerings(f, 1.19, 0.31, 0.8, 3);
    garland(f, -0.24, 1.52, 0.27, 0.13, 0.22, { r: 0.012 });
    garland(f, 0.24, 1.52, 0.27, 0.13, 0.22, { r: 0.012, col: 0xf4f1e4 });
    // marigolds in swags along the ledge, long ones over its corners
    for (const [x0, x1, c] of [[-0.44, 0, 0xf0a412], [0, 0.44, 0xf7c51e]])
      f.hang((_, y) => (1.17 - y) * 3, () => f.ink(c, M.flower).tube(Array.from({ length: 9 }, (_, i) => [x0 + ((x1 - x0) * i) / 8, 1.165 - 0.13 * Math.sin((i / 8) * Math.PI), 0.445]), 0.015, 7));
    garland(f, -0.42, 1.18, 0.455, 0.09, 0.3, { r: 0.013, col: 0xf4f1e4 });
    garland(f, 0.42, 1.18, 0.455, 0.1, 0.36, { r: 0.015, col: 0xe8741c });
    // bright cloths round the pillar
    for (const [y, c] of [[0.86, 0xe9437a], [0.8, 0xf2c21c], [0.74, 0x38a852]]) f.ink(c, M.cloth).lathe([[0.13, y], [0.145, y + 0.03], [0.13, y + 0.06]], 12);
    f.ink(0xe9437a, M.cloth).sheet([-0.03, 0.42, 0.15], [0.05, 0.4, 0.16], [0.03, 0.88, 0.13], [-0.03, 0.88, 0.13], 1, 4, (u, v) => [0, 0, 0.02 * Math.sin(v * 9)]);
    elephant(f, -0.48, 0.16, 0.5, -1.2, 0.42);
    elephant(f, 0.48, 0.16, 0.5, -1.9, 0.42);
    f.lamp(0, 1.5, 0.3, 0.7);
  }, // prettier-ignore
  // the old wooden kind on four legs, for the elders of the land; it often stands beside the other
  spiritOld: (f) => {
    const W = 0x7a4a24;
    f.ink(CONC, M.concrete).box(0, 0, 0, 1.25, 0.1, 1.15, { r: 0.02 }).ink(W, M.wood);
    for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) f.box(x, 0.1, z, 0.06, 0.86, 0.06);
    f.box(0, 0.94, 0.06, 0.98, 0.045, 0.92).box(0, 0.99, -0.12, 0.62, 0.4, 0.44);
    f.ink(0x23160c, M.dark).box(0, 1.01, 0.103, 0.24, 0.3, 0.006, { sides: 1 }).ink(W, M.wood);
    for (let i = 0; i < 8; i++) f.box(-0.46 + i * 0.131, 0.985, 0.5, 0.016, 0.13, 0.016);
    f.box(0, 1.11, 0.5, 0.96, 0.02, 0.025).box(-0.47, 1.11, 0.12, 0.02, 0.02, 0.76).box(0.47, 1.11, 0.12, 0.02, 0.02, 0.76);
    f.push().move(0, 0, -0.06);
    thaiRoof(f, 0.92, 0.92, 1.39, 0.42, { tile: 0x8a4a24, edge: 0x7a3f1e, rim: 0x9a6b3c });
    f.pop();
    offerings(f, 0.985, 0.34, 0.76, 8);
    garland(f, -0.3, 1.38, 0.4, 0.13, 0.2, { r: 0.012, col: 0xf4f1e4 });
    garland(f, 0.3, 1.38, 0.4, 0.13, 0.2, { r: 0.012 });
    // the little ladder
    f.ink(W, M.wood);
    for (const x of [-0.02, 0.18]) f.rod([x, 0.1, 0.72], [x, 0.95, 0.5], 0.018, undefined, 5);
    for (let i = 0; i < 5; i++) f.rod([-0.02, 0.24 + i * 0.16, 0.685 - i * 0.04], [0.18, 0.24 + i * 0.16, 0.685 - i * 0.04], 0.011, undefined, 4);
    f.lamp(0, 1.4, 0.4, 0.5);
  }, // prettier-ignore
  // an old fig tree held in honour: cloths of many colours round its trunk, a small altar between the roots
  treeShrine: (f) => {
    const R = rnd(17),
      BARK = 0x6a5c4a;
    f.ink(BARK, M.bark).lathe([[0.95, 0], [0.62, 0.35], [0.5, 1.0], [0.46, 2.2], [0.56, 3.0]], 15, 0, 0, 0, { ry: 0.86 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + R() * 0.3,
        c = Math.cos(a),
        s = Math.sin(a);
      f.tube([[c * 0.4, 0.9, s * 0.35], [c * 0.75, 0.3, s * 0.7], [c * 1.2, 0.06, s * 1.1], [c * R.in(1.5, 2.2), -0.05, s * R.in(1.4, 2)]], [0.14, 0.15, 0.1, 0.03], 7);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.3,
        l = R.in(2.2, 3.4),
        c = Math.cos(a) * l,
        s = Math.sin(a) * l,
        h = R.in(4.6, 6.2);
      f.ink(BARK, M.bark).tube([[c * 0.08, 2.4, s * 0.08], [c * 0.35, 3.6, s * 0.35], [c * 0.75, h - 0.7, s * 0.75], [c, h, s]], [0.3, 0.2, 0.12, 0.04], 7);
      // roots that hang from the boughs
      f.ink(0x7a6a54, M.bark);
      for (let k = 0; k < 4; k++) {
        const x = c * 0.6 + R.in(-0.4, 0.4),
          z = s * 0.6 + R.in(-0.4, 0.4);
        f.rod([x, h - 1.1, z], [x + 0.05, R.in(1.8, 3.2), z], 0.018, 0.006, 4);
      }
      for (let k = 0; k < (f.q > 2 ? 1 : 6); k++) {
        const w = k * 1.05 + i,
          o = k ? R.in(0.55, 1.0) : 0,
          r = f.q > 2 ? 1.4 : R.in(0.55, 0.85);
        f.ink([0x3f7030, 0x4a8038, 0x35602a][k % 3], M.crown).ball(c + Math.cos(w) * o, h + 0.05 + R.in(-0.3, 0.35), s + Math.sin(w) * o, r, r * 0.68, r, 9);
      }
      f.ink(0, M.leaf).leaves(c, h, s, 1.75, 1.15, 1.75, 420, 0.23, [0x35602a, 0x42732f, 0x2c5226, 0x55853a], i + 3, 0.6);
    }
    for (let k = 0; k < (f.q > 2 ? 1 : 9); k++) {
      const w = k * 2.4,
        o = k ? R.in(0.7, 1.6) : 0,
        r = f.q > 2 ? 1.8 : R.in(0.65, 1.0);
      f.ink([0x3f7030, 0x4a8038, 0x427236][k % 3], M.crown).ball(Math.cos(w) * o, 6.6 + R.in(-0.4, 0.55), Math.sin(w) * o, r, r * 0.7, r, 9);
    }
    f.ink(0, M.leaf).leaves(0, 6.6, 0, 2.3, 1.3, 2.3, 620, 0.23, [0x35602a, 0x42732f, 0x4c7d36], 31, 0.6);
    [0xe9437a, 0xf2c21c, 0x38a852, 0xf4f1e4, 0xe8741c, 0x2f9fd6, 0xe9437a].forEach((c, i) => {
      const y = 0.95 + i * 0.12,
        x = i * 0.05,
        z = 0.62 - i * 0.02;
      f.ink(c, M.cloth).lathe([[0.525, y], [0.55, y + 0.04], [0.53, y + 0.1], [0.5, y + 0.13]], 16, 0, 0, 0, { ry: 0.86 });
      if (i % 2 === 0) f.sheet([x - 0.1, y - 0.55, z], [x + 0.03, y - 0.58, z], [x, y + 0.05, 0.49], [x - 0.08, y + 0.05, 0.49], 1, 5, (u, v) => [0, 0, 0.03 * Math.sin(v * 8 + i)]);
    });
    f.at(0, 0, 1.15, 0, () => {
      f.ink(0xb3201a, M.cloth).box(0, 0, 0, 0.95, 0.46, 0.46, { r: 0.01 }).ink(GOLD, M.gold).box(0, 0.46, 0, 0.99, 0.02, 0.5);
      offerings(f, 0.48, 0.08, 0.9, 5);
      garland(f, 0, 0.44, 0.24, 0.5, 0.26, { r: 0.018 });
    });
    elephant(f, -0.95, 0, 1.3, -1.3, 0.75);
    elephant(f, 0.95, 0, 1.3, -1.8, 0.75);
  }, // prettier-ignore
  // the sala of the villages: posts, benches with backs, a tiled gable, the name on the beam
  sala: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0, 4.2, 0.18, 2.6, { r: 0.02 }).ink(0xf0ece0, M.paint);
    for (const x of [-1.85, 1.85]) for (const z of [-1.1, 1.1]) f.box(x, 0.18, z, 0.2, 2.3, 0.2, { r: 0.015 });
    for (const s of [-1, 1]) f.box(0, 2.3, s * 1.1, 3.9, 0.24, 0.16).box(s * 1.85, 2.3, 0, 0.16, 0.24, 2.2);
    f.ink(0x9a6b3c, M.wood).box(0, 0.58, -0.88, 3.4, 0.05, 0.4).box(0, 0.9, -1.08, 3.5, 0.12, 0.04).box(0, 1.12, -1.08, 3.5, 0.12, 0.04);
    for (const s of [-1, 1]) f.box(s * 1.6, 0.58, 0.05, 0.4, 0.05, 1.5).box(s * 1.82, 0.95, 0, 0.04, 0.14, 1.9);
    f.ink(CONC, M.concrete);
    for (const x of [-1.4, 0, 1.4]) f.box(x, 0.18, -0.88, 0.14, 0.4, 0.34);
    thaiRoof(f, 4.8, 3.4, 2.54, 1.15, { tiers: 1, tile: 0xa8481e, edge: 0xa8481e, rim: 0xe9e2c8 });
    sign(f, 0, 2.42, 1.19, 2.6, 0.26, 2);
    print(f, -1.2, 1.55, -1.02, 0.42, 0.63, 2, 'menu', 15);
    tube(f, 0, 2.28, 0, 1.1, 2.2);
  }, // prettier-ignore
  // gate over the lane into a village: two pillars, a beam with the name, small roofs; 8.4 m clear
  gate: (f) => {
    for (const s of [-1, 1]) {
      f.push().move(s * 4.7, 0, 0);
      f.ink(0xf0ece0, M.paint).box(0, 0, 0, 1.1, 0.5, 1.1, { r: 0.03 }).box(0, 0.5, 0, 0.8, 4.6, 0.8, { r: 0.03 }).box(0, 5.1, 0, 1.05, 0.2, 1.05, { r: 0.03 });
      f.ink(0xb3201a, M.paint).box(0, 0.9, 0.405, 0.5, 2.9, 0.012, { sides: 1 }).ink(GOLD, M.gold).box(0, 0.86, 0.41, 0.56, 0.04, 0.014).box(0, 3.8, 0.41, 0.56, 0.04, 0.014);
      f.lathe([[0.02, 1.9], [0.16, 2.1], [0.2, 2.35], [0.16, 2.6], [0.02, 2.8]], 6, 0, 0, 0.36, { ry: 0.3 });
      thaiRoof(f, 1.5, 1.5, 5.3, 0.75, { tile: 0xb5381c });
      f.pop();
    }
    f.ink(0xf0ece0, M.paint).box(0, 5.25, 0, 8.7, 1.0, 0.34, { r: 0.03 }).ink(GOLD, M.gold).box(0, 5.2, 0, 8.7, 0.08, 0.4).box(0, 6.22, 0, 8.7, 0.08, 0.4);
    sign(f, 0, 5.75, 0.176, 3.5, 0.86, 2, 'strip');
    sign(f, 0, 5.75, -0.176, 3.5, 0.86, 3, 'strip');
    thaiRoof(f, 5.0, 1.3, 6.3, 0.7, { tile: 0xb5381c });
  }, // prettier-ignore
};
