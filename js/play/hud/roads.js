// The roads of a map tile (pipeline/FORMAT.md) as plain lines in country metres: for the map on the screen, and for finding the way where
// there is no ready-made network yet. Runs in workers and in Node.
import { Net } from '../route.js';
export const TILE = 5000,
  WEST = -25500,
  SOUTH = -30000;
export const tileOf = (E, N) => [Math.floor((E - WEST) / TILE), Math.floor((N - SOUTH) / TILE)];
/** T: what table() gives for a tile, a and b: its place in the grid -> [{ x, y, h, c, f, w, n }]: w in metres, h in metres or null, n: [English, Thai, number] */
export function linesOf(T, a, b) {
  const L = [];
  let r = 0,
    p = 0,
    q = 0;
  for (let i = 0; i < T.c.length; i++) {
    const mx = WEST + TILE * a + ((i % 4) + 0.5) * 1250,
      my = SOUTH + TILE * b + ((i >> 2) + 0.5) * 1250;
    for (let k = 0; k < T.c[i][5]; k++, r++) {
      const n = T.rn[r],
        x = new Float32Array(n),
        y = new Float32Array(n),
        up = T.rf[r] & 4;
      let h = up ? new Float32Array(n) : null;
      for (let j = 0; j < n; j++, p++) {
        x[j] = mx + T.rx[p] / 10;
        y[j] = my + T.ry[p] / 10;
        if (up) h[j] = T.rh[q++] / 4;
      }
      L.push({ x, y, h, c: T.rc[r], f: T.rf[r], w: T.rw[r] / 10, n: T.names?.[T.rq?.[r] - 1] || null });
    }
  }
  return L;
}
/** major.png: the main roads and railways of Bangkok, the same way */
export function mainLines(T) {
  const L = [];
  for (let i = 0, v = 0; i < T.n.length; v += T.n[i++]) {
    const n = T.n[i],
      h = T.h.subarray(v, v + n);
    L.push({ x: T.x.subarray(v, v + n), y: T.y.subarray(v, v + n), h: h.some((a) => a) ? Float32Array.from(h, (a) => a / 4) : null, c: T.c[i], f: T.f[i], w: T.w[i] / 10 }); // prettier-ignore
  }
  return L;
}
export const netOf = (lines) => Net.fromLines(lines);
