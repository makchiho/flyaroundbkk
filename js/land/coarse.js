// How few triangles a square of ground, or a quarter of one, may have: its middle is drawn with every 2nd, 4th, 8th or 16th corner only, for as long as
// nobody can see what is lost by it. The rim always keeps all of its corners, so two neighbours fit whatever their middles are, and no crack can open between them.
import { land, levels, C } from './index.js';
import { O } from './frame.js';
import { WHOLE, PART, M, W } from './squares.js';
import { cutLand, cutShare } from '../cut.js';
import { PULL } from '../engine.js';
const LIFT = 0.08,
  DOT = 0.0009, // nearly a dot of the picture, metres at a distance of one metre
  known = new Map(), // square -> { sig, e: metres that are lost by each step, of the whole and of the quarters }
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
const lost = (t, size, corner) => {
  const most = [0, 0, -1, 0],
    far = size - t,
    // the middle: whole triangles between corners of the coarse mesh
    mid = (i, j) => {
      const I = Math.min(Math.floor(i / t) * t, Math.max(t, far - t)),
        J = Math.min(Math.floor(j / t) * t, Math.max(t, far - t)),
        u = (i - I) / t,
        v = (j - J) / t,
        k = corner + J * W + I,
        a = G[k];
      if (far <= t) return a;
      const e = G[k + t * W + t];
      return v <= u ? a + (G[k + t] - a) * u + (e - G[k + t]) * v : a + (e - G[k + t * W]) * u + (G[k + t * W] - a) * v;
    };
  for (let j = 1; j < size; j++)
    for (let i = 1; i < size; i++) {
      const in_ = Math.min(i, j, size - i, size - j), // corners from the rim
        k = corner + j * W + i;
      let h;
      if (in_ >= t) h = mid(i, j);
      else {
        // the frame: from the inner corner straight across this place out to the rim, whose corners are all there
        const q = in_ / t,
          flat = in_ === j || in_ === size - j,
          a = flat ? i : j,
          b = Math.max(t, Math.min(far, a)),
          o = Math.max(0, Math.min(size, (a - b * q) / (1 - q))),
          n = Math.min(size - 1, Math.floor(o)),
          [side, inner] = (flat ? j : i) < size / 2 ? [0, t] : [size, far],
          at = (o) => R[corner + (flat ? side * W + o : o * W + side)],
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
};
// How steeply the ground rises at most towards each of eight points of the compass (east, north-east, north ...), in the triangles of the mesh with every
// second corner, which the hills' shadows are drawn with (caster() in show.js)
const DIAG = Math.SQRT1_2;
function rises(s) {
  const most = new Float32Array(8),
    c = (2 * s) / M,
    see = (e, n) => {
      const p = (e + n) * DIAG,
        q = (n - e) * DIAG;
      if (e > most[0]) most[0] = e;
      if (p > most[1]) most[1] = p;
      if (n > most[2]) most[2] = n;
      if (q > most[3]) most[3] = q;
      if (-e > most[4]) most[4] = -e;
      if (-p > most[5]) most[5] = -p;
      if (-n > most[6]) most[6] = -n;
      if (-q > most[7]) most[7] = -q;
    };
  for (let j = 0; j < M; j += 2)
    for (let i = 0; i < M; i += 2) {
      const k = j * W + i,
        a = G[k],
        b = G[k + 2],
        d = G[k + 2 * W],
        e = G[k + 2 * W + 2];
      see((b - a) / c, (e - b) / c);
      see((e - d) / c, (d - a) / c);
    }
  return most;
}
// for the whole square and for each of its quarters
const measure = () => [
  WHOLE.map((t) => lost(t, M, 0)),
  ...[0, 1, 2, 3].map((q) => PART.slice(1).map((t) => lost(t, M / 2, ((q >> 1) * W + (q & 1)) * (M / 2)))),
];
let until = 0,
  shift = 0;
export const stat = { measured: 0, ms: 0, full: false }; // full: every square with all its corners, to see what is lost (tools/dev/ground/step.js)
/** so many milliseconds may go into measuring. picture: a new one begins (else a shadow map, which asks in between and must not wear out what is being read) */
export function begin(ms, picture = true) {
  const at = O.x + O.z;
  until = performance.now() + ms;
  if (known.size > 6000) known.clear();
  // the scene has a new middle, or the square that was being read has gone out of sight
  if (at !== shift || (picture && job && job.idle++ > 2)) job = null;
  shift = at;
}
// what is known of this square; null: nothing yet, and no time to find out
function look(x, z, s, n, r, bed) {
  const E = x + O.x,
    N = -(z + O.z),
    far = Math.max(Math.abs(E + s / 2 - C.E), Math.abs(N + s / 2 - C.N));
  let l = 0;
  while (l < 4 && far >= levels[l].reach) l++;
  const sig = r[0] + r[1] * 3.7 + bed * 1e4 + l * 1e8;
  // r stays the same as long as nothing changes: what is known hangs on it
  let k = r.lost;
  if (k?.sig !== sig) {
    const key = (Math.round((E + 2e6) / 39.0625) * 2 ** 18 + Math.round((N + 2e6) / 39.0625)) * 16 + n;
    k = known.get(key);
    if (k?.sig === sig) return (r.lost = k);
    if (job && (job.key !== key || job.sig !== sig)) return null;
    const t = performance.now();
    if (job) job.idle = 0;
    if (t > until) return null;
    if (!job) {
      job = { key, sig, x, z, s, road: bed > 0, wet: r[2] & 1, j: 0, idle: 0 };
      T.fill(0);
    }
    const done = read(until);
    if (done) {
      known.set(key, (k = { sig, e: measure(), rises: rises(s) }));
      job = null;
      stat.measured++;
    }
    stat.ms += performance.now() - t;
    if (!done) return null;
  }
  return k;
}
const bedOf = (r, d) => (d < 2700 ? r[4] : 0);
/** which meshes will do (see pick) for the square with its south-west corner at x, z in the scene; -1: not known yet. d: metres to the eye, which is at height y */
export function coarse(x, z, s, n, r, d, y) {
  if (d < 40 || r[3] < 0 || stat.full) return r[3] < 0 && !stat.full ? -1 : 8;
  const bed = bedOf(r, d),
    k = look(x, z, s, n, r, bed);
  return k ? pick(k.e, d, y, r, bed) : -1;
}
/** Can this square throw a shadow? A ray on its way to the sun enters a hill only where the ground rises towards the sun more steeply than the ray. sun: which way
 * it stands, in eighths of a turn from the east over the north; tan: how steeply its light falls. Not known yet: true */
export function shades(x, z, s, n, r, d, sun, tan) {
  const k = r[3] < 0 || stat.full ? null : look(x, z, s, n, r, bedOf(r, d));
  if (!k) return true;
  const a = Math.floor(sun) & 7;
  // between two of the eight directions it is at most 1.09 times the greater; and a tenth to spare, for soft edges
  return Math.max(k.rises[a], k.rises[(a + 1) & 7]) * 1.2 > tan;
}
// the answer: below 8 one of WHOLE, else 8 and for each quarter two bits that say which of PART
function pick(e, d, y, r, bed) {
  const most = d * DOT,
    road = 0.03 + PULL * (LIFT * d + Math.max(0, y - r[1])), // a road lies 4 cm above its bed, and see ROAD_VS in js/shade/road.js
    yard = bed && d < 320 ? 0.04 : 1e9, // near by, floors and yards that somebody has laid lie only a few centimetres above the ground
    steps = (e) => {
      let q = 0;
      while (q < e.length && e[q][0] < most && e[q][1] < most * 0.1 && e[q][2] < road && e[q][3] < yard) q++;
      return q;
    },
    whole = steps(e[0]);
  if (whole) return whole - 1;
  return 8 + steps(e[1]) + steps(e[2]) * 4 + steps(e[3]) * 16 + steps(e[4]) * 64;
}
