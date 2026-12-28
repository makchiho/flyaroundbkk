// People at the stations: they come one by one before a train, stand about, walk to the doors when it has stopped, and others get off and go.
// Who, when and where: waiting.js. Bodies and minds are those of js/th/folk (folk.put).
import * as E from '../../engine.js';
import { O } from '../../land/frame.js';
import { level } from './afloat.js';
import { transit, railTop, rise } from './index.js';
import {
  waiters,
  leavers,
  doors,
  standing,
  coming,
  begins,
  sideOf,
  front,
  spot,
  WIDE,
  deck,
  calling,
  queue,
  landing,
  onward,
  ground,
  long,
  lingers,
} from './waiting.js';
import { list } from './city.js';
import { lakeside, NAME as LAKE } from './lake.js';
import { hallOf, at as inHall, side, takers, comers } from './passengers.js';
const few = () => (E.Q.near < 2000 ? 0.5 : 1),
  here = new Map(); // id -> { api, q, going }
let folk = null,
  sound = null,
  due = 0,
  cost = 0;
export async function init() {
  folk = (await import('../folk/index.js')).folk;
  sound = await import('../../mod/sound.js');
}
function gone(id) {
  here.get(id)?.api.remove();
  here.delete(id);
}
function put(q, m, p, x, z, more) {
  const [e, n, yaw] = spot(q, m, x, z),
    h = { q, go: null },
    y = railTop(q.line, q.s + x) + rise(q);
  h.api = folk.put({ id: p.id, E: e, N: n, y, yaw: yaw + (more.turn || 0), role: p.role, act: more.act ?? null, arrived: () => h.go?.() }); // prettier-ignore
  here.set(p.id, h);
  return h;
}
// out of the house, towards x; behind a road from there, out of the back of the platform
const inner = (q, x, k) => {
  const { P, whole, mid } = ground(q);
  return whole || P.some(([a, b]) => x >= a && x <= b && mid > a && mid < b) ? mid + (x - mid) * k : x;
};
const flat = (q, m, L) => L.map(([x, z]) => spot(q, m, x, z).slice(0, 2));
// before a train comes in the chime, and three strokes of the brass bell before it leaves
const rung = new Map(); // station -> { came, left, n }
function ring(q, t, now, next) {
  if (q.rank > 4 || !sound?.context()) return;
  if (rung.size > 20 && !rung.has(q)) rung.clear();
  const b = rung.get(q) ?? rung.set(q, { came: '', left: '', n: 0 }).get(q),
    at = (x, up) => {
      const [e, n] = spot(q, -q.side > 0 ? 1 : -1, x, WIDE(q.rank) - 1);
      return { x: e - O.x, y: railTop(q.line, q.s) + rise(q) + up, z: -n - O.z };
    };
  if (next && next.in < 26 && next.in > 18) {
    const k = `${next.no}:${next.way}`;
    if (b.came !== k) ((b.came = k), sound.play('station.chime', at(0, 3)));
  }
  if (!now.length) return;
  const d = q.line.departures(q, t, 3).find((d) => now.some((a) => a.no === d.no && a.way === d.way));
  if (!d || d.in > 9 || d.in < 5) return;
  const k = `${d.no}:${d.way}`;
  if (b.left !== k) ((b.left = k), (b.n = 0));
  if (b.n < Math.min(3, 1 + Math.floor((9 - d.in) / 0.9)))
    (b.n++, sound.play('hand.bell', { ...at(4.1, 2.6), gain: 1.4, pitch: 0.8 }));
}
function station(q, t) {
  const now = standing(q, t),
    next = coming(q, t),
    mine = `${q.line.id}/${q.i} `,
    keys = [...now, next].filter(Boolean).map((a) => `${mine}${a.no}:${a.way} `);
  // whoever did not get in before it went, and whoever was about to when the clock leapt
  for (const [id, h] of here) {
    if (!id.startsWith(mine) || id.includes(' off ')) continue;
    const i = keys.findIndex((k) => id.startsWith(k));
    if (i < 0 || (h.going && i >= now.length)) gone(id);
  }
  ring(q, t, now, next);
  for (const a of now) stands(q, a, begins(q, a.no, a.way, t));
  if (next && !now.some((a) => a.no === next.no && a.way === next.way)) wait(q, next);
}
function wait(q, { no, way, in: left }) {
  const m = sideOf(q, way);
  for (const p of waiters(q, no, way, E.hour, few())) {
    if (here.has(p.id) || left > p.before) continue;
    // whoever is due just now comes out of the station; the others have been standing there
    if (p.before - left > 3 || !front(q, m) || left < 30) {
      put(q, m, p, p.x, p.z, p);
      continue;
    }
    const h = put(q, m, p, inner(q, p.x, 0.2), WIDE(q.rank) - 0.6, {}),
      [e, n] = spot(q, m, p.x, -2);
    h.go = () => ((h.go = null), h.api.face(e, n).act(p.act));
    h.api.walk(flat(q, m, [[p.x, p.z]]), p.pace);
  }
}
function stands(q, { no, way, s, since }, left) {
  const m = sideOf(q, way),
    D = doors(q, no, way, s);
  if (!D.length) return;
  for (const p of waiters(q, no, way, E.hour, few())) {
    let h = here.get(p.id);
    const d = D.reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a));
    // where it begins they come out of the hall one by one while it stands there, have a look at it, and get in after a while
    const board = left === null ? 0 : lingers(p);
    if (left !== null && !h && left < p.before && left > board) {
      if (p.before - left < 3) {
        const [e, n] = spot(q, m, p.x, -2),
          b = put(q, m, p, inner(q, p.x, 0.3), WIDE(q.rank) - 0.6, {});
        b.go = () => ((b.go = null), b.api.face(e, n).act(p.act));
        b.api.walk(flat(q, m, [[p.x, p.z]]), p.pace);
        h = b;
      } else h = put(q, m, p, p.x, p.z, p);
    }
    if (!h || h.going || (left === null ? since < p.off : left > board)) continue;
    h.going = true;
    h.go = () => gone(p.id);
    h.api.act(null).walk(flat(q, m, [[d, 0.9], [d, -0.3]]), p.pace); // prettier-ignore
  }
  if (since > 12 || left !== null) return;
  for (const p of leavers(q, no, way, E.hour, few(), s)) {
    if (here.has(p.id) || since < p.at || since > p.at + 2) continue;
    const h = put(q, m, p, p.x, 0.1, { act: p.act, turn: Math.PI });
    h.go = () => gone(p.id);
    h.api.walk(flat(q, m, p.path), p.pace);
  }
}
// ---- at the elevated stations ----
// somebody in the hall at x, z, on a floor y metres over the street, looking along [x, z]
function inside(q, h, id, x, z, y, look, more) {
  const [e, n] = inHall(h, x, z),
    [e1, n1] = inHall(h, x + look[0], z + look[1]),
    b = { q, go: null };
  b.api = folk.put({ id, E: e, N: n, y, yaw: Math.atan2(e1 - e, n1 - n) + (more.turn || 0), role: more.role, act: more.act ?? null, arrived: () => b.go?.() }); // prettier-ignore
  here.set(id, b);
  return b;
}
// goes on from where they stand, over what there is to stand on (y null) or on a floor of that height; then does what comes next
function go(b, h, L, y, pace, then) {
  if (y === null && !b.api.person) return gone(b.api.id); // nobody saw them so far: nobody knows how high they are
  const L_ = L.map(([x, z]) => inHall(h, x, z));
  b.go = then;
  b.api.move(...L_[0], y).walk(L_.slice(1), pace);
}
function hall(q, h, t) {
  const now = standing(q, t),
    mine = `${q.line.id}/${q.i} `,
    A = q.line.arrivals(q, t, 8),
    next = [1, -1].map((way) => A.find((a) => a.way === way && !now.some((n) => n.no === a.no && n.way === way) && onward(q, a.no, way, t + a.in + 2))), // prettier-ignore
    // of the trains that stand there, those one gets into
    takes = now.filter((a) => onward(q, a.no, a.way, t)),
    keys = [...takes, ...next.filter(Boolean)].map((a) => `${mine}${a.no}:${a.way} `);
  for (const [id, b] of here) {
    if (!id.startsWith(mine) || id.includes(' off ')) continue;
    const i = keys.findIndex((k) => id.startsWith(k));
    if (i < 0 || (b.going && i >= takes.length)) gone(id);
  }
  for (const { no, way, since } of takes) {
    const S = side(h, way);
    for (const p of takers(h, q, no, way, E.hour, few())) {
      const b = here.get(p.id);
      if (!b || b.going || since < p.off || !b.there) continue;
      b.going = true;
      b.api.act(null);
      go(b, h, [[p.x, p.z], [p.door, S.e + S.f * 0.7], [p.door, S.e - S.f * 0.5]], h.P, p.pace, () => gone(p.id)); // prettier-ignore
    }
  }
  for (const { no, way, s, since } of now) {
    if (since > 10) continue;
    const S = side(h, way);
    for (const p of comers(h, q, no, way, E.hour, few(), s)) {
      if (here.has(p.id) || since < p.at || since > p.at + 2) continue;
      const b = inside(q, h, p.id, p.door, S.e - S.f * 0.2, h.P, [0, S.f], p);
      b.go = () => go(b, h, p.down, null, p.pace, () => gone(p.id));
      b.api.walk(p.on.map(([x, z]) => inHall(h, x, z)), p.pace); // prettier-ignore
    }
  }
  for (const a of next) {
    if (!a) continue;
    const S = side(h, a.way);
    for (const p of takers(h, q, a.no, a.way, E.hour, few())) {
      if (here.has(p.id) || a.in > p.before) continue;
      const look = [0, -S.f],
        stands = (b) => {
          const [e, n] = inHall(h, p.x + look[0], p.z + look[1]);
          b.go = null;
          b.there = true;
          b.api.face(e, n).act(p.act);
        };
      // whoever is due just now comes up the stairs; the others have been standing there
      if (p.before - a.in > 3) {
        inside(q, h, p.id, p.x, p.z, h.P, look, p).there = true;
        continue;
      }
      const v = p.up,
        b = inside(q, h, p.id, ...v[0], h.C, [v[1][0] - v[0][0], 0], { role: p.role });
      b.go = () => go(b, h, v.slice(1), null, p.pace, () => go(b, h, [v[3], ...p.on], h.P, p.pace, () => stands(b)));
      b.api.walk([inHall(h, ...v[1])], p.pace);
    }
  }
}
// ---- at the piers ----
const PONTOON = 0.62; // of its deck above the water
function stand(q, p, x, z, more) {
  const [e, n, yaw] = deck(q, x, z),
    h = { q, go: null };
  h.api = folk.put({ id: p.id, E: e, N: n, y: level(q.E, q.N) + PONTOON, yaw: yaw + (more.turn || 0), role: p.role, act: more.act ?? null, arrived: () => h.go?.() }); // prettier-ignore
  here.set(p.id, h);
  return h;
}
const over = (q, L) => L.map(([x, z]) => deck(q, x, z).slice(0, 2));
function pier(q, t) {
  const { lies, next } = calling(q, t),
    mine = `${q.line.id}/p${q.i} `,
    keys = [...lies, next].filter(Boolean).map((a) => `${mine}${a.no}:${a.way} `);
  for (const [id, h] of here) {
    if (!id.startsWith(mine) || id.includes(' off ')) continue;
    const i = keys.findIndex((k) => id.startsWith(k));
    if (i < 0 || (h.going && i >= lies.length)) gone(id);
  }
  for (const a of lies) {
    if (!a.end)
      for (const p of queue(q, a.no, a.way, E.hour, few())) {
        const h = here.get(p.id);
        if (!h || h.going || a.since < p.off) continue;
        h.going = true;
        h.go = () => gone(p.id);
        h.api.act(null).walk(over(q, [[p.x * 0.35, 1.1], [p.x * 0.35, 0.1]]), p.pace); // prettier-ignore
      }
    for (const p of landing(q, a.no, a.way, E.hour, few())) {
      if (here.has(p.id) || a.since < p.at || a.since > p.at + 2) continue;
      const h = stand(q, p, p.x, 0.3, { act: p.act, turn: Math.PI });
      // up the gangway the deck itself says how high it is
      h.go = () => {
        const [e, n, yaw] = deck(q, ...p.path[1]);
        h.go = () => gone(p.id);
        h.api.move(e, n, null, yaw + Math.PI).walk(over(q, [p.ashore]), p.pace);
      };
      h.api.walk(over(q, p.path), p.pace);
    }
  }
  if (!next) return;
  for (const p of queue(q, next.no, next.way, E.hour, few())) if (!here.has(p.id) && next.in < p.before) stand(q, p, p.x, p.z, p);
}
const lake = lakeside({ folk: () => folk, here, gone, top: railTop });
/** a few times a second */
export function update(dt, eye, t) {
  if (!folk?.minds || (due -= dt) > 0) return;
  due = 0.3;
  const t0 = performance.now(),
    E0 = eye.x + O.x,
    N0 = -(eye.z + O.z),
    near = new Set();
  for (const l of transit.lines) {
    if (!l.plan || !l.course) continue;
    for (const q of l.stations) {
      if (q.E === undefined || Math.hypot(q.E - E0, q.N - N0) > Math.max(130, long(q) + 25)) continue;
      // from the street nobody sees who is up there
      const h = l.rails ? hallOf(q, list()) : null; // nobody waits for trains that do not run
      if (!l.city || (h && eye.y > h.C - 2)) near.add(q);
    }
  }
  for (const v of transit.boats || []) {
    if (v.kind === 'car' || !v.calls) continue;
    for (const q of v.stations) if (q.own && Math.hypot(q.E - E0, q.N - N0) < 110) near.add(q);
  }
  for (const [id, h] of here) if (!near.has(h.q)) gone(id);
  for (const q of near)
    if (q.en === LAKE) q.line.joined && lake(q, t, E.hour, few());
    else q.line.water ? pier(q, t) : q.hall ? hall(q, q.hall, t) : station(q, t);
  cost = performance.now() - t0;
}
export const count = () => [here.size, +cost.toFixed(2)];
