// Finding the way: a network of roads, the quickest way through it, and what to say at the corners. Country metres (js/land/frame.js)
// throughout. Runs in a worker (js/play/hud/desk-worker.js, in the helper) and in Node (tools/test/route.mjs); it knows nothing of the page.
//
//   net = new Net({...}) or Net.fromLines(lines)      find([nets], from, to, { by, heading }) -> route      new Guide(route).at(E, N)
//
// Classes of road as in the map tiles: 0 motorway, 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 residential, 6 service, 7 track.
// Flags: 1 a link (ramp), 2 one-way in the direction of its points, 4 on a bridge or raised.
const { min, max, abs, hypot, atan2, PI, sqrt, floor } = Math;
export const LINK = 1,
  ONEWAY = 2,
  RAISED = 4;
// what an ordinary driver makes of each class, km/h, corners and lights included
const PACE = [98, 80, 62, 52, 44, 26, 14, 20, 0, 0, 0];
// Who may go where. Motorways and expressways are closed to two and three wheels in Thailand, and to walkers.
export const WAYS = {
  car: { pace: PACE, top: 125, most: 98 },
  scooter: { pace: PACE.map((v, i) => (i ? min(v, 68) + (i > 2 ? 3 : 0) : 0)), top: 75, most: 68 },
  tuktuk: { pace: PACE.map((v, i) => (i ? min(v, 48) : 0)), top: 55, most: 48 },
  cycle: { pace: PACE.map((v, i) => (i ? 16 : 0)), top: 18, most: 16 },
  foot: { pace: PACE.map((v, i) => (i ? 5 : 0)), top: 5, most: 5, both: true },
};
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));

export class Net {
  // x, y of the nodes; per edge: a, b its nodes, c class, f flags, v km/h (0 not known), name and ref: index into `names` (-1 none);
  // at[e] .. at[e + 1] its points in px, py, both ends among them. names = [[English, Thai], ...]
  constructor({ x, y, a, b, c, f, v = null, name = null, ref = null, at, px, py, names = [] }) {
    Object.assign(this, { x, y, a, b, c, f, v, name, ref, at, px, py, names });
    const n = (this.nodes = x.length),
      m = (this.edges = a.length);
    this.len = new Float32Array(m);
    for (let e = 0; e < m; e++) {
      let l = 0;
      for (let i = at[e] + 1; i < at[e + 1]; i++) l += hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
      this.len[e] = max(l, 0.1);
    }
    // the edges at each node: an entry is e * 2, plus 1 where the edge arrives instead of leaving
    const head = (this.head = new Uint32Array(n + 1));
    for (let e = 0; e < m; e++) (head[a[e] + 1]++, head[b[e] + 1]++);
    for (let i = 0; i < n; i++) head[i + 1] += head[i];
    const fill = head.slice(),
      out = (this.out = new Uint32Array(m * 2));
    for (let e = 0; e < m; e++) {
      out[fill[a[e]]++] = e * 2;
      out[fill[b[e]]++] = e * 2 + 1;
    }
    this.grid = null;
    this.tmp = null;
  }

  /** A network from loose lines [{ x, y, h, c, f, name, ref }], which meet wherever an end lies on another line or two lines share a point */
  static fromLines(lines, names = []) {
    const NEAR = 0.75,
      CELL = 25;
    lines = lines.filter((l) => l.c < 8 && l.x.length > 1);
    const segs = new Map(),
      cell = (i, j) => i * 100003 + j;
    lines.forEach((l, k) => {
      for (let i = 1; i < l.x.length; i++) {
        const x0 = floor(min(l.x[i - 1], l.x[i]) / CELL),
          x1 = floor(max(l.x[i - 1], l.x[i]) / CELL),
          y0 = floor(min(l.y[i - 1], l.y[i]) / CELL),
          y1 = floor(max(l.y[i - 1], l.y[i]) / CELL);
        for (let p = x0; p <= x1; p++)
          for (let q = y0; q <= y1; q++) {
            const key = cell(p, q);
            (segs.get(key) ?? segs.set(key, []).get(key)).push(k, i);
          }
      }
    });
    // where each line has to be cut: [which piece, how far along it, x, y]
    const cuts = lines.map(() => []);
    const meet = (k, i, end) => {
      const l = lines[k],
        x = l.x[i],
        y = l.y[i],
        h = l.h ? l.h[i] : 0;
      let met = false;
      for (const dx of [-NEAR, NEAR])
        for (const dy of [-NEAR, NEAR]) {
          const s = segs.get(cell(floor((x + dx) / CELL), floor((y + dy) / CELL)));
          if (!s) continue;
          for (let j = 0; j < s.length; j += 2) {
            const K = s[j],
              I = s[j + 1],
              o = lines[K];
            if (K === k) continue;
            const ax = o.x[I - 1],
              ay = o.y[I - 1],
              ux = o.x[I] - ax,
              uy = o.y[I] - ay,
              L2 = ux * ux + uy * uy || 1,
              t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / L2));
            if (hypot(ax + ux * t - x, ay + uy * t - y) > NEAR) continue;
            if (abs((o.h ? o.h[I - 1] + (o.h[I] - o.h[I - 1]) * t : 0) - h) > 3) continue; // passes above or below
            // the middle of a line only counts where the other one has a point there too: roads that merely cross have none
            const l1 = sqrt(L2);
            if (!end && min(t, 1 - t) * l1 > NEAR) continue;
            cuts[K].push([I, t, x, y]);
            met = true;
          }
        }
      if (met && !end) cuts[k].push([i, 1, x, y]);
    };
    lines.forEach((l, k) => {
      for (let i = 0; i < l.x.length; i++) meet(k, i, i === 0 || i === l.x.length - 1);
    });
    // nodes: points closer than NEAR are one
    const X = [],
      Y = [],
      at = new Map();
    const node = (x, y) => {
      const i = floor(x),
        j = floor(y);
      for (let p = i - 1; p <= i + 1; p++)
        for (let q = j - 1; q <= j + 1; q++)
          for (const n of at.get(cell(p, q)) || []) if (hypot(X[n] - x, Y[n] - y) < NEAR) return n;
      const key = cell(i, j);
      (at.get(key) ?? at.set(key, []).get(key)).push(X.length);
      return (X.push(x), Y.push(y)) - 1;
    };
    const E = { a: [], b: [], c: [], f: [], v: [], name: [], ref: [], at: [0], px: [], py: [] };
    lines.forEach((l, k) => {
      const C = cuts[k].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      let xs = [l.x[0]],
        ys = [l.y[0]],
        a = node(l.x[0], l.y[0]);
      const close = (x, y) => {
        const b = node(x, y);
        if (b === a && xs.length < 3) return;
        E.a.push(a);
        E.b.push(b);
        E.c.push(l.c);
        E.f.push(l.f);
        E.v.push(l.v || 0);
        E.name.push(l.name ?? -1);
        E.ref.push(l.ref ?? -1);
        E.px.push(...xs, x);
        E.py.push(...ys, y);
        E.at.push(E.px.length);
        a = b;
        xs = [x];
        ys = [y];
      };
      let j = 0;
      for (let i = 1; i < l.x.length; i++) {
        for (; j < C.length && C[j][0] === i; j++) {
          const [, , x, y] = C[j];
          if (hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]) > NEAR) close(x, y);
          else if (xs.length > 1) (xs.pop(), ys.pop(), close(x, y));
        }
        if (i === l.x.length - 1) close(l.x[i], l.y[i]);
        else if (hypot(l.x[i] - xs[xs.length - 1], l.y[i] - ys[ys.length - 1]) > 0.05) (xs.push(l.x[i]), ys.push(l.y[i]));
      }
    });
    return new Net({
      x: Float32Array.from(X),
      y: Float32Array.from(Y),
      a: Uint32Array.from(E.a),
      b: Uint32Array.from(E.b),
      c: Uint8Array.from(E.c),
      f: Uint8Array.from(E.f),
      v: Uint8Array.from(E.v),
      name: Int32Array.from(E.name),
      ref: Int32Array.from(E.ref),
      at: Uint32Array.from(E.at),
      px: Float32Array.from(E.px),
      py: Float32Array.from(E.py),
      names,
    });
  }

  // ---- what lies near a point ----
  index() {
    // edges by square, as one long list: far lighter than a map of arrays for half a million of them
    const { px, py, at } = this,
      m = this.edges,
      side = (this.side = this.edges > 60000 ? 1000 : 250);
    let x0 = 1e12,
      y0 = 1e12,
      x1 = -1e12,
      y1 = -1e12;
    for (let i = 0; i < px.length; i++) {
      if (px[i] < x0) x0 = px[i];
      if (px[i] > x1) x1 = px[i];
      if (py[i] < y0) y0 = py[i];
      if (py[i] > y1) y1 = py[i];
    }
    const w = floor((x1 - x0) / side) + 1,
      h = floor((y1 - y0) / side) + 1,
      start = new Uint32Array(w * h + 1);
    const cells = (e, f) => {
      let last = -1;
      for (let i = at[e] + 1; i < at[e + 1]; i++) {
        const p0 = floor((min(px[i - 1], px[i]) - x0) / side),
          p1 = floor((max(px[i - 1], px[i]) - x0) / side),
          q0 = floor((min(py[i - 1], py[i]) - y0) / side),
          q1 = floor((max(py[i - 1], py[i]) - y0) / side);
        for (let q = q0; q <= q1; q++)
          for (let p = p0; p <= p1; p++) {
            const k = q * w + p;
            if (k !== last) f(k);
            last = k;
          }
      }
    };
    for (let e = 0; e < m; e++) cells(e, (k) => start[k + 1]++);
    for (let k = 0; k < w * h; k++) start[k + 1] += start[k];
    const fill = start.slice(),
      list = new Uint32Array(start[w * h]);
    for (let e = 0; e < m; e++) cells(e, (k) => (list[fill[k]++] = e));
    this.grid = { x0, y0, w, h, start, list };
  }

  /** The edges within `reach` of a point, nearest first: { e, d how far off, t metres along the edge, x, y, dir the direction there } */
  near(x, y, reach = 60, ok = null) {
    if (!this.edges) return [];
    if (!this.grid) this.index();
    const { x0, y0, w, h, start, list } = this.grid,
      s = this.side,
      best = new Map(),
      { px, py, at } = this;
    for (let q = max(0, floor((y - reach - y0) / s)); q <= min(h - 1, floor((y + reach - y0) / s)); q++)
      for (let p = max(0, floor((x - reach - x0) / s)); p <= min(w - 1, floor((x + reach - x0) / s)); p++)
        for (let j = start[q * w + p]; j < start[q * w + p + 1]; j++) {
          const e = list[j];
          if (best.has(e) || (ok && !ok(this.c[e], this.f[e]))) continue;
          let r = null,
            along = 0;
          for (let i = at[e] + 1; i < at[e + 1]; i++) {
            const ax = px[i - 1],
              ay = py[i - 1],
              ux = px[i] - ax,
              uy = py[i] - ay,
              L = hypot(ux, uy) || 1e-6,
              t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / (L * L))),
              d = hypot(ax + ux * t - x, ay + uy * t - y);
            if (d < (r ? r.d : reach)) r = { e, d, t: along + t * L, x: ax + ux * t, y: ay + uy * t, dir: atan2(ux, uy) };
            along += L;
          }
          best.set(e, r);
        }
    return [...best.values()].filter(Boolean).sort((p, q) => p.d - q.d);
  }
  title(i) {
    return i >= 0 ? this.names[i] || null : null;
  }
  // memory for a search, kept between searches; `turn` says which search a node was last touched by
  room() {
    const n = this.nodes;
    return (this.tmp ??= {
      turn: 0,
      side: [0, 1].map(() => ({
        d: new Float64Array(n),
        from: new Int32Array(n),
        seen: new Uint32Array(n),
        done: new Uint32Array(n),
      })),
    });
  }
}

// ---- a heap of nodes by cost ----
class Heap {
  constructor(n = 4096) {
    this.k = new Float64Array(n);
    this.v = new Uint32Array(n);
    this.n = 0;
  }
  push(key, val) {
    if (this.n === this.k.length) {
      const k = new Float64Array(this.n * 2),
        v = new Uint32Array(this.n * 2);
      (k.set(this.k), v.set(this.v));
      ((this.k = k), (this.v = v));
    }
    const { k, v } = this;
    let i = this.n++;
    while (i) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop() {
    const { k, v } = this,
      top = v[0],
      n = --this.n,
      key = k[n],
      val = v[n];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= n) break;
      if (c + 1 < n && k[c + 1] < k[c]) c++;
      if (k[c] >= key) break;
      k[i] = k[c];
      v[i] = v[c];
      i = c;
    }
    k[i] = key;
    v[i] = val;
    return top;
  }
}

// Streets closed to traffic at this hour, as lines [E, N, ...] (js/traffic/closed.js). They are not forbidden, or nobody could be led to a door
// in one, only as slow as it is to walk there.
const SLOW = 25;
function closes(net, shut) {
  const key = shut?.length ? shut.map((l) => l.slice(0, 2)).join(' ') : '';
  if ((net.shutBy || '') === key) return;
  net.shutBy = key;
  net.shut = null;
  if (!key) return;
  const count = new Map(),
    away = (l, x, y) => {
      let best = 1e9;
      for (let i = 2; i < l.length; i += 2) {
        const dx = l[i] - l[i - 2],
          dy = l[i + 1] - l[i - 1],
          t = max(0, min(1, ((x - l[i - 2]) * dx + (y - l[i - 1]) * dy) / (dx * dx + dy * dy || 1)));
        best = min(best, hypot(l[i - 2] + dx * t - x, l[i - 1] + dy * t - y));
      }
      return best;
    };
  for (const l of shut)
    for (let i = 2; i < l.length; i += 2)
      for (const { e } of net.near(
        (l[i - 2] + l[i]) / 2,
        (l[i - 1] + l[i + 1]) / 2,
        hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]) / 2 + 5,
      )) {
        const a = net.at[e],
          b = net.at[e + 1] - 1;
        if ([a, (a + b) >> 1, b].every((k) => away(l, net.px[k], net.py[k]) < 7)) count.set(e, 1);
      }
  net.shut = count.size ? count : null;
}
/** Seconds it takes along an edge */
const cost = (net, e, way) => {
  const pace = way.pace[net.c[e]];
  if (!pace) return Infinity;
  const v = net.v?.[e] ? min(way.most, net.sure ? net.v[e] : min(net.v[e] * 0.85, pace * 1.25)) : pace,
    link = net.f[e] & LINK ? 0.62 : 1;
  return (net.len[e] / max(5, v * link)) * (net.shut?.has(e) && !way.both ? 3.6 * SLOW : 3.6) + 1.2; // every junction costs a moment, so that the way does not zigzag
};

// The quickest way from any of `from` to any of `to`, each [[node, seconds], ...]: from both ends at once, each side drawn towards the
// other (the two pulls are made to agree, or the first meeting would not be the best). -> { cost, edges: [e * 2 + 1 where against its points] }
function search(net, from, to, way) {
  if (!from.length || !to.length) return null;
  const { x, y, a, b, f, head, out } = net,
    T = net.room(),
    turn = ++T.turn,
    [F, B] = T.side,
    fast = way.top / 3.6,
    centre = (s) => {
      const n = [s.reduce((q, [v]) => q + x[v], 0) / s.length, s.reduce((q, [v]) => q + y[v], 0) / s.length];
      return [...n, max(...s.map(([v]) => hypot(x[v] - n[0], y[v] - n[1])))];
    },
    [sx, sy, sr] = centre(from),
    [gx, gy, gr] = centre(to),
    pull = (v) => (max(0, hypot(x[v] - gx, y[v] - gy) - gr) - max(0, hypot(x[v] - sx, y[v] - sy) - sr)) / (2 * fast),
    HF = new Heap(),
    HB = new Heap();
  let best = Infinity,
    mid = -1,
    count = 0;
  const begin = (S, H, list, sign) => {
    for (const [v, c] of list) {
      if (S.seen[v] === turn && S.d[v] <= c) continue;
      S.seen[v] = turn;
      S.d[v] = c;
      S.from[v] = -1;
      H.push(c + sign * pull(v), v);
    }
  };
  begin(F, HF, from, 1);
  begin(B, HB, to, -1);
  for (const [v] of to) if (F.seen[v] === turn && F.d[v] + B.d[v] < best) ((best = F.d[v] + B.d[v]), (mid = v));
  while (HF.n && HB.n && HF.k[0] + HB.k[0] < best) {
    const fwd = HF.k[0] <= HB.k[0] ? HF.n < HB.n * 4 || HF.n < 64 : !(HB.n < HF.n * 4 || HB.n < 64),
      S = fwd ? F : B,
      O = fwd ? B : F,
      H = fwd ? HF : HB,
      u = H.pop();
    if (S.done[u] === turn) continue;
    S.done[u] = turn;
    count++;
    const du = S.d[u];
    for (let j = head[u]; j < head[u + 1]; j++) {
      const o = out[j],
        e = o >> 1,
        back = o & 1;
      // forwards an edge is left at its start, backwards it is entered from its end
      if (!way.both && f[e] & ONEWAY && (fwd ? back : !back)) continue;
      const w = back ? a[e] : b[e];
      if (S.done[w] === turn) continue;
      const d = du + cost(net, e, way);
      if (!(d < Infinity) || (S.seen[w] === turn && S.d[w] <= d)) continue;
      S.seen[w] = turn;
      S.d[w] = d;
      S.from[w] = o;
      H.push(d + (fwd ? pull(w) : -pull(w)), w);
      if (O.seen[w] === turn && d + O.d[w] < best) ((best = d + O.d[w]), (mid = w));
    }
  }
  if (mid < 0) return null;
  const edges = [];
  let v = mid;
  for (let o; (o = F.from[v]) !== -1; v = o & 1 ? b[o >> 1] : a[o >> 1]) edges.push(o);
  const start = v;
  edges.reverse();
  v = mid;
  // the way back was found from the far end: the same edges, the other way round
  for (let o; (o = B.from[v]) !== -1; v = o & 1 ? b[o >> 1] : a[o >> 1]) edges.push(o ^ 1);
  return { cost: best, edges, start, end: v, count };
}

/** Everything that can be reached from (or, backwards, can reach) a few nodes within so many seconds -> Map node -> [seconds, edge it came by] */
function flood(net, from, way, limit, backwards, want) {
  const got = new Map(),
    H = new Heap(1024),
    d = new Map();
  for (const [v, c] of from) if (!(d.get(v)?.[0] <= c)) (d.set(v, [c, -1]), H.push(c, v));
  while (H.n && H.k[0] <= limit) {
    const u = H.pop();
    if (got.has(u)) continue;
    const du = d.get(u);
    got.set(u, du);
    if (want && want(u, got.size)) break;
    for (let j = net.head[u]; j < net.head[u + 1]; j++) {
      const o = net.out[j],
        e = o >> 1,
        back = o & 1;
      if (!way.both && net.f[e] & ONEWAY && (backwards ? !back : back)) continue;
      const w = back ? net.a[e] : net.b[e];
      if (got.has(w)) continue;
      const c = du[0] + cost(net, e, way);
      if (c < Infinity && !(d.get(w)?.[0] <= c)) (d.set(w, [c, o]), H.push(c, w));
    }
  }
  return got;
}
const trace = (net, got, v, backwards) => {
  const edges = [];
  for (let o; (o = got.get(v)[1]) !== -1; v = o & 1 ? net.b[o >> 1] : net.a[o >> 1]) edges.push(backwards ? o ^ 1 : o);
  return [backwards ? edges : edges.reverse(), v];
};

// Where to begin or end: the nearest few edges, and what it costs to reach the ends of each. heading: which way the wheels point.
function ends(net, p, way, leaving, heading, reach, wide) {
  const ok = (c) => way.pace[c] > 0;
  let L = net.near(p[0], p[1], 40, ok);
  for (let r = 160; !L.length && r <= reach; r *= 4) L = net.near(p[0], p[1], r, ok);
  if (!L.length) return null;
  if (wide) L = net.near(p[0], p[1], L[0].d + wide, ok);
  const first = L[0].d,
    list = [],
    at = new Map();
  for (const q of L.slice(0, wide ? 120 : 8)) {
    if (q.d > first + (wide || 14)) break;
    const e = q.e,
      full = cost(net, e, way),
      off = (q.d - first) * 1.5,
      t = q.t / net.len[e],
      one = !way.both && net.f[e] & ONEWAY,
      // against the way one is facing: a turn in the road
      turned =
        heading == null || way.both ? 0 : abs(wrap(heading - q.dir)) > 1.9 ? 1 : abs(wrap(heading - q.dir)) < 1.25 ? -1 : 0;
    const add = (node, c, forward) => {
      const k = list.push([node, c]) - 1;
      if (!(at.get(node)?.c <= c)) at.set(node, { c, e, t: q.t, forward, x: q.x, y: q.y, k });
    };
    if (leaving) {
      add(net.b[e], off + full * (1 - t) + (turned > 0 ? 25 : 0), true);
      if (!one) add(net.a[e], off + full * t + (turned < 0 ? 25 : 0), false);
    } else {
      add(net.a[e], off + full * t, true);
      if (!one) add(net.b[e], off + full * (1 - t), false);
    }
  }
  return { list, at, near: L[0], all: L };
}

const pointsOf = (net, o, from = 0, to = 1e9) => {
  // the points of an edge between two distances along it, turned round if it is driven against them
  const e = o >> 1,
    P = [];
  let along = 0;
  for (let i = net.at[e]; i < net.at[e + 1]; i++) {
    if (i > net.at[e]) {
      const ax = net.px[i - 1],
        ay = net.py[i - 1],
        l = hypot(net.px[i] - ax, net.py[i] - ay) || 1e-6;
      for (const cut of [from, to])
        if (cut > along + 1e-6 && cut < along + l - 1e-6)
          P.push(ax + ((net.px[i] - ax) * (cut - along)) / l, ay + ((net.py[i] - ay) * (cut - along)) / l);
      along += l;
    }
    if (along >= from - 1e-6 && along <= to + 1e-6) P.push(net.px[i], net.py[i]);
  }
  if (o & 1) {
    const R = [];
    for (let i = P.length - 2; i >= 0; i -= 2) R.push(P[i], P[i + 1]);
    return R;
  }
  return P;
};

/**
 * The quickest way from [E, N] to [E, N].
 * nets: { main, fine: [Net, ...] }: the country's main roads, and every street round the two ends (one net each, or one for both).
 * how: { by: a key of WAYS, heading: radians, 0 north, clockwise }
 * -> null or { line: [E, N, ...], length, seconds, steps: [{ kind, at, E, N, name, ref, angle }], parts }
 */
export function find(nets, from, to, o = {}) {
  // some roads of the map hang together with nothing else: if one of them was the nearest, begin and end on others near by
  return seek(nets, from, to, o, 0) ?? seek(nets, from, to, o, 450);
}
function seek({ main, fine = [] }, from, to, { by = 'car', heading = null, shut = null }, wide) {
  const way = WAYS[by] || WAYS.car,
    all = [...fine, main].filter(Boolean).map((n) => (closes(n, shut), n)),
    pick = (p, leaving) => {
      let best = null;
      for (const net of all) {
        const s = ends(net, p, way, leaving, leaving ? heading : null, 12000, wide);
        // the fine net knows the little streets; the main one only counts where that has nothing near
        if (s && (!best || s.near.d + 30 < best.near.d)) best = { ...s, net };
      }
      return best;
    };
  const A = pick(from, true),
    B = pick(to, false);
  if (!A || !B) return null;
  // both on the same stretch of road, the right way round
  for (const p of A.all.slice(0, 3))
    for (const q of B.all.slice(0, 3))
      if (A.net === B.net && p.e === q.e && p.d < A.near.d + 10 && q.d < B.near.d + 10) {
        const back = q.t < p.t;
        if (back && !way.both && A.net.f[p.e] & ONEWAY) continue;
        return finish([{ net: A.net, o: p.e * 2 + (back ? 1 : 0), from: min(p.t, q.t), to: max(p.t, q.t) }], way);
      }
  const tries = [];
  if (A.net === B.net) {
    const r = search(A.net, A.list, B.list, way);
    if (r) tries.push({ cost: r.cost, parts: whole(A, B, r) });
  }
  if (main && (A.net !== main || B.net !== main)) {
    // streets to the main roads, those across the country, and streets again
    const leg = (S, leaving) => {
      if (S.net === main) return { list: S.list, own: true };
      const join = (S.net.join ??= joints(S.net, main)),
        limit = 2400,
        list = [];
      let found = 0,
        stop = Infinity;
      const got = flood(S.net, S.list, way, limit, !leaving, (v, n) => {
        const m = join.get(v);
        if (m !== undefined) {
          list.push([m, 0, v]);
          if (++found === 1) stop = n * 3 + 400; // look a little further than the first way out
        }
        return n > stop || found > 60;
      });
      for (const l of list) l[1] = got.get(l[2])[0];
      return { list, got };
    };
    const a = leg(A, true),
      b = leg(B, false),
      r = search(main, a.list, b.list, way);
    if (r) {
      const parts = [];
      let first = A,
        end = B;
      if (a.own) parts.push(stub(A, r.start, true));
      else {
        const v = a.list.filter((l) => l[0] === r.start).sort((p, q) => p[1] - q[1])[0][2],
          [es, s] = trace(A.net, a.got, v, false);
        parts.push(stub(first, s, true), ...es.map((o) => ({ net: A.net, o })));
      }
      parts.push(...r.edges.map((o) => ({ net: main, o })));
      if (b.own) parts.push(stub(B, r.end, false));
      else {
        const v = b.list.filter((l) => l[0] === r.end).sort((p, q) => p[1] - q[1])[0][2],
          [es, s] = trace(B.net, b.got, v, true);
        parts.push(...es.map((o) => ({ net: B.net, o })), stub(end, s, false));
      }
      tries.push({ cost: r.cost, parts });
    }
  }
  if (!tries.length) return null;
  tries.sort((p, q) => p.cost - q.cost);
  return finish(tries[0].parts, way);
}
// the piece between the place itself and the first (or from the last) junction
const stub = (S, node, leaving) => {
  const s = S.at.get(node),
    o = s.e * 2 + (s.forward ? 0 : 1),
    L = S.net.len[s.e];
  return leaving === s.forward ? { net: S.net, o, from: s.t, to: L + 1 } : { net: S.net, o, from: 0, to: s.t };
};
const whole = (A, B, r) => [stub(A, r.start, true), ...r.edges.map((o) => ({ net: A.net, o })), stub(B, r.end, false)];
/** The junctions two networks have in common: Map node of `fine` -> node of `main` */
export function joints(fine, main) {
  const key = (x, y) => Math.round(x) * 4194304 + Math.round(y),
    M = new Map(),
    J = new Map();
  let x0 = 1e12, y0 = 1e12, x1 = -1e12, y1 = -1e12; // prettier-ignore
  for (let i = 0; i < fine.nodes; i++) {
    M.set(key(fine.x[i], fine.y[i]), i);
    ((x0 = min(x0, fine.x[i])), (x1 = max(x1, fine.x[i])), (y0 = min(y0, fine.y[i])), (y1 = max(y1, fine.y[i])));
  }
  for (let j = 0; j < main.nodes; j++) {
    const x = main.x[j],
      y = main.y[j];
    if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 2) continue;
    let hit;
    for (let p = -1; p < 2 && hit === undefined; p++)
      for (let q = -1; q < 2 && hit === undefined; q++) hit = M.get(key(x + p, y + q));
    if (hit !== undefined && !J.has(hit)) J.set(hit, j);
  }
  return J;
}

// ---- the route as a line, and what to say on the way ----
function finish(parts, way) {
  const line = [],
    legs = [];
  let length = 0,
    seconds = 0;
  for (const p of parts) {
    const P = pointsOf(p.net, p.o, p.from ?? 0, p.to ?? 1e9);
    if (P.length < 4) continue;
    let l = 0;
    const e = p.o >> 1,
      at = length;
    if (!line.length) line.push(P[0], P[1]);
    const i0 = line.length / 2 - 1;
    for (let i = 2; i < P.length; i += 2) {
      const d = hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
      if (d < 0.05) continue;
      l += d;
      line.push(P[i], P[i + 1]);
    }
    if (l < 0.05) continue;
    length += l;
    seconds += (cost(p.net, e, way) * l) / p.net.len[e];
    legs.push({
      net: p.net,
      e,
      o: p.o,
      at,
      i0,
      l,
      c: p.net.c[e],
      f: p.net.f[e],
      name: p.net.title(p.net.name?.[e] ?? -1),
      ref: p.net.title(p.net.ref?.[e] ?? -1),
    });
  }
  if (!legs.length) return null;
  const steps = corners(line, legs, length);
  return {
    line: Float64Array.from(line),
    length,
    seconds,
    steps,
    // where the road changes: metres from the start, class, flags, name
    parts: legs
      .filter((g, i) => !i || g.c !== legs[i - 1].c || g.f !== legs[i - 1].f || g.name !== legs[i - 1].name)
      .map((g) => ({ at: g.at, c: g.c, f: g.f, name: g.name, ref: g.ref })),
  };
}
// the direction of a line so many metres before or after a point of it
const bearing = (line, i, step, reach) => {
  let j = i,
    d = 0;
  const n = line.length / 2;
  while (d < reach && j + step >= 0 && j + step < n) {
    d += hypot(line[(j + step) * 2] - line[j * 2], line[(j + step) * 2 + 1] - line[j * 2 + 1]);
    j += step;
  }
  const dx = line[j * 2] - line[i * 2],
    dy = line[j * 2 + 1] - line[i * 2 + 1];
  return step > 0 ? atan2(dx, dy) : atan2(-dx, -dy);
};
const label = (g) => g.name || g.ref;
const same = (p, q) => {
  const a = label(p),
    b = label(q);
  return !!a && !!b && (a === b || (a[0] && a[0] === b[0]) || (a[1] && a[1] === b[1]));
};
function corners(line, legs, length) {
  const S = [];
  for (let k = 1; k < legs.length; k++) {
    const p = legs[k - 1],
      g = legs[k];
    if (g.net !== p.net) continue; // the same road, taken from the other network
    const net = g.net,
      node = g.o & 1 ? net.b[g.e] : net.a[g.e],
      others = [];
    let shut = 0; // arms one may not enter: a one-way street that comes in here
    const into = bearing(line, g.i0, -1, 18),
      out = bearing(line, g.i0, 1, 18),
      angle = wrap(out - into); // right is plus
    for (let j = net.head[node]; j < net.head[node + 1]; j++) {
      const o = net.out[j],
        e = o >> 1;
      if (e === g.e || e === p.e) continue;
      if (net.f[e] & ONEWAY && o & 1) {
        shut++;
        continue;
      }
      const P = pointsOf(net, o, o & 1 ? net.len[e] - 20 : 0, o & 1 ? 1e9 : 20),
        n = P.length;
      if (n > 3) others.push([wrap(atan2(P[n - 2] - P[0], P[n - 1] - P[1]) - into), net.c[e], net.f[e]]);
    }
    // nothing else to take: no words, unless it is round a corner into another street
    if (!others.length && !(shut && abs(angle) > 0.62 && !same(p, g))) continue;
    const big = others.filter((q) => q[1] <= max(g.c, 5) || q[1] <= g.c),
      ahead = big.some((q) => abs(q[0]) < 0.6),
      ramp = g.f & LINK && !(p.f & LINK);
    let kind = null;
    if (abs(angle) > 2.6) kind = 'uturn';
    else if (abs(angle) > 0.62) kind = angle > 0 ? 'right' : 'left';
    else if (
      ramp ||
      (ahead && abs(angle) > 0.12 && !same(p, g)) ||
      (ahead && others.some((q) => abs(q[0]) < abs(angle)) && abs(angle) > 0.2)
    ) {
      // a fork: which side of the others is ours?
      const next = big.filter((q) => abs(q[0]) < 0.75).sort((q, r) => abs(q[0] - angle) - abs(r[0] - angle))[0];
      kind = (next ? angle > next[0] : angle > 0) ? 'keepright' : 'keepleft';
    }
    // a bend of the same road with nothing but lanes beside it needs no words
    if (kind && same(p, g) && !big.some((q) => q[1] <= g.c) && abs(angle) < 1.2) kind = null;
    // nor a road that bends where nothing goes straighter on
    if (kind && same(p, g) && abs(angle) < 1.9 && !big.some((q) => abs(q[0]) < abs(angle) + 0.15)) kind = null;
    if (!kind) continue;
    // the name of what comes after: a ramp says where it leads
    let to = null;
    for (let j = k; j < legs.length && legs[j].at - g.at < 900; j++)
      if (label(legs[j]) && !(legs[j].f & LINK)) {
        to = legs[j];
        break;
      } else if (!(legs[j].f & LINK) && legs[j].at - g.at > 60) break;
    S.push({ kind, at: g.at, i: g.i0, angle, name: to?.name || null, ref: to?.ref || null, ramp: !!ramp });
  }
  // two quick turns the same way across a divided road are one turn back
  const out = [];
  for (const s of S) {
    const p = out[out.length - 1];
    if (p?.kind === 'uturn' && s.at - p.at < 28 && abs(s.angle) > 0.62) continue; // the far half of the same turn
    if (p && s.at - p.at < 28 && /^(left|right)$/.test(s.kind) && p.kind === s.kind && abs(p.angle + s.angle) > 2.5)
      Object.assign(p, { kind: 'uturn', angle: p.angle + s.angle, name: s.name, ref: s.ref });
    else if (p && s.at - p.at < 14) {
      const angle = p.angle + s.angle;
      if (abs(angle) < 0.5) out.pop();
      else Object.assign(p, { angle, kind: abs(angle) > 2.6 ? 'uturn' : angle > 0 ? 'right' : 'left', name: s.name, ref: s.ref });
    } else out.push(s);
  }
  out.push({ kind: 'arrive', at: length, i: line.length / 2 - 1, angle: 0, name: null, ref: null });
  for (const s of out) ((s.E = line[s.i * 2]), (s.N = line[s.i * 2 + 1]));
  return out;
}

/** Follows somebody along a route. at(E, N) -> { left metres, eta seconds, off metres beside it, step the next corner, to metres until it } */
export class Guide {
  constructor(route) {
    this.route = route;
    const { line } = route,
      n = line.length / 2,
      along = (this.along = new Float64Array(n));
    for (let i = 1; i < n; i++) along[i] = along[i - 1] + hypot(line[i * 2] - line[i * 2 - 2], line[i * 2 + 1] - line[i * 2 - 1]);
    this.i = 1;
    this.k = 0;
    this.now = { left: route.length, eta: route.seconds, off: 0, step: route.steps[0], to: 0, done: 0, i: 1 };
  }
  at(E, N) {
    const { line, length, seconds, steps } = this.route,
      { along, now } = this,
      n = along.length;
    // look near where we were; the whole line only when that has lost us
    const scan = (a, b) => {
      let best = Infinity,
        at = 1,
        d = 0;
      for (let i = max(1, a); i < min(n, b); i++) {
        const ax = line[i * 2 - 2],
          ay = line[i * 2 - 1],
          ux = line[i * 2] - ax,
          uy = line[i * 2 + 1] - ay,
          L2 = ux * ux + uy * uy || 1e-9,
          t = max(0, min(1, ((E - ax) * ux + (N - ay) * uy) / L2)),
          q = hypot(ax + ux * t - E, ay + uy * t - N) + abs(i - this.i) * 1e-4;
        if (q < best) ((best = q), (at = i), (d = along[i - 1] + t * sqrt(L2)));
      }
      return [best, at, d];
    };
    let r = scan(this.i - 12, this.i + 60);
    if (r[0] > 45) {
      const w = scan(1, n);
      if (w[0] < r[0] - 20) r = w;
    }
    const [off, i, done] = r;
    this.i = i;
    while (this.k > 0 && steps[this.k - 1].at > done + 5) this.k--;
    while (this.k < steps.length - 1 && steps[this.k].at < done - 2) this.k++;
    now.off = off;
    now.done = done;
    now.i = i;
    now.left = length - done;
    now.eta = length ? (seconds * now.left) / length : 0;
    now.step = steps[this.k];
    now.then = steps[this.k + 1] || null;
    now.to = max(0, now.step.at - done);
    return now;
  }
}
