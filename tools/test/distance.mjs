// node tools/test/distance.mjs : the far view of a frame (js/distance.js) and which frames are held for an eye that travels (js/horizon.js)
import assert from 'node:assert/strict';
globalThis.self = { name: '', postMessage() {} };
globalThis.document ??= { baseURI: 'file:///' };
const { distance } = await import('../../js/distance.js');
const { ribbons } = await import('../../js/worker.js');
const at = (E, N) => 300 + 40 * Math.sin(E / 900) + N / 1000;
// two houses and three roads round the middle of frame -2, -7: country metres -160000, 560000
const farView = async () => ({
  bytes: 1,
  sky: {
    x: [10, -39000],
    y: [20, 39000],
    l: [2000, 2000],
    w: [1000, 1000],
    a: [0, 9],
    h: [900, 900],
    c: [1, 2],
    b: [0, 0],
    k: [4, 5],
  },
  major: {
    n: [2, 3, 2],
    c: [0, 1, 8],
    f: [0, 16 | 4, 0],
    w: [220, 140, 40],
    x: [-3000, 3000, 0, 500, 1000, 0, 100],
    y: [0, 0, 100, 100, 100, 6000, 9000],
    h: [0, 0, 0, 24, 0, 0, 0],
  },
});
const D = await distance(-2, -7, { farView, at }, { ribbons, worth: (L) => L });
assert.equal(Object.keys(D.sky).length, 2);
for (const [k, q] of Object.entries(D.sky)) {
  const [a, b] = k.split('_').map(Number),
    E = -25500 + 5000 * (a + q.a[0] / 65535),
    N = -30000 + 5000 * (b + q.a[1] / 65535);
  assert(Math.abs(q.ag[0] - at(E, N)) < 0.5, 'a house stands on the ground');
}
{
  // the 45 m of a house of the map give way to a place that builds something else there
  const asked = [],
    { sky } = await distance(-2, -7, { farView, at, looms: (E, N, high) => (asked.push([E, N, high]), E > -170000) }, { ribbons, worth: (L) => L }); // prettier-ignore
  assert.deepEqual(asked, [[-159990, 560020, 45], [-199000, 599000, 45]]); // prettier-ignore
  assert.equal(Object.keys(sky).length, 1, 'one of the two is left out');
  // and at the real places: the Big Buddha's box goes, the great chedi's stays, for that is seen from beyond the reach of its place
  const { looms } = await import('../../js/th/pads.js'),
    { geo } = await import('../../js/land/frame.js'),
    PLACES = Object.values(await import('../../js/th/list.js')).find(Array.isArray),
    of = (id) => geo(...['lon', 'lat'].map((k) => PLACES.find((p) => p.id === id)[k]));
  assert.equal(looms(...of('big-buddha'), 45), false);
  assert.equal(looms(...of('nakhon-pathom'), 121), true);
  assert.equal(looms(...of('nakhon-pathom'), 5), false);
}
const roads = Object.values(D.major);
assert(roads.length >= 2 && roads.some((r) => r.d));
for (const { g } of roads)
  if (g)
    for (let i = 0; i < g.p.length; i += 3)
      assert(Math.abs(g.p[i + 1] - at(-160000 + g.p[i], 560000 - g.p[i + 2])) < 6, 'and a road lies on it');
// ---- what is held ----
const { country } = await import('../../js/country.js'),
  { list, follow, stat } = await import('../../js/horizon.js');
country.on = true;
const all = [];
for (let Z = -12; Z < 12; Z++) for (let X = -6; X < 8; X++) all.push(X + '_' + Z);
list(all);
let here = 0,
  most = 0;
const put = () => (here++, () => here--),
  ask = async () => ({ sky: {}, major: {} });
for (let i = 0; i < 900; i++) {
  follow({ x: i * 600 - 200000, z: 300000 * Math.sin(i / 60) }, 1e9, ask, put);
  await null;
  await null;
  most = Math.max(most, here);
}
assert(most <= 6 && here === stat.held, `never more than a few frames: ${most}`);
console.log('distance ok, at most', most, 'frames held');
