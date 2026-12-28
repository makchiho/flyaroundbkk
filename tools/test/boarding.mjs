// node --import ./tools/dev/drive/hook-game.mjs tools/test/boarding.mjs: people wait at the stop, the bus opens, they get in and others out,
// and nobody is left over when one goes away
import assert from 'node:assert/strict';
import { openRail } from '../../js/hero/open-rail.js';
import { tick, all, doors } from '../../js/traffic/boarding.js';
// the railing by the kerb leaves a gap at the shelter
const cut = openRail([1, [[0, 0], [30, 0], [60, 0]]], [{ x: 20, y: 0 }]); // prettier-ignore
assert.deepEqual(cut, [[1, [[0, 0], [14, 0]]], [1, [[26, 0], [30, 0], [60, 0]]]]); // prettier-ignore
assert.equal(openRail([1, [[0, 0], [30, 0]]], [{ x: 20, y: 9 }])[0][1].length, 2); // prettier-ignore
const O = { x: 0, z: 0 },
  people = new Set(),
  folk = {
    put(o) {
      const p = {
        ...o,
        walk: (points, pace) => ((p.way = points.map((q) => [...q])), (p.pace = pace), p),
        act: () => p,
        face: () => p,
        remove: () => people.delete(p),
      };
      people.add(p);
      return p;
    },
  },
  step = (dt) => {
    for (const p of [...people]) {
      let left = (p.way?.length ? p.pace : 0) * dt;
      while (left > 0 && p.way.length) {
        const [e, n] = p.way[0],
          d = Math.hypot(e - p.E, n - p.N);
        if (d > left) ((p.E += ((e - p.E) / d) * left), (p.N += ((n - p.N) / d) * left), (left = 0));
        else {
          [p.E, p.N] = p.way.shift();
          left -= d;
          if (!p.way.length) p.arrived(p);
        }
      }
    }
  };
// a road to the east, the shelter 4 m left of the bus
const h = { E: 100, N: 54, a: 0, key: 'a' },
  sim = { halts: () => [h], cars: new Set(), clock: 0 },
  eye = { E: 100, N: 70 },
  run = (s, look) => {
    for (let t = 0; t < s; t += 1 / 20) ((sim.clock += 1 / 20), tick(sim, folk, eye, false, O), step(1 / 20), look?.());
  };
run(1);
assert.equal(people.size, 3, 'three wait');
let most = 0;
for (let n = 0; n < 12; n++) {
  const v = { vr: 1 + (n % 3), x: 100, y: 50, rx: 94, ry: 50, an: 0, W: 2.5, sd: (n * 0.37) % 1, doors: true, ajar: 1, stop: h };
  sim.cars.add(v);
  const [[ex, ny]] = doors(v, 0.5, O);
  assert(ny > 51.5 && ny < 52 && ex > 100, 'the door is on the kerb side, at the front: ' + [ex, ny]);
  const before = new Set(people);
  run(11, () => {
    most = Math.max(most, people.size);
    // nobody walks through the bus
    for (const p of people) assert(!(Math.abs(p.E - 97) < 5.5 && p.N < 51 && p.N > 49), 'through the bus');
  });
  assert(
    [...before].some((p) => !people.has(p)),
    'somebody has got in',
  );
  assert(
    [...people].some((p) => !before.has(p)),
    'somebody has got out',
  );
  v.doors = false;
  sim.cars.delete(v);
  run(24);
}
assert(most <= 16, 'a crowd of ' + most);
eye.E = 900;
run(2);
assert.equal(all.size, 0);
run(30);
assert.equal(people.size, 0, people.size + ' left behind');
console.log('boarding ok, at most', most, 'people');
