// Helpers take turns (js/turns.js): one at a time, every question answered once, nobody waits for ever
import assert from 'node:assert/strict';
import { helper, turns, stat } from '../../js/turns.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let alive = 0,
  most = 0,
  born = 0;
class Fake {
  constructor(ms, breaks) {
    Object.assign(this, { ms, breaks, dead: false });
    born++;
    most = Math.max(most, ++alive);
  }
  postMessage(m) {
    this.line = (this.line || Promise.resolve()).then(async () => {
      await wait(this.ms);
      if (this.dead) return;
      if (m === this.breaks) this.onerror({ message: 'broken' });
      this.onmessage({ data: m });
    });
  }
  terminate() {
    assert(!this.dead);
    this.dead = true;
    alive--;
  }
}
const make = (name, rank, ms, breaks) => {
  const h = helper(name, rank, () => new Fake(ms, breaks));
  h.got = [];
  h.onmessage = ({ data }) => h.got.push(data);
  h.onerror = () => (h.faults = (h.faults || 0) + 1);
  return h;
};
// off: like the workers themselves, all at once
const p = make('p', 1, 5),
  q = make('q', 2, 5);
for (let i = 0; i < 5; i++) (p.postMessage(i), q.postMessage(i));
await wait(80);
assert.deepEqual([p.got, q.got, most], [[0, 1, 2, 3, 4], [0, 1, 2, 3, 4], 2]);
(p.terminate(), q.terminate());
// on
Object.assign(turns, { on: true, hold: 300, pause: 60, rest: 400, patience: 500 });
most = born = 0;
const a = make('a', 2, 10),
  b = make('b', 3, 10, 7),
  c = make('c', 1, 10);
b.postMessage(0); // begins at once
for (let i = 1; i < 30; i++) b.postMessage(i);
for (let i = 0; i < 30; i++) (a.postMessage(i), c.postMessage(i));
await wait(120);
assert.equal(a.got.length + c.got.length, 0, 'the others wait');
// c never stops asking: a has its turn all the same
let on = true;
(async () => {
  for (let i = 30; on; i++) (c.postMessage(i), await wait(20));
})();
for (let t = 0; t < 100 && a.got.length < 30; t++) await wait(50);
on = false;
await wait(1800);
const row = (n) => [...Array(n).keys()];
assert.deepEqual(a.got, row(30));
assert.deepEqual(b.got, row(30), 'also after a fault');
assert.equal(b.faults, 1);
assert.deepEqual(c.got, row(c.got.length), 'each once and in order');
assert(c.got.length > 40);
assert.equal(most, 1, 'never two at once');
assert.equal(alive, 0, 'nobody is kept for nothing');
// something else comes first, but not for ever
turns.first = () => true;
a.postMessage('late');
await wait(200);
assert.equal(a.got.length, 30);
await wait(600);
assert.equal(a.got.at(-1), 'late');
turns.first = () => false;
// one that never answers does not hold up the others
turns.lost = 300;
const d = helper('d', 1, () => ({ postMessage() {}, terminate() {} }));
d.postMessage(1);
b.postMessage('after');
await wait(700);
assert.equal(b.got.at(-1), 'after');
// thrown away while it works, the next goes on
a.postMessage('x');
await wait(5);
a.terminate();
b.postMessage('y');
await wait(900);
assert.equal(b.got.at(-1), 'y');
await wait(700);
assert.equal(alive, 0);
console.log(`turns ok: ${stat.turns} turns, ${born} helpers made, longest wait ${Math.round(stat.waited)} ms`);
// whoever is let go with questions unanswered hears of it, and only then
{
  Object.assign(turns, { on: true, lost: 200, rest: 100, pause: 30 });
  let told = 0;
  const h = helper('mute', 1, () => ({ postMessage() {}, terminate() {} }));
  h.onlost = (n) => (told = n);
  h.postMessage(1);
  h.postMessage(2);
  await wait(700);
  assert.equal(told, 2, 'both are lost');
  told = 0;
  const g = helper('sound', 1, () => new Fake(5));
  g.onlost = (n) => (told = n);
  g.onmessage = () => 0;
  g.postMessage(1);
  await wait(600);
  assert.equal(told, 0, 'all answered');
  (h.terminate(), g.terminate());
}
