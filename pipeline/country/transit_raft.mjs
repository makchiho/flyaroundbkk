// The raft of bamboo on the Mae Klong at Umphang (js/th/umphang-rafts): along the middle of the river as the land data has it.
//   node pipeline/country/transit_raft.mjs           after transit_water.py and transit_piers.mjs
// Writes one route into js/th/transit/data/water.json, in the form of the others.
import { readFile, writeFile } from 'node:fs/promises';
import { geo } from '../../js/land/frame.js';
import { place } from '../../js/th/umphang-rafts/place.js';
import { RIVER, UP, DOWN } from '../../js/th/umphang-rafts/river.js';
const file = new URL('../../js/th/transit/data/water.json', import.meta.url);
const ID = 'umphang', D = JSON.parse(await readFile(file, 'utf8')); // prettier-ignore
const [E, N] = geo(place.lon, place.lat),
  way = RIVER.slice(UP.at, DOWN.at + 1).map(([x, z]) => [E + x, N - z]),
  tenth = way.map((p) => p.map((v) => Math.round(v * 10))),
  row = (k) => tenth.map((p, i) => (i ? p[k] - tenth[i - 1][k] : p[k])),
  x = row(0),
  y = row(1),
  long = Math.floor(x.slice(1).reduce((s, v, i) => s + Math.hypot(v, y[i + 1]) / 10, 0)),
  one = (v) => Math.round(v * 10) / 10,
  // `out`: from the bank to the water, east to north; the land is reached 8.1 m behind the middle of the raft
  stop = (s, q) => [s, q.th, q.en, one(E + q.land[0]), one(N - q.land[1]), q.out, 0, 0];
const route = { id: ID, th: 'ล่องแพแม่กลอง อุ้มผาง', en: 'Raft on the Mae Klong', kind: 'raft', x, y, stops: [stop(0, UP), stop(long, DOWN)], boats: 1, phase: 0 }; // prettier-ignore
D.routes = [...D.routes.filter((r) => r.id !== ID), route];
await writeFile(file, JSON.stringify(D));
console.log(route);
