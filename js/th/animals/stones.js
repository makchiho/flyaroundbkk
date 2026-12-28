// What settles on blocks that lie in the sea: soft corals, fans, sponges and crusts on the shaded sides and at the feet, the tops half bare.
// A place says which blocks: overgrow(P, [[x, y, z, turn, [a, b, c], reach], ...], { free: [[x, z, r], ...] }), a row as for P.copies() and the
// block's shape; free: where one swims through and only crusts grow. build() runs in a worker: the growth comes to the page as a point of the
// place (index.js). No three.js, so that tools/test/animals.mjs can plant some.
import { dice } from '../../play/online/clock.js';
const { sin, cos, hypot, atan2, asin, floor, round, min, max, PI } = Math;
const beds = new Map(); // place -> [coral, ...] as plant() in garden.js makes them
let told = null;
export const tell = (f) => (told = f); // who has to look again when a place has said something: reef.js
const SHADE = [[0.46, 7], [0.68, 8], [0.75, 3], [0.82, 5], [0.97, 0], [1, 1]], // up to this share, kind; see the shader in reef.js
  LIGHT = [[0.4, 0], [0.75, 8], [0.9, 6], [1, 1]]; // prettier-ignore
const SIZE = [0.62, 0.4, 0.6, 0.42, 0.42, 0.8, 0.42, 0.42, 0.34];
// it stands in clumps of a metre or so, with bare stone between them: 0 to 1
const clump = (x, y, z) => {
  const q = sin(1.9 * x + 1.3 * sin(2.3 * z)) * cos(2.1 * z - 1.1 * y) + 0.6 * sin(2.7 * y + 1.4 * x);
  return min(1, max(0.04, 0.5 + 1.1 * q));
};
export function overgrow(P, blocks, { free = [], seed = 1 } = {}) {
  const out = [];
  // inside another block?
  const within = (x, y, z, but) =>
    blocks.some(([X, Y, Z, turn, [a, b, c], reach], k) => {
      if (k === but || hypot(x - X, z - Z) > 1.3 * max(a, c)) return false;
      const t = (turn * PI) / 180,
        u = ((x - X) * cos(t) - (z - Z) * sin(t)) / a,
        w = ((x - X) * sin(t) + (z - Z) * cos(t)) / c,
        v = (y - Y) / b,
        l = hypot(u, v, w) || 1e-6;
      return l < reach([u / l, v / l, w / l]);
    });
  blocks.forEach(([X, Y, Z, turn, [a, b, c], reach], k) => {
    const t = (turn * PI) / 180,
      many = round(1.5 * PI * (a + c) * b * 5);
    for (let n = 0; n < many; n++) {
      const d = (q) => dice(seed + k, n, q),
        up = -0.62 + 1.6 * d(1), // from the foot to the top
        el = asin(min(1, up)),
        az = 2 * PI * d(2),
        e = [cos(el) * cos(az), sin(el), cos(el) * sin(az)],
        l = reach(e),
        [u, v, w] = e.map((q) => q * l),
        x = X + a * u * cos(t) + c * w * sin(t),
        z = Z - a * u * sin(t) + c * w * cos(t),
        y = Y + b * v;
      // which way the stone looks there
      const nu = u / a,
        nv = v / b,
        nw = w / c,
        m = hypot(nu, nv, nw),
        nx = (nu * cos(t) + nw * sin(t)) / m,
        nz = (-nu * sin(t) + nw * cos(t)) / m,
        ny = nv / m,
        // the sun stands in the south: what looks north or down is in the shade
        dark = min(1, max(0, 0.62 - 0.75 * ny - 0.3 * nz)),
        foot = min(1, max(0, 1 - (y - P.ground(x, z)) / 1.1));
      if (y < P.ground(x, z) - 0.02 || d(3) > (0.05 + 0.75 * dark + 0.4 * foot) * clump(x, y, z)) continue;
      if (within(x, y, z, k)) continue;
      const its = (dark > 0.4 ? SHADE : LIGHT).find(([q]) => d(4) <= q)[1],
        kind = its < 2 && clump(x, y, z) < 0.7 ? 8 : its, // no head sits alone on bare stone
        tight = free.some(([p, q, r]) => hypot(p - x, q - z) < r),
        size = tight ? 0.05 + 0.07 * d(5) : SIZE[kind] * (0.4 + 0.95 * d(5) ** 1.6),
        lean = round(min(1.3, Math.acos(max(-0.2, ny)) * 0.95) * 10);
      // heads are low crusts here, sunk into the stone
      const s = kind < 2 ? 0.55 * size : 0;
      out.push([x - nx * s, y - (kind < 2 ? 0.55 * ny : 0.06) * size, z - nz * s, tight && kind > 1 ? 0 : kind, size, (atan2(-nz, nx) + 2 * PI) % (2 * PI), lean, d(6)]); // prettier-ignore
    }
  });
  P.point({ id: 'growth', name: '', local: '', x: blocks[0][0], z: blocks[0][2], y: 0, r: 1, kind: 'growth', corals: out });
  return out;
}
/** the page: what a place has said; at: its site, y0: the height of its zero */
export function grown(id, corals, at, y0) {
  const L = corals.map(([x, y, z, kind, size, az, lean, seed]) => {
    const [E, N] = at.toCountry(x, z),
      [e, n] = at.toCountry(x + cos(az), z - sin(az));
    return [E, N, y + y0, 0, kind, size, ((atan2(n - N, e - E) + 2 * PI) % (2 * PI)) + 8 * lean, seed];
  });
  beds.set(id, L);
  told?.(L);
}
/** those that sit in a tile of so many metres */
export function settled(i, j, tile, w) {
  const out = [];
  for (const L of beds.values())
    for (const c of L)
      if (floor(c[0] / tile) === i && floor(c[1] / tile) === j) {
        const level = w.waterAt(c[0], c[1]);
        if (level !== null && c[2] < level - 0.5 - c[5]) out.push(Object.assign([...c], { 3: level }));
      }
  return out;
}
