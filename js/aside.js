// Houses that stand on a street with cars. The outlines of houses and the lines of streets come from different surveys, and one house in five hundred
// reaches more than a metre into the carriageway of a main street. It is set back to the kerb; one that stands right in the road is left out (its length
// is 0 then). A large one keeps the part beside the street if that is worth keeping: no passage leads through these. Works on a tile of js/data.js or js/land/mapfiles.js in its place; no three.js.
const S = 1250,
  Q = 40, // side of the squares in which streets are looked up
  WIDE = 16, // half the widest street, and a little
  OUT = 3, // squares beyond each edge of the tile, for houses that reach over it
  N = 126 + OUT * 2, // squares along a tile, one more, and those
  DEEP = 0.8, // so far a house may reach over the edge
  MOST = 3.2; // and so far it is moved
const PS = new Map(), // places along a side, no more than 7 m apart: a lane must not slip between them
  P = (half) => {
    const n = Math.max(4, Math.ceil((half * 2) / 7));
    if (!PS.has(n)) PS.set(n, Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1)); // prettier-ignore
    return PS.get(n);
  };
/** a station of the city trains, by its shape: k the kind of house, l and w half its length and width */
export const over = (k, l, w) => (k === 6 || (k >= 2 && k <= 5)) && l > 45 && w < 18 && l > w * 2.6;
export const ROOM = 6.4; // metres to drive through below one
/** more: pieces of the streets next door that a house of this tile reaches into, [x0, y0, x1, y1, width] in decimetres from its south-west
 *  corner (js/next/aside.js). -> [moved, left out] */
export function aside(T, more = []) {
  const seg = [],
    grid = new Array(N * N),
    sq = (m) => Math.floor(m / Q) + OUT,
    put = (s) => {
      const x1 = Math.min(N - 1, sq(Math.max(s[0], s[2]) + WIDE)),
        y1 = Math.min(N - 1, sq(Math.max(s[1], s[3]) + WIDE));
      seg.push(s);
      for (let x = Math.max(0, sq(Math.min(s[0], s[2]) - WIDE)); x <= x1; x++)
        for (let y = Math.max(0, sq(Math.min(s[1], s[3]) - WIDE)); y <= y1; y++) (grid[y * N + x] ??= []).push(s);
    };
  let r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * S,
      Y = ((k >> 2) + 0.5) * S;
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const n = T.rn[r],
        ok = T.rc[r] < 4.5 && !(T.rf[r] & (4 | 32)); // neither on a bridge nor in a tunnel
      for (let j = 0; j < n; j++, v++) {
        if (!ok || !j) continue;
        const s = [X + T.rx[v - 1] / 10, Y + T.ry[v - 1] / 10, X + T.rx[v] / 10, Y + T.ry[v] / 10, T.rw[r] / 20];
        put(s);
      }
    }
  }
  for (const q of more) put([q[0] / 10, q[1] / 10, q[2] / 10, q[3] / 10, q[4] / 20]);
  if (!seg.length) return [0, 0];
  const at = [0, 0, 0]; // how deep in a street, and which way out
  // the point of the house that is deepest in a street
  const look = (x, y, ux, uy, vx, vy) => {
    at[0] = 0;
    const along = P(Math.hypot(ux, uy)),
      across = P(Math.hypot(vx, vy));
    for (const p of along)
      for (const q of across) {
        const X = x + ux * p + vx * q,
          Y = y + uy * p + vy * q,
          i = sq(X),
          here = i >= 0 && i < N && grid[sq(Y) * N + i];
        if (!here) continue;
        for (const s of here) {
          const dx = s[2] - s[0],
            dy = s[3] - s[1],
            l = dx * dx + dy * dy || 1,
            t = Math.max(0, Math.min(1, ((X - s[0]) * dx + (Y - s[1]) * dy) / l)),
            ex = s[0] + dx * t - X,
            ey = s[1] + dy * t - Y,
            most = s[4] - at[0] + 1e-6;
          // most are too far off, which is seen without a root
          if (most < 0 || ex * ex + ey * ey > most * most) continue;
          const d = s[4] - Math.hypot(ex, ey);
          if (d <= at[0]) continue;
          // out on the side where the middle of the house is
          const side = (x - s[0]) * -dy + (y - s[1]) * dx < 0 ? -1 : 1,
            off = (side * ((X - s[0]) * -dy + (Y - s[1]) * dx)) / Math.sqrt(l);
          at[0] = Math.max(d, s[4] - off);
          at[1] = (-dy / Math.sqrt(l)) * side;
          at[2] = (dx / Math.sqrt(l)) * side;
        }
      }
    return at[0];
  };
  // the largest part of a big house that one straight cut leaves clear of the streets: [x, y, half length, half width], or null
  const cutBack = (x, y, l, w, c, s) => {
    let best = null;
    for (const [side, long] of [
      [1, 1],
      [-1, 1],
      [1, 0],
      [-1, 0],
    ])
      // prettier-ignore
      for (let k = 0.9; k > 0.34; k -= 0.07) {
        if (best && k <= best[4]) break;
        const L = long ? l * k : l,
          W = long ? w : w * k,
          X = x + side * (long ? c * (l - L) : -s * (w - W)),
          Y = y + side * (long ? s * (l - L) : c * (w - W));
        if (Math.min(L, W) < 3) break;
        if (look(X, Y, c * L, s * L, -s * W, c * W) > DEEP) continue;
        best = [X, Y, L, W, k];
        break;
      }
    // streets at both ends: a piece off each
    if (!best && l > w)
      for (let off = 0.1; off < 1.1 && !best; off += 0.05)
        for (let one = 0.05; one < off && !best; one += 0.05) {
          const L = l * (1 - off / 2),
            t = l * (one - off / 2),
            X = x + c * t,
            Y = y + s * t;
          if (L > 3 && look(X, Y, c * L, s * L, -s * w, c * w) <= DEEP) best = [X, Y, L, w, 1 - off / 2];
        }
    return best;
  };
  let b = 0,
    moved = 0,
    gone = 0;
  for (let k = 0; k < 16; k++) {
    const [a0, a1, a2] = T.c[k],
      x0 = (k % 4) * S,
      y0 = (k >> 2) * S;
    for (const end = b + a0 + a1 + a2; b < end; b++) {
      let x = x0 + (T.bx[b] / 65535) * S,
        y = y0 + (T.by[b] / 65535) * S;
      const l = T.bl[b] / 100,
        w = T.bw[b] / 100,
        // most houses have no street near them
        m = l + w,
        gx = sq(x - m),
        hx = sq(x + m),
        gy = sq(y - m),
        hy = sq(y + m);
      let near = false;
      for (let j = Math.max(0, gy); j <= hy && j < N && !near; j++)
        for (let i = Math.max(0, gx); i <= hx && i < N; i++) if (grid[j * N + i]) near = true;
      if (!near) continue;
      const a = (T.ba[b] / 65535) * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      let deep = look(x, y, c * l, s * l, -s * w, c * w);
      if (deep <= DEEP) continue;
      // at a corner it takes two steps
      let way = 0;
      for (let n = 0; n < 2 && deep > 0.05 && way + deep <= MOST; n++) {
        x += at[1] * deep;
        y += at[2] * deep;
        way += deep;
        deep = look(x, y, c * l, s * l, -s * w, c * w);
      }
      if (deep > DEEP) {
        // the elevated stations of the city trains: their outline lies over the street, and what the map has is all there is of them.
        // T.up: js/worker.js lifts them off the ground, or they would be a wall across the road
        // A long hall that only reaches into a street with an end is no station and loses that end
        const rest = l * w * 4 > 400 && cutBack(x0 + (T.bx[b] / 65535) * S, y0 + (T.by[b] / 65535) * S, l, w, c, s);
        if (over(T.bk?.[b], l, w) && T.bh[b] / 20 > ROOM + 2.5 && (T.bk[b] === 6 || !rest || rest[4] < 0.8)) {
          (T.up ??= new Uint8Array(T.bl.length))[b] = 1;
          continue;
        }
        if (!rest) {
          T.bl[b] = 0;
          gone++;
          continue;
        }
        [x, y] = rest;
        T.bl[b] = Math.round(rest[2] * 100);
        T.bw[b] = Math.round(rest[3] * 100);
      }
      T.bx[b] = Math.max(0, Math.min(65535, Math.round(((x - x0) / S) * 65535)));
      T.by[b] = Math.max(0, Math.min(65535, Math.round(((y - y0) / S) * 65535)));
      moved++;
    }
  }
  return [moved, gone];
}
