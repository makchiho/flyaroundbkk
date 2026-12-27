// Where no motorbike goes (js/traffic/isles.js) nobody mends one. What a shop sells follows from the seed of its house, so a house with such
// a workshop is given the next seed that has none: then the painted front, the built one, the sign and the things before the door all agree.
import { ways } from '../../traffic/isles.js';
import { lay, owner, rnd, unitKey } from './bays.js';
import { S5, form, read, readPoly, rings, seedOf, shops } from './rules.js';
const GARAGE = 9, // of the sixteen trades
  WORKSHOP = new Set([S5.GARAGE, S5.FRONT]); // sheds of mechanics and dealers: a plain store there
const mends = (s, l, face, H) => {
  const { n } = lay(l, H);
  for (let i = 0; i < n; i++) {
    if (Math.floor(rnd(unitKey(s, l, face, i), 22) * 16) === GARAGE) return true;
    const a = owner(s, l, face, i, n, H);
    if (a >= 0 && Math.floor(rnd(unitKey(s, l, face, a), 22) * 16) === GARAGE) return true;
  }
  return false;
};
// steps of 2 cm in both directions, the short ones first
const NEAR = Array.from({ length: 121 }, (_, i) => [(i % 11) - 5, Math.floor(i / 11) - 5]).sort(
  (p, q) => Math.hypot(...p) - Math.hypot(...q),
);
/** cell: as typify() of rules.js leaves it, its middle at E, N in country metres -> how many houses changed */
export function peaceful(cell, E, N, S) {
  const { a, b, poly } = cell;
  let changed = 0;
  if (a)
    for (let i = 0; i < a.length; i += 4) {
      const { k, st, fronts } = read(b[i + 3]);
      if (ways(E + (a[i] / 65535 - 0.5) * S, N + (a[i + 1] / 65535 - 0.5) * S).bikes) continue;
      if (k === 5 && WORKSHOP.has(st)) ((b[i + 3] -= 16 * (st - S5.STORE)), changed++);
      if (!shops(k, st)) continue;
      const L = a[i + 2] / 50,
        W = a[i + 3] / 50,
        [x, y] = [a[i], a[i + 1]],
        good = ([u, v]) => {
          const s = seedOf(x + u, y + v, b[i]),
            H = form(k, st, s, L, W, b[i + 1] / 20).wt;
          return ![W, W, L, L].some((l, face) => (fronts < 0 || (fronts >> face) & 1) && mends(s, l, face, H));
        },
        to = NEAR.find(([u, v]) => x + u >= 0 && y + v >= 0 && x + u < 65536 && y + v < 65536 && good([u, v]));
      if (to && (to[0] || to[1])) ((a[i] = x + to[0]), (a[i + 1] = y + to[1]), changed++);
    }
  if (poly)
    for (const o of rings(poly)) {
      const A = poly.a,
        [v0, roof, v1] = o.ring,
        { k, st, s } = readPoly(A[v0 * 5 + 3]);
      if (ways(E + o.x, N - o.z).bikes) continue;
      if (k === 5 && WORKSHOP.has(st)) {
        for (let v = v0; v < v1; v++) A[v * 5 + 3] -= 16 * (st - S5.STORE);
        changed++;
        continue;
      }
      if (!shops(k, st)) continue;
      const walls = [];
      for (let v = v0; v < roof; v += 4) if (readPoly(A[v * 5 + 3]).front) walls.push(A[v * 5 + 1]);
      for (let q = 0; q < 61; q++) {
        const s1 = q ? Math.fround(4096 + ((s + q / 61) % 0.998)) - 4096 : s; // as fine as the number of the shader can tell it
        if (walls.some((l) => mends(s1, l, 0, o.H))) continue;
        if (q) {
          for (let v = v0; v < v1; v++) A[v * 5 + 3] = Math.floor(A[v * 5 + 3]) + s1;
          changed++;
        }
        break;
      }
    }
  return changed;
}
