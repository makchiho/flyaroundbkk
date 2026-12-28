// What is where: roads, elevated rail, trees and houses near the ear, gathered as the map arrives. All the rest of the sound comes over the line
// once the city is on show (LATER in js/mods.js); the cells tell of themselves only once, so this little has to listen from the first of them on.
import * as E from '../engine.js';
import { hooks } from '../hooks.js';
import { roads, roadPoint } from '../props.js';
import { O } from '../land/frame.js';
const { floor } = Math;
export const BIN = 125,
  trees = new Map(), // how many in each square of 125 m
  houses = new Map(), // key of the cell -> what the map says of its houses, for the rain on their roofs
  ways = new Map(), // their heights are above the ground, not above the sea
  came = { moves: 0 }; // goes up when houses come or go
export const spot = (x, z) => (floor(x / BIN) + 32768) * 65536 + floor(z / BIN) + 32768; // a number: thousands of words would have to be made for every cell
hooks.cell.push((cell, D) => {
  const k = cell.key,
    x = cell.mid.x - E.S / 2,
    z = cell.mid.z + E.S / 2,
    R = [];
  for (const r of roads(D)) {
    if (r.c > 6) continue;
    for (let i = 0; i < r.x.length; i += 2) {
      const p = roadPoint(cell, r, i);
      R.push(p[0], r.h ? r.h[i] : 0, p[1], r.c <= 4 ? 1 - r.c * 0.14 : 0.12);
    }
  }
  if (R.length) ways.set(k, Float32Array.from(R));
  if (D.a?.length) {
    const [west, north] = [x + O.x, cell.mid.z - E.S / 2 + O.z];
    houses.set(k, { cell, west, north, D: { a: D.a, b: D.b, ag: D.ag } });
    came.moves++;
  }
  if (D.t) {
    const T = new Map();
    for (let i = 0; i < D.t.length; i += 4) {
      const s = spot(x + (D.t[i] / 65535) * E.S, z - (D.t[i + 1] / 65535) * E.S);
      T.set(s, (T.get(s) || 0) + 1);
    }
    trees.set(k, T);
  }
});
hooks.drop.push((c) => (came.moves++, [trees, ways, houses].forEach((m) => m.delete(c.key))));
hooks.shift.push(() => [trees, ways].forEach((m) => m.clear()));
