// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/flow.mjs E N [seconds]: how many cars a minute each approach of the junction there lets through,
// how long its first one stands at green, and what holds it
import { city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  [E, N, T = 600] = process.argv.slice(2).map(Number);
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const dens = sim.busy(17);
sim.focus(E, N, 430, dens);
for (let i = 0; i < 60; i++) sim.step(0.35);
const J = net.junctions.sort((a, b) => Math.hypot(a.x - E, a.y - N) - Math.hypot(b.x - E, b.y - N))[0],
  app = J.app.map((w) => ({ w, was: new Set(), out: 0, idle: 0, green: 0, why: {} }));
for (let t = 0; t < T; t += 1 / 15) {
  sim.regulate(dens, () => false, false, 1 / 15);
  sim.step(1 / 15);
  for (const a of app) {
    const now = new Set(a.w.lanes.filter((l) => !l.moto).flatMap((l) => l.q));
    for (const v of a.was) if (!now.has(v) && sim.cars.has(v)) a.out++;
    a.was = now;
    if (net.light(a.w, sim.clock) < 2) continue;
    a.green += 1 / 15;
    for (const l of a.w.lanes) {
      const v = l.moto ? null : l.q[0];
      if (!v || v.v > 0.4 || a.w.len - v.p > a.w.stop + 9) continue;
      a.idle += 1 / 15;
      const k = v.block < 9 ? 'crossing' : v.ahead < 9 ? 'merging' : v.give < 9 ? 'person' : a.w.zebra.some((z) => net.busyZebra(z, sim.clock)) ? 'people' : v.clear < 4 ? 'behind another' : 'no room beyond'; // prettier-ignore
      a.why[k] = (a.why[k] || 0) + 1 / 15;
    }
  }
}
console.log(`junction ${J.x.toFixed(0)},${J.y.toFixed(0)}, cycle ${J.cycle.toFixed(0)} s`);
for (const a of app)
  console.log(`  from ${((90 - (a.w.a1 * 180) / Math.PI + 540) % 360).toFixed(0)}°, class ${a.w.c}, ${a.w.lanes.filter((l) => !l.moto).length} lanes: ${((a.out * 60) / T).toFixed(1)} cars a minute; green ${a.green.toFixed(0)} s, the first stands ${a.idle.toFixed(0)} s of it`, Object.entries(a.why).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ')); // prettier-ignore
process.exit(0);
