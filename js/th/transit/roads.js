// Which roads run where a hollow would be dug under a bridge (streams() in index.js): they would dip into it. Runs in the worker and in Node.
import { mapTile } from '../../land/mapfiles.js';
const WEST = -25500,
  SOUTH = -30000,
  SIDE = 5000,
  CELL = SIDE / 4,
  FAR = 700, // so far a road may reach into the next tile
  VERGE = 1.4,
  SLOPE = 5; // so far beyond its edge the ground still leans towards a hollow
/** does a road come within `half` metres along and `wide` metres across of E, N, where the line runs towards u, v? */
export async function besetBy(E, N, u, v, half, wide) {
  const seen = new Set();
  for (const x of [-FAR, FAR])
    for (const y of [-FAR, FAR]) {
      const a = Math.floor((E + x - WEST) / SIDE),
        b = Math.floor((N + y - SOUTH) / SIDE),
        k = a + '_' + b;
      if (seen.has(k)) continue;
      seen.add(k);
      const T = await mapTile(a, b);
      if (T && crosses(T, E - WEST - a * SIDE, N - SOUTH - b * SIDE, u, v, half, wide)) return true;
    }
  return false;
}
function crosses(T, E, N, u, v, half, wide) {
  let road = 0,
    j = 0;
  for (let k = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * CELL - E,
      Y = ((k >> 2) + 0.5) * CELL - N;
    for (let i = 0; i < T.c[k][5]; i++, road++) {
      const n = T.rn[road],
        r = T.rw[road] / 20 + VERGE + SLOPE;
      // no railways (8 and more), nothing that lies on a bridge, in a tunnel or on heights of its own
      if (T.rc[road] < 8 && !(T.rf[road] & (4 | 16 | 32)))
        for (let q = j; q < j + n - 1; q++) {
          const [ax, ay, bx, by] = [X + T.rx[q] / 10, Y + T.ry[q] / 10, X + T.rx[q + 1] / 10, Y + T.ry[q + 1] / 10];
          if (enters(ax * u + ay * v, ax * v - ay * u, bx * u + by * v, bx * v - by * u, half + r, wide + r)) return true;
        }
      j += n;
    }
  }
  return false;
}
// does the piece from a to b touch the box of ±w, ±h?
function enters(ax, ay, bx, by, w, h) {
  let lo = 0,
    hi = 1;
  for (const [p, d, m] of [
    [ax, bx - ax, w],
    [ay, by - ay, h],
  ]) {
    // prettier-ignore
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(p) > m) return false;
      continue;
    }
    const s = (-m - p) / d,
      t = (m - p) / d;
    lo = Math.max(lo, Math.min(s, t));
    hi = Math.min(hi, Math.max(s, t));
  }
  return lo <= hi;
}
