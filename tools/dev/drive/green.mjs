// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/green.mjs: how long red lasts for each approach, and how soon the first of a queue moves when it is green
import { city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js');
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const dens = sim.busy(17),
  waits = [],
  reds = [],
  why = {};
for (const [x, y] of [
  [-2500, 0],
  [100, -1500],
  [600, 1000],
  [748, 2250],
  [3200, -800],
  [-1500, 900],
]) {
  // prettier-ignore
  sim.focus(x, y, 430, dens);
  for (let i = 0; i < 60; i++) sim.step(0.35);
  const ways = [...new Set([...sim.cars].map((v) => v.lane.way))].filter((w) => w.sig && !w.inner);
  for (const w of ways) {
    let n = 0,
      most = 0;
    for (let t = 0; t < 300; t += 0.25) ((n = net.light(w, sim.clock + t) === 0 ? n + 0.25 : 0), (most = Math.max(most, n)));
    reds.push(most);
  }
  const was = new Map(),
    open = [];
  let me = null, // --me: somebody sits in a queue behind another car, and the street is his while he does
    since = 0;
  for (let t = 0; t < 240; t += 1 / 15) {
    if (process.argv.includes('--me')) {
      since += 1 / 15;
      if (!me || !sim.cars.has(me) || since > 90 || !me.lane.way.sig) {
        me = [...sim.cars].find((v) => v.v < 0.3 && v.lane.way.sig && !v.lane.moto && v.lane.q.indexOf(v) === 1 && net.light(v.lane.way, sim.clock) === 0 && v.lane.way.len - v.p < 40) || null; // prettier-ignore
        since = 0;
        sim.driver.jam = 0;
      }
      sim.driver.at = me && { x: me.x, y: me.y, an: me.an, v: me.v };
    }
    sim.regulate(dens, () => false, false, 1 / 15);
    sim.step(1 / 15);
    for (const w of ways) {
      const l = net.light(w, sim.clock);
      if (l === 2 && was.get(w) === 0)
        for (const q of w.lanes)
          if (
            !q.moto &&
            (!me || q === me.lane) &&
            (me || !process.argv.includes('--me')) &&
            q.q[0]?.v < 0.3 &&
            w.len - q.q[0].p < w.stop + 9
          )
            open.push([q.q[0], t, w]);
      was.set(w, l);
    }
    for (let i = open.length - 1; i >= 0; i--) {
      const [v, t0, w] = open[i];
      if (v.v > 0.6 || t - t0 > 25 || !sim.cars.has(v)) {
        waits.push(t - t0);
        open.splice(i, 1);
      } else if (t - t0 > 3 && t - t0 < 3.07) {
        const k = v.block < 9 ? 'crossing' : v.ahead < 9 ? 'merging' : v.give < 9 ? 'person' : w.zebra.some((z) => z.s > v.p && z.s < v.p + 20 && net.busyZebra(z, sim.clock)) ? 'people' : v.clear < 4 ? 'behind another' : 'no room beyond'; // prettier-ignore
        why[k] = (why[k] || 0) + 1;
      }
    }
  }
}
waits.sort((a, b) => a - b);
reds.sort((a, b) => a - b);
const at = (l, k) => l[Math.floor((l.length - 1) * k)]?.toFixed(1);
console.log(`red: median ${at(reds, 0.5)} s, longest ${at(reds, 1)} s (${reds.length} approaches)`);
console.log(`green: ${waits.length} queues, first moves after ${at(waits, 0.5)} s, 80 % within ${at(waits, 0.8)} s, 95 % ${at(waits, 0.95)} s; later than 3 s: ${waits.filter((w) => w > 3).length}`, why); // prettier-ignore
process.exit(0);
