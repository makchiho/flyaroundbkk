// What you stand on and bump into, read off a modelled shape: walls from upright faces, floors from level ones.
// Walls are cut into layers 40 cm high, and in each layer the faces that lie on one line are joined: so a doorway stays open, however the
// wall round it is divided into triangles. Pure sums: runs in the worker (smith.js) and in Node.
import { M } from './mats.js';
import { hypot } from './root.js';
const SOFT = new Set([M.leaf, M.cloth, M.water, M.lamp, M.neon, M.rope, M.thatch]);
const kindOf = (m) => (m === M.teak || m === M.bamboo || m === M.carving || m === M.lattice ? 1 : m === M.iron || m === M.steel || m === M.metal ? 2 : m === M.lawn || m === M.mud ? 3 : m === M.sand || m === M.gravel ? 4 : 0); // prettier-ignore
// gravel as dark and grey as asphalt is asphalt: a car on it raises no sand
const tar = (C, i) => C[i] < 110 && C[i] - C[i + 2] < 16;
const LAYER = 0.4,
  CELL = 3,
  TALL = 2.4, // nobody bumps into what hangs higher than this over every floor
  LENS = 3.7, // and the camera behind somebody goes no higher
  { floor, max, min, round, abs, PI, atan2, cos, sin, sign } = Math;
/** where one can stand, by squares of 3 m: heights of floors. ground: height of the land */
export class Stands {
  constructor(ground = () => 0) {
    this.ground = ground;
    this.cells = new Map();
  }
  put(x0, z0, x1, z1, y) {
    for (let i = floor(x0 / CELL); i <= floor(x1 / CELL); i++)
      for (let j = floor(z0 / CELL); j <= floor(z1 / CELL); j++) {
        const k = i * 4096 + j;
        let l = this.cells.get(k);
        if (!l) this.cells.set(k, (l = new Set([round(this.ground((i + 0.5) * CELL, (j + 0.5) * CELL) * 4) / 4])));
        l.add(round(y * 4) / 4);
      }
  }
  // can somebody stand here so that this height is in the way?
  near(x, z, lo, hi, tall = TALL) {
    const l = this.cells.get(floor(x / CELL) * 4096 + floor(z / CELL)),
      hit = (y) => y > lo - tall && y < hi;
    if (!l) return hit(this.ground(x, z));
    for (const y of l) if (hit(y)) return true;
    return false;
  }
}
// every triangle that is hard, eight numbers each: corners, normal, breadth, stuff. only: nothing but what is laid to be walked on (Shape.tread)
let H = new Float64Array(0); // the last list: of one use, and as long as the longest so far. -> how many numbers of it are filled
function hard(g, only) {
  const { P, I, soft, tread } = g;
  if (H.length < (g.i / 3) * 8) H = new Float64Array((g.i / 3) * 8 * 1.5);
  let h = 0;
  let S = 0,
    T = 0;
  for (let i = 0; i < g.i; i += 3) {
    while (soft[S] && soft[S][1] <= i) S++;
    while (tread[T] && tread[T][1] <= i) T++;
    if (!(tread[T] && tread[T][0] <= i) && (only || (soft[S] && soft[S][0] <= i))) continue;
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, mat = g.C[I[i] * 4 + 3]; // prettier-ignore
    if (SOFT.has(mat)) continue;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2],
      nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hypot(nx, ny, nz); // prettier-ignore
    if (l < 1e-3) continue;
    const long = max(hypot(ux, uy, uz), hypot(vx, vy, vz), hypot(ux - vx, uy - vy, uz - vz));
    H[h] = a;
    H[h + 1] = b;
    H[h + 2] = c;
    H[h + 3] = nx / l;
    H[h + 4] = ny / l;
    H[h + 5] = nz / l;
    H[h + 6] = l / long;
    H[h + 7] = mat === M.gravel && tar(g.C, I[i] * 4) ? -1 : mat;
    h += 8;
  }
  return h;
}
/** the list goes when the smith rests */
export const forget = () => void (H = new Float64Array(0));
/** what only the camera minds: thatch, which carries nobody and stops nobody; ceilings of which only the underside is drawn; and walls that begin
 *  over everybody's head but not over the lens. What is loose (cloth, and all that is not solid) needs none: the shader leaves it out before the
 *  lens, see v() in mesh.js. S: as in solids(), after it -> nine numbers a triangle */
export function lids(g, S = new Stands()) {
  const { P, I } = g, V = []; // prettier-ignore
  for (let i = 0; i < g.i; i += 3) {
    const mat = g.C[I[i] * 4 + 3], thatch = mat === M.thatch; // prettier-ignore
    if (g.E[I[i] * 4 + 1] & 1 || (SOFT.has(mat) && !thatch)) continue;
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2],
      nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hypot(nx, ny, nz); // prettier-ignore
    if (l < 0.3 * max(hypot(ux, uy, uz), hypot(vx, vy, vz), hypot(ux - vx, uy - vy, uz - vz)) || ny > (thatch ? 1 : 0.62) * l)
      continue;
    const x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; // prettier-ignore
    if (thatch || ny < -0.62 * l) {
      if (abs(ny) < 0.3 * l || y < S.ground(x, z) + 1.5) continue;
    } else {
      const lo = min(P[a + 1], P[b + 1], P[c + 1]), hi = max(P[a + 1], P[b + 1], P[c + 1]); // prettier-ignore
      if (S.near(x, z, lo, hi) || !S.near(x, z, lo, hi, LENS)) continue;
    }
    for (const p of [a, b, c]) V.push(P[p], P[p + 1], P[p + 2]);
  }
  return new Float32Array(V);
}
/** notes where a shape can be stood on */
export function stands(g, S = new Stands()) {
  return note(g, S, hard(g));
}
function note(g, S, n) {
  const P = g.P;
  for (let i = 0; i < n; i += 8) {
    const a = H[i], b = H[i + 1], c = H[i + 2]; // prettier-ignore
    if (H[i + 4] > 0.8 && H[i + 6] > 0.25)
      S.put(min(P[a], P[b], P[c]), min(P[a + 2], P[b + 2], P[c + 2]), max(P[a], P[b], P[c]), max(P[a + 2], P[b + 2], P[c + 2]), (P[a + 1] + P[b + 1] + P[c + 1]) / 3); // prettier-ignore
  }
  return S;
}
// a line on the plan: its normal, from its number
const lineOf = (family, turn) => {
  const w = (turn * PI) / 90;
  return family ? [-sin(w), cos(w)] : [cos(w), sin(w)];
};
// a line on the plan as one small whole number: metres off to a tenth (100 km either way), turn in steps of 2 degrees, family
const OFFS = 2 ** 21;
const partsOf = (id) => {
  const t = floor(id / OFFS);
  return [t >> 8, (t & 255) - 128, (id % OFFS) - OFFS / 2];
};
/** -> { walls, floors, kinds, box } as js/play/solid.js takes them, in metres of the place. S: Stands of the whole place, if there is one;
 *  only: just the paving */
export function solids(g, S = new Stands(), only = false) {
  const P = g.P,
    F = [],
    K = [],
    L = new Map(); // layer -> line -> [[from, to, low, high], ...]
  const count = hard(g, only);
  if (!only) note(g, S, count);
  for (let i = 0; i < count; i += 8) {
    const a = H[i], b = H[i + 1], c = H[i + 2], nx = H[i + 3], ny = H[i + 4], nz = H[i + 5], breadth = H[i + 6], mat = H[i + 7]; // prettier-ignore
    if (ny > 0.62) {
      if (breadth < (only ? 0.01 : 0.08)) continue;
      F.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]);
      K.push(kindOf(mat));
      continue;
    }
    if (only || abs(ny) > 0.75) continue;
    const lo = min(P[a + 1], P[b + 1], P[c + 1]), hi = max(P[a + 1], P[b + 1], P[c + 1]); // prettier-ignore
    if (!S.near((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3, lo, hi)) continue;
    // the line on the plan along which the face runs, the same for both sides of a wall, in steps of 2 degrees and 10 cm
    const family = abs(nx) >= abs(nz) ? 0 : 1,
      turn = round(((family ? atan2(-nx * sign(nz), abs(nz)) : atan2(nz * sign(nx), abs(nx))) / PI) * 90),
      [ax, az] = lineOf(family, turn);
    for (let k = floor(lo / LAYER); k * LAYER < hi; k++) {
      const y = (k + 0.5) * LAYER;
      if (y < lo || y > hi) continue;
      // where the face cuts this height
      let got = 0, qx = 0, qz = 0, rx = 0, rz = 0; // prettier-ignore
      for (let e = 0; e < 3; e++) {
        const m = e === 0 ? a : e === 1 ? b : c, n = e === 0 ? b : e === 1 ? c : a, p = P[m + 1] - y, o = P[n + 1] - y; // prettier-ignore
        if (p > 0 === o > 0) continue;
        const t = p / (p - o), x = P[m] + (P[n] - P[m]) * t, z = P[m + 2] + (P[n + 2] - P[m + 2]) * t; // prettier-ignore
        if (got++) ((rx = x), (rz = z));
        else ((qx = x), (qz = z));
      }
      if (got < 2) continue;
      const off = round((qx * ax + qz * az) * 10), key = (family * 256 + turn + 128) * OFFS + off + OFFS / 2, u = qz * ax - qx * az, v = rz * ax - rx * az; // prettier-ignore
      let lines = L.get(k);
      if (!lines) L.set(k, (lines = new Map()));
      let l = lines.get(key);
      if (!l) lines.set(key, (l = []));
      l.push([min(u, v), max(u, v), max(lo, k * LAYER), min(hi, (k + 1) * LAYER)]);
    }
  }
  // joined along the line, then from layer to layer
  const open = new Map(), walls = []; // prettier-ignore
  const layers = [...L.keys()].sort((a, b) => a - b);
  const write = ([u, v, lo, hi], family, turn, off) => {
    const [ax, az] = lineOf(family, turn), d = off / 10; // prettier-ignore
    walls.push(ax * d - az * u, az * d + ax * u, ax * d - az * v, az * d + ax * v, lo, hi);
  };
  for (const k of layers)
    for (const [id, list] of L.get(k)) {
      const J = [], [family, turn, off] = partsOf(id); // prettier-ignore
      for (const s of list.sort((a, b) => a[0] - b[0])) {
        const p = J[J.length - 1];
        if (p && s[0] < p[1] + 0.06) {
          // the post of a rail beside a step does not make the whole step as high as itself: too thin to count alone, it does not count here
          if (s[1] - s[0] < 0.07 && s[3] > p[3] + 0.05) continue;
          if (p[1] - p[0] < 0.07 && p[3] > s[3] + 0.05) {
            J[J.length - 1] = [...s];
            continue;
          }
          p[1] = max(p[1], s[1]);
          p[2] = min(p[2], s[2]);
          p[3] = max(p[3], s[3]);
        } else J.push([...s]);
      }
      const was = open.get(id), now = []; // prettier-ignore
      for (const s of J) {
        if (s[1] - s[0] < 0.07) continue;
        const i = was && was.k === k - 1 ? was.l.findIndex((p) => abs(p[0] - s[0]) < 0.12 && abs(p[1] - s[1]) < 0.12 && s[2] - p[3] < 0.05) : -1; // prettier-ignore
        if (i < 0) now.push(s);
        else {
          const p = was.l.splice(i, 1)[0];
          p[3] = s[3];
          now.push(p);
        }
      }
      if (was) for (const p of was.l) write(p, family, turn, off);
      open.set(id, { k, l: now });
    }
  for (const [id, { l }] of open) for (const p of l) write(p, ...partsOf(id));
  for (const v of g.bars ?? []) walls.push(v); // rails: Shape.bar()
  const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
    see = (...p) => p.forEach((v, k) => ((box[k] = min(box[k], v)), (box[k + 3] = max(box[k + 3], v))));
  for (let i = 0; i < walls.length; i += 6) {
    see(walls[i], walls[i + 4], walls[i + 1]);
    see(walls[i + 2], walls[i + 5], walls[i + 3]);
  }
  for (let i = 0; i < F.length; i += 3) see(F[i], F[i + 1], F[i + 2]);
  return { walls: new Float32Array(walls), floors: new Float32Array(F), kinds: new Uint8Array(K), box };
}
