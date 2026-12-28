// One square of 50 m of near houses, from the numbers of its cell to buffers. Plain numbers, no page: it runs in worker.js and in Node.
import { Mason } from './mason.js';
import { Survey } from './plot.js';
import { shops as sells } from './rules.js';
import { S2 } from './parts.js';
import shops from './shops.js';
import { opening } from '../../shade/opening.js';
import homes from './homes.js';
import halls from './halls.js';
export { Survey };
// env: share, the part of the shops that is open; lit, the part of the signs that burns; doors, how many roller doors stand open;
// late, the part of the karaoke bars that is open: none by day, nearly all in the evening, some after midnight. As in shopWall() in js/shade/low.js
const smooth = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
// shops: what opening() in js/shade/opening.js says of the three turns of trades and how calm the town is; without it one share for all
export const openAt = (night, litP, shops = opening(12, night, litP, 0)) => ({
  shops,
  lit: litP,
  late: smooth(0.3, 0.6, night) * (0.3 + 0.65 * smooth(0.25, 0.4, litP)),
  doors: 0.55 - 0.25 * night,
});
export function house(m, b, env, detail) {
  if (b.k === 0 || (b.k !== 7 && b.k !== 8 && sells(b.k, b.st))) return shops(m, b, env, detail);
  if (b.k === 1 || (b.k === 2 && b.st === S2.HOUSE)) return homes(m, b, env, detail);
  return halls(m, b, env, detail);
}
// all houses of square q; positions from the middle of the cell. Returns null where there are none
export const LAND = { n: 21, step: 5 }; // heights of the ground: rows and columns, metres between them; 25 m more than the square on each side
export const square0 = (q, S) => [(q % 25) * 50 - S / 2 - 25, S / 2 - (Math.floor(q / 25) + 1) * 50 - 25]; // where the first of them is; squares are counted from the south
const lies = (l, q, S) => {
  const [x0, z0] = square0(q, S),
    at = (i, j) => l[j * LAND.n + i],
    most = LAND.n - 1.001;
  return (x, z) => {
    const a = Math.max(0, Math.min(most, (x - x0) / LAND.step)),
      b = Math.max(0, Math.min(most, (z - z0) / LAND.step)),
      i = Math.floor(a),
      j = Math.floor(b),
      f = a - i,
      g = b - j;
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  };
};
// land: the heights round the square, or null where the ground is level (Bangkok) or nobody looks closely
export function build(survey, q, env, detail, land = null) {
  const list = survey.houses(q);
  if (!list.length) return null;
  const m = new Mason(16384);
  m.land = land && lies(land, q, survey.S);
  for (const b of list) {
    m.at(0, 0, 0, 0);
    m.sky = 1;
    house(m, b, env, detail);
  }
  const [boxes, outlines] = survey.at.get(q);
  return Object.assign(m.done(), { count: list.length, boxes, rings: outlines.map((o) => o.ring[0]) });
}
