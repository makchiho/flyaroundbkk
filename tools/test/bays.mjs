// node tools/test/bays.mjs : where a place has cut an island of the map down below the sea there is water for boats and swimmers, too
import assert from 'node:assert/strict';
import * as H from '../../js/land/height.js';
import { use, touched } from '../../js/th/pads.js';
import { geo } from '../../js/land/frame.js';
import { list } from '../../js/th/list.js';
import './city.mjs'; // files from the disk
use(list);
for (const [name, lon, lat, R] of [
  ['Ko Tapu', 98.5013, 8.2746, 260],
  ['Maya Bay', 98.766, 7.6785, 900],
]) {
  const [E, N] = geo(lon, lat);
  await H.need(E - R, N - R, E + R, N + R);
  let sea = 0,
    cut = 0,
    land = 0;
  for (let n = N - R; n <= N + R; n += 13)
    for (let e = E - R; e <= E + R; e += 13) {
      const h = H.sample(e, n, 0),
        w = H.S.water,
        at = `${name} ${Math.round(e - E)}, ${Math.round(n - N)}`;
      assert.equal(H.water(e, n), w, 'water() and sample() differ: ' + at);
      assert(h > -0.01 || w !== null, 'a dry hole below the sea: ' + at);
      if (w === null) {
        land++;
        assert(H.kind(e, n) !== 9, 'water on dry land: ' + at);
        continue;
      }
      sea++;
      assert.equal(H.kind(e, n), 9, 'no water in the cover: ' + at);
      if (touched(e, n) && H.shoreAt(e, n) <= 0) (cut++, assert.equal(H.waterKind(e, n), 1, 'not the sea: ' + at));
    }
  console.log(`${name}: ${sea} points of sea, ${cut} of them land on the map, ${land} on land`);
  assert(sea > 100 && cut > 20 && land > 20);
}
// the coarse land takes a place on by the mesh: a wide hill nearly whole, a small terrace hardly, and nothing sinks below the sea
{
  const spot = (r, y) => use([{ id: 'test', lon: 98.95, lat: 18.79, yaw: 0, level: 300, pads: [{ x: 0, z: 0, r, y, soft: 5 }] }]),
    [E, N] = geo(98.95, 18.79),
    up = (step) => H.levelled(E, N, 300, step) - 300;
  spot(400, 100);
  assert(Math.abs(up(312.5) - 100) < 1, 'a wide hill');
  spot(20, 100);
  assert(up(312.5) > 0 && up(312.5) < 12, 'a small terrace is no pyramid: ' + up(312.5));
  spot(400, -900);
  assert(H.levelled(E, N, 300, 78) > 0.05, 'dry land stays dry');
  use([]);
  assert.equal(H.levelled(E, N, 300, 312.5), 300);
}
// high ground behind a beach comes down to the water as a slope, at Promthep: no wall in the wash of the waves
{
  const [E, N] = [-242050, -662126];
  await H.need(E - 200, N - 200, E + 200, N + 200);
  for (let n = N; n < N + 12; n += 2) {
    const h = H.sample(E, n, 0, false),
      s = -H.S.shore;
    assert(s < 0.5 || h < 0.4 + s * 0.6, `a wall by the water: ${h.toFixed(1)} m high, ${s.toFixed(1)} m from it`);
  }
}
// before a fine tile has come, or where it never does, the ground of a place is level all the same: the great stair of Phra Pathom Chedi lay buried
{
  const [E, N] = geo(100.060113, 13.819672),
    all = H.tile(...H.tileOf(E, N));
  use(list);
  await H.rough();
  await H.loadMid(...H.midOf(E, N));
  assert(!all, 'this has to be asked before the tile is there');
  for (const d of [0, 60, 110]) assert(Math.abs(H.sample(E + d, N) - 6.6) < 0.05, `${d} m from the chedi ${H.sample(E + d, N)} m, not 6.6`);
}
{
  // the causeway to the Big Buddha of Samui lies a little above the sea, not on the 13 m that the survey has there; the ground beside it agrees
  const [e, n] = [-49064, -462042];
  await H.need(e - 100, n - 100, e + 100, n + 100);
  const g = H.even(e, n);
  assert(g > 0.9 && g < 3 && H.at(e, n) < g, 'causeway ' + g);
}
console.log('bays ok');
