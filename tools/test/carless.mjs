// node --import ./tools/dev/drive/hook-game.mjs tools/test/carless.mjs: on an island without cars (js/th/roadside/carless.js) nothing drives,
// and across the water in Krabi, counted the same way, there is traffic
import '../dev/drive/game.mjs';
import { country } from './city.mjs';
const J = new URL('../../js/', import.meta.url).href,
  [sim, net, { geo, frameOf }, engine] = await Promise.all(
    ['traffic/sim.js', 'traffic/net.js', 'land/frame.js', 'engine.js'].map((f) => import(J + f)),
  ),
  bad = [];
for (const [name, lon, lat, none] of [
  ['Phi Phi Don', 98.7745, 7.7405, true],
  ['Krabi', 98.913, 8.06, false],
]) {
  for (const k of [...net.edges.keys()]) sim.exit(k);
  engine.shift(...frameOf(...geo(lon, lat)));
  const { x, z, cells } = await country(lon, lat);
  for (const [c, d] of cells) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
  sim.focus(x, -z, 900, 1);
  let most = 0;
  for (let i = 0; i < 300; i++) {
    sim.regulate(1, () => false, i < 40, 1 / 15);
    sim.step(1 / 15);
    most = Math.max(most, sim.cars.size);
  }
  const awake = [...net.edges.values()].flat().filter((e) => e.on).length;
  console.log(`${name}: ${awake} streets awake, ${most} vehicles`);
  if (!awake) bad.push(name + ': no street awake, so nothing is proved');
  if (none ? most > 0 : !most) bad.push(`${name}: ${most} vehicles`);
}
console.log(bad.length ? 'NOT OK ' + bad.join('; ') : 'carless ok');
process.exit(bad.length ? 1 : 0);
