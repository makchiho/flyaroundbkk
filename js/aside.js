// Houses that stand on a street with cars. The outlines of houses and the lines of streets come from different surveys, and one house in five hundred
// reaches more than a metre into the carriageway of a main street. It is set back to the kerb; one that stands right in the road is left out (its length
// is 0 then); so is a shed on a lane. Lanes keep a strip in the middle that a car gets through: a house of ordinary size that stands on it is set back too. A large one keeps the part beside the street if that is worth keeping: no passage leads through these. Works on a tile of js/data.js or js/land/mapfiles.js in its place; no three.js.
const S = 1250,
  Q = 40, // side of the squares in which streets are looked up
  WIDE = 16, // half the widest street, and a little
  OUT = 3, // squares beyond each edge of the tile, for houses that reach over it
  N = 126 + OUT * 2, // squares along a tile, one more, and those
  DEEP = 0.8, // so far a house may reach over the edge
  MOST = 3.2, // and so far it is moved
  CAR = 1.35, // half the strip of a lane that stays free
  LEAN = 0.25, // so far a house may reach over its edge
  SMALL = 14, // half across: larger ones over a lane may have a passage
  SHED = 30; // square metres: what is smaller and has its middle on a lane is no house but a roof, a stall or a mistake, and bars the way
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
    soi = new Array(N * N), // the same for lanes
    sq = (m) => Math.floor(m / Q) + OUT;
  const put = (s, to = grid) => {
    const x1 = Math.min(N - 1, sq(Math.max(s[0], s[2]) + WIDE)),
      y1 = Math.min(N - 1, sq(Math.max(s[1], s[3]) + WIDE));
    if (to === grid) seg.push(s);
    for (let x = Math.max(0, sq(Math.min(s[0], s[2]) - WIDE)); x <= x1; x++)
      for (let y = Math.max(0, sq(Math.min(s[1], s[3]) - WIDE)); y <= y1; y++) (to[y * N + x] ??= []).push(s);
  };
  let r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * S,
      Y = ((k >> 2) + 0.5) * S;
    for (let i = 0; i < T.c[k][5]; i++, r++) {
      const n = T.rn[r],
        ok = T.rc[r] < 7.5 && !(T.rf[r] & (4 | 32)); // neither on a bridge nor in a tunnel
      for (let j = 0; j < n; j++, v++) {
        if (!ok || !j) continue;
        const s = [X + T.rx[v - 1] / 10, Y + T.ry[v - 1] / 10, X + T.rx[v] / 10, Y + T.ry[v] / 10, T.rw[r] / 20];
        if (T.rc[r] < 4.5) put(s);
        else put([s[0], s[1], s[2], s[3], Math.min(CAR, s[4]), s[4]], soi);
      }
    }
  }
  for (const q of more) put([q[0] / 10, q[1] / 10, q[2] / 10, q[3] / 10, q[4] / 20]);
  // does a lane come within `more` of x, y? Without it: is that on the lane?
  const barred = (x, y, more) =>
    soi[sq(y) * N + sq(x)]?.some((s) => {
      const dx = s[2] - s[0],
        dy = s[3] - s[1],
        t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(s[0] + dx * t - x, s[1] + dy * t - y) < (more === undefined ? s[5] : s[4] + more);
    });
  const at = [0, 0, 0]; // how deep in a street, and which way out
  let from = null; // the piece of street it is
  // is the point X, Y of a house with its middle at x, y deeper in a street than the deepest so far?
  const probe = (X, Y, x, y) => {
    const i = sq(X),
      here = i >= 0 && i < N && grid[sq(Y) * N + i];
    if (!here) return;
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
      from = s;
    }
  };
  // the point of the house that is deepest in a street
  const look = (x, y, ux, uy, vx, vy) => {
    at[0] = 0;
    const along = P(Math.hypot(ux, uy)),
      across = P(Math.hypot(vx, vy));
    for (const p of along) for (const q of across) probe(x + ux * p + vx * q, y + uy * p + vy * q, x, y);
    return at[0];
  };
  // how deep a house reaches into the strip of a lane, exactly: the strip is so narrow that it would slip between the points of look()
  const strip = (x, y, ux, uy, vx, vy) => {
    at[0] = 0;
    for (const q of soi[sq(y) * N + sq(x)] || []) {
      const l = Math.hypot(q[2] - q[0], q[3] - q[1]);
      if (l < 0.5) continue;
      const dx = (q[2] - q[0]) / l,
        dy = (q[3] - q[1]) / l,
        off = (x - q[0]) * -dy + (y - q[1]) * dx,
        side = off < 0 ? -1 : 1,
        ext = Math.abs(ux * -dy + uy * dx) + Math.abs(vx * -dy + vy * dx);
      if (q[4] + ext - Math.abs(off) <= at[0]) continue;
      // only what lies beside this piece of it
      let P = [[x + ux + vx, y + uy + vy], [x - ux + vx, y - uy + vy], [x - ux - vx, y - uy - vy], [x + ux - vx, y + uy - vy]]; // prettier-ignore
      const d0 = q[0] * dx + q[1] * dy;
      P = clip(clip(P, dx, dy, d0), -dx, -dy, -d0 - l);
      if (P.length < 3) continue;
      const deep = q[4] - Math.min(...P.map((p) => ((p[0] - q[0]) * -dy + (p[1] - q[1]) * dx) * side));
      if (deep > at[0] && P.some((p) => ((p[0] - q[0]) * -dy + (p[1] - q[1]) * dx) * side > -q[4])) {
        at[0] = deep;
        at[1] = -dy * side;
        at[2] = dx * side;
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
        w = T.bw[b] / 100;
      if (l && l * w * 4 < SHED && barred(x, y)) {
        T.bl[b] = 0;
        gone++;
        continue;
      }
      if (l && Math.hypot(l, w) < SMALL && barred(x, y, Math.hypot(l, w) - LEAN)) {
        const a = (T.ba[b] / 65535) * Math.PI,
          c = Math.cos(a),
          s = Math.sin(a);
        let [u, v] = [x, y],
          way = 0,
          deep = strip(u, v, c * l, s * l, -s * w, c * w);
        for (let n = 0; n < 3 && deep > 0.05 && way + deep <= MOST; n++) {
          u += at[1] * deep;
          v += at[2] * deep;
          way += deep;
          deep = strip(u, v, c * l, s * l, -s * w, c * w);
        }
        if (way > LEAN && deep <= LEAN) {
          [x, y] = [u, v];
          T.bx[b] = Math.max(0, Math.min(65535, Math.round(((x - x0) / S) * 65535)));
          T.by[b] = Math.max(0, Math.min(65535, Math.round(((y - y0) / S) * 65535)));
          moved++;
        }
      }
      if (!seg.length) continue;
      const // most houses have no street near them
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
  const [m, g] = seg.length && T.pn?.length ? outlines(T, probe, at, () => from) : [0, 0];
  return [moved + m, gone + g];
}
const area = (P) => P.reduce((n, p, i) => n + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
// the smallest box around an outline: half its length and width, middle, direction
function around(P) {
  let best = [1e9, 1e9];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1) return;
    const c = (b[0] - a[0]) / l,
      s = (b[1] - a[1]) / l,
      [u, v] = [(p) => p[0] * c + p[1] * s, (p) => p[1] * c - p[0] * s].map((f) => [
        Math.min(...P.map(f)),
        Math.max(...P.map(f)),
      ]),
      L = (u[1] - u[0]) / 2,
      W = (v[1] - v[0]) / 2,
      [m, n] = [(u[0] + u[1]) / 2, (v[0] + v[1]) / 2];
    if (L * W < best[0] * best[1])
      best = [Math.max(L, W), Math.min(L, W), m * c - n * s, m * s + n * c, Math.atan2(s, c) + (L < W ? Math.PI / 2 : 0)];
  });
  return best;
}
// what lies on the side of a line where nx, ny points: x nx + y ny > d
function clip(P, nx, ny, d) {
  const out = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      u = a[0] * nx + a[1] * ny - d,
      v = b[0] * nx + b[1] * ny - d;
    if (u >= 0) out.push(a);
    if (u >= 0 !== v >= 0) out.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)]);
  });
  return out;
}
// The same for houses that are kept as outlines. A small one is moved, of others a straight cut along the kerb takes what is in the street; an
// elevated station hangs over it (T.hang: the box around it, from the middle of its cell)
function outlines(T, probe, at, from) {
  const px = [],
    py = [],
    pn = [];
  let moved = 0,
    gone = 0;
  for (let k = 0, p = 0, r = 0, v = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * S,
      Y = ((k >> 2) + 0.5) * S,
      before = px.length;
    for (const end = p + T.c[k][3]; p < end; p++) {
      const first = v,
        r0 = r;
      let R = [];
      for (let q = 0; q < T.pr[p]; q++) {
        const P = [];
        for (let j = T.pn[r++]; j > 0; j--, v++) P.push([X + T.px[v] / 20, Y + T.py[v] / 20]);
        R.push(P);
      }
      const keep = () => {
        for (let q = first; q < v; q++) (px.push(T.px[q]), py.push(T.py[q]));
        for (let q = r0; q < r; q++) pn.push(T.pn[q]);
      };
      const P0 = R[0];
      if (!P0 || P0.length < 3 || T.ph[p] < 20) {
        keep();
        continue;
      }
      let mx = 0,
        my = 0;
      const middle = () => {
        const A = area(R[0]) * 6 || 1;
        ((mx = 0), (my = 0));
        R[0].forEach(([x, y], i) => {
          const [u, w] = R[0][(i + 1) % R[0].length],
            z = x * w - u * y;
          ((mx += ((x + u) * z) / A), (my += ((y + w) * z) / A));
        });
      };
      const deep = () => {
        at[0] = 0;
        R[0].forEach(([x, y], i) => {
          const [u, w] = R[0][(i + 1) % R[0].length],
            n = Math.max(1, Math.ceil(Math.hypot(u - x, w - y) / 3));
          for (let j = 0; j < n; j++) probe(x + ((u - x) * j) / n, y + ((w - y) * j) / n, mx, my);
        });
        return at[0];
      };
      middle();
      if (deep() <= DEEP) {
        keep();
        continue;
      }
      const hang = (p, P) => {
        const [l, w, x, y, a] = around(P);
        (T.hang ??= [])[p] = { l, w, x: x - X, y: y - Y, a };
      };
      const size = Math.max(...P0.map((q) => Math.hypot(q[0] - mx, q[1] - my))),
        was = Math.abs(area(P0));
      if ((T.pk[p] & 15) === 6 && size > 70 && T.ph[p] / 20 > ROOM + 6 && T.ph[p] / 20 < 30 && at[0] > from()[4] - 1.6) {
        hang(p, P0);
        keep();
        continue;
      }
      if (size < 22)
        for (let n = 0, way = 0; n < 2 && at[0] > 0.05 && way + at[0] <= MOST; n++) {
          const [d, x, y] = at;
          R = R.map((P) => P.map((q) => [q[0] + x * d, q[1] + y * d]));
          way += d;
          middle();
          deep();
        }
      if (at[0] > DEEP) {
        // from where it stood: a cut for each street, or for each piece of one that bends
        if (size < 22) R = R.map((P, i) => (i ? P : P0));
        middle();
        deep();
        for (let n = 0; n < 6 && at[0] > 0.3; n++) {
          const s = from(),
            [, nx, ny] = at,
            d = s[0] * nx + s[1] * ny + s[4];
          R = R.map((P) => clip(P, nx, ny, d)).filter((P, i) => P.length > 2 || !i);
          if (R[0].length < 3 || Math.abs(area(R[0])) < Math.max(20, was * 0.4)) break;
          middle();
          deep();
        }
      }
      if (R[0].length < 3 || Math.abs(area(R[0])) < Math.max(20, was * 0.4) || at[0] > DEEP) {
        if (T.ph[p] / 20 > ROOM + 2.5 && over(T.pk[p] & 15, ...around(P0).slice(0, 2))) {
          hang(p, P0);
          keep();
          continue;
        }
        R = [Array(3).fill(P0[0])]; // nothing is left of it, as in js/th/transit/city.js
        T.ph[p] = 0;
        gone++;
      } else moved++;
      T.pr[p] = R.length;
      for (const P of R) {
        pn.push(P.length);
        for (const [x, y] of P) (px.push(Math.round((x - X) * 20)), py.push(Math.round((y - Y) * 20)));
      }
    }
    T.c[k][4] = px.length - before;
  }
  if (moved + gone) Object.assign(T, { px: Int16Array.from(px), py: Int16Array.from(py), pn: Uint16Array.from(pn) });
  return [moved, gone];
}
const RIM = 160; // half the longest house and the widest street
/** the streets of a square that lies u squares east and v north of another, those near an edge, as aside() wants them: decimetres from the
 *  corner of that other one */
export function rim(T, u = 0, v = 0) {
  const out = [];
  for (let k = 0, r = 0, p = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * S * 10,
      Y = ((k >> 2) + 0.5) * S * 10;
    for (let i = 0; i < T.c[k][5]; i++, r++)
      for (let j = 0; j < T.rn[r]; j++, p++) {
        if (!j || T.rc[r] > 4.5 || T.rf[r] & (4 | 32)) continue;
        const s = [X + T.rx[p - 1], Y + T.ry[p - 1], X + T.rx[p], Y + T.ry[p]],
          low = Math.min(...s),
          high = Math.max(...s);
        if (low < RIM * 10 || high > 50000 - RIM * 10)
          out.push([s[0] + u * 50000, s[1] + v * 50000, s[2] + u * 50000, s[3] + v * 50000, T.rw[r]]);
      }
  }
  return out;
}
