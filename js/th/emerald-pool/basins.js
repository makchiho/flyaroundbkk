// Basins that warm water builds of its own lime: tubs with a round lip, one brimming over into the next, drapes of travertine under each. For the sill of
// the Emerald Pool and for the hot waterfall. And the shore of a pool that lies in such rock.
import { ease, grid, noise } from '../erawan-falls/rock.js';
const { sin, cos, PI, max, min, hypot, round, abs } = Math;
const RAD = PI / 180,
  FINER = [0.5, 1, 1.6]; // what g.sheet() makes of the numbers it is given; here every row counts
/** b: { x, z, y (its water), r (radius) or [across, along], turn (which way it brims over: 0 = +z), drop (down to the next water), deep, seed, spill (how wide, in
 *  degrees, 0 none), colour, seat (true: a floor and a ledge all round, on which one sits with the water to the waist) }. body: the rock; else the water */
export function edgeOf(b) {
  const [ra, rb] = Array.isArray(b.r) ? b.r : [b.r, b.r], s = b.seed ?? 1; // prettier-ignore
  return (a) => {
    const x = sin(a) * ra, z = cos(a) * rb, w = 1 + 0.2 * (noise(sin(a) * 1.4 + s * 3.1 + 9, cos(a) * 1.4 + 9) - 0.5) + 0.12 * (noise(sin(a) * 3.6 + s * 7 + 9, cos(a) * 3.6 + 9) - 0.5); // prettier-ignore
    return hypot(x, z) * w;
  };
}
const spills = (b) => {
  const half = ((b.spill ?? 70) * RAD) / 2, s = b.seed ?? 1; // prettier-ignore
  // 1 where the water goes over: a broad front, broken by a knob or two
  return (a) => half && ease(half + 0.12, half - 0.1, abs(a)) * ease(0.2, 0.36, noise(a * 3.4 + s * 5.3 + 20, s));
};
export const SEAT = -0.37; // the ledge under the water
export function tub(g, b) {
  const R = edgeOf(b), over = spills(b), s = b.seed ?? 1, drop = b.drop ?? 0.6, deep = b.deep ?? 0.6, n = max(12, round(((Array.isArray(b.r) ? b.r[0] + b.r[1] : 2 * b.r) * PI * [0.8, 2.6, 4.2][g.level]) / 1.6)); // prettier-ignore
  // rows from the bottom of the tub over its lip and down outside: [metres from the lip, height over its water]
  const out = drop + 0.5, N = g.level ? 8 : 4, I = b.seat && g.level ? 3 : 0, K = N + I; // prettier-ignore
  g.at(b.x, b.y, b.z, b.turn ?? 0, 1, (g) => {
    g.ink('rock', b.colour ?? 0xcdbb92, { q: 0.1, age: 0.3 });
    const point = (a, row) => {
      const k = row - I;
      const r = R(a), f = over(a), lobe = noise(a * 5 + s * 9 + 30, 4) - 0.5; // prettier-ignore
      let d, h;
      // the floor, and the ledge one sits on, both level
      if (I && k <= 2) return ((d) => [sin(a) * (r + d[0]), d[1], cos(a) * (r + d[0])])([[-r, -0.76], [-1.08, -0.76], [-1, SEAT], [-0.6, SEAT], [-0.24, SEAT], [-0.13, -0.12]][row]); // prettier-ignore
      if (k <= 0) [d, h] = [-r * 0.45, -deep];
      else if (k <= 1) [d, h] = [-0.42, -deep * 0.72];
      else if (k <= 2) [d, h] = [-0.13, -0.12];
      else if (k <= 3) [d, h] = [-0.03, 0.035 - 0.065 * f];
      else if (k <= 4) [d, h] = [0.1, 0.07 - 0.11 * f];
      else {
        // the wall outside: it hangs over a little, then comes out in drapes
        const t = (k - 4) / (N - 4), y = -out * t; // prettier-ignore
        const drape = noise(a * r * 1.9 + s * 4 + 40, y * 0.7 + s), fine = noise(a * r * 5 + 60, y * 1.1 + s); // prettier-ignore
        [d, h] = [0.16 + 0.1 * sin(t * PI) + (0.18 + 0.32 * t) * drape * min(1, drop * 1.6) + 0.07 * fine + 0.22 * t, y - 0.02];
      }
      const q = r + d + 0.12 * lobe * (k > 1 ? 1 : 0);
      return [sin(a) * q, h, cos(a) * q];
    };
    // floor, ledge, and the rest: of the ledge only the sight is made here, one sits on the boxes of seats()
    const strip = (from, to) => { const row = (v) => from + round(v * (to - from)); g.sheet((u, v) => point((1 - u) * 2 * PI - PI, row(v)), n / FINER[g.level], (to - from) / FINER[g.level], { // prettier-ignore
      wrap: true,
      U: (u, v) => { const k = row(v) - I; return [u * 2 * PI * R(0), k < 4 ? -k * 0.3 : -1.2 - (k - 4) * (out / (N - 4))]; }, // prettier-ignore
      // wet at the lip and wherever it runs down
      p: (u, v) => { const k = row(v) - I, a = (1 - u) * 2 * PI - PI; return k < 3 ? 0.95 : max(0.25 + 0.7 * over(a), k < 5 ? 0.6 : 0.2 + 0.7 * over(a)); }, // prettier-ignore
      ao: (u, v) => { const k = row(v) - I; return k <= 1 ? 0.75 : k <= 4 ? 1 : 1 - 0.45 * ((k - 4) / (N - 4)); }, // prettier-ignore
    }); }; // prettier-ignore
    if (!I) return strip(0, K);
    strip(0, 1);
    g.solid(false);
    strip(1, 4);
    g.solid(true);
    strip(4, K);
  });
}
/** the ledges of these basins as blocks to sit on, for P.bump(): the game takes a sheet of rock for a thin wall, and would push whoever sits down to its other side */
export const seats = (tubs) => ({
  boxes: tubs
    .filter((b) => b.seat)
    .flatMap((b) => {
      const R = edgeOf(b), n = 9; // prettier-ignore
      return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI - PI, r = R(a), t = a + (b.turn ?? 0) * RAD, q = r - 0.57; return [b.x + sin(t) * q, b.z + cos(t) * q, t, (r - 0.3) * Math.tan(PI / n), 0.42, b.y - 0.8, b.y + SEAT]; }); // prettier-ignore
    }),
});
/** its water, and what runs over the lip */
export function fill(g, b) {
  const R = edgeOf(b), over = spills(b), drop = b.drop ?? 0.6, deep = b.deep ?? 0.6, n = g.level ? 28 : 12, s = b.seed ?? 1, ROWS = g.level ? [0, 0.45, 0.75, 0.92, 1] : [0, 1]; // prettier-ignore
  g.at(b.x, b.y, b.z, b.turn ?? 0, 1, (g) => {
    g.solid(false).ink('water', b.water ?? 0x5fb8a4, { q: 1 });
    const base = g.n;
    for (const r of ROWS)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 2 * PI - PI, q = (R(a) + 0.02) * r, x = sin(a) * q, z = cos(a) * q; // prettier-ignore
        // struck from above at its back, where the one above brims over into it
        const hit = (b.fed ?? 0) * ease(0.3, 1, r) * ease(1.4, 2.4, abs(a));
        g.v([x, 0, z], [0, 1, 0], x, -z, [deep * (1 - ease(0.55, 1, r)) + 0.05, 3.6 * hit, 0.25 + 0.45 * over(a) * r, 1]);
      }
    for (let j = 0; j + 1 < ROWS.length; j++) for (let i = 0; i < n; i++) { const p = base + j * (n + 1) + i, d = p + n + 1; g.face(p, d, d + 1); if (j) g.face(p, d + 1, p + 1); } // prettier-ignore
    if (!b.drop) return;
    // the veil: from the lip down over the drapes
    const half = ((b.spill ?? 70) * RAD) / 2 + 0.1, m = max(4, round(half * R(0) * (g.level ? 5 : 1.6))); // prettier-ignore
    if (!(b.spill ?? 70)) return;
    g.ink('marble', 0xe8f2ec, { q: 0, seed: (s * 0.37) % 1 });
    grid(g, m, 4, (k, j) => {
      const a = -half + (2 * half * k) / m, t = 1 - j / 4, r = R(a), y = 0.02 - (drop + 0.03) * t ** 1.35, d = 0.12 + 0.36 * t ** 0.6 * min(1, 0.5 + drop); // prettier-ignore
      return [[sin(a) * (r + d), y, cos(a) * (r + d)], [sin(a), 0.35, cos(a)], a * r, y, (0.4 + 0.45 * over(a)) * (j ? 1 : 0.3), [t * drop * 0.1 + 0.02, min((over(a) - 0.4) * 0.9, (half - abs(a)) * r - 0.12), 0.12 + 0.35 * t * t, max(0.5, drop)]]; // prettier-ignore
    });
  });
  g.solid(true);
}
/** the shore of a pool (ways.js): a shelf of travertine that slopes out of the water and ends in lobes in the earth. brim(a) 1 where it runs over; y(x, z) the ground */
export function shelf(g, pool, y0, ground, brim = () => 0, wide = 1) {
  const n = g.level ? (g.close ? 150 : 110) : 36, // prettier-ignore
    ROWS = [[-3.2, -1.9], [-1.5, -0.62], [-0.55, -0.2], [0, 0.015], [0.35, 0.085], [1.2, 0.13], [2.1, 0.15], [2.7, 0.06], [3.3, -0.5]], // prettier-ignore
    L = g.level ? ROWS : ROWS.filter((_, i) => i !== 1 && i !== 4 && i !== 6), m = L.length - 1; // prettier-ignore
  g.ink('rock', 0xd6c8a2, { q: 0.06, age: 0.22 });
  g.sheet((u, v) => {
    const a = (1 - u) * 2 * PI, [d, h] = L[round(v * m)], big = noise(sin(a) * 6 + 20, cos(a) * 6 + 20), k = d > 0 ? wide * (0.35 + 1.15 * big) : 1; // prettier-ignore
    const [x, z] = pool.at(a, d * k), f = brim(a); // prettier-ignore
    let q = y0 + h + (d > 0.2 ? 0.07 * (noise(x * 1.3 + 99, z * 1.3 + 99) - 0.5) : 0);
    if (d > 0) q -= f * (0.1 + 0.05 * d);
    if (d > 2.5) q = min(q, ground(x, z) - (d > 3 ? 0.5 : 0.02));
    else if (d > 0.3 && !f) q = max(q, ground(x, z) + 0.035);
    return [x, q, z];
  }, n / FINER[g.level], m / FINER[g.level], { wrap: true, p: (u, v) => { const d = L[round(v * m)][0], f = brim((1 - u) * 2 * PI); return d < 0.1 ? 0.95 : max(f * 0.95, d < 0.5 ? 0.6 : 0.12); } }); // prettier-ignore
}
/** the water of that pool. deep: metres in its middle */
export function sheetOfWater(g, pool, y, deep, brim = () => 0, shoal = () => 1) {
  const n = g.level ? 72 : 24, R = g.level ? [0, 0.2, 0.4, 0.56, 0.7, 0.8, 0.88, 0.94, 0.98, 1] : [0, 0.5, 0.8, 1], base = g.n; // prettier-ignore
  g.solid(false).ink('water', 0x3fa89b, { q: 1 });
  for (const r of R)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI, [x, z] = pool.at(a, r === 1 ? 0.12 : 0, r), k = shoal(a); // prettier-ignore
      const d = deep * (1 - ease(1 - 0.75 * k, 1.0, r)) + 0.14 * (1 - ease(0.93, 1.01, r)) + 0.02;
      g.v([x, y, z], [0, 1, 0], x, -z, [d, 0, 0.1 + 0.6 * brim(a) * ease(0.82, 1, r), 1]);
    }
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, d = a + n + 1; g.face(a, d, d + 1); if (j) g.face(a, d + 1, a + 1); } // prettier-ignore
  g.solid(true);
}
