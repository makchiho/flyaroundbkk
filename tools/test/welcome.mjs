// node tools/test/welcome.mjs : a first visit begins fair and in the afternoon, and passes over into what everybody sees
import assert from 'node:assert/strict';
import { welcome } from '../../js/sky/welcome.js';
import { clearUp, climate } from '../../js/sky/climate.js';
import { geo } from '../../js/land/frame.js';
const store = (o = {}) => ({ o, getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v) }),
  T = Date.UTC(2026, 11, 27, 18),
  min = 60e3;
// the first visit
const s = store(),
  a = welcome(s, T);
assert(a.first && s.o['flyaround.first'] === String(T));
assert.equal(a.hour(T), 16.5);
assert.equal(a.hour(T + 60 * min), 17.5);
assert.equal(a.fair(T, true), 1);
assert.equal(a.fair(T + 2 * min, false), 1);
assert.equal(a.fair(T + 10 * min, false), 1);
assert(Math.abs(a.fair(T + 12.5 * min, false) - 0.5) < 1e-9);
assert.equal(a.fair(T + 15 * min, false), 0);
// loaded again a little later it goes on; the next day it is a visit like any other
const b = welcome(s, T + 5 * min);
assert(b.first && b.hour(T + 5 * min) > 16.58 && b.fair(T + 9 * min, false) === 1);
const c = welcome(s, T + 1440 * min);
assert(!c.first && c.hour(T + 1440 * min) === null);
assert.equal(c.fair(T + 1440 * min, true), 1); // the opening flight is always fair
assert.equal(c.fair(T + 1441 * min, false), 1); // and passes over from its end
assert.equal(c.fair(T + 1446 * min, false), 0);
// whoever played before this existed is no first visitor; without a memory everybody is; friends and "As it is" end it at once
assert(!welcome(store({ 'flyaround.place': '{}' }), T).first);
assert(welcome(null, T).first);
b.wake();
assert(b.hour(T + 6 * min) === null && b.fair(T + 6 * min, false) === 1);
a.end();
assert(!a.on && a.fair(T, true) === 0 && a.hour(T) === null);
// cleared up: never rain, haze, smoke, mist or a near storm, anywhere, at any time of the year; and by nothing nothing changes
let worst = 0;
for (const [lon, lat] of [
  [98.3, 7.9],
  [100.5, 13.75],
  [98.98, 18.79],
  [102.83, 16.44],
  [100, 9.53],
  [102.5, 12.2],
])
  // prettier-ignore
  for (let day = 9000; day < 9365; day += 11)
    for (const hour of [7, 16.5, 21]) {
      const at = geo(lon, lat),
        w = climate(...at, day, hour, day * 86400),
        f = clearUp(w, 1);
      worst = Math.max(worst, w.rain, w.haze);
      assert(f.rain === 0 && f.haze < 0.1 && f.mist === 0 && f.smoke === 0 && f.cover === 0 && f.cu > 0.5);
      assert(f.storms.every((q) => q.dist > 26000 || q.grown === 0));
      const z = clearUp(w, 0);
      for (const k in w) if (typeof w[k] === 'number') assert(Math.abs(z[k] - w[k]) < 1e-12, k);
      assert(Object.values(clearUp(w, 0.5)).every((v) => typeof v !== 'number' || Number.isFinite(v)));
    }
assert(worst > 0.5, 'the test has met bad weather');
console.log('welcome: fine');
