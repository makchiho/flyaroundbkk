// node tools/test/fireballs.mjs : the lights of the Naga (js/play/missions/fireballs.js) are there when they are counted, come out of the water and go
// out high up; and the boat of that story lies where one can step into it
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, next) => (s === 'three' || s === './things.js' ? { url: 'data:text/javascript,', shortCircuit: true } : next(s, c)) });
globalThis.window ??= globalThis;
globalThis.location ??= { search: '', href: 'http://localhost/' };
const { ball, born } = await import('../../js/play/missions/fireballs.js');
const P = (await import('../../js/play/missions/places.js')).default;
const story = (await import('../../js/play/missions/story/isan.js')).default;
for (let i = 1; i < 60; i++) assert.ok(born(i) > born(i - 1), 'one after the other');
const many = (t) => Array.from({ length: 60 }, (_, i) => born(i) <= t).filter(Boolean).length;
assert.ok(many(1) === 1 && many(2) === 2 && many(6) >= 10, 'one, two, ... ten');
for (let i = 0; i < 40; i++) {
  assert.ok(ball(i, 0)[2] < 0 && ball(i, 0)[3] === 0, 'out of the water, not out of the air');
  assert.ok(ball(i, 11)[2] > 30 && ball(i, 11)[3] === 0, 'gone high up');
  assert.ok(ball(i, 4)[3] === 1);
  const [r, a] = ball(i, 2);
  assert.ok(Math.hypot(r, a) > 20, 'none under the boat');
}
const [a, b] = [P['phonphisai-pier'], P['phonphisai-water']];
assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 25, 'the boat lies at the bank, not in the middle of the river');
const m = story.find((q) => q.id === 'isan/naga'),
  L = m.lights;
assert.ok(L && P[L.at] && m.trodden.every(([p]) => P[p]));
console.log('fireballs: all well');
