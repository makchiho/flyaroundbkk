// What you stand on and bump into, read off a modelled shape: walls from upright faces, floors from level ones.
// Walls are cut into layers 40 cm high, and in each layer the faces that lie on one line are joined: so a doorway stays open, however the
// wall round it is divided into triangles. Pure sums: runs in the worker (smith.js) and in Node.
import { M } from './mats.js';
const SOFT = new Set([M.leaf, M.cloth, M.water, M.lamp, M.neon, M.rope, M.thatch]);
const kindOf = (m) => (m === M.teak || m === M.bamboo || m === M.carving || m === M.lattice ? 1 : m === M.iron || m === M.steel || m === M.metal ? 2 : m === M.lawn || m === M.mud ? 3 : m === M.sand || m === M.gravel ? 4 : 0); // prettier-ignore
const LAYER = 0.4,
  CELL = 3,
  TALL = 2.4, // nobody bumps into what hangs higher than this over every floor
  LENS = 3.7, // and the camera behind somebody goes no higher
  { floor, max, min, hypot, round, abs, PI, atan2, cos, sin, sign } = Math;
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
// every triangle that is hard: corners, normal, breadth, stuff. only: nothing but what is laid to be walked on (Shape.tread)
function* hard(g, only) {
  const { P, I, soft, tread } = g;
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
    yield [a, b, c, nx / l, ny / l, nz / l, l / long, mat];
  }
}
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
  const P = g.P;
  for (const [a, b, c, , ny, , breadth] of hard(g))
    if (ny > 0.8 && breadth > 0.25)
      S.put(min(P[a], P[b], P[c]), min(P[a + 2], P[b + 2], P[c + 2]), max(P[a], P[b], P[c]), max(P[a + 2], P[b + 2], P[c + 2]), (P[a + 1] + P[b + 1] + P[c + 1]) / 3); // prettier-ignore
  return S;
}
// a line on the plan: its normal, from its number
const lineOf = (family, turn) => {
  const w = (turn * PI) / 90;
  return family ? [-sin(w), cos(w)] : [cos(w), sin(w)];
};
/** -> { walls, floors, kinds, box } as js/play/solid.js takes them, in metres of the place. S: Stands of the whole place, if there is one;
 *  only: just the paving */
export function solids(g, S = new Stands(), only = false) {
  const P = g.P,
    F = [],
    K = [],
    L = new Map(); // layer and line -> [[from, to, low, high], ...] // prettier-ignore
  if (!only) stands(g, S);
  for (const [a, b, c, nx, ny, nz, breadth, mat] of hard(g, only)) {
    if (ny > 0.62) {
      if (breadth < (only ? 0.01 : 0.08)) continue;
      for (const p of [a, b, c]) F.push(P[p], P[p + 1], P[p + 2]);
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
      let q = null, r = null; // prettier-ignore
      for (const [m, n] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        // prettier-ignore
        const p = P[m + 1] - y, o = P[n + 1] - y; // prettier-ignore
        if (p > 0 === o > 0) continue;
        const t = p / (p - o), s = [P[m] + (P[n] - P[m]) * t, P[m + 2] + (P[n + 2] - P[m + 2]) * t]; // prettier-ignore
        if (q) r = s;
        else q = s;
      }
      if (!r) continue;
      const off = round((q[0] * ax + q[1] * az) * 10), key = `${k},${family},${turn},${off}`, u = q[1] * ax - q[0] * az, v = r[1] * ax - r[0] * az; // prettier-ignore
      let l = L.get(key);
      if (!l) L.set(key, (l = []));
      l.push([min(u, v), max(u, v), max(lo, k * LAYER), min(hi, (k + 1) * LAYER)]);
    }
  }
  // joined along the line, then from layer to layer
  const open = new Map(), walls = []; // prettier-ignore
  const keys = [...L.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => a[0] - b[0]);
  const write = ([u, v, lo, hi], family, turn, off) => {
    const [ax, az] = lineOf(family, turn), d = off / 10; // prettier-ignore
    walls.push(ax * d - az * u, az * d + ax * u, ax * d - az * v, az * d + ax * v, lo, hi);
  };
  for (const [k, family, turn, off] of keys) {
    const J = [];
    for (const s of L.get(`${k},${family},${turn},${off}`).sort((a, b) => a[0] - b[0])) {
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
    const id = `${family},${turn},${off}`, was = open.get(id), now = []; // prettier-ignore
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
  for (const [id, { l }] of open) for (const p of l) write(p, ...id.split(',').map(Number));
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
