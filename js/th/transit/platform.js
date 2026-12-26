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
} from './waiting.js';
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
    const h = put(q, m, p, p.x * 0.2, WIDE(q.rank) - 0.6, {}),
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
    // where it begins they come out of the hall one by one while it stands there
    if (left !== null && !h && left < p.before && p.before - left < 3 && left > 25)
      h = put(q, m, p, d * 0.3, WIDE(q.rank) - 0.6, {});
    if (!h || h.going || (left === null && since < p.off)) continue;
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
/** a few times a second */
export function update(dt, eye, t) {
  if (!folk?.minds || (due -= dt) > 0) return;
  due = 0.3;
  const t0 = performance.now(),
    E0 = eye.x + O.x,
    N0 = -(eye.z + O.z),
    near = new Set();
  for (const l of transit.lines) {
    if (l.city || !l.plan || !l.course) continue;
    for (const q of l.stations) if (q.E !== undefined && Math.hypot(q.E - E0, q.N - N0) < 130) near.add(q);
  }
  for (const v of transit.boats || []) {
    if (v.kind === 'car' || !v.calls) continue;
    for (const q of v.stations) if (q.own && Math.hypot(q.E - E0, q.N - N0) < 110) near.add(q);
  }
  for (const [id, h] of here) if (!near.has(h.q)) gone(id);
  for (const q of near) q.line.water ? pier(q, t) : station(q, t);
  cost = performance.now() - t0;
}
export const count = () => [here.size, +cost.toFixed(2)];
