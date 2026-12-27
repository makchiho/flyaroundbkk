// node tools/test/arrive-late.mjs : somebody is put down on the deck of the Sanctuary, far from any pavement, before the place made by hand stands (their patience is cut short here); once
// it stands they must be where its place.js wants them. The whole page on a card that draws nothing. About a minute.
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
import assert from 'node:assert/strict';
import { place } from '../../js/th/sanctuary/place.js';
import { site } from '../../js/th/site.js';
import { toScene } from '../../js/land/frame.js';
const B = await open(`?still&n=1&lite&at=${place.lon},${place.lat},200,0,30,8`),
  { play, solid } = await import('../../js/play/index.js'),
  { updateMods, mods } = await import('../../js/mods.js'),
  { places } = await import('../../js/th/index.js'),
  mod = mods.places,
  S = site(place),
  { x: px, z: pz, y } = place.arrive,
  [x, z] = toScene(...S.toCountry(px, pz)),
  real = { stands: mod.stands, zero: mod.zero };
let held = true;
mods.places = { ...mod, stands: (...a) => !held && real.stands(...a), zero: (i) => (held ? null : real.zero(i)) };
play.ctx.still = false;
play.read = () =>
  Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, view: false, kind: 'keys' });
play.enter('foot', { x, z, yaw: 1, sudden: true, again: true, spot: { id: 'sanctuary', y } });
// "Landing …" is there while they wait, and gone in the frame in which they stand
let words = '',
  waited = false,
  atFeet = null;
play.on('hint', (w) => ((words = w?.en ?? ''), (waited ||= !!words)));
play.on('place', () => (atFeet ??= words));
const off = () => Math.hypot(play.me.x - x, play.me.z - z);
let first = null,
  far = 0;
for (let k = 0; k < 6000 && !(first !== null && k > first + 900 && off() < 1); k++) {
  updateMods(0, B.E.camera.position);
  updateMods(1 / 30, B.E.camera.position);
  B.C.update(1 / 30);
  B.E.stream(B.E.camera.position, B.C.t);
  if (held && k > 1500 && off() > 1)
    ((held = false), (first = k), (far = off()), console.log('put down', off().toFixed(1), 'm away, now the place stands'));
  if (first !== null && k > first + 3000) break;
  await new Promise((r) => setTimeout(r, 4));
}
console.log({ first, off: off().toFixed(2), y: play.me.y.toFixed(2) });
assert.ok(first !== null && far > 8, 'they were never put down beside it: nothing tested');
assert.ok(off() < 1 && Math.abs(play.me.y - real.zero('sanctuary') - y) < 0.5);
assert.ok(waited, 'nobody was told that they are landing: nothing tested');
assert.equal(atFeet, '');
console.log('arrive-late ok');
process.exit(0);
