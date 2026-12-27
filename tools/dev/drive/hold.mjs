// who stands longest near a place though the way ahead is free, and what the simulation says holds him
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/hold.mjs E N [seconds]   (metres of Bangkok's plan)
import { city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  [x, y, T] = [+process.argv[2], +process.argv[3], +process.argv[4] || 240];
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const dens = sim.busy(17);
sim.focus(x, y, 430, dens);
for (let i = 0; i < 60; i++) sim.step(0.35);
const still = new Map(),
  worst = new Map();
sim.driver.at = { x, y, an: 0, v: 9 };
for (let t = 0; t < T; t += 1 / 15) {
  sim.regulate(dens, () => false, false, 1 / 15);
  sim.step(1 / 15);
  for (const v of sim.cars) {
    if (Math.hypot(v.x - x, v.y - y) > 170) continue;
    const s = v.v < 0.3 ? (still.get(v) || 0) + 1 / 15 : 0;
    still.set(v, s);
    // only the first of a queue
    if (s < 25 || v.lane.q[0] !== v) continue;
    const w = v.lane.way,
      e = v.path.map((l) => `${l.way.len.toFixed(0)}m/${l.q.length}`).join(' '),
      n = (q) => (q === undefined || q > 99 ? '-' : q.toFixed(1));
    if (s > (worst.get(w)?.[0] || 0))
      worst.set(w, [s, `${s.toFixed(0)} s ${v.k} at ${v.x.toFixed(0)},${v.y.toFixed(0)} c${w.c} rest ${(w.len - v.p).toFixed(1)} sig ${w.sig ? 1 : 0} clear ${n(v.clear)} block ${n(v.block)} ahead ${n(v.ahead)} give ${n(v.give)} held ${n(v.held)} zebra ${w.zebra.length} next ${e}`]); // prettier-ignore
  }
}
for (const [, [, l]] of [...worst].sort((a, b) => b[1][0] - a[1][0]).slice(0, 8)) console.log(l);
