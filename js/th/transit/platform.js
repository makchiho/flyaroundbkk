// People at the stations: they come one by one before a train, stand about, walk to the doors when it has stopped, and others get off and go.
// Who, when and where: waiting.js. Bodies and minds are those of js/th/folk (folk.put).
import * as E from '../../engine.js';
import { clock } from '../../play/online/clock.js';
import { O } from '../../land/frame.js';
import { transit, railTop } from './index.js';
import { LOW, HIGH } from './places.js';
import { waiters, leavers, doors, standing, coming, begins, sideOf, front, spot, WIDE } from './waiting.js';
const few = () => (E.Q.near < 2000 ? 0.5 : 1),
  here = new Map(); // id -> { api, q, going }
let folk = null,
  due = 0,
  cost = 0;
export async function init() {
  folk = (await import('../folk/index.js')).folk;
}
function gone(id) {
  here.get(id)?.api.remove();
  here.delete(id);
}
function put(q, m, p, x, z, more) {
  const [e, n, yaw] = spot(q, m, x, z),
    h = { q, go: null },
    y = railTop(q.line, q.s + x) + (q.rank <= 1 ? HIGH : LOW);
  h.api = folk.put({ id: p.id, E: e, N: n, y, yaw: yaw + (more.turn || 0), role: p.role, act: more.act ?? null, arrived: () => h.go?.() }); // prettier-ignore
  here.set(p.id, h);
  return h;
}
const flat = (q, m, L) => L.map(([x, z]) => spot(q, m, x, z).slice(0, 2));
function station(q, t) {
  const now = standing(q, t),
    next = coming(q, t),
    mine = `${q.line.id}/${q.i} `,
    keys = [...now, next].filter(Boolean).map((a) => `${mine}${a.no}:${a.way} `);
  // whoever did not get in before it went
  for (const [id, h] of here) if (id.startsWith(mine) && !id.includes(' off ') && !h.going && !keys.some((k) => id.startsWith(k))) gone(id); // prettier-ignore
  for (const a of now) stands(q, a, begins(q, a.no, a.way, t));
  if (next && !now.some((a) => a.no === next.no && a.way === next.way)) wait(q, next);
}
function wait(q, { no, way, in: left }) {
  const m = sideOf(q, way);
  for (const p of waiters(q, no, way, clock.hour(), few())) {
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
  for (const p of waiters(q, no, way, clock.hour(), few())) {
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
  for (const p of leavers(q, no, way, clock.hour(), few(), s)) {
    if (here.has(p.id) || since < p.at || since > p.at + 2) continue;
    const h = put(q, m, p, p.x, 0.1, { act: p.act, turn: Math.PI });
    h.go = () => gone(p.id);
    h.api.walk(flat(q, m, p.path), p.pace);
  }
}
/** a few times a second */
export function update(dt, eye, t) {
  if (!folk || (due -= dt) > 0) return;
  due = 0.3;
  const t0 = performance.now(),
    E0 = eye.x + O.x,
    N0 = -(eye.z + O.z),
    near = new Set();
  for (const l of transit.lines) {
    if (l.city || !l.plan || !l.course) continue;
    for (const q of l.stations) if (q.E !== undefined && Math.hypot(q.E - E0, q.N - N0) < 130) near.add(q);
  }
  for (const [id, h] of here) if (!near.has(h.q)) gone(id);
  for (const q of near) station(q, t);
  cost = performance.now() - t0;
}
export const count = () => [here.size, +cost.toFixed(2)];
