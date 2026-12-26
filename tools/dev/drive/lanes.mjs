// how many points of the car lanes round Yaowarat lie inside something solid
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/lanes.mjs   (from the checkout)
import { play, solid, X, Z, city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href;
const sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js');
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const per = {},
  P = [0, 0, 0, 0],
  o = [0, 0, 0];
let spots = [];
for (const l of net.edges.values())
  for (const e of l) {
    const w = e.ways[0];
    if (!w) continue;
    const c = e.c;
    per[c] ??= [0, 0, 0];
    const L = w.lanes.find((l) => !l.moto) || w.lanes[0];
    if (!L) continue;
    let run = 0;
    for (let s = 2; s < w.len - 2; s += 3) {
      net.at(w, s, L.o, P);
      if (Math.hypot(P[0] - X, P[1] + Z) > 1500) continue;
      if (e.h && P[2] > 1) continue;
      solid.load(P[0], -P[1], 8);
      solid.push(P[0], -P[1], 0.8, P[2] + 0.4, 1.2, o, false);
      per[c][0]++;
      if (Math.hypot(o[0], o[1]) > 0.25) {
        per[c][1]++;
        if (!run) {
          per[c][2]++;
          spots.push([c, (P[0] - X).toFixed(0), (-P[1] - Z).toFixed(0), e.w.toFixed(1)].join(' '));
        }
        run = 1;
      } else run = 0;
    }
  }
console.log('class: points every 3 m, blocked, places');
console.log(per);
console.log(
  spots
    .filter((s) => +s.split(' ')[0] < 4.5)
    .slice(0, 40)
    .join(' | '),
);
process.exit(0);
