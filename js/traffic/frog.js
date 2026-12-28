// The tuk-tuk of Ayutthaya, "frog's head": three wheels, a bulging nose with two round eyes, a roof like a helmet, and two benches face to face.
// Its shape is the one that stands parked about the town (js/th/ayutthaya/frog.js), built here with the kit of the traffic: +x is forward.
import { mix } from './mesh.js';
import { K } from './kinds.js';
import { person, SHIRT, SHIRT2, LEGS2 } from './rider.js';
import { hoop, lens, bars, block, plate, turning } from './bikes.js';
const { abs, cos, max, min, PI, sign, sin } = Math,
  BODY = [1, 1, 1],
  BLACK = [0.013, 0.013, 0.014],
  STEEL = [0.7, 0.7, 0.7],
  TRIM = [0.66, 0.42, 0.03],
  SEAT = [0.26, 0.014, 0.02],
  along = (T, y) => {
    for (let i = 1; i < T.length; i++)
      if (y <= T[i][0]) return mix(T[i - 1][1], T[i][1], max(0, (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0])));
    return T.at(-1)[1];
  },
  // height, how far out in front;  height, half the width
  NOSE = [[0.27, 1.3], [0.34, 1.42], [0.46, 1.52], [0.6, 1.56], [0.74, 1.54], [0.86, 1.46], [0.96, 1.34], [1.03, 1.2], [1.5, 0.98]], // prettier-ignore
  HALF = [[0.27, 0.6], [0.42, 0.655], [0.7, 0.67], [1.03, 0.64], [1.5, 0.6]]; // prettier-ignore
/** a point of the nose: a degrees from the middle, at height y, o off the sheet */
export const skin = (a, y, o = 0) => {
  const t = (a * PI) / 180;
  return [
    0.46 + (along(NOSE, y) + o - 0.46) * max(0, cos(t)) ** 0.52,
    y,
    (along(HALF, y) + o) * sign(sin(t)) * abs(sin(t)) ** 0.78,
  ];
};
const grid = (I, J, f) => Array.from({ length: I + 1 }, (_, i) => Array.from({ length: J + 1 }, (_, j) => f(i / I, j / J)));
export const FRONT = 1.08,
  BACK = -0.98,
  R = 0.25;
export function frog(b, lod) {
  const near = lod > 1,
    [N, M, H] = [6, 12, 20].map(
      (n, i) =>
        [
          [6, 3, 4],
          [12, 6, 8],
          [24, 12, 16],
        ][lod][i],
    ),
    s2 = [1, -1],
    ys = [0.27, 0.34, 0.46, 0.6, 0.74, 0.86, 0.96, 1.03],
    high = (v) =>
      ys[min(6, v * 7) | 0] + (ys[min(7, (min(6, v * 7) | 0) + 1)] - ys[min(6, v * 7) | 0]) * (v * 7 - (min(6, v * 7) | 0)),
    t = (p, r = 0.016) => b.tube(p, r, near ? 7 : 4);
  // the nose with the pillars beside the screen, the helmet, floor and flanks
  b.ink(BODY, K.flat);
  b.sheet(
    grid(M, N, (u, v) => skin(-90 + 180 * v, high(u))),
    { out: [0.6, 0.65, 0] },
  );
  for (const s of s2)
    b.sheet(
      grid(2, 2, (u, v) => skin(s * (66 + 24 * v), 1.03 + 0.5 * u)),
      { out: [0.3, 1.3, 0] },
    );
  const helmet = (u, v, o = 0) => {
    const f = min(1, v / 0.36),
      k = sin((f * PI) / 2),
      x = 2 * u - 1;
    return [
      v < 0.36 ? 0.46 + (0.68 - o) * cos((f * PI) / 2) : 0.46 - ((v - 0.36) / 0.64) * 2,
      1.5 - o + (0.03 + 0.17 * k) * (1 - abs(x) ** 2.6) ** 0.8 - 0.03 * max(0, (v - 0.92) / 0.08),
      x * (0.715 - o) * max(0.02, k),
    ];
  };
  b.sheet(
    grid(H, N >> (lod ? 1 : 0), (v, u) => helmet(u, v)),
    { out: [-0.4, 1.0, 0] },
  );
  const flank =
    (s, o = 0) =>
    (u, v) => [0.06 - 1.56 * u, 0.36 + 0.5 * v, s * (0.655 + 0.035 * sin(PI * min(1, v * 1.15)) - o)];
  for (const s of s2) b.sheet(grid(lod ? 6 : 1, lod ? 4 : 1, flank(s)), { out: [-0.7, 0.6, 0] });
  b.box(-0.52, 0.27, 0, 1.98, 0.13, 1.28);
  b.box(0.05, 0.4, 0, 0.04, 0.46, 1.3);
  if (!lod) {
    b.ink(SEAT, K.vinyl);
    for (const s of s2) b.box(-0.72, 0.4, s * 0.46, 1.4, 0.2, 0.36);
    b.ink([0.32, 0.32, 0.33], K.chrome);
    for (const s of s2) for (const x of [0.04, -1.47]) b.box(x, 0.84, s * 0.65, 0.04, 0.7, 0.04);
    b.ink(SHIRT, K.cloth)
      .box(0.25, 0.62, 0, 0.24, 0.52, 0.4, 0.7)
      .ink([0.02, 0.015, 0.012], K.cloth)
      .box(0.28, 1.16, 0, 0.18, 0.22, 0.16);
    for (const s of s2) b.ink(BODY, K.head).quad([1.45, 0.61, s * 0.34], [1.45, 0.61, s * 0.52], [1.45, 0.79, s * 0.52], [1.45, 0.79, s * 0.34], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [1, 0, 0]); // prettier-ignore
    for (const [x, z] of [[FRONT, 0.04], [BACK, 0.6], [BACK, -0.6]]) b.ink(BLACK, K.disc).ink([0.66, 1, sign(z)], K.disc).quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * R, R + v * R, z + 0.06 * sign(z)]), [[-1, -1], [1, -1], [1, 1], [-1, 1]], [0, 0, sign(z)]); // prettier-ignore
    return;
  }
  // seen from inside: the sheet has two sides, the inner one painted cream
  b.ink([0.42, 0.38, 0.28], K.flat).sheet(
    grid(H >> 1, N >> 1, (v, u) => helmet(u, v, 0.03)),
    { out: [-0.4, 3, 0] },
  );
  for (const s of s2) b.sheet(grid(4, 2, flank(s, 0.03)), { out: [-0.7, 0.6, s * 3] });
  if (near) {
    // what passengers have over their heads: the hoops that carry the helmet, a rail along either side to hold on to, a painted border, a lamp
    const under = (u, v, o) => helmet(u, v, 0.03 + o),
      hoopAt = (v, o) => Array.from({ length: 13 }, (_, i) => under(0.03 + (0.94 * i) / 12, v, o));
    b.ink(STEEL, K.chrome);
    for (const v of [0.4, 0.68, 0.955]) t(hoopAt(v, 0.012), 0.011);
    for (const s of s2) {
      t(
        Array.from({ length: 7 }, (_, i) => under(0.5 + s * 0.33, 0.4 + (0.555 * i) / 6, 0.05)),
        0.011,
      );
      for (const v of [0.4, 0.68, 0.955]) t([under(0.5 + s * 0.33, v, 0.012), under(0.5 + s * 0.33, v, 0.05)], 0.008);
    }
    b.ink(TRIM, K.flat);
    for (const s of s2)
      b.sheet(
        grid(8, 1, (a, k) => under(0.5 + s * (0.4 + 0.035 * k), 0.41 + 0.54 * a, 0.004)),
        { out: [-0.4, 3, 0] },
      );
    const [lx, ly] = under(0.5, 0.54, 0);
    b.ink(STEEL, K.chrome).box(lx, ly - 0.012, 0, 0.17, 0.02, 0.1);
    b.ink([0.8, 0.76, 0.62], K.flat).box(lx, ly - 0.028, 0, 0.14, 0.014, 0.07);
  }
  b.sheet(
    grid(M >> 1, N >> 1, (u, v) => skin(-88 + 176 * v, high(u), -0.03)),
    { out: [6, 0.65, 0] },
  );
  // the rear edge and the arches over the wheels
  b.ink(BODY, K.flat);
  for (const s of s2) b.sheet(grid(near ? 12 : 6, 1, (u, v) => [BACK + 0.315 * cos(PI * u), 0.25 + 0.315 * sin(PI * u), s * (0.665 + 0.1 * v)]), { out: [BACK, 0.2, s * 0.7] }); // prettier-ignore
  b.ink([0.02, 0.02, 0.021], K.dark);
  for (const s of s2) b.sheet(grid(1, near ? 12 : 6, (u, v) => [BACK + 0.31 * u * cos(PI * v), 0.255 + 0.31 * u * sin(PI * v), s * 0.698]), { out: [BACK, 0.4, 0] }); // prettier-ignore
  // chrome: bumper, the line under the glass, the bar in its middle, the mouth
  const line = (a, y, o, n = near ? 16 : 8) => Array.from({ length: n + 1 }, (_, i) => skin(-a + (2 * a * i) / n, y, o));
  b.ink(STEEL, K.chrome);
  t(line(84, 0.33, 0.05), 0.022);
  t(line(90, 1.03, 0.008), 0.012);
  t([0, 1, 2, 3].map((i) => skin(0, 1.03 + (i * 0.47) / 3, 0.008)), 0.012); // prettier-ignore
  t(line(66, 1.5, 0.004), 0.012);
  for (const y of [0.43, 0.475, 0.52]) t(line(24, y, 0.012, near ? 6 : 3), 0.009);
  for (const s of s2) {
    for (const x of [0.04, -0.72, -1.47]) t([[x, 0.84, s * 0.65], [x, 1.54, s * 0.66]]); // prettier-ignore
    t([[0.02, 1.06, s * 0.665], [-1.47, 1.06, s * 0.67]], 0.012); // prettier-ignore
    t([[0.06, 0.87, s * 0.665], [-1.5, 0.87, s * 0.665]], 0.018); // prettier-ignore
    // an eye in its ring, turned a little outwards
    const [x, y, z] = skin(s * 43, 0.7, 0);
    b.put([x, y, z], [-s * 0.45, 0, 0], null, () => {
      b.ink(STEEL, K.chrome).lathe([0, 0, 0], 0, [[0.1, -0.02], [0.112, 0], [0.12, 0.045], [0.1, 0.055]], near ? 18 : 8); // prettier-ignore
      lens(b, 0.045, 0, 0.1, lod, K.head, 1, 0, 0.05);
    });
    const [e, f, g] = skin(s * 52, 0.5, 0);
    b.ink([0.55, 0.2, 0.02], K.flat).ball(e, f, g, 0.03, 0.035, 0.045, near ? 8 : 5, 4);
    b.ink([1, 1, 1], K.tail).quad([-1.505, 0.66, s * 0.48], [-1.505, 0.66, s * 0.64], [-1.505, 0.82, s * 0.64], [-1.505, 0.82, s * 0.48], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
    // benches face to face, and a line in the second colour
    b.ink(SEAT, K.vinyl);
    block(b, lod, -0.72, 0.56, s * 0.44, 1.4, 0.1, 0.36, 0.035);
    block(b, lod, -0.72, 0.76, s * 0.61, 1.4, 0.24, 0.05, 0.02);
    b.ink(BODY, K.flat).box(-0.72, 0.4, s * 0.46, 1.4, 0.12, 0.32);
    b.ink(TRIM, K.flat).box(-0.72, 0.64, s * 0.694, 1.4, 0.035, 0.012);
    // the mirror on its stalk
    b.ink(STEEL, K.chrome);
    t([[0.72, 1.1, s * 0.62], [0.82, 1.24, s * 0.84]], 0.009); // prettier-ignore
    b.ink(BLACK, K.dark).ball(0.82, 1.28, s * 0.86, 0.02, 0.075, 0.055, near ? 10 : 6, near ? 6 : 4);
  }
  // the two panes of the screen, a hand's breadth inside the sheet
  b.ink([1, 0.5, 0.5], K.pane);
  for (const s of s2) {
    const [p, q, r, o] = [
      skin(s * 4, 1.045, -0.004),
      skin(s * 64, 1.045, -0.004),
      skin(s * 64, 1.49, -0.004),
      skin(s * 4, 1.49, -0.004),
    ];
    const m = [skin(s * 34, 1.045, -0.004), skin(s * 34, 1.49, -0.004)];
    b.quad(p, m[0], m[1], o, [[0, 0], [s * 0.5, 0], [s * 0.5, 1], [0, 1]], [1, 0.2, s * 0.2]); // prettier-ignore
    b.quad(m[0], q, r, m[1], [[s * 0.5, 0], [s, 0], [s, 1], [s * 0.5, 1]], [0.8, 0.2, s * 0.6]); // prettier-ignore
  }
  // the driver's seat, the step behind, plates, the sign on the helmet
  b.ink(SEAT, K.vinyl);
  block(b, lod, 0.27, 0.56, 0, 0.34, 0.1, 0.62, 0.035);
  block(b, lod, 0.11, 0.78, 0, 0.05, 0.3, 0.62, 0.02);
  b.ink(BODY, K.flat).box(0.27, 0.4, 0, 0.32, 0.12, 0.56);
  b.ink([0.32, 0.32, 0.33], K.chrome).box(-1.6, 0.24, 0, 0.2, 0.03, 0.8);
  plate(b, -1.515, 0.36);
  b.ink([1, 1, 1], K.sign).quad([0.685, 1.7, 0.2], [0.685, 1.7, -0.2], [0.665, 1.8, -0.2], [0.665, 1.8, 0.2], [[2, 0], [3, 0], [3, 1], [2, 1]], [1, 0.1, 0]); // prettier-ignore
  b.ink(TRIM, K.flat).box(0.62, 1.67, 0, 0.09, 0.14, 0.44);
  // wheels, handlebar
  turning(b, true);
  b.put([FRONT, 0, 0], null, null, () => hoop(b, 0, R, 0.12, lod, 1));
  b.ink([0.32, 0.32, 0.33], K.chrome);
  t([[0.98, 0.42, 0], [0.78, 0.98, 0]], 0.018); // prettier-ignore
  bars(b, lod, 0.74, 0.98, 0.3, 0.05);
  turning(b, false);
  for (const s of s2) b.put([BACK, 0, s * 0.57], null, null, () => hoop(b, 0, R, 0.13, lod, 1));
  // the driver, and those who face each other behind
  b.only(10, () => person(b, lod, { hip: [0.24, 0.7, 0], lean: 0.02, hand: [0.46, 0.27, 0.27], foot: [0.4, -0.33, 0.2], helmet: false, shirt: [0.16, 0.26, 0.42], legs: [0.025, 0.03, 0.045] })); // prettier-ignore
  b.only(1, () => {
    b.put([-0.45, 0.7, 0.44], [PI / 2, 0, 0], null, () => person(b, lod, { hip: [0, 0, 0], lean: -0.05, hand: [0.26, 0.05, 0.12], foot: [0.36, -0.33, 0.1], helmet: false, shirt: SHIRT2, legs: LEGS2, look: 0.3 })); // prettier-ignore
    b.put([-0.95, 0.7, -0.44], [-PI / 2, 0, 0], null, () => person(b, lod, { hip: [0, 0, 0], lean: -0.05, hand: [0.27, 0.08, 0.1], foot: [0.34, -0.33, 0.1], helmet: false, shirt: [0.5, 0.44, 0.34], legs: [0.05, 0.06, 0.1], look: -0.3, long: 1 })); // prettier-ignore
  });
}
