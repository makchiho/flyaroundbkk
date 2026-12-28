// The street network as a graph: ways (one direction of one street), lanes, junctions with signals, and the small streets
// decoded from the road ribbons, which the worker does not list.
import { S, GX, GY } from '../engine.js';
import { KEEP } from '../place.js';
import { hero, measured, junctionAt, axisOf, heldFrom, zebras, stopLines } from './hero.js';
import { hooks } from '../hooks.js';
import { O, home } from '../land/frame.js';
const TAU = Math.PI * 2,
  wrap = (a) => a - TAU * Math.round(a / TAU);
export const nodes = new Map();
export const edges = new Map(); // cell key -> edges
const key = (x, y) => Math.floor(x / 2) + ',' + Math.floor(y / 2);
function nodeAt(x, y) {
  const a = Math.floor(x / 2),
    b = Math.floor(y / 2);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const q = nodes.get(a + i + ',' + (b + j));
      if (q) for (const n of q) if (Math.abs(n.x - x) < 0.6 && Math.abs(n.y - y) < 0.6) return n;
    }
  const n = { x, y, out: [], in: [], k: key(x, y) },
    q = nodes.get(n.k);
  q ? q.push(n) : nodes.set(n.k, [n]);
  return n;
}
// lane layout, the same rule the road shader paints
export const laneCount = (w, c) => Math.max(1, Math.floor((w - 0.8) / (c < 1.5 ? 3.6 : c < 4.5 ? 3.25 : 2.7)));
// the scene is measured from another point: 80 km are a whole number of the squares that nodes are found by
hooks.shift.push((dx, dz) => {
  const all = [...nodes.values()].flat();
  nodes.clear();
  for (const n of all) {
    n.x += dx;
    n.y -= dz;
    n.k = key(n.x, n.y);
    const q = nodes.get(n.k);
    q ? q.push(n) : nodes.set(n.k, [n]);
  }
  const done = new Set();
  for (const list of edges.values())
    for (const { X, Y } of list) {
      if (done.has(X)) continue;
      done.add(X);
      for (let i = 0; i < X.length; i++) ((X[i] += dx), (Y[i] -= dz));
    }
  for (const J of junctions) ((J.x += dx), (J.y -= dz));
});
// who shares the ground with whom is reckoned anew for those that begin or end where this one does, see tight(), and so is what follows on those that
// lead here, see options()
const anew = (w) => {
  for (const u of w.from.in) u.next = null;
  for (const u of w.from.out) u.tight = null;
  for (const u of w.to.in) u.tight = null;
};
/** The browser compiles the whole step for things of one make, and notes for every field what has lain in it so far: a whole number, one with a fraction,
 *  this sort of object or that. The first time a field gets something else, minutes later perhaps, all that is thrown away, and the next second
 *  runs at a crawl. So the very first car, way and lane has everything in every field once. whole: fields that only ever hold whole numbers */
const cast = new Set();
export function mould(o, kind, whole = '') {
  if (cast.has(kind)) return;
  cast.add(kind);
  const ints = whole.split(' ');
  for (const k in o) {
    const was = o[k];
    if (typeof was === 'number') o[k] = ints.includes(k) ? was + 1 : 0.5;
    else if (typeof was === 'boolean') o[k] = !was;
    else ((o[k] = {}), (o[k] = []));
    o[k] = was;
  }
}
export class Way {
  constructor(e, dir) {
    this.e = e;
    this.dir = dir;
    this.len = e.len;
    this.c = e.c;
    this.lanes = [];
    this.cars = 0; // so many of them for cars
    this.sig = null;
    this.stop = 1.5; // how far short of the end to stop at a red light
    this.ahead = 0; // how far past that line motorbikes creep
    this.zebra = []; // crossings on this way: { s: where, half: half its depth, when, cycle, secs: when people are on it }
    const n = e.X.length,
      h = (i, j) => Math.atan2(e.Y[j] - e.Y[i], e.X[j] - e.X[i]);
    this.a0 = dir > 0 ? h(0, 1) : h(n - 1, n - 2);
    this.a1 = dir > 0 ? h(n - 2, n - 1) : h(1, 0);
    this.from = dir > 0 ? e.a : e.b;
    this.to = dir > 0 ? e.b : e.a;
    this.from.out.push(this);
    this.to.in.push(this);
    anew(this);
    this.next = null;
    this.t = 0;
    // Everything a way ever gets stands here (js/traffic/sim.js fills it in). A field that only some of them have gives them another shape, and
    // the browser throws away what it has compiled of the whole step: a tenth of a second at a crawl. See mould()
    this.owe = this.had = 0;
    this.grp = this.far = this.gate = 0;
    this.on = this.dead = this.slim = this.inner = false;
    this.mix = this.thick = undefined;
    this.tight = this.halt = null;
    this.halts = -1;
    this.plan = { sig: null, grp: 0, inner: false, stop: 1.5, ahead: 0.5, zebra: [] }; // what linking() is working out for it
  }
  // ways that can follow this one, with the turn each asks for
  options() {
    if (this.next) return this.next;
    let o = this.to.out
      .filter((w) => w.e !== this.e && (!(w.e.shut || w.e.still) || this.e.shut))
      .map((w) => ({ w, turn: wrap(w.a0 - this.a1) }));
    const ok = o.filter((q) => Math.abs(q.turn) < 2.5);
    if (ok.length) o = ok;
    for (const q of o)
      q.p =
        Math.exp(-Math.abs(q.turn) * 1.1) *
        (q.w.c > 4.5 ? (this.c > 4.5 ? 0.8 : 0.05) : 1) *
        (Math.abs(q.w.c - this.c) < 1 ? 1.6 : 1) *
        (q.w.e.f & 1 && Math.abs(q.turn) > 0.6 ? 0.3 : 1) *
        // hardly anybody goes where the road ends, as far as the map knows
        (q.w.to.out.some((n) => n.e !== q.w.e) ? 1 : 0.03);
    return (this.next = o);
  }
}
class Lane {
  constructor(way, o, moto) {
    this.way = way;
    this.o = o; // metres to the left of the centre line, along the street's own direction
    this.moto = moto;
    this.q = []; // vehicles, the leader first
    this.turn = 0; // by how much the last one turned to come into it
    this.wall = null; // who stands on it that is not of the traffic
  }
}
// h: metres above the ground, if it is a bridge; g: the height of the ground under it, where that is not level
// room: how far houses leave it free on either side, see js/soi.js
function edge(x, y, h, w, c, f, cell, g, room) {
  // streets meet where the map says they do, whatever their measured shape
  let A = [x[0], y[0]],
    B = [x[x.length - 1], y[y.length - 1]];
  const real = c > 0.5 && c < 4.5 && !(f & 4) ? measured(x, y, f) : null;
  if (real) {
    ({ x, y, h, w } = real);
    f |= 2;
    if (real.turned) [A, B] = [B, A];
  }
  const n = x.length,
    D = new Float32Array(n);
  for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
  const len = D[n - 1];
  if (len < 0.8) return null;
  const over = h ? [h[0], h[h.length - 1]] : null; // how far above the ground its ends are
  if (g) h = Float32Array.from(g, (v, i) => v + (h ? h[i] : 0));
  const e = {
    X: x,
    Y: y,
    h,
    over,
    D,
    len,
    w,
    c,
    f,
    cell,
    on: false,
    shut: false,
    still: false,
    ways: [],
    free: room && !real ? eased(room, len) : null,
  };
  e.a = nodeAt(...A);
  e.b = nodeAt(...B);
  const one = (f & 2) > 0,
    k = real?.lanes || laneCount(w, c),
    lw = (w - 0.8) / k,
    W = {};
  for (const d of one ? [1] : [1, -1]) e.ways.push((W[d] = new Way(e, d)));
  for (let l = 0; l < k; l++) {
    const o = -w / 2 + 0.4 + (l + 0.5) * lw,
      d = one ? 1 : l < k * 0.5 ? -KEEP : KEEP;
    if (k === 1 && !one) {
      // a soi: both directions squeeze past each other
      const aside = KEEP * Math.min(w * 0.2, Math.max(0, w / 2 - 1.2)); // between close houses everybody keeps to the middle
      W[1].lanes.push(new Lane(W[1], aside, false));
      W[-1].lanes.push(new Lane(W[-1], -aside, false));
    } else W[d].lanes.push(new Lane(W[d], o, false));
  }
  // motorbikes thread the gaps: between the lanes and along the kerb
  for (const v of e.ways) {
    v.lanes.sort((a, b) => (b.o - a.o) * v.dir * KEEP); // kerb side first
    const L = v.lanes;
    v.cars = L.length;
    if (c > 0.5) {
      // along the kerb, but with both wheels well on the asphalt: a lane in a soi ends beyond its edge
      const out = v.dir * KEEP,
        kerb = out * Math.min(L[0].o * out + lw * 0.5 - 0.15, Math.max(w / 2 - 0.85, 0.3));
      if (c < 4.5 && lw > 3) L[0].o -= out * 0.2; // the cars leave them that much more room
      L.push(new Lane(v, kerb, true));
      for (let i = 1; i < v.cars; i++) L.push(new Lane(v, (L[i].o + L[i - 1].o) / 2, true));
      // too narrow for a car between the houses of a soi: only motorbikes go there
      if (c > 4.5 && e.free?.narrow < SLIM) {
        L.splice(0, v.cars);
        v.cars = 0;
        v.slim = true;
      }
    }
  }
  mould(e, 'street', 'f');
  mould(e.ways[0], 'way', 'dir cars grp far halts gate');
  if (e.ways[0].lanes[0]) mould(e.ways[0].lanes[0], 'lane');
  return e;
}
const SLIM = 2.2, // the width of a car and 0.2 m on either side
  BESIDE = 1.1; // so far from a wall runs the middle of a lane
// nobody swerves within a metre: towards a house the free room narrows by 0.2 m a metre
function eased(room, len) {
  const n = room.length / 2,
    lo = new Float32Array(n),
    hi = new Float32Array(n),
    step = len / (n - 1),
    d = 0.2 * step;
  let narrow = 1e3;
  for (let i = 0; i < n; i++) {
    lo[i] = room[i * 2];
    hi[i] = room[i * 2 + 1];
    narrow = Math.min(narrow, hi[i] - lo[i]);
  }
  for (let i = 1; i < n; i++) ((lo[i] = Math.max(lo[i], lo[i - 1] - d)), (hi[i] = Math.min(hi[i], hi[i - 1] + d)));
  for (let i = n - 2; i >= 0; i--) ((lo[i] = Math.max(lo[i], lo[i + 1] - d)), (hi[i] = Math.min(hi[i], hi[i + 1] + d)));
  return { lo, hi, step, narrow };
}
// a lane keeps clear of the houses, and takes the middle where there is no room for that
const C = new Float64Array(2);
export function clear(F, s, o) {
  C[0] = s;
  C[1] = o;
  beside(F);
  return C[1];
}
function beside(F) {
  const o = C[1],
    u = Math.max(0, Math.min(F.lo.length - 1.001, C[0] / F.step)),
    i = Math.floor(u),
    t = u - i,
    lo = F.lo[i] + (F.lo[i + 1] - F.lo[i]) * t + BESIDE,
    hi = F.hi[i] + (F.hi[i + 1] - F.hi[i]) * t - BESIDE;
  C[1] = lo > hi ? (lo + hi) / 2 : o < lo ? lo : o > hi ? hi : o;
}
// The map draws some main streets of the measured district as one line both ways, along the median: everybody drove on the grass there and
// through the columns of the Skytrain. Such a street has a measured carriageway on either side of it, each in its own direction.
function divided(X, Y, L) {
  if (L.f & 6 || L.c < 0.6 || L.c > 4.5) return false;
  const there = measured(X, Y, 2),
    back = there && measured(X.slice().reverse(), Y.slice().reverse(), 2);
  if (!back) return false;
  // metres from the middle of the line to a carriageway, positive to the left
  const m = X.length >> 1,
    a = Math.max(0, m - 1),
    x = (X[a] + X[m]) / 2,
    y = (Y[a] + Y[m]) / 2,
    l = Math.hypot(X[m] - X[a], Y[m] - Y[a]) || 1,
    side = ({ x: U, y: V }) => {
      let best = 1e9,
        o = 0;
      for (let i = 1; i < U.length; i++) {
        const dx = U[i] - U[i - 1],
          dy = V[i] - V[i - 1],
          t = Math.max(0, Math.min(1, ((x - U[i - 1]) * dx + (y - V[i - 1]) * dy) / (dx * dx + dy * dy || 1))),
          p = U[i - 1] + dx * t - x,
          q = V[i - 1] + dy * t - y,
          d = Math.hypot(p, q);
        if (d < best) ((best = d), (o = (q * (X[m] - X[a]) - p * (Y[m] - Y[a])) / l));
      }
      return o;
    },
    p = side(there) * KEEP,
    q = side(back) * KEEP;
  return p > 3 && p < 10 && q < -3 && q > -10;
}
// small streets come as lines too, and from old files as ribbons: pairs of kerb points, x z about the cell centre
export function minor(D) {
  if (D.wild || D.lanes)
    return (D.lanes || []).filter((L) => L.c > 4.5 && L.c < 6.5 && !(L.f & 64)).map((L) => ({ ...L, cf: L.c + L.f * 16 }));
  const g = D.g,
    out = [];
  if (!g) return out;
  const { p, a } = g;
  let cur = null,
    last = 1e9;
  const close = () => {
    if (cur && cur.x.length > 1) {
      // the ribbon runs a little past both ends to close junctions: take that back
      const n = cur.x.length,
        e = Math.min(cur.w * 0.35, 3),
        fix = (i, j) => {
          const dx = cur.x[j] - cur.x[i],
            dy = cur.y[j] - cur.y[i],
            l = Math.hypot(dx, dy) || 1;
          cur.x[i] += (dx / l) * e;
          cur.y[i] += (dy / l) * e;
        };
      fix(0, 1);
      fix(n - 1, n - 2);
      out.push(cur);
    }
    cur = null;
  };
  for (let v = 0; v < a.length / 4; v += 2) {
    const cf = a[v * 4 + 3],
      c = cf % 16,
      s = a[v * 4 + 1];
    if (c < 4.5 || c > 6.5) {
      close();
      last = 1e9;
      continue;
    }
    if (!cur || s <= last || cf !== cur.cf || a[v * 4 + 2] !== cur.w) {
      close();
      cur = { x: [], y: [], w: a[v * 4 + 2], c, f: Math.floor(cf / 16), cf };
    }
    cur.x.push((p[v * 3] + p[v * 3 + 3]) / 2);
    cur.y.push(-(p[v * 3 + 2] + p[v * 3 + 5]) / 2);
    last = s;
  }
  close();
  return out;
}
export const centre = (cell) => [GX + (cell.cx + 0.5) * S, GY + (cell.cy + 0.5) * S];
export function addCell(cell, small) {
  for (const _ of adding(cell, small));
}
/** the same a few streets at a time: a full square takes as long as a whole picture may */
export function* adding(cell, small) {
  const list = [];
  edges.set(cell.key, list); // from the start, so that they move along when the frame does
  let ox, oy;
  for (const L of cell.cars) {
    if (L.c > 4.5 || L.f & 64) continue;
    yield;
    [ox, oy] = centre(cell);
    const X = Float32Array.from(L.x, (v) => v + ox),
      Y = Float32Array.from(L.y, (v) => v + oy);
    if (divided(X, Y, L)) {
      // one line on the map, two carriageways on the ground: a street for each
      const one = [
        edge(X, Y, null, L.w, L.c, L.f | 2, cell),
        edge(X.slice().reverse(), Y.slice().reverse(), null, L.w, L.c, L.f | 2, cell),
      ];
      list.push(...one.filter(Boolean));
      continue;
    }
    const e = edge(X, Y, L.h, L.w, L.c, L.f, cell, L.g, L.room);
    if (e) list.push(e);
  }
  for (const L of small) {
    if (L.c > 5.5) continue;
    yield;
    [ox, oy] = centre(cell);
    const e = edge(
      Float32Array.from(L.x, (v) => v + ox),
      Float32Array.from(L.y, (v) => v + oy),
      null,
      L.w,
      L.c,
      L.f,
      cell,
      L.g,
      L.room,
    );
    if (e) list.push(e);
  }
  dirty();
}
export function dropCell(k) {
  const list = edges.get(k);
  if (!list) return;
  edges.delete(k);
  for (const e of list)
    for (const w of e.ways) {
      w.from.out.splice(w.from.out.indexOf(w), 1);
      w.to.in.splice(w.to.in.indexOf(w), 1);
      anew(w);
      w.dead = true;
      for (const n of [w.from, w.to])
        if (!n.out.length && !n.in.length) {
          const q = nodes.get(n.k);
          if (q) q.length > 1 ? q.splice(q.indexOf(n), 1) : nodes.delete(n.k);
        }
    }
  dirty();
}
let stale = true;
const dirty = () => (stale = true);
export let junctions = [];
// Junctions: nodes of the main network tied together by short links. Those with traffic from two axes get signals.
/** whatever next() has worked out about the ways on is no longer true: a street was closed or opened */
export const forget = () => {
  for (const l of edges.values()) for (const e of l) for (const w of e.ways) w.next = null;
};
export function link() {
  for (const _ of linking());
}
let tied = 0; // how often it has been begun
/** what linking() was at is dropped; relink() then does it all */
export const untie = () => ((stale = true), tied++);
/** the same a few streets at a time. All of it is worked out beside what holds until now and only then takes its place, street by street: lights
 * keep time by where they stand, so that a junction half old, half new is the same one unless streets have come to it. If streets come or go
 * meanwhile and are tied together at once, the older attempt gives up */
export function* linking() {
  if (!stale) return;
  stale = false;
  const mine = ++tied;
  let n = 0;
  const all = [];
  for (const l of edges.values()) for (const e of l) all.push(e);
  const up = new Map(),
    find = (n) => {
      let r = n;
      while (up.get(r) && up.get(r) !== r) r = up.get(r);
      return r;
    };
  for (const e of all) {
    if (!(++n & 255)) {
      yield;
      if (mine !== tied) return;
    }
    for (const w of e.ways) {
      const p = w.plan;
      p.sig = null;
      p.inner = false;
      p.grp = w.grp;
      p.stop = w.stop;
      p.ahead = w.ahead;
      p.zebra = [];
    }
    if (e.c > 4.5 || (e.over && Math.max(...e.over) > 2.5)) continue;
    for (const n of [e.a, e.b]) if (!up.has(n)) up.set(n, n);
    if (e.len < 30) up.set(find(e.a), find(e.b));
  }
  const groups = new Map();
  for (const n of up.keys()) {
    const r = find(n);
    groups.has(r) ? groups.get(r).push(n) : groups.set(r, [n]);
  }
  const found = [];
  for (const [, g] of groups) {
    if (!(++n & 127)) {
      yield;
      if (mine !== tied) return;
    }
    const inside = new Set(g),
      app = [];
    for (const n of g)
      for (const w of n.in)
        if (w.c < 4.5 && w.len > 24 && !(inside.has(w.from) && w.len < 30) && !(w.e.over?.[w.dir > 0 ? 1 : 0] > 2.5)) app.push(w);
    if (app.length < 2) continue;
    const main = app.reduce((a, b) => (b.c < a.c || (b.c === a.c && b.e.w > a.e.w) ? b : a)),
      side = app.filter((w) => Math.abs(Math.cos(w.a1 - main.a1)) < 0.72);
    if (!side.length || main.c > 3.5) continue;
    // slip roads and merges without a real crossing carry no lights
    const x = g.reduce((a, n) => a + n.x, 0) / g.length,
      y = g.reduce((a, n) => a + n.y, 0) / g.length,
      r = Math.abs(Math.sin(Math.round(x + O.x) * 12.9898 + Math.round(y - O.z) * 78.233) * 43758.5) % 1; // whole metres: the same from every frame
    const J = {
      x,
      y,
      cycle: 40 + r * 11, // shorter than in life, red for 35 seconds at most: nobody plays to wait
      off: r * 977,
      share: side.some((w) => w.c <= main.c) ? 0.5 : 0.62,
      app: [],
      hero: junctionAt(x, y),
    };
    for (const n of g) for (const w of n.in) if (w.len < 30 && inside.has(w.from)) w.plan.inner = true;
    for (const w of app) {
      const k = side.includes(w) ? 1 : 0;
      const p = w.plan;
      p.sig = J;
      p.grp = k;
      const cross = Math.max(
        4,
        ...w.to.out
          .concat(w.to.in)
          .filter((q) => Math.abs(Math.sin(q.a0 - w.a1)) > 0.6)
          .map((q) => q.e.w),
      );
      p.stop = Math.min(w.len * 0.45, cross * 0.5 + 6.5);
      p.ahead = 1.5;
      J.app.push(w);
      if (J.hero >= 0) continue;
      // people cross here two seconds after this approach has gone red
      const back = Math.max(1.5, p.stop - 3.9),
        z = {
          s: w.len - back,
          half: 1.6,
          when: (k ? J.cycle : J.cycle * J.share) - 1 - J.off,
          cycle: J.cycle,
          secs: 3 + (w.e.w + 5) / 1.15,
        };
      p.zebra.push(z);
      w.e.ways.find((q) => q !== w)?.plan.zebra.push({ ...z, s: back });
    }
    found.push(J);
  }
  if (hero && home())
    for (const _ of painted(all)) {
      yield;
      if (mine !== tied) return;
    }
  for (const J of found) for (const w of J.app) for (const q of w.e.ways) q.plan.zebra.sort((a, b) => a.s - b.s);
  yield;
  if (mine !== tied) return;
  for (const e of all) {
    if (!(++n & 255)) {
      yield;
      if (mine !== tied) return;
    }
    for (const w of e.ways) {
      const p = w.plan;
      w.sig = p.sig;
      w.grp = p.grp;
      w.inner = p.inner;
      w.stop = p.stop;
      w.ahead = p.ahead;
      w.zebra = p.zebra;
    }
  }
  junctions = found;
}
// where a point lies on a street: metres along it and to its left, or null when it is off either end
export function on(e, x, y) {
  let best = 1e9,
    r = null;
  for (let i = 1; i < e.X.length; i++) {
    const dx = e.X[i] - e.X[i - 1],
      dy = e.Y[i] - e.Y[i - 1],
      l = Math.hypot(dx, dy) || 1,
      t = ((x - e.X[i - 1]) * dx + (y - e.Y[i - 1]) * dy) / l,
      o = ((y - e.Y[i - 1]) * dx - (x - e.X[i - 1]) * dy) / l;
    if (t > (i > 1 ? 0 : -1) && t < l + (i < e.X.length - 1 ? 0 : 1) && Math.abs(o) < best) {
      best = Math.abs(o);
      r = { s: e.D[i - 1] + t, o, a: Math.atan2(dy, dx) };
    }
  }
  return r;
}
// the stop lines and crossings really painted in the hero district take the place of the reckoned ones
function* painted(all) {
  const Z = zebras(),
    L = stopLines();
  let n = 0;
  for (const e of all) {
    if (!(++n & 63)) yield;
    if (e.c > 4.5 || e.over?.[0] > 2.5) continue;
    const m = e.X.length >> 1,
      near = (q) => Math.hypot(q.x - e.X[m], q.y - e.Y[m]) < e.len + 12;
    for (const z of Z) {
      if (!near(z)) continue;
      const q = on(e, z.x, z.y);
      if (!q || Math.abs(q.o) > z.w / 2 + 2 || Math.abs(Math.cos(q.a - z.a)) < 0.85) continue;
      for (const w of e.ways) w.plan.zebra.push({ ...z, of: z, s: w.dir > 0 ? q.s : e.len - q.s });
    }
    for (const l of L) {
      if (!near(l)) continue;
      const q = on(e, l.x, l.y);
      if (!q || Math.abs(q.o) > 6) continue;
      for (const w of e.ways) {
        const s = w.dir > 0 ? q.s : e.len - q.s;
        if (Math.cos(q.a + (w.dir > 0 ? 0 : Math.PI) - l.a) > 0.85 && w.len - s < 70) w.plan.stop = w.len - s;
      }
    }
    for (const w of e.ways) {
      const p = w.plan;
      p.zebra.sort((a, b) => a.s - b.s);
      const z = p.zebra.find((q) => q.s > w.len - p.stop);
      if (z) p.ahead = Math.max(0, Math.min(3.4, z.s - z.half - 0.7 - (w.len - p.stop)));
    }
  }
}
// are people on this crossing, or is it one of a railway and shut
export const busyZebra = (z, t) => z.shut?.() ?? (((t - z.when) % z.cycle) + z.cycle) % z.cycle < (z.of || z).secs;
// 0 red, 1 amber, 2 green
export function light(w, t) {
  const J = w.sig;
  if (!J) return 2;
  if (J.hero >= 0) return hero.signalPhase(J.hero * 2 + axisOf(w.a1), t).state;
  const u = (t + J.off) % J.cycle,
    s = J.cycle * J.share,
    v = w.grp ? u - s : u,
    T = w.grp ? J.cycle - s : s;
  return v < 0 || v > T ? 0 : v < T - 6 ? 2 : v < T - 3 ? 1 : 0;
}
// Roads that part or come together at a sharp angle share the ground for a while, some for a hundred metres: [from its start, before its end],
// how far a lane of this way lies in one of another that begins or ends with it.
const Pa = [0, 0, 0, 0],
  Pb = [0, 0, 0, 0];
// (measured in a function of its own: one that holds another inside makes an object at every call, even if it goes back at once)
export const tight = (w) => w.tight || narrows(w);
function narrows(w) {
  const far = (end) => {
    let most = 0;
    for (const u of end ? w.to.in : w.from.out) {
      if (u.e === w.e || Math.cos(end ? u.a1 - w.a1 : u.a0 - w.a0) < 0.5) continue;
      for (let d = 1, miss = 0; d < 180 && d < w.len && d < u.len && miss < 2; d += 5) {
        let near = false;
        for (const a of w.lanes) {
          at(w, end ? w.len - d : d, a.o, Pa);
          for (const b of u.lanes) {
            at(u, end ? u.len - d : d, b.o, Pb);
            if (
              Math.hypot(Pa[0] - Pb[0], Pa[1] - Pb[1]) < (a.moto && b.moto ? 1 : a.moto || b.moto ? 1.6 : 2.4) &&
              Math.abs(Pa[2] - Pb[2]) < 2.5
            )
              near = true;
          }
        }
        near ? ((most = Math.max(most, d + 5)), (miss = 0)) : miss++;
      }
    }
    return most;
  };
  return (w.tight = [far(false), far(true)]);
}
// how long the light has been red, in seconds, or 0 when it is not
export function redFor(w, t) {
  const J = w.sig;
  if (!J || light(w, t)) return 0;
  if (J.hero >= 0) {
    const q = heldFrom(J.hero * 2 + axisOf(w.a1));
    return (((t - q.at) % q.cycle) + q.cycle) % q.cycle;
  }
  const u = (t + J.off) % J.cycle,
    s = J.cycle * J.share,
    end = w.grp ? J.cycle - 3 : s - 3;
  return (u - end + J.cycle) % J.cycle;
}
const P = [0, 0, 0, 0];
const Q = new Float64Array(4);
// point on a way p metres from its start, o metres to the left of the street's own direction: x, north, height, heading of travel
export function at(w, p, o, out = P) {
  Q[0] = p;
  Q[1] = o;
  onWay(w, Q);
  out[0] = Q[0];
  out[1] = Q[1];
  out[2] = Q[2];
  out[3] = Q[3];
  return out;
}
const SWING = 5;
/** The same with p and o in q[0] and q[1], and the answer in q (a Float64Array). A decimal handed to a function that the browser does not build into
 *  its caller becomes an object, two for every vehicle in every step */
export function onWay(w, q) {
  const e = w.e,
    D = e.D,
    s = w.dir > 0 ? q[0] : e.len - q[0];
  let o = q[1];
  let a = 0,
    b = D.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    D[m] <= s ? (a = m) : (b = m);
  }
  const l = D[b] - D[a] || 1,
    t = (s - D[a]) / l,
    tx = (e.X[b] - e.X[a]) / l,
    ty = (e.Y[b] - e.Y[a]) / l,
    c = t < 0 ? 0 : t > 1 ? 1 : t;
  if (e.free) {
    C[0] = s;
    C[1] = o;
    beside(e.free);
    o = C[1];
  }
  // Round a corner of its line the lanes beside it swing over some metres: a car would leap sideways there, by up to three of them
  let ux = tx,
    uy = ty;
  const far = l * 0.5 < SWING ? l * 0.5 : SWING,
    into = (c < 0.5 ? c : 1 - c) * l,
    n = c < 0.5 ? a - 1 : b + 1;
  if (into < far && n >= 0 && n < D.length) {
    const i = c < 0.5 ? n : b,
      m = D[i + 1] - D[i] || 1,
      k = 0.5 * (1 - into / far);
    ux += ((e.X[i + 1] - e.X[i]) / m - tx) * k;
    uy += ((e.Y[i + 1] - e.Y[i]) / m - ty) * k;
    const v = Math.sqrt(ux * ux + uy * uy);
    if (v > 0.05) ((ux /= v), (uy /= v));
    else ((ux = tx), (uy = ty)); // it turns right back
  }
  q[0] = e.X[a] + tx * t * l - uy * o;
  q[1] = e.Y[a] + ty * t * l + ux * o;
  q[2] = e.h ? e.h[a] + (e.h[b] - e.h[a]) * c : 0;
  q[3] = w.dir > 0 ? Math.atan2(uy, ux) : Math.atan2(-uy, -ux);
}
export { wrap };
