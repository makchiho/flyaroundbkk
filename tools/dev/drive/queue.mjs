// how far somebody gets who keeps to a lane in town and waits like everybody else, and how long the longest wait is
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/queue.mjs [starts] [seconds] [E N of one place, and the way: degrees from north]
import { city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  [N = 12, T = 240, E, U, W = 0] = process.argv.slice(2).map(Number);
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const away = (w) => {
  const p = sim.point(w, w.len / 2, 0);
  return Math.hypot(p[0] - sim.driver.at.x, p[1] - sim.driver.at.y) > 260;
};
const dens = sim.busy(17),
  out = [];
for (let n = 0; n < N; n++) {
  // Yaowarat, Sathon, Phetchaburi Road, Victory Monument
  const [x, y] = E !== undefined ? [E, U] : [[-2500, 0], [100, -1500], [600, 1000], [748, 2250]][n % 4]; // prettier-ignore
  sim.focus(x, y, 430, dens);
  for (let i = 0; i < 60; i++) sim.step(0.35);
  const me = [...sim.cars]
    .filter(
      (v) =>
        ['sedan', 'taxi', 'hatch', 'suv', 'pickup'].includes(v.k) &&
        v.lane.way.c < 4 &&
        (E === undefined || (Math.cos(v.an - Math.PI / 2 + (W * Math.PI) / 180) > 0.8 && (v.h || 0) < 3)),
    )
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[E === undefined ? n >> 2 : n % 4];
  if (!me) continue;
  me.own = true;
  sim.driver.jam = 0;
  let [far, wait, most, px, py] = [0, 0, 0, me.x, me.y];
  for (let t = 0; t < T && sim.cars.has(me); t += 1 / 15) {
    if (Math.hypot(me.x - x, me.y - y) > 150 && Math.round(t * 15) % 75 === 0) sim.focus(me.x, me.y, 430, dens);
    sim.driver.at = { x: me.x, y: me.y, an: me.an, v: me.v };
    sim.regulate(dens, away, false, 1 / 15);
    sim.step(1 / 15);
    far += Math.hypot(me.x - px, me.y - py);
    [px, py] = [me.x, me.y];
    wait = me.v < 0.5 ? wait + 1 / 15 : 0;
    most = Math.max(most, wait);
  }
  out.push([Math.round(far), Math.round(most)]);
}
const mid = (k) => out.map((o) => o[k]).sort((a, b) => a - b)[out.length >> 1];
console.log(`${N} starts, ${T} s: median ${mid(0)} m, longest wait median ${mid(1)} s, worst ${Math.max(...out.map((o) => o[1]))} s; ${out.map((o) => o.join('/')).join(' ')}`); // prettier-ignore
