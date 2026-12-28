// When is each train where: a pure function of the shared clock, so that all players see the same trains without a word between them.
//
// Every line runs in turns of H seconds: one train each way every turn. Most of the country has a single track, on which trains can only
// meet where there are two. A timetable that is its own mirror image in time makes that work by itself: going up at time t(s), coming
// back at time -t(s), two trains meet every half turn. So the stations where they meet are chosen so that every half turn finds one,
// speed and stops are stretched to fit, and nobody ever comes face to face with another train.
//
// One pass over the line gives, for each kind of service, a table of places, speeds and times; between two entries the acceleration is
// constant, so trains start, run and stop without a jerk. Pure sums, runs in Node.
import { below } from './course.js';
const STEP = 50; // metres between two entries of the table
const SOFT = 0.32; // m/s2, the same for braking, or time would not mirror
export const LOOP = 460; // metres of second track where trains meet

// how fast the line allows: curves, and the ends of the line
export function limits(course, top, side = 0.62, slow = null, least = 5, step = STEP) {
  const n = Math.ceil(course.len / step) + 1,
    v = new Float32Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.min(top, Math.max(least, Math.sqrt(side * Math.abs(course.bend(i * step, step / 2)))));
  if (slow)
    for (const [a, b, m] of slow) for (let i = Math.floor(a / step); i <= b / step && i < n; i++) v[i] = Math.min(v[i], m);
  v.step = step;
  return v;
}
// one run from a standstill at a to a standstill at b, no faster than lim * f and top: entries [s, v, seconds since a]
function run(lim, a, b, f, top) {
  const PULL = lim.pull ?? SOFT;
  const step = lim.step,
    s = [a],
    i0 = Math.floor(a / step) + 1;
  for (let i = i0; i * step < b - 1; i++) if (i * step > a + 1) s.push(i * step);
  s.push(b);
  const n = s.length,
    v = new Float64Array(n),
    t = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const cap = Math.min(top, lim[Math.max(0, Math.min(lim.length - 1, Math.round(s[i] / step)))]) * f;
    v[i] = Math.min(cap, Math.sqrt(v[i - 1] ** 2 + 2 * PULL * (s[i] - s[i - 1])));
  }
  for (let i = n - 2; i > 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * PULL * (s[i + 1] - s[i])));
  if (n === 2) {
    // very short: speed up half way
    const m = (a + b) / 2,
      q = Math.min(top * f, Math.sqrt(PULL * (b - a)));
    return { s: [a, m, b], v: [0, q, 0], t: [0, (2 * (m - a)) / q, (2 * (b - a)) / q] };
  }
  for (let i = 1; i < n; i++) t[i] = t[i - 1] + (2 * (s[i] - s[i - 1])) / Math.max(0.1, v[i] + v[i - 1]);
  return { s, v, t };
}
// stops: [{ s, dwell, meet }] with meet: how many half turns after the start of the line it is reached, null for stops in between
function table(lim, stops, half, top) {
  const S = [],
    V = [],
    T = [];
  const put = (s, v, t) => (S.push(s), V.push(v), T.push(t));
  let i = 0;
  put(stops[0].s, 0, -stops[0].dwell / 2);
  while (i < stops.length - 1) {
    let j = i + 1;
    while (j < stops.length - 1 && stops[j].meet === null) j++;
    // from one meeting to the next: as slow as the time allows, but never crawling; the rest is spent standing
    const a = stops[i],
      b = stops[j],
      t0 = a.meet * half,
      t1 = b.meet * half,
      between = stops.slice(i + 1, j).reduce((n, q) => n + q.dwell, 0),
      least = a.dwell / 2 + b.dwell / 2;
    const make = (f) => {
      const R = [];
      for (let k = i; k < j; k++) R.push(run(lim, stops[k].s, stops[k + 1].s, f, top));
      return R;
    };
    const took = (R) => R.reduce((n, q) => n + q.t[q.t.length - 1], 0);
    let lo = 0.82,
      hi = 1,
      R = make(1);
    const room = t1 - t0 - between - least;
    if (took(R) < room) {
      let slow = make(lo);
      if (took(slow) > room) {
        for (let k = 0; k < 9; k++) {
          const m = (lo + hi) / 2;
          slow = make(m);
          took(slow) > room ? (lo = m) : (hi = m);
        }
        slow = make(hi);
      }
      R = slow;
    }
    // what is left over goes to both ends
    const spare = Math.max(0, t1 - t0 - between - took(R)),
      share = a.dwell + b.dwell || 1;
    let t = t0 + (spare * a.dwell) / share;
    put(a.s, 0, t);
    R.forEach((r, k) => {
      for (let q = 1; q < r.s.length; q++) put(r.s[q], r.v[q], t + r.t[q]);
      t += r.t[r.t.length - 1];
      if (k < R.length - 1) put(r.s[r.s.length - 1], 0, (t += stops[i + 1 + k].dwell));
    });
    i = j;
  }
  const end = stops[stops.length - 1];
  put(end.s, 0, end.meet * half + end.dwell / 2);
  return { S: Float64Array.from(S), V: Float32Array.from(V), T: Float64Array.from(T) };
}
/**
 * rules: { H seconds of a turn, free: two tracks all the way (H is then only about right), pull and side: metres a second a second it may speed up and lean out, top m/s, dwell, ends: seconds a train stands at the ends, phase, from and to: metres left out at either end,
 *          slow: [[from, to, m/s]], single: one track at the far end, where a train goes back as it came,
 *          never: [[from, to]] where there is no room for a passing loop,
 *          tail: the line begins behind its first station, where trains turn,
 *          kinds: [{ id, top, serves(station) }], order: which kind each turn has, over and over; -1: that turn belongs to another line }
 * stations: [{ s, rank, ... }] ordered along the line.
 * -> { H, tables: [one for each kind], meets: [{ s, station }], phase }
 */
export function plan(course, stations, rules) {
  let half = rules.H / 2;
  const lim = limits(course, rules.top, rules.side, rules.slow),
    ends = rules.ends ?? 200,
    dwell = (q) => (rules.free ? rules.dwell : q.rank <= 1 ? rules.dwell * 1.8 : rules.dwell * 0.8);
  lim.pull = rules.pull;
  const start = rules.from ?? 0,
    finish = course.len - (rules.to ?? 0),
    L = stations.filter((q) => q.s > start + (rules.tail ? 1 : 700) && q.s < finish - 700),
    first = rules.tail ? null : stations.findLast((q) => Math.abs(q.s - start) <= 700),
    last = stations.findLast((q) => Math.abs(q.s - finish) <= 700);
  // the timetable is laid out for the train with the most stops
  const calls = (k) => L.filter(k.serves).length,
    slowest = rules.kinds.reduce((a, b) => ((calls(b) - calls(a) || a.top - b.top) > 0 ? b : a));
  const meets = [{ s: start, n: 0, station: first, end: true }];
  // the furthest place that the slowest train reaches in half a turn, with all its stops
  let n = 0,
    here = meets[0].s;
  const time = (a, b) => {
    let t = 0,
      p = a;
    for (const q of L)
      if (q.s > a + 1 && q.s < b - 1 && slowest.serves(q)) {
        t += run(lim, p, q.s, 1, slowest.top).t.at(-1) + dwell(q);
        p = q.s;
      }
    return t + run(lim, p, b, 1, slowest.top).t.at(-1);
  };
  const spare = rules.dwell,
    ROOM = LOOP / 2 + 80, // with the points at its ends
    full = (x) => rules.never?.find(([a, b]) => x + ROOM > a && x - ROOM < b);
  // two tracks all the way: no need to meet anywhere in particular
  if (rules.free) {
    // in such a beat that the train that comes to either end is the one that leaves it next
    const all = time(start, finish) + ends;
    n = Math.max(1, Math.round(all / half));
    half = all / n;
    meets.push({ s: finish, n, station: last, end: true });
    here = finish;
  }
  for (let guard = 0; here < finish && guard < 4000; guard++) {
    const standing = here === meets[0].s ? ends / 2 : spare / 2;
    if (time(here, finish) + standing + ends / 2 <= half) {
      meets.push({ s: finish, n: ++n, station: last, end: true });
      break;
    }
    let best = null;
    for (const q of L) {
      if (q.s < here + 900 || q.s > finish - 900 || q.rank > 4 || full(q.s)) continue;
      if (time(here, q.s) + standing + spare / 2 > half) break;
      best = q;
    }
    if (best) meets.push({ s: best.s, n: ++n, station: best });
    else {
      // no station in reach: a passing place out in the country, as far as one gets
      let lo = here + 200,
        hi = Math.min(finish - 900, here + half * rules.top);
      for (let k = 0; k < 14; k++) {
        const m = (lo + hi) / 2;
        time(here, m) + standing + spare / 2 > half ? (hi = m) : (lo = m);
      }
      let at = Math.round(lo / 10) * 10;
      if (full(at)) at = Math.floor((full(at)[0] - ROOM) / 10) * 10;
      if (at < here + 600) {
        // the last bit is short, but not short enough for a long stay at the end
        const stay = 2 * (half - time(here, finish) - standing);
        meets.push({ s: finish, n: ++n, station: last, end: true, dwell: Math.max(20, stay) });
        break;
      }
      meets.push({ s: at, n: ++n, station: null });
    }
    here = meets[meets.length - 1].s;
  }
  const tables = rules.kinds.map((k) => {
    const stops = meets.map((m) => ({ s: m.s, meet: m.n, dwell: m.dwell ?? (m.end ? ends : spare), station: m.station }));
    for (const q of L)
      if (k.serves(q) && !meets.some((m) => Math.abs(m.s - q.s) < 5) && q.s < finish)
        stops.push({ s: q.s, meet: null, dwell: dwell(q), station: q });
    stops.sort((a, b) => a.s - b.s);
    const T = table(lim, stops, half, k.top);
    // the train that came becomes the one that leaves, half way through its stay
    if (rules.single || rules.free) T.T[T.T.length - 1] = meets[meets.length - 1].n * half;
    if (rules.free) T.T[0] = 0;
    return { ...T, stops, id: k.id };
  });
  return {
    H: half * 2,
    tables,
    meets,
    phase: rules.phase || 0,
    order: rules.order || rules.kinds.map((_, i) => i),
    total: n * half,
    back: rules.single || rules.free ? n : 0, // turns from setting out to setting out again
  };
}
/**
 * The timetable of a train that runs on the rails of others and has to fit in between them: for each kind its stops from end to end,
 * [{ s, meet, dwell, station }], meet: at how many half turns it is there, null for stops in between. At the last one it turns and goes back as it came.
 */
export function given(course, kinds, lists, rules) {
  const half = rules.H / 2,
    lim = limits(course, rules.top, rules.side, rules.slow);
  const tables = kinds.map((k, i) => {
    const stops = lists[i],
      T = table(lim, stops, half, k.top);
    T.T[T.T.length - 1] = stops.at(-1).meet * half;
    return { ...T, stops, id: k.id };
  });
  const meets = lists[0]
    .filter((q) => q.meet !== null)
    .map((q) => ({ s: q.s, n: q.meet, station: q.station, end: q.meet === 0 }));
  return { H: rules.H, tables, meets, phase: rules.phase, order: rules.order, total: rules.back * half, back: rules.back };
}
// A voyage from the first of these stops to the last: [{ s, dwell, station }], ends included -> a table that starts at 0 and lasts `total`
export function voyage(course, stops, rules) {
  const lim = limits(course, rules.top, rules.side, null, 1.6, rules.step),
    last = stops.length - 1;
  let total = 0;
  for (let i = 0; i < last; i++)
    total += stops[i].dwell / 2 + run(lim, stops[i].s, stops[i + 1].s, 1, rules.top).t.at(-1) + stops[i + 1].dwell / 2;
  const T = table(lim, stops.map((q, i) => ({ ...q, meet: i === 0 ? 0 : i === last ? 1 : null })), total, rules.top); // prettier-ignore
  T.T[0] = 0;
  T.T[T.T.length - 1] = total;
  return { ...T, total };
}
const mod = (a, n) => ((a % n) + n) % n;
// where in a table is time t: [s, v, metres a second a second]
export function lookup(T, t, out = [0, 0, 0]) {
  const { S, V, T: X } = T,
    n = S.length;
  if (t <= X[0]) return ((out[0] = S[0]), (out[1] = out[2] = 0), out);
  if (t >= X[n - 1]) return ((out[0] = S[n - 1]), (out[1] = out[2] = 0), out);
  const i = below(X, t),
    d = X[i + 1] - X[i],
    q = t - X[i],
    a = d > 1e-6 ? (V[i + 1] - V[i]) / d : 0;
  out[0] = S[i] + V[i] * q + 0.5 * a * q * q;
  out[1] = V[i] + a * q;
  out[2] = a;
  return out;
}
// first and last time a table has something between the places a and b
function span(T, a, b) {
  const { S, T: X } = T,
    n = S.length;
  let lo = 0,
    hi = n - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    S[m] < a ? (lo = m + 1) : (hi = m);
  }
  const i = Math.max(0, lo - 1);
  lo = 0;
  hi = n - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    S[m] > b ? (hi = m - 1) : (lo = m);
  }
  return [X[i], X[Math.min(n - 1, lo + 1)]];
}
/**
 * All trains with their middle between places a and b at clock time t.
 * f(no, way, kind, s, v, a): no counts the trains of the line for ever, way is 1 up the line and -1 back.
 */
const got = [0, 0, 0];
export function each(P, t, a, b, f) {
  const m = P.order.length;
  P.tables.forEach((T, kind) => {
    const [t0, t1] = span(T, a, b);
    for (let q = 0; q < m; q++) {
      if (P.order[q] !== kind) continue;
      const turn = P.H * m,
        phase = P.phase + q * P.H;
      // up: it is t0 < t - phase - k * turn < t1
      for (let k = Math.ceil((t - phase - t1) / turn); k <= (t - phase - t0) / turn; k++) {
        lookup(T, t - phase - k * turn, got);
        if (got[0] >= a && got[0] <= b) f(k * m + q, 1, kind, got[0], got[1], got[2]);
      }
      // and back: the same film run backwards
      for (let k = Math.ceil((t - phase + t0) / turn); k <= (t - phase + t1) / turn; k++) {
        lookup(T, phase + k * turn - t, got);
        if (got[0] >= a && got[0] <= b) f(k * m + q, -1, kind, got[0], -got[1], got[2]);
      }
    }
  });
}
// where one train is: [s, v, a], or null when it is not running
export function where(P, no, way, t, out = [0, 0, 0]) {
  const q = mod(no, P.order.length),
    T = P.tables[P.order[q]],
    x = way > 0 ? t - P.phase - no * P.H : P.phase + no * P.H - t;
  if (x < T.T[0] || x > T.T[T.T.length - 1]) return null;
  lookup(T, x, out);
  if (way < 0) out[1] = -out[1];
  return out;
}
/** how long that train has stood, and how long it will: [since, still] in seconds; at the end of the line it does not count from when. null on the way */
export function stay(P, no, way, t) {
  const T = P.tables[P.order[mod(no, P.order.length)]],
    x = way > 0 ? t - P.phase - no * P.H : P.phase + no * P.H - t,
    n = T.T.length;
  if (x < T.T[0] || x > T.T[n - 1]) return null;
  const i = Math.min(below(T.T, x), n - 2);
  if (T.V[i] || T.V[i + 1] || T.S[i] !== T.S[i + 1]) return null;
  const a = i ? x - T.T[i] : 99,
    b = i + 2 < n ? T.T[i + 1] - x : 99;
  return way > 0 ? [a, b] : [b, a];
}
/** seconds since a train that way last came to stand at a stop, counted in turns of m trains. For lines with one kind of train */
export function since(P, s, way, t, m = 1, first = 0) {
  const T = P.tables[0],
    a = below(T.S, s - 0.5) + 1,
    b = below(T.S, s + 0.5),
    come = way > 0 ? T.T[a] : -T.T[b];
  return mod(t - P.phase - come - first * P.H, m * P.H);
}
// the next departures at a stop: [{ no, way, kind, at: when it leaves, in: seconds until then }]
export const departures = (P, s, t, count = 6) => calls(P, s, t, count, false);
/** the same for those that come in: in = seconds until it stands there */
export const arrivals = (P, s, t, count = 6) => calls(P, s, t, count, true);
function calls(P, s, t, count, come) {
  const out = [],
    // a line whose trains are all alike has a turn of one or two: it goes round as often as is asked for
    more = Math.max(2, Math.ceil(count / P.order.length) + 1);
  P.tables.forEach((T, kind) => {
    const i = T.stops.findIndex((q) => (q.station ? q.station.s === s : Math.abs(q.s - s) < 60));
    if (i < 0) return;
    // the last moment it stands there
    let a = below(T.S, T.stops[i].s - 0.5) + 1,
      b = a;
    while (b + 1 < T.S.length && T.S[b + 1] < T.stops[i].s + 0.5) b++;
    const m = P.order.length;
    for (let q = 0; q < m; q++) {
      if (P.order[q] !== kind) continue;
      const turn = P.H * m,
        phase = P.phase + q * P.H;
      for (const [way, go, last] of [
        [1, T.T[come ? a : b], i === (come ? 0 : T.stops.length - 1)],
        [-1, -T.T[come ? b : a], i === (come ? T.stops.length - 1 : 0)],
      ]) {
        if (last) continue; // nothing leaves from the end of the line, nothing comes to its beginning
        const k = Math.ceil((t - phase - go) / turn);
        for (let c = 0; c < more; c++) {
          const at = phase + (k + c) * turn + go;
          out.push({ no: (k + c) * m + q, way, kind, at, in: at - t });
        }
      }
    }
  });
  return out.sort((x, y) => x.at - y.at).slice(0, count);
}
// the stops still ahead of a train: [{ station, s, at }]
export function ahead(P, no, way, t) {
  const T = P.tables[P.order[mod(no, P.order.length)]],
    x = way > 0 ? t - P.phase - no * P.H : P.phase + no * P.H - t,
    out = [];
  for (const q of T.stops) {
    const a = below(T.S, q.s - 0.5) + 1,
      reach = way > 0 ? T.T[a] : T.T[Math.min(T.S.length - 1, below(T.S, q.s + 0.5))];
    if (way > 0 ? reach > x : reach < x) out.push({ station: q.station, s: q.s, in: Math.abs(reach - x) });
  }
  return way > 0 ? out : out.reverse();
}
