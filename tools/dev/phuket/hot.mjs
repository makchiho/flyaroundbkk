// node tools/dev/phuket/hot.mjs : writes js/th/hot-waterfall/place.js (pads, outlines without grass) anew from ways.js
import { RIVER, WIDE, SPRING, BROOK, TUBS, LOOP, DOWN, DECK, on } from '../../../js/th/hot-waterfall/ways.js';
import { every, band } from '../../../js/th/emerald-pool/ways.js';
import { writeFileSync } from 'node:fs';
const n1 = (v) => +v.toFixed(1), n2 = (v) => +v.toFixed(2), r1 = (p) => p.map((q) => q.slice(0, 2).map(n1)), J = (o) => JSON.stringify(o).replace(/"(\w+)":/g, '$1:'); // prettier-ignore
const P = [], disc = (x, z, r, y, soft, more) => P.push({ x: n1(x), z: n1(z), r, y: n2(y), soft, ...more }); // prettier-ignore
// the hill of the height model comes down to the basins as a wall (crowns were measured there, not earth): it is laid back
P.push({ poly: r1([on(6, -26), on(38, -20), on(40, 6), on(10, 6)]), y: 5.6, soft: 26, dry: true });
P.push({ poly: r1([on(10, 4), on(24, 2), on(22, 20), on(9, 20)]), y: 3.2, soft: 18, dry: true });
P.push({ poly: r1([on(-24, -12), on(-6, -16), on(-8, 4), on(-22, 8)]), y: 4.2, soft: 18, dry: true });
P.push({ poly: r1(LOOP.slice(7)), y: 6, soft: 16, dry: true });
// the valley: level ground on both banks, rising to the wood
P.push({ poly: r1(band(RIVER, 13, 16)), y: 1.1, soft: 20, dry: true });
P.push({ poly: r1([on(-13, -4), on(12, -4), on(13, 6), on(-14, 6)]), y: 3.9, soft: 14, dry: true });
P.push({ poly: r1([on(-9, 4), on(10, 4), on(11, 12), on(-10, 12)]), y: 2.4, soft: 6, dry: true });
for (const [x, z, y] of every(LOOP, 9)) disc(x, z, 4, y, 9);
for (const [x, z, y] of every(DOWN, 3.5)) disc(x, z, 1.7, y, 4);
for (const [x, z, y] of every(BROOK, 4)) disc(x, z, 1.6, y - 0.05, 4, { dry: true });
disc(SPRING[0], SPRING[1], 4, SPRING[2] - 0.5, 5, { dry: true });
for (const [x, z] of every(DECK, 3)) disc(x, z, 1.5, 0.25, 2.5);
// under the basins the ground lies as deep as their floors
for (const b of TUBS) disc(b.x, b.z, n1(b.r + 0.5), b.y - 1.0, 1.6, { dry: true });
P.push({ poly: r1(band(RIVER, WIDE + 0.6, 12)), y: -0.3, soft: 2.2, dry: true });
P.push({ poly: r1(band(RIVER, WIDE - 1.6, 12)), y: -1.5, soft: 2.6, dry: true, pool: 0 });
const C = [
  { poly: r1([on(-15, 14), on(-10, -5), on(9, -5), on(12, 8), on(11, 20), on(-14, 26)]), grass: true },
  r1([on(-8.6, 14), on(-6.6, 1), on(-3.4, -2.4), on(6.6, -2.4), on(9.4, 4), on(9.6, 14), on(8, 18), on(-7, 18)]),
  { poly: r1(band(RIVER, WIDE + 1, 12)), grass: true },
  r1(band(BROOK, 2.4, 5)),
  r1(band(LOOP, 1.5, 9)),
  r1(band(DOWN, 1.3, 5)),
  r1(band(DECK, 2, 5)),
  r1(Array.from({ length: 10 }, (_, i) => [SPRING[0] + 4.4 * Math.sin(i * 0.628), SPRING[1] + 4.4 * Math.cos(i * 0.628)])),
];
const wood = [[-230, -70], [-60, -120], [90, -110], [200, -70], [238, 20], [236, 56], [150, 56], [96, 60], [64, 62], [-20, 58], [-120, 80], [-230, 90]]; // prettier-ignore
writeFileSync(
  new URL('../../../js/th/hot-waterfall/place.js', import.meta.url),
  `export const place = {
  id: 'hot-waterfall',
  name: 'Hot Waterfall, Khlong Thom',
  local: 'น้ำตกร้อน คลองท่อม',
  lon: 99.2042,
  lat: 7.9313,
  yaw: 0,
  level: 19.4, // the water of the river
  arrive: { x: 36.4, z: 22.9, y: 0.8, yaw: 74 }, // on the deck, looking up the basins
  reach: 700,
  whole: true, // the water lies in the ground: nobody sees it before the fine land is there
  // worked out from ways.js by tools/dev/phuket/hot.mjs: when something moves there, print them anew
  // prettier-ignore
  pads: [
${P.map((p) => '    ' + J(p) + ',').join('\n')}
  ],
  // prettier-ignore
  clear: [
${C.map((p) => '    ' + J(p) + ',').join('\n')}
  ],
  ground: [{ kind: 1, poly: ${J(wood)} }], // prettier-ignore
  about:
    'A hot spring runs down through the wood to the river, and the lime in its water has built a stair of round basins on the way. One sits in them as in a tub, at some forty degrees, and cools off in the river below. Ways after OpenStreetMap; the basins are drawn after their kind, not measured.',
};
`,
);
