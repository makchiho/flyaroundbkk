// node tools/test/finds.mjs : things to find at the famous places, with two made-up places and a player who walks about between them
import './shell.mjs';
import assert from 'node:assert/strict';
import { Finds, pieces, reading } from '../../js/play/hud/finds.js';
import { toCountry, O } from '../../js/land/frame.js';
const place = (x, z, y0, points) => ({ y0, rows: { points }, toScene: (a, b) => [x + a - O.x, z + b - O.z] }),
  standing = new Map([
    ['wat', place(100, 0, 5, [{ id: 'bell', name: 'The bell', local: 'ระฆัง', x: 0, y: 0, z: 10, r: 3, about: 'It is rung in the evening.' }, { id: 'loft', name: 'The loft', x: 0, y: 12, z: 10, r: 3, about: 'High up.' }, { x: 0, z: 0 }])], // prettier-ignore
    ['far', place(4000, 0, 0, [{ id: 'rock', name: 'The rock', x: 0, y: 0, z: 0, r: 5 }])],
  ]),
  kept = { finds: {} },
  told = [],
  F = new Finds({ standing, kept, today: () => '2026-12-26', found: (f, fresh) => told.push([f.id, fresh]) }),
  me = { E: 0, N: 0, y: 5, speed: 1 },
  go = (x, z, y = 5) => (([me.E, me.N] = toCountry(x, z)), (me.y = y)),
  wait = (s) => {
    for (let i = 0; i < s * 10; i++) F.tick(me, 0.1);
  };
go(0, 0);
wait(1);
assert.deepEqual(F.marks().map((m) => m.kind), ['find', 'find'], 'what is near is on the map, what is far or has no name is not'); // prettier-ignore
go(100, 11);
wait(0.4);
assert.equal(told.length, 0, 'not in passing');
wait(1);
assert.deepEqual(told, [['wat/bell', true]], 'the one on the same floor');
wait(5);
assert.equal(told.length, 1, 'said once while one stays');
assert.deepEqual(kept.finds['wat/bell'], ['2026-12-26', 'The bell', 'ระฆัง']);
go(100, 40);
wait(1);
go(100, 11);
wait(1);
assert.deepEqual(told[1], ['wat/bell', false], 'told again on coming back, but found only once');
go(100, 11, 17);
wait(1);
assert.deepEqual(told[2], ['wat/loft', true]);
me.speed = 12;
go(100, 40);
wait(1);
go(100, 11);
wait(2);
assert.equal(told.length, 3, 'not at speed');
assert.ok(F.marks().every((m) => m.kind === 'place'));
assert.ok(reading('x'.repeat(200)) > 10 && reading('') === 5);
// the scene is measured from another frame: what is in the country stays where it is
me.speed = 1;
go(100, 40);
wait(1);
O.x = 80000;
go(100 - 80000, 11);
wait(1);
assert.equal(told.length, 4, 'found in the other frame too');
// every text of a place that stands comes in pieces short enough for the foot of the picture, and not a word is lost
const { places } = await import('../../js/th/index.js');
const { readdirSync, readFileSync } = await import('node:fs');
let n = 0;
const text = (s) => {
  const p = pieces(s);
  assert.equal(p.join(' ').replace(/\s+/g, ' '), s.trim().replace(/\s+/g, ' '), 'no word is lost');
  for (const q of p) assert.ok(q.length <= 125, `${q.length}: ${q}`);
  n++;
};
const root = new URL('../../js/th/', import.meta.url);
for (const p of places)
  for (const f of ['index.js', 'points.js']) {
    let s = '';
    try {
      s = readFileSync(new URL(`${p.id}/${f}`, root), 'utf8');
    } catch {}
    for (const m of s.matchAll(/(?:en|th): (['"`])((?:(?!\1)[^\\]|\\.)*)\1/g)) text(m[2].replace(/\\(.)/g, '$1'));
  }
assert.ok(n > 200 && readdirSync(root).length > 50, String(n));
console.log(`finds ok, ${n} texts in pieces`);
