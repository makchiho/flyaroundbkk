// Where the houses of the street stand: for the street itself and for its market at the weekend (../kad-kong-ta-street).
import { hash } from '../../land/noise.js';
import { placer, ruler } from '../chiang-khan/plan.js';
import { KINDS } from './house.js';
export { placer, ruler };
// from the open map: the middle of the street with the places where other streets meet it, [x, half its width, side (-1, 1 or 0 both)]
export const STREET = [[-154.7, -0.7], [-124.7, 0.5], [-29.8, 1.2], [29, -2.1], [132.1, -0.8]]; // prettier-ignore
export const CROSS = [[-124.7, 3, 1], [-30, 2.9, 0], [25.5, 3, -1], [29.2, 3.3, 1], [123.2, 2.6, -1], [130, 4, 0]]; // prettier-ignore
export const FRONT = 4.9; // from the middle of the street to the houses
// [side, from x, to x, kinds in their order]
const ROWS = [
  [-1, -121, -33.6, [1, 0, 3, 3, 2, 5, 6, 4, 7]],
  [-1, -26.4, 21.6, [5, 2, 0, 3, 8]],
  [-1, 29.4, 119.6, [0, 3, 1, 4, 7, 2, 3, 5, 0]],
  [1, -120.4, -33.4, [2, 4, 5, 6, 0, 3, 8, 1, 3]],
  [1, -26.6, 25.2, [0, 1, 7, 4, 3, 3]],
  [1, 33.2, 124, [5, 0, 2, 3, 1, 6, 4, 3, 7, 0]],
];
const TONES = [0x8a5f3c, 0x9a7450, 0x75523a, 0xa08a6c, 0x7d6248, 0x93683f];
export function lay(here, R) {
  const rows = KINDS.map(() => []), lots = [], s0 = (x) => { let s = 0; while (R.at(s)[0] < x) s += 0.25; return s; }; // prettier-ignore
  for (const [side, x0, x1, list] of ROWS) {
    const a = s0(x0), b = s0(x1); // prettier-ignore
    // as many of the list as there is room for, then all stretched a little to fill it
    const take = [];
    let sum = 0; // prettier-ignore
    for (const k of list) { const w = KINDS[k].w + 0.12; if (sum + w > (b - a) * 1.05) continue; (take.push(k), (sum += w)); } // prettier-ignore
    const f = Math.min(1.1, (b - a) / sum), rest = (b - a - sum * f) / take.length; // prettier-ignore
    let s = a;
    take.forEach((k, j) => {
      const w = KINDS[k].w * f, m = s + w / 2, i = lots.length, back = KINDS[k].kind === 'villa' ? 4.6 : 0.3 * hash(i, 11); // prettier-ignore
      const off = FRONT + back, [x, y, z, turn] = here(m, side * off, side < 0 ? 0 : 180); // prettier-ignore
      rows[k].push([x, y + 0.02, z, turn, [f * 0.995, 0.96 + 0.1 * hash(i, 17), 0.94 + 0.1 * hash(i, 23)], TONES[Math.floor(hash(i, 29) * TONES.length)], 0.5 * hash(i, 31)]); // prettier-ignore
      lots.push({ i, j, s: m, side, k, w, off, x, z, turn });
      s += w + 0.12 * f + rest;
    });
  }
  return { rows, lots };
}
