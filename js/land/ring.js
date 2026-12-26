// Rings of squares round the eye, for all that is set out on the ground by the graphics card: plants, stones, distant woods.
import { WEST, SOUTH } from './height.js';
import { O } from './frame.js';
/**
 * Every square with side s (metres, counted from the corner of land tile 0, 0) that touches the ring from `from` to `to` metres round the eye
 * and may be seen, the nearest first. room(i, j, E, N): [lowest, highest] ground there, or null to leave it out. -> [distance, x, z, i, j]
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
        d = Math.hypot(Math.max(E - eE, 0, eE - E - s), Math.max(N - eN, 0, eN - N - s), high);
      if (d > to) continue;
      if (Math.hypot(Math.max(eE - E, E + s - eE), Math.max(eN - N, N + s - eN), high) < from) continue;
      const y = room(i, j, E, N);
      if (!y) continue;
      const x = E - O.x,
        z = -N - O.z;
      if (sees(x - 2, y[0], z - s - 2, x + s + 2, y[1], z + 2)) list.push([d, x, z, i, j]);
    }
  return list.sort((a, b) => a[0] - b[0]);
}
