// Being shown the way: keeps the goal, asks for the route, follows along it, asks again when somebody has left it.
import { desk } from './desk.js';
import { Guide } from '../route.js';
const ears = [];
export const onWay = (f) => ears.push(f); // called with 'set', 'found', 'none', 'again', 'there', 'stop'
const tell = (w) => ears.forEach((f) => f(w, way));
export const way = {
  goal: null, // { E, N, name, why }
  route: null,
  now: null, // what Guide.at gives
  none: false, // no road leads there: only the direction
};
let guide = null,
  asked = 0, // number of the last question
  lost = 0, // since when they have been beside the route
  rest = 0,
  pace = 1;
const BESIDE = 38;
/** by: a key of WAYS in route.js; me = { E, N, yaw, speed } */
async function ask(me, by, again) {
  const n = ++asked,
    g = way.goal;
  let r = null;
  try {
    r = await desk.route([me.E, me.N], [g.E, g.N], { by, heading: me.speed > 1.5 ? me.yaw : null });
  } catch (e) {
    console.warn('way', e.message);
  }
  if (n !== asked || !way.goal) return;
  way.route = r;
  guide = r && new Guide(r);
  way.now = guide?.at(me.E, me.N) || null;
  way.none = !r;
  lost = 0;
  tell(r ? (again ? 'again' : 'found') : 'none');
}
/**
 * Show the way to a place. near: metres from it that count as being there; hold: whoever asked decides when they are there;
 * route: the way itself, if it is known already and should be kept to
 */
export function lead(E, N, name, me, by, { near = 22, quiet = false, hold = false, route = null } = {}) {
  way.goal = { E, N, name, near, by, hold, fixed: !!route };
  way.route = way.now = guide = null;
  way.none = false;
  if (!quiet) tell('set');
  if (route) {
    asked++;
    way.route = route;
    guide = new Guide(route);
    way.now = guide.at(me.E, me.N);
    lost = 0;
    return Promise.resolve(tell('found'));
  }
  return ask(me, by, false);
}
/** Does the way go on behind somebody who looks along yaw? was: what it was a moment ago, so that it does not go back and forth */
export function behind(E, N, yaw, was = false) {
  const { route, now } = way;
  if (!route || !now || now.left < 25 || now.off > BESIDE) return false;
  const L = route.line;
  // where it is 12 metres further on
  let i = now.i,
    x = E,
    y = N;
  for (; i < L.length / 2; i++) if (((x = L[i * 2]), (y = L[i * 2 + 1]), Math.hypot(x - E, y - N) > 12)) break;
  const a = Math.atan2(x - E, y - N) - yaw;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > (was ? 1.6 : 2.2);
}
export function stop(there = false) {
  if (!way.goal) return;
  asked++;
  const g = way.goal;
  way.goal = way.route = way.now = guide = null;
  way.none = false;
  way.last = g;
  tell(there ? 'there' : 'stop');
}
export function follow(me, by, dt, t) {
  const g = way.goal;
  if (!g) return;
  const off = Math.hypot(g.E - me.E, g.N - me.N);
  way.straight = off;
  if (off < g.near && !g.hold) return stop(true);
  if ((rest -= dt) > 0) return;
  rest = 0.12;
  if (by !== g.by && !g.fixed) {
    // another way of getting about has other roads
    g.by = by;
    return ask(me, by, true);
  }
  if (!guide) return;
  const n = guide.at(me.E, me.N);
  way.now = n;
  if (g.fixed) return;
  if (n.off < BESIDE || me.speed < 0.3) lost = 0;
  else if (!lost) lost = t;
  // beside it for a while, or simply far away
  else if (t - lost > (n.off > 120 ? 700 : 2600) * pace) {
    pace = Math.min(4, pace * 1.3);
    lost = t + 4000;
    ask(me, by, true);
  }
  if (n.off < 15) pace = 1;
}
