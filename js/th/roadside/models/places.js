// Bus stops, the police box, the petrol station with its shop and kiosk, what crosses the road or bridges a ditch, big boards and flags.
// Front is +z, towards the road.
import { M, rnd, pick, print, sign, jar, bottle, bulbs, tube, umbrella, stool, STEEL, WHITE, BLACK } from './parts.js';
import { CONC } from './shrines.js';
const GREEN = 0x0f8a5f, // the station's colours; its name is "Nok Kaeo", the parrot
  YELLOW = 0xf2c21c,
  LIGHTS = [0xffd34a, 0xff5a8a, 0x7ef2ff, 0x9aff8a];
const SEGMENTS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgecd',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};
// figures out of lit bars
function digits(f, text, x, y, z, h, col) {
  const w = h * 0.5,
    t = h * 0.13,
    B = { a: [w / 2, h - t / 2, w * 0.7, t], g: [w / 2, h / 2, w * 0.7, t], d: [w / 2, t / 2, w * 0.7, t], b: [w - t / 2, h * 0.75, t, h * 0.4], c: [w - t / 2, h * 0.25, t, h * 0.4], f: [t / 2, h * 0.75, t, h * 0.4], e: [t / 2, h * 0.25, t, h * 0.4] };
  f.ink(col, M.led);
  for (const c of text)
    if (c === '.') {
      f.box(x - t * 0.2, y, z, t, t, 0.004, { sides: 1 });
      x += t * 1.6;
    } else {
      for (const s of SEGMENTS[c]) f.box(x + B[s][0], y + B[s][1] - B[s][3] / 2, z, B[s][2], B[s][3], 0.004, { sides: 1 });
      x += w + t * 1.2;
    }
} // prettier-ignore
const cone = (f, x, z) => {
  f.ink(0xe8641c, M.plastic).box(x, 0, z, 0.36, 0.03, 0.36).lathe([[0.14, 0.03], [0.05, 0.7], [0, 0.71]], 12, x, 0, z); // prettier-ignore
  f.ink(WHITE, M.reflex).lathe([[0.112, 0.3], [0.087, 0.48]], 12, x, 0, z); // prettier-ignore
};
export const PLACES = {
  // bus stop of the towns: bent steel, glass at the back, an advert at the end
  shelter: (f) => {
    const D = 0x3a4a50;
    f.ink(CONC, M.concrete).box(0, 0, 0, 5.2, 0.12, 1.9, { r: 0.015 }).ink(D, M.paint);
    for (const x of [-2.2, 0, 2.2]) f.tube([[x, 0.12, -0.7], [x, 2.35, -0.7], [x, 2.62, -0.5], [x, 2.74, 0.9]], 0.045, 8);
    f.ink(0xd9e0e2, M.paint).sheet([-2.6, 2.7, 0.95], [2.6, 2.7, 0.95], [2.6, 2.66, -0.85], [-2.6, 2.66, -0.85], 1, 5, (u, v) => [0, 0.09 * Math.sin(v * 3.1), 0]);
    f.ink(D, M.paint).box(0, 2.62, 0.95, 5.2, 0.09, 0.04).box(0, 2.6, -0.86, 5.2, 0.09, 0.04);
    // two panes one looks through: their edges, and the frosted stripes that keep people from walking into them
    for (const x of [-1.1, 1.1]) {
      f.ink(STEEL, M.chrome).box(x, 0.6, -0.7, 2.05, 0.03, 0.025).box(x, 2.08, -0.7, 2.05, 0.03, 0.025);
      f.ink(0xc4d6d8, M.paint);
      for (const y of [1.02, 1.09, 1.16]) f.box(x, y, -0.7, 2.05, y > 1.1 ? 0.012 : 0.035, 0.008);
    }
    print(f, 1.25, 1.62, -0.69, 1.3, 0.62, 2, 'bill', 5);
    f.ink(STEEL, M.chrome).box(0, 0.55, -0.42, 3.9, 0.035, 0.36, { r: 0.01 });
    for (const x of [-1.6, 0, 1.6]) f.rod([x, 0.12, -0.42], [x, 0.55, -0.42], 0.025, undefined, 7);
    f.ink(D, M.paint).box(2.45, 0.3, 0.05, 0.16, 1.95, 1.25, { r: 0.02 });
    f.ink(0xffffff, pick('poster')).face(2.535, 1.28, 0.05, 1.05, 1.75, 0).face(2.365, 1.28, 0.05, 1.05, 1.75, 1);
    print(f, -1.1, 1.45, -0.69, 0.5, 0.75, 2, 'menu', 15);
    f.ink(0x3a4042, M.paint).lathe([[0.04, 0], [0.04, 2.7], [0, 2.72]], 9, -2.9, 0, 0.8);
    print(f, -2.9, 2.35, 0.85, 0.5, 0.5, 2, 'plate', 44);
    tube(f, 0, 2.64, 0.1, 1.2, 2.2);
  }, // prettier-ignore
  // police box at a junction
  police: (f) => {
    const W = 0xf0ece0,
      RED = 0x6b1420;
    f.ink(CONC, M.concrete).box(0, 0, 0, 2.7, 0.2, 2.4, { r: 0.02 });
    f.ink(W, M.paint).box(0, 0.2, 0, 2.2, 0.9, 1.9).ink(RED, M.paint).box(0, 0.62, 0, 2.215, 0.3, 1.915).ink(W, M.paint);
    for (const x of [-1.05, 1.05]) for (const z of [-0.9, 0.9]) f.box(x, 1.1, z, 0.1, 1.2, 0.1);
    f.ink(0x3a4a50, M.glass).box(0, 1.1, 0, 2.12, 1.15, 1.82);
    f.ink(W, M.paint).box(0, 2.25, 0, 2.2, 0.12, 1.9).ink(RED, M.paint).box(0, 2.37, 0, 2.7, 0.34, 2.4, { r: 0.02 });
    print(f, 0, 2.54, 1.206, 2.3, 0.3, 2, 'stall', 35);
    f.ink(W, M.paint).box(0.55, 0.2, 0.955, 0.8, 2.02, 0.03).ink(0x3a4a50, M.glass).box(0.55, 1.2, 0.965, 0.6, 0.85, 0.03);
    f.ink(0xd8301c, M.led).rod([-0.7, 2.71, 0.6], [-0.7, 2.86, 0.6], 0.07, undefined, 10, true).ink(0x2f5fd8, M.led).rod([0.7, 2.71, 0.6], [0.7, 2.86, 0.6], 0.07, undefined, 10, true);
    tube(f, 0, 2.24, 0.99, 0.9, 1.2);
    cone(f, -1.7, 0.7);
    cone(f, -2.05, 0.3);
  }, // prettier-ignore
  cone: (f) => cone(f, 0, 0),
  // where children are seen over the road: two cones with a bar between, the flag to stop the traffic, a parasol against the sun
  schoolKerb: (f) => {
    cone(f, -0.8, 0.1);
    cone(f, 0.8, 0.1);
    f.ink(0xe8c21c, M.paint).rod([-0.8, 0.62, 0.1], [0.8, 0.62, 0.1], 0.022, undefined, 7).ink(0x1b1d1f, M.paint);
    for (let i = 0; i < 5; i++) f.rod([-0.6 + i * 0.27, 0.62, 0.1], [-0.47 + i * 0.27, 0.62, 0.1], 0.0235, undefined, 7);
    umbrella(f, 0.1, -0.35, 2.15, 0.95, 0xf4efe0, 0x3a6fb5);
    // the red flag leans in a tin of cement
    f.ink(0x8a8478, M.concrete).lathe([[0.1, 0], [0.11, 0.16], [0, 0.162]], 12, -0.5, 0, -0.3).ink(0xb9924e, M.wood).rod([-0.5, 0.1, -0.3], [-0.62, 1.75, -0.22], 0.013, undefined, 6);
    f.hang((x) => Math.min(1, Math.max(0, (-0.62 - x) * 2)), () => f.ink(0xd8261c, M.cloth).sheet([-1.12, 1.2, -0.22], [-0.585, 1.24, -0.22], [-0.62, 1.72, -0.22], [-1.14, 1.68, -0.22], 5, 3, (u, v) => [0, 0, 0.03 * Math.sin(u * 7)]));
    stool(f, 0.45, -0.45, 0xc8321e);
  }, // prettier-ignore
  // motorbike taxis wait here: roof, bench, the list of fares, orange vests on their hooks
  winStand: (f) => {
    f.ink(0x55595b, M.steel);
    for (const x of [-1.5, 1.5]) for (const z of [-0.6, 0.6]) f.rod([x, 0, z], [x, z > 0 ? 2.35 : 2.2, z], 0.028, undefined, 7);
    f.ink(0xf07a12, M.paint).push().move(0, 2.3, 0).tilt(-0.11).box(0, 0, 0, 3.5, 0.03, 1.9).pop();
    f.ink(0x9a6b3c, M.wood).box(0, 0.45, -0.38, 2.7, 0.05, 0.42).ink(0x55595b, M.steel);
    for (const x of [-1.2, 0, 1.2]) f.box(x, 0, -0.38, 0.05, 0.45, 0.36);
    f.box(0, 1.7, -0.6, 3.0, 0.03, 0.03);
    for (let i = 0; i < 6; i++) {
      const x = -1.2 + i * 0.36;
      f.hang((_, y) => (1.6 - y) * 0.9, () => f.ink(0xc4500f, M.cloth).sheet([x - 0.17, 1.02, -0.55], [x + 0.17, 1.02, -0.55], [x + 0.13, 1.66, -0.56], [x - 0.13, 1.66, -0.56], 3, 4, (u, v) => [0, 0, 0.03 * Math.sin(u * 6 + i) * (1 - v)]));
      f.ink(0xe9e8c0, M.reflex).box(x, 1.18, -0.52, 0.3, 0.04, 0.004, { sides: 1 });
      print(f, x, 1.42, -0.515, 0.16, 0.2, 2, 'poster', 15);
    }
    print(f, 0, 2.52, 0.96, 2.6, 0.34, 2, 'stall', 32);
    f.ink(0x55595b, M.steel).box(0, 2.34, 0.94, 2.7, 0.38, 0.015).box(1.62, 0.88, 0.625, 0.64, 0.94, 0.014).rod([1.62, 0, 0.6], [1.62, 0.9, 0.6], 0.02, undefined, 6);
    print(f, 1.62, 1.35, 0.64, 0.6, 0.9, 2, 'menu', 14);
    bulbs(f, [-1.4, 2.16, 0.2], [1.4, 2.16, 0.2], 2, 0.03, 1.2);
    f.ink(0xe9e6da, M.plastic).box(1.2, 0.5, -0.36, 0.3, 0.02, 0.22);
    bottle(f, 1.15, 0.52, -0.36, 0.035, 0.24, 0xbfd8e2, 0x3a6fb5, 0x3a6fb5);
  }, // prettier-ignore
  // ---- the petrol station ----
  // roof over the pumps, 20 x 11 m
  forecourt: (f) => {
    for (const x of [-6, 6])
      for (const z of [-2.6, 2.6]) {
        f.ink(CONC, M.concrete).box(x, 0, z, 0.6, 0.22, 0.6, { r: 0.03 });
        f.ink(0xe9e8e2, M.paint).box(x, 0.2, z, 0.4, 4.9, 0.4, { r: 0.03 }).ink(GREEN, M.paint).box(x, 0.2, z, 0.42, 1.1, 0.42, { r: 0.03 });
      }
    f.ink(0xe9ebe8, M.paint).box(0, 5.1, 0, 19.4, 0.14, 10.4).ink(0xf0f2ee, M.paint).box(0, 5.02, 0, 19.7, 0.03, 10.7);
    f.ink(GREEN, M.paint).box(0, 5.05, 0, 20, 0.95, 11, { r: 0.05, sides: 31 }).ink(YELLOW, M.paint).box(0, 5.12, 0, 20.06, 0.16, 11.06, { sides: 15 });
    f.always(() => {
      for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-2.6, 2.6]) f.ink(0xffffff, M.lamp).box(x, 4.995, z, 1.1, 0.03, 0.6);
    });
    for (const x of [-6, -2, 2, 6]) for (const z of [-2.6, 2.6]) f.lamp(x, 4.6, z, 14);
    for (const [z, to] of [[5.54, 2], [-5.54, 3]]) print(f, 0, 5.62, z, 4.4, 0.72, to, 'stall', 39);
    for (const [x, to] of [[10.04, 0], [-10.04, 1]]) print(f, x, 5.62, 0, 4.4, 0.72, to, 'stall', 39);
    for (const z of [-2.6, 2.6]) {
      f.ink(CONC, M.concrete).box(0, 0, z, 16.5, 0.18, 1.3, { r: 0.04 });
      for (const x of [-8.7, 8.7]) f.ink(YELLOW, M.paint).box(Math.sign(x) * 8.3, 0, z, 0.2, 0.185, 1.32).tube([[x, 0, z - 0.5], [x, 0.85, z - 0.5], [x, 0.95, z - 0.4], [x, 0.95, z + 0.4], [x, 0.85, z + 0.5], [x, 0, z + 0.5]], 0.05, 7);
    }
  }, // prettier-ignore
  // ---- the same under a roof that the map has drawn (fuel.js) ----
  // a slab of the yard, 4 x 4 m, its joints open
  // (nothing lies under its top: from afar two faces so close would show through one another)
  slab: (f) => {
    f.ink(CONC, M.concrete).box(0, -0.2, 0, 4, 0.28, 4, { sides: 15 }).flat(0, 0.08, 0, 3.95, 3.95).ink(0x6e675c, M.concrete);
    for (const s of [-1, 1]) f.flat(s * 1.9875, 0.08, 0, 0.025, 4).flat(0, 0.08, s * 1.9875, 3.95, 0.025);
  },
  // the last hand's breadths of a forecourt, cast down to the pavement: 4 m of it, 0.6 m deep, grooved so that wheels and soles hold
  ramp: (f) => {
    const [a, b, y0, y1] = [-0.3, 0.3, 0.08, -0.06];
    f.ink(CONC, M.concrete).quad([-2, y1, b], [2, y1, b], [2, y0, a], [-2, y0, a]);
    for (const s of [-1, 1]) f.quad(...(s > 0 ? [[2, y1, b], [2, -0.25, b], [2, -0.25, a], [2, y0, a]] : [[-2, y0, a], [-2, -0.25, a], [-2, -0.25, b], [-2, y1, b]]));
    if (f.q < 2) for (const t of [0.25, 0.5, 0.75]) {
      const z = a + (b - a) * t, y = y0 + (y1 - y0) * t + 0.004;
      f.ink(0x6e675c, M.concrete).quad([-2, y - 0.004, z + 0.012], [2, y - 0.004, z + 0.012], [2, y, z - 0.012], [-2, y, z - 0.012]);
    }
  }, // prettier-ignore
  // a metre of the band round the edge of the roof
  band: (f) =>
    f.ink(GREEN, M.paint).box(0, 0, 0, 1, 0.95, 0.14).ink(YELLOW, M.paint).box(0, 0.08, 0.01, 1, 0.16, 0.14, { sides: 63 }),
  // 4 x 4 m of white panels, seen from below, lit by the lamps between them
  ceiling: (f) => {
    f.ink(0xf2f3ee, M.plastic).box(0, 0.24, 0, 4, 0.03, 4, { sides: 63 });
    f.ink(0x9aa0a2, M.paint).box(0, 0.232, 0, 0.03, 0.01, 4).box(1.985, 0.232, 0, 0.03, 0.01, 4).box(0, 0.232, 0, 4, 0.01, 0.03);
    for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) f.lamp(x, 0.0, z, 1.6);
  },
  bandName: (f) => print(f, 0, 0.58, 0.088, 4.4, 0.66, 2, 'stall', 39),
  // where two pumps stand: a kerb with hoops at its ends, a bucket with the squeegee, a fire extinguisher, a bin
  island: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0, 6.0, 0.18, 1.2, { r: 0.04 });
    for (const x of [-3.02, 3.02]) f.ink(YELLOW, M.paint).box(x, 0, 0, 0.1, 0.185, 1.22).tube([[x * 1.06, 0, -0.45], [x * 1.06, 0.8, -0.45], [x * 1.06, 0.9, -0.35], [x * 1.06, 0.9, 0.35], [x * 1.06, 0.8, 0.45], [x * 1.06, 0, 0.45]], 0.05, 7);
    f.ink(0x2f6ea8, M.plastic).lathe([[0.12, 0], [0.15, 0.3], [0.135, 0.3], [0.11, 0.03]], 12, 0.45, 0.18, 0.3).ink(0x9a6b3c, M.wood).rod([0.45, 0.25, 0.3], [0.56, 0.95, 0.24], 0.013, undefined, 6).ink(0x17181b, M.rubber).box(0.56, 0.93, 0.24, 0.26, 0.05, 0.04);
    f.ink(0xc8261c, M.sheen).lathe([[0.075, 0], [0.08, 0.04], [0.08, 0.42], [0.03, 0.5], [0, 0.5]], 12, -0.42, 0.18, 0.3).ink(0x17181b, M.dark).box(-0.42, 0.66, 0.3, 0.05, 0.08, 0.12);
    f.ink(YELLOW, M.plastic).box(0.52, 0.18, -0.25, 0.32, 0.6, 0.3, { r: 0.03 }).ink(0x2a2c30, M.dark).box(0.52, 0.66, -0.095, 0.2, 0.08, 0.01);
  }, // prettier-ignore
  // what bears the roof: 5 m, stretched to its height
  column: (f) =>
    f
      .ink(0xe9e8e2, M.paint)
      .box(0, 0.1, 0, 0.42, 4.9, 0.42, { r: 0.03 })
      .ink(GREEN, M.paint)
      .box(0, 0.1, 0, 0.44, 1.2, 0.44, { r: 0.03 })
      .ink(YELLOW, M.paint)
      .box(0, 1.3, 0, 0.445, 0.09, 0.445),
  roofLamp: (f) => {
    f.ink(0xe9e8e2, M.paint).box(0, 0.02, 0, 1.3, 0.08, 0.7);
    f.always(() => f.ink(0xffffff, M.lamp).box(0, 0, 0, 1.15, 0.03, 0.56));
    f.lamp(0, -0.35, 0, 7).lamp(0, 0, 1.0, 1.2).lamp(0, 0, -1.0, 1.2);
  },
  // two bars of a crossing, 2 x 3 m
  zebra: (f) => f.ink(0xe6e6de, M.mark).flat(-0.5, 0, 0, 0.55, 3).flat(0.5, 0, 0, 0.55, 3),
  // the concrete it all stands on, in slabs with tarred joints; 46 x 36 m
  apron: (f) => {
    f.ink(0x23211f, M.dark).flat(0, 0.04, 0, 46, 36).ink(CONC, M.concrete);
    const nx = f.q > 1 ? 4 : 12,
      nz = f.q > 1 ? 3 : 9;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) f.flat(-23 + ((i + 0.5) * 46) / nx, 0.055, -18 + ((j + 0.5) * 36) / nz, 46 / nx - 0.03, 36 / nz - 0.03);
    f.ink(0xe9e2c8, M.mark);
    for (let i = 0; i < 7; i++) f.flat(6 + i * 2.6, 0.065, -8.5, 0.1, 4.6);
  }, // prettier-ignore
  // one pump, both sides
  pump: (f) => {
    f.ink(0xe9e8e2, M.sheen).box(0, 0, 0, 1.0, 1.5, 0.5, { r: 0.03 }).ink(GREEN, M.sheen).box(0, 1.5, 0, 1.04, 0.55, 0.54, { r: 0.03 }).box(0, 0, 0, 1.03, 0.2, 0.53);
    for (const s of [0, Math.PI]) {
      f.push().turn(s);
      f.ink(0x101214, M.dark).box(0, 1.02, 0.252, 0.6, 0.4, 0.008, { sides: 1 });
      digits(f, '250.00', -0.24, 1.26, 0.258, 0.1, 0xf2a03a);
      digits(f, '6.81', -0.16, 1.1, 0.258, 0.09, 0xf2a03a);
      for (let i = 0; i < 4; i++) {
        const x = -0.36 + i * 0.24;
        print(f, x, 1.72, 0.275, 0.21, 0.09, 2, 'tag', 8 + i);
        f.ink([0xe8741c, 0x2f9a4a, 0x1f4a9a, 0x7ac043][i], M.plastic).box(x, 0.72, 0.29, 0.06, 0.24, 0.09, { r: 0.012 }).ink(0x2a2c30, M.plastic).box(x, 0.6, 0.27, 0.13, 0.36, 0.04, { r: 0.01 });
        f.ink(0x17181b, M.rubber).tube([[x, 0.75, 0.33], [x + 0.03, 0.42, 0.4], [x + 0.06, 0.28, 0.34], [x + 0.07, 0.8, 0.29], [x + 0.05, 1.48, 0.27]], 0.013, 5);
      }
      print(f, 0, 1.92, 0.275, 0.9, 0.2, 2, 'stall', 39);
      f.pop();
    }
    f.lamp(0, 2.3, 0.5, 0.5).lamp(0, 2.3, -0.5, 0.5);
  }, // prettier-ignore
  // tall sign with the prices
  totem: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0, 2.6, 0.35, 1.0, { r: 0.04 }).ink(0xe9e8e2, M.paint).box(0, 0.35, 0, 2.1, 6.9, 0.45, { r: 0.05 });
    f.ink(GREEN, M.paint).box(0, 5.4, 0, 2.3, 1.9, 0.52, { r: 0.05 }).ink(YELLOW, M.paint).box(0, 5.25, 0, 2.3, 0.15, 0.52);
    for (const s of [0, Math.PI]) {
      f.push().turn(s);
      // the parrot: a round body, a crest, a hooked beak
      f.ink(YELLOW, M.led).disc(0, 6.5, 0.266, 0.6, 0, 26).ink(0x1f9a5a, M.led).disc(0.02, 6.42, 0.27, 0.4, 0, 22).ink(0xf0f0e6, M.led).disc(0.14, 6.56, 0.274, 0.13, 0, 14).ink(0x14181a, M.paint).disc(0.17, 6.56, 0.278, 0.05, 0, 10);
      f.ink(0xe0301c, M.led).tri([0.33, 6.62, 0.276], [0.36, 6.32, 0.276], [0.56, 6.44, 0.276]).tri([-0.12, 6.78, 0.276], [0.2, 6.78, 0.276], [-0.2, 7.06, 0.276]);
      print(f, 0, 5.72, 0.268, 2.1, 0.4, 2, 'stall', 39);
      ['43.25', '36.18', '32.94', '35.14'].forEach((t, i) => {
        const y = 4.35 - i * 0.72;
        print(f, -0.62, y + 0.24, 0.232, 0.66, 0.44, 2, 'tag', 8 + i);
        f.ink(0x101214, M.dark).box(0.36, y - 0.02, 0.228, 1.2, 0.54, 0.01, { sides: 1 });
        digits(f, t, -0.17, y + 0.05, 0.236, 0.4, i % 2 ? 0x5aff7a : 0xffb03a);
      });
      print(f, 0, 1.35, 0.232, 1.8, 0.5, 2, 'stall', 31);
      print(f, 0, 0.78, 0.232, 1.8, 0.5, 2, 'stall', 36);
      f.pop();
    }
  }, // prettier-ignore
  // the shop: glass front, shelves of goods behind it, ice chest and gas bottles outside; 13 x 8 m
  shop: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0.8, 13.8, 0.16, 9.8, { r: 0.02 });
    f.ink(0xe9e8e2, M.paint).box(0, 0.16, -3.9, 13, 3.5, 0.2).box(-6.4, 0.16, 0, 0.2, 3.5, 8).box(6.4, 0.16, 0, 0.2, 3.5, 8);
    f.ink(0xd8d8d2, M.paint).box(0, 3.62, 0, 13.2, 0.2, 8.2).ink(GREEN, M.paint).box(0, 3.2, 4.3, 13.4, 1.0, 0.5, { r: 0.04 }).ink(YELLOW, M.paint).box(0, 3.2, 4.31, 13.42, 0.14, 0.5);
    print(f, 0, 3.78, 4.565, 6.4, 0.72, 2, 'stall', 36);
    f.ink(0xe9ebe6, M.sheen).box(0, 0.16, 0, 12.8, 0.02, 7.8);
    const R = rnd(4);
    for (let r = 0; r < 4; r++) {
      const z = -3.4 + r * 1.7;
      f.ink(0xd9dddd, M.paint).box(-0.8, 0.18, z, 9.4, 1.6, 0.5);
      if (f.q > 1) {
        for (let k = 0; k < 4; k++) f.ink([0xa8583c, 0x5a88a0, 0xb89a4c, 0x6a8a5a][(k + r) % 4], M.card).box(-0.8, 0.28 + k * 0.38, z + 0.255, 9.2, 0.25, 0.01, { sides: 1 });
        continue;
      }
      // each ware has its own packet, three to seven side by side; bottles below, bags above, a rail with prices along every shelf
      for (let k = 0; k < 4; k++) {
        const y = 0.24 + k * 0.39;
        f.ink(0xf4f2ea, M.paint).box(-0.8, y - 0.04, z + 0.3, 9.4, 0.035, 0.1, { sides: 5 });
        for (let x = -5.4; x < 3.6; ) {
          const w = R.in(0.07, 0.19),
            h = R.in(0.13, k === 3 ? 0.3 : 0.29),
            n = Math.ceil(R.in(2, 7) * (w < 0.12 ? 1.4 : 0.8)),
            c = R.pick([0xb8281c, 0x2f7fb6, 0xe0b02c, 0x3a8a4a, 0xe8e2d2, 0xd0641c, 0x6a3a8a, 0x8a5a34, 0x1f3f6a, 0xd87a9a, 0xe8e2d2]),
            l = R.pick([0xf4efe0, 0xf2c21c, 0xf4efe0, 0x20242a, 0xc8321e]),
            t = R.in(0.25, 0.65);
          for (let i = 0; i < n && x < 3.8; i++, x += w + 0.012) {
            f.ink(c, k && w > 0.12 ? M.card : M.plastic).box(x + w / 2, y, z + 0.3, w, h, 0.06, { sides: 1 });
            if (f.q < 1 || r === 3) f.ink(l, M.card).box(x + w / 2, y + h * t * 0.6, z + 0.303, w * 0.8, h * 0.28, 0.06, { sides: 1 });
          }
          if (r === 3 && f.q < 1) f.ink(R.is(0.3) ? 0xf2c21c : 0xffffff, M.card).box(x - 0.1, y - 0.035, z + 0.353, 0.07, 0.035, 0.002, { sides: 1 });
          x += R.in(0, 0.05);
        }
      }
    }
    for (const z of [-3, 0, 2.8]) f.ink(0xf4fff8, M.led).box(0, 3.3, z, 11, 0.04, 0.2);
    for (const x of [-4, 0, 4]) for (const z of [-3, 0, 3]) f.lamp(x, 3.1, z, 7);
    f.ink(0x3a4a50, M.paint);
    for (let i = 0; i <= 8; i++) f.box(-6.3 + i * 1.575, 0.16, 4.0, 0.06, 3.05, 0.09);
    f.box(0, 0.16, 4.0, 12.6, 0.1, 0.09).box(0, 2.45, 4.0, 12.6, 0.06, 0.09).ink(0xe9f2ee, M.led).box(4.6, 0.3, -3.4, 2.4, 2.0, 0.5, { sides: 1 });
    // before the door: ice, gas bottles, bins
    f.ink(0xe9e8e2, M.paint).box(-5.2, 0.16, 4.6, 1.6, 0.95, 0.75, { r: 0.03 }).ink(0x2f6ea8, M.paint).box(-5.2, 1.11, 4.6, 1.62, 0.06, 0.77);
    print(f, -5.2, 0.62, 4.985, 1.3, 0.55, 2, 'tag', 21);
    for (let i = 0; i < 6; i++) f.ink([0x3f8a46, 0xd8741c, 0x2f6ea8][i % 3], M.paint).lathe([[0.13, 0], [0.16, 0.04], [0.16, 0.42], [0.06, 0.52]], 12, 4.9 + (i % 3) * 0.45, 0.2 + (i > 2 ? 0.54 : 0), 4.6);
    f.ink(0x9aa0a2, M.paint);
    for (const x of [-2.4, 2.4]) f.lathe([[0.17, 0.16], [0.19, 0.75], [0.17, 0.78], [0, 0.8]], 12, x, 0, 4.75);
    tube(f, -3, 3.16, 4.35, 1.2, 3);
    tube(f, 3, 3.16, 4.35, 1.2, 3);
  }, // prettier-ignore
  toilets: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0.4, 7.4, 0.16, 5.2, { r: 0.02 });
    f.ink(0xe9e2d0, M.paint).box(0, 0.16, -0.5, 7, 2.7, 3.2).ink(0xb5442a, M.tile).push().move(0, 2.86, -0.3).tilt(0.09).box(0, 0, 0, 7.8, 0.12, 4.6).pop();
    f.ink(0x5a8a9a, M.sheen).box(0, 0.16, 1.11, 7.02, 1.2, 0.02);
    for (let i = 0; i < 6; i++) f.ink([0x2f6ea8, 0xd85a8a][i > 2 ? 1 : 0], M.plastic).box(-2.75 + i * 1.1, 0.2, 1.13, 0.72, 1.95, 0.05, { r: 0.01 }).ink(0xc6cbcd, M.chrome).ball(-2.48 + i * 1.1, 1.1, 1.17, 0.03, 0.03, 0.03, 7);
    print(f, 0, 2.6, 1.13, 2.2, 0.42, 2, 'stall', 34);
    for (const x of [-3.3, 3.3]) f.ink(0xe9e2d0, M.paint).box(x, 0.16, 1.9, 0.16, 2.6, 0.16);
    tube(f, 0, 2.72, 1.7, 1.2, 3);
    f.ink(0xf0eee6, M.sheen).box(3.0, 0.7, 1.45, 0.9, 0.2, 0.45, { r: 0.03 }).ink(CONC, M.concrete).box(3.0, 0.16, 1.4, 0.7, 0.54, 0.3);
  }, // prettier-ignore
  // the coffee kiosk: dark boards, warm light, plants, a counter with the machine
  coffee: (f) => {
    const DARK = 0x2a2c2a,
      OAK = 0xc9a068;
    f.ink(0x9a6b3c, M.wood).box(0, 0, 0.7, 4.6, 0.18, 4.2, { r: 0.015 });
    f.ink(DARK, M.wood).box(0, 0.18, -1.2, 4, 2.7, 0.12).box(-1.95, 0.18, -0.2, 0.12, 2.7, 2).box(1.95, 0.18, -0.2, 0.12, 2.7, 2).box(0, 0.18, 0.78, 4, 1.0, 0.14).box(0, 2.6, 0.8, 4.02, 0.4, 0.12);
    f.ink(OAK, M.wood).box(0, 1.18, 0.82, 4.2, 0.06, 0.5).ink(0x3a3d3a, M.paint).push().move(0, 2.98, 0.1).tilt(0.06).box(0, 0, 0, 4.7, 0.1, 3.4).pop();
    print(f, 0, 2.8, 0.87, 2.6, 0.34, 2, 'stall', 31);
    f.ink(0xe9e2d0, M.paint).box(0, 0.2, -1.12, 3.76, 2.6, 0.02).ink(OAK, M.wood);
    for (const y of [1.55, 2.05]) f.box(-0.3, y, -1.0, 2.6, 0.035, 0.22);
    const R = rnd(6);
    for (let i = 0; i < 17; i++) jar(f, -1.5 + (i % 9) * 0.29, i > 8 ? 2.085 : 1.585, -1.0, 0.06, R.in(0.14, 0.24), R.pick([0x3a1c0e, 0x8a5a30, 0xd8c8a0, 0x5a7a3a]), OAK);
    f.ink(0xc6cbcd, M.chrome).box(-0.9, 1.24, 0.7, 0.75, 0.42, 0.42, { r: 0.03 }).ink(0x17191b, M.plastic).box(-0.9, 1.3, 0.92, 0.6, 0.16, 0.03).lathe([[0.09, 0], [0.1, 0.28], [0.13, 0.45], [0, 0.46]], 12, -0.32, 1.24, 0.68);
    for (let i = 0; i < 4; i++) f.ink(0xe9f0f2, M.plastic).lathe([[0.03, 0], [0.042, 0.3], [0.038, 0.3]], 8, 0.35 + i * 0.1, 1.24, 0.7);
    print(f, 1.35, 1.98, -1.1, 0.8, 1.1, 2, 'menu', 4);
    for (const x of [-1.2, 0, 1.2]) {
      f.ink(0x17191b, M.paint).rod([x, 2.62, 0.9], [x, 2.36, 0.9], 0.006, undefined, 4).lathe([[0.14, 0], [0.06, 0.13], [0, 0.14]], 12, x, 2.24, 0.9);
      f.ink(0xffc070, M.bulb).ball(x, 2.24, 0.9, 0.05, 0.05, 0.05, 8).lamp(x, 2.2, 0.9, 1.6);
    }
    for (const x of [-1.95, 1.95]) f.ink(0x8a4a2a, M.earth).lathe([[0.14, 0], [0.2, 0.34], [0.18, 0.34]], 12, x, 0.18, 1.5).ink(0, M.leaf).leaves(x, 0.86, 1.5, 0.32, 0.42, 0.32, 70, 0.2, [0x35702a, 0x4f8f3a], x + 4, 0.5);
    for (const x of [-0.9, 0.9]) {
      f.ink(OAK, M.wood).lathe([[0.3, 0.72], [0.3, 0.75], [0, 0.751]], 16, x, 0.18, 2.1).ink(0x17191b, M.paint).rod([x, 0.18, 2.1], [x, 0.9, 2.1], 0.025, undefined, 7).lathe([[0.2, 0], [0.02, 0.03]], 12, x, 0.18, 2.1);
      for (const s of [-0.48, 0.48]) f.lathe([[0.16, 0.44], [0.16, 0.47], [0, 0.471]], 12, x + s, 0.18, 2.1).rod([x + s, 0.18, 2.1], [x + s, 0.63, 2.1], 0.02, undefined, 6).lathe([[0.15, 0], [0.02, 0.02]], 10, x + s, 0.18, 2.1);
    }
  }, // prettier-ignore
  // ---- over and beside the road ----
  // four metres of the walk over the road, 5.4 m above it
  walkway: (f) => {
    f.ink(CONC, M.concrete).box(0, 5.4, 0, 4.0, 0.22, 2.1).box(0, 4.95, 0.7, 4.0, 0.45, 0.2).box(0, 4.95, -0.7, 4.0, 0.45, 0.2).ink(0x2f6e58, M.paint);
    const n = f.q > 1 ? 4 : 20;
    for (const z of [-0.98, 0.98]) {
      f.box(0, 6.62, z, 4.0, 0.06, 0.06).box(0, 5.72, z, 4.0, 0.04, 0.04).box(-1.98, 5.62, z, 0.06, 2.6, 0.06);
      f.always(() => {
        for (let i = 0; i < n; i++) f.box(-2 + ((i + 0.5) * 4) / n, 5.62, z, f.q > 1 ? 0.06 : 0.022, 1.0, 0.022, { sides: 15 });
      });
    }
    f.ink(0x9fb0ac, M.paint).sheet([-2.0, 8.2, 1.25], [2.0, 8.2, 1.25], [2.0, 8.2, -1.25], [-2.0, 8.2, -1.25], 1, 7, (u, v) => [0, 0.3 * Math.sin(v * Math.PI), 0]);
    tube(f, 0, 8.3, 0, 1.1, 2);
  }, // prettier-ignore
  // its pillar and stairs, running along the pavement to +x
  stairs: (f) => {
    f.ink(CONC, M.concrete).box(-0.6, 0, 0, 0.9, 5.0, 0.9, { r: 0.05 }).box(-0.4, 4.9, 0, 2.6, 0.5, 2.1).box(4.1, 0, 0, 0.5, 2.6, 0.7).box(4.1, 2.45, 0, 1.6, 0.2, 2.0).box(0.2, 5.4, 0, 2.4, 0.22, 2.1);
    const n = f.q < 1 ? 16 : f.q < 2 ? 8 : 1;
    const flight = (x0, y0, x1, y1) => {
      const dx = x1 - x0,
        dy = y1 - y0;
      f.ink(CONC, M.concrete);
      if (n > 1) for (let i = 0; i < n; i++) f.box(x0 + (dx * (i + 0.5)) / n, y0 + (dy * (i + 1)) / n - 0.16, 0, (Math.abs(dx) / n) * 1.05, 0.16, 1.7);
      for (const z of [-0.88, -0.83, 0.83, 0.88]) f.quad([x0, y0 - 0.35, z], [x0, y0 + 0.12, z], [x1, y1 + 0.12, z], [x1, y1 - 0.35, z]);
      f.quad([x0, y0 - 0.3, -0.85], [x0, y0 - 0.3, 0.85], [x1, y1 - 0.3, 0.85], [x1, y1 - 0.3, -0.85]).ink(0x2f6e58, M.paint);
      for (const z of [-0.88, 0.88]) {
        f.rod([x0, y0 + 1.05, z], [x1, y1 + 1.05, z], 0.03, undefined, 6);
        for (let i = 0; i <= 8; i++) f.rod([x0 + (dx * i) / 8, y0 + (dy * i) / 8, z], [x0 + (dx * i) / 8, y0 + (dy * i) / 8 + 1.05, z], 0.014, undefined, 4);
      }
    };
    flight(8.6, 0, 4.9, 2.62);
    flight(3.3, 2.62, 1.4, 5.6);
    print(f, 4.1, 1.5, 0.356, 0.45, 0.9, 2, 'poster', 10);
  }, // prettier-ignore
  // the end of a culvert under the road: wing walls and the mouth of the pipe, looking away from the road (-z)
  culvert: (f) => {
    f.ink(CONC, M.concrete).box(0, -1.3, 0, 2.6, 1.55, 0.25, { r: 0.02 }).box(0, 0.22, 0, 2.7, 0.12, 0.34, { r: 0.015 });
    for (const s of [-1, 1]) f.push().move(s * 1.55, -1.3, -0.45).turn(s * 0.7).box(0, 0, 0, 0.95, 1.2, 0.2, { top: 0.9 }).pop();
    f.push().move(0, -0.75, -0.13).tilt(-Math.PI / 2);
    f.ink(0x8f8a80, M.concrete).lathe([[0.52, 0], [0.52, 0.1], [0.42, 0.1], [0.42, -0.2]], 20).ink(0x0c0c0c, M.dark).disc(0, 0.004, 0, 0.42, 0, 18, 'y');
    f.pop();
  }, // prettier-ignore
  // four metres of the railing of a small bridge
  bridgeRail: (f) => {
    f.ink(0xe4e0d4, M.paint).box(0, 0, 0, 4.0, 0.28, 0.32, { r: 0.02 }).box(0, 0.72, 0, 4.0, 0.16, 0.24, { r: 0.02 });
    for (let i = 0; i < 4; i++) f.box(-1.5 + i, 0.28, 0, 0.22, 0.46, 0.2);
    f.box(-1.96, 0.28, 0, 0.26, 0.72, 0.3, { r: 0.02 });
    f.ink(BLACK, M.paint).box(-1.96, 0.55, 0, 0.27, 0.2, 0.31).ink(0xf2701c, M.reflex).box(-1.96, 0.8, 0, 0.1, 0.07, 0.32);
  },
  // iron grating of a drain in the gutter
  drain: (f) => {
    f.ink(0x141414, M.dark).box(0, 0.004, 0, 0.72, 0.004, 0.4, { sides: 16 }).ink(0x6e675f, M.concrete); // rusty iron: bare metal would mirror the night sky and be a black hole in a lit street
    for (let i = 0; i < 11; i++) f.box(-0.33 + i * 0.066, 0.006, 0, 0.026, 0.016, 0.4);
    f.box(0, 0.004, 0.2, 0.76, 0.02, 0.035).box(0, 0.004, -0.2, 0.76, 0.02, 0.035);
  },
  manhole: (f) => {
    f.ink(0x4f4a45, M.steel).lathe([[0.33, 0], [0.33, 0.012], [0, 0.013]], 22).ink(0x8f8a80, M.concrete).lathe([[0.42, 0], [0.4, 0.01], [0.33, 0.01]], 22);
    f.ink(0x6a645e, M.steel);
    if (f.q === 0) for (let i = 0; i < 49; i++) if (Math.hypot((i % 7) - 3, Math.floor(i / 7) - 3) < 3.3) f.box(((i % 7) - 3) * 0.08, 0.012, (Math.floor(i / 7) - 3) * 0.08, 0.05, 0.007, 0.025, { sides: 31 });
  }, // prettier-ignore
  // big advert board on steel legs, 10 x 5 m
  billboard: (f) => {
    const S = () => f.ink(0x7b8183, M.steel);
    for (const x of [-3.6, 0, 3.6]) {
      f.ink(CONC, M.concrete).box(x, 0, -0.2, 0.7, 0.35, 0.7).box(x, 0, -2.2, 0.6, 0.3, 0.6);
      S().box(x, 0, -0.2, 0.24, 9.4, 0.2).rod([x, 0, -2.2], [x, 9.2, -0.7], 0.07, undefined, 6);
      for (let i = 0; i < 4; i++) f.rod([x, 0.4 + i * 2.1, -0.3], [x, 2.4 + i * 2.1, -1.8 + i * 0.35], 0.045, undefined, 5).rod([x, 2.4 + i * 2.1, -0.3], [x, 2.4 + i * 2.1, -1.8 + i * 0.35], 0.04, undefined, 5);
    }
    for (let i = 0; i < 6; i++) f.box(0, 4.3 + i * 0.98, -0.12, 10, 0.08, 0.08);
    f.ink(0x8d9294, M.steel).box(0, 4.2, -0.04, 10.05, 5.05, 0.05);
    sign(f, 0, 6.72, 0.0, 10, 5, 2, 'bill');
    S().box(0, 3.9, 0.5, 10.2, 0.05, 0.8);
    for (const x of [-3.8, -1.3, 1.3, 3.8]) {
      S().rod([x, 4.0, 0.1], [x, 4.1, 1.6], 0.03, undefined, 5).ink(0x3a4042, M.paint).push().move(x, 4.12, 1.6).tilt(-0.9);
      f.box(0, 0, 0, 0.36, 0.1, 0.22).ink(0xffffff, M.lamp).box(0, 0.1, 0, 0.3, 0.01, 0.17, { sides: 16 }).pop();
      f.lamp(x, 4.6, 1.3, 9);
    }
  }, // prettier-ignore
  billSmall: (f) => {
    f.ink(0x9a6b3c, M.wood);
    for (const x of [-1.2, 1.2]) f.box(x, 0, -0.06, 0.09, 2.9, 0.09).rod([x, 0, -0.9], [x, 2.0, -0.1], 0.03, undefined, 5);
    f.ink(0x8d9294, M.steel).box(0, 1.35, -0.01, 3.04, 1.54, 0.02);
    sign(f, 0, 2.12, 0.005, 3, 1.5, 2, 'bill');
  },
  // narrow cloth on a lamp post, its pole at the origin
  banner: (f) => {
    f.ink(0x7b8183, M.steel)
      .rod([0.08, 4.9, 0], [0.95, 4.9, 0], 0.014, undefined, 5)
      .rod([0.08, 3.2, 0], [0.95, 3.2, 0], 0.014, undefined, 5);
    sign(f, 0.52, 4.05, 0.012, 0.82, 1.64, 2, 'poster');
    sign(f, 0.52, 4.05, -0.012, 0.82, 1.64, 3, 'poster');
  },
  // a flag on a bamboo pole along the road to a temple or a fair
  flag: (f) => {
    f.ink(0xb9924e, M.wood).rod([0, 0, 0], [0.1, 3.6, 0], 0.022, 0.012, 7);
    const wave = (u, v) => [0, -0.05 * u * (1 - v), 0.07 * Math.sin(u * 7 + v * 1.5) * u];
    f.hang(
      (x) => (x - 0.12) / 0.74,
      () =>
        f
          .ink(0xffffff, pick('poster'))
          .sheet([0.1, 2.5, 0], [0.86, 2.42, 0], [0.88, 3.4, 0], [0.1, 3.5, 0], 6, 3, wave, [0, 0, 1, 1]),
    );
  },
  // little pennants on a string, 6 m
  pennants: (f) => {
    const at = (t) => [-3 + 6 * t, -1.4 * t * (1 - t), 0],
      n = f.q > 1 ? 10 : 22,
      w = 1.6 / n;
    f.ink(0xd8d8d4, M.plastic).tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.004, 3); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      f.ink([0xe9437a, 0xf2c21c, 0x2f9fd6, 0x38a852, 0xf4efe0, 0xe8741c][i % 6], M.cloth);
      f.hang(
        (_, py) => (y - py) * 4,
        () => f.tri([x - w, y, 0], [x + 0.02, y - 0.28, 0.03 * Math.sin(i)], [x + w, y, 0]),
      );
    }
  },
  // the way in to a temple fair, all bulbs and bright boards; 7 m clear
  fairArch: (f) => {
    const S = () => f.ink(0x7b8183, M.steel),
      top = (t) => [-4.3 + 8.6 * t, 5.15 + 2.7 * Math.max(0, Math.sin(t * Math.PI)) ** 0.6, 0.34];
    for (const s of [-1, 1]) {
      S();
      for (const z of [-0.35, 0.35]) for (const x of [3.6, 4.3]) f.rod([s * x, 0, z], [s * x, 5.2, z], 0.03, undefined, 5);
      for (let i = 0; i < 5; i++) f.rod([s * 3.6, i, 0.35], [s * 4.3, i + 1, 0.35], 0.016, undefined, 4);
      f.ink(s > 0 ? 0x2f9fd6 : 0xe9437a, M.paint).box(s * 3.95, 0.6, 0.38, 0.7, 4.4, 0.02);
      for (let i = 0; i < 9; i++) for (const x of [3.62, 4.28]) f.ink(LIGHTS[(i + (x > 4 ? 2 : 0)) % 4], M.bulb).ball(s * x, 0.8 + i * 0.5, 0.42, 0.045, 0.045, 0.045, 6);
      f.lamp(s * 3.9, 2, 0.8, 4);
    }
    S().box(0, 5.1, 0, 8.6, 0.05, 0.7);
    print(f, 0, 6.35, 0.36, 5.0, 2.4, 2, 'bill', 5);
    print(f, 0, 6.35, -0.36, 5.0, 2.4, 3, 'bill', 5);
    for (let i = 0; i <= 26; i++) {
      f.ink(LIGHTS[i % 4], M.bulb).ball(...top(i / 26), 0.06, 0.06, 0.06, 6);
      if (i) S().rod(top(i / 26), top((i - 1) / 26), 0.02, undefined, 4);
    }
    f.lamp(0, 5, 1, 8);
  }, // prettier-ignore
};
