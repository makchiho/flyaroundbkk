// The roofs of a place that rain is heard on, read off its models: sheets of iron, and tiles. js/mod/sound.js wants them as rectangles, as
// P.roof() gives them by hand; where a place has said one itself, nothing is added. Pure sums, worked out by the smith.
import { M } from './mats.js';
import { TEMPLE_ROOFS } from './roofs.js';
const { floor, min, max, hypot, abs, cos, sin, PI } = Math,
  CELL = 3, // metres
  HIGH = 2, // over the ground, or it is a lid
  LEAST = 3, // squares
  MOST = 60; // rectangles
const OF = new Map([[M.iron, 'tin'], ...['tile', 'scale', 'pantile', 'shingle', ...TEMPLE_ROOFS.map((r) => r.name)].filter((k) => k in M).map((k) => [M[k], 'tile'])]); // prettier-ignore
/** notes the roofs of a shape on a net of squares; at(p): from its own metres to those of the place */
export function note(N, g, ground, at = (p) => p) {
  const { P, I } = g;
  for (let i = 0; i < g.i; i += 3) {
    const of = OF.get(g.C[I[i] * 4 + 3]);
    if (!of) continue;
    const [a, b, c] = [0, 1, 2].map((k) => at([P[I[i + k] * 3], P[I[i + k] * 3 + 1], P[I[i + k] * 3 + 2]])),
      ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ny = uz * vx - ux * vz; // prettier-ignore
    if (ny < 0.3 * hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx) || ny < 0.02) continue;
    // every square with its middle over the face, seen from above
    const y = min(a[1], b[1], c[1]), x1 = floor(max(a[0], b[0], c[0]) / CELL - 0.5), z1 = floor(max(a[2], b[2], c[2]) / CELL - 0.5); // prettier-ignore
    for (let q = floor(min(a[0], b[0], c[0]) / CELL + 0.5); q <= x1; q++)
      for (let r = floor(min(a[2], b[2], c[2]) / CELL + 0.5); r <= z1; r++) {
        const x = (q + 0.5) * CELL - a[0], z = (r + 0.5) * CELL - a[2], s = (vx * z - vz * x) / ny, t = (uz * x - ux * z) / ny; // prettier-ignore
        // (shares of the two sides; ny is the area seen from above, twice)
        if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
        const k = q * 65536 + r, was = N.get(k); // prettier-ignore
        if (y < ground((q + 0.5) * CELL, (r + 0.5) * CELL) + HIGH) continue;
        if (!was || y < was.y) N.set(k, { q, r, y, of });
      }
  }
  return N;
}
/** -> [[x, z, turn, w, l, y, of], ...] as P.roof() takes them, the largest first. said: those given by hand */
export function roofsOf(N, said = []) {
  const mine = ({ q, r }) =>
    said.every(([x, z, t = 0, w, l]) => {
      const a = (t * PI) / 180, dx = (q + 0.5) * CELL - x, dz = (r + 0.5) * CELL - z; // prettier-ignore
      return abs(dx * cos(a) - dz * sin(a)) > w / 2 + CELL || abs(dx * sin(a) + dz * cos(a)) > l / 2 + CELL;
    });
  for (const [k, s] of N) if (!mine(s)) N.delete(k);
  const out = [], like = (o, k) => ((p) => p && p.of === o.of && abs(p.y - o.y) < 3)(N.get(k)); // prettier-ignore
  for (const o of [...N.values()].sort((a, b) => a.q - b.q || a.r - b.r)) {
    if (!N.has(o.q * 65536 + o.r)) continue;
    let l = 1, w = 1; // prettier-ignore
    while (like(o, o.q * 65536 + o.r + l)) l++;
    const row = (q) => Array.from({ length: l }, (_, i) => q * 65536 + o.r + i);
    while (row(o.q + w).every((k) => like(o, k))) w++;
    let y = o.y;
    for (let q = 0; q < w; q++) for (const k of row(o.q + q)) ((y = min(y, N.get(k).y)), N.delete(k)); // prettier-ignore
    if (w * l >= LEAST) out.push([(o.q + w / 2) * CELL, (o.r + l / 2) * CELL, 0, w * CELL, l * CELL, y, o.of]);
  }
  return out.sort((a, b) => b[3] * b[4] - a[3] * a[4]).slice(0, MOST);
}
