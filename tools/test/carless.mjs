// node --import ./tools/dev/drive/hook-game.mjs tools/test/carless.mjs: on an island without cars (js/traffic/isles.js) nothing drives,
// and across the water in Krabi, counted the same way, there is traffic
import '../dev/drive/game.mjs';
import { country } from './city.mjs';
const J = new URL('../../js/', import.meta.url).href,
  [sim, net, { geo, frameOf }, engine] = await Promise.all(
    ['traffic/sim.js', 'traffic/net.js', 'land/frame.js', 'engine.js'].map((f) => import(J + f)),
  ),
  bad = [];
const SONG = (v) => v.k === 'pickup' && v.vr === 2,
  BIKE = (v) => v.k === 'moto';
// what may be on the road there, and whether anything must be
for (const [name, lon, lat, may] of [
  ['Phi Phi Don', 98.7745, 7.7405, null],
  ['Ko Lipe', 99.303, 6.489, BIKE],
  ['Ko Lan', 100.777, 12.917, (v) => BIKE(v) || SONG(v)],
  ['Krabi', 98.913, 8.06, () => true],
]) {
  for (const k of [...net.edges.keys()]) sim.exit(k);
  engine.shift(...frameOf(...geo(lon, lat)));
  const { x, z, cells } = await country(lon, lat);
  for (const [c, d] of cells) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
  sim.focus(x, -z, 900, 1);
  let most = 0;
  const wrong = {};
  for (let i = 0; i < 300; i++) {
    sim.regulate(1, () => false, i < 40, 1 / 15);
    sim.step(1 / 15);
    most = Math.max(most, sim.cars.size);
    for (const v of sim.cars) if (may && !may(v)) wrong[v.k] = (wrong[v.k] || 0) + 1;
  }
  const awake = [...net.edges.values()].flat().filter((e) => e.on).length;
  console.log(`${name}: ${awake} streets awake, ${most} vehicles`);
  if (!awake) bad.push(name + ': no street awake, so nothing is proved (is its map tile in th/map? else tools/dev/setup.sh NAME again)');
  if (may ? !most : most) bad.push(`${name}: ${most} vehicles`);
  if (Object.keys(wrong).length) bad.push(`${name}: ${JSON.stringify(wrong)}`);
}
console.log(bad.length ? 'NOT OK ' + bad.join('; ') : 'carless ok');
process.exit(bad.length ? 1 : 0);
