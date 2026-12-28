// Hand-made landmark sites outside the hero district. Each folder holds one site: see the comments in its index.js.
import * as arun from './arun/index.js';
import * as palace from './palace/index.js';
import * as pho from './pho/index.js';
import * as oldtown from './oldtown/index.js';
import * as silom from './silom/index.js';
import * as river from './river/index.js';
import * as bridges from './bridges/index.js';
import * as elephant from './elephant/index.js';
import * as asok from './asok/index.js';
import * as stadium from './stadium/index.js';
import * as chatuchak from './chatuchak/index.js';
import * as aphiwat from './aphiwat/index.js';
import * as lumphini from './lumphini/index.js';
import * as yaowarat from './yaowarat/index.js';
import * as shrewsbury from './shrewsbury/index.js';
import { hero, raise } from '../hero/index.js';
import { Kit } from '../hero/kit.js';
import { guard, from, hooks, making, places, resting } from '../hooks.js';
import { home } from '../land/frame.js';
import { Q } from '../engine.js';
export const sites = {
  arun,
  palace,
  pho,
  oldtown,
  silom,
  river,
  bridges,
  elephant,
  asok,
  stadium,
  chatuchak,
  aphiwat,
  lumphini,
  yaowarat,
  shrewsbury,
};
const gone = new Set(Object.values(sites).flatMap((s) => s.replaces));
// the full list of always-visible landmarks, with the old models that a site takes over left out
export const merge = (old) => [...old.filter((l) => !gone.has(l.name)), ...Object.values(sites).flatMap((s) => s.landmarks)];
const only = new URLSearchParams(location.search).get('sites')?.split(',');
const todo = new Set(Object.keys(sites).filter((n) => sites[n].default && (!only || only.includes(n))));
const run = async (n, what, ...a) => {
  try {
    await from(n, () => sites[n][what]?.(...a));
  } catch (e) {
    console.error('site', n, e.stack || e);
  }
};
// side by side, since some wait for their lettering
export const init = (ctx) => Promise.all(Object.keys(sites).map((n) => run(n, 'init', ctx)));
const update1 = guard('site', (n, dt, eye) => from(n, () => sites[n].update?.(dt, eye)));
for (const n in sites) places.set(n, sites[n].spots || [sites[n].at]);
// a site is some hundred metres wide, the length of Yaowarat Road the longest
making.push((x, z, reach) =>
  hero.field
    ? Object.keys(sites).filter((n) => {
        const { at, range } = sites[n],
          d = at && Math.hypot(at[0] - x, at[1] + z);
        return d < Math.min(range, reach + 600) && !resting(n) && (todo.has(n) || (hero.kits[n] && !hero.kits[n].stat));
      }).length
    : 0,
);
// Phones have no room for these while one is elsewhere in the country (see js/hero/index.js); on return they are built like the first time.
// Only sites that a kit holds altogether: the others keep things of their own
const LEAVE = ['silom', 'asok', 'elephant'];
hooks.shift.push(() => {
  if (home() || !Q.slim) return;
  for (const n of LEAVE) {
    const k = hero.kits[n];
    if (!k) continue;
    // its plain shape for the distance is seen again
    if (k.stat) for (const { o } of sites[n].landmarks) for (const m of [o?.a, o?.b]) if (m) m.visible = true;
    k.fall();
    delete hero.kits[n];
    todo.add(n);
  }
});
export function update(dt, eye) {
  if (hero.field)
    for (const n of todo) {
      const { at, range } = sites[n];
      if (Math.hypot(at[0] - eye.x, at[1] + eye.z) > range) continue;
      todo.delete(n);
      from(n, () => raise((hero.kits[n] = new Kit(n, [], hero.sys)), sites[n].default));
    }
  for (const n in sites) update1(n, dt, eye);
}
