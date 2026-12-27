// node tools/test/maeklong-aside.mjs : somebody stands on the rails in the market of Maeklong when the train comes: they are beside it before it is there,
// also when they hold a key to stay, and whoever is set down inside a train stands beside it. The whole page on a card that draws nothing. A minute or two.
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
import assert from 'node:assert/strict';
import { place } from '../../js/th/maeklong/place.js';
import { site } from '../../js/th/site.js';
import { toScene, toCountry } from '../../js/land/frame.js';
const B = await open(`?still&n=1&lite&at=${place.lon},${place.lat},200,0,30,8`),
  { play, solid, walk } = await import('../../js/play/index.js'),
  { updateMods } = await import('../../js/mods.js'),
  { stands } = await import('../../js/th/index.js'),
  { clock } = await import('../../js/play/online/clock.js'),
  { trains } = await import('../../js/th/maeklong/train.js'),
  { onTrack, until } = await import('../../js/th/maeklong/aside.js'),
  S = site(place),
  sc = (x, z) => toScene(...S.toCountry(x, z));
let keys = [0, 0],
  now = clock.time();
const real = clock.time;
play.ctx.still = false;
play.read = () => Object.assign(play.input, { move: keys, look: [0, 0], run: false, jump: false, use: false, view: false, kind: 'keys' });
const step = async (n) => {
  for (let k = 0; k < n; k++) {
    now += 1 / 30;
    updateMods(1 / 30, B.E.camera.position);
    B.C.update(1 / 30);
    B.E.stream(B.E.camera.position, B.C.t);
    if (k % 8 === 0) await new Promise((r) => setTimeout(r, 1));
  }
};
const [x0, z0] = sc(place.arrive.x, place.arrive.z);
play.enter('foot', { x: x0, z: z0, yaw: 0, sudden: true, again: true, spot: { id: 'maeklong', y: 0 } });
for (let k = 0; k < 400 && !(stands(x0, z0) && solid.ready(x0, z0) && k > 40); k++) (await step(10), await new Promise((r) => setTimeout(r, 60)));
clock.time = () => now;
const P = { flat: false },
  local = () => S.toPlace(...toCountry(walk.body.x, walk.body.z)),
  T = (t) => trains(P, t).map((q) => [...q]);
for (let i = 0; i < 50 && !T(now).length; i++) await step(1); // the timetable is there?
/** the next moment at which a train is `s` seconds before u, running */
function when(u, s, from) {
  for (let t = from; t < from + 86400; t += 0.5) {
    const q = until(T(t), u);
    if (q < s && q > s - 1) return t;
  }
}
let bad = 0;
const U = place.arrive.x;
for (const [name, hold, before] of [['stands still', [0, 0], 14], ['holds a key', [0, 1], 9], ['set down inside it', [0, 0], -4]]) {
  const from = when(U, Math.max(before, 1), now + 60);
  assert.ok(from, 'no train comes');
  now = from + (before < 0 ? 5 : 0);
  const [x, z] = sc(U, 0);
  walk.put(x, z, 0, null);
  keys = [0, 0];
  let hit = 0, near = 9, passed = false; // prettier-ignore
  for (let k = 0; k < 30 * 34; k++) {
    // holds a key: it runs back on to the rail whenever it can
    if (hold[1]) {
      const [lx, lz] = local(), a = Math.atan2(sc(lx, 0)[0] - walk.body.x, -(sc(lx, 0)[1] - walk.body.z)); // prettier-ignore
      keys = [Math.sin(a - play.view.yaw) * (Math.abs(lz) > 0.3), Math.cos(a - play.view.yaw) * (Math.abs(lz) > 0.3)];
    }
    await step(1);
    const [lx, lz] = local(), on = onTrack(lx, lz, 1.42 + 0.15), s = on ? until(T(now), on[0]) : until(T(now), lx); // prettier-ignore
    if (s === 0) ((passed = true), (near = Math.min(near, Math.abs(onTrack(lx, lz, 9)?.[1] ?? 9))));
    if (on && s === 0 && k > 3) hit++;
    if (process.env.SAY && k % 15 === 0 && k < 700) console.log(k, 's', s.toFixed(1), lx.toFixed(2), lz.toFixed(2), walk.body.mode);
  }
  const [lx, lz] = local();
  console.log(name.padEnd(20), 'passed', passed, 'frames inside', hit, 'nearest', near.toFixed(2), 'moved along', (lx - U).toFixed(1), 'ends', (onTrack(lx, lz, 9)?.[1] ?? 9).toFixed(2), 'm beside the rail');
  if (!passed || hit || (!hold[1] && Math.abs(lx - U) > 7)) bad++;
}
clock.time = real;
assert.equal(bad, 0);
console.log('maeklong-aside ok');
process.exit(0);
