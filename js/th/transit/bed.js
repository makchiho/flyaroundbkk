// The ground under the tracks: it gives way to them as it does to a road (js/cut.js), in cuttings and on banks, and whoever walks there
// stands on the ballast, the platform's foot or the planks of a bridge.
//
//   bed.put(key, P, K)   what a stretch of line lies on: seven numbers a piece (east, north, height of both ends, half the width), and what each
//                        piece is, see below. bed.remove(key)
//   bed.update()         tells the land, once much has come together, for all its maps are drawn anew each time
import { lay } from '../../cut.js';
import { land } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { old } from '../../land/height.js';
import { layers } from '../../play/solid.js';
export const BANK = 0, // earth with ballast on it: heights are those of the earth, BELOW the rails
  DECK = 1, // carried: nothing changes on the ground, one walks on it
  YARD = 2; // level ground beside a station
export const BELOW = 0.74, // the earth below the top of the rails
  SHOULDER = 2.4; // from the edge of the ballast to that of the earth; a metre wider than need be, for the drawn land is coarser than this
const G = 32, // metres of a square
  REACH = 16,
  sets = new Map(), // key -> { P, K }
  grid = new Map(), // square -> [set, number, ...]
  square = (i, j) => (i + 32768) * 65536 + (j + 32768);
let dirty = 0,
  waited = 0;
const each = (q, f) => {
  for (let k = 0; k < q.K.length; k++) {
    const i = k * 7,
      P = q.P,
      r = P[i + 6] + (q.K[k] === DECK ? 0 : REACH);
    for (let a = Math.floor((Math.min(P[i], P[i + 3]) - r) / G); a <= Math.floor((Math.max(P[i], P[i + 3]) + r) / G); a++)
      for (
        let b = Math.floor((Math.min(P[i + 1], P[i + 4]) - r) / G);
        b <= Math.floor((Math.max(P[i + 1], P[i + 4]) + r) / G);
        b++
      )
        f(square(a, b), k);
  }
};
export function put(key, P, K) {
  remove(key);
  const q = { P, K };
  sets.set(key, q);
  each(q, (s, k) => {
    const l = grid.get(s);
    l ? l.push(q, k) : grid.set(s, [q, k]);
  });
  dirty++;
}
export function remove(key) {
  const q = sets.get(key);
  if (!q) return;
  sets.delete(key);
  each(q, (s) => {
    const l = grid.get(s)?.filter((v, i, A) => (i & 1 ? A[i - 1] : v) !== q);
    l?.length ? grid.set(s, l) : grid.delete(s);
  });
  dirty++;
}
/** quiet: nothing more is on its way */
export function update(quiet) {
  if (!dirty) return void (waited = 0);
  if (!quiet && ++waited < 90) return;
  waited = dirty = 0;
  const A = [];
  for (const { P, K } of sets.values())
    for (let k = 0; k < K.length; k++) {
      if (K[k] === DECK || old(P[k * 7], P[k * 7 + 1])) continue;
      for (let i = 0; i < 7; i++) A.push(P[k * 7 + i]);
    }
  lay('transit tracks', A.length ? A : null);
}
const out = { y: 0, kind: 'gravel', cut: false };
layers.push((x, z, y) => {
  const E = x + O.x,
    N = -(z + O.z),
    l = grid.get(square(Math.floor(E / G), Math.floor(N / G)));
  if (!l) return null;
  let raw = null,
    best = 0,
    top = -1e9;
  for (let n = 0; n < l.length; n += 2) {
    const { P, K } = l[n],
      i = l[n + 1] * 7,
      what = K[l[n + 1]],
      dx = P[i + 3] - P[i],
      dy = P[i + 4] - P[i + 1],
      t = Math.max(0, Math.min(1, ((E - P[i]) * dx + (N - P[i + 1]) * dy) / (dx * dx + dy * dy || 1))),
      d = Math.hypot(P[i] + dx * t - E, P[i + 1] + dy * t - N) - P[i + 6],
      h = P[i + 2] + (P[i + 5] - P[i + 2]) * t;
    if (what === DECK) {
      if (d <= 0 && h <= y + 1.2 && h > top) ((top = h), (best = 2), (out.kind = 'wood'));
      continue;
    }
    if (d > REACH || best === 2) continue;
    raw ??= land.at(x, z);
    const w = d <= 0 ? 1 - d * 1e-3 : 1 - d / Math.min(REACH, Math.max(1.5, Math.abs(h - raw) * 1.5));
    if (w <= best) continue;
    best = w;
    // the ballast lies on the earth, level between the shoulders
    const up = what === BANK ? 0.55 * Math.max(0, Math.min(1, (-d - SHOULDER + 0.75) / 0.7)) : 0;
    top = raw + (h - raw) * Math.min(1, w) + up;
    out.kind = up > 0.05 ? 'gravel' : 'earth';
  }
  if (!best) return null;
  out.y = top;
  out.cut = best !== 2;
  return out;
});
