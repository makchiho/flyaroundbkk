// Which squares of ground are drawn, and how fine: a square is cut in four for as long as the eye is nearer than K times its side. Every square is
// the same mesh of 32 x 32; js/shade/land.js melts each into the next coarser one before the switch, so nothing pops and no cracks open.
import { WEST, SOUTH } from './height.js';
import { within, BLEND } from '../border.js';
import { levels, changes } from './index.js';
import { O } from './frame.js';
export const UNIT = 39.0625, // side of the smallest square: its mesh has the 1.22 m of the finest heights
  TOP = 12, // largest: 160 km
  FAR = 92000;
// How low and how high roads and railways lie (js/cut.js): the ground gives way to them, so a square reaches further than the land's own heights
// say, and in a deep cutting it would be left out right under the eye. By squares of 4 to 128 units, each in a map of its own.
const beds = [2, 3, 4, 5, 6, 7].map(() => new Map()),
  spot = (i, j) => (i + 32768) * 65536 + j + 32768;
/** the ground from W to E and S to N, in country metres, may now be as low as lo and as high as hi */
export function gives(W, S, E, N, lo, hi) {
  changes.beds++;
  for (const [k, m] of beds.entries()) {
    const u = UNIT * 2 ** (k + 2);
    for (let i = Math.floor((W - WEST) / u); i <= Math.floor((E - WEST) / u); i++)
      for (let j = Math.floor((S - SOUTH) / u); j <= Math.floor((N - SOUTH) / u); j++) {
        const q = spot(i, j),
          v = m.get(q);
        if (!v) m.set(q, [lo, hi, 1]);
        else {
          v[2]++;
          if (lo < v[0]) v[0] = lo;
          if (hi > v[1]) v[1] = hi;
        }
      }
  }
}
/** what waters there are (js/land/stream.js) in a square of so many metres, 19.5 or twice, four times ... that, with its south-west corner at E, N; -1: not known */
export function waters(E, N, side) {
  const x = Math.round((E - WEST) / (UNIT / 2)),
    y = Math.round((N - SOUTH) / (UNIT / 2)),
    m = Math.round(side / (UNIT / 2));
  for (let l = Math.min(4, Math.floor(Math.log2(m) / 2)); l < 5; l++) {
    const w = levels[l],
      u = 4 ** l,
      [a0, b0, a1, b1] = [Math.floor(x / u), Math.floor(y / u), Math.floor((x + m - 1) / u), Math.floor((y + m - 1) / u)];
    if (a0 * 16 < w.i0 || b0 * 16 < w.j0 || a1 * 16 + 16 > w.i1 || b1 * 16 + 16 > w.j1) continue;
    let wet = 0;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) wet |= w.wet[(b & 31) * 32 + (a & 31)];
    return wet;
  }
  return -1;
}
/** all of it is forgotten; true if there was much */
export const forgets = (most) => beds[0].size > most && (beds.forEach((m) => m.clear()), changes.beds++, true);
// lowest and highest ground with some room, whether water and dry ground are there (1, 2), and the rise without the room, in a square that starts at place i, j of the units and is 2^n units wide
// (0 as the fifth: no road, else how many pieces of road reach into it). The answers are kept until the ground or a road changes
const answers = new Map();
let known = -1;
export function relief(i, j, n) {
  let now = changes.beds + changes.ground;
  for (const w of levels) if (w.i0 === w.i1) now += 0.1; // (a window that was emptied, after a jump)
  if (now !== known || answers.size > 20000) (answers.clear(), (known = now));
  const key = spot(i, j) * 16 + n;
  let r = answers.get(key);
  if (!r) answers.set(key, (r = look(i, j, n)));
  return r;
}
function look(i, j, n) {
  const range = [0, 0, 0, 0, 0];
  // windows have squares of 16 x 16 posts: 19.5, 78, 312, 1250, 5000 m
  const m = 2 ** n;
  for (let l = n < 3 ? 1 : n < 5 ? 2 : n < 7 ? 3 : 4; l < 5; l++) {
    const w = levels[l],
      u = 2 * 4 ** (l - 1), // units in one of its squares
      i0 = i * (UNIT / w.step),
      j0 = j * (UNIT / w.step),
      s = m * (UNIT / w.step);
    if (l < 4 && (i0 < w.i0 || j0 < w.j0 || i0 + s > w.i1 || j0 + s > w.j1)) continue;
    const a0 = Math.floor(i / u),
      b0 = Math.floor(j / u),
      a1 = Math.floor((i + m - 1) / u),
      b1 = Math.floor((j + m - 1) / u);
    if (a1 - a0 > 7) break;
    let lo = 1e9,
      hi = -1e9,
      wet = 0;
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const q = (b & 31) * 32 + (a & 31);
        lo = Math.min(lo, w.low[q]);
        hi = Math.max(hi, w.high[q]);
        wet |= w.wet[q];
      }
    if (hi < lo) continue;
    const room = l > 1 ? 4 + (hi - lo) * 0.2 : 1.5;
    range[0] = lo - room;
    range[1] = hi + room;
    range[2] = wet;
    range[3] = hi - lo;
    if (n < 8) {
      const k = Math.max(n, 2),
        v = beds[k - 2].get(spot(Math.floor(i / 2 ** k), Math.floor(j / 2 ** k)));
      if (v) {
        range[4] = v[2];
        range[0] = Math.min(range[0], v[0] - 1.5);
        range[1] = Math.max(range[1], v[1] + 1.5);
      }
    }
    return range;
  }
  range[0] = -60;
  range[1] = 2700;
  range[2] = 2;
  range[3] = -1; // nobody knows yet
  return range;
}
/**
 * eye: { x, z } in the scene, up: metres above the ground, K: how fine, sees(x0, y0, z0, x1, y1, z1): 0 out of sight, 1 partly, 2 wholly in sight,
 * put(x, z, side, n, r, d): draws one, r: what relief() says, d: metres to the eye; x is its west edge and z its south edge in the scene.
 */
export function select(eye, up, K, sees, put, { least = 0, far = FAR, want = null } = {}) {
  // want(rise, side): a square may be left out; rise: metres between its lowest and highest ground, -1 as long as that is unknown
  const eE = eye.x + O.x,
    eN = -(eye.z + O.z),
    size = UNIT * 2 ** TOP;
  const cut = (i, j, n, inside) => {
    const s = UNIT * 2 ** n,
      E = WEST + i * UNIT,
      N = SOUTH + j * UNIT,
      dx = Math.max(E - eE, 0, eE - E - s),
      dy = Math.max(N - eN, 0, eN - N - s),
      d = Math.sqrt(dx * dx + dy * dy + up * up);
    if (d > far) return;
    if (within(E, N, s, BLEND)) return;
    const r = relief(i, j, n),
      lo = r[0],
      hi = r[1],
      rise = r[3];
    if (inside < 2) {
      inside = sees(E - O.x, lo, -N - s - O.z, E + s - O.x, hi, -N - O.z);
      if (!inside) return;
    }
    if (n > least && d < K * s) {
      const h = 2 ** (n - 1);
      cut(i, j, n - 1, inside);
      cut(i + h, j, n - 1, inside);
      cut(i, j + h, n - 1, inside);
      cut(i + h, j + h, n - 1, inside);
    } else if (!want || want(rise, s)) put(E - O.x, -N - O.z, s, n, r, d);
  };
  const w = 2 ** TOP;
  for (let j = Math.floor((eN - far - SOUTH) / size); j <= Math.floor((eN + far - SOUTH) / size); j++)
    for (let i = Math.floor((eE - far - WEST) / size); i <= Math.floor((eE + far - WEST) / size); i++) cut(i * w, j * w, TOP, 0);
}
/** The test for sees() out of a matrix that brings the scene into the picture */
export function sight(m) {
  const e = m.elements,
    P = [];
  for (const [r, s] of [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [2, 1],
    [2, -1],
  ])
    P.push([e[3] + s * e[r], e[7] + s * e[4 + r], e[11] + s * e[8 + r], e[15] + s * e[12 + r]]);
  return (x0, y0, z0, x1, y1, z1) => {
    let all = 2;
    for (const [a, b, c, d] of P) {
      if ((a > 0 ? x1 : x0) * a + (b > 0 ? y1 : y0) * b + (c > 0 ? z1 : z0) * c + d < 0) return 0;
      if ((a > 0 ? x0 : x1) * a + (b > 0 ? y0 : y1) * b + (c > 0 ? z0 : z1) * c + d < 0) all = 1;
    }
    return all;
  };
}
