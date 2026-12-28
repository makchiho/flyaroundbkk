// node tools/test/folk.mjs : what people say, who is where, how they move. No browser needed.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { lines, say, ask, fill, directions, far, compass } from '../../js/th/folk/talk.js';
import { nameOf } from '../../js/th/folk/names.js';
import { dice as roller } from '../../js/play/hero/maths.js';
import { regionOf, crowdOf, roleOf, sceneOf, scenes, tide } from '../../js/th/folk/who.js';
// js/traffic/figure.js wants three.js for the table it puts on the card; nothing of that is needed here
registerHooks({
  resolve: (name, ctx, next) =>
    name === 'three'
      ? {
          url: 'data:text/javascript,export class DataTexture{};export const RGBAFormat=0,FloatType=0,NearestFilter=0;',
          shortCircuit: true,
        }
      : next(name, ctx),
});
const { dressFor, whoIs, read } = await import('../../js/th/folk/cast.js'),
  { dress } = await import('../../js/traffic/wardrobe.js'),
  { fit, light } = await import('../../js/th/folk/fit.js');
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
const day = { month: 12, weekday: 3, wx: 'clear', hour: 9 },
  share = (spot, now, role) => crowdOf(spot, { ...day, ...now }).roles.find((q) => q[0] === role)?.[1] ?? 0;
test('towns lie in their regions', () => {
  for (const [lon, lat, r] of [
    [100.5, 13.75, 'bangkok'], [98.98, 18.79, 'north'], [99.83, 19.91, 'north'], [100.27, 16.82, 'north'], [102.83, 16.43, 'isan'],
    [102.1, 14.97, 'isan'], [104.85, 15.24, 'isan'], [101.72, 17.49, 'isan'], [98.39, 7.89, 'south'], [100.47, 7.01, 'south'],
    [99.96, 9.5, 'south'], [99.18, 10.49, 'south'], [100.88, 12.93, 'east'], [102.51, 12.24, 'east'], [99.53, 14.02, 'west'],
    [100.57, 14.35, 'central'], [101.28, 6.54, 'south'],
  ]) assert.equal(regionOf(lon, lat), r, `${lon}, ${lat}`); // prettier-ignore
});
test('shares add up, and people keep their hours', () => {
  const city = { region: 'bangkok', town: 1 };
  for (let hour = 0; hour < 24; hour += 0.5) {
    const c = crowdOf(city, { ...day, hour });
    assert.ok(Math.abs(c.roles.reduce((a, q) => a + q[1], 0) - 1) < 1e-9 && c.busy > 0 && c.busy < 1.5);
  }
  const school = { ...city, at: 'school' };
  assert.ok(share(school, { hour: 16 }, 'school') > 0.4, 'children at four');
  assert.ok(share(school, { hour: 11 }, 'school') < 0.05, 'in class at eleven');
  assert.ok(share(school, { hour: 16, weekday: 0 }, 'school') === 0, 'not on Sundays');
  assert.ok(share(school, { hour: 16, month: 4 }, 'school') === 0, 'nor in April');
  assert.ok(share({ region: 'isan', town: 0, at: 'field' }, { hour: 8 }, 'farmer') > 0.5);
  assert.ok(share({ region: 'south', town: 0.3, high: 900 }, {}, 'hill') === 0, 'hill villages are in the north');
  assert.ok(tide(3, 1) < 0.3 && tide(19, 1) > 1 && tide(3, 0) < 0.1);
});
test('the same place and hour give the same people; another place, others', () => {
  const s = { region: 'central', town: 0.6, at: 'street' },
    row = (a) => Array.from({ length: 60 }, (_, i) => sceneOf(s, { ...day, hour: 18 }, [a, i], 360)).join();
  assert.equal(row(1), row(1));
  assert.notEqual(row(1), row(2));
  assert.equal(roleOf(s, day, 0.3), roleOf(s, day, 0.3));
});
test('every scene happens somewhere, sometime, and rice is planted in the rains', () => {
  const seen = new Map();
  for (const region of ['bangkok', 'north', 'isan', 'south'])
    for (const at of ['street', 'market', 'temple', 'school', 'pier', 'park', 'site', 'beach', 'field', 'village', 'junction'])
      for (let month = 1; month < 13; month++)
        for (let hour = 0.5; hour < 24; hour++)
          for (let i = 0; i < 4; i++) {
            const s = { region, at, town: 0.7, near: at === 'pier' || at === 'beach' ? 'sea' : '', high: region === 'north' ? 900 : 5, lon: region === 'south' ? 98.3 : 100 },
              q = sceneOf(s, { ...day, month, hour }, [i, 7], month * 30);
            if (q) seen.set(q, (seen.get(q) || new Set()).add(month));
          } // prettier-ignore
  for (const q of scenes) assert.ok(seen.has(q), q + ' never happens');
  assert.deepEqual([...seen.get('planting')], [6, 7, 8]);
  assert.deepEqual(
    [...seen.get('harvest')].sort((a, b) => a - b),
    [1, 11, 12],
  );
});
test('children and pupils never get the detailed body', () => {
  let kids = 0,
    grown = 0;
  for (let i = 0; i < 6000; i++) {
    for (const row of [dress(roller(i + 1), 'child'), dressFor(roller(i + 1), 'school')]) {
      const w = whoIs(row, 0, i / 6000);
      assert.ok(!w.close && w.age === 'child', 'a child of number ' + i);
      kids++;
    }
    for (const kind of ['walk', 'stand', 'chat', 'bench', 'sport', 'cart']) {
      const row = dress(roller(i + 1), kind),
        q = read(row),
        w = whoIs(row, 0, i / 6000);
      // a uniform, a child's head or a child's size: any one of them is enough
      if (q.head === 'child' || q.years < 8 || q.size < 0.86) assert.ok(!w.close, kind + ' ' + i);
      if (w.close) grown++;
    }
  }
  assert.ok(kids && grown > 30000, 'most of the others do: ' + grown);
});
test('those who look alike from afar are who they say they are', () => {
  for (let i = 0; i < 300; i++) {
    assert.equal(whoIs(dressFor(roller(i + 1), 'monk'), 0, 0.2, 'monk').role, 'monk');
    assert.equal(whoIs(dressFor(roller(i + 1), 'win'), 0, 0.2, null).role, 'win');
  }
});
test('close up they wear what they wore from afar, and a child is never fitted', () => {
  let some = 0,
    all = 0;
  for (let i = 0; i < 3000; i++) {
    for (const row of [dress(roller(i + 1), 'child'), dressFor(roller(i + 1), 'school')])
      assert.equal(fit(row, 0, whoIs(row, 0, i / 3000)), null);
    const row = dress(roller(i + 1), ['walk', 'stand', 'win', 'cart'][i % 4]),
      who = whoIs(row, 0, (i + 0.5) / 3000);
    if (!who.close) continue;
    all++;
    const f = fit(row, 0, who);
    if (!f) continue;
    some++;
    assert.ok(f.look.top && f.look.legs && f.sheet.every(Number.isFinite));
    const c = light(row[4]);
    for (let e = 0; e < 3; e++)
      assert.ok(
        Math.abs(f.sheet[(f.look.on?.vest ? 14 : 4) * 4 + e] - c[e]) < 1e-6,
        'colour of the shirt, or of the vest over it',
      );
    assert.ok(f.tall > 1.4 && f.tall < 2, 'height ' + f.tall);
    assert.equal(fit(row, 0, who).key, f.key);
  }
  assert.ok(some / all > 0.85, `dressed ${some} of ${all}`);
});
test('a monk has words of his own for everything, and nobody else uses them', () => {
  const words = {
    place: ['วัด', 'the temple'],
    turn: ['ตรงไป', 'straight ahead'],
    far: ['1 กิโล', 'one kilometre'],
    compass: ['เหนือ', 'north'],
    item: 'x',
    baht: 1,
  };
  const his = new Set([...lines.values()].flat().filter((l) => l.want.role?.includes('monk')).map((l) => l.n)); // prettier-ignore
  for (const topic of lines.keys()) {
    if (topic.startsWith('ask.')) continue;
    for (const region of ['central', 'north', 'isan', 'south'])
      for (const hour of [2, 6, 12, 17, 20])
        for (const wx of ['clear', 'rain', 'hot'])
          for (const age of ['grown', 'old'])
            for (const role of ['monk', 'walker', 'keeper']) {
              const l = say(
                topic,
                { sex: 'm', age, role, name: ['ก', 'A'] },
                { hour, month: 12, wx, region, near: 'river' },
                words,
                (hour * 0.137 + wx.length * 0.21) % 1,
              );
              if (role === 'monk') assert.ok(l && his.has(l.n) && !/ครับ|ผม|undefined|\{/.test(l.th + l.en), `${topic}: ${l?.en}`);
              else assert.ok(!l || !his.has(l.n), `${role} says: ${l?.en}`);
            }
  }
});
// whoever is asked for as an elder is old, grown and grey, and without dark glasses, whatever the roll
for (let i = 0; i < 400; i++) {
  const row = dressFor(roller(i * 7919 + 3), 'elder', 'stand'),
    q = whoIs(row, 0, i / 400, 'elder');
  assert.ok(q.close && q.age === 'old' && q.role === 'elder', `elder ${i}: ${q.age}`);
}
n++;
console.log(n, 'groups of checks passed');
