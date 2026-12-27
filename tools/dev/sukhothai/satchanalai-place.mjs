// Writes js/th/si-satchanalai/place.js: the courts, the two hills that the heights of the country have lost under their trees, and the stairs
// up to them, cut into the slope in short level pieces.   node tools/dev/sukhothai/satchanalai-place.mjs
import { writeFileSync } from 'node:fs';
import { FIRE, GOLD, RIDGE, RISE } from '../../../js/th/si-satchanalai/hills.js';
const { hypot, round } = Math,
  f = (v, n = 1) => +v.toFixed(n);
const w0 = 3;
const pads = [
  { x: GOLD.x, z: GOLD.z, r: 19, y: GOLD.y, soft: 85, soil: 3 },
  { x: -40, z: -310, r: 14, y: 14, soft: 55 },
  { x: FIRE.x, z: FIRE.z, r: 15, y: FIRE.y, soft: 52, soil: 3 },
  { x: 0, z: 0, r: 30, y: 0, soft: 10 },
  {
    poly: [
      [-52, -62],
      [58, -62],
      [58, 90],
      [-52, 90],
    ],
    y: 0,
    soft: 14,
    soil: 3,
  },
  {
    poly: [
      [-54, 108],
      [42, 108],
      [42, 255],
      [-54, 255],
    ],
    y: -0.6,
    soft: 12,
    soil: 3,
  },
  {
    poly: [
      [-31, 281],
      [23, 281],
      [23, 368],
      [-31, 368],
    ],
    y: -1.2,
    soft: 14,
    soil: 3,
  },
  {
    poly: [
      [-27, 440],
      [27, 440],
      [27, 568],
      [-27, 568],
    ],
    y: -2.4,
    soft: 16,
    soil: 3,
  },
  {
    poly: [
      [160, 111],
      [194, 111],
      [194, 168],
      [160, 168],
    ],
    y: -0.4,
    soft: 12,
    soil: 3,
  },
];
for (const { a, b, y0, y1 } of RISE) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 1.6), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
  // a landing at the top, level with the last step
  pads.push({ poly: [[l - 0.3, -w0], [l - 0.3, w0], [l + 4, w0], [l + 4, -w0]].map(([d, s]) => [f(a[0] + u * d - v * s), f(a[1] + v * d + u * s)]), y: f(y1 - 0.03, 2), soft: 2 }); // prettier-ignore
  // from the top down: a later pad wins, and its soft edge must pull the ground under the steps, not over them
  for (let i = n - 1; i >= 0; i--) {
    const p = (l * i) / n - 0.1, q = (l * (i + 1)) / n + 0.1, w = 3; // prettier-ignore
    pads.push({
      poly: [
        [p, -w],
        [p, w],
        [q, w],
        [q, -w],
      ].map(([d, s]) => [f(a[0] + u * d - v * s), f(a[1] + v * d + u * s)]),
      y: f(y0 + ((y1 - y0) * (i + 0.5)) / n + [-0.2, 0.6, 0.5, 0.36][i > 2 ? 3 : i], 2),
      soft: 3,
    });
  }
}
const place = {
  id: 'si-satchanalai',
  name: 'Si Satchanalai',
  local: 'ศรีสัชนาลัย',
  lon: 99.785153,
  lat: 17.432006,
  yaw: 315,
  arrive: { of: 'si-satchanalai', x: 22, z: 34, yaw: -33 }, // where a visitor stands first, and which way they look: the elephants from the corner
  reach: 2400,
  pads,
  clear: [
    {
      poly: [
        [-50, -60],
        [54, -60],
        [54, 88],
        [-50, 88],
      ],
      roads: true,
    },
    {
      poly: [
        [-54, 109],
        [42, 109],
        [42, 255],
        [-54, 255],
      ],
      roads: true,
    },
    [
      [-31, 281],
      [23, 281],
      [23, 368],
      [-31, 368],
    ],
    [
      [-26, 438],
      [30, 438],
      [30, 570],
      [-26, 570],
    ],
    [
      [160, 111],
      [194, 111],
      [194, 168],
      [160, 168],
    ],
    [
      [FIRE.x - 22, FIRE.z - 22],
      [FIRE.x + 22, FIRE.z - 22],
      [FIRE.x + 22, FIRE.z + 22],
      [FIRE.x - 22, FIRE.z + 22],
    ],
    [
      [GOLD.x - 22, GOLD.z - 22],
      [GOLD.x + 22, GOLD.z - 22],
      [GOLD.x + 22, GOLD.z + 22],
      [GOLD.x - 22, GOLD.z + 22],
    ],
    // the path over the ridge
    ...RIDGE.slice(1).map((b, i) => {
      const a = RIDGE[i], l = hypot(b[0] - a[0], b[1] - a[1]), u = ((b[0] - a[0]) / l) * 1.4, v = ((b[1] - a[1]) / l) * 1.4; // prettier-ignore
      return [[a[0] - u - v, a[1] - v + u], [a[0] - u + v, a[1] - v - u], [b[0] + u + v, b[1] + v - u], [b[0] + u - v, b[1] + v + u]].map((q) => q.map((c) => f(c))); // prettier-ignore
    }),
    // the stairs, and a gap in the trees through which one sees the temples in their line
    ...RISE.map(({ a, b }) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), u = ((b[0] - a[0]) / l) * 3.6, v = ((b[1] - a[1]) / l) * 3.6; // prettier-ignore
      return [[a[0] - u - v, a[1] - v + u], [a[0] - u + v, a[1] - v - u], [b[0] + u + v, b[1] + v - u], [b[0] + u - v, b[1] + v + u]].map((q) => q.map((c) => f(c))); // prettier-ignore
    }),
    {
      poly: [
        [118, -214],
        [132, -190],
        [112, -128],
        [70, -110],
        [48, -150],
      ],
      grass: true,
    },
  ],
  // the first that holds wins: lawns in the courts, forest on the hills, loose trees and shrubs in the rest of the old city
  ground: [
    {
      kind: 3,
      poly: [
        [-50, -60],
        [54, -60],
        [54, 88],
        [-50, 88],
      ],
    },
    {
      kind: 3,
      poly: [
        [-54, 109],
        [42, 109],
        [42, 255],
        [-54, 255],
      ],
    },
    {
      kind: 3,
      poly: [
        [-31, 281],
        [23, 281],
        [23, 368],
        [-31, 368],
      ],
    },
    {
      kind: 3,
      poly: [
        [-26, 438],
        [30, 438],
        [30, 570],
        [-26, 570],
      ],
    },
    {
      kind: 1,
      poly: [
        [90, -150],
        [160, -150],
        [200, -190],
        [205, -250],
        [150, -285],
        [60, -300],
        [-10, -290],
        [-60, -260],
        [-150, -265],
        [-215, -310],
        [-235, -380],
        [-160, -445],
        [-60, -430],
        [20, -370],
        [150, -320],
        [260, -260],
        [240, -130],
        [160, -110],
      ],
    },
    {
      kind: 1,
      poly: [
        [88, -262],
        [80, -170],
        [112, -148],
        [150, -150],
        [190, -180],
        [190, -250],
        [140, -275],
      ],
    },
    {
      kind: 2,
      poly: [
        [-330, -260],
        [300, -130],
        [300, 380],
        [120, 600],
        [-120, 600],
        [-330, 400],
      ],
    },
  ],
  replaces: ['วัดช้างล้อม', 'วัดเจดีย์เจ็ดแถว', 'วัดนางพญา', 'วัดสวนแก้วอุทยานใหญ่', 'วัดสวนแก้วอุทยานน้อย'],
  about:
    'The twin city of Sukhothai, asleep under its trees: a chedi carried by thirty-nine elephants, a garden of towers no two of which are alike, and two hills from which one sees them all in a line.',
};
writeFileSync(new URL('../../../js/th/si-satchanalai/place.js', import.meta.url), '// written by tools/dev/sukhothai/satchanalai-place.mjs\n// prettier-ignore\nexport const place = ' + JSON.stringify(place).replace(/"(\w+)":/g, '$1:').replace(/\{poly:|\{x:/g, '\n  $&') + ';\n'); // prettier-ignore
console.log(pads.length, 'pads');
