// node tools/test/folkcompany.mjs [-v]: people put somewhere, small scenes, places one is told about.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (name, c, next) =>
    name === 'three'
      ? { url: 'data:text/javascript,export class DataTexture{};export const RGBAFormat=0,FloatType=0;', shortCircuit: true }
      : next(name, c),
});
const { Company, covers } = await import('../../js/th/folk/company.js'),
  { Minds } = await import('../../js/th/folk/mind.js'),
  { SCENES, ball } = await import('../../js/th/folk/scenes.js'),
  { scenes } = await import('../../js/th/folk/who.js'),
  { names } = await import('../../js/th/folk/shapes.js'),
  { ACTS, PROP } = await import('../../js/th/folk/acts.js'),
  places = await import('../../js/th/folk/places.js'),
  { kinds, goodsOf, wares } = await import('../../js/th/folk/goods.js'),
  { dice } = await import('../../js/play/online/clock.js');
const loud = process.argv.includes('-v');
let n = 0;
const test = (name, f) => (f(), n++, loud && console.log('ok', name));
const roller = (seed) => {
  let k = 0;
  return () => dice(seed, k++);
};
function stage({ at = 'street', hour = 12 } = {}) {
  const me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, on: 'foot', size: [0.8, 1.7] },
    minds = new Minds({
      me,
      nearby() {},
      round: () => [0, 0, 0],
      rows: () => null,
      wake() {},
      who() {},
      push: (x, z, r, y, h, out) => ((out[0] = out[1] = out[2] = 0), out),
      height: () => 0,
      heard() {},
    }),
    spot = { region: 'isan', near: '', high: 100, town: 0.8, at, lon: 102 },
    now = { hour, month: 7, day: 14, weekday: 2, wx: 'clear' },
    w = { me, minds, height: () => 0, clear: () => true, region: () => 'isan', site: (x, z, roll) => ({ x, z, yaw: roll * 6, spot }), say() {} }; // prettier-ignore
  return { me, minds, now, C: new Company(w) };
}

test('every scene has people who know what to do and things that exist, none inside another', () => {
  for (const k of scenes) assert.ok(SCENES[k], 'no scene ' + k);
  for (const k in SCENES)
    for (let seed = 1; seed < 30; seed++) {
      const s = SCENES[k](roller(seed));
      assert.ok(s.people.length && s.wide > 0 && s.deep > 0, k);
      for (const q of s.things) assert.ok(names.includes(q.name), `${k}: ${q.name}`);
      s.people.forEach((p, i) => {
        assert.ok(!p.act || ACTS[p.act], `${k}: ${p.act}`);
        assert.ok(!p.prop || names.includes(p.prop[0]), `${k}: ${p.prop}`);
        for (const o of s.people.slice(i + 1))
          assert.ok(Math.hypot(o.x - p.x, o.z - p.z) > 0.42, `${k} ${seed}: two in one place`);
      });
    }
  for (const k in PROP) for (let i = 0; i < PROP[k].length; i += 2) assert.ok(names.includes(PROP[k][i]), `${k}: ${PROP[k][i]}`);
});
test('a full temple turns nobody away who has a part in a story', () => {
  const { C, minds, now } = stage();
  for (let i = 0; i < 120; i++) C.put({ id: 'visitor' + i, E: (i % 10) * 0.9, N: 3 + Math.floor(i / 10), y: 0 });
  const put = C.put({ id: 'story/nid', E: 1, N: -2, y: 0 });
  for (let i = 0; i < 5; i++) C.step(0.1, now);
  assert.ok(minds.guests.size >= 90, 'the temple is not full: ' + minds.guests.size);
  assert.ok(put.person, 'whom the story needs did not come');
});
test('those who eat, give, play, watch or clap have it in front of them, not behind', () => {
  const busy = new Set(['watch', 'clap', 'photo', 'eat', 'chess', 'give', 'cook', 'kick', 'shovel', 'mend']);
  for (const k in SCENES)
    for (let seed = 1; seed < 20; seed++) {
      const s = SCENES[k](roller(seed)),
        // what is worth looking at: whoever does something else, and what stands there
        all = [...s.people.filter((p) => !['watch', 'clap', 'photo'].includes(p.act)), ...s.things.filter((t) => !['stool', 'low', 'mat', 'basket'].includes(t.name))]; // prettier-ignore
      for (const p of s.people) {
        if (!busy.has(p.act) || k === 'nets') continue;
        const seen = all.some((o) => {
          const x = o.x - p.x,
            z = o.z - p.z,
            d = Math.hypot(x, z);
          // yaw 0 looks along +z, away from the street; plus is to the right
          return d > 0.05 && d < 4.8 && (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / d > 0.8;
        });
        assert.ok(
          seen,
          `${k} ${seed}: ${p.act} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} looks ${p.yaw.toFixed(2)}, and there is nothing`,
        );
      }
    }
});
test('two players see the same company, whichever way they came', () => {
  const run = (path) => {
    const { me, C, now } = stage();
    for (const [x, z] of path) {
      me.x = x;
      me.z = z;
      for (let i = 0; i < 60; i++) C.step(0.1, now);
    }
    return [...C.groups.values()].map((g) =>
      [g.key, g.name, Math.round(g.E * 100), Math.round(g.N * 100), g.s.people.length].join(),
    );
  };
  const a = run([[0, 0]]), // prettier-ignore
    b = run([[300, 40], [140, 0], [0, 0]]); // prettier-ignore
  assert.ok(a.length > 0, 'something goes on');
  for (const g of a) assert.ok(b.includes(g), g);
});
test('people come and go with the player, and nobody is left behind', () => {
  const { me, C, minds, now } = stage();
  const p = C.put({ id: 'aunt', E: 10, N: 5, role: 'market', act: 'talk', name: { th: 'ป้าแดง', en: 'Aunt Daeng' } });
  C.step(0.1, now);
  assert.equal(minds.get('aunt')?.who.name[1], 'Aunt Daeng');
  me.x = 900;
  for (let i = 0; i < 80; i++) C.step(0.1, now);
  assert.equal(minds.get('aunt'), null);
  me.x = 0;
  C.step(0.1, now);
  assert.ok(minds.get('aunt'));
  p.remove();
  assert.equal(minds.get('aunt'), null);
});
test('they walk where they are sent, at their pace, and look that way', () => {
  const { me, C, minds, now } = stage();
  me.x = -20; // out of their way
  let there = 0;
  const p = C.put({ id: 'w', E: 0, N: 0, role: 'walker', arrived: () => there++ });
  p.walk([[0, 6], [6, 6]], 1.2); // prettier-ignore
  const run = (k) => {
    for (let i = 0; i < k; i++) {
      C.step(0.05, now);
      minds.step(0.05, i / 20);
    }
  };
  run(40);
  const q = minds.get('w');
  assert.ok(Math.abs(q.z + 2.4) < 0.15, 'after two seconds ' + q.z);
  assert.ok(Math.abs(q.speed - 1.2) < 0.1 && q.go > 0.9, `${q.speed} ${q.go}`);
  assert.ok(Math.abs(q.yaw) < 0.1, 'north');
  run(200);
  assert.ok(Math.hypot(q.x - 6, q.z + 6) < 0.1);
  assert.equal(there, 1);
  assert.ok(q.go < 0.05);
});
test('children stay simple figures wherever they are put', () => {
  const { C, minds, now } = stage();
  C.put({ id: 'pupil', E: 2, N: 2, role: 'school' });
  C.step(0.1, now);
  assert.equal(minds.get('pupil').who.close, false);
});
test('balls stay on the pitch and over the net', () => {
  for (let t = 0; t < 400; t += 0.05) {
    const [x, y, z] = ball('pitch', t),
      b = ball('net', t);
    assert.ok(Math.abs(x) < 5 && Math.abs(z) < 7.5 && y > 0);
    assert.ok(b[1] >= 0.6 && b[1] < 2.3);
    if (Math.abs(b[2]) < 0.15) assert.ok(b[1] > 1.6, 'over the net');
  }
});
test('places: where they are, which one is asked for, rumours worth the way', () => {
  const [lon, lat] = places.lonlat(-60000, 500000);
  assert.ok(lon > 99 && lon < 101 && lat > 17.5 && lat < 19, `${lon} ${lat}`);
  const arun = places.SIGHTS.find((p) => p.en === 'Wat Arun'),
    list = places.near(arun.E, arun.N - 100, 1500);
  assert.ok(list[0].en === 'Wat Arun' && list.some((p) => p.en === 'Wat Pho'));
  for (let c = 0; c < 1; c += 0.01) {
    const q = places.rumour(arun.E, arun.N, c);
    assert.ok(q && q.en !== 'Wat Arun' && q.d > 700);
    assert.ok(places.toAsk(arun.E, arun.N, c));
  }
  places.add([{ en: 'Royal something', th: 'x', E: 0, N: 0, kind: 't' }]);
  assert.equal(places.near(0, 0, 10).length, 0);
});
test('sellers have something to sell in every region, at a price', () => {
  for (const r of ['north', 'isan', 'south', 'central']) {
    for (const k of kinds) for (const g of goodsOf(k, r)) assert.ok(g.th && g.en && g.baht > 0);
    for (const role of ['cook', 'market', 'flower', 'lottery', 'hill'])
      for (let s = 0; s < 1; s += 0.05) assert.ok(wares(role, r, s).length, role + ' ' + r);
  }
  assert.equal(wares('office', 'north', 0.3), null);
});
test('under a roof alms become a blessing, and a hall without room for it stays empty', () => {
  for (const room of [true, false]) {
    let seen = 0;
    for (let k = 0; k < 40; k++) {
      const { me, C, now } = stage({ at: 'temple', hour: 6.3 });
      me.x = k * 700;
      C.w.roofed = () => true;
      C.w.clear = () => room;
      for (let i = 0; i < 60; i++) C.step(0.1, now);
      for (const q of C.squares.values()) {
        assert.notEqual(q.name, 'alms');
        if (q.name === 'blessing') seen++;
      }
    }
    assert.ok(room ? seen > 0 : !seen, `room ${room}: ${seen}`);
  }
});
test('monks do not sit down in the middle of a crowd, and the search for a scene ends', () => {
  for (const room of [true, false]) {
    for (let k = 0; k < 40; k++) {
      const { me, C, now } = stage({ at: 'temple', hour: 6.3 });
      me.x = k * 700;
      C.w.roofed = () => true;
      C.w.crowded = () => true;
      C.w.clear = () => room;
      for (let i = 0; i < 60; i++) C.step(0.1, now);
      for (const q of C.squares.values()) {
        assert.notEqual(q.name, 'alms');
        assert.notEqual(q.name, 'blessing');
      }
    }
  }
});
test('nobody of a story thins out in its scenes, on open ground neither', () => {
  const { C, now } = stage();
  // y null: a beach, where nobody has said how high the floor is
  for (const [id, y] of [
    ['story/jood', null],
    ['story/ploy', 1.2],
    ['aunt', null],
  ])
    C.put({ id, E: 1, N: 2, y, role: 'market' });
  for (let i = 0; i < 20; i++) C.step(0.1, now);
  const p = (id) => C.w.minds.guests.get(id);
  assert.ok(p('story/jood') && p('aunt'));
  for (const id of ['story/jood', 'story/ploy']) (assert.ok(!covers(p(id), true), id), assert.ok(covers(p(id), false), id));
  assert.ok(covers(p('aunt'), true));
});
test('the traffic waits for whoever has been knocked over and lies in the road, and they do not vanish', () => {
  const { C, now } = stage(),
    held = [];
  C.w.hold = (l) => (held[0] = l.map((q) => [q.x, q.z, q.care]));
  C.put({ id: 'aunt', E: 1, N: 2, role: 'market' });
  C.step(0.1, now);
  const p = C.w.minds.guests.get('aunt');
  Object.assign(p, { fell: true, fall: { f: { keys: [] }, phase: 'lie' } });
  C.w.me.x = 100;
  C.step(0.1, now);
  assert.ok(C.w.minds.guests.has('aunt'));
  assert.deepEqual(held[0], [[p.x, p.z, true]]);
  p.fall = null;
  C.step(0.1, now);
  assert.deepEqual(held[0], []);
});
test('walking on, nobody of the small scenes appears close ahead, and nobody goes while they can be seen', () => {
  const { C, now } = stage(),
    { me, minds } = C.w,
    there = new Set();
  let first = 999,
    last = 999;
  for (let t = 0; t < 200; t += 0.1) {
    me.z -= 0.14; // north, at a walk
    C.step(0.1, now);
    const all = new Set(minds.guests.keys());
    for (const [id, p] of minds.guests) {
      p.d = Math.hypot(p.place[0] - me.x, p.place[2] - me.z);
      if (!there.has(id) && t > 20 && p.place[2] < me.z) first = Math.min(first, p.d);
    }
    for (const id of there) if (!all.has(id)) last = Math.min(last, C.gone?.get(id) ?? 999);
    C.gone = new Map([...minds.guests].map(([id, p]) => [id, p.d]));
    there.clear();
    for (const id of all) there.add(id);
  }
  if (loud) console.log('nearest to appear ahead', first.toFixed(0), 'm, nearest to go', last.toFixed(0), 'm');
  assert.ok(first > 95, 'appears at ' + first);
  assert.ok(last > 140, 'goes at ' + last);
});
test('whoever arrives from afar finds the small scenes there: they gather within two seconds and none comes near by afterwards', () => {
  const { C, now } = stage(),
    { me, minds } = C.w;
  for (const [x, z] of [
    [0, 0],
    [5030, -7010],
    [-9111, 402],
  ]) {
    Object.assign(me, { x, z });
    assert.ok(!C.gathered, 'said to be there before anybody has looked');
    let t = 0;
    for (; t < 5 && !C.gathered; t += 1 / 30) C.step(1 / 30, now);
    assert.ok(t < 2.5, 'gathered only after ' + t.toFixed(1) + ' s');
    const there = new Set(minds.guests.keys());
    for (let i = 0; i < 300; i++) C.step(0.1, now);
    for (const [id, p] of minds.guests)
      if (!there.has(id)) assert.ok(Math.hypot(p.place[0] - x, p.place[2] - z) > 45, id + ' came late and near');
  }
});
console.log(n, 'groups of checks passed');
