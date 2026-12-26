// The famous places of the country: which there are, and the loader that sets one up as the eye comes near and takes it down behind it.
// How to make one: README.md. mods.js calls init() and update().
import { O } from '../land/frame.js';
import { hooks, later } from '../hooks.js';
import { land } from '../land/index.js';
import { clock } from '../play/online/clock.js';
import { list } from './list.js';
import { site } from './site.js';
export const places = list;
const here = new Map(), // id -> Place, while it stands
  coming = new Set(),
  failed = new Set(),
  sites = new Map(list.map((p) => [p.id, site(p)])),
  phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches,
  MOST = phone ? 3 : 7; // places that stand at the same time: the nearest
let since = 9;
/** the places that stand now, by id: their points of interest are in rows.points, their sounds in rows.sounds */
export const standing = here;
export const away = (p, eye) => {
  const s = sites.get(p.id);
  return Math.hypot(s.E - O.x - eye.x, -s.N - O.z - eye.z);
};
async function bring(p) {
  coming.add(p.id);
  try {
    const [m, { Place }] = await Promise.all([import(`./${p.id}/index.js`), import('./kit/place.js')]);
    if (!coming.has(p.id)) return;
    const o = new Place(p);
    here.set(p.id, o);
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
  const o = here.get(id);
  if (o) later(() => o.end());
  here.delete(id);
}
export function init() {
  hooks.shift.push(() => here.forEach((o) => o.moved()));
}
export function update(dt, eye) {
  if ((since += dt) > 0.3) {
    since = 0;
    const near = [];
    for (const p of list) {
      const d = away(p, eye),
        r = p.reach * (phone ? 0.6 : 1);
      if (d < r * (here.has(p.id) ? 1.25 : 1) + 150) near.push([d - r, p]);
    }
    near.sort((a, b) => a[0] - b[0]).length = Math.min(near.length, MOST);
    const keep = new Set(near.map((q) => q[1].id));
    for (const id of [...here.keys(), ...coming]) if (!keep.has(id)) take(id);
    for (const [, p] of near) if (!here.has(p.id) && !coming.has(p.id) && !failed.has(p.id) && land.ready(...scene(p))) bring(p);
    // the land under a place may come later, or finer, than the place
    for (const o of here.values()) if (Math.abs(o.zero() - o.y0) > 0.03) o.moved();
  }
  // seconds of the clock that all players share, so that a bell swings alike for everybody
  const time = clock.time();
  for (const o of here.values()) o.update(dt, eye, time);
}
/** Does everything made by hand round x, z (scene metres) stand by now? Else one would be put down inside it */
export const stands = (x, z) =>
  list.every((p) => {
    const [px, pz] = scene(p),
      d = Math.hypot(px - x, pz - z);
    return d > Math.min(p.reach, 260) || failed.has(p.id) || here.get(p.id)?.state === 'on';
  });
const scene = (p) => {
  const s = sites.get(p.id);
  return [s.E - O.x, -s.N - O.z];
};
