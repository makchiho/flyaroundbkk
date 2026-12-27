// node tools/test/aside.mjs : no house stands on a main street (js/aside.js). Says `aside ok`
import assert from 'node:assert/strict';
import { aside } from '../../js/aside.js';
// a street along x through the middle of the first cell, 10 m wide, and houses at [x, y from its middle line, length, width]
const tile = (houses, c = 2, f = 0) => {
  const cells = Array.from({ length: 16 }, () => [0, 0, 0, 0, 0, 0, 0, 0]);
  cells[0][0] = houses.length;
  cells[0][5] = 1;
  return {
    c: cells,
    rn: [2],
    rf: [f],
    rc: [c],
    rw: [100],
    rx: [-6000, 6000],
    ry: [0, 0],
    bx: Uint16Array.from(houses, (h) => ((625 + h[0]) / 1250) * 65535),
    by: Uint16Array.from(houses, (h) => ((625 + h[1]) / 1250) * 65535),
    bl: Uint16Array.from(houses, (h) => h[2] * 50),
    bw: Uint16Array.from(houses, (h) => h[3] * 50),
    ba: new Uint16Array(houses.length),
  };
};
const north = (T, i) => (T.by[i] / 65535) * 1250 - 625;
let T = tile([
  [0, 9, 8, 12], // two metres into the street on the left
  [100, -9, 8, 12], // and on the right
  [200, 0, 6, 5], // right in it
  [300, 12, 8, 12], // where it belongs
  [400, 0, 40, 30], // a hall over the street, with no way through
  [500, 12, 40, 30], // one that reaches over it with its edge
]);
assert.deepEqual(aside(T), [3, 2]);
assert(Math.abs(north(T, 0) - 11) < 0.1 && Math.abs(north(T, 1) + 11) < 0.1, 'set back to the kerb, each on its own side');
assert.equal(T.bl[2], 0);
assert(Math.abs(north(T, 3) - 12) < 0.1 && T.bl[4] === 0);
assert(T.bw[5] > 1000 && T.bw[5] < 1250 && north(T, 5) - T.bw[5] / 100 > 4.2, 'the hall keeps what lies beside the street');
assert.deepEqual(aside(tile([[0, 9, 8, 12]], 5)), [0, 0], 'small lanes find their own way between the houses');
assert.deepEqual(aside(tile([[0, 0, 8, 12]], 2, 4)), [0, 0], 'under a bridge there is room for houses');
// the elevated stations of the city trains lie over the street on the map too; they are all Bangkok has of them, so they stay where they are
T = tile([[0, 0, 150, 27]]);
T.bk = Uint8Array.of(6);
T.bh = Uint16Array.of(22 * 20);
const was = [T.bx[0], T.by[0], T.bl[0], T.bw[0]];
assert.deepEqual(aside(T), [0, 0]);
assert.deepEqual([T.bx[0], T.by[0], T.bl[0], T.bw[0]], was, 'a station over the street stays');
assert.equal(T.up[0], 1, 'and is marked, to be lifted off the ground');
T.bh[0] = 6 * 20;
aside(T);
assert.equal(T.bl[0], 0, 'too low to drive through: left out');
// a long hall is none, if only its ends reach into streets: it loses these. (Here one street along x and the hall across it, turned by 90 degrees)
T = tile([[0, 40, 90, 17]]);
T.bk = Uint8Array.of(5);
T.bh = Uint16Array.of(13 * 20);
T.ba[0] = 32768;
aside(T);
assert(!T.up?.[0] && T.bl[0] > 3500 && T.bl[0] < 4500, 'a hall that ends in the street is cut, not lifted');
// a house at the south edge of a square, 9 m deep in a street that only the square next door has
T = tile([[0, -610, 20, 24]], 2, 4);
const next = [[0, 40, 12500, 40, 100]]; // decimetres
assert.deepEqual(aside(T), [0, 0]);
const before = north(T, 0);
assert.notDeepEqual(aside(T, next), [0, 0], 'a street next door counts');
assert(T.bl[0] === 0 || north(T, 0) !== before || T.bw[0] < 1200);
{
  const { fresh } = await import('../next-aside.mjs'),
    { DOOR } = await import('../../js/next/aside.js');
  assert.deepEqual(await fresh(), DOOR, 'js/next/aside.js is old: node tools/next-aside.mjs');
}
console.log('aside ok');
