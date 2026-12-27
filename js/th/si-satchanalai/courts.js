// Halls as laterite leaves them: a floor of bricks on a low base, rows of columns, flights of steps between low walls. Also for Kamphaeng Phet.
import { dice } from '../kit/ruins.js';
import * as S from '../sukhothai-mahathat/forms.js';
import * as G from './guard.js';
const { PI } = Math;
const FLOOR = ['bricks', 0x7c6150, { age: 0.9 }];
/** the floor of a hall with its columns: two rows of tall ones, two of low; rows go to the sets given */
export function columns(rows, { x, z, l, y, n, a, b, seed, k = 1 }) {
  const r = dice(seed);
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const q = z - l / 2 + ((i + 0.5) * l) / n;
      (r() < 0.8 ? rows.tall : rows.low).push([x + s * a, y, q, r() * 360, [k, k * (0.75 + 0.3 * r()), k]]);
      if (b) (r() < 0.6 ? rows.mid : rows.low).push([x + s * b, y, q, r() * 360, [k, k * (0.6 + 0.4 * r()), k]]);
    }
}
/** a flight down to the land between two low walls of laterite */
export function stairs(P, g, x, z, w, y, turn = 0, o = {}) {
  const c = 0.55, l = P.steps(g, { x, z, turn, w, y, mat: 'laterite', colour: G.LATERITE, cheeks: 0, ink: { q: 0.3, age: 0.85 }, ...o }), a = (turn * PI) / 180, low = P.ground(x + Math.sin(a) * l, z + Math.cos(a) * l); // prettier-ignore
  g.push().move(x, 0, z).turn(turn);
  G.stone(g, 0.5);
  for (const s of [-1, 1]) g.at((s * (w + c)) / 2, 0, 0, -90, 1, (g) => g.plate([[-0.1, low - 0.5], [l + 0.35, low - 0.5], [l + 0.35, low + 0.4], [l - 0.1, low + 0.45], [0.35, y + 0.3], [-0.1, y + 0.3]], 0, c)); // prettier-ignore
  return g.pop();
}
export const floor = (P, g, x, z, w, l, y, h, o = {}) => g.at(x, y, z, 0, 1, (g) => S.base(g, w, l, h, { steps: 2, mat: 'laterite', plaster: 0, grass: 0.5, floor: FLOOR, ...o })); // prettier-ignore
