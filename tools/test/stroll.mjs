// node tools/test/stroll.mjs [lon,lat,yaw]: walks through a street on the whole page without a graphics card: along it, against the houses and into them,
// and says where a number stops being one, and what the near houses cost on the main thread
import assert from 'node:assert/strict';
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const [lon, lat, yaw] = (process.argv[2] || '100.476424,13.726575,74').split(',').map(Number),
  t0 = Date.now(),
  B = await open(`?still&n=1&lite&at=${lon},${lat},30`),
  { E, C, Tr, ll } = B,
  { play } = await import('../../js/play/index.js'),
  { updateMods } = await import('../../js/mods.js'),
  { tally, stats } = await import('../../js/th/houses/near.js'),
  hand = { move: [0, 0], look: [0, 0], run: false },
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const said = (when) => {
  const { me } = play;
  // nor may what drives or walks past be anywhere but somewhere: it would push the player there
  const out = [];
  play.movers.forEach((f, i) => {
    f(me.x, me.z, 30, out);
    for (const m of out)
      for (const k of ['x', 'z', 'y0', 'y1', 'yaw', 'hl', 'hw'])
        if (!Number.isFinite(m[k])) assert.fail(`${k} of something that moves (list ${i}) is ${m[k]} ${when}: ${Object.entries({ ...m, ...m.ride, ...m.ride?.v }).filter(([, v]) => typeof v !== 'object').join(' ')}`); // prettier-ignore
  });
  for (const k of ['x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz']) assert(Number.isFinite(me[k]), `${k} is no number ${when}: ${JSON.stringify(me)}`);
};
play.read = () => {
  const i = play.input;
  Object.assign(i, { move: [...hand.move], look: [...hand.look], run: hand.run, kind: 'keys' });
};
const [x, z] = ll(lon, lat);
play.enter('foot', { x, z, yaw: (yaw * Math.PI) / 180 });
async function go(name, seconds, o = {}) {
  Object.assign(hand, { move: [0, 0], look: [0, 0], run: false }, o);
  for (let i = 0; i < seconds * 30; i++) {
    updateMods(1 / 30, E.camera.position);
    C.update(1 / 30);
    E.stream(E.camera.position, C.t);
    Tr.update(1 / 30, E.camera.position);
    if (i % 10 === 0) await wait(2);
    said(`${name}, after ${(i / 30).toFixed(2)} s`);
  }
  const { me } = play;
  console.log(name.padEnd(22), me.x.toFixed(2), me.y.toFixed(2), me.z.toFixed(2), JSON.stringify(tally()));
}
for (let i = 0; i < 100 && (E.stat.want || !E.idle() || i < 8); i++) (updateMods(0, E.camera.position), E.stream(E.camera.position, C.t), await wait(20)); // prettier-ignore
console.log(`page after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
// what a picture does: moments in which no time passes, and a frame
async function shot(name) {
  for (let i = 0; i < 12; i++) (updateMods(0, E.camera.position), E.stream(E.camera.position, C.t), await wait(2));
  said('settling, ' + name);
  for (let k = 0; k < 3; k++) (updateMods(k ? 0 : 0.0001, E.camera.position), said(`picture ${k}, ${name}`), E.frame(k ? 0 : 0.016, C.t, C.d));
  said('after the picture, ' + name);
}
process.on('uncaughtException', (e) => (console.log('FAULT', e.message.slice(0, 900), (e.stack.match(/at .*/g) || []).slice(0, 6).join(' | ')), process.exit(1)));
await go('standing', 1.5);
await shot('standing');
stats.most = 0;
await go('running on', 12, { move: [0, 1], run: true });
await shot('at the wall');
await go('resting at the wall', 0.5);
E.setHour(21.3);
await go('at night', 3);
await go('turning', 0.3, { look: [0.1, 0] });
await shot('at night');
await go('on again', 6, { move: [0.4, 1] });
console.log('stroll ok');
process.exit();
