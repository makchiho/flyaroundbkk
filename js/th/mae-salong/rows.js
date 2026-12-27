// Rows of tea along the contours of a hillside, a step of the hill apart: every row lies level, the next one begins so many metres above or below
// it, and where the slope bends and two come too close one of them ends, as on the real terraces. Pure sums: worker, page and Node.
const { hypot, floor, max, min, ceil } = Math;
export function inside(poly, x, z) {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i]; // prettier-ignore
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
  }
  return on;
}
/** metres from a point to a line of points */
export function off(line, x, z) {
  let d = 1e9;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); // prettier-ignore
    d = min(d, hypot(x - a[0] - u * t, z - a[1] - v * t));
  }
  return d;
}
/** the heights of a field on a grid, made smooth: the land has bumps of its own that no row follows */
function plane(ground, poly, step = 4) {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]), x0 = min(...xs) - 3 * step, z0 = min(...zs) - 3 * step; // prettier-ignore
  const n = ceil((max(...xs) - x0) / step) + 4, m = ceil((max(...zs) - z0) / step) + 4; // prettier-ignore
  let H = Float64Array.from({ length: n * m }, (_, k) => ground(x0 + (k % n) * step, z0 + floor(k / n) * step));
  for (let turn = 0; turn < 3; turn++)
    H = H.map((h, k) => {
      const i = k % n, j = floor(k / n), at = (a, b) => H[max(0, min(m - 1, b)) * n + max(0, min(n - 1, a))]; // prettier-ignore
      return (h * 2 + at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 6;
    });
  return (x, z) => {
    const u = max(0, min(n - 1.001, (x - x0) / step)), v = max(0, min(m - 1.001, (z - z0) / step)), i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * n + i; // prettier-ignore
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b;
  };
}
/** [[x, z], ...] a metre apart, one list for each row. ways: [{ line, w }] kept free, gap: metres from row to row */
export function rows(ground, poly, ways = [], gap = 1.75) {
  const h = plane(ground, poly),
    cells = new Map(),
    all = [];
  const key = (x, z) => floor(x / gap) * 65536 + floor(z / gap);
  const put = (p) => {
    const k = key(p[0], p[1]);
    (cells.get(k) || cells.set(k, []).get(k)).push(p);
  };
  const crowded = (x, z, d) => {
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of cells.get(key(x + i * gap, z + j * gap)) || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d) return true; // prettier-ignore
    return false;
  };
  // along the slope, at right angles to the fall
  const way = (x, z) => {
    const a = h(x + 2, z) - h(x - 2, z), b = h(x, z + 2) - h(x, z - 2), l = hypot(a, b) || 1; // prettier-ignore
    return [-b / l, a / l];
  };
  const trace = (x, z) => {
    const half = (s) => {
      const out = [];
      let [u, v] = [x, z], d = way(u, v).map((q) => q * s); // prettier-ignore
      while (out.length < 900) {
        const e = way(u + d[0] * 0.5, v + d[1] * 0.5).map((q) => q * s);
        if (e[0] * d[0] + e[1] * d[1] < 0.2) break; // the top of a knoll
        d = e;
        u += d[0];
        v += d[1];
        if (!inside(poly, u, v) || crowded(u, v, gap * 0.74)) break;
        const o = out[out.length - 25];
        if (o && hypot(u - x, v - z) < gap) break; // round a knoll and back
        out.push([u, v]);
      }
      return out;
    };
    return [...half(-1).reverse(), [x, z], ...half(1)];
  };
  const add = (x, z) => {
    if (!inside(poly, x, z) || crowded(x, z, gap * 0.93)) return;
    const line = trace(x, z);
    if (line.length < 5) return;
    line.forEach(put);
    all.push(line);
  };
  const c = [0, 1].map((k) => poly.reduce((s, p) => s + p[k], 0) / poly.length);
  add(c[0], c[1]);
  for (let i = 0; i < all.length; i++)
    for (let k = 0; k < all[i].length; k += 3)
      for (const s of [1, -1]) {
        const [x, z] = all[i][k], d = way(x, z); // prettier-ignore
        add(x - d[1] * gap * s, z + d[0] * gap * s);
      }
  // what the ways cut through
  const out = [];
  for (const line of all) {
    let run = [];
    const end = () => {
      if (run.length > 7) out.push(run); // no stumps
      run = [];
    };
    for (const p of line) ways.some((q) => off(q.line, p[0], p[1]) < q.w) ? end() : run.push(p);
    end();
  }
  return out;
}
