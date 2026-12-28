// node tools/test/tour.mjs : whoever flies is named the next near place, never the one they are at, never one twice
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { next, begin, reach } = await import('../../js/play/hud/tour.js'),
  { known } = await import('../../js/play/hud/known.js');
const at = (id) => known.find((p) => p.famous && p.id === id),
  arun = at('wat-arun');
// 3 km east of it, looking west
const me = { E: arun.E + 3000, N: arun.N, yaw: -Math.PI / 2 };
const seen = new Set(),
  way = [];
for (let i = 0; i < 6; i++) {
  const p = next(me, seen);
  assert(p && !seen.has(p.id) && p.id !== 'grand-palace');
  assert(Math.hypot(p.E - me.E, p.N - me.N) >= 700);
  (seen.add(p.id), way.push(p.name), Object.assign(me, { yaw: Math.atan2(p.E - me.E, p.N - me.N), E: p.E, N: p.N }));
}
// nothing within reach over the open sea
assert.equal(next({ E: -400000, N: -900000, yaw: 0 }), null);
// a flight: named, reached, said, the next one named
const said = [],
  T = begin({ S: { line: (w) => said.push(w) } }),
  you = { E: arun.E + 3000, N: arun.N, yaw: -Math.PI / 2 };
for (let i = 0; i < 100; i++) T.tick(you, true, 0.1);
const one = T.marks()[0];
assert(one && T.task(you).title.includes(one.words[0]));
Object.assign(you, { E: one.E + 100, N: one.N });
T.tick(you, true, 0.1);
assert(said[0].startsWith(one.words[0]) && !T.task(you) && !T.marks().length);
for (let i = 0; i < 130; i++) T.tick(you, true, 0.1);
assert(T.marks()[0].words[0] !== one.words[0]);
T.tick(you, false, 0.1);
assert(!T.task(you)); // a story, or one's own goal
T.tick(you, true, 0.1);
T.task(you).leave();
for (let i = 0; i < 200; i++) T.tick(you, true, 0.1);
assert(!T.task(you)); // hidden is hidden
assert(known.every((p) => reach(p) >= 260));
console.log('tour ok:', way.join(', '));
