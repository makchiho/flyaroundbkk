// node tools/test/folk.mjs : what people say, who is where, how they move. No browser needed.
import assert from 'node:assert/strict';
import { lines, say, ask, fill, directions, far, compass } from '../../js/th/folk/talk.js';
import { nameOf } from '../../js/th/folk/names.js';
let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name));

test('every line has both languages, known moods and known gaps', () => {
  const moods = new Set(['plain', 'glad', 'laugh', 'cross', 'shy', 'shout']),
    gaps = new Set('k q i you name item baht place far turn compass'.split(' '));
  let all = 0;
  for (const [topic, L] of lines)
    for (const l of L) {
      all++;
      assert.ok(/[\u0e00-\u0e7f]/.test(l.th) && !/[\u0e00-\u0e7f]/.test(l.en) && l.en, `${topic}: ${l.th} | ${l.en}`);
      assert.ok(moods.has(l.mood), `${topic}: ${l.mood} in ${l.th}`);
      for (const [, g] of (l.th + l.en).matchAll(/\{(\w+)\}/g)) assert.ok(gaps.has(g), `${topic}: {${g}}`);
      for (const k in l.want) assert.ok(['role', 'at', 'wx', 'in', 'sex', 'age', 'near', 'month'].includes(k), `${topic}: ${k}`);
    }
  assert.ok(all > 350, 'only ' + all + ' lines');
});
test('everybody has something to say, whatever they do, wherever and whenever', () => {
  const roles = new Set(['walker']);
  for (const L of lines.values()) for (const l of L) l.want.role?.forEach((r) => roles.add(r));
  for (const role of roles)
    for (const sex of ['m', 'f'])
      for (const age of ['child', 'grown', 'old'])
        for (const [hour, month, wx, region] of [[3, 1, 'clear', 'central'], [7, 7, 'rain', 'isan'], [12, 4, 'hot', 'north'], [20, 12, 'clear', 'south']])
          for (const topic of ['hello', 'chat', 'bye', 'wai', 'miss', 'bump', 'way', 'rumour']) {
            const who = { sex, age, role, name: nameOf(0.3, sex, age, role), seed: 0.3 },
              l = say(topic, who, { hour, month, wx, region, near: '' }, { place: ['วัดโพธิ์', 'Wat Pho'], turn: ['ตรงไป', 'straight on'], far: far(800), compass: compass(1, 0) });
            assert.ok(l && l.th && !/[{}]/.test(l.th + l.en), `${topic} ${role}`);
          } // prettier-ignore
});
test('the polite word goes with the speaker', () => {
  const l = { th: 'สวัสดี{k} ไปไหน{q}', en: 'Hello' };
  assert.equal(fill(l, { sex: 'm', age: 'grown' }).th, 'สวัสดีครับ ไปไหนครับ');
  assert.equal(fill(l, { sex: 'f', age: 'grown' }).th, 'สวัสดีค่ะ ไปไหนคะ');
  assert.equal(fill(l, { sex: 'f', age: 'grown' }, { region: 'north' }).th, 'สวัสดีเจ้า ไปไหนเจ้า');
  assert.match(ask('way', true, { place: ['ท่าเรือ', 'the pier'] }).en, /Which way to the pier\?/);
});
test('directions are right', () => {
  assert.deepEqual(compass(0, 100)[1], 'north');
  assert.deepEqual(compass(100, 5)[1], 'east');
  assert.deepEqual(compass(-100, -100)[1], 'south-west');
  assert.equal(far(60)[1], '60 metres');
  assert.equal(far(2300)[1], '2.5 kilometres');
  // looking north, the place due east: to the right
  assert.match(directions([0, 0], [200, 0], 0)[1], /right, 200 metres/);
  assert.match(directions([0, 0], [0, -200], 0)[1], /behind/);
  // north along a street, past one lane on the left, then left
  const path = [[0, 0], [0, 60], [0, 120], [-80, 120]]; // prettier-ignore
  assert.match(directions([0, 0], [-80, 120], 0, path, [{ s: 40, side: 'left' }, { s: 70, side: 'right' }])[1], /straight ahead, left at the second street, then 80 metres/); // prettier-ignore
  // the same seen by somebody who looks west: the street runs off to the right
  assert.match(directions([0, 0], [-80, 120], -Math.PI / 2, path, [])[1], /to my right, left at the first street/);
});
console.log(n, 'groups of checks passed');
