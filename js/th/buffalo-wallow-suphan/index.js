// The mud hole is the one of js/th/buffalo-wallow with another outline; here with a hut for the one who minds the herd. Buffalo and egrets are of
// js/th/animals (sites.js, habitat.js).
import { dig, MUD } from '../buffalo-wallow/index.js';
import { dice } from '../kit/ruins.js';
import { place } from './place.js';
export { place };
const HUT = [12.8, -3];
// a field hut, thiang na: four posts, a floor of split bamboo at the height of a seat, a roof of grass that comes down low
function hut(g) {
  const L = 1.5, W = 1.15, FLOOR = 0.62, EAVE = 1.95, RIDGE = 2.95, d = dice(31); // prettier-ignore
  g.ink('teak', 0x6b5842, { age: 0.6 });
  for (const x of [-L, L])
    for (const z of [-W, W]) g.tube([[x, -0.3, z, 0.07], [x * 0.99, 1.1, z, 0.06], [x, EAVE + 0.12, z, 0.052]], g.fine ? 7 : 4); // prettier-ignore
  for (const z of [-W, W]) {
    g.beam([-L - 0.15, FLOOR - 0.07, z], [L + 0.15, FLOOR - 0.07, z], 0.07, 0.09);
    g.beam([-L - 0.45, EAVE + 0.1, z], [L + 0.45, EAVE + 0.1, z], 0.06, 0.07);
  }
  g.beam([-L - 0.45, RIDGE - 0.1, 0], [L + 0.45, RIDGE - 0.1, 0], 0.07, 0.07);
  for (const x of [-L, L]) {
    g.beam([x, EAVE + 0.12, -W], [x, EAVE + 0.12, W], 0.06, 0.07);
    g.beam([x, EAVE + 0.12, 0], [x, RIDGE - 0.1, 0], 0.05, 0.05);
  }
  g.ink('teak', 0xa58d62, { age: 0.5 });
  if (g.close)
    for (let i = 0; i < 24; i++) g.box(-L + 0.02 + (i + 0.5) * ((2 * L - 0.04) / 24), FLOOR, 0, 0.112, 0.022, 2 * W + 0.2 + 0.08 * d()); // prettier-ignore
  else g.box(0, FLOOR, 0, 2 * L, 0.022, 2 * W + 0.24);
  // the step up, and a rail at the back to lean on
  g.ink('teak', 0x6b5842, { age: 0.6 }).beam([-0.9, 0.3, W + 0.34], [0.9, 0.3, W + 0.34], 0.12, 0.06);
  for (const x of [-0.8, 0.8]) g.beam([x, -0.2, W + 0.34], [x, 0.28, W + 0.34], 0.07, 0.07);
  g.beam([-L, 1.08, -W], [L, 1.08, -W], 0.045, 0.045);
  // two slopes of grass, thick at the eave, uneven below
  const rag = (u, s) => 0.05 * Math.sin(u * 31 + s) + 0.035 * Math.sin(u * 83 + s * 2);
  for (const s of [-1, 1])
    for (const under of [0, 1]) {
      g.ink('thatch', under ? 0x6e5c3c : 0x9c8455, { age: 0.5 });
      const f = (u, v) => {
        const k = v * (1 + (v > 0.99 ? rag(u, s) : 0)), sag = 0.05 * Math.sin(v * Math.PI); // prettier-ignore
        return [(u - 0.5) * 2 * (L + 0.6), RIDGE + 0.06 - (RIDGE - EAVE + 0.38) * k - sag - under * 0.11, s * (W + 0.62) * k];
      };
      g.sheet((u, v) => (s > 0 === !under ? f(u, v) : f(1 - u, v)), g.close ? 44 : g.fine ? 12 : 2, g.fine ? 5 : 2);
    }
  g.ink('thatch', 0x8a7347, { age: 0.6 }).tube([[-L - 0.62, RIDGE + 0.05, 0, 0.1], [0, RIDGE + 0.03, 0, 0.11], [L + 0.62, RIDGE + 0.05, 0, 0.1]], g.fine ? 8 : 4); // prettier-ignore
  if (!g.close) return;
  // what one brings along: a water jar in the shade
  g.ink('glaze', 0x8a5a3c, { age: 0.7 });
  g.at(1.05, FLOOR + 0.02, -0.7, 0, 1, (g) => g.round([[0.0, 0], [0.12, 0.0], [0.19, 0.12], [0.18, 0.24], [0.1, 0.33], [0.12, 0.37], [0.0, 0.37]], 14)); // prettier-ignore
}
export function build(P) {
  P.skin(MUD);
  dig(P, place.pads[1]);
  const [x, z] = HUT;
  P.part('hut', { near: 160, close: 18 }, (g) => g.at(x, P.ground(x, z), z, -62, 1, hut));
  P.tree('rain', -13.5, -4.5, 11, { wide: 6 });
  P.sound('frogs', 0, 0, 0, { r: 40 });
  P.point({ id: 'wallow', name: 'The wallow', local: 'ปลักควาย', x: -2, y: 0, z: 9.5, r: 6, kind: 'view', about: { en: 'Come between ten and four, when it is hot. They get up again when the sun is lower.', th: 'มาช่วงสิบโมงถึงบ่ายสี่ตอนแดดแรง พอแดดร่มควายจะลุกขึ้นกินหญ้า' } }); // prettier-ignore
}
