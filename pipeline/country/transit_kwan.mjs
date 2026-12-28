// The boat from the shore of Phayao to the temple in the lake (js/th/tilok-aram). No ferry of the open map runs there: a straight way over open water.
//   node pipeline/country/transit_kwan.mjs           after transit_water.py and transit_piers.mjs
// Writes one route into js/th/transit/data/water.json, in the form of the others.
import { readFile, writeFile } from 'node:fs/promises';
import { geo } from '../../js/land/frame.js';
import { place, W } from '../../js/th/tilok-aram/place.js';
const file = new URL('../../js/th/transit/data/water.json', import.meta.url);
const ID = 'kwan', D = JSON.parse(await readFile(file, 'utf8')); // prettier-ignore
// the shore as th/land has it, sixty metres north of where Uncle Pon keeps his boat; the quay of the island is its side towards the town
const [E, N] = geo(place.lon, place.lat),
  TOWN = [-71294, 599500],
  ISLE = [E + W + 1.6, N],
  way = [[TOWN[0] - 20, TOWN[1]], [TOWN[0] - 90, TOWN[1] + 12], [ISLE[0] + 90, ISLE[1] - 45], [ISLE[0] + 20, ISLE[1]]], // prettier-ignore
  tenth = way.map((p) => p.map((v) => Math.round(v * 10))),
  row = (k) => tenth.map((p, i) => (i ? p[k] - tenth[i - 1][k] : p[k])),
  x = row(0),
  y = row(1),
  long = Math.floor(x.slice(1).reduce((s, v, i) => s + Math.hypot(v, y[i + 1]) / 10, 0)),
  one = (v) => Math.round(v * 10) / 10;
const route = {
  id: ID,
  th: 'เรือไปวัดติโลกอาราม',
  en: 'Boat to Wat Tilok Aram',
  kind: 'tail',
  x,
  y,
  stops: [
    [0, 'ท่าเรือกว๊านพะเยา', 'Phayao Lake Pier', one(TOWN[0]), one(TOWN[1]), 3.142, 8, 1],
    [long, 'วัดติโลกอาราม', 'Wat Tilok Aram', one(ISLE[0]), one(ISLE[1]), 0, 6, 1],
  ],
  stay: 86,
  round: 480,
  boats: 1,
  phase: 0,
};
D.routes = [...D.routes.filter((r) => r.id !== ID), route];
await writeFile(file, JSON.stringify(D));
console.log(route);
