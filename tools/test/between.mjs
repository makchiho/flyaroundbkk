// node tools/test/between.mjs: who is between the lens and your own vehicle is drawn thin (js/play/between.js)
import assert from 'node:assert/strict';
import { thin, veil } from '../../js/play/between.js';
// you stand at 0, 0 and look north (-z), the lens is 6.9 m behind
const car = (x, z, o = {}) => ({
    x,
    z,
    yaw: Math.PI / 2,
    hl: 2.3,
    hw: 0.9,
    y0: 0.1,
    y1: 1.5,
    ride: { from: 'traffic', v: {} },
    ...o,
  }),
  e = { x: 0, y: 2.3, z: 6.9 },
  own = { x: 0, y: 0, z: 0, half: 2.3 };
const at = { x: 0, y: 0.8, z: 1.6 };
assert.equal(thin(car(0, -7), e, at), 0, 'the one in front of you stays');
assert.equal(thin(car(3.2, 4), e, at), 0, 'the one in the next lane too');
assert.ok(thin(car(0, 6.6, { y1: 1.9 }), e, at) > 0.9, 'the lens over its roof: gone');
assert.ok(thin(car(0, 5.2, { hl: 0.9, hw: 0.35, y1: 1.75 }), e, at) > 0.5, 'a rider right behind you');
assert.equal(thin(car(0, 16), e, at), 0, 'far behind the lens');
assert.ok(thin(car(0, 9, { hl: 6, hw: 1.25, y1: 3.2 }), e, at) > 0.9, 'a bus that has come up to you');
const b = car(0, 6.6, { y1: 1.9 }),
  parked = car(0, 6.6, { y1: 1.9, ride: { from: 'parked', v: {} } });
for (let i = 0; i < 30; i++) veil([b, parked], e, own, 1 / 30);
assert.ok(b.ride.v.thin > 0.95 && !parked.ride.v.thin);
for (let i = 0; i < 60; i++) veil([], e, own, 1 / 30);
assert.equal(b.ride.v.thin, 0, 'and back again');
for (let i = 0; i < 5; i++) veil([b], e, own, 1 / 30);
for (let i = 0; i < 60; i++) veil([b], e, null, 1 / 30);
assert.equal(b.ride.v.thin, 0, 'also when you get out');
console.log('between ok');
