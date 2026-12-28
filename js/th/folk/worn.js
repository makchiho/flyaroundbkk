// What people wear over their clothes: hats, collars, buttons, belts, aprons, vests, bags and their straps. Laid on a body that
// js/play/hero/build.js has made and dressed, so that everything lies on the cloth, moves with it and is drawn with it.
//   const A = wear(make(look, detail), look.on, detail);    on: { hat, collar, buttons, belt, vest, border, sash, face, gear }, all optional
// Body space: x to the person's left, y up, z the way they face, metres. Runs in the tailor's worker and in Node.
import { STUFF, SLOT, ribbon, smooth } from '../../play/hero/build.js';
import { BONE } from '../../play/hero/rig.js';
import { HEAD } from '../../play/hero/face.js';
import { lines, net } from '../../play/hero/mesh.js';
import { cross, sub } from '../../play/hero/maths.js';
import { brick, melt } from '../../play/hero/shapes.js';

const { sin, cos, abs, min, max, hypot, atan2, round, PI } = Math,
  TAU = 2 * PI,
  H = HEAD[1];
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x)),
  unit = (v) => {
    const l = hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
const ARM = new Set(
  ['arm', 'midArm', 'armT', 'fore', 'midElbow', 'foreT', 'hand'].flatMap((n) => [BONE[n + 'L'], BONE[n + 'R']]),
);

// a body seen from an upright axis: how far out it stands, by height and direction (0 in front, plus to the person's left)
class Round {
  constructor({ pos }, list, from, to, step, cols, z0) {
    const rows = Math.ceil((to - from) / step) + 1,
      R = new Float32Array(rows * cols);
    Object.assign(this, { from, step, rows, cols, R });
    for (const i of list) {
      const x = pos[i * 3],
        y = pos[i * 3 + 1],
        z = pos[i * 3 + 2] - z0;
      if (y < from || y > to) continue;
      const c = round((atan2(x, z) / TAU) * cols + cols) % cols,
        k = clamp(round((y - from) / step), 0, rows - 1) * cols + c;
      R[k] = max(R[k], hypot(x, z));
    }
    // gaps are filled from the neighbours
    for (let k = 0; k < 14; k++) {
      const was = R.slice();
      for (let j = 0; j < rows; j++)
        for (let c = 0; c < cols; c++) {
          if (was[j * cols + c]) continue;
          let s = 0,
            m = 0;
          for (const [dj, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const v = was[clamp(j + dj, 0, rows - 1) * cols + ((c + dc + cols) % cols)];
            if (v) ((s += v), m++);
          } // prettier-ignore
          if (m) R[j * cols + c] = s / m;
        }
    }
  }
  at(y, a) {
    const { R, cols, rows } = this,
      j = clamp((y - this.from) / this.step, 0, rows - 1.001),
      c = (((a / TAU) * cols) % cols) + cols,
      j0 = j | 0,
      c0 = c | 0,
      v = (p, q) => R[p * cols + (q % cols)];
    return mix(mix(v(j0, c0), v(j0, c0 + 1), c - c0), mix(v(j0 + 1, c0), v(j0 + 1, c0 + 1), c - c0), j - j0);
  }
}
class Dresser {
  constructor(A, detail) {
    this.A = A;
    this.detail = detail;
    this.parts = [];
    const { pos, info, bones, shares } = A,
      n = pos.length / 3;
    // what lies on the trunk: cloth, and the skin of the neck
    this.under = [];
    for (let i = 0; i < n; i++) {
      const slot = info[i * 4 + 1],
        y = pos[i * 3 + 1];
      if (y < 0.45 || y > 1.53 || !(slot === SLOT.top || slot === SLOT.legs || slot === SLOT.body)) continue;
      let arm = 0;
      for (let k = 0; k < 4; k++) if (ARM.has(bones[i * 4 + k])) arm += shares[i * 4 + k];
      if (arm < 150) this.under.push(i);
    }
    this.trunk = new Round(A, this.under, 0.45, 1.55, 0.02, 48, -0.02);
  }
  /** how far from the axis the cloth stands at height y in direction a */
  out(y, a) {
    return this.trunk.at(y, a);
  }
  /** the same, but safely outside the folds round there, for what lies across them */
  over(y, a) {
    let r = 0;
    for (const dy of [-0.025, 0, 0.025]) for (const da of [-0.14, 0, 0.14]) r = max(r, this.trunk.at(y + dy, a + da));
    return r + (this.detail > 0.25 ? 0.002 : 0.005);
  }
  /** the same for the face */
  brow(y, a) {
    if (!this.face) {
      const { info, pos } = this.A,
        list = [];
      for (let i = 0; i < pos.length / 3; i++) if (info[i * 4 + 1] === SLOT.face || info[i * 4 + 1] === SLOT.body) list.push(i);
      this.face = new Round(this.A, list, H - 0.16, H + 0.05, 0.0085, 40, 0);
    }
    return this.face.at(y, a);
  }
  nearest(p) {
    const { pos } = this.A;
    let best = 1e9,
      at = 0;
    for (const i of this.under) {
      const d = (pos[i * 3] - p[0]) ** 2 + (pos[i * 3 + 1] - p[1]) ** 2 + (pos[i * 3 + 2] - p[2]) ** 2;
      if (d < best) ((best = d), (at = i));
    }
    return at;
  }
  /** the place `off` above the cloth nearest to p, and the way out there */
  cling(p, off = 0.004) {
    const { pos, nrm } = this.A,
      i = this.nearest(p),
      n = unit([nrm[i * 4], nrm[i * 4 + 1], nrm[i * 4 + 2]]),
      h = [0, 1, 2].reduce((s, k) => s + (p[k] - pos[i * 3 + k]) * n[k], 0);
    return { p: p.map((q, k) => q + n[k] * (off - h)), n, i };
  }
  /** m: { P, N, I }; o: { stuff, slot, uv, ao, hem, extra, hold }. hold: [[bone, share], ...], or nothing: it goes with the cloth below it */
  add(m, stuff, slot, o = {}) {
    const n = m.P.length / 3,
      { A } = this,
      q = { m, n, stuff, slot, ...o, like: null };
    if (!o.hold)
      q.like = Int32Array.from(
        { length: n },
        (_, i) => o.like?.[i] ?? this.nearest([m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]),
      );
    void A;
    this.parts.push(q);
  }
  /** a strap along points close to the body; the ones marked by a fourth number keep their place */
  strap(pts, width, slot, { off = 0.0055, n = 22, thick = 0.0022, stuff = STUFF.strap, hold = null } = {}) {
    const line = smooth(
        pts.map((p) => p.slice(0, 3)),
        n,
      ).map((p, i, all) => {
        const free = pts[round((i / (all.length - 1)) * (pts.length - 1))][3],
          c = this.cling(p, off + (this.deep ?? 0));
        return free ? { p, n: c.n } : c;
      }),
      // evened out, so that it does not follow every fold below
      even = line.map((q, i) => {
        const a = line[max(0, i - 1)],
          b = line[min(line.length - 1, i + 1)];
        return { p: q.p.map((v, k) => (v * 2 + a.p[k] + b.p[k]) / 4), n: unit(q.n.map((v, k) => v * 2 + a.n[k] + b.n[k])) };
      }),
      over = off + (this.deep ?? 0),
      // and lifted again until neither its middle nor its edges lie in the cloth
      clear = even.map((q, i) => {
        if (pts[round((i / (even.length - 1)) * (pts.length - 1))][3]) return q;
        const t = sub(even[min(even.length - 1, i + 1)].p, even[max(0, i - 1)].p),
          side = unit(cross(t, q.n)),
          wide = typeof width === 'function' ? width(i / (even.length - 1)) : width;
        let up = 0;
        for (const e of [0, 0.5, -0.5]) {
          const p = q.p.map((v, k) => v + side[k] * e * wide),
            c = this.cling(p, over);
          up = max(
            up,
            [0, 1, 2].reduce((s, k) => s + (c.p[k] - p[k]) * q.n[k], 0),
          );
        }
        return { p: q.p.map((v, k) => v + q.n[k] * min(up, 0.02)), n: q.n };
      }),
      m = ribbon(clear, width, thick);
    this.add(m, stuff, slot, { uv: (i) => m.uvs[i], hold, ao: () => 0.9 });
  }
  /**
   * a second layer over a garment, `off` metres further out: the part of it where every f(x, y, z) of `keep` is above 0. Each f is the
   * distance to an edge; one by one they may cut a strip out of the middle of large triangles.
   */
  layer(from, keep, off, stuff, slot) {
    const { A } = this,
      { pos, nrm, uv, info, index } = A,
      P = [],
      N = [],
      I = [],
      like = [],
      at = [],
      hem = [],
      seen = new Map(),
      corners = new Map();
    const corner = (i) => {
        if (!corners.has(i)) {
          const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
          corners.set(i, { i, p, n: unit([nrm[i * 4], nrm[i * 4 + 1], nrm[i * 4 + 2]]), u: [uv[i * 2], uv[i * 2 + 1]] });
        }
        return corners.get(i);
      },
      between = (a, b, t) => {
        const l = (x, y) => x.map((v, j) => mix(v, y[j], t));
        return { i: t < 0.5 ? a.i : b.i, p: l(a.p, b.p), n: unit(l(a.n, b.n)), u: l(a.u, b.u) };
      },
      point = (q) => {
        const key = q.p.map((v) => round(v * 2e4)).join();
        if (!seen.has(key)) {
          seen.set(key, like.length);
          P.push(...q.p.map((v, k) => v + q.n[k] * off));
          N.push(...q.n);
          at.push(q.u);
          like.push(q.i);
          hem.push(max(0, min(...keep.map((f) => f(...q.p)))));
        }
        return seen.get(key);
      };
    const g = A.groups.find((q) => q.kind === 1);
    if (!g) return;
    for (let t = g.start; t < g.start + g.count; t += 3) {
      const ids = [index[t], index[t + 1], index[t + 2]];
      if (!ids.every((i) => info[i * 4 + 1] === from) || !ids.some((i) => info[i * 4 + 2] > 0)) continue; // not the folded edges
      let poly = ids.map(corner);
      for (const f of keep) {
        const d = poly.map((q) => f(...q.p)),
          next = [];
        poly.forEach((a, k) => {
          const e = (k + 1) % poly.length;
          if (d[k] > 0) next.push(a);
          if (d[k] > 0 !== d[e] > 0) next.push(between(a, poly[e], d[k] / (d[k] - d[e])));
        });
        poly = next;
        if (poly.length < 3) break;
      }
      if (poly.length < 3) continue;
      const v = poly.map(point);
      for (let k = 2; k < v.length; k++)
        if (v[0] !== v[k - 1] && v[k] !== v[k - 1] && v[0] !== v[k]) I.push(v[0], v[k - 1], v[k]);
    }
    if (!I.length) return;
    this.add({ P, N, I }, stuff, slot, { like, uv: (i) => at[i], hem: (i) => hem[i], extra: (i) => info[like[i] * 4 + 3], ao: () => 0.95 }); // prettier-ignore
  }
  /** takes away what hangs of the shirt below y: it is in the waistband */
  tuck(y) {
    const { A } = this,
      { info, pos, index } = A,
      g1 = A.groups.find((g) => g.kind === 1),
      end = g1.start + g1.count,
      keep = [];
    for (let t = g1.start; t < end; t += 3) {
      const q = [index[t], index[t + 1], index[t + 2]];
      if (!q.every((i) => info[i * 4 + 1] === SLOT.top && pos[i * 3 + 1] < y)) keep.push(...q);
    }
    const I = new index.constructor(index.length - g1.count + keep.length);
    I.set(index.subarray(0, g1.start));
    I.set(keep, g1.start);
    I.set(index.subarray(end), g1.start + keep.length);
    this.A = {
      ...A,
      index: I,
      groups: A.groups.map((g) => (g === g1 ? { ...g, count: keep.length } : g.start >= end ? { ...g, start: g.start - g1.count + keep.length } : g)),
    }; // prettier-ignore
  }
  /** everything into one set of arrays again; the new parts are drawn with the cloth */
  pack() {
    const { A, parts } = this;
    if (!parts.length) return A;
    const n0 = A.pos.length / 3,
      n = n0 + parts.reduce((s, p) => s + p.n, 0),
      more = parts.reduce((s, p) => s + p.m.I.length, 0),
      B = { ...A };
    for (const [k, w] of [['pos', 3], ['nrm', 4], ['uv', 2], ['bones', 4], ['shares', 4], ['info', 4], ['foldA', 4], ['foldB', 4], ['turnA', 4], ['turnB', 4]]) {
      B[k] = new A[k].constructor(n * w);
      B[k].set(A[k]);
    } // prettier-ignore
    const g1 = A.groups.find((g) => g.kind === 1),
      cutAt = g1.start + g1.count;
    B.index = new A.index.constructor(A.index.length + more);
    B.index.set(A.index.subarray(0, cutAt));
    B.index.set(A.index.subarray(cutAt), cutAt + more);
    B.groups = A.groups.map((g) => ({ ...g, start: g.start >= cutAt ? g.start + more : g.start, count: g === g1 ? g.count + more : g.count })); // prettier-ignore
    let v = n0,
      q = cutAt;
    for (const p of parts) {
      B.pos.set(p.m.P, v * 3);
      for (let i = 0; i < p.n; i++) {
        const j = (v + i) * 4;
        for (let k = 0; k < 3; k++) B.nrm[j + k] = clamp(round(p.m.N[i * 3 + k] * 127), -127, 127);
        B.nrm[j + 3] = round(clamp(p.ao ? p.ao(i) : 1) * 127);
        B.info[j] = p.stuff;
        B.info[j + 1] = p.slot;
        B.info[j + 2] = p.hem ? min(255, p.hem(i) * 4000) : 255;
        B.info[j + 3] = p.extra ? clamp(p.extra(i), 0, 255) : 0;
        const u = p.uv ? p.uv(i) : [p.m.P[i * 3], p.m.P[i * 3 + 1]];
        B.uv[(v + i) * 2] = u[0];
        B.uv[(v + i) * 2 + 1] = u[1];
        if (p.like) {
          const f = p.like[i] * 4;
          for (const k of ['bones', 'shares', 'foldA', 'foldB', 'turnA', 'turnB'])
            for (let e = 0; e < 4; e++) B[k][j + e] = A[k][f + e];
        } else {
          let left = 255;
          const h = typeof p.hold === 'function' ? p.hold(i) : p.hold;
          for (let e = 3; e >= 0; e--) {
            const w = h[e] ? (e ? round(h[e][1] * 255) : left) : 0;
            B.bones[j + e] = h[e] ? (BONE[h[e][0]] ?? h[e][0]) : 0;
            B.shares[j + e] = max(0, w);
            left -= w;
          }
        }
      }
      for (let i = 0; i < p.m.I.length; i++) B.index[q + i] = p.m.I[i] + v;
      v += p.n;
      q += p.m.I.length;
    }
    return B;
  }
}
// ---- shapes ----
/** a sheet of rows x cols points, f(v, u) -> [x, y, z]; normals from the sheet itself, `flip` if they point the wrong way */
function sheet(rows, cols, f, { flip = false, round: closed = false } = {}) {
  const P = [],
    N = [],
    I = [],
    uv = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) P.push(...f(i / rows, j / cols));
  const at = (i, j) => {
    const k = (clamp(i, 0, rows) * (cols + 1) + (closed ? (j + cols) % cols : clamp(j, 0, cols))) * 3;
    return [P[k], P[k + 1], P[k + 2]];
  };
  let v = 0;
  for (let i = 0; i <= rows; i++) {
    let u = 0;
    for (let j = 0; j <= cols; j++) {
      const a = at(i + 1, j),
        b = at(i - 1, j),
        c = at(i, j + 1),
        d = at(i, j - 1),
        s = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        t = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      let n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      if (hypot(...n) < 1e-9) n = [0, 1, 0];
      n = unit(n).map((q) => (flip ? -q : q));
      N.push(...n);
      if (j) u += hypot(...at(i, j).map((q, k) => q - at(i, j - 1)[k]));
      uv.push([u, v]);
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j,
          w = q + cols + 1;
        flip ? I.push(q, q + 1, w, w, q + 1, w + 1) : I.push(q, w, q + 1, q + 1, w, w + 1);
      }
    }
    if (i < rows) v += hypot(...at(i, 0).map((q, k) => q - at(i + 1, 0)[k]));
  }
  return { P, N, I, uv };
}
const HOLD = [['head', 1]];
// rows of [size (1 = round the skull), height over the eyes, brim: metres outward]; a: 0 in front
const HATS = {
  cap: { rows: [[0.02, 0.1245], [0.4, 0.122], [0.7, 0.112], [0.89, 0.092], [0.985, 0.065], [1.015, 0.038], [1.015, 0.03], [0.96, 0.035]], peak: 0.074, stuff: 'linen' },
  backcap: { rows: [[0.02, 0.1245], [0.4, 0.122], [0.7, 0.112], [0.89, 0.092], [0.985, 0.065], [1.015, 0.038], [1.015, 0.03], [0.96, 0.035]], peak: 0.074, back: true, stuff: 'linen' },
  bucket: { rows: [[0.02, 0.136], [0.6, 0.134], [0.84, 0.122], [0.95, 0.085], [1.0, 0.045], [1.0, 0.04, 0.012], [1.0, 0.012, 0.042], [1.0, 0.008, 0.041], [0.97, 0.036]], stuff: 'linen' },
  sun: { rows: [[0.02, 0.142], [0.5, 0.139], [0.82, 0.121], [0.97, 0.08], [1.02, 0.045], [1.02, 0.036, 0.03], [1.02, 0.02, 0.085], [1.02, 0.013, 0.108], [1.02, 0.01, 0.107], [0.98, 0.036]], stuff: 'straw', band: true },
  ngob: { rows: [[0.02, 0.178], [0.62, 0.174], [0.8, 0.166], [0.86, 0.15], [1.08, 0.118], [1.2, 0.098, 0.03], [1.2, 0.068, 0.085], [1.2, 0.046, 0.12], [1.2, 0.04, 0.119], [1.18, 0.09, 0.02]], stuff: 'straw' },
  crown: { rows: [[0.02, 0.36], [0.07, 0.3], [0.12, 0.262], [0.3, 0.226], [0.31, 0.216], [0.24, 0.208], [0.54, 0.168], [0.55, 0.157], [0.46, 0.149], [0.8, 0.112], [0.82, 0.098], [0.76, 0.09], [1.0, 0.066], [1.16, 0.056], [1.18, 0.042], [1.03, 0.032], [0.98, 0.034]], stuff: 'metal' },
  kapiyoh: { rows: [[0.02, 0.137], [0.5, 0.135], [0.78, 0.126], [0.92, 0.1], [0.985, 0.068], [1.012, 0.054], [1.012, 0.047], [0.97, 0.05]], stuff: 'linen' },
  hardhat: { rows: [[0.02, 0.158], [0.4, 0.154], [0.72, 0.138], [0.94, 0.105], [1.05, 0.06], [1.07, 0.038], [1.07, 0.034, 0.014], [1.07, 0.031, 0.013], [1.0, 0.036]], peak: 0.04, stuff: 'plastic' },
}; // prettier-ignore
/** hair is pressed flat from this height over the eyes up; for look.head.brim */
export const BRIM = { cap: 0.03, backcap: 0.03, bucket: 0.035, sun: 0.036, ngob: 0.09, hardhat: 0.03, crown: 0.035, kapiyoh: 0.05 };
function hat(D, kind) {
  const h = HATS[kind],
    cols = D.detail > 0.25 ? 36 : 20,
    n = h.rows.length - 1,
    tilt = (y, z) => y + 0.13 * z, // lower at the back
    ring = (a, [r, y, out = 0]) => {
      const x = sin(a) * (r * 0.084 + out),
        z = cos(a) * (r * 0.1105 + out);
      return [x, H + tilt(y, z) - (out ? 0.12 * out * (1 - abs(cos(a))) : 0), z - 0.016];
    },
    m = sheet(n, cols, (v, u) => ring(u * TAU, h.rows[round(v * n)]), { round: true });
  D.add(m, STUFF[h.stuff], SLOT.hat, { hold: HOLD, uv: (i) => m.uv[i], ao: (i) => (((i / (cols + 1)) | 0) >= n - 1 ? 0.3 : 1) });
  if (h.peak) {
    const edge = h.rows[5],
      p = sheet(
        5,
        10,
        (v, u) => {
          const a = (u * 2 - 1) * 1.02,
            b = ring(h.back ? a + PI : a, [edge[0] * 1.0, edge[1] - 0.001]),
            t = v < 0.79 ? v / 0.8 : v < 0.99 ? 1 : 0.0, // there, the rim, and back below
            l = h.peak * cos(a * 1.35) ** 0.6 * t;
          return [
            b[0] * (1 + 0.12 * t),
            b[1] - 0.32 * l - 0.12 * abs(sin(a)) ** 2 * t * 0.1 - (v > 0.79 ? 0.0035 : 0),
            b[2] + (h.back ? -l : l),
          ];
        },
        { flip: false },
      );
    D.add(p, STUFF[h.stuff], SLOT.hat, { hold: HOLD, uv: (i) => p.uv[i], ao: (i) => (((i / 11) | 0) > 4 ? 0.4 : 1) });
  }
  if (h.band) {
    const b = sheet(1, cols, (v, u) => ring(u * TAU, [1.03 - 0.02 * v, 0.046 + 0.024 * v]), { round: true, flip: true });
    D.add(b, STUFF.linen, SLOT.trim, { hold: HOLD, uv: (i) => b.uv[i] });
  }
}
// a shirt's collar: up the neck, a sharp fold, and down to its two points
function collar(D, soft) {
  const cols = D.detail > 0.25 ? 28 : 16,
    gap = soft ? 0.24 : 0.17,
    rows = 6,
    long = soft ? 0.8 : 1;
  const base = Array.from({ length: cols + 1 }, (_, j) => {
    const a = mix(gap, TAU - gap, j / cols),
      c = cos(a),
      f = ss(-0.2, 1, c),
      y = mix(1.488, 1.424, f),
      q = [sin(a) * 0.071, y, (c > 0 ? 0.086 : 0.05) * c - 0.034 + (y - 1.47) * 0.4],
      k = D.cling(q, 0.002);
    return { a, f, p: k.p, i: k.i };
  });
  const like = [],
    m = sheet(rows, cols, (v, u) => {
      const j = round(u * cols),
        { a, f, p, i } = base[j],
        o = [sin(a), 0, cos(a)],
        k = round(v * rows),
        up = mix(0.03, 0.023, f),
        point = ss(0.55, 0.98, f), // the tips at the front
        move = (r, y) => [p[0] + o[0] * r, p[1] + y, p[2] + o[2] * r];
      like.push(i);
      if (k === 0) return move(0, -0.003);
      if (k === 1) return move(-0.004, up * 0.6);
      if (k === 2) return move(-0.0035, up);
      const top = move(0.0005, up + 0.0008);
      if (k === 3) return top;
      // down on to the shirt, the points drawn a little outwards
      const s = Math.sign(sin(a)) * 0.016 * point,
        far = [p[0] + o[0] * 0.014 + s, p[1] - mix(0.014, 0.026, f) - 0.026 * point * long, p[2] + o[2] * 0.012],
        tip = D.cling(far, 0.0035).p;
      if (k === 4) return top.map((q, e) => mix(q, tip[e], 0.5) + o[e] * 0.0035);
      return k === 5 ? tip : tip.map((q, e) => q - o[e] * 0.0025 - (e === 1 ? 0.0008 : 0));
    });
  const row = (i) => (i / (cols + 1)) | 0;
  D.add(m, STUFF.linen, SLOT.top, { like, uv: (i) => m.uv[i], ao: (i) => [0.4, 0.6, 0.85, 1, 1, 0.95, 0.35][row(i)], hem: (i) => [1, 1, 1, 0.045, 0.024, 0.0005, 0][row(i)] }); // prettier-ignore
}
function buttons(D, from = 1.39, to = 0.93, step = 0.082) {
  D.layer(
    SLOT.top,
    [(x, y, z) => z, (x, y) => y - to + 0.03, (x) => 0.0155 - x, (x) => 0.0155 + x],
    0.0014,
    STUFF.linen,
    SLOT.top,
  );
  if (D.detail < 0.25) return;
  for (let y = from; y > to; y -= step) {
    const { p, n } = D.cling([0, y, D.out(y, 0) - 0.02], 0.0022),
      r = 0.0052,
      P = [...p.map((q, k) => q + n[k] * 0.0016)],
      N = [...n],
      I = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        d = [cos(a), sin(a), 0];
      P.push(p[0] + d[0] * r, p[1] + d[1] * r, p[2] - (d[1] * r * n[1]) / max(n[2], 0.3));
      N.push(...unit([n[0] + d[0], n[1] + d[1], n[2]]));
      I.push(0, 1 + i, 1 + ((i + 1) % 9));
    }
    D.add({ P, N, I }, STUFF.plastic, SLOT.hat); // that slot is free but for the few who wear a hat with a shirt
  }
}
function belt(D) {
  D.tuck(0.966);
  const cols = D.detail > 0.25 ? 40 : 24,
    r = (a) => max(D.over(0.945, a), D.out(0.985, a) - 0.004) + 0.0015,
    m = sheet(3, cols, (v, u) => {
      const a = u * TAU,
        k = round(v * 3),
        y = 0.982 - 0.036 * [0, 0.05, 0.95, 1][k],
        q = r(a) + [-0.004, 0, 0, -0.004][k];
      return [sin(a) * q, y - 0.008 * cos(a), cos(a) * q - 0.02];
    }, { round: true }); // prettier-ignore
  D.add(m, STUFF.leather, SLOT.lining, { uv: (i) => m.uv[i] });
  const z = r(0) - 0.02,
    b = net((x, y, q) => max(brick(x, y, q, 0, 0.956, z + 0.002, 0.021, 0.02, 0.0025, 0.002), -brick(x, y, q, 0, 0.956, z, 0.0145, 0.0135, 0.02, 0.002)), lines(-0.025, 0.026, 0.0045), lines(0.93, 0.982, 0.0045), lines(z - 0.006, z + 0.009, 0.003)); // prettier-ignore
  if (D.detail > 0.25) D.add(b, STUFF.metal, SLOT.sole);
}
// the vest of the riders at the corner: over the shirt, open in front, with two bright bands
function vest(D) {
  const shape = [
    (x, y) => 0.142 - 0.02 * ss(1.4, 1.3, y) + 0.09 * ss(1.24, 1.14, y) - abs(x), // the holes for the arms
    (x, y, z) => (z > 0 ? abs(x) - 0.007 - 0.055 * ss(1.24, 1.44, y) : 1),
    (x, y) => y - 0.93,
  ];
  D.layer(SLOT.top, shape, 0.0075, STUFF.sport, SLOT.gear);
  D.deep = 0.009; // a strap goes over it
  for (const y0 of [1.03, 1.17]) D.layer(SLOT.top, [...shape, (x, y) => 0.02 - (y - y0), (x, y) => 0.02 + (y - y0)], 0.0088, STUFF.plastic, SLOT.trim); // prettier-ignore
}
// woven bands: down the front, round the hem and the sleeves, and round the skirt
function border(D) {
  const band = (keep, slot = SLOT.top) => D.layer(slot, keep, D.detail > 0.25 ? 0.0022 : 0.0045, STUFF.linen, SLOT.trim),
    arm = (x, y) => (abs(x) - 0.2) * 0.66 - (y - 1.4) * 0.75; // metres down the sleeve, near enough
  band([(x, y, z) => z, (x) => 0.021 - x, (x) => 0.021 + x, (x, y) => 1.455 - y]);
  band([(x) => 0.24 - abs(x), (x, y) => 0.955 - y, (x, y) => y - 0.905]);
  band([(x) => abs(x) - 0.2, (x, y) => arm(x, y) - 0.13, (x, y) => 0.165 - arm(x, y)]);
  for (const [a, b] of [[0.19, 0.235], [0.26, 0.275], [0.3, 0.345]]) band([(x, y) => y - a, (x, y) => b - y], SLOT.legs); // prettier-ignore
}
// a pleated silk cloth over the left shoulder, as dancers wear it
// a gold belt, and for her a cloth over the left shoulder
function sash(D, how) {
  // the second robe of a monk, folded lengthwise to a hand's breadth, hangs over the left shoulder to the waist in front and behind
  if (how === 'folded')
    return D.strap([[0.075, 0.93, 0.15], [0.075, 1.1, 0.15], [0.078, 1.28, 0.13], [0.09, 1.4, 0.08], [0.1, 1.465, -0.02], [0.09, 1.38, -0.11], [0.082, 1.2, -0.14], [0.08, 1.02, -0.14]], 0.125, SLOT.top, { off: 0.009, thick: 0.009, n: 40, stuff: STUFF.linen }); // prettier-ignore
  if (how !== 'waist') D.strap([[-0.13, 1.0, 0.09], [-0.06, 1.14, 0.13], [0.03, 1.28, 0.13], [0.09, 1.4, 0.08], [0.1, 1.465, -0.02], [0.09, 1.38, -0.11], [0.085, 1.2, -0.14], [0.085, 1.0, -0.13], [0.09, 0.8, -0.15, 1], [0.09, 0.62, -0.16, 1]], (t) => mix(0.1, 0.13, ss(0.5, 0.9, t)), SLOT.trim, { off: 0.007, thick: 0.004, n: 40, stuff: STUFF.linen }); // prettier-ignore
  D.tuck(0.96);
  // the belt lies on the cloth and follows its folds
  D.layer(SLOT.top, [(x) => 0.24 - abs(x), (x, y) => y - 0.985, (x, y) => 1.035 - y], D.detail > 0.25 ? 0.004 : 0.007, STUFF.metal, SLOT.trim); // prettier-ignore
}
// what a dancer wears besides: a garland round the bun, gold flowers that stand above it, a necklace
function jewels(D, how) {
  const { pos, info } = D.A,
    band = (slot, keep, off = 0.0026) => D.layer(slot, keep, D.detail > 0.25 ? off : off + 0.003, STUFF.linen, SLOT.trim);
  if (how === 'he') {
    // a cloth tied round the brow, gold braid on the sleeves
    const y0 = H + 0.052,
      cols = D.detail > 0.25 ? 36 : 20,
      far = new Float32Array(cols);
    for (let i = 0; i < pos.length / 3; i++)
      if (abs(pos[i * 3 + 1] - y0) < 0.02 && (info[i * 4 + 1] === SLOT.hair || info[i * 4 + 1] === SLOT.face)) {
        const a = ((Math.atan2(pos[i * 3], pos[i * 3 + 2]) / TAU) * cols + cols) % cols | 0; // prettier-ignore
        for (const j of [a, (a + 1) % cols]) far[j] = max(far[j], Math.hypot(pos[i * 3], pos[i * 3 + 2]));
      }
    for (let j = 0; j < cols; j++) far[j] ||= max(far[(j + 1) % cols], far[(j + cols - 1) % cols], 0.085);
    const m = sheet(3, cols, (v, u) => {
      const j = Math.round(u * cols) % cols,
        q = (far[(j + cols - 1) % cols] + 2 * far[j] + far[(j + 1) % cols]) / 4 + 0.003 + 0.002 * sin(v * PI);
      return [sin(u * TAU) * q, y0 + mix(0.016, -0.016, v), cos(u * TAU) * q];
    });
    D.add(m, STUFF.linen, SLOT.trim, { hold: () => [['head', 1]], ao: () => 0.95 });
    const arm = (x, y) => (abs(x) - 0.2) * 0.66 - (y - 1.4) * 0.75;
    band(SLOT.top, [(x) => abs(x) - 0.2, (x, y) => arm(x, y) - 0.12, (x, y) => 0.15 - arm(x, y), (x, y) => y - 1.24]);
    return;
  }
  // gold woven into the skirt: a broad hem and thin lines above it
  for (const [a, b] of [[0.13, 0.235], [0.255, 0.27], [0.3, 0.308], [0.64, 0.65], [0.665, 0.67]]) band(SLOT.legs, [(x, y) => y - a, (x, y) => b - y]); // prettier-ignore
  const back = [];
  let z0 = 9;
  for (let i = 0; i < pos.length / 3; i++) if (info[i * 4 + 1] === SLOT.hair) (back.push(i), (z0 = min(z0, pos[i * 3 + 2])));
  const knot = back.filter((i) => pos[i * 3 + 2] < z0 + 0.035);
  if (!knot.length) return;
  const mid = [0, 1, 2].map((k) => knot.reduce((s, i) => s + pos[i * 3 + k], 0) / knot.length),
    way = unit([0, mid[1] - (H + 0.02), mid[2]]), // out of the head
    up = unit([0, way[2] * -1, way[1]]),
    hold = () => [['head', 1]],
    fine = D.detail > 0.25;
  const on = (a, r, o) => [sin(a) * r, 0, 0].map((v, k) => mid[k] + (k ? 0 : v) + up[k] * cos(a) * r + way[k] * o);
  // blossoms in a ring at the foot of the bun
  const ring = sheet(fine ? 8 : 5, fine ? 72 : 30, (v, u) => {
    const a = u * TAU,
      b = v * TAU,
      r = 0.0125 * (1 + 0.28 * sin(a * 12) + 0.12 * sin(a * 24 + b * 3));
    return on(a, 0.05 + cos(b) * r, -0.012 + sin(b) * r);
  });
  D.add(ring, STUFF.linen, SLOT.gear, { hold, ao: () => 0.92 });
  // seven gold flowers on stalks in a fan over it
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.36,
      c = on(a, 0.078 + 0.006 * cos(a * 3), 0.0);
    D.add(sheet(4, 7, (v, u) => {
      const b = u * TAU, r = 0.0095 * sin(v * PI); // prettier-ignore
      return [c[0] + cos(b) * r, c[1] + sin(b) * r, c[2] - 0.0095 * cos(v * PI)];
    }), STUFF.metal, SLOT.trim, { hold, ao: () => 1 }); // prettier-ignore
  }
  D.strap([[0, 1.485, -0.075], [0.066, 1.462, -0.03], [0.07, 1.43, 0.035], [0.04, 1.375, 0.09], [0, 1.352, 0.105], [-0.04, 1.375, 0.09], [-0.07, 1.43, 0.035], [-0.066, 1.462, -0.03], [0, 1.485, -0.075]], (u) => 0.007 + 0.011 * sin(u * PI) ** 6, SLOT.trim, { stuff: STUFF.metal, n: 34, off: 0.008 }); // prettier-ignore
}
function apron(D) {
  const rows = D.detail > 0.25 ? 16 : 9,
    cols = D.detail > 0.25 ? 18 : 10,
    place = (v, u) => {
      const y = mix(1.3, 0.56, v),
        w = mix(0.6, 1.3, ss(1.14, 1.0, y)),
        a = (u * 2 - 1) * w,
        // it hangs from what sticks out most
        r = max(D.over(max(y, 0.88), a), y < 1.05 ? D.over(1.0, a) : 0, y < 0.9 ? D.over(0.9, a) + (0.9 - y) * 0.05 : 0) + 0.006 + 0.007 * ss(1.06, 0.96, y) + 0.004 * sin(a * 11 + y * 3) * ss(1.0, 0.7, y); // prettier-ignore
      return [sin(a) * r, y, cos(a) * r - 0.02];
    },
    m = sheet(rows, cols, place),
    near = (i) => {
      const y = m.P[i * 3 + 1],
        x = m.P[i * 3],
        t = ss(0.88, 0.6, y) * 0.92,
        up = ss(0.98, 1.24, y),
        l = ss(-0.07, 0.07, x);
      return y > 0.97 ? [['chest', up], ['spine2', (1 - up) * 0.5], ['spine1', (1 - up) * 0.5]] : [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; // prettier-ignore
    },
    side = (i) => min((i % (cols + 1)) / cols, 1 - (i % (cols + 1)) / cols) * 0.3;
  D.add(m, STUFF.linen, SLOT.gear, { uv: (i) => m.uv[i], hold: near, hem: side, ao: () => 0.95 });
  // a pocket across the lap
  const p = sheet(3, 8, (v, u) => {
      const q = place((1.3 - mix(0.9, 0.74, v)) / 0.74, mix(0.24, 0.76, u)),
        l = hypot(q[0], q[2] + 0.02);
      return [q[0] * (1 + 0.004 / l), q[1], (q[2] + 0.02) * (1 + 0.004 / l) - 0.02];
    }), // prettier-ignore
    hold = (i) => {
      const x = p.P[i * 3],
        t = ss(0.88, 0.6, p.P[i * 3 + 1]) * 0.92,
        l = ss(-0.07, 0.07, x);
      return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; // prettier-ignore
    };
  D.add(p, STUFF.linen, SLOT.gear, {
    uv: (i) => p.uv[i],
    hold,
    hem: (i) => (i < 9 ? 0.001 : 0.02),
    ao: (i) => (i < 9 ? 0.6 : 0.95),
  });
  const z = place(0, 0.02),
    w = place((1.3 - 1.03) / 0.74, 0);
  D.strap([[z[0], z[1] - 0.012, z[2]], [-0.088, 1.4, 0.075], [-0.082, 1.465, 0.0], [0, 1.5, -0.085], [0.082, 1.465, 0.0], [0.088, 1.4, 0.075], [-z[0], z[1] - 0.012, z[2]]], 0.02, SLOT.gear, { stuff: STUFF.linen }); // prettier-ignore
  D.strap([[w[0], w[1], w[2]], [w[0] * 0.8, 1.035, -0.1], [0, 1.045, -0.16], [-w[0] * 0.8, 1.035, -0.1], [-w[0], w[1], w[2]]], 0.015, SLOT.gear, { stuff: STUFF.linen }); // prettier-ignore
}
// ---- before the eyes, over the mouth ----
function shades(D) {
  const z = (x) => 0.0985 - 3.1 * x * x,
    y0 = H + 0.001;
  for (const s of [1, -1]) {
    const lens = sheet(4, 8, (v, u) => {
      const a = (u - 0.5) * 2,
        b = (0.5 - v) * 2,
        x = 0.0325 + 0.0255 * a * (1 - 0.1 * b * b),
        y = 0.0195 * b * (1 - 0.22 * a * a) - 0.003 * a;
      return [s * x, y0 + y, z(x) + 0.0012 * (1 - a * a)];
    }, { flip: s < 0 }); // prettier-ignore
    D.add(lens, STUFF.glass, SLOT.under, { hold: HOLD });
    const arm = ribbon(smooth([[0.056, y0 + 0.011, z(0.056)], [0.0705, y0 + 0.011, 0.07], [0.0785, y0 + 0.008, 0.02], [0.081, y0 - 0.002, -0.014]], 8).map((q) => ({ p: [q[0] * s, q[1], q[2]], n: [s, 0, 0] })), 0.0055, 0.0016); // prettier-ignore
    D.add(arm, STUFF.plastic, SLOT.under, { hold: HOLD, uv: (i) => arm.uvs[i] });
  }
  const bridge = ribbon(smooth([[-0.011, y0 + 0.007, 0.0982], [0, y0 + 0.0105, 0.1015], [0.011, y0 + 0.007, 0.0982]], 5).map((q) => ({ p: q, n: [0, 0, 1] })), 0.0045, 0.0018); // prettier-ignore
  D.add(bridge, STUFF.plastic, SLOT.under, { hold: HOLD, uv: (i) => bridge.uvs[i] });
}
function mask(D) {
  const rows = D.detail > 0.25 ? 9 : 5,
    cols = D.detail > 0.25 ? 16 : 10,
    wide = 1.12,
    place = (v, u) => {
      const a = (u * 2 - 1) * wide,
        k = abs(u * 2 - 1),
        y = mix(H - 0.026 - 0.006 * k + 0.004 * ss(0.3, 0, k), H - 0.128 + 0.03 * k * k, v),
        // stretched over nose and chin, so smooth between them
        near = [-0.02, 0, 0.02].map((d) => D.brow(clamp(y + d, H - 0.12, H - 0.026), a)),
        r = max((near[0] + near[1] + near[2]) / 3, near[1] - 0.001) + 0.0055 + 0.0035 * ss(0.3, 0, abs(a)) * ss(0.5, 0.2, v);
      return [sin(a) * r, y, cos(a) * r];
    },
    m = sheet(rows, cols, place);
  D.add(m, STUFF.linen, SLOT.gear, { hold: HOLD, uv: (i) => m.uv[i], hem: (i) => 0.05 * min(((i / (cols + 1)) | 0) / rows, 1 - ((i / (cols + 1)) | 0) / rows) }); // prettier-ignore
  for (const [v, y] of [[0.08, 0.012], [0.9, -0.03]]) for (const s of [0, 1]) {
      const q = place(v, s),
        e = s ? 1 : -1,
        loop = ribbon(smooth([q, [0.0745 * e, (q[1] + H + y) / 2, 0.02], [0.081 * e, H + y * 0.8, -0.012]], 6).map((p) => ({ p, n: [e, 0, 0] })), 0.003, 0.001); // prettier-ignore
      D.add(loop, STUFF.knit, SLOT.gear, { hold: HOLD });
    } // prettier-ignore
}
const CHEST = [['chest', 0.8], ['spine2', 0.2]]; // prettier-ignore
/** f: the distance to it, in a frame { o, a } turned by a round the upright axis; [half sizes]: what stands for it further off */
function solid(D, f, [x0, x1, y0, y1, z0, z1], stuff, slot, hold, plain) {
  if (plain && (D.detail < 0.3 || !f)) {
    // a box with its edges taken off
    const { o, half, r, a = 0 } = plain,
      P = [],
      N = [],
      I = [],
      c = cos(a),
      s = sin(a);
    for (const [k, d] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      const i = (k + 1) % 3,
        j = (k + 2) % 3,
        first = P.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const out of [0, 1]) {
          const p = [0, 0, 0],
            n = [0, 0, 0];
          p[k] = d * (half[k] - (out ? r * 0.42 : 0));
          p[i] = u * (half[i] - (out ? r * 0.42 : r * 1.2));
          p[j] = v * (half[j] - (out ? r * 0.42 : r * 1.2));
          n[k] = d;
          if (out) ((n[i] = u * 0.8), (n[j] = v * 0.8));
          P.push(o[0] + p[0] * c + p[2] * s, o[1] + p[1], o[2] - p[0] * s + p[2] * c);
          N.push(...unit([n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s]));
        } // prettier-ignore
      const q = (x, y, z, w) => (d > 0 ? I.push(x, y, z, x, z, w) : I.push(x, z, y, x, w, z));
      q(first, first + 2, first + 4, first + 6);
      for (let e = 0; e < 4; e++) q(first + e * 2, first + e * 2 + 1, first + ((e + 1) % 4) * 2 + 1, first + ((e + 1) % 4) * 2);
    } // prettier-ignore
    return D.add({ P, N, I }, stuff, slot, { hold, uv: (i) => [P[i * 3] + P[i * 3 + 2], P[i * 3 + 1]] });
  }
  const g = D.detail > 0.25 ? 0.0125 : 0.024,
    m = net(f, lines(x0, x1, g), lines(y0, y1, g), lines(z0, z1, g * 0.8));
  D.add(m, stuff, slot, { hold, uv: (i) => [m.P[i * 3] + m.P[i * 3 + 2], m.P[i * 3 + 1]] });
}
const GEAR = {
  pack(D) {
    const back = max(D.out(1.2, PI), D.out(1.3, PI), D.out(1.1, PI), D.out(1.0, PI)),
      z = -0.02 - back - 0.062;
    solid(
      D,
      (x, y, q) =>
        melt(brick(x, y, q, 0, 1.2, z, 0.135 + 0.012 * sin(y * 9), 0.2, 0.06 + 0.012 * ss(1.4, 1.1, y), 0.05), brick(x, y, q, 0, 1.11, z - 0.062, 0.1, 0.085, 0.028, 0.026), 0.012), // prettier-ignore
      [-0.17, 0.18, 0.97, 1.44, z - 0.12, z + 0.09],
      STUFF.sport,
      SLOT.bag,
      CHEST,
      { o: [0, 1.2, z], half: [0.137, 0.205, 0.068], r: 0.05 },
    );
    if (D.detail < 0.3)
      solid(D, null, [], STUFF.sport, SLOT.bag, CHEST, { o: [0, 1.11, z - 0.066], half: [0.1, 0.085, 0.026], r: 0.024 });
    for (const s of [1, -1]) {
      D.strap([[0.052 * s, 1.385, z + 0.05, 1], [0.072 * s, 1.47, -0.075], [0.08 * s, 1.47, -0.01], [0.09 * s, 1.41, 0.09], [0.105 * s, 1.29, 0.13], [0.15 * s, 1.16, 0.06], [0.165 * s, 1.1, -0.04], [0.11 * s, 1.05, z + 0.045, 1]], (t) => mix(0.046, 0.024, ss(0.55, 0.75, t)), SLOT.bag, { off: 0.005, thick: 0.006, n: 26 }); // prettier-ignore
    }
  },
  tote(D) {
    const x0 = max(D.out(0.98, PI / 2), D.out(1.08, PI / 2)) + 0.034;
    solid(
      D,
      (x, y, z) => brick(x - (1.12 - y) * 0.1, y, z, x0, 0.98, -0.02, 0.016 + 0.012 * ss(1.12, 0.88, y), 0.14, 0.16, 0.014),
      [x0 - 0.06, x0 + 0.09, 0.82, 1.14, -0.2, 0.17],
      STUFF.linen,
      SLOT.bag,
      [['chest', 0.35], ['spine1', 0.35], ['hips', 0.3]],
      { o: [x0 + 0.014, 0.98, -0.02], half: [0.024, 0.14, 0.16], r: 0.016 },
    ); // prettier-ignore
    for (const z of [0.05, -0.09])
      D.strap([[x0, 1.1, z, 1], [x0 - 0.025, 1.24, z * 0.9, 1], [0.142, 1.39, z * 0.75 + 0.004], [0.125, 1.45, z * 0.3 - 0.02]], 0.02, SLOT.bag, { n: 14, stuff: STUFF.linen, hold: CHEST }); // prettier-ignore
  },
  cross(D) {
    const a = 0.85,
      r = max(D.out(0.95, a), D.out(0.9, a), D.out(1.0, a)) + 0.03,
      c = [sin(a) * r, 0.945, cos(a) * r - 0.02];
    solid(D, null, [], STUFF.leather, SLOT.bag, [['hips', 0.65], ['spine1', 0.35]], { o: c, half: [0.096, 0.066, 0.02], r: 0.014, a }); // prettier-ignore
    const flap = [c[0] + sin(a) * 0.012, c[1] + 0.017, c[2] + cos(a) * 0.012];
    solid(D, null, [], STUFF.leather, SLOT.bag, [['hips', 0.65], ['spine1', 0.35]], { o: flap, half: [0.099, 0.052, 0.012], r: 0.008, a }); // prettier-ignore
    const end = (s) => [c[0] + cos(a) * 0.09 * s, 1.0, c[2] - sin(a) * 0.09 * s, 1];
    D.strap([end(-1), [0.05, 1.18, 0.14], [-0.03, 1.31, 0.13], [-0.075, 1.43, 0.05], [-0.09, 1.47, -0.03], [-0.05, 1.4, -0.13], [0.04, 1.24, -0.15], [0.13, 1.08, -0.1], end(1)], 0.022, SLOT.bag, { n: 34, stuff: STUFF.leather, thick: 0.0026 }); // prettier-ignore
  },
  pass(D) {
    const z = D.out(1.16, 0) - 0.02 + 0.008,
      tip = [0, 1.175, z, 1];
    for (const s of [1, -1]) D.strap([[0, 1.497, -0.082], [0.062 * s, 1.475, -0.04], [0.074 * s, 1.43, 0.035], [0.045 * s, 1.31, 0.1], tip], 0.012, SLOT.trim, { n: 18, thick: 0.001 }); // prettier-ignore
    const m = net((x, y, q) => brick(x, y, q, 0, 1.12, z + 0.003, 0.029, 0.045, 0.0016, 0.001), [-0.034, -0.029, 0, 0.029, 0.034], [1.07, 1.075, 1.12, 1.165, 1.17], [z - 0.002, z + 0.0015, z + 0.004, z + 0.007]); // prettier-ignore
    D.add(m, STUFF.plastic, SLOT.gear, { hold: CHEST });
  },
  apron,
};
// Trousers under a shirt that hangs over them are drawn in a little, from two centimetres above its hem: coarse cloth would let them through
function tuck({ pos, nrm, info }) {
  let hem = 9,
    waist = -9;
  for (let i = 0; i < info.length; i += 4) {
    const y = pos[(i / 4) * 3 + 1];
    if (info[i + 1] === SLOT.top && abs(pos[(i / 4) * 3]) < 0.12) hem = min(hem, y);
    if (info[i + 1] === SLOT.legs) waist = max(waist, y);
  }
  if (waist - hem < 0.05) return;
  for (let i = 0; i < info.length; i += 4)
    if (info[i + 1] === SLOT.legs) {
      const j = (i / 4) * 3,
        k = 0.014 * ss(hem + 0.015, hem + 0.05, pos[j + 1]),
        l = hypot(nrm[i], nrm[i + 2]) || 1;
      pos[j] -= (nrm[i] / l) * k;
      pos[j + 2] -= (nrm[i + 2] / l) * k;
    }
}
export function wear(A, on, detail = 1) {
  tuck(A);
  if (!on) return A;
  const D = new Dresser(A, detail);
  if (on.vest) vest(D);
  if (on.border) border(D);
  if (on.sash) sash(D, on.sash);
  if (on.jewels) jewels(D, on.jewels);
  if (on.buttons) buttons(D, 1.39, on.belt ? 1.0 : 0.93);
  if (on.belt) belt(D); // after the buttons: they look at the whole shirt
  if (on.collar) collar(D, on.collar === 'polo');
  if (GEAR[on.gear]) GEAR[on.gear](D);
  if (on.face === 'shades') shades(D);
  if (on.face === 'mask') mask(D);
  if (HATS[on.hat]) hat(D, on.hat);
  return D.pack();
}
