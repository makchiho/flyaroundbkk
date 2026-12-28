// node --import ./tools/dev/drive/hook-game.mjs tools/test/kerb.mjs [seconds] [--seed=n] [-c: by the corners] [-m: in the middle of a lane] [-v]: somebody on foot stands on the kerb, half a step from the carriageway,
// by streets of every width in town and at Bang Bua Thong. Does the traffic pass without touching them, and without stopping for nothing?
import assert from 'node:assert/strict';
import { city } from '../dev/drive/game.mjs';
const D = new URL('../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  T = +process.argv.slice(2).find((a) => a > 0) || 60,
  CORNER = process.argv.includes('-c'),
  ROAD = process.argv.includes('-m'),
  loud = process.argv.includes('-v'),
  H = 0.1,
  SEED = +(process.argv.find((a) => a.startsWith('--seed='))?.slice(7) || 11),
  R = 0.28; // half as wide as the shoulders
// the same dice every time: with other ones, --seed=, it must hold as well
let dice = SEED * 7919 + 1;
Math.random = () => ((dice = (dice * 48271) % 2147483647), dice / 2147483647);
let [touched, passed, stopped, places] = [0, 0, 0, 0];
const dens = sim.busy(17);
for (const [name, id, N] of [
  ['Bang Bua Thong', '2_9', 20],
  ['town', '5_6', 20],
]) {
  for (const k of [...net.edges.keys()]) sim.exit(k);
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
  const all = [...net.edges.values()].flat().filter((e) => e.len > 90 && e.c > 1.5 && e.c < 7 && !e.shut && !e.still && !(e.h?.[e.h.length >> 1] > 1)); // prettier-ignore
  const rest = [...net.edges.values()].flat().filter((e) => !all.includes(e));
  for (let n = 0; n < N; n++) {
    const e = all[Math.floor(((n + 0.5) / N) * all.length)],
      w = e.ways[n % e.ways.length],
      side = n & 2 ? 1 : -1,
      p = [...sim.point(w, CORNER ? w.len - 1 - (n % 5) * 2 : w.len * (0.3 + 0.4 * ((n * 0.37) % 1)), 0)],
      off = side * (ROAD ? e.w / 4 : e.w / 2 + [0.1, 0.3, 0.5][n % 3]),
      me = { x: p[0] - Math.sin(p[3]) * off, y: p[1] + Math.cos(p[3]) * off, h: p[2], r: 0.3 };
    // not where another street runs: that would be on the road
    let road = 1e9;
    for (const f of all.concat(rest))
      if (f !== e)
        for (let i = 1; i < f.X.length; i++) {
          const dx = f.X[i] - f.X[i - 1],
            dy = f.Y[i] - f.Y[i - 1],
            t = Math.max(0, Math.min(1, ((me.x - f.X[i - 1]) * dx + (me.y - f.Y[i - 1]) * dy) / (dx * dx + dy * dy || 1)));
          road = Math.min(road, Math.hypot(f.X[i - 1] + dx * t - me.x, f.Y[i - 1] + dy * t - me.y) - f.w / 2);
        }
    if (road < 0.1) continue;
    sim.focus(me.x, me.y, 330, dens);
    sim.guests.length = 0;
    sim.driver.at = { x: me.x, y: me.y, an: p[3], v: 0 };
    for (let i = 0; i < 30; i++) (sim.regulate(dens, () => true, false, 0.35), sim.step(0.35));
    for (const v of [...sim.cars]) if (Math.hypot(v.x - me.x, v.y - me.y) < 14) sim.leave(v);
    sim.guests.push(me);
    const hit = new Map(),
      was = new Map(),
      held = new Map();
    let gone = 0;
    const away = (q) => Math.hypot(...sim.point(q, q.len / 2, 0).slice(0, 2).map((c, i) => c - [me.x, me.y][i])) > 200; // prettier-ignore
    for (let t = 0; t < T; t += H) {
      sim.regulate(dens, away, false, H);
      sim.step(H);
      for (const v of sim.cars) {
        if (v.rx === undefined || Math.hypot(v.x - me.x, v.y - me.y) > 40) continue;
        const cx = (v.x + v.rx) / 2 - me.x,
          cy = (v.y + v.ry) / 2 - me.y,
          c = Math.cos(v.an),
          s = Math.sin(v.an),
          a = -(cx * c + cy * s), // how far the person is in front of its middle
          b = cx * s - cy * c;
        if (Math.abs(b) < 9 && was.get(v) > 0 && a <= 0) gone++;
        was.set(v, a);
        const d = Math.hypot(Math.max(0, Math.abs(a) - v.L / 2), Math.max(0, Math.abs(b) - v.W / 2));
        if (d < R && v.v > 0.3 && !(v.fade > 0.5)) hit.set(v, Math.max(hit.get(v) || 0, R - d));
        if (v.v < 0.3 && v.give < 6) held.set(v, (held.get(v) || 0) + H);
      }
    }
    const long = [...held.values()].filter((q) => q > 4).length;
    touched += hit.size;
    passed += gone;
    stopped += long;
    places++;
    if (loud && (hit.size || long)) console.log(`${name} c${e.c} w${e.w.toFixed(1)} ${off.toFixed(1)} at ${me.x.toFixed()},${me.y.toFixed()}, next road ${road.toFixed(1)}: ${gone} past, ${long} stood, touched by ${[...hit].slice(0, 6).map(([v, d]) => `${v.k}${v.lane.moto ? ' moto' : ''} ${d.toFixed(2)} at ${(v.v * 3.6).toFixed()}`).join(', ')}`); // prettier-ignore
  }
}
console.log(
  `${places} places, ${T} s each: ${passed} drove past, ${touched} touched whoever stands on the kerb, ${stopped} stopped for more than 4 s`,
);
assert(passed > places * T * 0.02, 'the traffic passes');
assert(touched <= (ROAD ? 3 : 1), 'the traffic brushes whoever stands on the kerb');
assert(ROAD || stopped <= places * 0.15, 'and does not stop for them');
console.log('kerb ok');
process.exit(0);
