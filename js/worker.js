// Turns one 5 km data tile into render-ready buffers for its sixteen 1250 m cells.
import { CITY } from './city.js';
import { surveyed, arch, pieces, cleared, outside, clearStations, paved, replaced } from './extras/ground.js';
import { table, blob, again } from './data.js';
import earcut from '../lib/earcut.js';
import { wood } from './species.js';
import { squeeze, fitted } from './texels.js';
import { coarse, tight, pack, inPlace } from './coarse.js';
import { piers, row, Field, PART } from './piers.js';
import { typify, purpose, beside, mapped } from './th/houses/rules.js';
import { peaceful } from './th/houses/trades.js';
import { LANES } from './tree/lanes.js';
import { strip } from './th/houses/strip.js'; // shops and guest houses along the streets behind beaches
import { beds, BRIDGE, TUNNEL } from './roadbed.js';
import { raise, gentle } from './flyover.js';
import { aside, rim, ROOM } from './aside.js';
import { DOOR } from './next/aside.js';
import { openCanals } from './next/canal.js';
import { S, rough, next } from './next/index.js';
import { mend } from './seam.js';
import { meets } from './meets.js';
import { trodden } from './traffic/isles.js';
import { Mouths } from './traffic/mouth.js';
import { broaden } from './broad.js';
import { Houses, between, room } from './soi.js';
import { Row, scrap } from './row.js';
import { fold, feet, viaducts, ahead } from './th/transit/city.js';
const { x: GX, y: GY } = CITY.grid,
  BARE = CITY.bare || []; // circles without trees

// The points of a line that are worth drawing: the rest lie within `off` metres of it in plan and `up` in height.
const pending = [];
function worth({ x, y, h, g }, off, up) {
  const n = x.length,
    keep = new Uint8Array(n),
    top = g ? (h ? g.map((q, i) => q + h[i]) : g) : h, // the road itself, above the sea if the ground has a height
    todo = pending;
  keep[0] = keep[n - 1] = 1;
  if (h)
    for (let i = 1; i < n; i++) if (h[i] > 0.3 !== h[i - 1] > 0.3 || h[i] > 0.9 !== h[i - 1] > 0.9) keep[i] = keep[i - 1] = 1; // where a ramp leaves the ground
  todo.length = 0; // from, to, from, to
  for (let a = 0, i = 1; i < n; i++)
    if (keep[i]) {
      todo.push(a, i);
      a = i;
    }
  while (todo.length) {
    const b = todo.pop(),
      a = todo.pop(),
      dx = x[b] - x[a],
      dy = y[b] - y[a],
      l = dx * dx + dy * dy || 1e-9;
    let m = 1,
      at = 0;
    for (let i = a + 1; i < b; i++) {
      const s = Math.max(0, Math.min(1, ((x[i] - x[a]) * dx + (y[i] - y[a]) * dy) / l)),
        e = Math.max(
          Math.hypot(x[a] + dx * s - x[i], y[a] + dy * s - y[i]) / off,
          top ? Math.abs(top[a] + (top[b] - top[a]) * s - top[i]) / up : 0,
        );
      if (e > m) {
        m = e;
        at = i;
      }
    }
    if (!at) continue;
    keep[at] = 1;
    todo.push(a, at, at, b);
  }
  let m = 0;
  for (let i = 0; i < n; i++) m += keep[i];
  const f = (a) => {
    if (!a) return a;
    const r = new Float32Array(m);
    for (let i = 0, k = 0; i < n; i++) if (keep[i]) r[k++] = a[i];
    return r;
  };
  return { x: f(x), y: f(y), h: f(h), g: f(g) };
}
// from centre lines: flat road ribbons in o.g, elevated decks in o.d, and plainer decks for the distance in o.e
// ox, oy: where 0, 0 lies in the city;   o.under (from o.X, o.Y on) or o.all: the lines its piers keep clear of; o.far: seen from
// afar only, they stand in a plain row
export function ribbons(L, o, ox = 0, oy = 0) {
  if (L.h && !L.cut && !L.g) {
    const P = pieces(L, ox, oy); // where a modelled bridge brings its own deck, this one stops
    if (!P[0].whole) {
      const all = P.filter((p) => !p.name).map((p) => ({ ...L, ...p, cut: true }));
      for (const p of all) ribbons(p, o);
      L.piers = Float32Array.from(all.flatMap((p) => [...(p.piers || [])]));
      return;
    }
  }
  if (!tidy(L)) return;
  if (L.h) L.piers = o.far ? row(L) : piers(L, o.under || o.all || [], o.X, o.Y);
  ribbon({ ...L, ...worth(L, 0.08, 0.07) }, o, false);
  if (L.h && o.e) ribbon({ ...L, ...worth(L, 0.4, 0.5) }, { d: o.e }, true);
}
// every street of a tile and of those around it, for the piers of a line that runs through many cells; from the corner of the tile
function under(own, round, more) {
  const f = new Field();
  for (const L of more) f.add(L); // the stairs of stations
  for (let v = -1; v < 2; v++)
    for (let u = -1; u < 2; u++)
      (u || v ? round.get(u + '_' + v) : own)?.forEach((l, k) => {
        for (const M of l) if (M.w) f.add(M, u * 5000 + ((k % 4) + 0.5) * S, v * 5000 + ((k >> 2) + 0.5) * S);
      });
  return f;
}
// the floor of a station over a street as a line, for its slab and its legs
const hall = (T, j) =>
  floorAt(
    (T.bx[j] / 65535 - 0.5) * S,
    (T.by[j] / 65535 - 0.5) * S,
    (T.ba[j] / 65535) * Math.PI,
    T.bl[j] / 100 - 1,
    T.bw[j] / 50 - 1,
  );
function floorAt(x, y, a, l, w) {
  const at = [-1, 0, 1];
  return {
    x: Float32Array.from(at, (q) => x + q * l * Math.cos(a)),
    y: Float32Array.from(at, (q) => y + q * l * Math.sin(a)),
    h: Float32Array.from(at, () => ROOM + 0.9),
    w,
    c: 0,
    f: 4,
    cut: true,
  };
}
// drops doubled points, in place
function tidy(L) {
  const k = [0];
  for (let i = 1; i < L.x.length; i++)
    if (Math.hypot(L.x[i] - L.x[k[k.length - 1]], L.y[i] - L.y[k[k.length - 1]]) > 0.15) k.push(i);
  if (k.length < 2) return false;
  if (k.length < L.x.length) {
    const f = (a) => a && Float32Array.from(k, (i) => a[i]);
    L.x = f(L.x);
    L.y = f(L.y);
    L.h = f(L.h);
    L.g = f(L.g);
  }
  return true;
}
// Where a way leaves the ground between two points, one more point: up to there it lies on the ground, from there on it is a deck.
// Without it neither is drawn, and up to 20 metres of road were missing at the foot of a ramp
const EDGE = 0.6;
export function footed(L) {
  if (!L.h) return L;
  const at = [];
  for (let i = 1; i < L.h.length; i++) {
    const a = L.h[i - 1],
      b = L.h[i];
    if (Math.min(a, b) <= 0.3 && Math.max(a, b) > 0.9) at.push(i - 1 + (EDGE - a) / (b - a));
  }
  if (!at.length) return L;
  const add = (f) => {
    if (!f) return f;
    const r = new Float32Array(f.length + at.length);
    for (let i = 0, k = 0, n = 0; i < f.length; i++) {
      r[n++] = f[i];
      for (; k < at.length && at[k] < i + 1; k++) r[n++] = f[i] + (f[i + 1] - f[i]) * (at[k] - i);
    }
    return r;
  };
  return { ...L, x: add(L.x), y: add(L.y), h: add(L.h), g: add(L.g) };
}
// The piece of a ribbon between the sections that begin at the points a and a + 2, the last ones: where its edges run onto another street it has
// no kerb and no line. That stands in the last number of the left point of the section it ends with (a flat triangle has what its last corner
// says): 8192 for the left edge, 16384 for the right one. Where that changes, a section more
function mouths(G, a, all) {
  const { p, a: r } = G,
    at = [0, 1, 2, 3].map((i) => p.a.slice((a + i) * 3, (a + i) * 3 + 3)),
    [l, q] = [0, 1].map((s) => all.gaps(at[s][0], -at[s][2], at[s + 2][0], -at[s + 2][2]));
  if (!l && !q) return;
  // (cuts within half a metre of one another are one: both edges of a street end almost together)
  const near = 0.5 / Math.hypot(at[2][0] - at[0][0], at[2][2] - at[0][2]),
    cuts = [0];
  for (const t of [...(l || []), ...(q || [])].sort((x, y) => x - y))
    if (t - cuts[cuts.length - 1] > near && t < 1 - near) cuts.push(t);
  cuts.push(1);
  const R = r.a.slice(a * 4, a * 4 + 16),
    within = (g, t) => !!g && g.some((_, i) => i % 2 === 0 && g[i] < t && t < g[i + 1]);
  p.length -= 6;
  r.length -= 8;
  for (let i = 1; i < cuts.length; i++) {
    const u = cuts[i],
      t = (cuts[i - 1] + u) / 2,
      k = p.length / 3;
    for (const s of [0, 1]) {
      const [x, y, z] = at[s].map((v, j) => v + (at[s + 2][j] - v) * u);
      p.push(x, y, z);
      r.push(R[s * 4], R[1] + (R[9] - R[1]) * u, R[2], R[7] + (s ? 0 : (within(l, t) ? 8192 : 0) + (within(q, t) ? 16384 : 0)));
    }
    if (u === 1) return; // the ribbon goes on from here by itself
    G.i.push(k - 2, k - 1, k, k - 1);
    G.i.push(k + 1, k);
  }
}
function ribbon(L, o, plain) {
  L = footed(L);
  // L: {x,y,h|null,g|undefined,w,c,f} metres, y north → z = -y; h: above the ground, g: the ground above the sea, where it is not flat
  const n = L.x.length,
    hw = L.w / 2,
    D = new Float32Array(n);
  for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
  if (D[n - 1] < 0.6) return;
  const nx = new Float32Array(n),
    ny = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1),
      b = Math.min(n - 1, i + 1);
    let ax = L.x[i] - L.x[a],
      ay = L.y[i] - L.y[a],
      bx = L.x[b] - L.x[i],
      by = L.y[b] - L.y[i];
    const la = Math.hypot(ax, ay),
      lb = Math.hypot(bx, by);
    if (la > 1e-4) {
      ax /= la;
      ay /= la;
    } else {
      ax = bx / lb;
      ay = by / lb;
    }
    if (lb > 1e-4) {
      bx /= lb;
      by /= lb;
    } else {
      bx = ax;
      by = ay;
    }
    let tx = ax + bx,
      ty = ay + by,
      t = Math.hypot(tx, ty);
    if (t < 0.2) {
      tx = bx;
      ty = by;
      t = 1;
    }
    tx /= t;
    ty /= t;
    const m = 1 / Math.max(0.5, tx * bx + ty * by);
    nx[i] = -ty * m;
    ny[i] = tx * m;
    const to = L.meet?.[i === 0 ? 0 : i === n - 1 ? 1 : 2];
    if (to) {
      const s = Math.sign(to[0] * nx[i] + to[1] * ny[i]);
      nx[i] = to[0] * s;
      ny[i] = to[1] * s;
    }
  }
  const up = (i) => (L.h ? L.h[i] : 0),
    bed = (i) => (L.g ? L.g[i] : 0);
  // on the ground: one strip, slightly overlapping at both ends so junctions close
  if (!plain) {
    const G = o.g;
    let open = false;
    for (let i = 0; i < n; i++) {
      const y = up(i);
      if (y > 0.9) {
        open = false;
        continue;
      }
      const e = L.meet?.[+!!i] ? 0 : (i === 0 ? -1 : i === n - 1 ? 1 : 0) * Math.min(hw * 0.7, 3),
        j = i === n - 1 ? i - 1 : i,
        dx = L.x[j + 1] - L.x[j],
        dy = L.y[j + 1] - L.y[j],
        l = Math.hypot(dx, dy) || 1,
        x = L.x[i] + (dx / l) * e,
        yy = L.y[i] + (dy / l) * e;
      const from = G.p.length / 3 - 2;
      for (const s of [-1, 1]) {
        G.p.push(x + nx[i] * hw * s, Math.max(0, y) + bed(i), -(yy + ny[i] * hw * s));
        G.a.push(s * hw, D[i] + e, L.w, L.c + L.f * 16);
      }
      if (open && o.mouths && L.c < 5.5) mouths(G, from, o.mouths);
      const k = G.p.length / 3;
      if (open) {
        G.i.push(k - 4, k - 3, k - 2, k - 3);
        G.i.push(k - 1, k - 2);
      }
      open = true;
    }
  }
  if (!L.h || !o.d) return;
  const Q = o.d,
    rail = L.c >= 8,
    th = rail ? 1.7 : 1.5,
    pa = rail ? 1.1 : 0.95,
    w2 = rail ? Math.max(hw, 2.35) : hw; // deck depth, parapet height
  const ring = plain
      ? [
          [-w2, pa],
          [-w2, -th * 0.55],
          [-w2 * 0.45, -th],
          [w2 * 0.45, -th],
          [w2, -th * 0.55],
          [w2, pa],
          [w2, 0],
          [-w2, 0],
        ]
      : [
          [-w2, pa],
          [-w2, -th * 0.55],
          [-w2 * 0.45, -th],
          [w2 * 0.45, -th],
          [w2, -th * 0.55],
          [w2, pa],
          [w2 - 0.25, pa],
          [w2 - 0.25, 0],
          [-w2 + 0.25, 0],
          [-w2 + 0.25, pa],
        ],
    R = ring.length,
    faces = plain ? [0, 1, 2, 3, 4, 6] : ring.map((_, k) => k),
    top = plain ? 6 : 7; // the roadway
  let prev = -1;
  for (let i = 0; i < n; i++) {
    const y = up(i);
    if (y <= 0.3) {
      prev = -1;
      continue;
    }
    const b = Q.p.length / 3;
    for (const k of faces) {
      const A = ring[k],
        B = ring[(k + 1) % R],
        ex = B[0] - A[0],
        ey = B[1] - A[1],
        el = Math.hypot(ex, ey) || 1;
      for (let z = 0; z < 2; z++) {
        const V = z ? B : A;
        Q.p.push(L.x[i] + nx[i] * V[0], y + bed(i) + V[1], -(L.y[i] + ny[i] * V[0]));
        Q.n.push((nx[i] * ey) / el, -ex / el, (-ny[i] * ey) / el);
        Q.a.push(V[0], D[i], L.w, (k === top ? 0 : 32) + L.c + L.f * 64);
      }
    }
    if (prev >= 0)
      for (let k = 0; k < faces.length; k++) {
        const a = prev + k * 2,
          c = b + k * 2;
        Q.i.push(a, a + 1, c, a + 1);
        Q.i.push(c + 1, c);
      }
    prev = b;
  }
  // piers
  for (let k = 0; k < (L.piers?.length || 0); k += PART) {
    const I = L.piers,
      x = I[k],
      yy = I[k + 1],
      a = I[k + 2],
      hx = I[k + 3],
      hz = I[k + 4],
      y0 = I[k + 5],
      y1 = I[k + 6],
      what = I[k + 7];
    if (what % 2 && plain) continue;
    const c = Math.cos(a),
      q = Math.sin(a),
      v = (X, Y, Z, N, M, up = 0) => {
        Q.p.push(x + X * c - Z * q, Y, -yy + X * q + Z * c);
        Q.n.push(N * c - M * q, up, N * q + M * c);
        Q.a.push(what === 3 ? 99 : 9, what === 3 ? Z : k, L.w, 32 + L.c); // (the island is painted along its length)
      };
    // columns with their corners taken off, from near
    const e = what || plain ? 0 : Math.min(hx, hz) * 0.32,
      P = what === 3
        ? [[hx, 0.9 - hz], [hx, hz - 0.9], [0.12, hz], [-0.12, hz], [-hx, hz - 0.9], [-hx, 0.9 - hz], [-0.12, -hz], [0.12, -hz]] // prettier-ignore
        : e
        ? [[hx, e - hz], [hx, hz - e], [hx - e, hz], [e - hx, hz], [-hx, hz - e], [-hx, e - hz], [e - hx, -hz], [hx - e, -hz]] // prettier-ignore
        : [[hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]]; // prettier-ignore
    for (let i = 0; i < P.length; i++) {
      const [X, Z] = P[i],
        [U, V] = P[(i + 1) % P.length],
        l = Math.hypot(U - X, V - Z),
        b = Q.p.length / 3,
        N = (V - Z) / l,
        M = (X - U) / l;
      v(X, y0, Z, N, M);
      v(X, y1, Z, N, M);
      v(U, y0, V, N, M);
      v(U, y1, V, N, M);
      Q.i.push(b, b + 1, b + 2, b + 1);
      Q.i.push(b + 3, b + 2);
    }
    if (what === 3) {
      const b = Q.p.length / 3;
      for (const [X, Z] of P) v(X, y1, Z, 0, 0, 1);
      for (let i = 2; i < P.length; i++) Q.i.push(b, b + i, b + i - 1);
    } else if (what) {
      // a beam is seen from below
      const b = Q.p.length / 3;
      for (const [X, Z] of P) v(X, y0, Z, 0, 0, -1);
      Q.i.push(b, b + 1, b + 2, b);
      Q.i.push(b + 2, b + 3);
    }
  }
}
const spare = [], // the same few for one cell after the other
  soup = () => spare.pop() ?? { p: new Row(), n: new Row(), a: new Row(), i: new Row(Uint32Array) },
  back = (q) => {
    q.p.length = q.n.length = q.a.length = q.i.length = 0;
    spare.push(q);
  };
const fin = (q) => {
  const f = {
    p: q.p.copy(),
    n: q.n.length ? q.n.copy() : null,
    a: q.a.copy(),
    i: q.p.length / 3 > 65535 ? q.i.copy() : new Uint16Array(q.i.a.subarray(0, q.i.length)),
  };
  back(q);
  return f;
};

// Lamps of one street, in step with the pools of light in shade/road.js and with the posts and poles of mod/citystreets.js:
// tall lamps on both sides of a class 3 road every 32 m, tubes on the power poles, which stand on one side only, every other 26 m elsewhere.
let off = () => false; // on the track of a railway
function street(L, x0, y0, out) {
  const tall = L.c < 3.5,
    sp = tall ? 32 : 26,
    hw = L.w / 2,
    l0 = Math.hypot(L.x[1] - L.x[0], L.y[1] - L.y[0]) || 1,
    first = x0 + L.x[0] - ((L.x[1] - L.x[0]) / l0) * Math.min(hw * 0.7, 3),
    side = Math.sin(first * 0.71 + L.w) > 0 ? 1 : -1,
    y = tall ? 9.8 : 7.4,
    k = tall ? 0.75 : L.c < 5 ? 0.45 : 0.3;
  let d = 0;
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      l = Math.hypot(dx, dy);
    if (l < 0.01) continue;
    for (let n = Math.max(0, Math.ceil(d / sp - 0.5)); (n + 0.5) * sp < d + l; n++) {
      const t = ((n + 0.5) * sp - d) / l,
        lit = n & 1 ? 1 : -1,
        u = lit * Math.max(hw - (tall ? 2.2 : 1.2), 0.5);
      const lx = x0 + L.x[i - 1] + dx * t - (dy / l) * u,
        ly = y0 + L.y[i - 1] + dy * t + (dx / l) * u;
      if ((!tall && (lit !== side || cleared(lx, ly) || off(lx, ly))) || paved(lx, ly)) continue;
      out.push(lx, y + (L.g ? L.g[i - 1] + (L.g[i] - L.g[i - 1]) * t : 0), -ly, k);
    }
    d += l;
  }
}
let rooms = null,
  kerbs = null;
const frame = new Float32Array((S / 2.5 + 2) ** 2);
function spread(g, G, N) {
  // From each square to its neighbours, there and back; a frame of large numbers round the grid saves asking where it ends. Everything is
  // rounded to what the grid can hold at once, or the machine would go back and forth between two kinds of numbers at every step
  const D = G * 1.4142,
    M = N + 2,
    f = frame,
    r32 = Math.fround;
  f.fill(1e9);
  for (let j = 0; j < N; j++) f.set(g.subarray(j * N, j * N + N), (j + 1) * M + 1);
  for (const way of [1, -1])
    for (let j = way > 0 ? 1 : N, n = 0; n < N; n++, j += way) {
      let k = j * M + (way > 0 ? 1 : N),
        last = f[k - way], // the one before in this row, and three of the row before
        a = f[k - way * M - way],
        b = f[k - way * M];
      for (let i = 0; i < N; i++, k += way) {
        const c = f[k - way * M + way];
        let v = f[k],
          q = r32(last + 2.5);
        if (q < v) v = q;
        q = r32(b + 2.5);
        if (q < v) v = q;
        q = r32(a + D);
        if (q < v) v = q;
        q = r32(c + D);
        if (q < v) v = q;
        f[k] = last = v;
        a = b;
        b = c;
      }
    }
  for (let j = 0; j < N; j++) g.set(f.subarray((j + 1) * M + 1, (j + 1) * M + 1 + N), j * N);
}
// distance from any spot of a cell to its buildings and to its lit streets, from two coarse grids, which the next cell uses again
function reach(T, b, n, cell) {
  const G = 2.5,
    N = S / G,
    B = (rooms ??= new Float32Array(N * N)).fill(1e3),
    R = (kerbs ??= new Float32Array(N * N)).fill(1e3);
  for (let i = b; i < b + n; i++) {
    const l = T.bl[i] / 50,
      w = T.bw[i] / 50,
      an = (T.ba[i] / 65535) * Math.PI,
      c = Math.cos(an),
      s = Math.sin(an),
      x = (T.bx[i] / 65535) * S,
      y = (T.by[i] / 65535) * S,
      nu = Math.ceil(l / 2.2),
      nv = Math.ceil(w / 2.2);
    for (let u = 0; u <= nu; u++)
      for (let v = 0; v <= nv; v++) {
        const p = (u / nu - 0.5) * l,
          q = (v / nv - 0.5) * w,
          e = Math.floor((x + p * c - q * s) / G),
          f = Math.floor((y + p * s + q * c) / G);
        if (e >= 0 && f >= 0 && e < N && f < N) B[f * N + e] = 0;
      }
  }
  const line = (g, x0, y0, x1, y1, d) => {
    const m = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2.2);
    for (let k = 0; k <= m; k++) {
      const i = Math.floor((x0 + ((x1 - x0) * k) / m) / G),
        j = Math.floor((y0 + ((y1 - y0) * k) / m) / G);
      if (i >= 0 && j >= 0 && i < N && j < N) g[j * N + i] = Math.min(g[j * N + i], d);
    }
  };
  if (cell.poly) {
    const p = cell.poly.p; // walls come as four points each: foot, top, foot, top
    for (let i = 0; i + 11 < p.length; i += 12)
      if (p[i + 1] === 0 && p[i + 7] === 0) line(B, p[i], -p[i + 2], p[i + 6], -p[i + 8], 0);
  }
  for (const r of cell.cars || [])
    if (r.c < 6 && !(r.f & 4))
      for (let i = 1; i < r.x.length; i++)
        line(R, r.x[i - 1] + S / 2, r.y[i - 1] + S / 2, r.x[i] + S / 2, r.y[i] + S / 2, -r.w / 2 + (r.c > 3 ? 4 : 0));
  spread(B, G, N);
  spread(R, G, N);
  return (x, y) => {
    const k = Math.min(N - 1, Math.floor(y / G)) * N + Math.min(N - 1, Math.floor(x / G));
    return [B[k], R[k]];
  };
}

// A photograph of the ground, fetched and packed. Four of them may share a file, so the last one is kept open for a moment.
let open = null;
const shut = () => {
  open?.img.close();
  open = null;
};
async function photo({ id, url, crop, size, format }) {
  try {
    let bytes = 0;
    clearTimeout(open?.timer);
    if (open?.url !== url) {
      shut();
      open = await again(async () => {
        const b = await blob(url);
        bytes = b.size;
        return { url, img: await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) };
      });
    }
    const { width: w, height: h } = open.img,
      mips = squeeze(open.img, crop || [0, 0, w, h], ...(size ? fitted(size, w, h) : crop ? crop.slice(2) : [w, h]), format);
    if (crop) open.timer = setTimeout(shut, 1500);
    else shut();
    self.postMessage({ id, photo: mips, bytes }, mips.map((m) => m.data.buffer)); // prettier-ignore
  } catch (err) {
    self.postMessage({ id, err: String(err) });
  }
}

// the attribute that begins with the kind of material, and the kinds that glow (js/hero/solid.js, js/rail/shade.js)
const KIND = { aM: [10, 13, 28], aK: [14, 18], aG: [] };
// Walls of the hand-made blocks (js/hero/kit.js): what is painted on one hangs on its record, the same at every corner. So each corner gets the number of
// its record for a kind: corners of one wall become one, those of two walls never
const RECORD = ['aG', 'aS', 'aT'];
function records(parts, names) {
  const own = RECORD.map((k) => parts[names.indexOf(k)][0]),
    n = own[0].length / 4,
    out = new Int32Array(n),
    known = new Map();
  for (let i = 0; i < n; i++) {
    let k = '';
    for (const a of own) for (let q = i * 4; q < i * 4 + 4; q++) k += a[q] + ' ';
    known.has(k) || known.set(k, known.size);
    out[i] = known.get(k);
  }
  return out;
}
function lighter({ coarse: steps, parts, index, names, kept }) {
  const walls = RECORD.every((k) => names.includes(k)) && records(parts, names),
    all = walls ? [...parts, [walls, 1]] : parts, // (left out again below)
    what = walls ? parts.length : names.findIndex((k) => KIND[k]),
    glow = walls ? [] : KIND[names[what]];
  const levels = [!kept && tight(parts, index), ...steps.map((s) => coarse(all, index, s, what, glow))].map(
      (l) =>
        l && {
          index: inPlace(l.index, l.parts[0][0], l.parts[0][1]),
          parts: l.parts.slice(0, parts.length).map(([a, k], i) => {
            const q = pack([a, k, parts[i][2]], names[i]);
            if (q[0] !== a) scrap(a);
            return q;
          }),
        },
    ),
    tr = levels.flatMap((l) => (l ? [l.index.buffer, ...l.parts.map((q) => q[0].buffer)] : []));
  // what came was a copy, and nobody else has it
  for (const [a] of parts) scrap(a);
  scrap(index);
  self.postMessage({ levels }, tr);
}

// ---- tiles outside Bangkok: the same tables, on ground that has a height ----
// What only they need is fetched with the first of them
let wilds = null,
  tracks = null;
const wild = () =>
  (wilds ??= Promise.all([
    import('./land/mapfiles.js'),
    import('./land/height.js'),
    import('./th/pads.js'),
    import('./th/transit/clear.js'),
    import('./th/transit/crosses.js'),
  ]).then(async (m) => {
    await m[0].mapIndex(new URL('../' + CITY.country + 'map/', import.meta.url).href);
    const [rails, { pins }] = m.splice(3); // it too has a need(): what tracks, stations and airfields keep free
    return Object.assign({}, ...m, { rails, pins });
  }));
// On phones: a tile of the land is 14 MB, and a square needs four of them at most. So one square works at a time; one that is half done and rests
// lets the next one in, and asks for its tiles again afterwards. When nothing is under way all of them go: another worker mostly lends them again
const thrifty = globalThis.name === 'squares, phone';
let going = 0,
  over = 0,
  last = Promise.resolve();
const begun = async () => {
  const W = await wild();
  if (thrifty) Object.assign(W.keep, { most: 4, far: false }); // (far: the sheet of the whole country, only where there is no tile)
  return W;
};
/** waits until no other square is at work -> what to call when this one stops */
const alone = async () => {
  if (!thrifty) return () => 0;
  const before = last;
  let free;
  last = new Promise((ok) => (free = ok));
  await before;
  return free;
};
const busy = (n) => {
  going += n;
  clearTimeout(over);
  if (thrifty && !going) over = setTimeout(() => wild().then((W) => going || W.forget()), 1500);
};
// the far view of a frame, see js/distance.js and js/horizon.js
async function beyond({ id, beyond: [X, Z] }) {
  busy(1);
  try {
    const W = await begun(),
      { distance } = await import('./distance.js'),
      [a, b] = W.midOf(X * 80000 - 40000, -Z * 80000 - 40000);
    await Promise.all([W.rough(), ...[0, 1, 2, 3].map((i) => W.loadMid(a + (i & 1), b + (i >> 1)))]);
    const { tr = [], ...o } =
      (await distance(X, Z, { farView: W.farView, at: W.distant, looms: W.looms }, { ribbons, worth })) || {};
    self.postMessage({ id, ...o }, tr);
  } catch (err) {
    self.postMessage({ id, err: String(err) });
  } finally {
    busy(-1);
  }
}
// (x, y) => does a trunk there stand on a street that cars take? Metres from the middle of the cell; the streets of one cell
function tarmac(lines, G = 25) {
  const at = new Map(), // square -> its last entry, counted from 1
    s = new Row(Float64Array, 4096), // the pieces: where, which way, how wide
    prev = new Row(Int32Array, 4096), // the entry before it in the same square ...
    piece = new Row(Int32Array, 4096), // ... and whose it is
    key = (i, j) => i * 4096 + j;
  prev.push(0);
  piece.push(0);
  for (const L of lines) {
    if (L.c >= 7) continue; // on paths trees may stand; under a bridge none grows, it would come up through the deck
    const R = L.w / 2 + 0.25;
    for (let i = 1; i < L.x.length; i++) {
      const q = s.length;
      s.push(L.x[i - 1], L.y[i - 1], L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
      s.push(R * R);
      for (let u = Math.floor((Math.min(L.x[i - 1], L.x[i]) - R) / G); u <= (Math.max(L.x[i - 1], L.x[i]) + R) / G; u++)
        for (let v = Math.floor((Math.min(L.y[i - 1], L.y[i]) - R) / G); v <= (Math.max(L.y[i - 1], L.y[i]) + R) / G; v++) {
          const k = key(u, v);
          prev.push(at.get(k) ?? 0);
          at.set(k, prev.length - 1);
          piece.push(q);
        }
    }
  }
  return (x, y) => {
    for (let e = at.get(key(Math.floor(x / G), Math.floor(y / G))) ?? 0; e; e = prev.a[e]) {
      const k = piece.a[e],
        a = s.a[k],
        b = s.a[k + 1],
        u = s.a[k + 2],
        v = s.a[k + 3],
        t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
      if ((a + u * t - x) ** 2 + (b + v * t - y) ** 2 < s.a[k + 4]) return true;
    }
    return false;
  };
}
// the houses of a tile, by which small streets find their way (js/soi.js); metres from the south-west corner of the tile
function standing(T) {
  const all = new Houses();
  let b = 0,
    p = 0,
    r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const [a0, a1, a2, np] = T.c[k],
      x0 = (k % 4) * S,
      y0 = (k >> 2) * S;
    for (let i = 0; i < a0 + a1 + a2; i++, b++)
      if (T.bl[b] && !T.up?.[b])
        // a station that hangs over the street takes no room on it
        all.box(x0 + (T.bx[b] / 65535) * S, y0 + (T.by[b] / 65535) * S, (T.ba[b] / 65535) * Math.PI, T.bl[b] / 50, T.bw[b] / 50);
    for (let i = 0; i < np; i++, p++) {
      for (let q = 0; q < T.pr[p]; q++) {
        const ring = [];
        for (let j = T.pn[r++]; j > 0; j--, v++) ring.push([x0 + S / 2 + T.px[v] / 20, y0 + S / 2 + T.py[v] / 20]);
        if (!q) all.ring(ring); // courtyards are left out: no street leads into one
      }
    }
  }
  return all;
}
const soi = (L, houses, k) => {
  if (L.c !== 5 || L.h || L.x.length < 2) return L;
  const to = between(L, houses, ((k % 4) + 0.5) * S, ((k >> 2) + 0.5) * S);
  return to === L ? L : { ...to, ...worth(to, 0.12, 1) };
};
const UNLIT = 128; // a road without lamps
// The lines of a cell in one buffer: on their own its hundreds of streets and lanes are thousands of small ones, which weigh more than what is in them
function together(cell) {
  const all = [...(cell.cars ?? []), ...(cell.lanes ?? [])].flatMap((L) =>
      Object.keys(L)
        .filter((k) => L[k] instanceof Float32Array)
        .map((k) => [L, k]),
    ),
    one = new Float32Array(all.reduce((n, [L, k]) => n + L[k].length, 0));
  let at = 0;
  for (const [L, k] of all) {
    one.set(L[k], at);
    L[k] = one.subarray(at, (at += L[k].length));
  }
}
// The roads of a whole tile at once, for they are laid through all its sixteen cells: [lines of cell 0, of cell 1, ...]
function lanes(T, tx, ty, W, pins, around) {
  const cells = [],
    towns = crowd(T),
    houses = standing(T);
  let ri = 0,
    rv = 0,
    rh = 0;
  for (let k = 0; k < 16; k++) {
    const L = [],
      ox = GX + (tx * 4 + (k % 4) + 0.5) * S,
      oy = GY + (ty * 4 + (k >> 2) + 0.5) * S;
    for (let i = 0; i < T.c[k][5]; i++, ri++) {
      const m = T.rn[ri],
        f = T.rf[ri],
        x = new Float32Array(m),
        y = new Float32Array(m),
        h = f & 4 ? new Float32Array(m) : null;
      for (let j = 0; j < m; j++, rv++) {
        x[j] = T.rx[rv] / 10;
        y[j] = T.ry[rv] / 10;
        if (h) h[j] = W.rails.lift(ox + x[j], oy + y[j], T.rh[rh++] / 4);
      }
      if (m < 2 || f & TUNNEL) continue;
      if (ours({ x, y, h, c: T.rc[ri] }, ox, oy, W.rails)) continue;
      const name = T.rq[ri] ? T.names[T.rq[ri] - 1] : null; // [English, Thai, number], for the signs along it
      const lane = trodden({ x, y, h, w: T.rw[ri] / 10, c: T.rc[ri], f, ox, oy, name });
      L.push(...gaps(soi(lane, houses, k), W));
    }
    cells.push(L);
  }
  const west = GX + tx * 5000,
    south = GY + ty * 5000;
  beds(cells.flat(), {
    at: W.even || W.at,
    raw: W.at,
    water: W.water,
    box: [west, south, west + 5000, south + 5000],
    pins,
    ...meets(T, tx, ty, around),
  });
  const parts = cells.map((L) => L.flatMap((l) => (l.h || l.c > 6.5 ? [l] : lit(l, towns, west, south))));
  join(parts.flat());
  return parts.map((L) => L.map((l) => ({ ...l, ...worth(l, 0.08, 0.06), f: l.h ? l.f | 4 : l.f })));
}
/** [[line, ...], ...] with the unpaved ones first, else in the order they had */
export const beneath = (draw) => [...draw.filter(([L]) => L.f & 8), ...draw.filter(([L]) => !(L.f & 8))];
// Where a road simply goes on under another name, or without lamps, its two pieces meet edge to edge: each gets the same way across
// for that end (`meet`, for its first point and its last). Everywhere else a piece runs on a little, level, so that crossings close; up a
// hill that would let the one end sink into the ground and the other stand out like a step
export function join(lines) {
  const at = new Map(),
    key = (L, i) => Math.round((L.ox + L.x[i]) * 5) + '_' + Math.round((L.oy + L.y[i]) * 5);
  for (const L of lines)
    for (let i = 0, n = L.x.length - 1; i <= n; i++) {
      const k = key(L, i),
        q = at.get(k);
      if (q) q.push(L, i);
      else if (i === 0 || i === n || L.g) at.set(k, [L, i]);
    }
  for (const [A, i, B, j, more] of at.values()) {
    if (!B || more || A === B || A.h || B.h || !A.g || !B.g || A.c > 6.5 || B.c > 6.5 || A.w !== B.w) continue;
    if ((i && i !== A.x.length - 1) || (j && j !== B.x.length - 1)) continue;
    const way = (L, k) => {
        const q = k ? k - 1 : 1,
          [dx, dy] = [L.x[q] - L.x[k], L.y[q] - L.y[k]],
          l = Math.hypot(dx, dy);
        return [dx / l, dy / l];
      },
      [a, b] = [way(A, i), way(B, j)],
      [tx, ty] = [a[0] - b[0], a[1] - b[1]],
      t = Math.hypot(tx, ty);
    if (!(t > 1.6)) continue; // (a sharp corner)
    const across = [(-ty / t) * (2 / t), (tx / t) * (2 / t)];
    for (const [L, k] of [[A, i], [B, j]]) (L.meet ??= [null, null])[+!!k] = across; // prettier-ignore
  }
}
// a railway that js/th/transit lays itself, with trains on it: the map's own flat one gives way
function ours(L, ox, oy, rails) {
  if (L.c < 8 || L.h) return false;
  let n = 0,
    on = 0;
  for (let i = 1; i < L.x.length; i++) {
    const m = Math.ceil(Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) / 12) || 1;
    for (let k = 0; k <= m; k++, n++)
      on += rails.laid(ox + L.x[i - 1] + ((L.x[i] - L.x[i - 1]) * k) / m, oy + L.y[i - 1] + ((L.y[i] - L.y[i - 1]) * k) / m);
  }
  return on > n * 0.6;
}
// the places, 3 m apart, where a street lies on the tracks for longer than any crossing is wide; null: nowhere
function onRails(L, rails) {
  let all = null,
    run = [];
  const end = () => {
    if (run.length > 13) (all ??= []).push(...run);
    run = [];
  };
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      n = Math.ceil(Math.hypot(dx, dy) / 3) || 1;
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const x = L.x[i - 1] + (dx * k) / n,
        y = L.y[i - 1] + (dy * k) / n;
      rails.free(L.ox + x, L.oy + y, 'wall') ? end() : run.push([x, y]);
    }
  }
  end();
  return all;
}
// where a place made by hand brings its own roads the map's stop
function gaps(L, { kept, rails }) {
  const rail = L.h || L.c > 6.5 ? null : onRails(L, rails),
    may = (x, y) =>
      (!kept || kept(L.ox + x, L.oy + y, 'road')) &&
      rails.free(L.ox + x, L.oy + y, 'road') &&
      !rail?.some(([u, v]) => (u - x) ** 2 + (v - y) ** 2 < 4);
  // a long straight piece may cross such a place with none of its corners in it: there it gets corners of its own
  let cut = null;
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      n = Math.ceil(Math.hypot(dx, dy) / 3);
    let all = true;
    for (let k = 1; k < n && all; k++) all = may(L.x[i - 1] + (dx * k) / n, L.y[i - 1] + (dy * k) / n);
    if (!all) (cut ??= new Map()).set(i, n);
  }
  if (cut) {
    const x = [],
      y = [],
      h = L.h && [];
    for (let i = 0; i < L.x.length; i++) {
      const n = cut.get(i) ?? 1;
      for (let k = 1; k <= n; k++) {
        const t = i ? k / n : 1,
          mix = (A) => (i ? A[i - 1] + (A[i] - A[i - 1]) * t : A[0]);
        (x.push(mix(L.x)), y.push(mix(L.y)), h?.push(mix(L.h)));
      }
    }
    L = { ...L, x: Float32Array.from(x), y: Float32Array.from(y), h: h && Float32Array.from(h) };
  }
  const ok = Array.from(L.x, (x, i) => may(x, L.y[i]));
  if (ok.every((q) => q)) return [L];
  const out = [];
  for (let a = 0; a < ok.length; a++) {
    if (!ok[a]) continue;
    let b = a;
    while (ok[b + 1]) b++;
    if (b > a) out.push({ ...L, x: L.x.slice(a, b + 1), y: L.y.slice(a, b + 1), h: L.h && L.h.slice(a, b + 1) });
    a = b;
  }
  return out;
}
// how many buildings stand in each square of 40 m of the tile
const Q = 40,
  NQ = 5000 / Q;
function crowd(T) {
  const n = new Uint16Array(NQ * NQ),
    at = (v) => Math.max(0, Math.min(NQ - 1, Math.floor(v / Q))),
    put = (x, y) => n[at(y) * NQ + at(x)]++;
  let b = 0,
    p = 0,
    r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const [a0, a1, a2, np] = T.c[k],
      x0 = (k % 4) * S,
      y0 = (k >> 2) * S;
    for (let i = 0; i < a0 + a1 + a2; i++, b++) put(x0 + (T.bx[b] / 65535) * S, y0 + (T.by[b] / 65535) * S);
    for (let i = 0; i < np; i++, p++) {
      put(x0 + S / 2 + T.px[v] / 20, y0 + S / 2 + T.py[v] / 20);
      for (let q = T.pr[p]; q > 0; q--) v += T.pn[r++];
    }
  }
  return n;
}
// Roads have lamps where houses stand along them. A long one is cut where its lamps begin and end
function lit(L, towns, west, south) {
  const n = L.x.length,
    on = Array.from(L.x, (x, i) => {
      const a = Math.floor((L.ox + x - west) / Q),
        b = Math.floor((L.oy + L.y[i] - south) / Q);
      let m = 0;
      for (let v = b - 1; v < b + 2; v++)
        for (let u = a - 1; u < a + 2; u++) if (u >= 0 && v >= 0 && u < NQ && v < NQ) m += towns[v * NQ + u];
      return m > 6;
    }),
    out = [];
  for (let a = 0; a < n - 1;) {
    let b = a + 1;
    while (b < n - 1 && (on[b] === on[a] || b - a < 9 || n - b < 9)) b++;
    const cut = (q) => q && q.slice(a, b + 1);
    out.push({ ...L, x: cut(L.x), y: cut(L.y), h: cut(L.h), g: cut(L.g), f: on[a] ? L.f : L.f | UNLIT });
    a = b;
  }
  return out;
}
// The floor of a building stands level with the highest ground under its outline, and its foot goes down to the lowest: [floor, how far
// down]. Where the ground falls by more than a storey under it, a building is cut into the uphill side as well, by half of the rest, but
// never by more than two fifths of its height.
function floor(W, pts, H) {
  let hi = -1e9,
    lo = 1e9;
  for (let i = 0; i < pts.length; i += 2) {
    const h = W.at(pts[i], pts[i + 1]);
    if (h > hi) hi = h;
    if (h < lo) lo = h;
  }
  const cut = Math.min(Math.max(0, hi - lo - 4) / 2, H * 0.4);
  return [hi - cut, hi - lo - cut];
}
// what a square of Bangkok needs besides its own file, fetched before that is there. No answer: the square asks for all of it once more
function ready(id) {
  const [E, N] = id.split('_').map((q, i) => [GX, GY][i] + q * 5000);
  next(id);
  ahead();
  surveyed.then(replaced).catch(() => 0);
  (tracks ??= import('./th/transit/clear.js')).then((m) => m.need(E, N, E + 5000, N + 5000)).catch(() => 0);
}
// the same for a tile of the country: everything it is going to ask for, at once instead of one after the other
async function far(id) {
  const [tx, ty] = id.split('_').map(Number),
    west = GX + tx * 5000,
    south = GY + ty * 5000,
    W = await wild(),
    quiet = (p) => p.catch(() => 0); // it is asked for again where it is needed, and complains there
  for (let i = 0; i < 9; i++) quiet(W.mapTile(tx - 1 + (i % 3), ty - 1 + Math.floor(i / 3)));
  quiet(W.rails.need(west - 80, south - 80, west + 5080, south + 5080));
  await quiet(W.need(west - 80, south - 80, west + 5080, south + 5080));
  quiet(W.pins(west, south, west + 5000, south + 5000, W));
}
let lines = null,
  resting = []; // called when the rest of a square may follow
// where the houses, outlines, roads, trees and points of each cell begin in the lists of a tile
function begins(T) {
  const at = { b: 0, pi: 0, rg: 0, pv: 0, ri: 0, rv: 0, rh: 0, ti: 0, si: 0 };
  return T.c.map(([a0, a1, a2, np, , nr, , nt, ns]) => {
    const was = { ...at };
    at.b += a0 + a1 + a2;
    for (const to = at.pi + np; at.pi < to; at.pi++)
      for (const end = at.rg + T.pr[at.pi]; at.rg < end; at.rg++) at.pv += T.pn[at.rg];
    for (const to = at.ri + nr; at.ri < to; at.ri++) {
      at.rv += T.rn[at.ri];
      if (T.rf[at.ri] & 4) at.rh += T.rn[at.ri];
    }
    at.ti += nt;
    at.si += ns || 0;
    return was;
  });
}
if (self.name !== 'static')
  self.onmessage = async (e) => {
    if (e.data.rest) return resting.splice(0).forEach((go) => go());
    if (e.data.photo) return photo(e.data);
    if (e.data.coarse) return lighter(e.data);
    if (e.data.beyond) return beyond(e.data);
    if (!e.data.url) busy(1);
    let leave = null;
    const { id, no, url, only, soon, among, raw: file } = e.data; // no url: a tile of the country. soon: the cells that are wanted first
    try {
      if (url && !only) ready(id);
      if (!url) far(id);
      const beyondEdge = url && next(id); // on its way while the square is unpacked
      await surveyed;
      const [tx, ty] = id.split('_').map(Number),
        W = url ? null : await begun();
      if (W) leave = await alone();
      const west = GX + tx * 5000,
        south = GY + ty * 5000,
        T = await (W ? W.mapTile(tx, ty) : table(file ? new Response(file) : url, only && { cache: 'force-cache' })),
        cells = [];
      let tr = [];
      if (among) (lines ??= new BroadcastChannel('squares')).postMessage(among); // js/static.js may have the line now
      if (!T) return self.postMessage({ id, no, cells, plans: [], bytes: 0 });
      if (!W) openCanals(T, id); // first: it counts the houses as they come from the file
      if (!W) await fold(T, id); // the elevated stations of js/th/transit take the place of the map's
      if (!W) (mend(T, tx, ty), broaden(T, tx, ty));
      let round = new Map(); // the streets of the tiles next door
      const door = [],
        around = []; // and their tables
      if (W)
        await Promise.all(
          [...Array(9).keys()].map(async (i) => {
            const [u, v] = [(i % 3) - 1, Math.floor(i / 3) - 1],
              t = i !== 4 && (await W.mapTile(tx + u, ty + v).catch(() => null)); // without it the houses at this edge see no street there
            if (t) (round.set(u + '_' + v, mapped(t)), door.push(...rim(t, u, v)), around.push([u, v, t]));
          }),
        );
      aside(T, W ? door : DOOR[id]);
      let hero, roads, houses;
      if (W) {
        const span = [west - 80, south - 80, west + 5080, south + 5080];
        await Promise.all([W.need(...span), W.rails.need(...span).catch((e) => console.warn('tracks', e))]);
        // how many of nine points of a house lie where a place wants none
        const reaches = (x, y, l, w, a) => {
          const c = Math.cos(a) * l * 0.45,
            s = Math.sin(a) * l * 0.45,
            e = -Math.sin(a) * w * 0.45,
            f = Math.cos(a) * w * 0.45;
          let n = 0;
          for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (!W.kept(x + i * c + j * e, y + i * s + j * f, 'house')) n++;
          return n;
        };
        const gone = (x, y, what) => (!!W.kept && !W.kept(x, y, what)) || !W.rails.free(x, y, what); // where a place made by hand or a railway is
        hero = {
          at: (x, y, tree) => gone(x, y, tree === 0 ? 'tree' : 'house'),
          // ... or a quarter of the outline; of a temple hall nothing may reach into a temple made by hand
          ring: (p, k) =>
            gone(p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length, 'house') ||
            p.some((q) => !W.rails.free(q[0], q[1], 'wall')) ||
            (!!W.kept && p.filter((q) => !W.kept(q[0], q[1], 'house')).length > (k === 7 ? 0 : p.length / 4)),
          // no corner of a house may stand on the rails either, nor much of it on the ground of a place
          box: (x, y, l, w, a, k) => !W.rails.room(x, y, l, w, a) || (!!W.kept && reaches(x, y, l, w, a) > (k === 7 ? 0 : 2)),
        };
        // where they cross a railway they come up to its rails
        const pins = await W.pins(west, south, west + 5000, south + 5000, W).catch((e) => void console.warn('crossings', e));
        raise(T);
        strip(T, west, south, W);
        roads = lanes(T, tx, ty, W, pins, around);
      } else {
        hero = await replaced(); // buildings modelled one by one take the place of the generated ones
        clearStations(T, id);
        gentle(T);
        houses = standing(T);
        // the streets next door, where an elevated line of this tile runs on over them
        round = await beyondEdge;
        // and nothing of the city stands on the ground lines of the railway (js/th/transit)
        const rails = await (tracks ??= import('./th/transit/clear.js'));
        await rails.need(west, south, west + 5000, south + 5000).catch((e) => console.warn('tracks', e));
        const made = hero;
        hero = {
          at: (x, y, tree) => made.at(x, y, tree) || (tree === 0 && !rails.free(x, y, 'tree')),
          ring: (p) => made.ring(p) || p.some((q) => !rails.free(q[0], q[1], 'wall')),
          box: (x, y, l, w, a) => !rails.room(x, y, l, w, a, 'wall'),
        };
        off = (x, y) => !rails.free(x, y, 'wall');
      }
      let raw = null,
        streets = null;
      const from = begins(T),
        order = soon ? [...soon, ...[...Array(16).keys()].filter((k) => !soon.includes(k))] : [...Array(16).keys()],
        send = (n) => {
          const some = cells.slice(-n);
          some.forEach(together);
          self.postMessage({ id, no, cells: some, which: order.slice(cells.length - n, cells.length), more: cells.length < 16, bytes: T.bytes }, tr); // prettier-ignore
          tr = [];
        };
      for (const k of order) {
        if (soon && cells.length === soon.length) {
          // the others are not in sight: they wait until the first picture is on its way (js/engine.js)
          send(soon.length);
          leave?.();
          await new Promise((go) => resting.push(go));
          if (W) {
            leave = await alone();
            if (thrifty) await W.need(west - 80, south - 80, west + 5080, south + 5080);
          }
        }
        let { b, pi, rg, pv, ri, rv, rh, ti, si } = from[k];
        const [a0, a1, a2, np, npv, nr, nrv, nt] = T.c[k],
          ox = GX + (tx * 4 + (k % 4)) * S,
          oy = GY + (ty * 4 + (k >> 2)) * S,
          keep = [[], [], []];
        for (let i = 0; i < a0 + a1 + a2; i++)
          if (
            T.bl[b + i] &&
            !hero.at(ox + (T.bx[b + i] * S) / 65535, oy + (T.by[b + i] * S) / 65535) &&
            !hero.box?.(
              ox + (T.bx[b + i] * S) / 65535,
              oy + (T.by[b + i] * S) / 65535,
              T.bl[b + i] / 50,
              T.bw[b + i] / 50,
              (T.ba[b + i] / 65535) * Math.PI,
              T.bk[b + i] & 15,
            )
          )
            keep[i < a0 ? 0 : i < a0 + a1 ? 1 : 2].push(b + i);
        const [n0, n1, n2] = keep.map((q) => q.length),
          J = keep.flat(),
          n = J.length,
          cell = { n: [n0, n0 + n1, n] };
        let there = null;
        const near = () => (there ??= beside(roads || (raw ??= rough(T)), k, S, round, 20)); // the streets just over the edge
        // stops, crossings, petrol stations ... beside the road, for js/th/roadside: [x, y from the middle of the cell, kind]
        for (let e = si + (T.c[k][8] || 0); si < e; si++)
          (cell.points ??= []).push([(T.sx[si] / 65535 - 0.5) * S, (T.sy[si] / 65535 - 0.5) * S, T.sk[si]]);
        b += a0 + a1 + a2;
        if (n) {
          const X = [];
          for (let i = 0; i < n0; i++) {
            const j = J[i],
              k = T.bk[j],
              H = T.bh[j] / 20,
              L = T.bl[j] / 50,
              W = T.bw[j] / 50;
            if (H < 16 || W < 9 || k === 1 || k === 5 || k > 6) continue;
            const r = (q) => {
                const v = Math.sin(T.bx[j] * 0.37 + T.by[j] * 0.91 + q * 17.3) * 43758.5;
                return v - Math.floor(v);
              },
              an = (T.ba[j] / 65535) * Math.PI,
              cs = Math.cos(an),
              sn = Math.sin(an);
            const put = (u, w, l, d, h) => {
              X.push([
                T.bx[j] + ((u * cs - w * sn) / S) * 65535,
                T.by[j] + ((u * sn + w * cs) / S) * 65535,
                l * 50,
                d * 50,
                T.ba[j],
                (H + h) * 20,
                T.bc[j],
                Math.min(255, Math.round(h * 4)) * 256 + 10,
              ]);
            };
            if (H > 75 && r(1) < 0.62) {
              const h = 5 + r(2) * 9;
              put(0, 0, L * (0.62 + 0.2 * r(3)), W * (0.62 + 0.2 * r(4)), h);
              put((r(5) - 0.5) * L * 0.2, 0, L * 0.3, W * 0.36, h + 3 + r(6) * 4);
              if (r(7) < 0.3) put(0, 0, 0.7, 0.7, h + 18 + r(8) * 18);
            } else {
              put((r(2) - 0.5) * L * 0.4, (r(3) - 0.5) * W * 0.3, Math.min(L * 0.35, 9), Math.min(W * 0.42, 7), 2.8 + r(4) * 2.2);
              if (L > 22 && r(5) < 0.6)
                put((r(6) - 0.5) * L * 0.75, (r(7) - 0.5) * W * 0.5, 3 + r(8) * 4, 2.5 + r(9) * 2, 1.6 + r(10) * 1.6);
            }
          }
          const e = X.length,
            N = n + e;
          cell.n = [n0 + e, n0 + n1 + e, N];
          const a = new Uint16Array(N * 4),
            c = new Uint16Array(N * 4);
          for (let i = 0; i < e; i++) {
            a.set(
              X[i].slice(0, 4).map((v) => Math.max(0, Math.min(65535, v))),
              i * 4,
            );
            c.set(X[i].slice(4), i * 4);
          }
          for (let i = 0; i < n; i++) {
            const j = J[i],
              o = (i + e) * 4;
            a[o] = T.bx[j];
            a[o + 1] = T.by[j];
            a[o + 2] = T.bl[j];
            a[o + 3] = T.bw[j];
            c[o] = T.ba[j];
            c[o + 1] = T.bh[j];
            c[o + 2] = T.bc[j];
            c[o + 3] = T.bb[j] * 256 + T.bk[j] + purpose(T.bk[j], T.bu?.[j]);
            // a station over a street: the kind that hangs in the air, as thick as it takes to leave ROOM below
            if (T.up?.[j]) c[o + 3] = Math.min(255, Math.floor(T.bh[j] / 20 - ROOM)) * 256 + 9;
          }
          cell.a = a;
          cell.b = c;
          tr.push(a.buffer, c.buffer);
          if (W) {
            const ag = new Float32Array(N * 2);
            for (let i = 0; i < N; i++) {
              const x = ox + (a[i * 4] / 65535) * S,
                y = oy + (a[i * 4 + 1] / 65535) * S,
                an = (c[i * 4] / 65535) * Math.PI,
                l = a[i * 4 + 2] / 100,
                w = a[i * 4 + 3] / 100,
                [ux, uy, vx, vy] = [Math.cos(an) * l, Math.sin(an) * l, -Math.sin(an) * w, Math.cos(an) * w];
              ag.set(
                floor(
                  W,
                  [x + ux + vx, y + uy + vy, x + ux - vx, y + uy - vy, x - ux + vx, y - uy + vy, x - ux - vx, y - uy - vy], // prettier-ignore
                  c[i * 4 + 1] / 20,
                ),
                i * 2,
              );
            }
            // a machine room stands on the floor of the house it belongs to: the boxes come in the order of the houses
            for (let i = 0; i < e; i++) {
              let best = 0,
                bd = 1e9;
              for (let j = e; j < e + n0; j++) {
                const d = Math.hypot(a[j * 4] - a[i * 4], a[j * 4 + 1] - a[i * 4 + 1]);
                if (c[j * 4] === c[i * 4] && c[j * 4 + 2] === c[i * 4 + 2] && d < bd) [best, bd] = [j, d];
              }
              if (best) ag.copyWithin(i * 2, best * 2, best * 2 + 2);
            }
            cell.ag = ag;
            tr.push(ag.buffer);
          }
        }
        const hung = []; // stations over a street that are outlines
        if (np) {
          const q = soup(),
            ag = []; // floor and foot for every corner, where the ground is not flat
          for (let i = 0; i < np; i++, pi++) {
            const R = T.pr[pi],
              H = T.ph[pi] / 20,
              foot = T.hang?.[pi] ? ROOM : 0, // over a street
              K = T.hang?.[pi] ? 6 : T.pk[pi] + purpose(T.pk[pi], T.pu?.[pi]), // no shops at the foot of one that hangs
              C = T.pc[pi],
              flat = [],
              holes = [];
            const seed = ((pi * 7919) % 997) / 997,
              made = q.p.length / 3,
              used = q.i.length;
            let modelled = false;
            for (let r = 0; r < R; r++, rg++) {
              const m = T.pn[rg];
              if (r) holes.push(flat.length / 2);
              const P = [];
              for (let j = 0; j < m; j++, pv++) {
                const x = T.px[pv] / 20,
                  y = T.py[pv] / 20;
                P.push([x, y]);
                flat.push(x, y);
              }
              if (!r)
                modelled = hero.ring(
                  P.map(([x, y]) => [ox + S / 2 + x, oy + S / 2 + y]),
                  T.pk[pi] & 15,
                );
              let u = 0;
              for (let j = 0; j < m; j++) {
                const a = P[j],
                  c = P[(j + 1) % m],
                  dx = c[0] - a[0],
                  dy = c[1] - a[1],
                  l = Math.hypot(dx, dy);
                if (l < 0.05) continue;
                const s = q.p.length / 3;
                for (let z = 0; z < 4; z++) {
                  const V = z < 2 ? a : c;
                  q.p.push(V[0], z & 1 ? H : foot, -V[1]);
                  q.n.push(dy / l, 0, dx / l);
                  q.a.push((z < 2 ? 0 : l) - l / 2, l, C, K + seed * 0.99);
                  q.a.push(H);
                }
                q.i.push(s, s + 2, s + 1, s + 1);
                q.i.push(s + 2, s + 3);
                u += l;
              }
            }
            if (modelled) {
              q.p.length = q.n.length = made * 3;
              q.a.length = made * 5;
              q.i.length = used;
              continue;
            }
            if (foot) hung.push(T.hang[pi]);
            const I = earcut(flat, holes),
              s = q.p.length / 3;
            for (let j = 0; j < flat.length; j += 2) {
              q.p.push(flat[j], H, -flat[j + 1]);
              q.n.push(0, 1, 0);
              q.a.push(0, 0, C, K + seed * 0.99);
              q.a.push(H);
            }
            for (let j = 0; j < I.length; j += 3) q.i.push(s + I[j], s + I[j + 1], s + I[j + 2]);
            // and what one sees of it from below
            if (foot) {
              const s = q.p.length / 3;
              for (let j = 0; j < flat.length; j += 2) {
                q.p.push(flat[j], foot, -flat[j + 1]);
                q.n.push(0, 1, 0);
                q.a.push(0, 0, 0x4a49, K + seed * 0.99); // concrete in the shade
                q.a.push(H);
              }
              for (let j = 0; j < I.length; j += 3) q.i.push(s + I[j], s + I[j + 2], s + I[j + 1]);
            }
            if (W) {
              const g = floor(W, flat.map((v, j) => v + S / 2 + (j & 1 ? oy : ox)), H); // prettier-ignore
              for (let j = made; j < q.p.length / 3; j++) ag.push(...g);
            }
          }
          // (every outline of the cell may have given way to a place made by hand)
          if (q.p.length) {
            const f = fin(q);
            if (W) tr.push((f.ag = Float32Array.from(ag)).buffer);
            cell.poly = f;
            tr.push(f.p.buffer, f.n.buffer, f.a.buffer, f.i.buffer);
          } else back(q);
        }
        if (nr) {
          const o = { g: soup(), d: soup(), e: soup() },
            draw = []; // all lines first, for a pier must know what runs under its bridge
          cell.cars = [];
          const lit = new Row(),
            [fx, fy] = id.split('_').map(Number),
            midX = GX + (fx * 4 + (k % 4) + 0.5) * S,
            midY = GY + (fy * 4 + (k >> 2) + 0.5) * S;
          for (const L of roads?.[k] ?? []) {
            draw.push([L]);
            if (L.c < 7 && !L.h && !(L.f & UNLIT)) street(L, midX, midY, lit);
            if (L.c < 5 || L.c === 9 || L.c === 10 || (L.c === 8 && L.h)) cell.cars.push(L);
            // the bridge of a lane or a path has no traffic and no shops, but one goes over it: js/play/cells.js
            else if (L.c < 8) (cell[L.h ? 'decks' : 'lanes'] ??= []).push(L);
          }
          for (let i = 0; i < nr && !W; i++, ri++) {
            const m = T.rn[ri],
              c = T.rc[ri],
              f = T.rf[ri],
              el = f & 4,
              x = new Float32Array(m),
              y = new Float32Array(m),
              h = el ? new Float32Array(m) : null;
            for (let j = 0; j < m; j++, rv++) {
              x[j] = T.rx[rv] / 10;
              y[j] = T.ry[rv] / 10;
              if (el) h[j] = T.rh[rh++] / 4;
            }
            const line = soi({ x, y, h, w: T.rw[ri] / 10, c, f }, houses, k);
            const ox = GX + (tx * 4 + (k % 4) + 0.5) * S,
              oy = GY + (ty * 4 + (k >> 2) + 0.5) * S;
            if (!line.w || ours(line, ox, oy, await tracks)) continue;
            if (el) arch(line, ox, oy); // on to modelled bridges that climb higher than the data says
            if (c > 2 && c < 7 && !el) street(line, midX, midY, lit);
            for (const L of outside(line, ox, oy)) {
              if (!el && c > 0.5 && c < 6 && m > 1) L.room = room(L, houses, ((k % 4) + 0.5) * S, ((k >> 2) + 0.5) * S);
              draw.push([L, ox, oy]);
              if ((c < 5 && m > 1) || c === 9 || c === 10 || (c === 8 && el)) cell.cars.push(L);
              else if (c < 8 && !el && m > 1) (cell.lanes ??= []).push(L); // back streets and alleys: no traffic, but shops and gates look on to them
            }
          }
          if (!W)
            for (const line of viaducts(id, k)) {
              const ox = GX + (tx * 4 + (k % 4) + 0.5) * S,
                oy = GY + (ty * 4 + (k >> 2) + 0.5) * S;
              // no traffic there, but one can land on them: js/play/cells.js
              for (const L of outside(line, ox, oy)) (draw.push([L, ox, oy]), (cell.decks ??= []).push(L));
            }
          if (draw.some(([L]) => L.h) || T.up || T.hang)
            o.under = streets ??= under(roads || (raw ??= rough(T)), round, W ? [] : feet(id));
          // no pier on the tracks of js/th/transit, which are no line of the map any more
          if (W && o.under) o.under.shut = (x, y) => !W.rails.free(GX + tx * 5000 + x, GY + ty * 5000 + y, 'tree');
          o.X = ((k % 4) + 0.5) * S;
          o.Y = ((k >> 2) + 0.5) * S;
          if (roads) o.mouths = new Mouths([...draw.map(([L]) => L), ...beside(roads, k, S, round)]);
          // what is drawn later lies on top: a track of earth ends at the asphalt and does not run across it
          for (const [L, x, y] of beneath(draw)) ribbons(L, o, x, y);
          for (const j of T.up ? J : [])
            if (T.up[j]) {
              const L = hall(T, j);
              // legs of its own where no line runs through that has some
              if (o.under.some(L.x[1] + o.X, L.y[1] + o.Y, (ax, ay, dx, dy, w, h0) => h0 > ROOM)) continue;
              ribbons(L, o);
              (cell.halls ??= []).push({ piers: L.piers });
            }
          for (const q of hung) {
            // the arms over the pavements need no legs, the hall between them does
            const L = floorAt(q.x, q.y, q.a, q.l - 1, Math.min(q.w * 2 - 1, 22));
            ribbons(L, o);
            (cell.halls ??= []).push({ piers: L.piers });
          }
          cell.lamps = lit.copy();
          tr.push(cell.lamps.buffer);
          for (const k of ['g', 'd', 'e'])
            if (o[k].i.length) {
              const f = fin(o[k]);
              cell[k] = f;
              tr.push(f.p.buffer, f.a.buffer, f.i.buffer);
              if (f.n) tr.push(f.n.buffer);
            } else back(o[k]);
        }
        if (roads) cell.beside = beside(roads, k, S, round); // for js/th/roadside as well
        if (nt) {
          const [fx, fy] = id.split('_').map(Number),
            X0 = GX + (fx * 4 + (k % 4)) * 1250,
            Y0 = GY + (fy * 4 + (k >> 2)) * 1250,
            onAsphalt = tarmac([...(cell.cars || []), ...(cell.lanes || []), ...(cell.beside || near())]), // (a cell can have trees and no street)
            astray = new Set(W ? [] : LANES[id]), // on a street of the tile next door
            spots = [];
          for (let i = 0; i < nt; i++, ti++) {
            const x = (T.tx[ti] * S) / 65535,
              y = (T.ty[ti] * S) / 65535,
              wx = X0 + x,
              wy = Y0 + y;
            if (
              !BARE.some((b) => Math.hypot(wx - b[0], wy - b[1]) < b[2]) &&
              !hero.at(wx, wy, 0) &&
              !onAsphalt(x - S / 2, y - S / 2) &&
              !astray.has(Math.round((k % 4) * S + x) * 10000 + Math.round((k >> 2) * S + y))
            )
              spots.push([x, y, T.th[ti] / 7]);
          }
          const q = wood(spots, reach(T, b - a0 - a1 - a2, a0 + a1 + a2, cell), X0, Y0, S);
          cell.t = q.t;
          cell.tb = q.bins;
          cell.ts = q.show;
          cell.paths = Float32Array.from(q.lamps.flat());
          if (q.grow && !W) {
            cell.grow = q.grow; // js/land/floors.js
            tr.push(q.grow.a.buffer);
          }
          tr.push(q.t.buffer, q.bins.buffer, q.show.buffer);
          if (W) {
            const rise = (a) =>
              Float32Array.from({ length: a.length / 4 }, (_, i) =>
                W.at(X0 + (a[i * 4] / 65535) * S, Y0 + (a[i * 4 + 1] / 65535) * S),
              );
            cell.ty = { t: rise(q.t), show: rise(q.show) };
            tr.push(cell.ty.t.buffer, cell.ty.show.buffer);
            for (let i = 0; i < cell.paths.length; i += 4) cell.paths[i + 1] += W.at(cell.paths[i], -cell.paths[i + 2]);
          }
        }
        typify(cell, ox, oy, S, W?.kind, cell.beside);
        if (W) peaceful(cell, ox + S / 2, oy + S / 2, S);
        if (cell.poly?.ag && !W) tr.push(cell.poly.ag.buffer);
        // how much room it takes: west, east, top, north, south, in metres from its middle; then the lowest and highest ground in it
        const E = [-S / 2, S / 2, 20, -S / 2, S / 2, 0, 0],
          stretch = (x, y, z) => {
            E[0] = Math.min(E[0], x);
            E[1] = Math.max(E[1], x);
            E[2] = Math.max(E[2], y);
            E[3] = Math.min(E[3], z);
            E[4] = Math.max(E[4], z);
          };
        if (W) {
          let lo = 1e9,
            hi = -1e9;
          for (let j = 0; j <= S; j += S / 10)
            for (let i = 0; i <= S; i += S / 10) {
              const h = W.at(ox + i, oy + j);
              lo = Math.min(lo, h);
              hi = Math.max(hi, h);
            }
          E[2] = hi + 40; // the trees
          E[5] = lo - 4;
          E[6] = hi;
        }
        for (const q of [cell.poly, cell.g, cell.d])
          if (q) for (let i = 0; i < q.p.length; i += 3) stretch(q.p[i], q.p[i + 1] + (q.ag ? q.ag[(i / 3) * 2] : 0), q.p[i + 2]);
        if (cell.a)
          for (let i = 0; i < cell.a.length; i += 4) {
            const r = Math.hypot(cell.a[i + 2], cell.a[i + 3]) / 100 + 2,
              x = (cell.a[i] / 65535 - 0.5) * S,
              z = (0.5 - cell.a[i + 1] / 65535) * S;
            stretch(x - r, cell.b[i + 1] / 20 + 24 + (cell.ag ? cell.ag[i / 2] : 0), z - r); // with a roof or a machine room on top
            stretch(x + r, 0, z + r);
          }
        cell.space = E;
        cells.push(cell);
      }
      if (only) {
        // the outlines of some cells once more (see plans() in js/engine.js)
        const plans = only.map((i) => ({ g: cells[i].g, poly: cells[i].poly })),
          all = plans.flatMap(({ g, poly }) => [g, poly].flatMap((q) => (q ? Object.values(q) : [])));
        self.postMessage({ id, plans }, [...new Set(all.filter(Boolean).map((a) => a.buffer))]);
        return;
      }
      send(soon ? 16 - soon.length : 16);
    } catch (err) {
      self.postMessage({ id, no, err: String(err) });
    } finally {
      leave?.();
      if (!url) busy(-1);
    }
  };
