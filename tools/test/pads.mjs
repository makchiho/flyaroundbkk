// node tools/test/pads.mjs : level ground and cleared outlines of the places made by hand
import assert from 'node:assert/strict';
import { geo } from '../../js/land/frame.js';
import { site } from '../../js/th/site.js';
import { flow, kept, level, lift, relief, reliefs, use } from '../../js/th/pads.js';
const raw = (E, N) => 50 + E * 0.1 - N * 0.02 + 5 * Math.sin(E / 30),
  place = {
    id: 'test',
    lon: 98.95,
    lat: 18.79,
    yaw: 30,
    pads: [
      { x: 0, z: 0, r: 30 },
      { x: 100, z: 0, w: 20, d: 60, turn: 90, y: 2, soft: 4 },
    ],
    clear: [[[-40, -40], [40, -40], [40, 40], [-40, 40]], { poly: [[90, -5], [110, -5], [110, 5], [90, 5]], roads: true }], // prettier-ignore
  },
  s = site(place),
  y0 = raw(s.E, s.N),
  h = (x, z) => {
    const [E, N] = s.toCountry(x, z);
    return level(E, N, raw(E, N), raw, () => true);
  },
  k = (x, z, what) => kept(...s.toCountry(x, z), what);
use([place]);
assert.deepEqual([s.E, s.N], geo(98.95, 18.79));
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} is not ${b}`);
near(h(0, 0), y0);
near(h(-20, 20), y0);
near(h(39, 0), raw(...s.toCountry(39, 0))); // beyond the slope beside the pad the land is as it was
near(h(100, 0), y0 + 2);
near(h(125, 8), y0 + 2); // turned by a quarter its long side runs along x
near(h(100, 25), raw(...s.toCountry(100, 25)));
for (let x = 25; x < 45; x += 0.25) assert(Math.abs(h(x, 0) - h(x + 0.25, 0)) < 1.2, 'no step at the edge');
assert(!k(0, 0, 'house') && !k(39, 39, 'tree') && k(41, 0, 'house') && k(0, 0, 'road') && !k(100, 0, 'road'));
assert(kept(0, 0, 'house') && level(0, 0, 7, raw) === 7);
// a place on a shore says how high it is, and a cap digs but does not fill
const hill = (E, N) => (site(place).toPlace(E, N)[0] > 0 ? 20 : 1);
use([{ ...place, level: 2.4, pads: [{ x: 0, z: 0, r: 30, cap: true }], clear: [] }]);
near(
  level(...s.toCountry(10, 0), 20, hill, () => true),
  2.4,
);
near(
  level(...s.toCountry(-10, 0), 1, hill, () => true),
  1,
);
use([]);
assert(k(0, 0, 'house'));
// a place that shapes its ground: the river bed of Sam Phan Bok, dry and in the rains
{
  const { place: bok } = await import('../../js/th/sam-phan-bok/place.js'),
    R = await import('../../js/th/sam-phan-bok/rock.js'),
    b = site(bok),
    at = (x, z) => b.toCountry(x, z);
  use([bok]);
  await reliefs(b.E - 2000, b.N - 2000, b.E + 2000, b.N + 2000);
  assert(R.tideOf(45) < 0.5 && R.tideOf(255) > 5, 'low in February, high in September');
  R.setTide(0);
  let holes = 0, dry = 0; // prettier-ignore
  for (let x = -150; x < 50; x += 5)
    for (let z = -100; z < 60; z += 5) {
      const r = relief(...at(x, z), true);
      if (!r || r.part < 0.99) continue;
      assert(r.y > 100 && r.y < 122, 'a river bed');
      if (r.water > r.y) holes++;
      else dry++;
    }
  assert(holes > 40 && dry > holes, `${holes} spots under water, ${dry} dry`);
  assert(flow(...at(-900, 600)) === undefined || flow(...at(-900, 600)) === null);
  R.setTide(6);
  assert(relief(...at(-30, 10)).water >= 118 - 1e-9, 'under the brown river');
  use([]);
}
// what the pads of a place add at its own origin: the later wins, a soft edge counts in part, a cap only takes away
const box = (y, o) => ({ x: 0, z: 0, r: 10, y, ...o });
near(lift({}), 0);
near(lift({ pads: [box(4)] }), 4);
near(lift({ pads: [box(4), box(-2)] }), -2);
near(lift({ pads: [box(4, { x: 14, soft: 8 })] }), 2);
near(lift({ pads: [box(4, { cap: true })] }), 0);
// where two pads overlap the later one counts: none may lift the ground out of the water of a pool that was dug before it
{
  const { list } = await import('../../js/th/list.js');
  for (const { id } of list) {
    const { place: p } = await import(`../../js/th/${id}/place.js`),
      b = site(p),
      flat = () => p.level ?? 0;
    for (const [i, w] of (p.pads || []).entries()) {
      if ((w.pool ?? null) === null || i === p.pads.length - 1) continue;
      const X = w.poly ? w.poly.map((q) => q[0]) : [w.x - (w.r || w.w), w.x + (w.r || w.w)],
        Z = w.poly ? w.poly.map((q) => q[1]) : [w.z - (w.r || w.w), w.z + (w.r || w.w)],
        [x0, x1, z0, z1] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)],
        d = Math.max(0.5, Math.sqrt((x1 - x0) * (z1 - z0)) / 60),
        wet = [];
      const heights = (pads) => {
        use([{ ...p, pads, relief: undefined }]);
        const out = [];
        for (let x = x0; x <= x1; x += d) for (let z = z0; z <= z1; z += d) { const q = b.toCountry(x, z); out.push([x, z, level(...q, flat(), flat, () => true)]); } // prettier-ignore
        return out;
      };
      const before = heights(p.pads.slice(0, i + 1)),
        after = heights(p.pads),
        top = flat() + w.pool;
      before.forEach((q, k) => q[2] < top - 0.05 && wet.push([...q, after[k][2] > top]));
      const lost = wet.filter((q) => q[3]);
      if (lost.length > wet.length * 0.02) console.log(`${id}: a later pad lifts ${Math.round((lost.length / wet.length) * 100)} % of the pool of pad ${i} out of its water, as at x ${lost[0][0].toFixed(0)}, z ${lost[0][1].toFixed(0)}`); // prettier-ignore
    }
  }
  use([]);
}
// how long a million questions take where there are no places
const t = performance.now();
let n = 0;
for (let i = 0; i < 1e6; i++) n += level(i, i * 3, 1, raw);
assert(n === 1e6);
console.log('pads ok,', Math.round(performance.now() - t), 'ns a question');
