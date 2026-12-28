// The famous places of the country: which there are, and the loader that sets one up as the eye comes near and takes it down behind it.
// How to make one: README.md. mods.js calls init() and update().
import { SIGHTS } from './sights.js';
import * as closed from '../traffic/closed.js';
import { O } from '../land/frame.js';
import { Q } from '../engine.js';
import { hooks, later } from '../hooks.js';
import { C, land, levels } from '../land/index.js';
import { need } from '../clouds.js';
import { clock } from '../play/online/clock.js';
import { list } from './list.js';
import { stay } from './stay.js';
import { site } from './site.js';
import { sound } from '../play/hud/finder.js';
export const places = list;
// Far from the eye the country has only coarse heights. There a place stands as a rough one: its outline from afar, on the land as it is seen
// from there. Once the fine land has come it is made again out of sight, and takes the other's stand when it is complete.
const here = new Map(), // id -> Place, while it stands
  next = new Map(), // id -> the one that will take its stand
  coming = new Set(),
  failed = new Set(),
  sites = new Map(list.map((p) => [p.id, site(p)]));
let since = 9;
/** the places that stand now, by id: their points of interest are in rows.points, their sounds in rows.sounds */
export const standing = here;
export const away = (p, eye) => {
  const s = sites.get(p.id);
  return Math.hypot(s.E - O.x - eye.x, -s.N - O.z - eye.z);
};
// metres to where the visitors of a place arrive, which may be far from its middle
const gate = (p, eye) => {
  if (!p.arrive) return 1e9;
  const [E, N] = sites.get(p.id).toCountry(p.arrive.x, p.arrive.z);
  return Math.hypot(E - O.x - eye.x, -N - O.z - eye.z);
};
async function bring(p, rough) {
  coming.add(p.id);
  try {
    const [m, { Place }] = await Promise.all([import(`./${p.id}/index.js`), import('./kit/place.js')]);
    if (!coming.has(p.id)) return;
    const was = here.get(p.id),
      o = new Place(p, { rough, hidden: !!was });
    o.since = clock.time();
    o.again = was && !was.rough && !rough ? (was.again || 0) + 1 : 0;
    (was ? next : here).set(p.id, o);
    o.begin(m.build);
  } catch (e) {
    failed.add(p.id);
    console.error('place', p.id, e.stack || e);
  } finally {
    coming.delete(p.id);
  }
}
function take(id) {
  coming.delete(id);
  for (const m of [next, here]) {
    const o = m.get(id);
    if (o) later(() => o.end());
    m.delete(id);
  }
}
// the new one steps forward in the same picture in which the old one goes
function swap(id, o) {
  const was = here.get(id);
  next.delete(id);
  here.set(id, o);
  if (was.id === o.id)
    was.end(); // lamps, trees and solids go by that name: the old ones away before the new ones come
  else (was.conceal(), later(() => was.end()));
  o.reveal();
}
/** does anybody know yet how high the land is there, if only roughly? */
const known = (x, z) => {
  const d = Math.max(Math.abs(x + O.x - C.E), Math.abs(-(z + O.z) - C.N));
  return levels.some((w) => w.reach > d);
};
// A long place can be entered far from its origin: it stands as well once the fine land has come at one of its gates, or where its visitors
// arrive. Only for a place that says its level, for the height at its origin is still coarse then
const arrived = (p) =>
  p.level !== undefined &&
  [...(p.gates ?? []), ...(p.arrive ? [[p.arrive.x, p.arrive.z]] : [])].some(([x, z]) => {
    const [E, N] = sites.get(p.id).toCountry(x, z);
    return land.ready(E - O.x, -N - O.z);
  });
// what is to be done for a place within reach: nothing, 'rough' or 'fine'
function wanted(p, eye) {
  if (coming.has(p.id) || failed.has(p.id) || next.has(p.id)) return null;
  const at = scene(p),
    fine = land.ready(...at) || arrived(p),
    o = here.get(p.id);
  if (!o) return fine ? 'fine' : known(...at) ? 'rough' : null;
  if (o.state !== 'on') return null;
  if (o.rough && fine) return 'fine';
  // the land has turned out otherwise than when it was made: again, but not for what nobody can see from here, nor over and over
  if (clock.time() - o.since < 5 || o.again > 1) return null;
  return o.uneasy() > Math.max(1, away(p, eye) / 800) ? (fine ? 'fine' : o.rough ? 'rough' : null) : null;
}
export function init() {
  // `whole: true` in place.js: a jump ends in the cloud until the place stands there on the fine land; so does one on to a pier or a deck (`y` of arrive)
  need('place', ['the place', 'สถานที่'], (x, z) => stands(x, z, 1e9, (p) => p.whole || upon(p, x, z)));
  hooks.shift.push(() => [here, next].forEach((m) => m.forEach((o) => o.moved())));
}
/** do the visitors of that place arrive on something built, and here? Without it they would drop into the water below */
function upon(p, x, z) {
  if (!p.arrive?.y) return false;
  const [E, N] = sites.get(p.id).toCountry(p.arrive.x, p.arrive.z);
  return Math.hypot(E - O.x - x, -N - O.z - z) < 40;
}
// a market stands only while its street is closed to cars
const open = (p) => !p.street || !closed.open(p.street);
export function update(dt, eye) {
  if ((since += dt) > 0.3) {
    since = 0;
    // where a jump ends the temple on the next hill waits until the street stands
    const free = list.filter((p) => open(p) && !(hooks.landing && !here.has(p.id) && away(p, eye) > 700)),
      rows = stay(free, (p) => away(p, eye), (p) => here.has(p.id), Q.slim, (p) => gate(p, eye)),
      keep = new Set(rows.map((p) => p.id));
    for (const id of [...here.keys(), ...coming]) if (!keep.has(id)) take(id);
    for (const p of rows) {
      const how = wanted(p, eye);
      if (how) bring(p, how === 'rough');
    }
    // the land under a place may come later, or finer, than the place
    for (const m of [here, next]) for (const o of m.values()) if (Math.abs(o.zero() - o.y0) > 0.03) o.moved();
  }
  // seconds of the clock that all players share, so that a bell swings alike for everybody
  const time = clock.time();
  for (const o of here.values()) o.update(dt, eye, time);
  for (const [id, o] of next) {
    o.update(dt, eye, time);
    if (o.idle) swap(id, o);
  }
}
const stand = (p, s, a) => {
  const [e, n] = s.toCountry(a.x, a.z);
  return { id: p.id, E: e, N: n, yaw: (a.yaw * Math.PI) / 180 - s.turn, y: a.y ?? 0, pitch: a.pitch };
};
/** Whoever goes to a place itself arrives where its place.js says, not on the nearest pavement: E, N is near its own point or near one of `spots`,
 *  [[id, E, N], ...], that it answers to, or within 1400 m of it and called by its name. -> { id, E, N, yaw, y } or null; y over the zero of the place;
 *  pitch: how the first look tilts, up is plus, for what is too tall for the picture (left out: a little down) */
export function arrival(E, N, spots = [], name = '') {
  const near = (e, n) => Math.hypot(e - E, n - N) < 40;
  for (const p of list) {
    const a = p.arrive,
      s = sites.get(p.id);
    if (!a || !(near(s.E, s.N) || spots.some(([id, e, n]) => id === a.of && near(e, n)))) continue;
    return stand(p, s, a);
  }
  // a place may be famous for a second spot: `views` in place.js, each as `arrive`, found by its `of` alone
  for (const p of list)
    for (const a of p.views ?? []) if (spots.some(([id, e, n]) => id === a.of && near(e, n))) return stand(p, sites.get(p.id), a);
  for (const [id, e, n] of spots)
    if (SIGHTS[id] && near(e, n)) return { ...SIGHTS[id], id, yaw: (SIGHTS[id].yaw * Math.PI) / 180, y: 0 };
  // found by its name in the lists of the whole country, whose point for it may lie a good way off (an airport: the middle of the runway)
  let best = null,
    least = 1400;
  if (name)
    for (const p of list) {
      if (!p.arrive || !called(p, name)) continue;
      const a = stand(p, sites.get(p.id), p.arrive),
        d = Math.hypot(a.E - E, a.N - N);
      if (d < least) ((least = d), (best = a));
    }
  return best;
}
const words = (s) => sound(s.split(/[:,]/)[0].replace(/^the /i, '')) + ' ';
/** Is that a name of this place? The whole or how it begins ("Karon" for Karon Beach), or one of `names` in place.js */
const called = (p, name) => words(name).length > 3 && [p.name, ...(p.names ?? [])].some((n) => words(n).startsWith(words(name)));
/** where one stands after a flight to the airport with that id, if its hall is built (place.js: airport, arrive), else null; as arrival() */
export function terminal(airport) {
  const p = list.find((q) => q.airport === airport && q.arrive);
  if (!p) return null;
  const s = sites.get(p.id),
    a = p.arrive,
    [e, n] = s.toCountry(a.x, a.z);
  return { id: p.id, E: e, N: n, yaw: (a.yaw * Math.PI) / 180 - s.turn, y: (here.get(p.id)?.y0 ?? p.level ?? 0) + (a.y ?? 0) };
}
/** how high the zero of a place lies in the scene, null while it does not stand; a market is not there on other days, but its street is */
export const zero = (id) => here.get(id)?.y0 ?? list.find((p) => p.id === id && p.street)?.level ?? null;
/** Does everything made by hand round x, z (scene metres) stand by now? Else one would be put down inside it.
 *  far: ask for places whose middle is so many metres away; which: only those */
export const stands = (x, z, far = 0, which = () => true) =>
  list.every((p) => {
    if (!open(p) || !which(p)) return true;
    const [px, pz] = scene(p),
      d = Math.hypot(px - x, pz - z);
    const o = here.get(p.id);
    // 260 m round its middle, further where one arrives further out (a pier, a hill: `start` and `arrive` in place.js)
    const wide = Math.max(260, far, ...(p.start ?? []).map(([a, b]) => Math.hypot(a, b) + 60), p.arrive ? Math.hypot(p.arrive.x, p.arrive.z) + 60 : 0); // prettier-ignore
    return d > Math.min(p.reach, wide) || failed.has(p.id) || (o?.firm(x, z) && !o.rough);
  });
/** Somebody is about to be put down at x, z (scene metres), while the eye still hangs elsewhere: said again and again until then. What stands
 *  round there is made first */
export const expect = (x, z) => {
  for (const o of here.values()) o.await(x, z);
};
const scene = (p) => {
  const s = sites.get(p.id);
  return [s.E - O.x, -s.N - O.z];
};
