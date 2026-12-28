// Streets that come, are tied together and wake bit by bit end up as if it had been done in one go; and a square let go in between leaves nothing behind:
//   node --import ./tools/dev/drive/hook-game.mjs tools/test/bits.mjs
import assert from 'node:assert/strict';
import { city } from '../dev/drive/game.mjs';
const sim = await import('../../js/traffic/sim.js'),
  net = await import('../../js/traffic/net.js'),
  cells = [];
for (const id of ['5_5', '5_6'])
  for (const [c, d] of await city.tile(id)) cells.push([{ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d)]);
const ways = () => [...net.edges.values()].flat().flatMap((e) => e.ways),
  told = () =>
    ways().map((w) => [
      w.sig && [w.sig.x, w.sig.y, w.sig.app.length],
      w.grp,
      w.stop,
      w.ahead,
      w.inner,
      w.zebra.map((z) => [z.s, z.when]),
    ]),
  slowly = (work, between = () => {}) => {
    let n = 0;
    while (!work.next().done) (n++, between(n));
    return n;
  },
  awake = () => {
    assert.equal(sim.alive(), ways().filter((w) => w.on).length, 'who is awake is known');
    for (const v of sim.cars) assert.ok(v.lane.way.on && !v.lane.way.dead, 'nobody is on a street that sleeps');
  };
for (const [c, s] of cells.slice(0, -4)) slowly(sim.entering(c, s));
assert.ok(slowly(sim.relinking()) > 10, 'the crossings are tied together in pieces');
let was = told();
assert.ok(was.some((q) => q[0]) && was.some((q) => q[5].length));
net.untie();
sim.relink();
assert.deepEqual(told(), was, 'the same crossings as in one go');
// under way: steps in between, squares that come, one that goes while the rest is being worked out
sim.focus(521, -25, 430, sim.busy(18));
awake();
for (let k = 0, x = 521; k < 8; k++) {
  x += 45;
  slowly(sim.focusing(x, -25, 430, sim.busy(18)), (n) => {
    if (n % 8 === 0) sim.step(1 / 30);
    if (k === 5 && n === 30) sim.exit(cells[3][0].key);
  });
  awake();
  const [c, s] = cells[cells.length - 4 + (k >> 1)];
  if (!(k & 1)) slowly(sim.entering(c, s), () => sim.step(1 / 60));
  slowly(sim.relinking(), (n) => {
    if (n % 8 === 0) sim.step(1 / 30);
    if (k === 6 && n === 20) sim.exit(cells[5][0].key);
  });
  was = told();
  net.untie();
  sim.relink();
  assert.deepEqual(told(), was, 'the same crossings as in one go, ' + k);
}
assert.ok(sim.cars.size > 200);
console.log('bit by bit: ok,', sim.cars.size, 'vehicles,', net.junctions.length, 'crossings with lights');
