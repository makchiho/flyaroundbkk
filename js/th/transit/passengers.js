// Who uses the elevated stations of Bangkok, and which way they go: up the moving stairs, along the platform to a door, in two files beside it as one
// waits there, into the train; others out of it and down. Follows from the station, the train and the clock. Pure; platform.js shows it.
import { dice } from '../../play/online/clock.js';
import { layout } from './halls.js';
import { consist } from './consist.js';
import { CARS } from './cars.js';
import { bendOf } from './city.js';
const { floor, sign, cos, sin } = Math,
  P = [0, 0, 0, 0, 0],
  ROLES = ['office', 'walker', 'campus', 'office', 'tourist', 'walker', 'keeper', 'office', 'campus', 'walker'],
  DOES = ['phone', null, 'phone', null, 'phone', 'talk', null, 'call'];
/** the hall that belongs to a station of a city line: { o, floors and stairs of halls.js, d: 1 where the line goes the way of its x, x0: where the
 *  station's own point lies on it }; null where there is none */
export function hallOf(q, H) {
  if (q.hall !== undefined) return q.hall;
  if (!H || !q.line.course) return null;
  const o = H.find((o) => o.line === q.line.id && Math.hypot(o.E - q.E, o.N - q.N) < 90);
  if (!o) return (q.hall = null);
  q.line.course.at(q.s, P);
  const c = cos(o.a),
    s = sin(o.a);
  return (q.hall = { o, ...layout(o), d: sign(P[2] * c + P[3] * s) || 1, x0: (P[0] - o.E) * c + (P[1] - o.N) * s });
}
/** a place in it, x along and z to the right of its axis -> [E, N] */
export function at({ o }, x, z) {
  const c = cos(o.a),
    s = sin(o.a),
    y = bendOf(o, x) - z;
  return [o.E + x * c - y * s, o.N + x * s + y * c];
}
/** the platform for trains of that direction (they keep to the left): { e: its edge, f: which way it goes from there, deep, ways: the stairs on it } */
export function side(h, way) {
  const k = -way * h.d,
    [z0, z1] = h.island ? h.plat[0] : h.plat.find((q) => sign(q[0] + q[1]) === k),
    e = h.island ? (k < 0 ? z0 : z1) : k > 0 ? z0 : z1,
    f = h.island ? -k : k;
  return { e, f, deep: z1 - z0, ways: h.ways.filter((v) => v.a > z0 && v.b < z1).sort((a, b) => a.k - b.k) };
}
/** where the doors of that train are when it stands at s, in the x of the hall */
export function doorsAt(h, q, no, way, s = q.s) {
  const l = q.line,
    out = [];
  for (const c of consist(l, l.kindOf(no), no, way).cars)
    for (const d of CARS[c.name].doors || []) out.push(h.x0 + h.d * (s - q.s + way * (c.at + (c.turned ? -d : d))));
  return out.filter((x) => Math.abs(x) < h.o.l - 3);
}
export const busy = (hour) =>
  hour < 5.3 || hour > 23.7 ? 0 : (hour > 6.6 && hour < 9.4) || (hour > 16.4 && hour < 19.6) ? 1 : 0.65;
const MOST = 17,
  START = 2.6, // metres before the foot of the stairs, where they come from
  who = (r) => ({ role: ROLES[floor(r(7) * ROLES.length)], pace: 1.15 + 0.35 * r(5) });
// the stairs somebody at x would take: those at their end of the platform
const nearest = (S, x) => S.ways[x < 0 ? 0 : S.ways.length - 1];
// the ways between the concourse and the head of the stairs: [[x, z] before the foot, foot, head, on the platform]
const climb = (v, lane) => {
  const z = v.a + (v.b - v.a) * lane;
  return [[v.lo - v.k * START, z], [v.lo - v.k * 0.2, z], [v.hi + v.k * 0.2, z], [v.hi + v.k * 1.1, z]]; // prettier-ignore
};
// past the opening on the side of the rails, then to x
const along = (S, v, x, z) => {
  const wall = Math.min(...S.ways.map((w) => Math.min(Math.abs(w.a - S.e), Math.abs(w.b - S.e)))), // from the edge to the stairs
    free = S.e + S.f * Math.min(2.2, S.deep / 2, Math.max(0.9, wall - 0.45)),
    ahead = (x - v.hi) * v.k > 0;
  return ahead ? [[x, z]] : [[v.hi + v.k * 1.1, free], [x, free], [x, z]]; // prettier-ignore
};
/** those who take that train: [{ id, x, z, door, before: seconds before it comes that they set out, off: after it stopped that they go in, up: the way to
 *  the head of the stairs, on: the way from there, pace, role, act, turn }] */
export function takers(h, q, no, way, hour, few = 1) {
  const S = side(h, way),
    D = doorsAt(h, q, no, way),
    seed = floor(q.s) * 31 + q.i,
    files = new Map(),
    out = [];
  if (!D.length) return out;
  for (let i = 0; i < MOST * few; i++) {
    const r = (k) => dice(seed, no, way, i, k);
    if (r(0) > busy(hour)) continue;
    const j = floor(((r(1) + r(2)) / 2) * D.length),
      hand = r(3) < 0.5 ? -1 : 1,
      n = files.get(j * hand + hand * 99) ?? 0;
    files.set(j * hand + hand * 99, n + 1);
    const x = D[j] + hand * (0.95 + 0.12 * r(9)),
      z = S.e + S.f * (0.75 + n * 0.8 + 0.15 * r(4)),
      v = nearest(S, x);
    out.push({ id: `${q.line.id}/${q.i} ${no}:${way} ${i}`, x, z, door: D[j], before: 75 + r(6) * 95, off: 3 + n * 1.1 + r(4), up: climb(v, 0.27), on: along(S, v, x, z), ...who(r), act: DOES[floor(r(8) * DOES.length)], turn: (r(9) - 0.5) * 0.9 }); // prettier-ignore
  }
  return out;
}
/** those who get out: [{ id, door, at: seconds after it stopped, on: the way to the stairs, down: the way down, pace, role }] */
export function comers(h, q, no, way, hour, few = 1, s = q.s) {
  const S = side(h, way),
    D = doorsAt(h, q, no, way, s),
    seed = floor(q.s) * 31 + q.i,
    out = [];
  if (!D.length) return out;
  for (let i = 0; i < MOST * 0.7 * few; i++) {
    const r = (k) => dice(seed, no, way, 100 + i, k);
    if (r(0) > busy(hour)) continue;
    const x = D[floor(r(2) * D.length)],
      v = nearest(S, x),
      down = climb(v, 0.73).reverse(),
      on = [...along(S, v, x, S.e + S.f * 0.9)].reverse();
    out.push({
      id: `${q.line.id}/${q.i} off ${no}:${way} ${i}`,
      door: x,
      at: 1.5 + r(1) * 5,
      on: [...on, down[0]],
      down,
      ...who(r),
    });
  }
  return out;
}
