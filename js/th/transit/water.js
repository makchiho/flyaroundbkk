// Boats that run to a timetable: their ways over the water, where they lie at their piers, and which is where at any time.
// js/th/transit/data/water.json is written by pipeline/country/transit_water.py and transit_piers.mjs. No drawing here, runs in Node.
import { Course } from './course.js';
import { voyage, lookup } from './timetable.js';
import { below } from './course.js';
import { BOATS } from './boats.js';
import { HEAD, BERTH } from './berth.js';
import { dice } from '../../play/online/clock.js';
import { livery as L } from './kinds.js';
// model, metres of its turning circle, m/s, a boat every so many seconds, seconds at stops and at the ends, metres it keeps to the right of the drawn line, metres
// before the pier where it leaves that line, colours; alone: never two at a pier, so it lies at the middle of it
export const TRADES = {
  express: { model: 'express', round: 30, top: 8.2, every: 600, dwell: 26, stay: 160, right: 9, turn: 95, colours: [L.coral, L.coral, L.yellow, L.sky], th: 'เรือด่วน', en: 'Express boat' }, // prettier-ignore
  cross: { model: 'cross', round: 13, top: 3.1, every: 270, dwell: 60, stay: 80, right: 9, turn: 90, colours: [L.jade, L.sky, L.green], th: 'เรือข้ามฟาก', en: 'Ferry' }, // prettier-ignore
  tour: { model: 'cross', alone: true, round: 13, top: 4.7, every: 640, dwell: 50, stay: 90, right: 7, turn: 60, colours: [L.jade, L.coral, L.sky], th: 'เรือชมเมือง', en: 'River tour' }, // prettier-ignore
  car: { model: 'car', round: 85, top: 6.4, every: 1500, dwell: 300, stay: 560, right: 60, turn: 420, colours: [L.sky, L.jade, L.steel], th: 'เรือเฟอร์รี่', en: 'Car ferry' }, // prettier-ignore
  ferry: { model: 'ferry', round: 65, top: 11, every: 3000, dwell: 300, stay: 600, right: 50, turn: 260, colours: [L.sky, L.steel, L.coral], th: 'เรือโดยสาร', en: 'Passenger ship' }, // prettier-ignore
  fast: { model: 'ferry', round: 75, top: 14, every: 3600, dwell: 300, stay: 700, right: 60, turn: 300, colours: [L.purple, L.night], th: 'เรือเร็วโดยสาร', en: 'Fast ferry' }, // prettier-ignore
  tail: { model: 'tail', alone: true, round: 18, top: 9, every: 1500, dwell: 120, stay: 300, right: 10, turn: 70, colours: [L.sky, L.jade, L.coral], th: 'เรือหางยาว', en: 'Long-tail boat' }, // prettier-ignore
  speed: { model: 'speed', round: 26, top: 15.5, every: 1800, dwell: 200, stay: 420, right: 30, turn: 140, colours: [L.coral, L.sky, L.yellow, L.jade], th: 'สปีดโบ๊ท', en: 'Speedboat' }, // prettier-ignore
  raft: { model: 'raft', alone: true, round: 8, top: 1.6, every: 600, dwell: 60, stay: 70, right: 0, turn: 24, step: 9, colours: [L.jade], th: 'แพไม้ไผ่', en: 'Bamboo raft' }, // prettier-ignore
};
export { HEAD, BERTH };
export const RAMP = 6.4; // the bow ramp of a car ferry
const num = (id) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
const TAU = 2 * Math.PI,
  mod = (a) => ((a % TAU) + TAU) % TAU;
// The shortest way from one place and heading to another for something that turns with radius r: an arc, a straight line or a third arc,
// and an arc (Dubins). land(E, N): places to keep off. -> points between the two, without the ends
export function steer(a, b, r, land = () => false) {
  const dx = (b[0] - a[0]) / r,
    dy = (b[1] - a[1]) / r,
    d = Math.hypot(dx, dy),
    w = Math.atan2(dy, dx),
    A = mod(a[2] - w),
    B = mod(b[2] - w),
    sa = Math.sin(A),
    ca = Math.cos(A),
    sb = Math.sin(B),
    cb = Math.cos(B),
    c = Math.cos(A - B),
    ways = [];
  const add = (word, t, p, q) => t === t && p === p && q === q && ways.push([word, mod(t), p, mod(q)]);
  let p = 2 + d * d - 2 * c + 2 * d * (sa - sb),
    t = Math.atan2(cb - ca, d + sa - sb);
  if (p >= 0) add([1, 0, 1], t - A, Math.sqrt(p), B - t);
  p = 2 + d * d - 2 * c + 2 * d * (sb - sa);
  t = Math.atan2(ca - cb, d - sa + sb);
  if (p >= 0) add([-1, 0, -1], A - t, Math.sqrt(p), t - B);
  p = d * d - 2 + 2 * c + 2 * d * (sa + sb);
  if (p >= 0) {
    p = Math.sqrt(p);
    t = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
    add([1, 0, -1], t - A, p, t - B);
  }
  p = d * d - 2 + 2 * c - 2 * d * (sa + sb);
  if (p >= 0) {
    p = Math.sqrt(p);
    t = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
    add([-1, 0, 1], A - t, p, B - t);
  }
  p = (6 - d * d + 2 * c + 2 * d * (sa - sb)) / 8;
  if (Math.abs(p) <= 1) {
    p = TAU - Math.acos(p);
    t = A - Math.atan2(ca - cb, d - sa + sb) + p / 2;
    add([-1, 1, -1], t, p, A - B - t + p);
  }
  p = (6 - d * d + 2 * c + 2 * d * (sb - sa)) / 8;
  if (Math.abs(p) <= 1) {
    p = TAU - Math.acos(p);
    t = -A + Math.atan2(-ca + cb, d + sa - sb) + p / 2;
    add([1, -1, 1], t, p, mod(B) - A - t + p);
  }
  let best = null,
    least = 1e9;
  for (const [word, ...len] of ways) {
    const out = [];
    let [x, y, h] = a,
      bad = 0;
    word.forEach((k, i) => {
      const l = len[i] * r,
        n = Math.max(1, Math.ceil(l / Math.max(4, r * 0.16)));
      for (let m = 0; m < n; m++) {
        const g = l / n;
        x += Math.cos(h + (k * g) / r / 2) * g;
        y += Math.sin(h + (k * g) / r / 2) * g;
        h += (k * g) / r;
        out.push([x, y]);
        if (land(x, y)) bad++;
      }
    });
    if (Math.hypot(x - b[0], y - b[1]) > r * 0.2) continue; // a word that does not apply
    out.pop();
    const cost = (len[0] + len[1] + len[2]) * r + bad * r * 8;
    if (cost < least) [least, best] = [cost, out];
  }
  // points nearly on top of each other would make a kink
  const out = (best || []).filter(
    (q, i, L) => Math.hypot(q[0] - b[0], q[1] - b[1]) > 2 && (!i || Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) > 1),
  );
  out.cost = least;
  return out;
}
// By hand: `land`: height above the sea of the street that ends at a pier, where it lies higher than the land under it; `berths`: how far along a pier the boat lies, where a jetty is in its way; `narrow`: [E, N, metres round it, way, how far
// to the right of the line there]
const HANDS = {
  ayutthaya: { land: { 3: 5.5 } },
  'ayutthaya-round': { narrow: [[4050, 68985, 40, 1, 0]] },
  thewet: { berths: { 0: -0.35 } },
  express: {
    narrow: [
      [-2468, 4743, 130, -1, -3],
      [-2468, 4743, 190, 1, 18],
    ],
  },
};
// Where the drawn line runs out to some place and back the same way, though our boats do not call there, they leave that out. Takes the knots out
// of E, N -> [[metres after which it is shorter, by how much], ...]
function spurs(E, N, stops) {
  const cut = [],
    far = (i, j) => Math.hypot(E[i] - E[j], N[i] - N[j]);
  let s = 0;
  for (let i = 1; i + 1 < E.length; i++) {
    s += far(i - 1, i);
    const back =
      ((E[i] - E[i - 1]) * (E[i + 1] - E[i]) + (N[i] - N[i - 1]) * (N[i + 1] - N[i])) / (far(i - 1, i) * far(i, i + 1) || 1);
    if (back > -0.85) continue;
    let a = i - 1,
      b = i + 1,
      gone = far(i - 1, i) + far(i, i + 1);
    // both ways together, as long as they lie side by side
    while (a > 0 && b + 1 < E.length) {
      const da = far(a - 1, b),
        db = far(a, b + 1);
      if (Math.min(da, db) > 90 + 0.5 * Math.min(far(a - 1, a), far(b, b + 1))) break;
      if (da < db) ((gone += far(a - 1, a)), a--);
      else ((gone += far(b, b + 1)), b++);
    }
    let from = 0;
    for (let k = 1; k <= a; k++) from += far(k - 1, k);
    if (
      gone < 200 ||
      stops.some((q) => q[0] - cut.reduce((n, c) => n + (q[0] > c[0] ? c[1] : 0), 0) > from + 1 && q[0] < from + gone - 1)
    )
      continue;
    cut.push([from, gone - far(a, b)]);
    E.splice(a + 1, b - a - 1);
    N.splice(a + 1, b - a - 1);
    s = from;
    i = 0; // what lay beyond may turn back as well
    s = 0;
  }
  return cut;
}
// Beside a sharp corner of the drawn line the way would run back on itself: such points go, and corners tighter than the boat can turn are
// pulled in. L: [{ E, N, d: the way the drawn line goes there }] -> [[E, N], ...]
function rounded(L, r) {
  const out = [];
  for (const q of L) {
    const o = out[out.length - 1];
    if (
      o &&
      (q.E - o[0]) * q.d[0] + (q.N - o[1]) * q.d[1] < 0.35 * Math.hypot(q.E - o[0], q.N - o[1]) + 1 &&
      q !== L[L.length - 1]
    )
      continue;
    out.push([q.E, q.N]);
  }
  for (let turn = 0, busy = true; busy && turn < 200; turn++) {
    busy = false;
    for (let i = 1; i + 1 < out.length; i++) {
      const [p, q, n] = [out[i - 1], out[i], out[i + 1]],
        a = Math.atan2(q[1] - p[1], q[0] - p[0]),
        b = Math.atan2(n[1] - q[1], n[0] - q[0]),
        l = Math.min(Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(n[0] - q[0], n[1] - q[1]));
      if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) < l / r / 1.6) continue;
      busy = true;
      out[i] = [q[0] * 0.6 + (p[0] + n[0]) * 0.2, q[1] * 0.6 + (p[1] + n[1]) * 0.2];
    }
  }
  return out;
}
const smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
/** the pier of a route at which a boat lying still at E, N is, or null (the express lies 16.7 m from the middle of its pier) */
export function moored(stations, E, N) {
  let best = null,
    d = 20;
  for (const q of stations) {
    const e = Math.hypot(q.E - E, q.N - N);
    if (e < d) ((best = q), (d = e));
  }
  return best;
}
export class Voyage {
  // made: what pack() gave in the worker, so that the page need not work it out again
  constructor(d, made = null) {
    Object.assign(this, { id: d.id, th: d.th, en: d.en, kind: d.kind });
    this.trade = TRADES[d.kind];
    if (d.stay || d.trade) this.trade = { ...this.trade, ...d.trade, stay: d.stay ?? this.trade.stay }; // a line with manners of its own
    this.boat = BOATS[this.trade.model];
    this.water = true;
    const E = [d.x[0] / 10],
      N = [d.y[0] / 10];
    for (let i = 1; i < d.x.length; i++) {
      E.push(E[i - 1] + d.x[i] / 10);
      N.push(N[i - 1] + d.y[i] / 10);
    }
    const cut = made ? [] : spurs(E, N, d.stops);
    this.base = Course.fromKnots(E, N);
    const p = [0, 0, 0, 0, 0],
      last = d.stops.length - 1;
    this.stations = d.stops.map(([s, th, en, x, y, out, jetty, own, berth, hold], i) => {
      for (const [from, less] of cut) if (s > from) s -= less;
      this.base.at(s, p);
      // not surveyed yet: the line ends where the map says, and the pier is thought beyond it
      const q = {
        s0: s,
        th,
        en,
        i,
        line: this,
        own: own ?? 1,
        berth: HANDS[d.id]?.berths?.[i] ?? berth ?? 0,
        hold: hold ?? 0,
        land: HANDS[d.id]?.land?.[i],
        jetty: jetty ?? 30,
        guess: x === undefined,
      };
      const to = i === last ? 1 : -1;
      q.out = out ?? Math.atan2(-p[3] * to, -p[2] * to);
      q.E0 = x ?? p[0] - Math.cos(q.out) * (q.jetty + 8);
      q.N0 = y ?? p[1] - Math.sin(q.out) * (q.jetty + 8);
      return q;
    });
    // which way the bow points at the pier: along the bank. Boats that only cross lie the same way on both sides, others so that it is easy to leave
    const S = this.stations,
      along = (q) => [-Math.sin(q.out), Math.cos(q.out)];
    let first = null;
    S.forEach((q, i) => {
      const [x, y] = along(q),
        a = S[Math.max(0, i - 1)],
        b = S[Math.min(last, i + 1)];
      let dx = b.E0 - a.E0,
        dy = b.N0 - a.N0;
      if (d.kind === 'cross') first ? ([dx, dy] = first) : (first = [x, y]) && ([dx, dy] = first);
      const k = x * dx + y * dy < 0 ? -1 : 1;
      q.t = [x * k, y * k];
      // the middle of the boat lies here, further along where other routes have the first places
      const o = q.jetty + (d.kind === 'car' ? this.boat.half + RAMP : HEAD + (q.own ? 0 : 0.6) + this.boat.side + 0.35);
      q.E = q.E0 + Math.cos(q.out) * o - Math.sin(q.out) * q.berth * BERTH;
      q.N = q.N0 + Math.sin(q.out) * o + Math.cos(q.out) * q.berth * BERTH;
    });
    if (made) {
      for (const k of ['up', 'down']) {
        const { E, N, s, at, table } = made[k],
          Q = k === 'up' ? S : [...S].reverse();
        this[k] = { course: new Course(E, N, s), at, table, stops: Q };
      }
    } else {
      this.up = this.way(1);
      this.down = this.way(-1);
    }
    for (const w of made ? [] : [this.up, this.down]) {
      const Q = w === this.up ? S : [...S].reverse();
      w.table = voyage(w.course, Q.map((q, i) => ({ s: w.at[i], station: q, dwell: i && i < last ? this.trade.dwell + (w === this.up ? q.hold : 0) : this.trade.stay })), { top: this.trade.top, side: 0.3, step: this.base.len > 25000 ? 40 : 12 }); // prettier-ignore
      w.stops = Q;
    }
    // as many boats as it takes to leave every so often, each going to and fro for ever
    // whole seconds where routes keep step with each other: the odd tenth is spent at the pier
    this.round = d.round ?? this.up.table.total + this.down.table.total;
    this.boats = d.boats ?? Math.max(1, Math.round(this.round / this.trade.every));
    this.phase = d.phase ?? (Math.abs(num(d.id)) % 997) * 1.7;
    this.len = this.up.course.len;
    const X = [...this.up.course.E, ...S.map((q) => q.E0)],
      Y = [...this.up.course.N, ...S.map((q) => q.N0)];
    this.box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
  }
  pack() {
    const one = ({ course: c, at, table: { S, V, T, total } }) => ({ E: c.E, N: c.N, s: c.s, at, table: { S, V, T, total } });
    return { up: one(this.up), down: one(this.down) };
  }
  // direction it comes in with, and direction it leaves with, at a stop
  lie(q, way) {
    if (this.kind === 'car') {
      const c = Math.cos(q.out),
        s = Math.sin(q.out);
      return [
        [-c, -s],
        [c, s],
      ]; // bow to the land, and out again backwards
    }
    // (a raft has no room to turn: it goes down bow first and comes back stern first)
    const through = (q.i > 0 && q.i < this.stations.length - 1) || this.kind === 'raft',
      k = through ? way : 1,
      t = [q.t[0] * k, q.t[1] * k];
    return [t, t];
  }
  // The course in one direction: the drawn line, a little to the right of it, with a curve in to every pier and out again.
  // -> { course, at: metres at each stop, in the order they are reached }
  way(way) {
    const B = this.base,
      { right, turn, round } = this.trade,
      step = this.trade.step ?? (B.len > 25000 ? 160 : Math.min(40, B.len / 8)),
      S = way > 0 ? this.stations : [...this.stations].reverse(),
      E = [],
      N = [],
      mark = [],
      p = [0, 0, 0, 0, 0],
      on = (s) => {
        B.at(s, p);
        let o = right;
        for (const [E1, N1, r, w, off] of HANDS[this.id]?.narrow || [])
          if (w === way) o += (off - right) * smooth(1.5 - Math.hypot(p[0] - E1, p[1] - N1) / r);
        return { E: p[0] + p[3] * o * way, N: p[1] - p[2] * o * way, d: [p[2] * way, p[3] * way] };
      };
    const spot = (q) => {
      // two boats of a line may lie at a pier at once, stern to stern
      const through = q.i > 0 && q.i < this.stations.length - 1,
        // where the line ends the boat has the pier to itself, but the stern, where one gets on, must lie at it and not beyond
        o = this.trade.alone || this.kind === 'car' ? 0 : through ? this.boat.half + 1.3 : Math.max(0, -this.boat.door[0] - 3.8),
        [t] = this.lie(q, way);
      return { E: q.E + t[0] * o, N: q.N + t[1] * o };
    };
    // from the pier q to the line, or from the line to the pier: leaves the line further off where it would have to run in a circle otherwise.
    // -> [points, metres from the pier along the line]
    const swing = (q, leg, sign, coming) => {
      const c = spot(q),
        u = this.lie(q, way)[coming ? 0 : 1],
        land = (e, n) => (e - q.E) * Math.cos(q.out) + (n - q.N) * Math.sin(q.out) < -5 && Math.hypot(e - q.E, n - q.N) < 75;
      let best = null;
      for (let f = 1; f < 3.2; f += 0.35) {
        const r = Math.min(turn * f, leg * 0.42),
          l = on(q.s0 + sign * r),
          a = [c.E, c.N, Math.atan2(u[1], u[0])],
          b = [l.E, l.N, Math.atan2(l.d[1], l.d[0])],
          L = coming ? steer(b, a, round, land) : steer(a, b, round, land),
          cost = L.cost - Math.hypot(l.E - c.E, l.N - c.N) + r * 0.1;
        if (!best || cost < best[2]) best = [L, r, cost];
        // on the river of Bangkok the first is the one that was measured against the banks and the other boats
        if (r === leg * 0.42 || this.kind === 'express' || this.kind === 'cross') break;
      }
      return best;
    };
    S.forEach((q, k) => {
      const c = spot(q);
      mark.push(E.length);
      E.push(c.E);
      N.push(c.N);
      if (k === S.length - 1) return;
      const n = S[k + 1],
        leg = Math.abs(n.s0 - q.s0),
        [out, r0] = swing(q, leg, way, false),
        [into, r1] = swing(n, leg, -way, true),
        a = q.s0 + way * r0,
        b = n.s0 - way * r1,
        m = Math.max(1, Math.round(Math.abs(b - a) / step));
      for (const [e, o] of out) (E.push(e), N.push(o));
      const mid = [];
      for (let i = 0; i <= m; i++) mid.push(on(a + ((b - a) * i) / m));
      for (const [e, o] of rounded(mid, round)) (E.push(e), N.push(o));
      for (const [e, o] of into) (E.push(e), N.push(o));
    });
    const course = Course.fromKnots(E, N);
    return { course, at: mark.map((i) => course.s[i]) };
  }
  // seconds since boat `no` last left the first pier
  since(no, t) {
    const x = (t - this.phase - (no * this.round) / this.boats) % this.round;
    return x < 0 ? x + this.round : x;
  }
  // f(no, way, kind, s, v, a) for every boat at clock time t. s: metres of the way it is on, always growing; way 1 out, -1 back
  each(t, f) {
    for (let no = 0; no < this.boats; no++) {
      const [way, s, v, a] = this.where(no, t);
      f(no, way, this.kind, s, v, a);
    }
  }
  where(no, t, out = [1, 0, 0, 0]) {
    const x = this.since(no, t),
      T = this.up.table.total,
      way = x < T ? 1 : -1;
    lookup(way > 0 ? this.up.table : this.down.table, way > 0 ? x : x - T, got);
    out[0] = way;
    for (let i = 0; i < 3; i++) out[i + 1] = got[i];
    return out;
  }
  // seconds after leaving the first pier at which a boat is at each stop: [{ station, way, come, go }], in the order of a round
  get calls() {
    if (this.called) return this.called;
    const L = (this.called = []);
    for (const [way, w] of [
      [1, this.up],
      [-1, this.down],
    ])
      // prettier-ignore
      w.stops.forEach((q, i) => {
        const T = w.table,
          t0 = way > 0 ? 0 : this.up.table.total,
          a = below(T.S, w.at[i] - 0.5) + (i ? 1 : 0);
        let b = a;
        while (b + 1 < T.S.length && T.S[b + 1] < w.at[i] + 0.5) b++;
        L.push({ station: q, way, come: t0 + T.T[a], go: t0 + T.T[b], first: i === 0, last: i === w.stops.length - 1 });
      });
    return L;
  }
  departures(station, t, count = 6) {
    const out = [];
    for (const c of this.calls) {
      if (c.station !== station || c.last) continue;
      for (let no = 0; no < this.boats; no++) {
        const wait = (c.go - this.since(no, t) + this.round) % this.round;
        for (const k of [0, 1]) out.push({ no, way: c.way, kind: this.kind, in: wait + k * this.round, at: t + wait + k * this.round, line: this, train: this.train(no, c.way) }); // prettier-ignore
      }
    }
    return out.sort((a, b) => a.in - b.in).slice(0, count);
  }
  // those that come in there next: in = seconds until it lies at the pier
  arrivals(station, t, count = 6) {
    const out = [];
    for (const c of this.calls) {
      if (c.station !== station || c.first) continue;
      for (let no = 0; no < this.boats; no++) out.push({ no, way: c.way, in: (c.come - this.since(no, t) + this.round) % this.round, line: this }); // prettier-ignore
    }
    return out.sort((a, b) => a.in - b.in).slice(0, count);
  }
  // the stops still ahead of a boat, to the end of its way: [{ station, in }]
  ahead(no, way, t) {
    const x = this.since(no, t);
    return this.calls.filter((c) => c.way === way && c.come > x).map((c) => ({ station: c.station, in: c.come - x }));
  }
  train(no, way) {
    const S = this.stations;
    return { id: `${this.id}:${no}:${way}`, kind: this.kind, to: way > 0 ? S[S.length - 1] : S[0] };
  }
  // the boat itself: the same one going out and coming back
  look(no) {
    const C = this.trade.colours;
    return { livery: C[Math.floor(dice(num(this.id), no, 1) * C.length)], seed: dice(num(this.id), no, 2) };
  }
  // out: { E, N, a: direction of the bow (east to north), astern: it goes backwards }
  place(way, s, out = {}) {
    const W = way > 0 ? this.up : this.down;
    W.course.at(s, P);
    out.E = P[0];
    out.N = P[1];
    out.a = Math.atan2(P[3], P[2]);
    out.astern = this.kind === 'raft' && way < 0;
    if (out.astern) out.a += Math.PI;
    if (this.kind === 'car') {
      // out from the ramp backwards, then she swings round
      const r = this.trade.turn;
      if (s < r * 0.8) {
        out.astern = s < r * 0.45;
        out.a += Math.PI * (1 - smooth((s - r * 0.25) / (r * 0.55)));
      }
    }
    return out;
  }
}
const P = [0, 0, 0, 0, 0],
  got = [0, 0, 0];
export async function readWater(read) {
  const { routes } = JSON.parse(new TextDecoder().decode(await read('water.json')));
  return routes.map((r) => new Voyage(r));
}
/** metres of water between two boats, each { v, E, N, a }: seen as capsules */
export function clear(a, b) {
  const l = a.v.boat.half - a.v.boat.side,
    m = b.v.boat.half - b.v.boat.side;
  let d = 1e9;
  for (let x = -1; x <= 1; x += 0.25)
    for (let y = -1; y <= 1; y += 0.25)
      d = Math.min(d, Math.hypot(a.E + Math.cos(a.a) * x * l - b.E - Math.cos(b.a) * y * m, a.N + Math.sin(a.a) * x * l - b.N - Math.sin(b.a) * y * m)); // prettier-ignore
  return d - a.v.boat.side - b.v.boat.side;
}
