// The streets next door. A bridge of one square of Bangkok often runs on over the square beside it, and its piers must keep off the streets
// there. Fetching and unpacking a whole neighbour (1 MB) for a few of its streets made every square come seconds later, so those few lie in
// data/, a file for every 4 x 4 squares, written by tools/next.mjs and compared with the squares by tools/test/next.mjs. Runs in the workers and in Node, no drawing here.
export const S = 1250; // side of a cell, sixteen to a square
const G = 30, // side of the squares in which streets are looked up (js/piers.js)
  FAR = 45, // how far from a bridge a street can be in the way of a leg: REACH, the deck and half of two shared tracks
  EDGE = 25; // trees and houses look this far over the edge (beside() in js/th/houses/rules.js)
// the lines of a square as they are in its table: metres from the middle of their cell
export function rough(T) {
  const out = [];
  for (let k = 0, r = 0, v = 0, q = 0; k < 16; k++) {
    out.push([]);
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const m = T.rn[r],
        x = new Float32Array(m),
        y = new Float32Array(m),
        h = T.rf[r] & 4 ? new Float32Array(m) : null;
      for (let j = 0; j < m; j++) {
        x[j] = T.rx[v + j] / 10;
        y[j] = T.ry[v + j] / 10;
        if (h) h[j] = T.rh[q++] / 4;
      }
      out[k].push({ x, y, h, w: T.rw[r] / 10, c: T.rc[r], f: T.rf[r] });
      v += m;
    }
  }
  return out;
}
const mid = (k) => [((k % 4) + 0.5) * S, ((k >> 2) + 0.5) * S];
/** the neighbours over which the bridges of a square run on: 'u_v', u to the east and v to the north */
export function wanted(lines) {
  const want = new Set();
  lines.forEach((l, k) => {
    const [X, Y] = mid(k);
    for (const L of l)
      if (L.h)
        for (let i = 0; i < L.x.length; i++) {
          const u = Math.floor((X + L.x[i]) / 5000),
            v = Math.floor((Y + L.y[i]) / 5000);
          if ((u || v) && Math.abs(u) < 2 && Math.abs(v) < 2) want.add(u + '_' + v);
        }
  });
  return want;
}
/** what a square needs of its neighbours. T: its table; tables: 'u_v' -> the table next door. -> rows [u, v, cell, width, kind, x, y, x, y ...],
 *  all in the whole numbers of the tables */
export function needed(T, tables) {
  const near = new Set(),
    mark = (x, y) => {
      for (let i = Math.floor((x - FAR) / G); i <= (x + FAR) / G; i++)
        for (let j = Math.floor((y - FAR) / G); j <= (y + FAR) / G; j++) near.add(i * 65536 + j);
    },
    along = (ax, ay, bx, by) => {
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 10) || 1;
      for (let i = 0; i <= n; i++) mark(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n);
    };
  rough(T).forEach((l, k) => {
    const [X, Y] = mid(k);
    for (const L of l)
      if (L.h) for (let i = 1; i < L.x.length; i++) along(X + L.x[i - 1], Y + L.y[i - 1], X + L.x[i], Y + L.y[i]);
  });
  // stations that hang over the street
  if (T.up)
    for (let k = 0, j = 0; k < 16; k++) {
      const [X, Y] = mid(k);
      for (const to = j + T.c[k][0] + T.c[k][1] + T.c[k][2]; j < to; j++) {
        if (!T.up[j]) continue;
        const a = (T.ba[j] / 65535) * Math.PI,
          [c, s] = [(Math.cos(a) * T.bl[j]) / 100, (Math.sin(a) * T.bl[j]) / 100],
          [x, y] = [X + (T.bx[j] / 65535 - 0.5) * S, Y + (T.by[j] / 65535 - 0.5) * S];
        along(x - c, y - s, x + c, y + s);
      }
    }
  const out = [];
  for (const [q, N] of tables) {
    const [u, v] = q.split('_').map(Number);
    for (let k = 0, r = 0, p = 0; k < 16; k++) {
      const X = u * 5000 + mid(k)[0],
        Y = v * 5000 + mid(k)[1];
      for (const end = r + N.c[k][5]; r < end; r++) {
        const from = p;
        p += N.rn[r];
        if (N.rf[r] & 48) continue; // in a tunnel or on a bridge
        const w = Math.max(N.rw[r] / 20, 1.9) + 2;
        let row = null;
        for (let i = from + 1; i < p; i++) {
          const [ax, ay, bx, by] = [N.rx[i - 1] / 10 + X, N.ry[i - 1] / 10 + Y, N.rx[i] / 10 + X, N.ry[i] / 10 + Y],
            [x0, x1, y0, y1] = [Math.min(ax, bx), Math.max(ax, bx), Math.min(ay, by), Math.max(ay, by)];
          let use = x0 < 5000 + EDGE && x1 > -EDGE && y0 < 5000 + EDGE && y1 > -EDGE;
          for (let g = Math.floor((x0 - w) / G); !use && g <= (x1 + w) / G; g++)
            for (let h = Math.floor((y0 - w) / G); !use && h <= (y1 + w) / G; h++) use = near.has(g * 65536 + h);
          if (!use) row = null;
          else {
            if (!row) out.push((row = [u, v, k, N.rw[r], N.rc[r], N.rx[i - 1], N.ry[i - 1]]));
            row.push(N.rx[i], N.ry[i]);
          }
        }
      }
    }
  }
  return out;
}
// The files, packed with deflate: for every square [x, y, rows], for every row [place, width, kind, points, x, y, then steps], 16-bit
export function write(squares) {
  const A = [];
  for (const [id, rows] of squares) {
    A.push(...id.split('_').map(Number), rows.length);
    for (const [u, v, k, w, c, ...p] of rows) {
      A.push((u + 1) * 64 + (v + 1) * 16 + k, w, c, p.length / 2);
      for (let i = 0; i < p.length; i++) A.push(i < 2 ? p[i] : p[i] - p[i - 2]);
    }
  }
  return Int16Array.from(A, (q) => (q << 16) >> 16); // steps may wrap around: they do so again when they are added up
}
/** -> 'x_y' -> Map 'u_v' -> what mapped() in js/th/houses/rules.js answers for that neighbour, only the streets that matter */
export function read(A) {
  const all = new Map(),
    fit = (q) => (q << 16) >> 16;
  for (let i = 0; i < A.length;) {
    const round = new Map();
    all.set(A[i++] + '_' + A[i++], round);
    for (let n = A[i++]; n > 0; n--) {
      const at = A[i++],
        w = A[i++],
        c = A[i++],
        x = [],
        y = [];
      let [X, Y] = [0, 0];
      for (let m = A[i++]; m > 0; m--) {
        x.push((X = fit(X + A[i++])) / 10);
        y.push((Y = fit(Y + A[i++])) / 10);
      }
      const q = (at >> 6) - 1 + '_' + (((at >> 4) & 3) - 1);
      if (!round.has(q))
        round.set(
          q,
          Array.from({ length: 16 }, () => []),
        );
      round.get(q)[at & 15].push({ x, y, w: w / 10, c });
    }
  }
  return all;
}
const files = new Map();
export const fileOf = (id) =>
  id
    .split('_')
    .map((q) => q >> 2)
    .join('_') + '.bin';
/** the streets next door to a square of Bangkok */
export async function next(id) {
  const name = fileOf(id);
  if (!files.has(name))
    files.set(
      name,
      (async () => {
        const r = await fetch(new URL('data/' + name, import.meta.url));
        if (!r.ok) throw new Error(name + ' ' + r.status);
        return read(new Int16Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()));
      })(),
    );
  try {
    return (await files.get(name)).get(id) || new Map();
  } catch (e) {
    files.delete(name); // the next square asks again; without it a leg may stand in a street over the edge
    console.warn('streets next door', e);
    return new Map();
  }
}
