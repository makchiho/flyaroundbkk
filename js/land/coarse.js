// How few triangles a square of ground may have: its middle is drawn with every 2nd, 4th, 8th or 16th corner only, for as long as nobody can see what is
// lost by it. The rim always keeps all of its corners, so two neighbours fit whatever their middles are, and no crack can open between them.
import { land, levels, C } from './index.js';
import { O } from './frame.js';
import { STEPS, M, W } from './squares.js';
import { cutLand, cutShare } from '../cut.js';
import { PULL } from '../engine.js';
const LIFT = 0.08,
  DOT = 0.0009, // nearly a dot of the picture, metres at a distance of one metre
  known = new Map(), // square -> { sig, e: metres that are lost by each of the steps from 2 on }
  R = new Float32Array(W * W), // the ground as the rim has it
  G = new Float32Array(W * W), // and without the hand it lies lower under a road
  T = new Uint8Array(W * W); // 1: a road, 2: a shore
// What is lost: the distance between the ground at all 33 x 33 corners and the triangles of each coarser mesh. Four numbers for each: up or down, at the
// shores of water, whose line moves far for a small step, how high the ground then stands above the bed of a road, and above what it is anywhere else.
// Under a road the ground is drawn a hand lower, but only at the corners of a full mesh and on the rim: one such corner would pull too much down with it
const DENT = 0.12;
// The heights are read row by row, for as long as there is time, and what is not finished goes on with the next picture
let job = null;
function read(until) {
  const { x, z, s, road, wet } = job;
  while (job.j < W) {
    const Z = z - (job.j * s) / M;
    for (let i = 0, k = job.j * W; i < W; i++, k++) {
      const X = x + (i * s) / M;
      R[k] = G[k] = road ? cutLand(X, Z) : land.at(X, Z);
      if (road) {
        const w = cutShare();
        R[k] -= DENT * w * w;
        if (w >= 1) T[k] |= 1;
      }
      const y = wet ? land.water(X, Z) : null;
      if (y !== null && y - G[k] < 1) for (const q of [k, k - 1, k + 1, k - W, k + W]) if (q >= 0 && q < W * W) T[q] |= 2;
    }
    job.j++;
    if (performance.now() > until) return false;
  }
  return true;
}
function measure() {
  return STEPS.slice(1).map((t) => {
    const most = [0, 0, -1, 0],
      far = M - t,
      // the middle: whole triangles between corners of the coarse mesh
      mid = (i, j) => {
        const I = Math.min(Math.floor(i / t) * t, Math.max(t, far - t)),
          J = Math.min(Math.floor(j / t) * t, Math.max(t, far - t)),
          u = (i - I) / t,
          v = (j - J) / t,
          k = J * W + I,
          a = G[k];
        if (far <= t) return a;
        const e = G[k + t * W + t];
        return v <= u ? a + (G[k + t] - a) * u + (e - G[k + t]) * v : a + (e - G[k + t * W]) * u + (G[k + t * W] - a) * v;
      };
    for (let j = 0, k = 0; j < W; j++)
      for (let i = 0; i < W; i++, k++) {
        const in_ = Math.min(i, j, M - i, M - j); // corners from the rim
        if (!in_) continue;
        let h;
        if (in_ >= t) h = mid(i, j);
        else {
          // the frame: from the inner corner straight across this place out to the rim, whose corners are all there
          const q = in_ / t,
            flat = in_ === j || in_ === M - j,
            a = flat ? i : j,
            b = Math.max(t, Math.min(far, a)),
            o = Math.max(0, Math.min(M, (a - b * q) / (1 - q))),
            n = Math.min(M - 1, Math.floor(o)),
            [side, inner] = (flat ? j : i) < M / 2 ? [0, t] : [M, far],
            at = (o) => (flat ? R[side * W + o] : R[o * W + side]),
            rim = at(n) + (at(n + 1) - at(n)) * (o - n);
          h = rim + ((flat ? mid(b, inner) : mid(inner, b)) - rim) * q;
        }
        const up = h - G[k],
          off = Math.abs(up);
        if (T[k] & 1) {
          if (up > most[2]) most[2] = up;
          continue; // under the asphalt nobody sees it
        }
        if (off > most[0]) most[0] = off;
        if (T[k] & 2 && off > most[1]) most[1] = off;
        if (up > most[3]) most[3] = up;
      }
    return most;
  });
}
let until = 0,
  shift = 0;
export const stat = { measured: 0, ms: 0 };
/** a new picture: so many milliseconds may go into measuring */
export function begin(ms) {
  const at = O.x + O.z;
  until = performance.now() + ms;
  if (known.size > 6000) known.clear();
  // the scene has a new middle, or the square that was being read has gone out of sight
  if (at !== shift || (job && job.idle++ > 2)) job = null;
  shift = at;
}
/** which of the STEPS will do for the square with its south-west corner at x, z in the scene; -1: not known yet. d: metres to the eye, which is at height y */
export function coarse(x, z, s, n, r, d, y) {
  if (d < 40 || r[3] < 0) return r[3] < 0 ? -1 : 0;
  const E = x + O.x,
    N = -(z + O.z),
    far = Math.max(Math.abs(E + s / 2 - C.E), Math.abs(N + s / 2 - C.N));
  let l = 0;
  while (l < 4 && far >= levels[l].reach) l++;
  const bed = d < 2700 ? r[4] : 0,
    sig = r[0] + r[1] * 3.7 + bed * 1e4 + l * 1e8;
  // r stays the same as long as nothing changes: what is known hangs on it
  let k = r.lost;
  if (k?.sig !== sig) {
    const key = (Math.round((E + 2e6) / 39.0625) * 2 ** 18 + Math.round((N + 2e6) / 39.0625)) * 16 + n;
    k = known.get(key);
    if (k?.sig === sig) return pick((r.lost = k).e, d, y, r, bed);
    if (job && (job.key !== key || job.sig !== sig)) return -1;
    const t = performance.now();
    if (job) job.idle = 0;
    if (t > until) return -1;
    if (!job) {
      job = { key, sig, x, z, s, road: bed > 0, wet: r[2] & 1, j: 0, idle: 0 };
      T.fill(0);
    }
    const done = read(until);
    if (done) {
      known.set(key, (k = { sig, e: measure() }));
      job = null;
      stat.measured++;
    }
    stat.ms += performance.now() - t;
    if (!done) return -1;
  }
  return pick(k.e, d, y, r, bed);
}
function pick(e, d, y, r, bed) {
  const most = d * DOT,
    road = 0.03 + PULL * (LIFT * d + Math.max(0, y - r[1])), // a road lies 4 cm above its bed, and see ROAD_VS in js/shade/road.js
    yard = bed && d < 320 ? 0.04 : 1e9; // near by, floors and yards that somebody has laid lie only a few centimetres above the ground
  let q = 0;
  while (q < 4 && e[q][0] < most && e[q][1] < most * 0.1 && e[q][2] < road && e[q][3] < yard) q++;
  return q;
}
