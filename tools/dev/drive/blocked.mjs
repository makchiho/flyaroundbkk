// What stands on the car lanes round Yaowarat, sorted by who can take it away. One place = one stretch of a lane in one go.
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/blocked.mjs [file.json]   (from the checkout)
//   through   the middle of the street runs through a house for more than 6 m, in at one side and out at the other: a passage or an error of the map
//   end       the street begins or ends inside a house
//   corner    the middle of the street clips a house for 6 m or less
//   edge      the middle is free, a house stands on the lane beside it: cut it back
//   building  the outline of a building that is modelled by itself (landmark, station, tower)
//   tree      a trunk on the lane
//   pier      a pier of a flyover, a railway or an expressway
//   ramp      deck or edge of a flyover lower than a car
import { writeFileSync } from 'node:fs';
import { play, solid, X, Z, city } from './game.mjs';
import { toCountry } from '../../../js/land/frame.js';
const J = new URL('../../../js/', import.meta.url).href,
  sim = await import(J + 'traffic/sim.js'),
  net = await import(J + 'traffic/net.js');
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
const P = [0, 0, 0, 0],
  M = [0, 0, 0, 0],
  groups = {};
let points = 0,
  hit = 0;
const house = (s) => s.house !== undefined && s.house >= 0,
  // houses on the middle of the street at s, a car's half width not counted
  middle = (w, s, y) => {
    net.at(w, s, 0, M);
    solid.load(M[0], -M[1], 8);
    return solid.inside(M[0], -M[1], 0.1, y + 0.4, 1.2).filter((q) => q.house !== undefined);
  };
for (const l of net.edges.values())
  for (const e of l) {
    const w = e.ways[0],
      L = w?.lanes.find((l) => !l.moto); // (streets too narrow for cars have none)
    if (!L) continue;
    let run = null;
    const close = () => {
      if (!run) return;
      const all = [...run.what],
        built = all.filter((s) => s.house !== undefined);
      let g;
      if (!built.length)
        g = all.some((s) => s.constructor.name === 'Post')
          ? 'tree'
          : all.some((s) => s.constructor.name === 'Box')
            ? 'pier'
            : 'ramp';
      else if (!built.some(house)) g = 'building';
      else if (!run.mid) g = 'edge';
      else if (run.a < 4 || run.b > w.len - 4) g = 'end';
      else g = run.mid * 3 > 6 ? 'through' : 'corner';
      const [x, z] = run.at,
        c = toCountry ? toCountry(x, z) : [x, z];
      (groups[g] ??= []).push({ at: [x, z].map((v) => +v.toFixed(1)), country: [c[0] ?? c.x, c[1] ?? c.z].map((v) => +(+v).toFixed(1)), wide: e.w, class: w.c, metres: Math.round(run.b - run.a) + 3, houses: built.length }); // prettier-ignore
      run = null;
    };
    for (let s = 2; s < w.len - 2; s += 3) {
      net.at(w, s, L.o, P);
      if (Math.hypot(P[0] - X, P[1] + Z) > 1500 || (e.h && P[2] > 1)) {
        close();
        continue;
      }
      points++;
      const [x, z, y] = [P[0], -P[1], P[2]],
        o = [0, 0, 0];
      solid.load(x, z, 12);
      solid.push(x, z, 0.8, y + 0.4, 1.2, o, false);
      if (Math.hypot(o[0], o[1]) <= 0.25) {
        close();
        continue;
      }
      hit++;
      run ??= { at: [x, z], a: s, b: s, mid: 0, what: new Set() };
      run.b = s;
      for (const q of solid.inside(x, z, 0.8, y + 0.4, 1.2)) run.what.add(q);
      if (middle(w, s, y).length) run.mid++;
    }
    close();
  }
const out = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
console.log(`${points} points, ${hit} blocked, ${out.reduce((n, [, l]) => n + l.length, 0)} places`);
for (const [g, l] of out) console.log(String(l.length).padStart(5), g, ' ', l.slice(0, 3).map((q) => q.at.join(',')).join('  ')); // prettier-ignore
if (process.argv[2])
  writeFileSync(
    process.argv[2],
    '{\n' + out.map(([g, l]) => `"${g}": [\n` + l.map((q) => JSON.stringify(q)).join(',\n') + '\n]').join(',\n') + '\n}\n',
  );
void play;
process.exit(0);
