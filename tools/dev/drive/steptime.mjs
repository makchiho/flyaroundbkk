// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/steptime.mjs: what a step of the traffic costs, microseconds, at Siam and Phetchaburi
// Road at 17 h. To compare two versions run it in two checkouts, in turns, on a quiet machine
import { city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js');
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const dens = sim.busy(17);
for (const [name, E, N] of [
  ['Siam', 532, 170],
  ['Phetchaburi Road', -600, 1220],
]) {
  // prettier-ignore
  sim.focus(E, N, 430, dens);
  for (let i = 0; i < 60; i++) sim.step(0.35);
  const L = [];
  let cars = 0;
  for (let k = 0; k < 15 * 150; k++) {
    const t = performance.now();
    sim.regulate(dens, () => false, false, 1 / 15);
    sim.step(1 / 15);
    if (k > 450) L.push(performance.now() - t);
    cars = sim.cars.size;
  }
  L.sort((a, b) => a - b);
  const q = (p) => Math.round(L[Math.floor(L.length * p)] * 1000);
  console.log(
    `${name}: median ${q(0.5)}, 95 % ${q(0.95)}, 99 % ${q(0.99)} microseconds, ${cars} vehicles, ${(q(0.5) / cars || 0).toFixed(2)} each`,
  );
}
process.exit(0);
