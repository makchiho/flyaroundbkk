// node tools/dev/phuket/emerald.mjs : writes js/th/emerald-pool/place.js (pads, outlines without grass) anew from ways.js
import { POOL, GLASS, STREAM, WAY, EARTH, every, band } from '../../../js/th/emerald-pool/ways.js';
import { writeFileSync } from 'node:fs';
const r1 = (p) => p.map((v) => +v.toFixed(1)),
  P = [];
const J = (o) => JSON.stringify(o).replace(/"(\w+)":/g, '$1:');
const plain = [
  [-62, -24],
  [-20, -40],
  [30, -46],
  [56, -20],
  [58, 20],
  [44, 50],
  [10, 62],
  [-30, 58],
  [-62, 44],
];
P.push({ poly: plain, y: 0.35, soft: 26, dry: true });
P.push({ poly: GLASS.ring(20, 9).map(r1), y: GLASS.y + 0.3, soft: 16, dry: true });
for (const L of EARTH)
  for (const [x, z, y] of every(L, 11)) P.push({ x: +x.toFixed(1), z: +z.toFixed(1), r: 4, y: +y.toFixed(2), soft: 9 });
for (const [x, z, y] of every(WAY.slice(0, 11), 11))
  P.push({ x: +x.toFixed(1), z: +z.toFixed(1), r: 4, y: +y.toFixed(2), soft: 9 });
for (const [x, z, y] of every(STREAM, 7))
  P.push({ x: +x.toFixed(1), z: +z.toFixed(1), r: 2.6, y: +y.toFixed(2), soft: 7, dry: true });
P.push({ poly: GLASS.ring(24, -3.4).map(r1), y: GLASS.y - 2, soft: 4, dry: true, pool: GLASS.y });
P.push({ poly: POOL.ring(28, 2.4).map(r1), y: 0, soft: 4, dry: true });
P.push({
  poly: [
    [-15.2, 15.6],
    [-11.6, 16.6],
    [-8, 21.4],
    [-10, 24.6],
    [-20, 30],
    [-26, 28.6],
    [-20.4, 19],
  ],
  y: -1.75,
  soft: 3,
  dry: true,
}); // under the basins of the sill
P.push({ poly: POOL.ring(28, -2.6).map(r1), y: -1.9, soft: 3.4, dry: true, pool: 0 });
const C = [
  {
    poly: [
      [-36, -7],
      [-12, -10],
      [4, -14],
      [24, -10],
      [31, 6],
      [22, 26],
      [6, 36],
      [-12, 34],
      [-28, 34],
      [-34, 14],
    ],
    grass: true,
  },
  POOL.ring(28, 3.4).map(r1),
  GLASS.ring(20, 2).map(r1),
  [
    [-122, 11],
    [-116, 10.5],
    [-111, 14],
    [-112, 20],
    [-118, 22],
    [-122, 18],
  ],
  band(WAY, 1.9, 9).map(r1),
  band([[-9, 17, 0], ...STREAM], 4.2, 9).map(r1),
  ...EARTH.map((L) => band(L, 1.3, 10).map(r1)),
];
const wood = [
  [-330, -190],
  [-60, -230],
  [170, -190],
  [250, -40],
  [230, 120],
  [90, 210],
  [-120, 200],
  [-300, 160],
];
writeFileSync(
  new URL('../../../js/th/emerald-pool/place.js', import.meta.url),
  `export const place = {
  id: 'emerald-pool',
  name: 'Emerald Pool, Khlong Thom',
  local: 'สระมรกต คลองท่อม',
  lon: 99.2682,
  lat: 7.9252,
  yaw: 0,
  level: 58.6, // the water of the pool
  arrive: { x: -21.9, z: 4.4, y: 0.7, yaw: 108 }, // where a visitor stands first, and which way they look
  reach: 900,
  whole: true, // the water lies in the ground: nobody sees it before the fine land is there
  // worked out from ways.js: when something moves there, print them anew
  // prettier-ignore
  pads: [
${P.map((p) => '    ' + J(p) + ',').join('\n')}
  ],
  // prettier-ignore
  clear: [
${C.map((p) => '    ' + J(p) + ',').join('\n')}
  ],
  // lowland forest, where the map of the country sees plantations
  ground: [{ kind: 7, poly: [[-60, -14], [-20, -14], [4, -18], [28, -12], [36, 8], [26, 30], [6, 40], [-14, 38], [-32, 36], [-58, 14]] }, { kind: 1, poly: ${JSON.stringify(wood)} }], // prettier-ignore
  about:
    'Warm water rises in the lowland forest of Khlong Thom and fills a pool the colour of an emerald. Lime has built its floor and its rim. People come here to swim among trees forty metres high, in one of the last lowland rainforests of the peninsula.',
};
`,
);
