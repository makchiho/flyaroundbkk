// What stands between the houses of a village: its fences, the great jars that hold the rain, the walking tractor, straw, the horn
// loudspeakers of the headman, a petrol pump that takes coins, bins of old tyres, the village hall, the gate of the school. Front is +z.
import { M, TINT, rnd, STEEL, WHITE, sign, pick, print, tube, stool, tuft, wheel } from './parts.js';
import { thaiRoof } from './shrines.js';
const TAU = Math.PI * 2,
  CEMENT = 0xa39a8a;
// an old tyre lying flat, y: its underside
const tyre = (f, x, y, z, r = 0.3, h = 0.17, col = 0x1c1d1f) => f.ink(col, col > 0x303030 ? M.paint : M.rubber).lathe([[r * 0.62, 0.01], [r * 0.92, 0], [r, h * 0.25], [r, h * 0.75], [r * 0.92, h], [r * 0.62, h - 0.01], [r * 0.6, h * 0.5]], 20, x, y, z); // prettier-ignore
export const COUNTRY = {
  // 2.4 m of split bamboo, no two of a length, nailed to two rails
  fenceBamboo: (f) => {
    const R = rnd(71),
      n = f.q > 2 ? 4 : f.q > 1 ? 8 : 16,
      w = 2.4 / n;
    for (let i = 0; i < n; i++) {
      const x = -1.2 + (i + 0.5) * w,
        h = R.in(1.0, 1.3);
      f.push().move(x, 0, 0.02).tilt(0, R.in(-0.03, 0.03));
      f.ink(R.pick([0xa08a5c, 0x8f7c56, 0xb09a68, 0x86785a]), M.wood);
      f.q > 1 ? f.box(0, 0, 0, w * 0.8, h, 0.02, { sides: 3 }) : f.box(0, 0, 0, w * R.in(0.62, 0.86), h, 0.018, { top: 0.8, sides: 31 });
      f.pop();
    }
    f.ink(0x7a6646, M.wood).rod([-1.22, 0.32, -0.02], [1.22, 0.36, -0.02], 0.026, 0.02, 5).rod([-1.22, 0.86, -0.02], [1.22, 0.83, -0.02], 0.02, 0.026, 5);
    f.rod([-1.18, 0, -0.06], [-1.18, 1.32, -0.05], 0.045, 0.04, 7);
    tuft(f, 0.4, 0.05, 0.6, 14, 0.24);
  }, // prettier-ignore
  // 2.4 m of concrete post and barbed wire
  fencePost: (f) => {
    const R = rnd(72);
    f.ink(CEMENT, M.concrete).box(-1.2, 0, 0, 0.1, 1.45, 0.1, { r: 0.012 }).box(0, 0, 0, 0.055, 1.25, 0.055, { sides: 31 });
    if (f.q > 2) return;
    const Y = [0.35, 0.68, 1.0, 1.3];
    f.ink(0x7d7a74, M.steel);
    for (const y of Y) {
      f.tube([[-1.2, y, 0.05], [-0.6, y - 0.012, 0.045], [0, y - 0.004, 0.035], [0.6, y - 0.014, 0.045], [1.2, y, 0.05]], f.q ? 0.009 : 0.005, 3);
      if (f.q === 0) for (let x = -1.1; x < 1.2; x += 0.16) f.rod([x, y - 0.026, 0.03], [x + 0.022, y + 0.018, 0.07], 0.0018, undefined, 3).rod([x + 0.022, y - 0.024, 0.066], [x, y + 0.02, 0.03], 0.0018, undefined, 3);
    }
    tuft(f, 0.3, 0.02, 0.8, 18, 0.3);
  }, // prettier-ignore
  // what has got hold of the wire here and there: a creeper with white flowers
  creeper: (f) => {
    const R = rnd(73);
    for (const [x, d] of [[-0.95, 0.4], [-0.6, -0.3], [0.2, 0.5]]) f.ink(0x6a6a3c, M.leaf).tube([[x, 0, 0.06], [x + d * 0.4, 0.5, 0.03], [x - d * 0.2, 0.9, 0.06], [x + d, 1.28, 0.03]], 0.008, 4);
    f.leaves(-0.75, 0.75, 0.03, 0.48, 0.6, 0.1, 230, 0.095, [0x4c7a2c, 0x5f8f36, 0x3f6a28], 5, 0.6);
    f.leaves(0.3, 1.18, 0.03, 0.6, 0.17, 0.09, 120, 0.09, [0x5f8f36, 0x4c7a2c, 0x74a044], 6, 0.6);
    if (f.q < 2) for (let i = 0; i < 5; i++) f.ink(0xf2efe6, M.flower).ball(R.in(-1.1, 0.7), R.in(0.6, 1.25), 0.13, 0.024, 0.024, 0.02, 6);
  }, // prettier-ignore
  // three jars of cement, taller than a child, that drink the rain of the roof: 2,000 litres each
  rainJars: (f) => {
    const P = [[0.42, 0], [0.53, 0.05], [0.63, 0.16], [0.71, 0.31], [0.77, 0.5], [0.8, 0.72], [0.795, 0.92], [0.755, 1.12], [0.68, 1.29], [0.57, 1.42], [0.45, 1.5], [0.4, 1.54], [0.39, 1.6], [0.43, 1.66], [0.37, 1.67]];
    for (const [x, c, s] of [[-1.7, 0xa89c88, 1], [0, 0x9a9080, 0.97], [1.7, 0xb0a28c, 1.02]]) {
      f.push().move(x, 0, 0).size(s);
      f.ink(CEMENT, M.concrete).lathe([[0.62, 0], [0.62, 0.1], [0, 0.1]], 18).ink(c, M.earth).lathe(P.map(([r, h]) => [r, h + 0.08]), 28);
      f.ink(0x9ea2a2, M.steel).lathe([[0.47, 1.755], [0.47, 1.775], [0.05, 1.86], [0, 1.86]], 20).lathe([[0.05, 1.86], [0.05, 1.9], [0, 1.9]], 8);
      // the ring where the two halves of the mould met, and a tap near the ground
      f.ink(c, M.earth).lathe([[0.795, 0.86], [0.815, 0.875], [0.795, 0.89]], 28);
      f.ink(0x2f6ea8, M.plastic).rod([0.1, 0.32, 0.62], [0.1, 0.32, 0.82], 0.016, undefined, 7).rod([0.1, 0.32, 0.8], [0.1, 0.25, 0.83], 0.014, undefined, 6).box(0.1, 0.345, 0.77, 0.07, 0.014, 0.02);
      f.pop();
    }
    // the pipe from the gutter, held up with wire
    f.ink(0x3f74b8, M.plastic).tube([[-2.5, 2.35, -0.7], [-2.45, 2.02, -0.3], [-1.6, 1.99, -0.12], [0, 1.96, -0.1], [1.75, 1.93, -0.1]], 0.04, 8);
    for (const x of [-1.7, 0, 1.7]) f.rod([x, 1.97, -0.1], [x, 1.82, -0.02], 0.035, undefined, 7);
    f.ink(0xd8437a, M.plastic).lathe([[0.14, 0], [0.18, 0.2], [0.19, 0.2], [0.16, 0.05], [0, 0.03]], 16, -1.5, 0, 1.0);
    f.ink(0x4a3c2c, M.stain).flat(-1.5, 0.01, 0.95, 1.1, 0.8, [-1, -1, 1, 1]);
    tuft(f, 0.85, 0.3, 0.5, 20, 0.22);
  }, // prettier-ignore
  // the iron buffalo: one cylinder, two wheels, two long handles, and the cart it pulls the family with. Nose to +x
  tractor: (f) => {
    // engine: a box with a rounded hopper, flywheel at the side, a lamp like an eye
    f.ink(TINT, M.sheen).box(1.35, 0.62, 0, 0.62, 0.42, 0.36, { r: 0.05 }).box(1.42, 1.04, 0, 0.4, 0.13, 0.32, { r: 0.04, top: 0.9 });
    f.ink(0x2a2c2e, M.dark).box(1.665, 0.68, 0, 0.012, 0.26, 0.26, { sides: 63 });
    f.ink(0x3c3f42, M.paint).push().move(1.3, 0.78, 0.235).tilt(TAU / 4).lathe([[0, -0.03], [0.19, -0.03], [0.2, 0], [0.19, 0.03], [0.05, 0.03], [0.05, 0.05], [0, 0.05]], 22).pop();
    f.ink(0x55504a, M.steel).tube([[1.2, 1.0, -0.12], [1.16, 1.28, -0.14], [1.02, 1.36, -0.14]], 0.03, 7).rod([1.55, 1.17, 0], [1.55, 1.2, 0], 0.05, undefined, 8);
    f.ink(0xb9bec0, M.chrome).push().move(1.72, 1.02, 0).tilt(0, TAU / 4).lathe([[0.03, 0.12], [0.085, 0.04], [0.09, 0]], 14).pop();
    f.ink(0xf4f0da, M.glass).disc(1.725, 1.02, 0, 0.08, 0, 14, 'x');
    // frame, gearbox, handles that sweep back over the seat
    f.ink(0x2f6ea8, M.paint).box(1.2, 0.55, 0, 1.0, 0.07, 0.3).box(0.72, 0.34, 0, 0.26, 0.42, 0.3, { r: 0.03 });
    for (const s of [-1, 1]) {
      f.ink(0x2f6ea8, M.paint).tube([[0.75, 0.72, s * 0.14], [0.3, 0.98, s * 0.22], [-0.4, 1.1, s * 0.3], [-0.95, 1.06, s * 0.34]], 0.021, 7);
      f.ink(0x17181b, M.rubber).rod([-0.95, 1.06, s * 0.34], [-1.12, 1.045, s * 0.35], 0.027, undefined, 8);
      f.ink(0x9aa0a2, M.steel).tube([[-0.9, 1.1, s * 0.34], [-0.6, 1.15, s * 0.32], [0.2, 0.98, s * 0.2]], 0.005, 3);
      wheel(f, 0.72, 0.42, s * 0.5, 0.42, 0.17, 6);
    }
    // the cart: boards on an axle, low sides, a mat and a sack
    const W = [0x8a6f4c, 0x9c8058, 0x7a6242, 0x94784e];
    for (let i = 0; i < 6; i++) f.ink(W[i % 4], M.wood).box(-1.75, 0.66, -0.5 + i * 0.2, 2.1, 0.03, 0.19);
    for (const s of [-1, 1]) {
      for (const y of [0.76, 0.95]) f.ink(W[y > 0.9 ? 1 : 2], M.wood).box(-1.75, y, s * 0.6, 2.12, 0.13, 0.025);
      for (const x of [-2.75, -1.75, -0.75]) f.ink(0x6a5436, M.wood).box(x, 0.6, s * 0.625, 0.06, 0.52, 0.035);
      wheel(f, -1.95, 0.33, s * 0.7, 0.33, 0.15, 0);
    }
    f.ink(0x3a4042, M.paint).rod([-1.95, 0.33, -0.66], [-1.95, 0.33, 0.66], 0.03, undefined, 6).box(-1.95, 0.36, 0, 0.12, 0.3, 0.8).rod([-0.75, 0.62, 0], [0.62, 0.42, 0], 0.035, undefined, 7);
    f.ink(0xb0402e, M.weave).box(-1.35, 0.69, 0, 0.8, 0.018, 0.9);
    f.ink(0xe4dcc4, M.weave).hull([[-2.65, 0.8, 0.12, 0.06], [-2.55, 0.83, 0.22, 0.13], [-2.2, 0.84, 0.25, 0.15], [-1.9, 0.82, 0.2, 0.12], [-1.82, 0.8, 0.09, 0.05]], 12);
    f.ink(0x2f8f5c, M.plastic).box(-2.3, 0.69, -0.42, 0.34, 0.3, 0.24, { r: 0.03 });
  }, // prettier-ignore
  // bins as the village cuts them from tyres: turned inside out, on feet, a painted rim and a lid
  tyreBin: (f) => {
    for (const [x, c, t] of [[-0.42, 0x3f8a4e, 0], [0.42, 0xe0b81c, 0.3]]) {
      for (let i = 0; i < 3; i++) f.push().move(x, 0, 0).turn(t + (i * TAU) / 3).ink(0x1c1d1f, M.rubber).box(0.2, 0, 0, 0.09, 0.1, 0.07).pop();
      f.ink(0x1c1d1f, M.rubber).lathe([[0, 0.09], [0.26, 0.09], [0.31, 0.16], [0.335, 0.4], [0.31, 0.62], [0.33, 0.66]], 22, x);
      f.ink(c, M.paint).lathe([[0.333, 0.655], [0.345, 0.69], [0.325, 0.72], [0.29, 0.7], [0.28, 0.6]], 22, x).lathe([[0.338, 0.36], [0.341, 0.41], [0.338, 0.46]], 22, x);
      f.ink(0x0c0c0e, M.dark).disc(x, 0.6, 0, 0.29, 0, 14, 'y');
      for (const s of [-1, 1]) f.ink(0x1c1d1f, M.rubber).tube([[x + s * 0.31, 0.58, 0.05], [x + s * 0.4, 0.68, 0], [x + s * 0.31, 0.58, -0.05]], 0.016, 5);
    }
    // the yellow one wears its lid, a smaller tyre with a knob
    f.ink(0x1c1d1f, M.rubber).lathe([[0.33, 0.71], [0.35, 0.74], [0.3, 0.8], [0.06, 0.85], [0, 0.85]], 22, 0.42).ink(0xe0b81c, M.paint).ball(0.42, 0.87, 0, 0.04, 0.035, 0.04, 8);
    f.ink(0xd9e2e4, M.plastic).hull([[-0.6, 0.66, 0.03, 0.02], [-0.5, 0.7, 0.13, 0.08], [-0.35, 0.72, 0.14, 0.09], [-0.25, 0.67, 0.04, 0.02]], 9);
  }, // prettier-ignore
  // bales of rice straw for the cattle, a blue sheet over the last of them, held down by tyres
  straw: (f) => {
    const R = rnd(75);
    f.ink(0x7a6246, M.wood);
    for (const z of [-0.6, 0, 0.6]) f.box(0, 0, z, 3.0, 0.1, 0.12);
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 3 - (k > 2 ? 1 : 0); i++)
        for (const s of f.q > 2 ? [0] : [-1, 1]) {
          if (k === 3 && s > 0) continue;
          f.push().move(-0.98 + i * 0.98 + (k % 2) * 0.06 + R.in(-0.03, 0.03), 0.1 + k * 0.4, s * 0.42 + R.in(-0.03, 0.03)).turn(R.in(-0.04, 0.04));
          f.ink(R.pick([0xcbb070, 0xc0a562, 0xd6bc7e, 0xb59a5c]), M.grain).box(0, 0, 0, 0.95, 0.39, f.q > 2 ? 1.6 : 0.8, { r: 0.05, sides: 31 });
          if (f.q < 2) for (const u of [-0.22, 0.22]) f.ink(0xb8483a, M.plastic).box(u, -0.002, 0, 0.012, 0.396, 0.806, { sides: 31 });
          f.pop();
        }
    // loose ends stick out of every joint
    if (f.q < 2) {
      f.ink(0xd8c084, M.leaf);
      for (let i = 0; i < (f.q ? 50 : 170); i++) {
        const x = R.in(-1.45, 1.45), y = 0.1 + Math.floor(R() * 4) * 0.4 + R.in(-0.03, 0.05), l = R.in(0.05, 0.17), a = R.in(-1, 1);
        f.tri([x, y, 0.8], [x + 0.008, y, 0.8], [x + Math.sin(a) * l, y - l * 0.6, 0.82 + l * 0.6]);
      }
      for (let i = 0; i < 60; i++) {
        const x = R.in(-1.6, 1.6), z = R.in(0.85, 1.45), a = R() * TAU;
        f.tri([x, 0.015, z], [x + 0.012, 0.015, z], [x + Math.cos(a) * 0.2, 0.03, z + Math.sin(a) * 0.2], [[0, 1, 0], [0, 1, 0], [0, 1, 0]]);
      }
    }
    // over the edges of the bales, step by step from the front to the back
    const way = [[0.93, 0.98], [0.89, 1.345], [0.82, 1.36], [0.06, 1.37], [0.03, 1.735], [-0.04, 1.75], [-0.8, 1.75], [-0.88, 1.735], [-0.93, 0.9]],
      on = (v) => {
        const t = v * (way.length - 1),
          k = Math.max(0, Math.min(way.length - 2, Math.floor(t)));
        return [0, 1].map((i) => way[k][i] + (way[k + 1][i] - way[k][i]) * (t - k));
      };
    f.ink(0x2f66b0, M.plastic).sheet([-1.56, 0, 0], [1.1, 0, 0], [1.1, 0, -3.4], [-1.56, 0, -3.4], 12, 24, (u, v) => {
      const [z, y] = on(v),
        edge = v < 0.13 || v > 0.88;
      return [0.03 * Math.sin(v * 21), y + 0.012 + (edge ? 0.05 : 0.012) * (1 + Math.sin(u * 19 + v * 9)), z + 3.4 * v + (edge ? (v < 0.5 ? 0.04 : -0.04) * (1 + Math.sin(u * 27)) : 0)];
    });
    tyre(f, -0.6, 1.8, -0.42);
    tyre(f, 0.4, 1.8, -0.4, 0.27);
  }, // prettier-ignore
  // four horns on a mast: the headman reads the news at six in the morning, then plays country songs
  loud: (f) => {
    f.ink(CEMENT, M.concrete).box(0, 0, 0, 0.7, 0.28, 0.7, { r: 0.03 });
    f.ink(STEEL, M.steel).rod([0, 0.28, 0], [0, 6, 0], 0.07, 0.06, 10).rod([0, 6, 0], [0, 11.6, 0], 0.045, 0.035, 8);
    f.ink(0x6f7577, M.steel);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + 0.5;
      f.rod([0, 10.2, 0], [Math.cos(a) * 3.4, 0.05, Math.sin(a) * 3.4], f.q > 1 ? 0.012 : 0.006, undefined, 3);
      f.ink(CEMENT, M.concrete).box(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4, 0.24, 0.12, 0.24).ink(0x6f7577, M.steel);
    }
    if (f.q < 2) for (let y = 0.9; y < 9.4; y += 0.42) f.rod([-0.17, y, 0], [0.17, y, 0], 0.011, undefined, 4);
    // the horns: a wide bell, a throat, the driver behind it
    [[0.2, 11.2], [TAU / 4 + 0.1, 10.85], [TAU / 2 + 0.25, 11.2], [-TAU / 4 + 0.15, 10.85]].forEach(([a, y]) => {
      f.push().move(0, y, 0).turn(a).tilt(-0.1);
      f.ink(0x6f7577, M.steel).rod([0, 0, 0], [0, 0, 0.3], 0.02, undefined, 5);
      f.push().move(0, 0, 0.3).tilt(TAU / 4);
      f.ink(0xc9cdca, M.paint).lathe([[0.06, 0.02], [0.07, 0.16], [0.11, 0.32], [0.19, 0.46], [0.29, 0.55], [0.31, 0.56], [0.28, 0.545], [0.17, 0.44], [0.08, 0.28]], 20);
      f.ink(0x55595b, M.paint).lathe([[0, -0.14], [0.085, -0.13], [0.09, 0.02], [0.05, 0.05]], 14).ink(0x7b8183, M.steel).lathe([[0, 0.5], [0.055, 0.46], [0.07, 0.3]], 10);
      f.pop().pop();
    });
    // the box with the amplifier, the wire that goes up, a lamp against birds
    f.ink(0xb9bdb8, M.paint).box(0, 1.35, 0.17, 0.46, 0.6, 0.22, { r: 0.02 }).ink(0x3a4042, M.steel).box(0.17, 1.62, 0.285, 0.03, 0.09, 0.012);
    print(f, -0.05, 1.68, 0.283, 0.2, 0.2, 2, 'plate', 62);
    f.ink(0x17181b, M.rubber).tube([[0.02, 1.95, 0.12], [0.08, 4, 0.05], [0.05, 8, 0.05], [0.03, 10.8, 0.04]], 0.012, 4);
  }, // prettier-ignore
  // petrol by the coin: a cabinet with a hose, under a tin roof of its own; the drum stands behind
  coinPump: (f) => {
    f.ink(CEMENT, M.concrete).box(0, 0, 0, 1.7, 0.14, 1.1, { r: 0.02 });
    f.ink(0xe9e8e2, M.paint).box(-0.2, 0.14, 0, 0.72, 1.55, 0.46, { r: 0.03 });
    f.ink(TINT, M.paint).box(-0.2, 1.24, 0.005, 0.74, 0.47, 0.475, { r: 0.03 }).box(-0.2, 0.14, 0.005, 0.74, 0.2, 0.475, { r: 0.02 });
    f.ink(0x15181a, M.dark).box(-0.32, 1.38, 0.243, 0.4, 0.2, 0.01).ink(0x7ff0a0, M.led);
    f.box(-0.32, 1.5, 0.249, 0.3, 0.05, 0.004).box(-0.36, 1.42, 0.249, 0.22, 0.04, 0.004);
    f.ink(0xb9bec0, M.chrome).box(0.05, 1.36, 0.245, 0.13, 0.24, 0.014, { r: 0.004 }).ink(0x0c0c0e, M.dark).box(0.05, 1.52, 0.254, 0.008, 0.04, 0.003).box(0.05, 1.41, 0.254, 0.08, 0.014, 0.003);
    for (let i = 0; i < 3; i++) f.ink([0xc8321e, 0x2f8f5c, 0xe0a81c][i], M.plastic).disc(-0.46 + i * 0.13, 1.3, 0.248, 0.025, 0, 10);
    // nozzle in its boot, the hose hangs in a loop
    f.ink(0x2a2c2e, M.plastic).box(0.3, 1.0, 0.1, 0.1, 0.26, 0.14, { r: 0.02 }).ink(0xc8321e, M.plastic).box(0.31, 1.14, 0.16, 0.07, 0.2, 0.08, { r: 0.02 }).ink(0xb9bec0, M.steel).tube([[0.31, 1.32, 0.17], [0.31, 1.36, 0.24], [0.31, 1.26, 0.3]], 0.013, 6);
    f.ink(0x17181b, M.rubber).tube([[0.31, 1.15, 0.2], [0.42, 0.7, 0.36], [0.36, 0.3, 0.42], [0.2, 0.34, 0.4], [0.17, 0.8, 0.28], [0.16, 1.18, 0.22]], 0.016, 7);
    f.ink(0xb3301c, M.paint).lathe([[0.28, 0], [0.29, 0.03], [0.28, 0.05], [0.28, 0.29], [0.295, 0.31], [0.28, 0.33], [0.28, 0.58], [0.295, 0.6], [0.28, 0.62], [0.28, 0.86], [0.29, 0.88], [0, 0.875]], 18, 0.52, 0.14, -0.2);
    // roof on four pipes, the board, a tube of light
    f.ink(STEEL, M.steel);
    for (const x of [-0.78, 0.78]) for (const z of [-0.48, 0.48]) f.rod([x, 0.1, z], [x, 2.35 + z * 0.12, z], 0.024, undefined, 7);
    f.ink(TINT, M.paint).push().tilt(0.0).quad([-1, 2.46, 0.8], [1, 2.46, 0.8], [1, 2.28, -0.7], [-1, 2.28, -0.7]).quad([-1, 2.445, -0.0 - 0.7], [1, 2.445 - 0.18, -0.7], [1, 2.445, 0.8], [-1, 2.445, 0.8]).pop();
    f.ink(0xe9e8e2, M.paint).box(0, 2.42, 0.8, 2.0, 0.36, 0.05);
    sign(f, 0, 2.6, 0.827, 1.94, 0.34, 2);
    tube(f, 0, 2.3, 0.3, 0.9, 1.4);
    f.ink(0xc8321e, M.paint).lathe([[0.075, 0], [0.08, 0.02], [0.08, 0.38], [0.03, 0.46], [0, 0.46]], 12, -0.75, 0.14, 0.3);
  }, // prettier-ignore
  // where the village meets, votes and is told: a floor, eight posts, a red roof, a board, chairs in stacks
  hall: (f) => {
    f.ink(CEMENT, M.concrete).box(0, 0, 0, 9.4, 0.3, 6.4, { r: 0.03 }).box(0, 0, 3.4, 2.4, 0.15, 0.5, { r: 0.02 }).ink(0xb8b0a0, M.sheen).box(0, 0.3, 0, 9.1, 0.012, 6.1, { sides: 16 });
    f.ink(0xf0ece0, M.paint);
    for (const x of [-4.3, -1.45, 1.45, 4.3]) for (const z of [-2.8, 2.8]) {
      f.ink(0xf0ece0, M.paint).box(x, 0.3, z, 0.26, 2.85, 0.26, { r: 0.02 }).ink(0x2f5f9a, M.paint).box(x, 0.3, z, 0.28, 0.7, 0.28, { r: 0.02 });
    }
    f.ink(0xf0ece0, M.paint);
    for (const s of [-1, 1]) f.box(0, 3.0, s * 2.8, 9.0, 0.28, 0.2).box(s * 4.3, 3.0, 0, 0.2, 0.28, 5.8);
    // a low wall on three sides, the back closed as high as a man
    f.box(0, 0.3, -2.8, 8.4, 1.9, 0.12);
    for (const s of [-1, 1]) f.box(s * 4.3, 0.3, 0, 0.12, 0.75, 5.4).box(s * 2.88, 0.3, 2.8, 2.6, 0.75, 0.12);
    thaiRoof(f, 10.6, 7.8, 3.25, 2.1, { tiers: 1, tile: 0xa8481e, edge: 0x8a3a1a, rim: 0xe9e2c8 });
    f.ink(0x0b6242, M.paint).box(0, 2.36, 2.93, 2.64, 0.68, 0.05);
    f.ink(0xffffff, pick('strip')).face(0, 2.7, 2.96, 2.56, 0.64, 2);
    // inside: green board, notices, a table with a cloth, chairs
    f.ink(0x8a6f4c, M.wood).box(-1.4, 1.0, -2.71, 2.5, 1.12, 0.03).ink(0x1f4a38, M.paint).box(-1.4, 1.06, -2.69, 2.38, 1.0, 0.02);
    f.ink(0x9a6b3c, M.wood).box(1.9, 1.05, -2.71, 1.7, 1.0, 0.03);
    [[1.4, 1.6, 2], [1.9, 1.52, 5], [2.4, 1.62, 9]].forEach(([x, y, k]) => print(f, x, y, -2.685, 0.36, 0.54, 2, 'menu', k));
    f.ink(0xe6d6a0, M.cloth).box(-0.6, 0.312, -1.7, 1.9, 0.74, 0.65, { top: 0.98 });
    if (f.q < 3)
      [[-3.7, -2.1, 0xc8321e, 9], [-3.1, -2.2, 0x2f6ea8, 6], [3.6, -2.1, 0x2f6ea8, 8]].forEach(([x, z, c, n]) => {
        f.ink(c, M.plastic);
        for (const [u, v] of [[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2]]) f.rod([x + u, 0.31, z + v], [x + u * 0.86, 0.75, z + v * 0.86], 0.02, 0.026, 5);
        for (let i = 0; i < n; i++) f.box(x, 0.72 + i * 0.055, z, 0.42, 0.03, 0.42, { r: 0.01 }).box(x, 0.75 + i * 0.055, z - 0.2 - i * 0.004, 0.42, 0.42, 0.028, { r: 0.01 });
      });
    for (const [x, z] of [[-1.2, -0.3], [-0.4, -0.2], [0.5, -0.35]]) f.q < 2 && stool(f.push().move(0, 0.31, 0), x, z, 0xc8321e) && f.pop();
    // fans and light under the roof, a clock
    for (const x of [-2.2, 2.2]) {
      tube(f, x, 3.05, 0, 1.2, 2);
      f.ink(0xd8d6ce, M.paint).rod([x, 3.4, -1.4], [x, 2.9, -1.4], 0.015, undefined, 5).lathe([[0, 2.82], [0.1, 2.84], [0.1, 2.92], [0, 2.94]], 12, x, 0, -1.4);
      for (let i = 0; i < 3; i++) f.push().move(x, 2.87, -1.4).turn((i * TAU) / 3 + x).box(0.4, 0, 0, 0.6, 0.012, 0.13).pop();
    }
    f.ink(0x3a4042, M.paint).disc(0.35, 1.95, -2.735, 0.17, 0, 20).ink(0xffffff, M.print);
    f.ink(WHITE, M.paint).disc(0.35, 1.95, -2.73, 0.15, 0, 20).ink(0x111111, M.paint).box(0.35, 1.95, -2.726, 0.012, 0.11, 0.002).box(0.385, 1.945, -2.726, 0.08, 0.012, 0.002);
  }, // prettier-ignore
  // before a school: two pillars and a wall with its name, a gate of pipes pushed aside, the flag. 11 m wide, the way in on the left
  school: (f) => {
    f.ink(0xf0e2b0, M.paint).box(2.6, 0, 0, 5.4, 1.55, 0.24, { r: 0.02 }).ink(0xb5502a, M.paint).box(2.6, 1.55, 0, 5.6, 0.1, 0.36, { r: 0.02 }).box(2.6, 0, 0.02, 5.42, 0.28, 0.26);
    f.ink(0x12439b, M.paint).box(2.6, 0.42, 0.125, 4.3, 1.02, 0.02, { r: 0.004 });
    f.ink(0xffffff, pick('strip')).face(2.6, 0.93, 0.138, 4.1, 0.98, 2);
    for (const x of [-4.6, -0.35, 5.5]) {
      f.ink(0xf0e2b0, M.paint).box(x, 0, 0, 0.5, 2.1, 0.5, { r: 0.03 }).ink(0xb5502a, M.paint).box(x, 2.1, 0, 0.66, 0.1, 0.66, { r: 0.02 }).box(x, 2.2, 0, 0.5, 0.12, 0.5, { top: 0.3, topZ: 0.3 });
      f.ink(0xf6f2e4, M.lamp).lathe([[0.05, 2.3], [0.15, 2.4], [0.17, 2.52], [0.12, 2.64], [0, 2.69]], 14, x);
    }
    // the gate runs on a rail behind the wall
    f.ink(0xc9cdca, M.paint).rod([-0.9, 0.18, -0.3], [3.0, 0.18, -0.3], 0.028, undefined, 6).rod([-0.9, 1.62, -0.3], [3.0, 1.62, -0.3], 0.028, undefined, 6);
    const n = f.q > 1 ? 7 : 20;
    for (let i = 0; i <= n; i++) f.rod([-0.9 + (3.9 * i) / n, 0.18, -0.3], [-0.9 + (3.9 * i) / n, 1.72, -0.3], 0.012, undefined, 4);
    f.ink(0x55595b, M.steel).box(-0.8, 0.0, -0.3, 8, 0.015, 0.05);
    // the flag of the country on its mast
    f.ink(CEMENT, M.concrete).box(6.9, 0, -2.2, 1.3, 0.2, 1.3, { r: 0.02 }).box(6.9, 0.2, -2.2, 0.9, 0.2, 0.9, { r: 0.02 }).ink(WHITE, M.paint).rod([6.9, 0.4, -2.2], [6.9, 8, -2.2], 0.045, 0.028, 9);
    f.ink(0xd8a01c, M.gold).ball(6.9, 8.05, -2.2, 0.07, 0.07, 0.07, 10);
    f.push().move(6.93, 6.5, -2.2);
    const wave = (u, v) => [-0.06 * u, -0.22 * u * u, 0.12 * Math.sin(u * 7 + v * 0.8) * u];
    f.hang((x) => Math.max(0, x / 1.8), () => {
      for (const [a, b, c] of [[0, 1 / 6, 0xa51931], [1 / 6, 2 / 6, 0xf4f5f8], [2 / 6, 4 / 6, 0x2d2a4a], [4 / 6, 5 / 6, 0xf4f5f8], [5 / 6, 1, 0xa51931]])
        f.ink(c, M.cloth).sheet([0, a * 1.2, 0], [1.8, a * 1.2, 0], [1.8, b * 1.2, 0], [0, b * 1.2, 0], 9, 1, (u, v) => wave(u, a + (b - a) * v));
    });
    f.pop();
    // clipped shrubs and painted tyres with flowers along the wall
    for (const [x, c] of [[1.2, 0xe0b81c], [2.6, 0x2f8f5c], [4.0, 0xd8437a]]) {
      tyre(f, x, 0, 0.75, 0.3, 0.18, c);
      f.ink(0x4a3a2a, M.earth).disc(x, 0.14, 0.75, 0.2, 0, 12, 'y');
      f.leaves(x, 0.3, 0.75, 0.24, 0.17, 0.24, 46, 0.1, [0x4f7f2c, 0x5f9236, 0x3f6a28], 3 + x, 0.4);
      if (f.q < 2) for (let i = 0; i < 6; i++) f.ink(c === 0xd8437a ? 0xf2c21c : 0xd8437a, M.flower).ball(x + Math.cos(i * 1.05) * 0.17, 0.41 + (i % 2) * 0.05, 0.75 + Math.sin(i * 1.05) * 0.17, 0.04, 0.03, 0.04, 6);
    }
  }, // prettier-ignore
};
