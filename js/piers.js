// Where the piers of an elevated road or railway stand: one every 34 m (28 under rails) in the middle, or a few metres off it with an arm where a
// street, a track or a lower deck is in the way; two legs with a beam across only where that does not help. Tracks that run side by side
// share one row of columns under one crosshead, as the Skytrain does. Pure sums, for the picture (js/worker.js) and for what one bumps into
// (js/play/cells.js). No three.js.
const ALONG = [0, 3, -3, 6, -6, 9, -9, 12, -12], // metres it may move
  REACH = 13, // metres from the edge of the deck to a leg beside it
  OFF = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7], // metres a single column may stand off the middle
  SIDE = 7.6, // tracks closer than this share their columns
  SLIM = 0.65, // half the width of a column in a narrow median
  ROOM = 1.6, // what is less than this below the deck runs beside it or into it
  PASS = 3.4; // room for whoever drives below a crosshead
/** numbers for each part: x, y north, angle of its first side, half its sides, from, to (heights), what: 0 a leg, 1 a crosshead only seen near,
 *  2 a beam, 3 the kerbed island round the foot of a leg that touches the asphalt, only to be seen; and how the pier stands: 0 in the middle, 1 beside it, 2 on two legs; 4 more where tracks share it */
export const PART = 9;
const G = 30, // side of the squares in which streets are looked up
  NEAR = 2, // a leg and the gap beside it at most
  NONE = [];
const wider = (a, n) => {
  if (n <= a.length) return a;
  const b = new a.constructor(Math.max(n, a.length * 2));
  b.set(a);
  return b;
};
/** The streets a leg must keep off, sorted by place. add(line, x, y): a line whose 0, 0 lies at x, y; some(x, y, test) -> whether test(x, y, dx,
 *  dy, half its width, height from, height to, is it a track) says yes to one of its pieces near there. In plain arrays: the streets of nine
 *  squares are a hundred thousand pieces, and as small lists they filled the memory of a phone */
export class Field {
  s = new Float64Array(8 * 4096); // the pieces
  n = 0;
  last = new Map(); // square -> its last entry, counted from 1 ...
  prev = new Int32Array(16384); // ... the one before it ...
  piece = new Int32Array(16384); // ... and whose they are
  entries = 0;
  tracks = new Map(); // elevated rails, seen from further off
  shut = null; // (x, y) => true where no pier may stand, whatever runs there
  add(M, x = 0, y = 0) {
    if ((M.c > 6.5 && M.c < 8) || !(M.w > 0)) return this;
    const w = M.c >= 8 ? Math.max(M.w / 2, 1.9) : M.w / 2,
      q = w + NEAR,
      rail = M.c >= 8,
      reach = q + G * 0.71;
    this.s = wider(this.s, (this.n + M.x.length) * 8);
    for (let i = 1; i < M.x.length; i++) {
      const ax = M.x[i - 1] + x,
        ay = M.y[i - 1] + y,
        bx = M.x[i] + x,
        by = M.y[i] + y,
        dx = bx - ax,
        dy = by - ay,
        h0 = M.h ? M.h[i - 1] : 0,
        h1 = M.h ? M.h[i] : 0,
        l = Math.hypot(dx, dy) || 1,
        s = this.s,
        me = this.n++;
      s[me * 8] = ax;
      s[me * 8 + 1] = ay;
      s[me * 8 + 2] = dx;
      s[me * 8 + 3] = dy;
      s[me * 8 + 4] = w;
      s[me * 8 + 5] = h0;
      s[me * 8 + 6] = h1;
      s[me * 8 + 7] = rail ? 1 : 0;
      for (let u = Math.floor((Math.min(ax, bx) - q) / G); u <= (Math.max(ax, bx) + q) / G; u++)
        for (let v = Math.floor((Math.min(ay, by) - q) / G); v <= (Math.max(ay, by) + q) / G; v++) {
          // a long slanting piece passes only some of the squares of its box
          if (Math.abs(((u + 0.5) * G - ax) * dy - ((v + 0.5) * G - ay) * dx) / l > reach) continue;
          const k = u * 65536 + v,
            e = ++this.entries;
          if (e >= this.prev.length) ((this.prev = wider(this.prev, e + 1)), (this.piece = wider(this.piece, e + 1)));
          this.prev[e] = this.last.get(k) ?? 0;
          this.piece[e] = me;
          this.last.set(k, e);
        }
      if (rail && M.h)
        for (let u = Math.floor((Math.min(ax, bx) - 17) / G); u <= (Math.max(ax, bx) + 17) / G; u++)
          for (let v = Math.floor((Math.min(ay, by) - 17) / G); v <= (Math.max(ay, by) + 17) / G; v++) {
            const k = u * 65536 + v,
              b = this.tracks.get(k),
              t = [ax, ay, dx, dy, w, h0, h1];
            b ? b.push(t) : this.tracks.set(k, [t]);
          }
    }
    return this;
  }
  /** the tracks beside x, y as high as `up`, across nx, ny: metres to each, sorted, with 0 for the one itself */
  beside(x, y, nx, ny, up) {
    const out = [0];
    for (const [ax, ay, dx, dy, , h0, h1] of this.tracks.get(Math.floor(x / G) * 65536 + Math.floor(y / G)) || NONE) {
      const l = Math.hypot(dx, dy),
        d = nx * dy - ny * dx;
      if (l < 0.1 || Math.abs(d) < 0.94 * l) continue; // not side by side
      const t = ((x - ax) * ny - (y - ay) * nx) / (dx * ny - dy * nx),
        o = (ax + dx * t - x) * nx + (ay + dy * t - y) * ny;
      if (t < -0.02 || t > 1.02 || Math.abs(o) > 16 || Math.abs(h0 + (h1 - h0) * t - up) > 1.5) continue;
      if (!out.some((q) => Math.abs(q - o) < 1.2)) out.push(o);
    }
    return out.sort((a, b) => a - b);
  }
  some(x, y, test) {
    const { s, prev, piece } = this;
    for (let e = this.last.get(Math.floor(x / G) * 65536 + Math.floor(y / G)) ?? 0; e; e = prev[e]) {
      const o = piece[e] * 8;
      if (test(s[o], s[o + 1], s[o + 2], s[o + 3], s[o + 4], s[o + 5], s[o + 6], s[o + 7])) return true;
    }
    return false;
  }
}
/** The same seen from some kilometres off: a plain row down the middle. Whether one stands three metres further left nobody sees from there, and
 *  to find that out for all of Bangkok took ten seconds of every visit */
export function row(L) {
  const rail = L.c >= 8,
    every = rail ? 28 : 34,
    th = rail ? 1.7 : 1.5,
    r = rail ? 0.85 : Math.min(1.5, 0.7 + L.w * 0.05),
    low = L.g ? -2 : 0,
    out = [];
  let next = every / 2,
    d = 0;
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      l = Math.hypot(dx, dy) || 1;
    for (; next < d + l; next += every) {
      const t = (next - d) / l,
        mix = (a) => (a ? a[i - 1] * (1 - t) + a[i] * t : 0),
        up = mix(L.h),
        foot = mix(L.g);
      if (up >= 4.2) out.push(mix(L.x), mix(L.y), Math.atan2(-dx, -dy), r, r * 0.85, foot + low, foot + up - th, 0, 0);
    }
    d += l;
  }
  return Float32Array.from(out);
}
/** L: a line with heights h above the ground (js/worker.js); all: the lines around it, or a Field of them in which the 0, 0 of L lies at X, Y
 *  -> Float32Array of parts */
export function piers(L, all, X = 0, Y = 0) {
  const n = L.x.length,
    D = new Float32Array(n),
    rail = L.c >= 8,
    every = rail ? 28 : 34,
    th = rail ? 1.7 : 1.5,
    half = rail ? Math.max(L.w / 2, 2.35) : L.w / 2,
    r = rail ? 0.85 : Math.min(1.5, 0.7 + L.w * 0.05),
    out = [];
  for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
  const field = all instanceof Field ? all : all.reduce((f, M) => f.add(M), new Field());
  const at = (s) => {
      let i = 1;
      while (i < n - 1 && D[i] < s) i++;
      const t = (s - D[i - 1]) / Math.max(D[i] - D[i - 1], 0.01),
        mix = (a) => (a ? a[i - 1] * (1 - t) + a[i] * t : 0),
        l = Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) || 1;
      return {
        x: mix(L.x),
        y: mix(L.y),
        up: mix(L.h),
        foot: mix(L.g),
        nx: -(L.y[i] - L.y[i - 1]) / l,
        ny: (L.x[i] - L.x[i - 1]) / l,
      };
    },
    free = (x, y, up, gap) => {
      ((x += X), (y += Y));
      if (field.shut?.(x, y)) return false;
      return !field.some(x, y, (ax, ay, dx, dy, w, h0, h1) => {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(ax + dx * t - x, ay + dy * t - y) < w + gap && h0 + (h1 - h0) * t < up - ROOM;
      });
    },
    // may there be a crosshead from o = a to b under the deck: a slip road that climbs beside it runs through there
    open = (p, a, b, y0, y1) => {
      const n = Math.ceil((b - a) / 1.2);
      for (let i = 0; i <= n; i++) {
        const o = a + ((b - a) * i) / n,
          x = p.x + p.nx * o + X,
          y = p.y + p.ny * o + Y;
        const shut = field.some(x, y, (ax, ay, dx, dy, w, h0, h1, track) => {
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
            h = h0 + (h1 - h0) * t;
          // (tracks a little lower lie on it as well)
          return (
            h > y0 - PASS &&
            h < (rail && track ? p.up - ROOM : y1 - 0.05) &&
            Math.hypot(ax + dx * t - x, ay + dy * t - y) < w + 0.3
          );
        });
        if (shut) return false;
      }
      return true;
    },
    // is there asphalt where a leg stands, or right beside it
    bare = (x, y, hx) => {
      ((x += X), (y += Y));
      return field.some(x, y, (ax, ay, dx, dy, w, h0, h1, track) => {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        return !track && h0 + (h1 - h0) * t < 0.6 && Math.hypot(ax + dx * t - x, ay + dy * t - y) < w + hx + 0.5;
      });
    },
    island = (p, o, hx, hz) =>
      bare(p.x + p.nx * o, p.y + p.ny * o, hx) && part(p, o, hx + 0.16, hz + 1.5, p.foot - 0.3, p.foot + 0.2, 3, 0),
    part = (p, o, hx, hz, y0, y1, what, how) =>
      out.push(p.x + p.nx * o, p.y + p.ny * o, Math.atan2(-p.ny, p.nx), hx, hz, y0, y1, what, how);
  for (let s = every / 2; s < D[n - 1]; s += every) {
    let mid = 0, // the middle of what it carries, and how far that reaches to each side
      wide = half,
      shared = 0;
    if (rail) {
      // the westernmost of the tracks side by side builds for all of them
      const p = at(s),
        way = p.nx + p.ny * 0.3 > 0 ? 1 : -1,
        l = field.beside(p.x + X, p.y + Y, p.nx * way, p.ny * way, p.up);
      let first = 0;
      while (l[first] < -0.1) {
        let k = first;
        while (l[k + 1] < l[first] + SIDE) k++;
        if (l[k] > -0.1) break;
        first = k + 1;
      }
      if (l[first] < -0.1) continue;
      const last = l.filter((o) => o < SIDE).pop();
      if (last > 0.1) {
        mid = (last / 2) * way;
        wide = last / 2 + half;
        shared = 4;
      }
    }
    // from where to where the crosshead of a column that stands o metres off the middle reaches: over the whole deck, or as far as whoever
    // passes beside it leaves room, but under a good piece of the deck; null when even that is not to be had
    const span = (p, o, hx) => {
      const c = mid + o,
        ok = (a, b) => open(p, a, b, p.up - th - 1.5, p.up - th * 0.55);
      let a = Math.min(mid - wide * 0.85, c - hx),
        b = Math.max(mid + wide * 0.85, c + hx);
      if (ok(a, b)) return [a, b];
      if (!ok(c - hx, c + hx)) return null;
      while (a < c - hx && !ok(a, c)) a = Math.min(a + 0.8, c - hx);
      while (b > c + hx && !ok(c, b)) b = Math.max(b - 0.8, c + hx);
      return Math.min(b, mid + wide) - Math.max(a, mid - wide) > Math.min(1.2, wide) ? [a, b] : null;
    };
    const tries = ALONG.map((d) => s + d)
        .filter((v) => v > 0 && v < D[n - 1])
        .map(at)
        .filter((p) => p.up >= 4.2),
      low = L.g ? -2 : 0,
      // where the median is narrow, a slim column that is longer along the street; at worst it takes a hand's breadth of the lane
      sizes = rail ? [[r, r * 0.85, 0.3], [SLIM, 1.1, 0.05], [SLIM, 1.1, -0.35]] : [[r, r * 0.85, 0.3]], // prettier-ignore
      spots = tries.flatMap((p, i) => OFF.map((o) => [p, o, Math.abs(o) + i * 0.3])).sort((a, b) => a[2] - b[2]);
    let one = null,
      hx = 0,
      hz = 0;
    for (const [w, l, gap] of sizes) {
      one = spots.find(([p, o]) => free(p.x + p.nx * (mid + o), p.y + p.ny * (mid + o), p.up, w + gap) && ((!o && !shared) || span(p, o, w))); // prettier-ignore
      if (one) {
        [hx, hz] = [w, l];
        break;
      }
    }
    if (one) {
      const [p, o] = one,
        top = p.foot + p.up;
      if (!o && !shared) {
        part(p, 0, hx, hz, p.foot + low, top - th, 0, 0);
        island(p, 0, hx, hz);
        const reach = [Math.min(half * 0.85, 5), hx * 1.4].find((q) => open(p, -q, q, p.up - th - 1.3, p.up - th * 0.5));
        if (L.w > 8 && reach) part(p, 0, reach, r * 0.7, top - th - 1.3, top - th * 0.5, 1, 0);
        continue;
      }
      const how = (o ? 1 : 0) + shared,
        [a, b] = span(p, o, hx);
      part(p, mid + o, hx, hz, p.foot + low, top - th - 0.2, 0, how);
      island(p, mid + o, hx, hz);
      part(p, (a + b) / 2, (b - a) / 2, r * 0.75, top - th - 1.5, top - th * 0.55, 2, how);
      continue;
    }
    // two legs, as close to the bridge as there is room for them
    const thin = rail ? 0.65 : r * 0.8;
    for (const p of tries) {
      const side = (k) => {
          for (let o = Math.max(wide - thin, 2); o < wide + REACH + (rail ? 6 : 0); o += 0.75)
            if (free(p.x + p.nx * (mid + o * k), p.y + p.ny * (mid + o * k), p.up, thin + 0.4)) return o;
          return 0;
        },
        [a, b] = [side(1), side(-1)];
      if (!a || !b || !open(p, mid - b - thin, mid + a + thin, p.up - th - 1.5, p.up - th * 0.55)) continue;
      const top = p.foot + p.up;
      part(p, mid + a, thin, thin, p.foot + low, top - th - 0.2, 0, 2 + shared);
      part(p, mid - b, thin, thin, p.foot + low, top - th - 0.2, 0, 2 + shared);
      part(p, mid + (a - b) / 2, (a + b) / 2 + thin, thin * 0.9, top - th - 1.5, top - th * 0.55, 2, 2 + shared);
      break;
    }
  }
  return Float32Array.from(out);
}
