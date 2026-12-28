// Walls that lie in one another's plane: the shops of a block and the tower that stands flush over them, the two halves of a building drawn as two
// outlines. Their dots would be drawn now from this one, now from that one, and whole shop fronts flash as one drives past. Of every such pair one
// is said to stand before the other, for the picture's depth alone (WALL_VS in facade.js): nothing moves, and nothing costs.
const NEAR = 0.12, // metres: what lies no farther apart than this
  SAME = 0.03, // here one stands before the other all along, however little: so it was meant
  CELL = 8, // metres of the net they are looked up in
  MOST = 12;
export const RANK = 512; // so much is added to the corner (aG.x) for every wall that one stands behind
/** W: the arrays of js/hero/kit.js; walls: [first corner, points, blank], a lower and an upper corner for each point. How many had to give way */
export function* flush(W, walls) {
  const net = new Map(),
    pairs = [],
    P = W.p,
    rank = new Uint8Array(walls.length),
    top = [];
  let work = 0;
  for (let w = 0; w < walls.length; w++) {
    const [b, n] = walls[w];
    top[w] = -1e9;
    for (let i = 0; i < n - 1; i++) {
      const a = (b + i * 2) * 3,
        ax = P[a],
        az = P[a + 2],
        ex = P[a + 6] - ax,
        ez = P[a + 8] - az,
        L = Math.hypot(ex, ez),
        lo = Math.min(P[a + 1], P[a + 7]),
        hi = Math.max(P[a + 4], P[a + 10]);
      top[w] = Math.max(top[w], hi);
      if (L < 0.3 || hi - lo < 0.3) continue;
      // t runs along it, d out of it: the outside is on the right of its way (z points south)
      const q = { w, ax, az, tx: ex / L, tz: ez / L, L, lo, hi, seen: null },
        cells = new Set();
      for (let s = 0; ; s = Math.min(s + CELL / 2, L)) {
        cells.add(Math.round((ax + q.tx * s) / CELL) * 65536 + Math.round((az + q.tz * s) / CELL));
        if (s === L) break;
      }
      for (const c of cells)
        for (let k = 0; k < 9; k++) {
          const here = net.get(c + ((k % 3) - 1) * 65536 + ((k / 3) | 0) - 1);
          if (here)
            for (const o of here) {
              if (o.w === w || o.seen === q) continue;
              o.seen = q;
              if (o.tx * q.tx + o.tz * q.tz < 0.9995) continue;
              const s0 = (o.ax - ax) * q.tx + (o.az - az) * q.tz,
                from = Math.max(0, s0),
                to = Math.min(L, s0 + o.L);
              if (to - from < 0.2 || Math.min(hi, o.hi) - Math.max(lo, o.lo) < 0.2) continue;
              const d0 = -(o.ax - ax) * q.tz + (o.az - az) * q.tx, // how far o stands before q where it begins, and what is added a metre
                da = -o.tx * q.tz + o.tz * q.tx,
                d = d0 + da * (from - s0),
                e = d0 + da * (to - s0);
              if (d * e > 0 && Math.min(Math.abs(d), Math.abs(e)) > NEAR) continue;
              pairs.push([o.w, w, d > SAME && e > SAME ? 1 : d < -SAME && e < -SAME ? -1 : 0]);
            }
        }
      for (const c of cells) (net.get(c) || net.set(c, []).get(c)).push(q);
    }
    if ((work += n) > 400) ((work = 0), yield);
  }
  // before the other stands what is meant to; else what has windows; else the lower one, which is the shops; else the later
  const order = pairs.map(([a, b, front]) => {
    const u = walls[a][2],
      v = walls[b][2],
      first = front ? front > 0 : u !== v ? v : Math.abs(top[a] - top[b]) > 0.3 ? top[a] < top[b] : a > b;
    return first ? [a, b] : [b, a];
  });
  for (let k = 0, more = true; more && k < MOST; k++) {
    more = false;
    for (const [a, b] of order) if (rank[b] <= rank[a] && rank[a] < MOST) ((rank[b] = rank[a] + 1), (more = true));
  }
  yield;
  let n = 0;
  rank.forEach((r, w) => {
    if (!r) return;
    n++;
    for (let i = walls[w][0], to = i + walls[w][1] * 2; i < to; i++) W.g[i * 4] += r * RANK;
  });
  return n;
}
