// Reads what one stands on and bumps into off a drawn shape, a heap of triangles: upright faces become lines on the plan with a foot and a
// top, level ones become floors, the rest is ornament. Plain sums in slices, so that a big shape never holds up a frame.
//   const s = new Soup(positions, index or null, kinds or null, { soft, wood, metal, grass, sand }); while (!s.run(2000)); s.done()
//   -> { walls, floors, kinds, box } as add() in solid.js takes them, or null when there is nothing
const GRID = 10, // lines are rounded to so many parts of a metre: courses of a moulding become one wall, small ornament vanishes
  HIGH = 13; // metres above the zero of the shape beyond which only what is big enough for a roof counts
export class Soup {
  constructor(p, index, m = null, names = {}, floorsOnly = false) {
    Object.assign(this, { p, index, m, names, floorsOnly, at: 0, n: (index ? index.length : p.length / 3) / 3 });
    this.lines = new Map();
    this.F = [];
    this.K = [];
    this.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  }
  // so many triangles more; true when all are read
  run(many) {
    const { p, index, m, names, lines, F, K, box } = this,
      end = Math.min(this.n, this.at + many);
    for (let t = this.at; t < end; t++) {
      const i = index ? index[t * 3] : t * 3,
        j = index ? index[t * 3 + 1] : t * 3 + 1,
        k = index ? index[t * 3 + 2] : t * 3 + 2,
        kind = m ? m[i] : 0;
      if (names.soft?.has(kind)) continue;
      const a = i * 3,
        b = j * 3,
        c = k * 3,
        y0 = p[a + 1],
        y1 = p[b + 1],
        y2 = p[c + 1],
        ux = p[b] - p[a],
        uy = y1 - y0,
        uz = p[b + 2] - p[a + 2],
        vx = p[c] - p[a],
        vy = y2 - y0,
        vz = p[c + 2] - p[a + 2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx,
        l = Math.sqrt(nx * nx + ny * ny + nz * nz); // twice the area
      if (!(l > 2e-3)) continue;
      const up = Math.abs(ny) / l,
        lo = Math.min(y0, y1, y2),
        hi = Math.max(y0, y1, y2);
      if (up > 0.6) {
        // the underside of something counts too: many shapes are drawn from both sides, and the way round is not always right
        if (l < (lo > HIGH ? 1 : 0.03)) continue;
        F.push(p[a], y0, p[a + 2], p[b], y1, p[b + 2], p[c], y2, p[c + 2]);
        K.push(
          names.wood?.has(kind) ? 1 : names.metal?.has(kind) ? 2 : names.grass?.has(kind) ? 3 : names.sand?.has(kind) ? 4 : 0,
        );
      } else if (!this.floorsOnly) {
        // the two corners furthest apart on the plan: both halves of a rectangle give the same line
        const ab = ux * ux + uz * uz,
          ac = vx * vx + vz * vz,
          wx = vx - ux,
          wz = vz - uz,
          bc = wx * wx + wz * wz;
        let e = a,
          f = b;
        if (ac > ab && ac >= bc) f = c;
        else if (bc > ab) ((e = b), (f = c));
        const g = lo > HIGH ? 4 : GRID;
        let x0 = Math.round(p[e] * g),
          z0 = Math.round(p[e + 2] * g),
          x1 = Math.round(p[f] * g),
          z1 = Math.round(p[f + 2] * g);
        if (x0 === x1 && z0 === z1) continue;
        if (x0 > x1 || (x0 === x1 && z0 > z1)) [x0, z0, x1, z1] = [x1, z1, x0, z0];
        const key = x0 + ',' + z0 + ',' + x1 + ',' + z1 + (g === GRID ? '' : 'h'),
          w = lines.get(key);
        if (!w) lines.set(key, [x0 / g, z0 / g, x1 / g, z1 / g, lo, hi]);
        else {
          let s = 4;
          // the same line at another height joins on when nobody fits through the gap
          for (; s < w.length; s += 2)
            if (lo < w[s + 1] + 0.6 && hi > w[s] - 0.6) {
              w[s] = Math.min(w[s], lo);
              w[s + 1] = Math.max(w[s + 1], hi);
              break;
            }
          if (s >= w.length) w.push(lo, hi);
        }
      } else continue;
      for (const q of [a, b, c])
        for (let v = 0; v < 3; v++) {
          if (p[q + v] < box[v]) box[v] = p[q + v];
          if (p[q + v] > box[v + 3]) box[v + 3] = p[q + v];
        }
    }
    this.at = end;
    return end >= this.n;
  }
  done(least = 0.5) {
    const W = [];
    for (const w of this.lines.values())
      for (let s = 4; s < w.length; s += 2) {
        const h = w[s + 1] - w[s],
          far = w[s] > HIGH;
        if (h > (far ? 0.8 : least) && (!far || Math.hypot(w[2] - w[0], w[3] - w[1]) > 0.7))
          W.push(w[0], w[1], w[2], w[3], w[s], w[s + 1]);
      }
    this.lines = null;
    if (!W.length && !this.F.length) return null;
    return { walls: new Float32Array(W), floors: new Float32Array(this.F), kinds: new Uint8Array(this.K), box: this.box };
  }
}

// A small shape that stands in many places (js/props.js), as a few upright blocks: [[x, z, halfLength, halfWidth, y0, y1], ...] in its own
// metres. What hangs higher than a man counts for nothing, so a lamp post is its post and a shelter its posts and bench.
const CELL = 0.4,
  REACH = 1.9;
export function blocks(p, index, m = null, soft = null) {
  const n = (index ? index.length : p.length / 3) / 3,
    cells = new Map();
  let [x0, z0, x1, z1, y0, y1] = [1e9, 1e9, -1e9, -1e9, 1e9, -1e9];
  const mark = (x, z, y) => {
    const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL),
      c = cells.get(k);
    if (!c) cells.set(k, [y, y]);
    else {
      if (y < c[0]) c[0] = y;
      if (y > c[1]) c[1] = y;
    }
  };
  for (let t = 0; t < n; t++) {
    const q = [0, 1, 2].map((k) => (index ? index[t * 3 + k] : t * 3 + k));
    if (m && soft?.has(m[q[0]])) continue;
    const v = q.map((k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]);
    if (Math.min(v[0][1], v[1][1], v[2][1]) > REACH) continue;
    // points all over the triangle, a third of a cell apart
    const far = Math.max(...[0, 1, 2].map((k) => Math.hypot(...v[k].map((c, w) => c - v[(k + 1) % 3][w])))),
      s = Math.min(40, Math.ceil((far / CELL) * 3) || 1);
    for (let i = 0; i <= s; i++)
      for (let j = 0; j <= s - i; j++) {
        const [a, b] = [i / s, j / s],
          [x, y, z] = v[0].map((c, w) => c + (v[1][w] - c) * a + (v[2][w] - c) * b);
        if (y > REACH + 0.4) continue;
        mark(x, z, y);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  }
  if (y1 - y0 < 0.3) return [];
  if (Math.max(x1 - x0, z1 - z0) < 1.3 || cells.size < 5)
    return [[(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1]];
  // cells of about the same height in a row are one block, and rows that agree are laid together
  const rows = new Map();
  for (const [k, [lo, hi]] of cells) {
    if (hi - lo < 0.12 && hi < 0.36) continue;
    const [i, j] = k.split(',').map(Number);
    rows.has(j) || rows.set(j, []);
    rows.get(j).push([i, i + 1, lo, hi]);
  }
  const out = [];
  let open = [];
  const like = (a, b) => Math.abs(a[2] - b[2]) < 0.3 && Math.abs(a[3] - b[3]) < 0.25;
  for (const j of [...rows.keys()].sort((a, b) => a - b)) {
    const runs = [];
    for (const c of rows.get(j).sort((a, b) => a[0] - b[0])) {
      const l = runs.at(-1);
      if (l && l[1] === c[0] && like(l, c)) ((l[1] = c[1]), (l[2] = Math.min(l[2], c[2])), (l[3] = Math.max(l[3], c[3])));
      else runs.push([...c]);
    }
    const next = [];
    for (const r of runs) {
      const o = open.find((o) => o.j1 === j && o.r[0] === r[0] && o.r[1] === r[1] && like(o.r, r));
      if (o) ((o.j1 = j + 1), next.push(o));
      else {
        const o = { r, j0: j, j1: j + 1 };
        next.push(o);
        out.push(o);
      }
    }
    open = next;
  }
  return out.map(({ r, j0, j1 }) => {
    const a = Math.max(x0, r[0] * CELL),
      b = Math.min(x1, r[1] * CELL),
      c = Math.max(z0, j0 * CELL),
      d = Math.min(z1, j1 * CELL);
    return [(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, r[2], r[3]];
  });
}
