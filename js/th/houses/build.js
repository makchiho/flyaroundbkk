// One square of 50 m of near houses, from the numbers of its cell to buffers. Plain numbers, no page: it runs in worker.js and in Node.
import { Mason } from './mason.js';
import { Survey } from './plot.js';
import { shops as sells } from './rules.js';
import { S2 } from './parts.js';
import shops from './shops.js';
import homes from './homes.js';
import halls from './halls.js';
export { Survey };
// env: share, the part of the shops that is open; lit, the part of the signs that burns; doors, how many roller doors stand open
export const openAt = (night, litP) => ({
  share: 0.7 + (0.22 + 0.6 * litP - 0.7) * night,
  lit: litP,
  doors: 0.55 - 0.25 * night,
});
export function house(m, b, env, detail) {
  if (b.k === 0 || (b.k !== 7 && b.k !== 8 && sells(b.k, b.st))) return shops(m, b, env, detail);
  if (b.k === 1 || (b.k === 2 && b.st === S2.HOUSE)) return homes(m, b, env, detail);
  return halls(m, b, env, detail);
}
// all houses of square q; positions from the middle of the cell. Returns null where there are none
export function build(survey, q, env, detail) {
  const list = survey.houses(q);
  if (!list.length) return null;
  const m = new Mason(16384);
  for (const b of list) {
    m.at(0, 0, 0, 0);
    m.sky = 1;
    house(m, b, env, detail);
  }
  const [boxes, outlines] = survey.at.get(q);
  return Object.assign(m.done(), { count: list.length, boxes, rings: outlines.map((o) => o.ring[0]) });
}
