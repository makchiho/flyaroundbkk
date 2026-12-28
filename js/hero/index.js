// The hero district, Siam to Ploenchit. Every block is a file with `export default function (k)` (or function*, which is run in steps);
// k is its Kit. Blocks are built nearest first, in small jobs between frames.
import { G, Q, camera, dbg, shadowsDirty } from '../engine.js';
import { apart, hooks, later, from, making, owned, places } from '../hooks.js';
import { home } from '../land/frame.js';
import { heroData, ASTRAY } from './list.js';
import { Styles } from './style.js';
import { presets } from './styles.js';
import { Field } from './pool.js';
import { relief, roofs } from './parts.js';
import { Signs, RES } from './sign.js';
import { Kit } from './kit.js';
import * as glow from './glow.js';
import { theirs } from '../th/roadside/stead.js';
// written out one by one so that a bundler can follow them
const LOAD = {
  mbk: () => import('./mbk.js'),
  paragon: () => import('./paragon.js'),
  square: () => import('./square.js'),
  pathum: () => import('./pathum.js'),
  central: () => import('./central.js'),
  gaysorn: () => import('./gaysorn.js'),
  erawan: () => import('./erawan.js'),
  chidlom: () => import('./chidlom.js'),
  ploenchit: () => import('./ploenchit.js'),
};
const BLOCKS = Object.keys(LOAD);
export const hero = { kits: {}, ready: false };
let sys, still, houses; // houses: block -> its list of buildings
export async function init(ctx) {
  still = ctx.still;
  const P = new URLSearchParams(location.search);
  if (P.has('nohero')) return;
  const small = Q.near < 2000 && !P.has('lite'),
    data = await heroData(),
    only = P.get('blocks')?.split(',');
  houses = data;
  sys = { styles: new Styles(), field: new Field(small ? 0.5 : 1), signs: new Signs(), later, small };
  theirs.field = sys.field;
  presets(sys.styles);
  relief(sys.field);
  roofs(sys.field);
  const t0 = performance.now();
  await sys.signs.init(small);
  sys.ms = Math.round(performance.now() - t0);
  Object.assign(hero, sys, { sys });
  const eye = G.uEye.value,
    far = (n) => {
      const L = data[n],
        x = L.reduce((a, b) => a + b.c[0], 0) / L.length,
        y = L.reduce((a, b) => a + b.c[1], 0) / L.length;
      return Math.hypot(x - eye.x, y + eye.z);
    },
    todo = BLOCKS.filter((n) => data[n] && (!only || only.includes(n))).sort((a, b) => far(a) - far(b)),
    mods = await Promise.all(todo.map((n) => LOAD[n]()));
  // buildings that a block models although they stand in another block's list
  sys.claimed = new Set(mods.flatMap((m) => m.claims || []));
  const build = (n, i) => {
    const k = (hero.kits[n] = new Kit(
        n,
        data[n].filter((b) => !ASTRAY.includes(b.id)),
        sys,
      )),
      L = data[n];
    k.at = [0, 1].map((c) => L.reduce((s, b) => s + b.c[c], 0) / L.length); // its middle, metres east and north
    // each block is a place of its own, so the nearest is finished before the next is begun
    places.set('siam ' + n, [k.at]);
    from('siam ' + n, () => raise(k, mods[i].default, () => todo.every((n) => hero.kits[n].stat) && (hero.ready = true)));
  };
  todo.forEach(build);
  // Phones have no room for the blocks while one is elsewhere in the country: they go as the scene leaves Bangkok, before the new land is
  // fetched, and wait to be built once more, by the same work as the first time. One that was never begun is still waiting anyway.
  if (Q.slim && !still) apart.first = (of) => (of.startsWith('siam ') ? hero.first(of.slice(5)) : undefined);
  if (Q.slim)
    hooks.shift.push(() => {
      if (home()) return;
      again = true;
      todo.forEach((n, i) => hero.kits[n].begun && (hero.kits[n].fall(), build(n, i)));
      hero.ready = todo.every((n) => hero.kits[n].stat);
    });
}
// Is a block wanted for the first picture on a phone? One stands in it, or sees one of its houses. Those behind the camera wait until the city is
// on show, or everybody would wait for what nobody sees; one in the middle of the picture may not come up before their eyes.
const BESIDE = 120, // metres from its middle
  SEEN = 800, // metres to a house
  SPARE = 0.1; // radians beyond the edge of the picture
hero.first = (n) => {
  const m = camera.matrixWorld.elements,
    way = Math.atan2(-m[8], m[10]),
    half = Math.atan(1 / camera.projectionMatrix.elements[0]) + SPARE,
    at = hero.kits[n]?.at;
  if (!at) return; // the railway: no block
  return (
    Math.hypot(at[0] - m[12], at[1] + m[14]) < BESIDE ||
    houses[n].some(({ c: [x, y] }) => {
      const dx = x - m[12],
        dz = -y - m[14],
        off = Math.atan2(dx, -dz) - way;
      return Math.hypot(dx, dz) < SEEN && Math.cos(off) > Math.cos(half);
    })
  );
};
// On phones, once the blocks have been taken down for a journey, the next one is begun when the shapes of the last one have gone to the graphics
// card and their arrays are let go of. Should they not be taken for some reason, it is not waited for longer than this, ms
const PATIENCE = 4000;
let again = false, // they are being built once more. The first time nothing is drawn meanwhile that would take the shapes: there it only cost time
  sent = null, // the kit that was finished last
  since = 0;
apart.wait = () => {
  // (behind the loading screen nothing is drawn, so nothing would ever be taken: there only the few blocks in the first picture are built)
  if (sent && (Q.early || sent.gone || sent.sent() || performance.now() - since > PATIENCE)) sent = null;
  return sent && sent.place;
};
// Builds one block with its kit in small bites: f(k) or function*(k)
export function raise(k, f, done) {
  k.place = owned();
  k.step(() => {
    const it = f(k);
    if (it?.next) {
      const go = () => k.step(() => it.next().done || go());
      go();
    }
  });
  // everything a block queued runs before this comes round again
  let last = null,
    spent = 0;
  const end = () =>
    later(() => {
      if (k.gone) return;
      if (k.pending) return end();
      const t = performance.now(),
        { done: up } = (last ??= k.finish()).next();
      spent += performance.now() - t;
      if (!up) return end();
      k.stat.finish = Math.round(spent);
      if (again) [sent, since] = [k, performance.now()];
      shadowsDirty();
      done?.();
    });
  end();
}
making.push(
  (x, z, reach) =>
    Object.values(hero.kits).filter((k) => k.at && !k.stat && Math.hypot(k.at[0] - x, k.at[1] + z) < reach + 250).length,
);
hooks.cut.push((eye) => sys && home() && (sys.field.update(eye), sys.signs.update(eye)));
export function update(dt, eye) {
  if (!sys) return;
  RES.value.set(dbg.T.w, dbg.T.h);
  sys.field.update(eye, still ? 1e9 : 2.5);
  sys.signs.update(eye);
  glow.update(hero);
}
