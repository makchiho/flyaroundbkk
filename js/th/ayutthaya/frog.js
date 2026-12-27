// The tuk-tuk of Ayutthaya, "frog's head": three wheels, a bulging nose with two round eyes, a roof like a helmet, and two benches face to face behind.
// It stands on 0 and looks to +z; 3.1 m long, 1.4 m wide.
const { abs, cos, max, min, PI, sign, sin } = Math;
const lerp = (T, y) => { for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, b] = [T[i - 1], T[i]], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return T[T.length - 1][1]; }; // prettier-ignore
const NOSE = [[0.27, 1.3], [0.34, 1.42], [0.46, 1.52], [0.6, 1.56], [0.74, 1.54], [0.86, 1.46], [0.96, 1.34], [1.03, 1.2], [1.5, 0.98]]; // height, how far out in front // prettier-ignore
const HALF = [[0.27, 0.6], [0.42, 0.655], [0.7, 0.67], [1.03, 0.64], [1.5, 0.6]]; // height, half the width // prettier-ignore
/** a point of the nose: a in degrees from the middle, y its height, o: so far off the sheet */
const skin = (a, y, o = 0) => {
  const t = (a * PI) / 180, s = sin(t), c = max(0, cos(t)); // prettier-ignore
  return [(lerp(HALF, y) + o) * sign(s) * abs(s) ** 0.78, y, 0.46 + (lerp(NOSE, y) + o - 0.46) * c ** 0.52];
};
export function frog(g, colour, trim = 0xf0c030) {
  const body = () => g.ink('glaze', colour, { age: 0.12, glow: 0.3 }), fine = g.fine; // prettier-ignore
  const wheel = (x, z) => g.at(x, 0.25, z, 0, 1, (g) => g.push().roll(90).ink('plain', 0x1a1a1b).round([[0, -0.065], [0.21, -0.065], [0.25, -0.03], [0.25, 0.03], [0.21, 0.065], [0, 0.065]], g.sides(18, 8)).ink('steel').round([[0.13, 0.07], [0.09, 0.085], [0, 0.09]], g.sides(12, 6)).ink('steel').round([[0, -0.09], [0.09, -0.085], [0.13, -0.07]], g.sides(12, 6)).pop()); // prettier-ignore
  for (const [x, z] of [[0, 1.08], [-0.56, -0.98], [0.56, -0.98]]) wheel(x, z); // prettier-ignore
  // the nose, and above it the pillars of the windscreen
  const ys = [0.27, 0.34, 0.46, 0.6, 0.74, 0.86, 0.96, 1.03];
  body().sheet((u, v) => skin(-90 + 180 * u, lerp(ys.map((y, i) => [i / 7, y]), v)), 18, 7, { thick: 0.02 }); // prettier-ignore
  g.both((g) => g.sheet((u, v) => skin(66 + 24 * u, 1.03 + 0.5 * v), 2, 2, { thick: 0.02 }));
  g.ink('glass', 0x2c4048, { p: 0.15 }).sheet((u, v) => skin(-66 + 132 * u, 1.03 + 0.5 * v), 12, 2);
  // the helmet: round over the driver, a low vault over the benches
  body().sheet((u, v) => {
    const f = min(1, v / 0.36), k = sin((f * PI) / 2), z = v < 0.36 ? 0.46 + 0.68 * cos((f * PI) / 2) : 0.46 - ((v - 0.36) / 0.64) * 2.0, x = 2 * u - 1, back = max(0, (v - 0.92) / 0.08); // prettier-ignore
    return [x * 0.715 * max(0.02, k), 1.5 + (0.03 + 0.17 * k) * (1 - abs(x) ** 2.6) ** 0.8 - 0.03 * back, z];
  }, 12, 16, { thick: 0.035 }); // prettier-ignore
  // floor, sides, the wall behind the driver
  body().box(0, 0.27, -0.52, 1.28, 0.13, 1.98, { under: true });
  g.both((g) => {
    g.sheet((u, v) => [0.655 + 0.035 * sin(PI * min(1, v * 1.15)), 0.36 + 0.5 * v, 0.06 - 1.56 * u], 8, 5, { thick: 0.03 });
    // the arch over the wheel
    if (fine) g.sheet((u, v) => { const a = PI * u; return [0.66 + 0.1 * v, 0.25 + 0.315 * sin(a), -0.98 + 0.315 * cos(a)]; }, 12, 1, { thick: 0.02 }); // prettier-ignore
  });
  g.box(0, 0.4, 0.05, 1.3, 0.46, 0.04);
  if (!fine) return g;
  g.solid(false);
  const line = (a0, a1, y, o, n = 12) => Array.from({ length: n + 1 }, (_, i) => skin(a0 + ((a1 - a0) * i) / n, y, o)); // prettier-ignore
  const bar = (L, r) => g.tube(L.map((p) => [...p, r]), g.close ? 7 : 4); // prettier-ignore
  g.ink('steel', undefined, { age: 0.12 });
  bar(line(-84, 84, 0.33, 0.05, 16), 0.022); // the bumper
  bar(line(-90, 90, 1.03, 0.008, 16), 0.011); // under the glass
  bar([0, 1, 2, 3].map((i) => skin(0, 1.03 + (i * 0.47) / 3, 0.008)), 0.012); // the bar in its middle
  for (const y of [0.43, 0.475, 0.52]) bar(line(-24, 24, y, 0.012, 6), 0.009); // the mouth
  g.both((g) => {
    // eyes, each in its ring; an amber one below
    const [x, y, z] = skin(43, 0.7, 0.0);
    g.at(x, y, z, 26, 1, (g) => (g.ink('steel', undefined, { age: 0.08 }).ball(0, 0, 0, 0.118, 0.118, 0.07, 14), g.ink('lamp', 0xfff2d8, { p: 0.2 }).ball(0, 0, 0.022, 0.094, 0.094, 0.068, 14)));
    const [a, b, c] = skin(52, 0.5, 0.0);
    g.ink('lamp', 0xf0901c).ball(a, b, c, 0.045, 0.035, 0.03, 8).ink('lamp', 0xe82a1c).ball(0.55, 0.74, -1.53, 0.05, 0.07, 0.025, 8);
    // posts and rails
    g.ink('steel', undefined, { age: 0.15 });
    for (const z of [0.04, -0.72, -1.47]) g.tube([[0.65, 0.84, z, 0.016], [0.66, 1.54, z, 0.016]], 6);
    g.tube([[0.665, 1.06, 0.02, 0.012], [0.67, 1.06, -1.47, 0.012]], 6).tube([[0.665, 0.87, 0.06, 0.018], [0.665, 0.87, -1.5, 0.018]], 6);
    // benches
    g.ink('lacquer', 0x8a1f24, { age: 0.3 }).box(0.44, 0.4, -0.72, 0.36, 0.2, 1.4).box(0.605, 0.62, -0.72, 0.06, 0.24, 1.4);
    // a line in a second colour, and a mirror
    g.ink('glaze', trim).box(0.695, 0.62, -0.32, 0.008, 0.035, 0.7).ink('steel').tube([[0.62, 1.1, 0.72, 0.009], [0.84, 1.24, 0.82, 0.009]], 5).ball(0.86, 1.27, 0.82, 0.055, 0.075, 0.02, 8);
  }); // prettier-ignore
  // where the driver sits; the handlebar
  g.ink('lacquer', 0x2a2426, { age: 0.3 }).box(0, 0.4, 0.27, 0.62, 0.2, 0.34).box(0, 0.62, 0.11, 0.62, 0.3, 0.05);
  g.ink('steel').tube([[0, 0.4, 0.98, 0.018], [0, 0.98, 0.78, 0.018]], 6).tube([[-0.3, 1.0, 0.64, 0.013], [0, 0.98, 0.78, 0.013], [0.3, 1.0, 0.64, 0.013]], 6);
  // the step at the back, the plate, the little sign on the helmet, a garland for the lady of the road
  g.box(0, 0.24, -1.62, 0.8, 0.03, 0.2, { under: true }).ink('plain', 0xf2c22e).box(0, 0.29, -1.525, 0.36, 0.12, 0.012);
  const [, ny, nz] = skin(0, 0.62, 0.012);
  g.ink('plain', 0xf4f0e4).box(0, ny - 0.04, nz - 0.012, 0.34, 0.12, 0.02).ink('plain', 0x26262a);
  for (let i = 0; i < 5; i++) g.box(-0.11 + i * 0.055, ny - 0.01, nz - 0.001, 0.03, 0.06, 0.012);
  g.ink('lamp', trim, { p: 0.1 }).box(0, 1.69, 0.62, 0.42, 0.11, 0.09);
  g.ink('petal', 0xf0a020, { p: 1 }).tube(Array.from({ length: 11 }, (_, i) => { const a = (i * 2 * PI) / 10; return [0.07 * sin(a), 1.32 + 0.1 * cos(a), 0.93 - 0.02 * cos(a), 0.016]; }), 6); // prettier-ignore
  return g.solid(true);
}
