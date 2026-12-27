// Who waits at a station, where and since when, and who gets off: follows from the station, the train and the clock. Pure; platform.js shows it.
import { dice } from '../../play/online/clock.js';
import { consist } from './consist.js';
import { CARS } from './cars.js';
import { EDGE } from './places.js';
import { HEAD, BERTH } from './water.js';
const { atan2, floor } = Math,
  P = [0, 0, 0, 0, 0];
// how far a platform goes to either side of the station and how deep it is, by rank (places.js has the same)
export const HALF = (rank) => (rank <= 1 ? 125 : rank <= 2 ? 110 : rank <= 4 ? 75 : 28),
  WIDE = (rank) => (rank <= 2 ? 8.5 : rank <= 4 ? 6.4 : 3.2);
/** on which side trains of that direction have their platform: 1 right of the line. Trains keep to the left */
export const sideOf = (q, way) => (q.rank <= 4 && q.line.apart(q.s) > 1 ? -way : -q.side > 0 ? 1 : -1);
/** is that the side of the house? */
export const front = (q, m) => m === (-q.side > 0 ? 1 : -1);
/** a place on the platform: x metres up the line from the station, z from its edge -> [E, N, yaw for looking at the track] */
export function spot(q, m, x, z) {
  const l = q.line;
  l.course.at(q.s + x, P);
  const off = m * (l.apart(q.s + x) + EDGE + z);
  return [P[0] + P[3] * off, P[1] - P[2] * off, atan2(-P[3] * m, P[2] * m)];
}
/** the other way round: [x metres up the line, z from the edge of the platform on side m] of a point of the country */
export function beside(q, m, E, N) {
  const l = q.line;
  l.course.at(q.s, P);
  const x = Math.max(-140, Math.min(140, (E - P[0]) * P[2] + (N - P[1]) * P[3]));
  l.course.at(q.s + x, P); // the line may bend
  const on = (E - P[0]) * P[2] + (N - P[1]) * P[3];
  return [x + on, ((E - P[0]) * P[3] - (N - P[1]) * P[2]) * m - l.apart(q.s + x) - EDGE];
}
/** the doors of a train that stands there at s, in metres up the line from the station; those along the platform */
export function doors(q, no, way, s = q.s) {
  const l = q.line,
    out = [],
    half = HALF(q.rank) - 3;
  for (const c of consist(l, l.kindOf(no), no, way).cars)
    for (const d of CARS[c.name].doors || []) out.push(s - q.s + way * (c.at + (c.turned ? -d : d)));
  return out.filter((x) => Math.abs(x) < half);
}
/** the trains that stand there (two, where they pass each other): [{ no, way, s, since: seconds }] */
export function standing(q, t) {
  const out = [];
  q.line.each(t, q.s - 170, q.s + 170, (no, way, kind, s, v) => {
    if (Math.abs(v) > 0.03 || q.line.kindOf(no) === 'freight') return;
    let since = 0;
    while (since < 60 && Math.abs(q.line.where(no, way, t - since - 1)?.[1] ?? 1) < 0.03) since++;
    out.push({ no, way, s, since });
  });
  return out;
}
/** does it go on from here? (at the end of the line everybody gets off) */
export const onward = (q, no, way, t) => q.line.ahead(no, way, t).some((a) => (a.station.s - q.s) * way > 1);
/** the next to come that takes people along: { no, way, in: seconds } */
export const coming = (q, t) =>
  q.line.arrivals(q, t, 6).find((a) => q.line.kindOf(a.no) !== 'freight' && onward(q, a.no, a.way, t + a.in + 2));
/** seconds until a train leaves that begins its journey here, else null */
export function begins(q, no, way, t) {
  const l = q.line;
  if (l.stations[way > 0 ? 0 : l.stations.length - 1] !== q) return null;
  return l.departures(q, t, 6).find((d) => d.no === no && d.way === way)?.in ?? null;
}
const ROLES = ['walker', 'market', 'walker', 'keeper', 'campus', 'farmer', 'tourist', 'walker', 'office', 'giver'],
  DOES = [null, null, 'phone', null, 'phone', 'talk', null, 'call'],
  MANY = [18, 16, 14, 12, 8, 4, 2];
const crowd = (q, h, few) => {
  return [Math.round((MANY[q.rank] ?? 2) * few), h > 5 && h < 22 ? 0.9 : 0.35];
};
/** those who wait for that train: [{ id, x, z, before: seconds before it comes, off: seconds after it stopped that they go to the door, pace, role, act, turn }] */
export function waiters(q, no, way, hour, few = 1) {
  const [n, awake] = crowd(q, hour, few),
    seed = floor(q.s) * 31 + q.i,
    wide = q.rank <= 1 ? 42 : q.rank <= 4 ? 30 : 14,
    out = [];
  for (let i = 0; i < n; i++) {
    const r = (k) => dice(seed, no, way, i, k);
    if (r(0) > awake) continue;
    out.push({ id: `${q.line.id}/${q.i} ${no}:${way} ${i}`, x: (r(1) + r(2) - 1) * wide, z: 1.1 + r(3) * (q.rank <= 4 ? 2.4 : 1.2), before: 50 + r(6) * 420, off: 2 + r(4) * 6, pace: 1.15 + 0.4 * r(5), role: ROLES[floor(r(7) * ROLES.length)], act: DOES[floor(r(8) * DOES.length)], turn: (r(9) - 0.5) * 1.6 }); // prettier-ignore
  }
  return out;
}
/** those who get off: [{ id, x: their door, at: seconds after it stopped, way out: [[x, z], ...], pace, role, act }] */
export function leavers(q, no, way, hour, few = 1, s = q.s) {
  const D = doors(q, no, way, s),
    [n, awake] = crowd(q, hour, few),
    seed = floor(q.s) * 31 + q.i,
    house = front(q, sideOf(q, way)),
    out = [];
  if (!D.length) return out;
  for (let i = 0; i < n * 0.6; i++) {
    const r = (k) => dice(seed, no, way, 100 + i, k);
    if (r(0) > awake) continue;
    const x = D[floor(r(2) * D.length)],
      z = 1.5 + r(6),
      // through the station; from the far platform to its end
      end = house ? [x * 0.2 + (r(5) - 0.5) * 6, WIDE(q.rank) - 0.6] : [(x < 0 ? -1 : 1) * (HALF(q.rank) - 1), z];
    out.push({ id: `${q.line.id}/${q.i} off ${no}:${way} ${i}`, x, at: 1.5 + r(1) * 7, path: [[x, z], [(x + end[0]) / 2, z + 0.3], end], pace: 1.1 + r(7) * 0.4, role: ROLES[floor(r(3) * ROLES.length)], act: r(4) < 0.4 ? 'bag' : null }); // prettier-ignore
  }
  return out;
}

// ---- at the piers ----
/** a place on the pontoon: x metres along it, z from the edge where the boat lies towards the land -> [E, N, yaw for looking at the water] */
export function deck(q, x, z) {
  const c = Math.cos(q.out),
    s = Math.sin(q.out),
    r = q.jetty + HEAD - z,
    b = q.berth * BERTH;
  return [q.E0 + c * r - s * b + x * s, q.N0 + s * r + c * b - x * c, atan2(c, s)];
}
// a number for this call of that boat which never comes again
const round = (v, no, c, at) => Math.round((at - c.come + v.since(no, 0)) / v.round);
/** the boats that lie there and the next to come: [{ no: of this call, way, since | in: seconds, end: everybody gets off }] */
export function calling(q, t) {
  const v = q.line,
    out = [];
  let next = null;
  for (const c of v.calls) {
    if (c.station !== q) continue;
    for (let no = 0; no < v.boats; no++) {
      const x = v.since(no, t),
        lies = c.go - c.come;
      let since = (((x - c.come) % v.round) + v.round) % v.round;
      if (since < lies) out.push({ no: no + v.boats * round(v, no, c, t - since), way: c.way, since, long: lies, end: c.last });
      else if (!c.last && (!next || v.round - since < next.in)) next = { no: no + v.boats * round(v, no, c, t + v.round - since), way: c.way, in: v.round - since, end: false }; // prettier-ignore
    }
  }
  return { lies: out, next };
}
export function queue(q, no, way, hour, few = 1) {
  const awake = hour > 5 && hour < 21 ? 0.9 : 0.2,
    seed = floor(q.E0) * 13 + q.i,
    out = [];
  for (let i = 0; i < 9 * few; i++) {
    const r = (k) => dice(seed, no, way, i, k);
    if (r(0) > awake) continue;
    out.push({ id: `${q.line.id}/p${q.i} ${no}:${way} ${i}`, x: (r(1) + r(2) - 1) * 8, z: 1.3 + r(3) * 2.6, before: 30 + r(6) * 260, off: 1.5 + r(4) * 5, pace: 1.1 + 0.3 * r(5), role: ROLES[floor(r(7) * ROLES.length)], act: DOES[floor(r(8) * DOES.length)], turn: (r(9) - 0.5) * 1.6 }); // prettier-ignore
  }
  return out;
}
/** from the boat over the pontoon to the gangway: the walk ends ashore */
export function landing(q, no, way, hour, few = 1) {
  const seed = floor(q.E0) * 13 + q.i,
    out = [];
  for (let i = 0; i < 5 * few; i++) {
    const r = (k) => dice(seed, no, way, 100 + i, k);
    if (r(0) > (hour > 5 && hour < 21 ? 0.8 : 0.3)) continue;
    const x = (r(2) - 0.5) * 5;
    out.push({ id: `${q.line.id}/p${q.i} off ${no}:${way} ${i}`, x, at: 1 + r(1) * 5, path: [[x, 1.2], [(r(5) - 0.5) * 1.4, HEAD - 0.6]], ashore: [(r(5) - 0.5) * 1.4, HEAD + q.jetty - 0.4], pace: 1.1 + r(7) * 0.3, role: ROLES[floor(r(3) * ROLES.length)], act: r(4) < 0.4 ? 'bag' : null }); // prettier-ignore
  }
  return out;
}
