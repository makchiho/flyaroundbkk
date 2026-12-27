// Which squares of near houses are built in full: the nearest first, until all squares together would have more triangles than PLENTY.
// Only the rows of old Bangkok ever come to that. list: [{ d: metres from the eye, c1: triangles of the plain square, c2: of the full one
// (0 as long as it has not been built), has: 2 if it is the full one now }] -> sets want to 2, 1 or, far out where the painted houses must do, 0
export const PLENTY = 470000,
  ALWAYS = 8, // metres: what one stands before is full whatever it costs
  OUTER = 60; // ... and pays with plain squares further away than this
const TIMES = 4.5; // a full square against a plain one, as long as only one of them is known
export function share(list, fine) {
  let sum = 0;
  for (const s of list) {
    s.plain = s.c1 || s.c2 / TIMES;
    sum += s.plain;
  }
  const near = list.filter((s) => (s.want = s.d < fine || (s.has === 2 && s.d < fine * 1.35) ? 2 : 1) > 1);
  // one that is full stays so rather than another that is a few metres nearer
  near.sort((a, b) => a.d - (a.has === 2 ? 6 : 0) - b.d + (b.has === 2 ? 6 : 0));
  let over = false;
  for (const s of near) {
    const more = (s.c2 || s.c1 * TIMES) - s.plain;
    over ||= sum + more > PLENTY;
    if (over && s.d > ALWAYS) s.want = 1;
    else sum += more;
  }
  if (sum > PLENTY)
    for (const s of list.filter((s) => s.want < 2 && s.d > OUTER).sort((a, b) => b.d - a.d)) {
      if (sum <= PLENTY) break;
      s.want = 0;
      sum -= s.plain;
    }
  return list;
}
