// Rings of squares round the eye, for all that is set out on the ground by the graphics card: plants, stones, distant woods.
import { WEST, SOUTH } from './height.js';
import { O } from './frame.js';
/**
 * Every square with side s (metres, counted from the corner of land tile 0, 0) that touches the ring from `from` to `to` metres round the eye
 * and may be seen, the nearest first. room(i, j, E, N): [lowest, highest, how far things reach out of the square (else 2)] there, or null to leave it out. -> [distance, x, z, i, j]
 */
export function ring(eye, high, s, from, to, sees, room) {
  const list = [];
  if (high > to) return list;
  const eE = eye.x + O.x,
    eN = -(eye.z + O.z),
    out = Math.sqrt(to * to - high * high);
  for (let j = Math.floor((eN - out - SOUTH) / s); j <= (eN + out - SOUTH) / s; j++)
    for (let i = Math.floor((eE - out - WEST) / s); i <= (eE + out - WEST) / s; i++) {
      const E = WEST + i * s,
        N = SOUTH + j * s,
        a = Math.max(E - eE, 0, eE - E - s),
        b = Math.max(N - eN, 0, eN - N - s),
        d = Math.sqrt(a * a + b * b + high * high);
      if (d > to) continue;
      const p = Math.max(eE - E, E + s - eE),
        q = Math.max(eN - N, N + s - eN);
      if (from > 0 && p * p + q * q + high * high < from * from) continue;
      const x = E - O.x,
        z = -N - O.z;
      // beside or behind the picture however high the ground is there: most are, and need not be asked about
      if (!sees(x - 2, -1e4, z - s - 2, x + s + 2, 1e4, z + 2)) continue;
      const y = room(i, j, E, N);
      if (!y) continue;
      const o = y[2] ?? 2;
      if (sees(x - o, y[0], z - s - o, x + s + o, y[1], z + o)) list.push([d, x, z, i, j]);
    }
  return list.sort((a, b) => a[0] - b[0]);
}
