// Where can one get to on foot from a place, step by step like walk.js but without climbing? flood(x, z, reach) -> { cells: [[x, z, y], ...], edges, where: they are }
import * as solid from '../../js/play/solid.js';
export function flood(x0, z0, reach, { d = 0.4, y = solid.ground(x0, z0, 0.5).y, most = 3e6 } = {}) {
  const seen = new Set(),
    key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 0.5),
    todo = [[0, 0, y]];
  let edges = 0; // drops of more than a metre
  const where = [];
  seen.add(key(0, 0, y));
  for (let n = 0; n < todo.length && n < most; n++) {
    const [i, j, y] = todo[n];
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = x0 + (i + a) * d,
        z = z0 + (j + b) * d;
      if (Math.abs(x - x0) > reach || Math.abs(z - z0) > reach) continue;
      let h = y;
      for (const t of [0.5, 0]) {
        const u = x - a * d * t,
          w = z - b * d * t,
          p = solid.push(u, w, 0.26, h + 0.45, 1.25);
        if (Math.hypot(p[0], p[1]) > 0.05) h = null;
        else {
          const g = solid.ground(u, w, h);
          h = g.y - h > 0.46 || g.water !== null ? null : g.y;
        }
        if (h === null) break;
      }
      if (h === null) continue;
      if (y - h > 1.2) {
        edges++;
        where.push([x, z, y]);
        continue;
      }
      const k = key(i + a, j + b, h);
      if (seen.has(k)) continue;
      seen.add(k);
      todo.push([i + a, j + b, h]);
    }
  }
  return { cells: todo.map(([i, j, y]) => [x0 + i * d, z0 + j * d, y]), edges, where };
}
/** a plan of it in letters, north up: . ground, 1-9 tenths of a metre, A 1 m, B 2 m ...; blank: not reached */
export function plan(cells, x0, z0, r, step) {
  const G = new Map(),
    n = Math.round(r / step);
  for (const [x, z, y] of cells) {
    const k = Math.round((x - x0) / step) + ',' + Math.round((z - z0) / step);
    if (!(G.get(k) >= y)) G.set(k, y);
  }
  const rows = [];
  for (let b = -n; b <= n; b++) {
    let l = '';
    for (let a = -n; a <= n; a++) {
      const y = G.get(a + ',' + b);
      l += !a && !b ? '@' : y === undefined ? ' ' : y < 0.05 ? '.' : y < 0.95 ? Math.floor(y * 10) : String.fromCharCode(64 + Math.min(26, Math.round(y))); // prettier-ignore
    }
    rows.push(l.trimEnd());
  }
  return rows.join('\n');
}
