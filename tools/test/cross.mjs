// node --import ./tools/dev/drive/hook-game.mjs tools/test/cross.mjs [how many times at each place] [-v]: somebody walks or runs straight off the
// pavement and over the road without looking, at the place where everybody begins (js/play/spot.js) and in other streets. Does the traffic stop?
import assert from 'node:assert/strict';
import { city } from '../dev/drive/game.mjs';
const D = new URL('../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  { START } = await import(D + 'play/spot.js'),
  M = +process.argv.slice(2).find((a) => a > 0) || 25,
  loud = process.argv.includes('-v'),
  H = process.argv.includes('-s') ? 0.2 : 0.05, // -s: as on a slow machine
  R = 0.3;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  dens = sim.busy(16.5);
const count = (o, k) => (o[k] = (o[k] || 0) + 1);
// one place: from (x, y) in the direction (dx, dy), len metres
function times(name, x, y, dx, dy, len, o) {
  sim.guests.length = 0;
  sim.focus(x, y, 330, dens);
  sim.driver.at = { x, y, an: 0, v: 0 };
  for (let i = 0; i < 60; i++) (sim.regulate(dens, () => true, false, 0.35), sim.step(0.35));
  for (let n = 0; n < M; n++) {
    const pace = n % 3 ? 1.5 : 4.2,
      me = { x, y, h: 0, r: 0.45, vx: 0, vy: 0 };
    let i = 0;
    while (sim.cars.size && i++ < 40 + rnd() * 160) (sim.regulate(dens, () => false, false, H), sim.step(H));
    sim.guests.push(me);
    const met = new Set();
    let gone = 0,
      wait = 0,
      down = null;
    while (gone < len && !down && wait < 40) {
      // whoever has a car right before them stops walking, as the body does at a wall
      let shut = false;
      for (const v of sim.cars) {
        if (v.rx === undefined || Math.hypot(v.x - me.x, v.y - me.y) > 20) continue;
        if (v.v > 2 && (me.x - v.x) * v.fx + (me.y - v.y) * v.fy > 0) met.add(v);
        const cx = (v.x + v.rx) / 2 - me.x, cy = (v.y + v.ry) / 2 - me.y, c = Math.cos(v.an), s = Math.sin(v.an), a = -(cx * c + cy * s), b = cx * s - cy * c, d = Math.hypot(Math.max(0, Math.abs(a) - v.L / 2), Math.max(0, Math.abs(b) - v.W / 2)); // prettier-ignore
        if (d < R && a > v.L / 2 - 0.5 && v.v > 1.2 && !(v.fade > 0.5)) down = v;
        const qx = -cx + dx * 0.5, qy = -cy + dy * 0.5, a2 = qx * c + qy * s, b2 = -qx * s + qy * c; // prettier-ignore
        if (Math.hypot(Math.max(0, Math.abs(a2) - v.L / 2), Math.max(0, Math.abs(b2) - v.W / 2)) < R) shut = true;
      }
      me.vx = shut ? 0 : dx * pace;
      me.vy = shut ? 0 : dy * pace;
      me.x += me.vx * H;
      me.y += me.vy * H;
      gone += shut ? 0 : pace * H;
      wait += shut ? H : 0;
      sim.regulate(dens, () => false, false, H);
      sim.step(H);
    }
    count(o, 'times');
    if (met.size) count(o, 'with cars coming');
    if (down) (count(o, pace > 3 ? 'ran' : 'walked'), loud && console.log(`${name}: ${down.k} ${(down.v * 3.6).toFixed()} km/h after ${gone.toFixed(1)} m at ${pace} m/s`)); // prettier-ignore
    if (wait >= 40) count(o, 'stuck');
    sim.guests.length = 0;
  }
}
const load = async (...ids) => {
  for (const k of [...net.edges.keys()]) sim.exit(k);
  for (const id of ids)
    for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
};
const a = {},
  b = {};
await load('5_5', '5_6');
const [E, N, yaw] = START;
for (const turn of [0, 0.5, -0.5, 1, -1]) times('START ' + turn, E, N, Math.sin(yaw + turn), Math.cos(yaw + turn), 32, a);
const all = [...net.edges.values()].flat().filter((e) => e.len > 90 && e.c > 0.5 && e.c < 6 && !e.shut && !e.still && !(e.h?.[e.h.length >> 1] > 1)); // prettier-ignore
for (let n = 0; n < 12; n++) {
  const e = all[Math.floor(((n + 0.5) / 12) * all.length)],
    w = e.ways[0],
    p = [...sim.point(w, w.len * 0.5, 0)],
    s = n & 1 ? 1 : -1,
    off = s * (e.w / 2 + 1.6);
  times(`c${e.c} w${e.w.toFixed()}`, p[0] - Math.sin(p[3]) * off, p[1] + Math.cos(p[3]) * off, s * Math.sin(p[3]), -s * Math.cos(p[3]), e.w + 3.2, b); // prettier-ignore
}
console.log('where everybody begins', JSON.stringify(a), 'other streets', JSON.stringify(b));
// (measured over 3000: one in some 500 is touched, by a bus or a motorbike at 5 to 19 km/h; four would be a fault)
assert((a.walked || 0) + (b.walked || 0) <= 3, 'whoever walks over the road is knocked down');
assert((a.ran || 0) + (b.ran || 0) <= (a.times + b.times) * 0.04, 'whoever runs over the road is knocked down');
console.log('cross ok');
process.exit(0);
