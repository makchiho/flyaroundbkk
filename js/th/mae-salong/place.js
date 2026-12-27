// The roads as the open map has them, x and z of the place: the tea keeps clear of them
export const ROADS = [
  [[-300, -84], [-241, -86], [-180, -58], [-110, -33], [-78, -18], [-30, 6], [-16, 13], [-14, 28], [-5, 62], [28, 74], [58, 93], [72, 128], [66, 158], [44, 190]], // prettier-ignore
  [[-16, 13], [0, -8], [16, -24], [36, -34], [80, -31], [130, -42], [168, -48], [188, -60]], // prettier-ignore
  [[-100, 18], [-86, 6], [-76, -30], [-58, -54], [0, -85], [58, -110], [82, -110], [146, -88], [158, -92], [188, -60]], // prettier-ignore
  [[130, -42], [136, -26], [132, 0], [106, 34], [106, 50], [126, 58], [134, 74], [110, 158], [96, 200]], // prettier-ignore
  [[158, -92], [165, -112], [164, -128], [124, -196], [130, -210]], // prettier-ignore
];
/** the tea: outlines of the fields */
export const FIELDS = [
  [[-238, -94], [-180, -68], [-112, -46], [-82, -40], [-62, -62], [-2, -92], [56, -117], [84, -117], [146, -96], [157, -112], [156, -126], [116, -192], [100, -212], [40, -216], [-60, -212], [-200, -196], [-246, -156]], // prettier-ignore
  [[-56, -46], [-12, -22], [4, -15], [14, -17], [36, -28], [80, -25], [128, -36], [160, -42], [178, -60], [154, -83], [142, -82], [84, -104], [56, -104], [2, -80], [-54, -49]], // prettier-ignore
  [[37, -24], [80, -21], [126, -35], [129, -4], [101, 32], [101, 52], [122, 63], [127, 76], [106, 150], [80, 160], [78, 128], [92, 118], [92, 82], [62, 86], [30, 68], [20, 58], [27, 40], [36, 26], [38, 6]], // prettier-ignore
  [
    [-137.8, 26.0],
    [-140.0, 14.9],
    [-124.7, 20.8],
    [-107.0, 28.4],
    [-89.2, 26.9],
    [-76.4, 36.6],
    [-84.9, 58.5],
    [-101.9, 49.7],
  ], // under the terrace of the market // prettier-ignore
];
// no trees on the roads, nor within four metres of them
const strips = ROADS.flatMap((line) =>
  line.slice(1).map((b, i) => {
    const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [((b[0] - a[0]) / l) * 5, ((b[1] - a[1]) / l) * 5]; // prettier-ignore
    return { poly: [[a[0] - u[0] + u[1], a[1] - u[1] - u[0]], [b[0] + u[0] + u[1], b[1] + u[1] - u[0]], [b[0] + u[0] - u[1], b[1] + u[1] + u[0]], [a[0] - u[0] - u[1], a[1] - u[1] + u[0]]].map((p) => p.map((v) => +v.toFixed(1))), grass: true }; // prettier-ignore
  }),
);
export const place = {
  id: 'mae-salong',
  name: 'The tea hills of Mae Salong',
  local: 'ไร่ชาดอยแม่สลอง',
  lon: 99.661835,
  lat: 20.160272,
  yaw: 0,
  arrive: { x: 22, y: 0.5, z: 7, yaw: 64 }, // where a visitor stands first, and which way they look
  level: 899.3,
  reach: 2600,
  pads: [
    { poly: [[-58, -34], [-8, -11], [10, -9], [14, 20], [2, 38], [-14, 32], [-40, 14], [-58, -4]], y: 0, soft: 15 }, // prettier-ignore
    { x: 0, z: 0, r: 6, y: 0, soft: 6 },
    { x: 24, z: -148, r: 5, y: -30.6, soft: 6 }, // the lookout down in the tea
  ],
  clear: [
    ...strips,
    ...FIELDS,
    { poly: [[-62, -40], [-8, -14], [14, -12], [30, -6], [38, 10], [30, 36], [6, 56], [-14, 46], [-44, 30], [-64, 0]] }, // prettier-ignore
    // the view: no wood between the terrace and the valley
    { poly: [[30, -30], [190, -60], [330, -160], [340, 120], [200, 170], [100, 160], [30, 60]], grass: true }, // prettier-ignore
  ],
  ground: [...FIELDS.map((poly) => ({ poly, kind: 7 }))],
  replaces: ['Tea 101 Plant Station Viewpoint'],
  about:
    'Families who came over the mountains from Yunnan settled on this ridge and planted oolong where poppies had grown. The rows run level round every shoulder of the hill, and on winter mornings the valleys below them are full of mist.',
};
