// What of the near houses is built and never seen: node tools/dev/houses/unseen.mjs LON,LAT [detail 2] [--hour 0..1 of night] [--squares 4] [--lines 40]
// From the front of every triangle of the fullest squares round a place rays go out in all directions; if none of them gets out into the open past the
// houses around it, nobody can see it, from wherever. Listed by the line of js/th/houses that built it. Bars, nets, leaves and goods let light through.
import { country } from '../../test/city.mjs';
import { Survey, build, openAt } from '../../../js/th/houses/build.js';
import { Mason, M } from '../../../js/th/houses/mason.js';
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  detail = +(a[1] && !a[1].startsWith('--') ? a[1] : 2),
  S = 1250,
  RAYS = +opt('rays', 48),
  night = +opt('hour', 0),
  env = openAt(night, 0.5);
const NAME = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k])),
  CLEAR = new Set(
    [M.bars, M.leaf, M.mesh, M.goods, M.poster, M.flame, M.sign, M.shutter].filter((m) => m !== M.sign && m !== M.shutter),
  );
// who built each triangle
let by = null;
const was = Mason.prototype.tri;
Error.stackTraceLimit = 14;
Mason.prototype.tri = function (p, q, r) {
  if (by) {
    const l = new Error().stack
      .split('\n')
      .slice(2)
      .filter((l) => !/mason\.js/.test(l));
    const at = l
      .slice(0, 2)
      .map((l) => /(?:at (?:new )?([\w.$]+) .*?)?\/([\w-]+\.js):(\d+)/.exec(l))
      .filter(Boolean)
      .map((m) => `${m[2]}:${m[3]}${m[1] ? ' ' + m[1] : ''}`);
    by.push(at.join(' < '));
  }
  return was.call(this, p, q, r);
};
const place = a[0].split(',').map(Number),
  { x: X, z: Z, cells } = await country(...place),
  [{ O }, { Streets }] = [await import('../../../js/land/frame.js'), {}];
const E = X + O.x,
  N = -(Z + O.z);
let best = null;
for (const [{ cx, cy }, D] of cells) {
  if (!D.a) continue;
  const x = E - ((cx + 0.5) * S - 25500),
    z = -(N - ((cy + 0.5) * S - 30000));
  if (Math.abs(x) <= S / 2 && Math.abs(z) <= S / 2) best = { D, x, z };
}
const v = new Survey({ ...best.D, roads: [...(best.D.cars || []), ...(best.D.lanes || [])] }, S),
  qi = Math.floor((best.x + S / 2) / 50),
  qj = Math.floor((S / 2 - best.z) / 50),
  near = [];
for (let j = qj - 2; j <= qj + 2; j++)
  for (let i = qi - 2; i <= qi + 2; i++) if (i > 0 && j > 0 && i < 24 && j < 24) near.push(i + 25 * j);
const size = new Map(near.map((q) => [q, build(v, q, env, detail)?.i.length / 3 || 0])),
  todo = near.sort((p, q) => size.get(q) - size.get(p)).slice(0, +opt('squares', 4));
const total = new Map(); // line -> [built, unseen]
const mats = new Map();
let all = 0,
  none = 0;
const one = {};
for (const q of todo) {
  const P = [],
    who = [],
    mat = [],
    own = [];
  for (let dj = -1; dj <= 1; dj++)
    for (let di = -1; di <= 1; di++) {
      const mine = !di && !dj;
      by = mine ? [] : null;
      const g = build(v, q + di + 25 * dj, env, mine ? detail : 1);
      if (!g) continue;
      for (let t = 0; t < g.i.length; t += 3) {
        const [p, r, s] = [g.i[t], g.i[t + 1], g.i[t + 2]];
        for (const c of [p, r, s]) P.push(g.p[c * 3], g.p[c * 3 + 1], g.p[c * 3 + 2]);
        const m = g.c[p * 4 + 3];
        mat.push(m === M.brick && g.d[p * 4 + 1] === 2 ? 100 : m);
        own.push(mine);
        who.push(mine ? by[t / 3] : '');
      }
      by = null;
    }
  const hit = tree(Float64Array.from(P), mat);
  const seen = (t) => {
    const o = t * 9,
      A = P.slice(o, o + 3),
      B = P.slice(o + 3, o + 6),
      C = P.slice(o + 6, o + 9),
      e = [0, 1, 2].map((k) => B[k] - A[k]),
      f = [0, 1, 2].map((k) => C[k] - A[k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
      l = Math.hypot(...n);
    if (l < 1e-9) return false;
    for (const k of [0, 1, 2]) n[k] /= l;
    const W = [
      [0.34, 0.33, 0.33],
      [0.9, 0.05, 0.05],
      [0.05, 0.9, 0.05],
      [0.05, 0.05, 0.9],
      [0.5, 0.45, 0.05],
      [0.05, 0.5, 0.45],
      [0.45, 0.05, 0.5],
    ];
    for (let r = 0; r < RAYS * W.length; r++) {
      const w = W[r % W.length],
        at = [0, 1, 2].map((k) => A[k] * w[0] + B[k] * w[1] + C[k] * w[2] + n[k] * 0.004);
      // even over the half sphere
      const u = (r * 0.7548776662466927 + 0.5) % 1,
        t2 = ((r * 0.5698402909980532 + 0.5) % 1) * Math.PI * 2,
        y = 2 * u - 1,
        s = Math.sqrt(1 - y * y);
      const d = [s * Math.cos(t2), y, s * Math.sin(t2)],
        dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
      if (dn < 0) for (const k of [0, 1, 2]) d[k] = -d[k];
      if (Math.abs(dn) < 0.02) continue;
      if (d[1] < 0 && at[1] + d[1] * 30 < -3) {
        if (!hit(at, d, Math.min(30, -(at[1] + 0.3) / d[1]))) {
          /* down to the ground: an eye stands above it */ if (-(at[1] + 0.3) / d[1] > 1.2) return true;
        }
        continue;
      }
      if (!hit(at, d, 30)) return true;
    }
    return false;
  };
  for (let t = 0; t < mat.length; t++) {
    if (!own[t]) continue;
    const s = seen(t),
      e = total.get(who[t]) || total.set(who[t], [0, 0]).get(who[t]),
      k = mats.get(mat[t]) || mats.set(mat[t], [0, 0]).get(mat[t]);
    e[0]++;
    k[0]++;
    all++;
    if (!s) (e[1]++, k[1]++, none++);
  }
}
console.log(
  `${place}: ${todo.length} squares, ${all} triangles, never seen ${none} (${((none / all) * 100).toFixed(1)} of a hundred)`,
);
console.log(
  [...mats]
    .sort((p, q) => q[1][1] - p[1][1])
    .slice(0, 10)
    .map(([m, [n, u]]) => `${NAME[m] || m} ${u}/${n}`)
    .join(', '),
);
for (const [w, [n, u]] of [...total].sort((p, q) => q[1][1] - p[1][1]).slice(0, +opt('lines', 40)))
  console.log(String(u).padStart(7), 'of', String(n).padStart(7), w);
process.exit();

// boxes in boxes, halved at the middle; hit(from, way, far): is anything opaque in between, seen from either side
function tree(P, mat) {
  const ids = [];
  for (let t = 0; t < mat.length; t++) if (!CLEAR.has(mat[t]) && mat[t] !== 100) ids.push(t);
  const id = Int32Array.from(ids),
    mid = [0, 1, 2].map((k) =>
      Float64Array.from({ length: mat.length }, (_, t) => (P[t * 9 + k] + P[t * 9 + 3 + k] + P[t * 9 + 6 + k]) / 3),
    ),
    box = [],
    node = [];
  const make = (lo, hi) => {
    const n = node.length,
      b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    node.push(null);
    for (let i = lo; i < hi; i++)
      for (let c = 0; c < 9; c++) {
        const x = P[id[i] * 9 + c],
          k = c % 3;
        if (x < b[k]) b[k] = x;
        if (x > b[k + 3]) b[k + 3] = x;
      }
    box[n] = b;
    if (hi - lo <= 6) return ((node[n] = [lo, hi, 0]), n);
    let ax = 0;
    for (const k of [1, 2]) if (b[k + 3] - b[k] > b[ax + 3] - b[ax]) ax = k;
    id.subarray(lo, hi).sort((p, q) => mid[ax][p] - mid[ax][q]);
    const m = (lo + hi) >> 1,
      l = make(lo, m),
      r = make(m, hi);
    node[n] = [l, r, 1];
    return n;
  };
  make(0, id.length);
  const st = new Int32Array(128);
  return (o, d, far) => {
    let k = 1;
    st[0] = 0;
    const ix = 1 / d[0],
      iy = 1 / d[1],
      iz = 1 / d[2];
    while (k) {
      const n = st[--k],
        b = box[n];
      let t0 = 0,
        t1 = far,
        p = (b[0] - o[0]) * ix,
        q = (b[3] - o[0]) * ix;
      if (p > q) [p, q] = [q, p];
      if (p > t0) t0 = p;
      if (q < t1) t1 = q;
      p = (b[1] - o[1]) * iy;
      q = (b[4] - o[1]) * iy;
      if (p > q) [p, q] = [q, p];
      if (p > t0) t0 = p;
      if (q < t1) t1 = q;
      p = (b[2] - o[2]) * iz;
      q = (b[5] - o[2]) * iz;
      if (p > q) [p, q] = [q, p];
      if (p > t0) t0 = p;
      if (q < t1) t1 = q;
      if (t0 > t1) continue;
      const [l, r, inner] = node[n];
      if (inner) {
        st[k++] = l;
        st[k++] = r;
        continue;
      }
      for (let i = l; i < r; i++) {
        const c = id[i] * 9,
          ax = P[c],
          ay = P[c + 1],
          az = P[c + 2],
          e0 = P[c + 3] - ax,
          e1 = P[c + 4] - ay,
          e2 = P[c + 5] - az,
          f0 = P[c + 6] - ax,
          f1 = P[c + 7] - ay,
          f2 = P[c + 8] - az,
          h0 = d[1] * f2 - d[2] * f1,
          h1 = d[2] * f0 - d[0] * f2,
          h2 = d[0] * f1 - d[1] * f0,
          det = e0 * h0 + e1 * h1 + e2 * h2;
        if (Math.abs(det) < 1e-10) continue;
        const iv = 1 / det,
          s0 = o[0] - ax,
          s1 = o[1] - ay,
          s2 = o[2] - az,
          u = (s0 * h0 + s1 * h1 + s2 * h2) * iv;
        if (u < 0 || u > 1) continue;
        const g0 = s1 * e2 - s2 * e1,
          g1 = s2 * e0 - s0 * e2,
          g2 = s0 * e1 - s1 * e0,
          w = (d[0] * g0 + d[1] * g1 + d[2] * g2) * iv;
        if (w < 0 || u + w > 1) continue;
        const t = (f0 * g0 + f1 * g1 + f2 * g2) * iv;
        if (t > 0.002 && t < far) return true;
      }
    }
    return false;
  };
}
