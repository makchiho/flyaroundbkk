// node --import ./tools/dev/drive/hook-game.mjs tools/test/standing-player.mjs [seconds] [-v]: somebody has just got into a tuk-tuk and stands in the slow lane.
// Does the traffic see it, wait, and drive round without touching it? Real streets, one step per 100 ms as on slow machines.
import assert from 'node:assert/strict';
import { city } from '../dev/drive/game.mjs';
const D = new URL('../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  { geo } = await import(D + 'land/frame.js'),
  T = +process.argv.slice(2).find((a) => a > 0) || 600,
  loud = process.argv.includes('-v'),
  H = 0.1;
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
// metres two boxes lie in one another, seen from above; 0 when apart
const inside = (a, b) => {
  let best = 1e9;
  for (const q of [a.an, a.an + Math.PI / 2, b.an, b.an + Math.PI / 2]) {
    const ux = Math.cos(q),
      uy = Math.sin(q),
      half = (o) => Math.abs(Math.cos(o.an - q)) * o.hl + Math.abs(Math.sin(o.an - q)) * o.hw;
    best = Math.min(best, half(a) + half(b) - Math.abs((a.x - b.x) * ux + (a.y - b.y) * uy));
    if (best <= 0) return 0;
  }
  return best;
};
const dens = sim.busy(17);
let [touched, passed, stuck, places, deepest] = [0, 0, 0, 0, 0];
const PLACES = [['Henri Dunant Road', ...geo(100.5353, 13.7383)], ['Yaowarat', -2500, 0], ['Sathon', 100, -1500], ['Phetchaburi Road', 600, 1000], ['Victory Monument', 748, 2250], ['Sukhumvit', ...geo(100.5601, 13.7373)]]; // prettier-ignore
for (const [name, x, y] of PLACES)
  for (const [skew, off] of [
    [0, 0],
    [0.25, 0.5],
  ]) {
    // prettier-ignore
    sim.focus(x, y, 430, dens);
    sim.foreign.length = 0;
    for (let i = 0; i < 60; i++) sim.step(0.35);
    // the slow lane of the nearest street with more than one, well away from its ends
    let best = null;
    for (const w of new Set([...sim.cars].map((v) => v.lane.way))) {
      const L = w.lanes.filter((q) => !q.moto);
      if (w.e.c > 4.5 || w.len < 90 || !L.length) continue;
      const lane = L.sort((a, b) => Math.abs(b.o) - Math.abs(a.o))[0],
        p = sim.point(w, w.len * 0.5, lane.o),
        d = Math.hypot(p[0] - x, p[1] - y) - (L.length > 1 ? 100 : 0);
      if (p[2] < 2 && (!best || d < best.d)) best = { d, w, lane, p: [...p], n: L.length };
    }
    const { p, w, n } = best,
      me = { x: p[0] - Math.sin(p[3]) * off, y: p[1] + Math.cos(p[3]) * off, h: p[2], an: p[3] + skew, hl: 1.5, hw: 0.72, v: 0 };
    for (const v of [...sim.cars]) if (Math.hypot(v.x - me.x, v.y - me.y) < 14) sim.leave(v);
    sim.foreign.push(me);
    const hit = new Map(),
      side = new Map(),
      wait = new Map();
    let gone = 0,
      most = 0;
    const away = (q) =>
      Math.hypot(
        ...sim
          .point(q, q.len / 2, 0)
          .slice(0, 2)
          .map((c, i) => c - [me.x, me.y][i]),
      ) > 260;
    for (let t = 0; t < T; t += H) {
      sim.driver.at = { x: me.x, y: me.y, an: me.an, v: 0 };
      sim.regulate(dens, away, false, H);
      sim.step(H);
      for (const v of sim.cars) {
        const dx = v.x - me.x,
          dy = v.y - me.y;
        if (dx * dx + dy * dy > 3600 || v.an === undefined || Math.abs((v.h || 0) - me.h) > 2.5) continue;
        const a = dx * Math.cos(p[3]) + dy * Math.sin(p[3]);
        if (v.lane.way.e === w.e && Math.cos(v.an - p[3]) > 0) {
          if (side.get(v) < 0 && a > 4) gone++;
          if (Math.abs(a) > 4) side.set(v, a);
          if (a < 0 && a > -14 && v.v < 0.3 && Math.abs(dy * Math.cos(p[3]) - dx * Math.sin(p[3])) < 1.6) {
            wait.set(v, (wait.get(v) || 0) + H);
            most = Math.max(most, wait.get(v));
          }
        }
        if (Math.abs(a) > 14) continue;
        const L = v.L,
          c = { x: (v.x + v.rx) / 2, y: (v.y + v.ry) / 2, an: v.an, hl: (L || 4.4) / 2, hw: (v.W || 1.7) / 2 },
          d = inside(me, c);
        if (d > 0.02 && !(v.fade > 0.5)) hit.set(v, Math.max(hit.get(v) || 0, d));
      }
    }
    touched += hit.size;
    deepest = Math.max(deepest, ...hit.values());
    passed += gone;
    places++;
    if (most > 40) stuck++;
    if (loud || hit.size) console.log(`${name}, ${n} lanes, ${skew ? 'askew' : 'straight'} at ${Math.round(me.x)},${Math.round(me.y)}: ${gone} drove past, ${hit.size} touched it${hit.size ? ' (' + [...hit].slice(0, 5).map(([v, d]) => `${v.k} ${d.toFixed(2)} m${v.lane.moto ? ' moto' : ''}${v.lane.way.e === w.e ? '' : ' from another street'}${v.past ? ' going round' : ''}`).join(', ') + ')' : ''}, longest wait behind it ${most.toFixed(0)} s`); // prettier-ignore
  }
console.log(
  `${places} places, ${T} s each: ${passed} drove past, ${touched} touched the standing player, ${stuck} places where somebody waited more than 40 s`,
);
// About one in two thousand, a long bus that comes round a corner, brushes past with up to ten centimetres. (No fixed dice here: it differs from run to run)
assert(
  touched <= 3 && deepest < 0.15,
  `the traffic runs into a standing player: ${touched} times, up to ${deepest.toFixed(2)} m`,
);
assert(passed > places * T * 0.02, 'and it still gets past');
console.log('standing player ok');
