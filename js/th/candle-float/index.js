// The float stands along x, its front to the east; the road runs past in the south (+z). In the middle the candle, before it the angel with the new face.
import { angel, candle, petals, WAX, DEEP, PALE } from '../kit/wax.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
export function build(P) {
  P.part('float', { near: 130, close: 24, far: 900 }, (g) => {
    // the cart under its skirt of carved wax
    g.ink('carving', WAX, { p: 0.7 }).box(0, 0.45, 0, 11, 0.85, 3.6, { under: true });
    g.ink('kanok', PALE, { p: 0.4 }).box(0, 1.3, 0, 11.3, 0.16, 3.9).box(0, 0.36, 0, 11.3, 0.12, 3.9, { under: true });
    g.ink('plain', 0x2a2a2c);
    for (const x of [-4, -2.9, 3.4]) for (const s of [-1, 1]) g.push().move(x, 0.42, s * 1.45).tilt(90).round([[0, -0.13], [0.3, -0.13], [0.42, -0.1], [0.42, 0.1], [0.3, 0.13], [0, 0.13]], 18).pop(); // prettier-ignore
    g.ink('steel', 0x6a7074).tube([[5.5, 0.6, 0, 0.06], [7.6, 0.5, 0, 0.06]], 8); // prettier-ignore
    // steps up to the candle
    const y = 1.46;
    for (const [w, d, h0, h1] of [[5.6, 3.3, 0, 0.42], [4.4, 2.9, 0.42, 0.84], [3.3, 2.5, 0.84, 1.2]]) { g.ink('carving', h0 ? PALE : WAX, { p: 0.4 }).box(-1.2, y + h0, 0, w, h1 - h0 - 0.08, d); g.ink('plain', DEEP).box(-1.2, y + h1 - 0.08, 0, w + 0.14, 0.08, d + 0.14); } // prettier-ignore
    g.push().move(-1.2, y + 1.2, 0);
    if (g.fine) (petals(g, 0.95, 0.5, 18), petals(g, 0.85, 0.75, 14, PALE));
    g.move(0, 0.2, 0);
    candle(g, 0.78, 5.6);
    g.pop();
    // tall flames of wax at the back and along the sides
    if (g.fine) for (const [x, z, h, a] of [[-5, 0, 2.6, 90], [-4.6, 1.2, 1.9, 60], [-4.6, -1.2, 1.9, 120], [1.6, 1.5, 1.2, 0], [1.6, -1.5, 1.2, 180]]) g.at(x, y, z, a, h, (g) => g.ink('kanok', WAX, { p: 0.3 }).plate([[-0.3, 0], [0.3, 0], [0.36, 0.3], [0.2, 0.55], [0.22, 0.75], [0, 1.1], [-0.12, 0.8], [-0.3, 0.55], [-0.22, 0.3]], 0.09)); // prettier-ignore
  });
  // she looks to the people at the side of the road
  P.part('angel', { near: 90, close: 26, far: 500 }, (g) => {
    g.push().move(3.3, 1.46, 0.35).turn(20);
    g.ink('carving', PALE, { p: 0.4 }).box(0, 0, 0, 1.9, 0.3, 1.9);
    g.move(0, 0.3, 0);
    angel(g, 2.9);
    g.pop();
  });
  P.copies('small ones', { near: 60, close: 14, far: 200 }, (g) => angel(g, 1.15), [[-3.4, 1.46, 1.35, 0], [1.0, 1.46, 1.35, 0], [-3.4, 1.46, -1.35, 180], [1.0, 1.46, -1.35, 180]]); // prettier-ignore
  // flags on lines, chairs, and flowers at the foot
  const flags = [];
  for (const [a, b] of [[[-13, 4.6, 9], [13, 4.6, 9]], [[-13, 4.6, -9], [13, 4.6, -9]]]) for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 26; flags.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.9 * 4 * t * (1 - t) * 0.5, a[2] + (b[2] - a[2]) * t, 0, 1, [0xe8b82c, 0xd8542e, 0xf0ead8][i % 3]]); } // prettier-ignore
  P.copies('flags', { near: 60, far: 220, cast: false }, (g) => g.ink('cloth', COPY).tri([-0.16, 0, 0], [0.16, 0, 0], [0, -0.42, 0.04], { two: true }), flags); // prettier-ignore
  P.part('poles', { near: 60, far: 260 }, (g) => {
    g.ink('bamboo', 0xb09a5a);
    for (const [x, z, h] of [[-13, 9, 4.7],  [13, 9, 4.7], [-13, -9, 4.7], [13, -9, 4.7]]) g.tube([[x, 0, z, 0.06], [x, h, z, 0.04]], 7); // prettier-ignore
  });
  const pots = Array.from({ length: 22 }, (_, i) => [
    -5.6 + i * 0.53,
    0,
    2.6 + 0.12 * (i % 2),
    i * 40,
    1,
    i % 2 ? 0xe89a1c : 0xd8c23a,
  ]);
  P.copies('marigolds', { near: 40, close: 10, far: 120 }, (g) => {
    g.ink('terrazzo', 0x9a5a3c).round([[0.13, 0], [0.18, 0.24], [0.15, 0.24]], g.close ? 14 : 7);
    g.ink('leaf', 0x3e6a2c).ball(0, 0.36, 0, 0.24, 0.17, 0.24, 8);
    if (g.fine) for (let i = 0; i < 9; i++) g.ink('plain', COPY).ball(0.17 * cos(i * 2.4) * (0.4 + (i % 3) * 0.3), 0.5 + 0.02 * (i % 2), 0.17 * sin(i * 2.4) * (0.4 + (i % 3) * 0.3), 0.06, 0.045, 0.06, 7); // prettier-ignore
  }, pots); // prettier-ignore
  P.crowd(-6, 8, 7, 3, { turn: 180, hours: [7, 21] });
  P.crowd(8, 9, 6, 3, { turn: 180, hours: [7, 21] });
  P.point({ id: 'front', name: 'Before the great candle', local: 'หน้าต้นเทียน', x: 3.2, z: 6.4, r: 6, kind: 'view', about: 'One candle, to last a monastery the three months of the rains. This one is mostly for looking at.' }); // prettier-ignore
}
