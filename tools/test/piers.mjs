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
  const under = line([[0, 0], [340, 0]], 8, 3), Q = legs(piers(deck, [deck, under])); // prettier-ignore
  assert.equal(Q.length, 20, 'two legs over a street along it');
  assert(Q.every((p) => room(p, under) > 0.2));
  const twin = line([[0, 11], [340, 11]], 10, 0, 12); // prettier-ignore
  assert.equal(legs(piers(deck, [deck, twin])).length, 10, 'a deck of the same height is not in the way');
}
let [decks, all, bad, was, metres, bare, ms] = [0, 0, 0, 0, 0, 0, 0];
for (const id of process.argv[2] ? process.argv.slice(2) : ['4_5', '5_5', '5_6', '6_6', '5_7'])
  for (const [, D] of await tile(id)) {
    const lines = [...(D.cars || []), ...(D.lanes || [])];
    for (const L of lines) {
      if (!L.h) continue;
      const t = performance.now(),
        mine = legs(L.piers || new Float32Array(0));
      const old = legs(piers(L, []));
      ms += performance.now() - t;
      const low = lines.filter((M) => M !== L && M.c < 5);
      decks++;
      all += mine.length;
      for (const p of mine) if (low.some((M) => room(p, M) < 0)) bad++;
      for (const p of old) if (low.some((M) => room(p, M) < 0)) was++;
      metres += old.length * (L.c >= 8 ? 28 : 34);
      if (old.length > 3 && !mine.length) bare++;
    }
  }
console.log(
  `${decks} bridges, ${(metres / 1000).toFixed(0)} km: ${all} legs, ${bad} on a street (one every so many metres: ${was}); ${bare} bridges with none`,
);
assert(bad < 0.004 * all + 2, 'piers on streets');
console.log('piers ok');
