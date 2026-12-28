// What makes the wall green: bushes on every shelf that no water runs over, and where they and the creepers hold on.
import { shape } from '../erawan-falls/rock.js';
import { dice } from '../kit/ruins.js';
const { sin, cos, PI, max, min, sqrt, round } = Math;
const LEAF = [0x33571f, 0x416a29, 0x294a1b, 0x54762f, 0x3a602b];
/** a bush a metre across that hangs over an edge a little: leaves on the shell of a ball, so many that one does not look through */
export const bush = (g) => leaves(g, 34, 0.27);
/** the same out of reach, where nobody gets nearer than 45 metres: fewer and larger leaves for the look from afar */
export const highBush = (g) => leaves(g, 19, 0.355);
function leaves(g, few, large) {
  const n = g.close ? 230 : g.fine ? 110 : few, s = g.close ? 0.105 : g.fine ? 0.15 : large; // prettier-ignore
  g.solid(false);
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.75 * (i + 0.5)) / n, a = i * 2.39996, r = sqrt(max(0, 1 - y * y)), k = 0.4 + 0.1 * sin(a * 3 + 1) + 0.07 * sin(y * 9 + a) + 0.05 * sin(i * 5.3); // prettier-ignore
    const d = [r * sin(a), y, r * cos(a)], p = [d[0] * k, d[1] * k * 0.75 - 0.14 * max(0, d[2]), d[2] * k], tip = 0.35 + 0.4 * sin(i * 3.1), roll = 0.9 * sin(i * 7.7); // prettier-ignore
    // u across the leaf, w along it: outwards and down, each hanging to its own side
    const c = cos(a + roll), e = sin(a + roll), u = [c * s * 0.42, roll * s * 0.3, -e * s * 0.42], w = [(d[0] * tip + 0.5 * roll * c) * s, -s * 0.8, (d[2] * tip - 0.5 * roll * e) * s]; // prettier-ignore
    g.ink('plain', LEAF[(i * 7) % 5], { glow: 0.06 + 0.16 * max(0, y) });
    const at = (f, h) => [p[0] + u[0] * f + w[0] * h, p[1] + u[1] * f + w[1] * h, p[2] + u[2] * f + w[2] * h];
    g.quad(at(-0.8, 0.25), at(0, 1), at(0.8, 0.25), at(0, -0.5), { E: false });
  }
  g.solid(true);
}
/** rows [x, y, z, size] in the metres of a step: on its lip, on its shelves, thicker where the water is far */
export function green(q, seed) {
  const { lip, wet, face } = shape(q), r = dice(seed + 5), L = [], n = round((q.w * q.drop) / 8 + q.w * 0.6); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * q.w * 0.8, edge = i < q.w * 0.6, a = r(), size = 0.9 + 2.6 * r() ** 2; // prettier-ignore
    if (max(wet(x), wet(x - size * 0.55), wet(x + size * 0.55)) > 0.05) continue;
    const h = lip(x), y = edge ? h - 0.1 : a * h * 0.94; // prettier-ignore
    // where the rock stands out more than above it a bush finds a hold
    if (!edge && face(x, min(h, y + 1.6)) > face(x, y) - 0.12) continue;
    L.push([x, y + size * 0.12, face(x, y) - (edge ? 0.5 : 0.12) * size, size * (edge ? 1.25 : 1)]);
  }
  return L;
}
