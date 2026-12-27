// the shore of the lake
export const LAKE = [[-44.8, -119.4], [-48, -112.8], [-63.9, -59.1], [-69.9, -40.8], [-68.8, -34.3], [-57.1, -13.8], [-45.2, 0.3], [40.9, -8.8], [73.6, -9.2], [79.8, -16.6], [89, -20.9], [104.4, -22.7], [113, -27.3], [120, -37.6], [121.4, -53.6], [119.1, -68], [109.8, -82.9], [100, -95], [86.2, -101.5], [74.2, -104.6], [59.2, -103.3], [53.2, -97.5], [44.8, -98.4], [34.5, -102.2], [29.8, -106.3], [28, -117.8], [29.9, -130.3], [24.5, -136], [17, -135.5], [5.9, -126.6], [-1.2, -123.7], [-29.3, -125.7], [-40.5, -122.7]]; // prettier-ignore
// an outline d metres further out. The bed of the lake reaches under the stone edge, or the coarse land seen from afar would stand up before it
const wider = (P, d) => {
  const n = P.length, s = P.reduce((a, p, i) => a + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0) > 0 ? 1 : -1; // prettier-ignore
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n], c = P[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; // prettier-ignore
    return [+(p[0] + ((c[1] - a[1]) / l) * d * s).toFixed(1), +(p[1] - ((c[0] - a[0]) / l) * d * s).toFixed(1)];
  });
};
export const place = {
  id: 'mae-hong-son',
  name: 'Wat Chong Klang and Wat Chong Kham',
  local: 'วัดจองกลาง วัดจองคำ และ หนองจองคำ',
  lon: 97.9675,
  lat: 19.2985,
  yaw: 0,
  arrive: { x: -54.2, z: -55.8, yaw: 146 }, // where a visitor stands first, and which way they look
  level: 255.6,
  reach: 1500,
  pads: [
    { x: 20, z: -30, r: 150, y: -0.3, soft: 130 }, // the town round the lake lies flat: the map of heights knows only a long slope
    { x: 0, z: 0, r: 6, y: 0, soft: 4 },
    // the park and the way round the lake, the ground of the temples and the road before them, the bed of the lake
    { poly: [[-50, -123], [-54, -115], [-70, -61], [-76, -41], [-75, -32], [-62, -10], [-48, 7], [41, -3], [76, -3], [84, -12], [100, -15], [107, -17], [116, -22], [123, -28], [127, -44], [127, -63], [121, -77], [115, -86], [104, -100], [88, -107], [75, -122], [40, -136], [27, -142], [15, -142], [-29, -139], [-44, -136]], y: -0.8, soft: 9 }, // prettier-ignore
    { poly: [[-46, 3], [-41.5, 1.6], [40.9, -8], [76, -8.6], [92, 0], [97, 26], [91, 60], [65, 80], [53, 90], [34.5, 98], [-35, 84], [-43, 29]], y: 0, soft: 3 }, // prettier-ignore
    // the bed slopes down under the stone edge. A cliff there would let the bank of the road stand up as a ridge: its map has only a dot a metre
    { poly: wider(LAKE, -0.3), y: -3.2, soft: 3.7, cap: true },
    { poly: wider(LAKE, -0.3), y: -3.2, soft: 0.4, dry: true, pool: -1.45 },
  ],
  clear: [
    { poly: [[-41.5, 8], [73, 0.5], [92, 12], [96, 28], [88, 59], [63, 79], [52, 89], [34.5, 97], [-33.5, 82], [-41, 29]], roads: true, parked: true }, // prettier-ignore
    [
      [-70, -40],
      [-64, -13],
      [-46, 0],
      [74, -9.5],
      [86, -8],
      [94, 12],
      [73, 3],
      [-40, 12],
      [-56, 14],
      [-80, -14],
    ], // the street between: it stays, but no poles and wires before the temples
    { poly: [[-49, -137], [-72, -55], [-66, -14], [-46, 0], [74, -9.5], [84, -8], [104, -15], [122, -24], [128, -42], [128, -62], [118, -90], [106, -102], [72, -123], [56, -134], [27, -143], [-28, -140]], roads: true, parked: true }, // prettier-ignore
  ],
  replaces: [
    'วัดจองกลาง',
    'วัดจองคำ',
    'Wat Chong Klang',
    'Wat Chong Kham',
    'Nong Jong Kham Lake',
    'NHONG CHONG KAM PUBLIC PARK',
    'หนองจองคำ',
  ],
  about:
    'Two temples side by side within one wall on the south bank of a small lake. Shan settlers built the first, Wat Chong Kham, in 1827. Their white walls and many-tiered roofs stand twice in the picture: once in the air, once in the water.',
};
