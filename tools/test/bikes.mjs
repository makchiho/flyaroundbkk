// node --import ./tools/dev/drive/hook-game.mjs tools/test/bikes.mjs [-v]: motorbikes of the traffic keep their wheels at least 0.6 m inside the edge of the
// asphalt, in town and in the country, on main roads and in sois
import assert from 'node:assert/strict';
import '../dev/drive/game.mjs';
import { country, tile } from './city.mjs';
const D = new URL('../../js/', import.meta.url).href,
  [sim, net, { O, geo, frameOf }, engine] = await Promise.all(
    ['traffic/sim.js', 'traffic/net.js', 'land/frame.js', 'engine.js'].map((f) => import(D + f)),
  ),
  loud = process.argv.includes('-v');
let [bikes, bad] = [0, 0];
for (const [name, lon, lat] of [
  ['Yaowarat', 100.5095, 13.7405],
  ['Sukhumvit', 100.5601, 13.7373],
  ['Khao Lak', 98.2435, 8.657],
  ['Chiang Mai', 98.9853, 18.7883],
  ['Patong', 98.2965, 7.8935],
]) {
  // prettier-ignore
  for (const k of [...net.edges.keys()]) sim.exit(k);
  const [E, N] = geo(lon, lat),
    town = Math.abs(E) < 20000 && Math.abs(N) < 20000;
  engine.shift(...frameOf(E, N));
  const cells = town
    ? await tile(Math.floor((E + 25500) / 5000) + '_' + Math.floor((N + 30000) / 5000))
    : (await country(lon, lat)).cells;
  for (const [q, d] of cells) sim.enter({ ...q, wild: d.wild, key: q.cx + '_' + q.cy, cars: d.cars || [] }, net.minor(d));
  sim.focus(E - O.x, N + O.z, 900, sim.busy(18));
  const seen = new Map();
  for (let i = 0; i < 900; i++) {
    sim.step(0.1);
    if (i % 5 || i < 100) continue;
    for (const v of sim.cars) {
      // on its way along a street, neither turning nor going round somebody
      if (!v.lane.moto || v.ed < v.el || v.past || v.off || v.lane.way.len < 30) continue;
      const w = v.lane.way,
        p = sim.point(w, v.p, 0),
        o = Math.abs((v.y - p[1]) * Math.cos(p[3]) - (v.x - p[0]) * Math.sin(p[3])),
        room = w.e.w / 2 - o;
      if (!(seen.get(v)?.[0] < room)) seen.set(v, [room, w.e.w, w.e.c]);
    }
  }
  const l = [...seen.values()].sort((a, b) => a[0] - b[0]),
    // an alley two metres wide has less than that
    out = l.filter(([room, w]) => room < Math.min(0.6, w / 2 - 0.5));
  bikes += l.length;
  bad += out.length;
  if (loud) console.log(`${name}: ${l.length} motorbikes, the outermost ${l[0]?.map((v) => v.toFixed(2)).join(' / ')} (metres to the edge / width / kind of street), ${out.length} too far out`); // prettier-ignore
}
assert(bikes > 60, 'hardly a motorbike about');
assert(bad < 0.001 * bikes, bad + ' motorbikes on the edge of the road'); // in a sharp bend one may cut it a little
console.log(`bikes ok: ${bikes}`);
process.exit(0);
