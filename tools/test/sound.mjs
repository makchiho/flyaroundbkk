// What sound rests on that can be checked without ears:  node tools/test/sound.mjs
import assert from 'node:assert';
import { BANK, render } from '../../js/sound/bank/index.js';
import { ambience, due, CALLS, region } from '../../js/sound/place.js';
import { ROOMS, echo, surroundings } from '../../js/sound/rooms.js';
import { KINDS, Engine } from '../../js/sound/engine.js';
const sr = 24000; // enough to find what is broken
let n = 0;
for (const name in BANK) {
  const s = BANK[name];
  assert(s.level < -8 && s.level > -50, name + ' level');
  assert(s.loop || s.n, name + ' has neither n nor loop');
  const { ch, gain } = render(name, 0, sr);
  let p = 0;
  for (const d of ch) for (const v of d) p = Math.max(p, Math.abs(v));
  assert(p > 0 && p < 1e3 && gain > 0 && isFinite(gain * p), name + ' is silent or broken');
  assert(gain * p < 1.6, `${name} would peak at ${gain * p}`);
  if (s.loop)
    for (const d of ch) {
      // over the seam the wave goes on as it does elsewhere
      let q = 0;
      for (let i = 2; i < d.length; i++) q = Math.max(q, Math.abs(d[i] - 2 * d[i - 1] + d[i - 2]));
      const e = d.length - 1,
        k = Math.max(Math.abs(d[1] - 2 * d[0] + d[e]), Math.abs(d[0] - 2 * d[e] + d[e - 1]));
      assert(k <= q * 1.25, `${name} clicks where it begins again: ${k / q}`);
    }
  n++;
}
for (const name in ROOMS) assert(echo(name, sr)[0].every(isFinite), name);
assert.equal(surroundings({ walls: [3, 4, 5, 6, 30, 40, 4, 5], town: 0.8 }), 'soi');
assert.equal(surroundings({ walls: Array(8).fill(Infinity) }), null);
assert.equal(surroundings({ walls: Array(8).fill(14), roof: 9 }), 'hall');
for (const k in KINDS) {
  const e = new Engine(k, 48000, 5),
    o = new Float32Array(128);
  for (let i = 0; i < 400; i++) e.run(o, 128, { rpm: 900 + i * 10, load: 1, speed: i / 12, slip: i > 300 ? 1 : 0, inside: 0, surface: 'gravel' });
  assert(o.every((v) => Math.abs(v) < 1) && o.some((v) => Math.abs(v) > 1e-4), 'engine ' + k);
}
// noon in a hot garden, night over wet fields, a big street
const base = { near: {}, trees: 0, town: 0, road: 0, month: 4, weekday: 2 };
const noon = ambience({ ...base, hour: 12.5, trees: 0.8, town: 0.5 }),
  field = ambience({ ...base, hour: 21, near: { paddy: 0.9 }, wet: 1, month: 9 }),
  street = ambience({ ...base, hour: 8, town: 1, road: 1 });
assert(noon.beds['cicada.noon'] > 0.3 && !noon.beds.cricket);
assert(field.beds['frog.paddy'] > 0.6 && field.beds['frog.bull'] > 0.6 && field.beds['cicada.noon'] < 0.01);
assert(street.beds['city.wash'] > 0.7 && street.calls['horn.far'] > 20);
for (const w of [noon, field, street]) for (const k in w.beds) assert(BANK[k]?.loop && w.beds[k] >= 0 && w.beds[k] <= 1.01, k + ' ' + w.beds[k]);
for (const k in noon.calls) assert(BANK[k] && (CALLS[k] || k === 'sea.wave'), 'nobody knows ' + k);
// every call comes once and is the same for whoever asks, however the time is cut up
const list = (step) => {
  const out = [];
  for (let t = 5000; t < 8600; t += step) out.push(...due('bird.koel', 40, t, t + step, 1000, 2000));
  return out.map((c) => c.at.toFixed(2)).sort().join();
};
assert.equal(list(0.2), list(1));
assert(list(1).split(',').length > 150 && list(1).split(',').length < 700, 'calls an hour from nine squares: ' + list(1).split(',').length);
assert.equal(region(0, 0), 'central');
assert.equal(region(-168000, 559000), 'north');
assert.equal(region(-237000, -649000), 'south');
assert.equal(region(250000, 200000), 'isan');
console.log('sound: ok,', n, 'sounds');
