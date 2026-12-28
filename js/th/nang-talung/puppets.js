// The puppets: buffalo hide, cut through and stained, so that the lamp behind them shows dark lines and clear colours. Each stands on 0, 0 with its stick
// down to -y and looks to +x. Drawn flat, in the plane z = 0: the hide, a hair before it the holes the light comes through. All figures are our own.
const { sin, cos, PI, hypot } = Math;
const HIDE = 0x120c0a;
const RED = 0xa83018, GOLD = 0xd89030, GREEN = 0x4a7a34, BLUE = 0x3a6a92, ROSE = 0xb85860, PALE = 0xf0c888; // prettier-ignore
/** what both the light of the screen and the hands of the carver need: hide(P) a dark piece, hole(P, colour) one that light falls through */
export function kit(g, lamp = true) {
  const dark = (P) => g.ink(lamp ? 'plain' : 'glaze', HIDE).plate(P, 0, 0),
    hole = (P, c = PALE) => g.ink(lamp ? 'lamp' : 'cloth', c, lamp ? { p: 0.2 } : {}).plate(P, 0.006, 0),
    oval = (x, y, a, b = a, n = 14, turn = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, p = a * cos(t), q = b * sin(t); return [x + p * cos(turn) - q * sin(turn), y + p * sin(turn) + q * cos(turn)]; }), // prettier-ignore
    limb = (pts) => { const L = [], R = []; pts.forEach(([x, y, r], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[1] - a[1]) / l, w = -(b[0] - a[0]) / l; (R.push([x + u * r, y + w * r]), L.unshift([x - u * r, y - w * r])); }); return [...R, ...L]; }, // prettier-ignore
    dots = (x, y, X, Y, n, r, c) => { for (let i = 0; i < n; i++) hole(oval(x + ((X - x) * i) / (n - 1), y + ((Y - y) * i) / (n - 1), r, r, 7), c); }, // prettier-ignore
    stick = (y = 0.2) => g.ink('bamboo', 0x3a2a18).box(0, -0.75, -0.008, 0.016, 0.75 + y, 0.004);
  return { dark, hole, oval, limb, dots, stick };
}
/** a skirt cloth with a pattern, from the waist down to the feet */
function cloth(k, x, y, w, h, c, d) {
  k.dark([[x - w * 0.5, y], [x + w * 0.5, y], [x + w * 0.72, y - h * 0.6], [x + w * 0.62, y - h], [x - w * 0.7, y - h], [x - w * 0.66, y - h * 0.5]]); // prettier-ignore
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = x + (j - 1.5) * w * 0.27, Y = y - h * (0.14 + i * 0.23), r = w * 0.085; k.hole([[X, Y + r], [X - r, Y], [X, Y - r], [X + r, Y]], (i + j) % 2 ? c : d); } // prettier-ignore
}
/** the hermit who opens every show: bent, bearded, with a crooked staff and a high cap */
export function hermit(g, lamp) {
  const k = kit(g, lamp);
  k.stick();
  cloth(k, 0, 0.52, 0.3, 0.46, GOLD, RED);
  k.dark(k.limb([[-0.02, 0.45, 0.15], [0.0, 0.62, 0.16], [0.08, 0.8, 0.11], [0.12, 0.88, 0.06]])); // prettier-ignore
  k.dots(-0.08, 0.56, 0.08, 0.76, 5, 0.022, GOLD);
  k.dots(0.02, 0.52, 0.14, 0.7, 4, 0.018, RED);
  k.dark(k.oval(0.17, 0.96, 0.088, 0.1));
  k.dark([
    [0.23, 0.99],
    [0.29, 0.955],
    [0.24, 0.93],
  ]);
  k.dark([
    [0.1, 1.02],
    [0.24, 1.04],
    [0.17, 1.12],
    [0.12, 1.3],
    [0.05, 1.16],
  ]);
  k.hole(
    [
      [0.12, 1.06],
      [0.2, 1.07],
      [0.13, 1.21],
    ],
    GOLD,
  );
  k.dark([
    [0.15, 0.89],
    [0.25, 0.9],
    [0.27, 0.74],
    [0.21, 0.6],
    [0.18, 0.75],
  ]);
  k.dots(0.205, 0.86, 0.225, 0.68, 4, 0.011, PALE);
  k.hole(k.oval(0.2, 0.975, 0.016, 0.01, 8), PALE);
  k.dark(k.limb([[0.06, 0.76, 0.045], [0.2, 0.62, 0.035], [0.35, 0.68, 0.028], [0.38, 0.7, 0.03]])); // prettier-ignore
  k.dark(k.limb([[0.42, 0.02, 0.012], [0.39, 0.4, 0.014], [0.38, 0.8, 0.014], [0.42, 1.0, 0.016], [0.37, 1.1, 0.014], [0.32, 1.06, 0.01]])); // prettier-ignore
}
/** the clowns: black, round in front, in a checked cloth, a mouth that opens. who 0: tall with a long nose; 1: small with a tuft */
export function clown(g, lamp, who = 0) {
  const k = kit(g, lamp), h = who ? 0.8 : 1; // prettier-ignore
  k.stick();
  cloth(k, 0, 0.5 * h, 0.3, 0.34 * h, who ? BLUE : RED, who ? PALE : GREEN);
  for (const x of [-0.09, 0.08]) k.dark(k.limb([[x, 0.2 * h, 0.05], [x + 0.01, 0.03, 0.035], [x + 0.1, 0.012, 0.025]])); // prettier-ignore
  k.dark(k.oval(0.035, 0.6 * h, 0.17, 0.17, 18));
  k.dark(k.limb([[-0.02, 0.62 * h, 0.13], [0, 0.78 * h, 0.1], [0.03, 0.86 * h, 0.05]])); // prettier-ignore
  k.hole(k.oval(0.1, 0.57 * h, 0.014, 0.014, 8), GOLD);
  const y = 0.96 * h;
  k.dark(k.oval(0.04, y, 0.1, 0.105, 18));
  k.dark(who ? [[0.1, y + 0.05], [0.17, y + 0.045], [0.2, y + 0.005], [0.12, y - 0.015]] : [[0.1, y + 0.06], [0.2, y + 0.045], [0.27, y - 0.02], [0.235, y - 0.03], [0.12, y + 0.0]]); // prettier-ignore
  k.hole(k.oval(0.085, y + 0.035, 0.026, 0.02, 10), PALE);
  k.dark(k.oval(0.094, y + 0.033, 0.009, 0.009, 7).map(([a, b]) => [a, b])); // prettier-ignore
  k.hole(k.oval(-0.02, y - 0.005, 0.014, 0.024, 8), RED);
  if (who) k.dark(k.limb([[0.02, y + 0.08, 0.03], [0.0, y + 0.16, 0.02], [0.05, y + 0.21, 0.006]])); // prettier-ignore
  else for (let i = 0; i < 6; i++) k.dark(k.oval(-0.05 + i * 0.027, y + 0.09 + 0.016 * sin(i * 2), 0.025, 0.025, 8)); // prettier-ignore
}
/** the jaw of a clown; it turns about 0, 0 */
export const jaw = (g) => kit(g, true).dark([[-0.03, 0.02], [0.11, 0.0], [0.13, -0.022], [0.06, -0.06], [-0.02, -0.05]]); // prettier-ignore
/** an arm with a long finger; it turns about 0, 0 */
export function arm(g) {
  const k = kit(g, true);
  k.dark(k.limb([[0, 0, 0.04], [0.16, -0.05, 0.032], [0.3, 0.04, 0.022], [0.35, 0.06, 0.028], [0.44, 0.09, 0.007]])); // prettier-ignore
  k.dots(0.05, -0.02, 0.14, -0.04, 3, 0.011, GOLD);
}
/** somebody who carries parcels over the land on a cloud: hair and scarf in the wind */
export function rider(g, lamp) {
  const k = kit(g, lamp);
  k.stick(0.1);
  for (const [x, y, r] of [[-0.42, 0.18, 0.13], [-0.22, 0.24, 0.17], [0.02, 0.2, 0.19], [0.25, 0.22, 0.16], [0.44, 0.15, 0.1], [0, 0.11, 0.12], [-0.25, 0.1, 0.1], [0.27, 0.1, 0.09]]) k.dark(k.oval(x, y, r, r * 0.86, 18)); // prettier-ignore
  for (const [x, y, r, c] of [[-0.42, 0.18, 0.075, BLUE], [-0.2, 0.22, 0.1, PALE], [0.05, 0.18, 0.11, BLUE], [0.29, 0.19, 0.085, PALE], [0.45, 0.14, 0.05, BLUE]]) // prettier-ignore
    for (let i = 0; i < 9; i++) { const a = i * 0.62, q = r * (1 - i * 0.085); k.hole(k.oval(x + q * cos(a), y + q * sin(a) * 0.86, 0.017 - i * 0.0009, 0.013, 7), c); } // prettier-ignore
  k.dark(k.limb([[-0.02, 0.36, 0.09], [0.0, 0.5, 0.085], [0.05, 0.66, 0.075], [0.08, 0.72, 0.04]])); // prettier-ignore
  k.dark(k.limb([[-0.03, 0.4, 0.07], [0.15, 0.44, 0.055], [0.22, 0.32, 0.04]])); // prettier-ignore
  k.dots(-0.02, 0.44, 0.05, 0.64, 4, 0.02, RED);
  k.dots(0.05, 0.43, 0.17, 0.4, 4, 0.014, GREEN);
  k.dark(k.oval(0.11, 0.82, 0.07, 0.08, 16));
  k.dark([
    [0.165, 0.835],
    [0.2, 0.805],
    [0.165, 0.79],
  ]);
  k.hole(k.oval(0.14, 0.835, 0.014, 0.009, 8), PALE);
  k.dark(k.limb([[0.12, 0.87, 0.045], [0.02, 0.88, 0.05], [-0.12, 0.86, 0.035], [-0.27, 0.92, 0.008]])); // prettier-ignore
  k.dark(k.limb([[0.06, 0.73, 0.03], [-0.1, 0.72, 0.04], [-0.24, 0.66, 0.035], [-0.42, 0.74, 0.012]])); // prettier-ignore
  k.dots(-0.02, 0.725, -0.28, 0.67, 6, 0.016, ROSE);
  k.dark(k.limb([[0.05, 0.64, 0.04], [0.2, 0.6, 0.03], [0.36, 0.72, 0.02], [0.41, 0.76, 0.026]])); // prettier-ignore
  k.dark([
    [-0.32, 0.36],
    [-0.09, 0.36],
    [-0.09, 0.56],
    [-0.32, 0.56],
  ]);
  k.hole(
    [
      [-0.3, 0.38],
      [-0.215, 0.38],
      [-0.215, 0.54],
      [-0.3, 0.54],
    ],
    GOLD,
  );
  k.hole(
    [
      [-0.195, 0.38],
      [-0.11, 0.38],
      [-0.11, 0.54],
      [-0.195, 0.54],
    ],
    GOLD,
  );
}
/** the tree that stands in the middle before the play begins and when it ends: a leaf shape full of boughs, two deer at its foot */
export function tree(g, lamp) {
  const k = kit(g, lamp), N = 34, E = []; // prettier-ignore
  k.stick();
  for (let i = 0; i <= N; i++) { const t = i / N, w = 0.5 * sin(PI * Math.min(1, t * 0.78 + 0.2)) ** 0.8 * (1 - t ** 5) + 0.012 * (i % 2); E.push([w, 0.02 + t * 1.62]); } // prettier-ignore
  k.dark([
    ...E,
    ...E.slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ]);
  g.both(() => {
    for (let r = 0; r < 7; r++) for (let i = 0; i < 4 - (r > 4) - (r > 5); i++) { const y = 0.42 + r * 0.155 - i * 0.03, x = 0.075 + i * 0.105, t = 0.7 - i * 0.12; k.hole([[x - 0.03, y - 0.03], [x + 0.035, y], [x + 0.05 * cos(t), y + 0.095 * sin(t)], [x - 0.025, y + 0.035]], [GREEN, GOLD, GREEN, RED][(r + i) % 4]); } // prettier-ignore
    k.hole(
      [
        [0.1, 0.12],
        [0.27, 0.12],
        [0.29, 0.2],
        [0.34, 0.28],
        [0.29, 0.3],
        [0.23, 0.22],
        [0.11, 0.21],
      ],
      GOLD,
    );
    for (const x of [0.12, 0.25])
      k.hole(
        [
          [x, 0.05],
          [x + 0.018, 0.05],
          [x + 0.02, 0.125],
          [x - 0.005, 0.125],
        ],
        GOLD,
      );
  });
  k.hole(
    [
      [-0.022, 0.06],
      [0.022, 0.06],
      [0.014, 1.42],
      [-0.014, 1.42],
    ],
    RED,
  );
}
/** the giant: a mask with tusks, a club */
export function giant(g, lamp) {
  const k = kit(g, lamp);
  k.stick();
  cloth(k, 0, 0.62, 0.38, 0.5, GREEN, GOLD);
  for (const x of [-0.13, 0.13]) k.dark(k.limb([[x, 0.2, 0.06], [x * 1.3, 0.04, 0.045], [x * 1.3 + 0.11, 0.014, 0.028]])); // prettier-ignore
  k.dark(k.limb([[0, 0.55, 0.17], [0, 0.78, 0.19], [0.02, 0.95, 0.13], [0.04, 1.02, 0.07]])); // prettier-ignore
  for (let i = 0; i < 3; i++) k.dots(-0.11, 0.64 + i * 0.1, 0.12, 0.64 + i * 0.1, 5, 0.021, [RED, GOLD, GREEN][i]);
  k.dark(k.oval(0.06, 1.12, 0.12, 0.115, 16));
  k.dark([
    [0.15, 1.15],
    [0.23, 1.11],
    [0.2, 1.07],
    [0.21, 1.02],
    [0.12, 1.02],
  ]);
  k.hole(k.oval(0.115, 1.155, 0.03, 0.024, 10), PALE);
  k.dark(k.oval(0.125, 1.153, 0.011, 0.011, 7));
  k.hole(
    [
      [0.15, 1.055],
      [0.19, 1.055],
      [0.18, 1.1],
    ],
    PALE,
  );
  k.dark([
    [-0.06, 1.18],
    [0.16, 1.21],
    [0.08, 1.3],
    [0.05, 1.5],
    [0.0, 1.32],
    [-0.05, 1.28],
  ]);
  k.dots(-0.01, 1.22, 0.05, 1.38, 4, 0.018, GOLD);
  k.dark(k.limb([[-0.1, 0.92, 0.06], [-0.28, 0.82, 0.045], [-0.3, 1.02, 0.035], [-0.27, 1.08, 0.04]])); // prettier-ignore
  k.dark(k.limb([[-0.34, 0.92, 0.018], [-0.24, 1.2, 0.03], [-0.17, 1.4, 0.055], [-0.14, 1.47, 0.02]])); // prettier-ignore
  k.dark(k.limb([[0.12, 0.92, 0.055], [0.3, 0.8, 0.042], [0.36, 0.95, 0.03]])); // prettier-ignore
}
/** a roof with somebody's room under it, in metres: the ridge 0.52 up, for the story of the one who took it for the ground */
export function roof(g, lamp) {
  const k = kit(g, lamp);
  k.stick(0);
  k.dark([[-0.72, 0], [0.72, 0], [0.72, 0.2], [-0.72, 0.2]]); // prettier-ignore
  k.dark([[-1.0, 0.16], [1.0, 0.16], [0.78, 0.5], [0.84, 0.6], [0.7, 0.53], [-0.7, 0.53], [-0.84, 0.6], [-0.78, 0.5]]); // prettier-ignore
  // tiles, in rows
  for (let j = 0; j < 4; j++) for (let i = 0; i < 13 - (j >> 1); i++) { const w = 1.62 - j * 0.1, x = -w / 2 + ((i + (j % 2 ? 0.5 : 0.25)) * w) / (13 - (j >> 1)), y = 0.215 + j * 0.075; k.hole([[x - 0.035, y + 0.035], [x, y - 0.012], [x + 0.035, y + 0.035]], j % 2 ? RED : GOLD); } // prettier-ignore
  for (const x of [-0.45, 0.45])
    k.hole(
      [
        [x - 0.1, 0.03],
        [x + 0.1, 0.03],
        [x + 0.1, 0.13],
        [x - 0.1, 0.13],
      ],
      PALE,
    );
  k.hole([[-0.08, 0], [0.08, 0], [0.08, 0.14], [-0.08, 0.14]], GOLD); // prettier-ignore
}
