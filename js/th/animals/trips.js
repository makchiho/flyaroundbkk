// A macaque on its way from one place to another before somebody's eyes: it waits until no more than two others are on the way, has a way found
// (travel.js), and goes it: walks, leaps, climbs. Whoever is not seen is simply there (life.js). Pure logic like that.
import { hypot } from './sum.js';
import { Route } from './travel.js';
const { atan2, cos, sin, min, max, abs, PI } = Math,
  turnTo = (a) => a - 2 * PI * Math.round(a / (2 * PI));
const MOST = 3, // so many of a troop on the way at a time
  WALK = 1.25, // metres a second
  CLIMB = 0.95;
// from nest to nest: the way somebody has found, in metres of a scene that has its zero at `zero`, or false where there is none
const ways = new Map();
const zero = (w) => w.scene(0, 0);
function known(b, c, to, key) {
  const q = ways.get(key);
  if (!q) return null;
  const [x, z] = zero(c.w),
    dx = x - q.zero[0],
    dz = z - q.zero[1],
    L = q.path.map((p) => [p[0] + dx, p[1], p[2] + dz, p[3]]);
  // among the seats of one nest one can go on foot
  const by = (p, y) => (abs(p[1] - y) > 0.4 ? 'leap' : 'walk');
  if (hypot(L[0][0] - b.x, L[0][2] - b.z) > 0.3) ((L[0][3] = by(L[0], b.y)), L.unshift([b.x, b.y, b.z, 'walk']));
  const e = L[L.length - 1];
  if (hypot(e[0] - to[0], e[2] - to[2]) > 0.3) L.push([...to, by(to, e[1])]);
  return L;
}
/** the troop's own list of who is on the way or looking for one */
const crew = (h) => (h.trips = (h.trips ?? []).filter((b) => b.trip));
/** wants to be at x, y, z; key: what tells the two ends apart, to remember where no way leads. Whether it has set out */
export function setOut(b, c, to, key) {
  if (b.trip) return true;
  const L = crew(b.h);
  if (L.length >= MOST || (key && ways.get(key) === false) || c.T < (b.asksWay ?? 0)) return false;
  // one after the other looks for its way
  if (L.some((q) => !q.trip.path)) return false;
  const path = key ? known(b, c, to, key) : null;
  b.trip = { to, key, r: path ? null : new Route(c.w, [b.x, b.y, b.z], to), path, i: 1, k: 0, near: 0, from: [b.x, b.y, b.z] };
  L.push(b);
  return true;
}
export const stop = (b) => ((b.trip = null), (b.climbs = 0));
export function shift(b, dx, dz) {
  const t = b.trip;
  if (!t) return;
  // a search half done knows only the old places
  if (!t.path) return stop(b);
  for (const p of t.path) ((p[0] += dx), (p[2] += dz));
  t.to = [t.to[0] + dx, t.to[1], t.to[2] + dz];
  if (t.from) t.from = [t.from[0] + dx, t.from[1], t.from[2] + dz];
}
const now = () => (globalThis.performance ? performance.now() : 0);
/** one step on the way; answers what it does: 'go', 'climb', 'leap', null while it still sits, or 'there' */
export function onTheWay(b, c) {
  const t = b.trip,
    { dt, w } = c;
  if (!t.path) {
    const t0 = now();
    while (!t.r.search(1)) if (now() - t0 > 0.7) return null;
    t.path = t.r.path;
    t.r = null;
    if (!t.path) return (t.key && ways.set(t.key, false), (b.asksWay = c.T + 30), stop(b), null);
    if (t.key) ways.set(t.key, { path: t.path.map((p) => [...p]), zero: zero(w) });
    t.from = [b.x, b.y, b.z];
  }
  // it gets up first
  if (b.up > 0.25) return ((b.up = max(0, b.up - dt * 2)), (b.v = b.w = 0), 'stand');
  const p = t.path[t.i];
  if (!p) return (stop(b), 'there');
  const dx = p[0] - b.x,
    dz = p[2] - b.z,
    d = hypot(dx, dz),
    next = () => (t.i++, (t.k = 0), (t.from = [b.x, b.y, b.z]));
  b.climbs = 0;
  if (p[3] === 'leap') {
    const [x, y, z] = t.from,
      far = hypot(p[0] - x, p[2] - z),
      e = far > 0.05 ? turnTo(atan2(-(p[2] - z), p[0] - x) - b.yaw) : 0;
    // turns to it, crouches, and is over
    b.yaw = turnTo(b.yaw + e * min(1, dt * 9));
    if (!t.k && abs(e) > 0.25) return ((b.v = 0), 'stand');
    t.k = min(1, t.k + dt / (0.34 + 0.16 * abs(p[1] - y)));
    const u = t.k;
    b.x = x + (p[0] - x) * u;
    b.z = z + (p[2] - z) * u;
    b.y = y + (p[1] - y) * u + 4 * u * (1 - u) * (0.12 + 0.35 * max(0, p[1] - y));
    b.v = 0;
    b.slope = b.lean = 0;
    b.climbs = 1;
    if (u >= 1) next();
    return 'leap';
  }
  if (p[3] === 'climb') {
    // belly to the wall, up and down: the wall is on the side of the top
    const L = t.path,
      up = p[1] > t.from[1],
      o = up ? L[t.i + 1] : (L[t.i - 2] ?? t.from),
      e = o && hypot(o[0] - p[0], o[2] - p[2]) > 0.02 ? turnTo(atan2(-(o[2] - p[2]), o[0] - p[0]) - b.yaw) : 0;
    b.yaw = turnTo(b.yaw + e * min(1, dt * 7));
    b.x += dx * min(1, dt * 6);
    b.z += dz * min(1, dt * 6);
    b.slope += (1.4 - b.slope) * min(1, dt * 7);
    b.lean = 0;
    const dy = p[1] - b.y,
      go = min(abs(dy), CLIMB * dt * (abs(e) > 0.5 ? 0.2 : 1));
    b.y += Math.sign(dy) * go;
    b.v = 0;
    b.climbs = 2;
    b.beat += ((Math.sign(dy) * go) / b.scale) * 13;
    if (abs(dy) < 0.02) next();
    return 'climb';
  }
  // on foot. Round people, not through them
  let gx = p[0],
    gz = p[2];
  const q = c.people?.(b.x, b.y, b.z);
  if (q) {
    const ux = q[0] - b.x,
      uz = q[1] - b.z,
      a = (ux * dx + uz * dz) / (d || 1),
      s = (ux * dz - uz * dx) / (d || 1);
    if (a > -0.1 && a < min(d, 1.3) && abs(s) < 0.6) {
      const g = (s > 0 ? 1 : -1) * 0.8;
      gx = q[0] - (g * dz) / (d || 1);
      gz = q[1] + (g * dx) / (d || 1);
    }
  }
  const last = t.i === t.path.length - 1,
    e = turnTo(atan2(-(gz - b.z), gx - b.x) - b.yaw);
  b.w += (max(-6, min(6, e * 6)) - b.w) * min(1, dt * 10);
  b.yaw = turnTo(b.yaw + b.w * dt);
  const goal = WALK * max(0.12, 1 - abs(e) * 0.75) * (last ? min(1, 0.25 + d * 2) : 1);
  b.v += max(-dt * 6, min(dt * 3, goal - b.v));
  b.x += cos(b.yaw) * b.v * dt;
  b.z -= sin(b.yaw) * b.v * dt;
  // the ground under it, but not what it is about to climb
  const y = w.ground(b.x, b.z, b.y + 0.05),
    step = y - b.y;
  b.y += abs(step) < 0.3 ? step * min(1, dt * 12) : max(-5 * dt, min(4 * dt, step));
  // there, or past it
  const D = hypot(p[0] - b.x, p[2] - b.z);
  t.near = D < 0.6 ? t.near + dt : 0;
  if (D < (last ? 0.1 : 0.16) || (D < 0.45 && D > d) || t.near > 1.5) next();
  else if ((t.long = (t.long ?? 0) + dt) > 120) return (stop(b), 'there');
  return 'go';
}
