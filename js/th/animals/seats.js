// Which nest of a place everybody of a troop has at which hour. Nests with hours (from, to) come and go: whoever loses its nest gets another,
// all others stay. They do not all set out at once but one after the other within half an hour. Settled by numbers alone, the same for everybody.
import { dice } from '../../play/online/clock.js';
const { floor, max } = Math;
export const SPREAD = 0.5; // hours from the first to the last
const open = (G, h) => {
  const { from = 0, to = 24 } = G[0];
  return from <= to ? h >= from && h < to : h >= from || h < to;
};
/** nests: [[seat, ...], ...], the seats carry nest, from, to; grown: how many have a nest of their own; the answer: table(who, hour) -> [nest, seat] */
export function seating(nests, grown, seed) {
  const cuts = [...new Set(nests.flatMap(([q]) => (q.from === undefined && q.to === undefined ? [] : [q.from ?? 0, q.to ?? 24])))]
      .map((q) => q % 24)
      .sort((a, b) => a - b),
    n = max(1, cuts.length),
    plans = [];
  let was = null;
  // twice round the day, so that the first hours follow from the last ones
  for (let turn = 0; turn < 2 * n; turn++) {
    const at = cuts.length ? cuts[turn % n] + 1e-4 : 12,
      free = nests.map((G) => (open(G, at) ? G.map((_, i) => i) : [])),
      now = Array(grown).fill(null);
    if (was)
      was.forEach((q, m) => {
        const i = free[q[0]].indexOf(q[1]);
        if (i >= 0) (free[q[0]].splice(i, 1), (now[m] = q));
      });
    for (let m = 0; m < grown; m++) {
      if (now[m]) continue;
      // the emptiest nest that suits it; one that hangs apart, a wire, only at the very first or when all others are full
      let best = null;
      nests.forEach((G, g) => {
        if (!open(G, at)) return;
        const left = free[g].length,
          k = (left ? 1 : -9) + (0.8 * left) / G.length + 0.7 * dice(seed, m, g, 24) - (G[0].apart ? (was ? 3 : 0.75) : 0);
        if (!best || k > best[0]) best = [k, g];
      });
      if (!best) now[m] = was?.[m] ?? [0, m % nests[0].length];
      else {
        const g = best[1],
          L = free[g];
        now[m] = [g, L.length ? L.splice(floor(dice(seed, m, g, 25) * L.length), 1)[0] : m % nests[g].length];
      }
    }
    plans[turn % n] = was = now;
  }
  const late = Array.from({ length: grown }, (_, m) => [dice(seed, m, 26), m]).sort((a, b) => a[0] - b[0]),
    rank = [];
  late.forEach(([, m], i) => (rank[m] = (SPREAD * (i + 0.5)) / grown));
  return (m, hour) => {
    if (!cuts.length) return plans[0][m];
    const h = (hour - rank[m] + 24) % 24;
    let k = n - 1;
    for (let i = 0; i < n; i++) if (h >= cuts[i]) k = i;
    return plans[k][m];
  };
}
