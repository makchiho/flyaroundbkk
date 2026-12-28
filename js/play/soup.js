// Reads what one stands on and bumps into off a drawn shape, a heap of triangles: upright faces become lines on the plan with a foot and a
// top, level ones become floors, the rest is ornament. Plain sums in slices, so that a big shape never holds up a frame.
//   const s = new Soup(positions, index or null, kinds or null, { soft, wood, metal, grass, sand }); while (!s.run()); s.done()
//   -> { walls, floors, kinds, box } as add() in solid.js takes them, or null when there is nothing
const GRID = 10, // lines are rounded to so many parts of a metre: courses of a moulding become one wall, small ornament vanishes
  HIGH = 13; // metres above the zero of the shape beyond which only what is big enough for a roof counts
export class Soup {
  constructor(p, index, m = null, names = {}, floorsOnly = false) {
    Object.assign(this, { p, index, m, names, floorsOnly, at: 0, n: (index ? index.length : p.length / 3) / 3 });
    this.lines = []; // [x0, z0, x1, z1, foot, top, foot, top ...]
    this.first = [new Map(), new Map()]; // where a line begins (fine ones, coarse ones) -> the last one in `lines` that does,
    this.next = []; // and the one before that, or -1
    this.F = new Float32Array(900); // grow as they fill
    this.K = new Uint8Array(100);
    this.floors = 0;
    this.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  }
  // so many triangles more, or for so many milliseconds; true when all are read
  run(many = 1e9, ms = 2) {
    const { p, index, m, names, lines, first, next, box } = this,
      end = Math.min(this.n, this.at + many),
      till = performance.now() + ms;
    let { F, K } = this,
      t = this.at;
    for (; t < end; t++) {
      if (!(t & 63) && performance.now() > till) break;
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
        if (l < (lo > HIGH && !names.step?.has(kind) ? 1 : 0.03)) continue; // steps count at any height
        const o = this.floors++ * 9;
        if (o === F.length) {
          F = this.F = longer(F);
          K = this.K = longer(K);
        }
        for (let v = 0; v < 3; v++) {
          F[o + v] = p[a + v];
          F[o + 3 + v] = p[b + v];
          F[o + 6 + v] = p[c + v];
        }
        K[o / 9] = names.wood?.has(kind)
          ? 1
          : names.metal?.has(kind)
            ? 2
            : names.grass?.has(kind)
              ? 3
              : names.sand?.has(kind)
                ? 4
                : 0;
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
        // (few lines begin at the same point, so they are looked through; a text for each triangle to find it by took longer than all the rest)
        const at = first[g === GRID ? 0 : 1],
          key = x0 * 67108864 + z0,
          head = at.get(key) ?? -1;
        let l = head;
        while (l >= 0 && !(lines[l][2] === x1 / g && lines[l][3] === z1 / g)) l = next[l];
        if (l < 0) {
          at.set(key, lines.length);
          next.push(head);
          lines.push([x0 / g, z0 / g, x1 / g, z1 / g, lo, hi]);
        } else {
          const w = lines[l];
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
      for (let v = 0; v < 3; v++) {
        const lo = Math.min(p[a + v], p[b + v], p[c + v]),
          hi = Math.max(p[a + v], p[b + v], p[c + v]);
        if (lo < box[v]) box[v] = lo;
        if (hi > box[v + 3]) box[v + 3] = hi;
      }
    }
    this.at = t;
    return t >= this.n;
  }
  done(least = 0.5) {
    const W = [];
    for (const w of this.lines)
      for (let s = 4; s < w.length; s += 2) {
        const h = w[s + 1] - w[s],
          far = w[s] > HIGH;
        if (h > (far ? 0.8 : least) && (!far || Math.hypot(w[2] - w[0], w[3] - w[1]) > 0.7))
          W.push(w[0], w[1], w[2], w[3], w[s], w[s + 1]);
      }
    const { box } = this,
      F = this.F.slice(0, this.floors * 9),
      K = this.K.slice(0, this.floors);
    // whoever still holds the soup holds no copy of the shape any more: together they were 85 MB on a phone (tools/dev/memory/)
    this.p = this.index = this.m = this.lines = this.first = this.next = this.F = this.K = null;
    if (!W.length && !F.length) return null;
    return { walls: new Float32Array(W), floors: F, kinds: K, box };
  }
}
function longer(a) {
  const b = new a.constructor(a.length * 2);
  b.set(a);
  return b;
}

/** What done() gives in half the memory: walls and floors counted in steps of a centimetre or less from the middle of the shape, as add() in
 *  solid.js reads them. The longest shapes stay in metres */
export function pack(s) {
  const { box } = s,
    step = Math.max(...[0, 1, 2].map((k) => box[k + 3] - box[k]), 1) / 65000;
  if (step > 0.01) return s;
  const from = [0, 1, 2].map((k) => (box[k] + box[k + 3]) / 2),
    whole = (a, axes) => {
      const out = new Int16Array(a.length),
        n = axes.length;
      for (let k = 0; k < n; k++) {
        const mid = from[axes[k]];
        for (let i = k; i < a.length; i += n) out[i] = Math.round((a[i] - mid) / step);
      }
      return out;
    };
  return { ...s, walls: whole(s.walls, [0, 2, 0, 2, 1, 1]), floors: whole(s.floors, [0, 1, 2]), step, from };
}

// A shape that stands in many places (js/props.js, columns and statues of temples), as a few upright blocks:
// [[x, z, halfLength, halfWidth, y0, y1], ...] in its own metres. What hangs higher than a man counts for nothing, so a lamp post is its post
// and a shelter its posts and bench. blocksSoon() is a generator that stops every few hundred triangles, blocks() does it at once.
const CELL = 0.4,
  REACH = 1.9;
export function* blocksSoon(p, index, m = null, soft = null) {
  const n = (index ? index.length : p.length / 3) / 3,
    cells = new Map(),
    cell = (v) => Math.floor(v / CELL);
  let [x0, z0, x1, z1, y0, y1] = [1e9, 1e9, -1e9, -1e9, 1e9, -1e9];
  const mark = (i, j, lo, hi) => {
    if (lo > REACH) return;
    hi = Math.min(hi, REACH + 0.4);
    const k = i + ',' + j,
      c = cells.get(k);
    if (!c) cells.set(k, [lo, hi]);
    else {
      if (lo < c[0]) c[0] = lo;
      if (hi > c[1]) c[1] = hi;
    }
    y0 = Math.min(y0, lo);
    y1 = Math.max(y1, hi);
  };
  for (let t = 0, work = 0; t < n; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => (index ? index[t * 3 + k] : t * 3 + k));
    if (m && soft?.has(m[a])) continue;
    const V = [a, b, c].map((k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]);
    if (Math.min(V[0][1], V[1][1], V[2][1]) > REACH) continue;
    for (const v of V)
      if (v[1] < REACH + 0.4) {
        x0 = Math.min(x0, v[0]);
        x1 = Math.max(x1, v[0]);
        z0 = Math.min(z0, v[2]);
        z1 = Math.max(z1, v[2]);
      }
    // a wall: from its lower to its upper edge, step by step along it
    const far = [0, 1, 2].reduce(
      (best, e) => {
        const [q, r] = [V[e], V[(e + 1) % 3]],
          l = Math.hypot(r[0] - q[0], r[2] - q[2]);
        return l > best[0] ? [l, q, r] : best;
      },
      [1e-9, V[0], V[1]],
    );
    {
      const [l, q, r] = far,
        [ux, uz] = [(r[0] - q[0]) / l, (r[2] - q[2]) / l],
        at = V.map((v) => (v[0] - q[0]) * ux + (v[2] - q[2]) * uz),
        off = V.map((v) => (v[2] - q[2]) * ux - (v[0] - q[0]) * uz);
      if (Math.max(...off.map(Math.abs)) < CELL)
        for (let g = 0, s = Math.max(1, Math.ceil(l / (CELL * 0.4))); g <= s; g++, work++) {
          const u = (l * g) / s;
          let [lo, hi, o, count] = [1e9, -1e9, 0, 0];
          for (let e = 0; e < 3; e++) {
            const f = (e + 1) % 3;
            if ((at[e] - u) * (at[f] - u) > 1e-9) continue;
            const t = Math.abs(at[f] - at[e]) < 1e-6 ? [0, 1] : [Math.max(0, Math.min(1, (u - at[e]) / (at[f] - at[e])))];
            for (const k of t) {
              const y = V[e][1] + (V[f][1] - V[e][1]) * k;
              lo = Math.min(lo, y);
              hi = Math.max(hi, y);
              o += off[e] + (off[f] - off[e]) * k;
              count++;
            }
          }
          if (count) mark(cell(q[0] + ux * u - (uz * o) / count), cell(q[2] + uz * u + (ux * o) / count), lo, hi);
        }
    }
    // all along its edges
    for (let e = 0; e < 3; e++) {
      const [q, r] = [V[e], V[(e + 1) % 3]],
        s = Math.max(1, Math.ceil(Math.hypot(r[0] - q[0], r[2] - q[2]) / (CELL * 0.4)));
      let was = q[1];
      for (let i = 0; i <= s; i++) {
        const y = q[1] + ((r[1] - q[1]) * i) / s;
        mark(cell(q[0] + ((r[0] - q[0]) * i) / s), cell(q[2] + ((r[2] - q[2]) * i) / s), Math.min(y, was), Math.max(y, was));
        was = y;
      }
      work += s;
    }
    // and wherever the middle of a cell lies under it
    const d = (V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) - (V[2][0] - V[0][0]) * (V[1][2] - V[0][2]);
    if (Math.abs(d) > CELL * CELL) {
      const lo = (k) => cell(Math.min(V[0][k], V[1][k], V[2][k])),
        hi = (k) => cell(Math.max(V[0][k], V[1][k], V[2][k]));
      for (let i = lo(0); i <= hi(0); i++)
        for (let j = lo(2); j <= hi(2); j++) {
          const x = (i + 0.5) * CELL - V[0][0],
            z = (j + 0.5) * CELL - V[0][2],
            u = (x * (V[2][2] - V[0][2]) - (V[2][0] - V[0][0]) * z) / d,
            v = ((V[1][0] - V[0][0]) * z - x * (V[1][2] - V[0][2])) / d;
          work++;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const y = V[0][1] + (V[1][1] - V[0][1]) * u + (V[2][1] - V[0][1]) * v;
          mark(i, j, y, y);
        }
    }
    if (work > 4000) ((work = 0), yield);
  }
  if (y1 - y0 < 0.3) return [];
  if (Math.max(x1 - x0, z1 - z0) < 1.3 || cells.size < 5)
    return [[(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1]];
  yield;
  // cells of about the same height are laid together: along a row first, then as many rows as agree
  const kind = new Map();
  for (const [k, [lo, hi]] of cells)
    if (hi > 0.2 || hi - lo > 0.12) kind.set(k, Math.round(Math.max(lo, 0) / 0.5) * 64 + Math.round(hi / 0.2));
  const out = [],
    rows = [...kind.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [i, j] of rows) {
    const what = kind.get(i + ',' + j);
    if (what === undefined) continue;
    const same = (u, v) => kind.get(u + ',' + v) === what;
    let w = 1,
      h = 1;
    while (same(i + w, j)) w++;
    grow: for (; ; h++) for (let u = 0; u < w; u++) if (!same(i + u, j + h)) break grow;
    let lo = 1e9,
      hi = -1e9;
    for (let u = 0; u < w; u++)
      for (let v = 0; v < h; v++) {
        const k = i + u + ',' + (j + v),
          c = cells.get(k);
        kind.delete(k);
        lo = Math.min(lo, c[0]);
        hi = Math.max(hi, c[1]);
      }
    const a = Math.max(x0, i * CELL),
      b = Math.min(x1, (i + w) * CELL),
      c = Math.max(z0, j * CELL),
      d = Math.min(z1, (j + h) * CELL);
    // a floor on the ground is as thick as it is high
    out.push([(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, lo < 0.7 ? Math.min(lo, 0) : lo, hi]);
  }
  return out;
}
export function blocks(...a) {
  const g = blocksSoon(...a);
  for (;;) {
    const { done, value } = g.next();
    if (done) return value;
  }
}
