// node tools/test/piers.mjs [tile ...]: the piers of elevated roads and railways stand beside the streets, not on them (js/piers.js)
import assert from 'node:assert/strict';
import { tile } from './city.mjs';
import { piers, PART } from '../../js/piers.js';
const line = (pts, w, c, h = 0) => ({ x: pts.map((p) => p[0]), y: pts.map((p) => p[1]), h: h ? pts.map(() => h) : null, w, c, f: 0 }), // prettier-ignore
  parts = (P) =>
    Array.from({ length: P.length / PART }, (_, k) => [...P.subarray(k * PART, k * PART + PART)]).filter((p) => !p[7]);
/** metres from a leg to the asphalt of a line below it, negative on it */
const room = (p, M) => {
  let best = 1e9;
  for (let i = 1; i < M.x.length; i++) {
    const [dx, dy] = [M.x[i] - M.x[i - 1], M.y[i] - M.y[i - 1]],
      t = Math.max(0, Math.min(1, ((p[0] - M.x[i - 1]) * dx + (p[1] - M.y[i - 1]) * dy) / (dx * dx + dy * dy || 1))),
      h = M.h ? M.h[i - 1] + (M.h[i] - M.h[i - 1]) * t : 0;
    if (h < p[6] - 2) best = Math.min(best, Math.hypot(M.x[i - 1] + dx * t - p[0], M.y[i - 1] + dy * t - p[1]) - M.w / 2);
  }
  return best;
};
/** does a crosshead reach into the room of whoever drives on a line beside or below the deck */
const cuts = (p, M) => {
  for (let k = -1; k <= 1; k += 0.25)
    for (let i = 1; i < M.x.length; i++) {
      const [x, y] = [p[0] + Math.cos(p[2]) * p[3] * k, p[1] - Math.sin(p[2]) * p[3] * k],
        [dx, dy] = [M.x[i] - M.x[i - 1], M.y[i] - M.y[i - 1]],
        t = Math.max(0, Math.min(1, ((x - M.x[i - 1]) * dx + (y - M.y[i - 1]) * dy) / (dx * dx + dy * dy || 1))),
        h = M.h ? M.h[i - 1] + (M.h[i] - M.h[i - 1]) * t : 0;
      if (h > p[5] - 2 && h < p[6] - 0.3 && Math.hypot(M.x[i - 1] + dx * t - x, M.y[i - 1] + dy * t - y) < M.w / 2 - 0.3)
        return true;
    }
  return false;
};
const legs = (P) => parts(P).filter((p) => p[5] < 1);
{
  const deck = line([[0, 0], [340, 0]], 10, 0, 12); // prettier-ignore
  assert.equal(legs(piers(deck, [deck])).length, 10, 'one every 34 m');
  const over = line([[51, -100], [51, 100]], 12, 2); // prettier-ignore
  const P = legs(piers(deck, [deck, over]));
  assert.equal(P.length, 10);
  assert(
    P.every((p) => room(p, over) > 0.3),
    'moved out of the street',
  );
  const lane = line([[0, 0], [340, 0]], 8, 3), one = legs(piers(deck, [deck, lane])); // prettier-ignore
  assert.equal(one.length, 10, 'one leg beside a narrow street along it, with an arm');
  assert(one.every((p) => room(p, lane) > 0.2));
  const wide = line([[0, 0], [340, 0]], 18, 3), two = legs(piers(deck, [deck, wide])); // prettier-ignore
  assert.equal(two.length, 20, 'two legs over a wide one');
  assert(two.every((p) => room(p, wide) > 0.2));
  const twin = line([[0, 11], [340, 11]], 10, 0, 12); // prettier-ignore
  assert.equal(legs(piers(deck, [deck, twin])).length, 10, 'a deck of the same height is not in the way');
}
// Bangkok: every leg of five tiles against every street of these tiles, whichever cell a line is kept in
const S = 1250,
  G = 60,
  grid = new Map(),
  key = (x, y) => Math.floor(x / G) * 1e5 + Math.floor(y / G),
  legsAll = [],
  heads = [],
  was = [],
  shift = (L, x, y) => ({ ...L, x: Array.from(L.x, (v) => v + x), y: Array.from(L.y, (v) => v + y) });
let [decks, bare] = [0, 0];
for (const id of process.argv[2] ? process.argv.slice(2) : ['4_5', '5_5', '5_6', '6_6', '5_7'])
  for (const [c, D] of await tile(id)) {
    const [x, y] = [(c.cx + 0.5) * S, (c.cy + 0.5) * S],
      move = (P) => legs(P).map((p) => [p[0] + x, p[1] + y, ...p.slice(2)]);
    for (const l of [...(D.cars || []), ...(D.lanes || [])]) {
      if (l.c < 5) {
        const M = shift(l, x, y);
        for (let i = 1; i < M.x.length; i++) {
          const one = { ...M, x: [M.x[i - 1], M.x[i]], y: [M.y[i - 1], M.y[i]], h: M.h && [M.h[i - 1], M.h[i]] };
          for (let u = Math.floor((Math.min(...one.x) - 12) / G); u <= (Math.max(...one.x) + 12) / G; u++)
            for (let v = Math.floor((Math.min(...one.y) - 12) / G); v <= (Math.max(...one.y) + 12) / G; v++) {
              const k = u * 1e5 + v;
              grid.get(k)?.push(one) ?? grid.set(k, [one]);
            }
        }
      }
      if (!l.h) continue;
      decks++;
      const mine = move(l.piers || new Float32Array(0)).map((p) => [...p, l.c >= 8]),
        old = move(piers(l, []));
      legsAll.push(...mine);
      for (let k = 0; k < (l.piers?.length || 0); k += PART) if (l.piers[k + 7] && l.piers[k + 7] !== 3) heads.push([l.piers[k] + x, l.piers[k + 1] + y, ...l.piers.subarray(k + 2, k + PART)]); // prettier-ignore
      was.push(...old);
      if (old.length > 3 && !mine.length) bare++;
    }
    for (const h of D.halls || []) legsAll.push(...move(h.piers || []).map((p) => [...p, false]));
  }
// a slim column in a narrow median may take a hand's breadth of the lane beside it, no more
const on = (l) => l.filter((p) => grid.get(key(p[0], p[1]))?.some((M) => room(p, M) < Math.min(p[3], p[4]) - 0.42)),
  bad = on(legsAll);
console.log(
  `${decks} bridges: ${legsAll.length} legs, ${bad.length} on a street (one every so many metres: ${on(was).length}); ${bare} bridges with none`,
);
if (bad.length)
  console.log(
    bad
      .slice(0, 8)
      .map((p) => [p[0] - 25500, p[1] - 30000].map(Math.round).join())
      .join('  '),
  );
assert(bad.length < 0.001 * legsAll.length, 'piers on streets');
const through = heads.filter((p) => grid.get(key(p[0], p[1]))?.some((M) => cuts(p, M)));
console.log(`${heads.length} crossheads, ${through.length} through a road beside the deck`, through.slice(0, 6).map((p) => [p[0] - 25500, p[1] - 30000].map(Math.round).join()).join('  ')); // prettier-ignore
assert(through.length < 0.002 * heads.length, 'crossheads through slip roads');
// how they stand: rail and road apart, piers and not legs
for (const [name, rail] of [
  ['rail', true],
  ['road', false],
]) {
  const l = legsAll.filter((p) => p[9] === rail),
    of = (f) => l.filter(f).length,
    frames = of((p) => p[8] % 4 === 2) / 2,
    single = of((p) => p[8] === 0),
    arm = of((p) => p[8] % 4 === 1),
    shared = of((p) => p[8] > 3 && p[8] % 4 < 2),
    all = l.length - frames;
  console.log(`${name}: ${all} piers, ${single} in the middle, ${arm} beside it with an arm, ${shared} of all single ones shared by tracks side by side, ${frames} on two legs (${((100 * frames) / all).toFixed(1)} %)`); // prettier-ignore
  if (rail) assert(frames < 0.1 * all, 'gates under the railway');
}
console.log('piers ok');
