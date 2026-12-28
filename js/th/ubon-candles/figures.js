// The doubles of those who go with the wagons, for the kit, and the ropes in their hands. Also for the rockets of Yasothon (js/th/yasothon-rockets).
import { COPY } from '../kit/mats.js';
const { abs, sin } = Math;
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
// two ropes from the drawbar, hanging a little from hand to hand; 0 is the middle between their ends
export function rope(g, l) {
  const n = g.level ? 28 : 6; // prettier-ignore
  const at = (k) => { const a = Math.min(1, k * 5), e = Math.max(0, k - 0.94) / 0.06; return [0.1 + 0.4 * ease(a), 0.5 + 0.44 * ease(a) - 0.035 * abs(sin(k * l * 1.95)) - 0.42 * e * e, (k - 0.5) * l]; }; // prettier-ignore
  for (const m of [-1, 1]) g.ink('rope', 0xc8b48a).tube(Array.from({ length: n + 1 }, (_, i) => { const [x, y, z] = at(i / n); return [m * x, y, z, 0.017]; }), g.close ? 7 : 4); // prettier-ignore
}
// somebody seen from thirty metres: a head, a coat in the colour of the copy, a skirt or trousers, arms as the work asks
export function double(g, kind) {
  const n = g.level ? 9 : 5, skin = 0x9a6a48; // prettier-ignore
  const she = kind === 'fon';
  if (she) {
    g.ink('cloth', COPY).round([[0.19, 0.1], [0.2, 0.5], [0.175, 0.86], [0.14, 0.98]], n);
    g.ink('cloth', 0xd8a840).round([[0.192, 0.14], [0.194, 0.24]], n); // the woven hem
  } // prettier-ignore
  else for (const m of [-1, 1]) g.ink('cloth', 0x2a2c36).tube([[m * 0.09, 0.95, 0, 0.1], [m * 0.1, 0.5, 0.05 * m, 0.08], [m * 0.1, 0.06, 0.1 * m, 0.07]], n - 2); // prettier-ignore
  for (const m of [-1, 1]) g.ink('plain', she ? skin : 0x2c241e).ball(m * 0.09, 0.05, 0.05 + 0.07 * m, 0.045, 0.05, 0.12, 6);
  if (she) for (const m of [-1, 1]) g.ink('plain', skin).tube([[m * 0.08, 0.2, 0.07 * m, 0.045], [m * 0.09, 0.05, 0.02 + 0.07 * m, 0.035]], 5); // prettier-ignore
  g.push();
  if (kind === 'rope' || kind === 'push') g.move(0, 0, -0.08).tilt(kind === 'push' ? 16 : 9);
  g.ink('cloth', she ? 0xe8dcc0 : COPY).tube([[0, 0.9, 0, 0.14], [0, 1.2, 0, 0.17], [0, 1.4, 0, 0.15], [0, 1.47, 0, 0.06]], n); // prettier-ignore
  g.ink('plain', skin).tube(
    [
      [0, 1.44, 0, 0.045],
      [0, 1.54, 0, 0.045],
    ],
    6,
  );
  g.ink('plain', skin).ball(0, 1.6, 0.01, 0.088, 0.115, 0.1, n);
  g.ink('plain', 0x17120f).ball(0, 1.64, -0.025, 0.096, 0.095, 0.1, n);
  if (she) g.ball(0, 1.74, -0.06, 0.05, 0.05, 0.05, 6);
  for (const m of [-1, 1]) {
    const w = she ? (m > 0 ? [[0.32, 1.3, 0.12], [0.34, 1.52, 0.24]] : [[0.34, 1.12, 0.14], [0.36, 1.02, 0.36]]) : [kind === 'push' ? [0.22, 1.2, 0.24] : [0.24, 1.12, 0.06], kind === 'push' ? [0.2, 1.3, 0.48] : [kind === 'drum' ? 0.12 : 0.05, 1.04, 0.34]]; // prettier-ignore
    g.ink('cloth', she ? 0xf0e2c0 : COPY).tube([[m * 0.15, 1.38, 0, 0.055], [m * w[0][0], w[0][1], w[0][2], 0.045]], n - 3); // prettier-ignore
    g.ink('plain', skin).tube(
      [
        [m * w[0][0], w[0][1], w[0][2], 0.04],
        [m * w[1][0], w[1][1], w[1][2], 0.03],
      ],
      n - 4,
    );
  }
  if (kind === 'drum') g.ink('lacquer', 0x7a2a1a).tube([[0.02, 1.1, 0.2, 0.13], [0.04, 0.85, 0.42, 0.09], [0.06, 0.55, 0.66, 0.1]], n); // prettier-ignore
  g.pop();
}
