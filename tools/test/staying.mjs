// node tools/test/staying.mjs : nobody of the crowd goes up in smoke before one's eyes because the hour or the weather changes
import assert from 'node:assert/strict';
import fs from 'node:fs';
// `out` of js/mod/people.js by itself, with a world of our own round it
const text = fs.readFileSync(new URL('../../js/mod/people.js', import.meta.url), 'utf8'),
  body = text.slice(text.indexOf('const SURE = 150;'), text.indexOf('const BINS = 96'));
assert.ok(body.includes('const out ='));
const W = 24,
  world = { at: [], view: true, rain: 0 },
  uni = { uCrowd: { value: 1 }, uClock: { value: 0 } },
  make = new Function(
    'W', 'uni', 'engine', 'led', 'away', 'rank', 'where', 'dist', 'camera', 'inView', 'spared',
    body + '; return { out, jump: () => round++ };',
  ); // prettier-ignore
const { out, jump } = make(
  W, uni, { get G() { return { uRain: { value: world.rain } }; } }, { a: null }, () => false, (x) => x, (a, i) => [a[i], 0, 0], (p) => p[0], { position: 0 }, () => world.view, [],
); // prettier-ignore
const a = new Float32Array(W * 200);
for (let k = 0; k < 200; k++) ((a[k * W] = k * 2), (a[k * W + 8] = (k * 0.618) % 1), (a[k * W + 10] = 0));
const all = () => Array.from({ length: 200 }, (_, k) => out(a, k * W));
const noon = all();
assert.ok(noon.every(Boolean));
uni.uCrowd.value = 0.4;
world.rain = 1;
let late = all();
for (let k = 0; k < 200; k++) if (k * 2 < 150) assert.ok(late[k], 'vanished at ' + k * 2 + ' m');
assert.ok(
  late.slice(76).some((x) => !x),
  'far off they go home',
);
world.view = false;
late = all();
assert.ok(late.filter(Boolean).length < 60, 'and near by as soon as nobody looks');
world.view = true;
uni.uCrowd.value = 1;
world.rain = 0;
assert.equal(all().slice(0, 75).filter(Boolean).length, late.slice(0, 75).filter(Boolean).length, 'nor do they appear');
jump();
assert.ok(all().every(Boolean), 'when the clock has jumped everybody is asked anew');
console.log('staying ok');
