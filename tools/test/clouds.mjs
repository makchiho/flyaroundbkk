// node tools/test/clouds.mjs : a long journey stays in the cloud until the land over there stands, but not for ever; a jump on foot likewise; in Bangkok nothing waits
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
import assert from 'node:assert/strict';
const { C } = await open('?still&n=1&lite&at=100.5338,13.7457,900,0,30,0'),
  { geo, toScene } = await import('../../js/land/frame.js'),
  { land } = await import('../../js/land/index.js'),
  { missing, cover, need, MOST, covered } = await import('../../js/clouds.js'),
  [E, N] = geo(100.8765, 12.9276), // Pattaya
  own = { ready: land.ready, shown: land.shown },
  lid = () => 1 * (veil().style.display === 'none' ? 0 : veil().style.opacity || 0),
  made = [];
// the veil is the box that js/veil.js puts after the picture
const make = document.createElement.bind(document);
document.createElement = (n) => {
  const e = make(n);
  made.push(e);
  return e;
};
const veil = () => made.find((e) => e.style?.inset === '0') || { style: { display: 'none' } };
// the limit is counted in real seconds, on however slow a machine: here the clock goes with the steps
let clock = performance.now();
performance.now = () => clock;
let there = false;
land.ready = () => there;
land.shown = () => there;
C.there = () => true;
const go = (s, until) => {
  for (let t = 0; t < s; t += 1 / 30) {
    clock += 1000 / 30;
    C.update(1 / 30);
    if (until?.()) return t;
  }
  return s;
};
// ---- in the city ----
assert.equal(missing(0, 0), null, 'Bangkok is there at once');
await cover(300, 300);
assert(!covered(), 'no cloud in the city');
// ---- flying: the land comes after 9 s in the cloud ----
const fly = () => {
  there = false;
  C.set({ x: 0, z: 0, y: 0, d: 900 });
  const [x, z] = toScene(E, N);
  C.go({ x, z, y: 0, d: 900, yaw: 0, pit: 0.5 });
  go(20, () => C.fly.t === 1);
};
fly();
go(9);
assert(C.fly?.t === 1 && lid() > 0.99, 'still in the cloud after 9 s: ' + C.fly?.t + ' ' + lid());
there = true;
go(0.2);
assert(C.fly.t > 1, 'and on its way down as soon as there is land');
go(6);
assert(!C.fly && lid() === 0, 'arrived, the cloud gone');
// ---- and it never comes ----
fly();
const t = go(60, () => C.fly?.t > 1);
assert(t > MOST - 1 && t < MOST + 1, 'goes down after ' + t);
go(6);
// ---- somebody gets on their feet in the middle of it ----
fly();
C.pilot = () => {};
go(0.1);
assert(!C.fly && lid() === 0, 'the journey ends there and leaves no cloud behind');
C.pilot = null;
// ---- a slow machine: a picture every 3 seconds, each a tenth of a second of the game ----
fly();
let real = 0;
while (C.fly.t === 1 && real < 60) ((clock += 3000), (real += 3), C.update(0.1));
assert(real > MOST - 1 && real <= MOST + 6, 'real seconds: ' + real);
C.fly = null;
// ---- a jump, on foot or without a journey ----
there = false;
let done = false;
const [x, z] = toScene(E, N);
cover(x, z).then(() => (done = true));
assert(lid() > 0.99, 'shut at once');
go(6);
await 0;
assert(!done && lid() > 0.99);
there = true;
go(0.1);
await 0;
assert(done && lid() > 0.8, 'told, and only then it opens');
go(3);
assert(lid() === 0 && !covered());
// ---- somebody else's thing is waited for too, and one that breaks holds nobody up ----
let wood = false;
need('wood', ['the wood', 'ป่า'], () => wood);
assert.equal(missing(x, z).id, 'wood');
wood = true;
assert.equal(missing(x, z), null);
need('wood', ['the wood', 'ป่า'], () => {
  throw new Error('meant to break');
});
assert.equal(missing(x, z), null);
Object.assign(land, own);
console.log('clouds ok');
process.exit(0);
