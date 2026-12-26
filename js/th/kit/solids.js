// What you stand on and bump into, read off a modelled shape: walls from upright faces, floors from level ones, posts from thin things.
// Pure sums, so that it can be tested in Node. -> { walls, posts, floors, kinds, box } as js/play/solid.js takes them, metres of the place
import { M } from './mats.js';
const SOFT = new Set([M.leaf, M.cloth, M.water, M.lamp, M.neon, M.rope, M.thatch]);
const kindOf = (m) => (m === M.teak || m === M.bamboo || m === M.carving || m === M.lattice ? 1 : m === M.iron || m === M.steel || m === M.metal ? 2 : m === M.lawn || m === M.mud ? 3 : m === M.sand || m === M.gravel ? 4 : 0); // prettier-ignore
// low: walls that end below this height over their foot are steps, not walls; high: what hangs higher than this over the ground is out of reach
export function solids(g, { reach = 1e9, least = 0.5 } = {}) {
  const P = g.P, I = g.I, soft = g.soft, W = new Map(), F = [], K = []; // prettier-ignore
  let S = 0;
  const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < g.i; i += 3) {
    while (soft[S] && soft[S][1] <= i) S++;
    if (soft[S] && soft[S][0] <= i) continue;
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, mat = g.C[I[i] * 4 + 3]; // prettier-ignore
    if (SOFT.has(mat)) continue;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2],
      nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); // prettier-ignore
    if (l < 2e-3) continue; // smaller than a hand
    const lo = Math.min(P[a + 1], P[b + 1], P[c + 1]), hi = Math.max(P[a + 1], P[b + 1], P[c + 1]); // prettier-ignore
    if (lo > reach) continue;
    if (ny / l > 0.6) {
      if (l < 0.02) continue;
      F.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]);
      K.push(kindOf(mat));
    } else if (Math.abs(ny) / l < 0.75) {
      // an upright face is a line on the plan: the two corners furthest apart. Both halves of a rectangle give the same one
      const q = [a, b, c];
      let best = 0, e = a, f = b; // prettier-ignore
      for (const [m, n] of [
        [0, 1],
        [1, 2],
        [0, 2],
      ]) {
        const d = Math.hypot(P[q[m]] - P[q[n]], P[q[m] + 2] - P[q[n] + 2]);
        if (d > best) [best, e, f] = [d, q[m], q[n]];
      }
      if (best < 0.05) continue;
      const r = (x) => Math.round(x * 20),
        A = [r(P[e]), r(P[e + 2])],
        B = [r(P[f]), r(P[f + 2])],
        key = A[0] < B[0] || (A[0] === B[0] && A[1] < B[1]) ? [...A, ...B].join() : [...B, ...A].join(),
        w = W.get(key);
      if (w) {
        // the same line at another height joins on if there is no gap one could walk through
        const s = w.find((s) => lo < s[1] + 0.6 && hi > s[0] - 0.6);
        if (s) ((s[0] = Math.min(s[0], lo)), (s[1] = Math.max(s[1], hi)));
        else w.push([lo, hi]);
      } else W.set(key, [[lo, hi]]);
    } else continue;
    for (const p of [a, b, c])
      for (let k = 0; k < 3; k++) {
        box[k] = Math.min(box[k], P[p + k]);
        box[k + 3] = Math.max(box[k + 3], P[p + k]);
      }
  }
  const walls = [];
  for (const [k, L] of W) {
    const q = k.split(',').map((x) => x / 20);
    if (q[0] === q[2] && q[1] === q[3]) continue;
    for (const [lo, hi] of L) if (hi - lo > least) walls.push(...q, lo, hi);
  }
  return {
    walls: new Float32Array(walls),
    posts: new Float32Array(0),
    floors: new Float32Array(F),
    kinds: new Uint8Array(K),
    box,
  };
}
