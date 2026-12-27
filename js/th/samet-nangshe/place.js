/** the slope before the decks: open, or one would look into trees */
const VIEW = [[-2, -48], [40, -74], [128, -150], [150, 0], [128, 120], [40, 66], [-2, 44]]; // prettier-ignore
const CREST = [[-44, -44], [-21, -44], [-19, 0], [-21, 46], [-42, 46]]; // prettier-ignore
/** the middle of the road from the top to the foot of the hill, as the game lays it (js/play/solid.js, street()): it rounds the corners of the open map */
// prettier-ignore
export const ROAD = [
  [-16.4, 90.4], [-9.9, 93.6], [1.6, 99.5], [11.1, 107.2], [19.7, 115.3], [27.6, 121.3], [38.1, 127], [45.4, 130.2], [56.7, 134.5], [68.6, 137.7], [81, 139.5], [91.2, 139.1], [103.6, 136.4], [110.8, 132.6],
  [116.2, 125.1], [120.7, 114], [125.1, 104.6], [129.8, 98.9], [137.9, 93.1], [149.8, 95], [159, 97.4], [171.3, 96.6], [182.9, 94.4], [194.4, 88.6], [204.2, 81.1], [213.7, 73.9], [224, 69.6], [235.9, 68.3],
  [245.6, 70.9], [252.2, 80.2], [257.5, 92.3], [258.9, 99.9], [259.4, 107.1], [258.6, 120.3], [257, 132], [254.8, 143], [251.9, 155.2], [246.8, 167.3], [242.3, 172.9], [232.5, 180.7], [224.5, 188], [220.3, 196],
  [216.8, 207.4], [212, 218.9], [204.2, 229.6], [198.4, 233.8], [187.9, 239.5], [178.8, 245.6], [172.7, 251.3], [168.9, 259.7], [170.6, 268.4], [176.9, 274.9], [186, 282.6], [195.1, 290.3], [204.2, 298], [213.9, 305.6],
  [223.7, 312.5], [233.6, 319.3], [244.1, 326.1], [254.8, 331.3], [265.5, 336.4], [276.7, 341.7], [288.1, 345.6], [297.7, 348], [309.8, 349.3], [317, 349.2], [329, 347.6], [341.5, 344.1], [352.4, 339.3], [363.4, 334.4],
  [374.3, 330.2], [381, 328], [392.3, 325.2], [403.2, 323.3], [414.9, 323.2], [425.8, 324.9], [437.1, 328.5], [447.9, 333.9], [458.2, 339.6], [469, 344.8], [480.9, 348.1], [493.6, 343.5], [504, 337.6], [514.6, 334.5],
  [525.7, 335], [535.9, 345.1], [538.4, 358.5], [537.6, 369.8], [538.7, 381], [543.9, 392.1], [555.2, 398.5], [564.8, 399.3], [578.5, 396.3], [589, 390.6], [599.4, 383.8],
];
const dice = (i, k = 0) => (((Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;
/** the tents on the ridge, their doors to the bay: [x, z, a number of its own 0..1], the front row first */
export const TENTS = [];
for (let i = 0; i < 11; i++) if (i !== 5) TENTS.push([-24.6 + 0.5 * dice(i), -38 + i * 7.6, dice(i, 1)]);
for (let i = 0; i < 10; i++) TENTS.push([-34 + 0.7 * dice(i, 4), -35 + i * 7.7, dice(i, 5)]);
// nothing hangs over the road or stands in it
const beside = (off) =>
  ROAD.map(([x, z], i) => {
    const a = ROAD[Math.max(0, i - 1)], b = ROAD[Math.min(ROAD.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); // prettier-ignore
    return [+(x + (dz / l) * off).toFixed(1), +(z - (dx / l) * off).toFixed(1)];
  });
export const place = {
  id: 'samet-nangshe',
  name: 'Samet Nangshe Viewpoint',
  local: 'จุดชมวิวเสม็ดนางชี',
  lon: 98.4386,
  lat: 8.2393,
  arrive: { x: 8.1, z: 0.6, y: 2.2, yaw: 78 }, // where a visitor stands first, and which way they look: over Phang Nga bay, the sun rises on the right
  start: [[-21, 84, 1]],
  yaw: 0,
  level: 270, // heights are metres over this: the ridge is 276 m above the bay
  reach: 1500,
  gates: [
    [-20, 90],
    [609, 380],
  ], // the halts of the pickups // prettier-ignore
  look: [6, 4, 0, 60, 250, 14, 55],
  pads: [
    { poly: CREST, y: 5.6, soft: 7 }, // the tents
    {
      poly: [
        [-14, -29],
        [1, -29],
        [1, 15],
        [-14, 15],
      ],
      y: 1.9,
      soft: 5,
    }, // under the decks
    {
      poly: [
        [-40, 78],
        [-8, 78],
        [-8, 101],
        [-40, 101],
      ],
      y: 0.2,
      soft: 9,
      soil: 7,
    }, // where the track ends
    { x: 609, z: 383, r: 13, y: -223.4, soft: 7, soil: 7 }, // the foot of the hill: the pickups turn here
  ],
  ground: [{ kind: 7, poly: [[-31.4, 46], [-28, 46], [-27.6, 0], [-28.4, -42], [-31, -42], [-30.6, 0]] }, { kind: 7, poly: [[-29, -4], [-20, -4.4], [-20, 0.4], [-29, 0.4]] }, { kind: 7, poly: [[-33, 44], [-29, 44], [-25, 79], [-30, 79]] }, { kind: 3, poly: [[-48, -50], [2, -50], [2, 50], [-48, 50]] }, { kind: 2, poly: VIEW }], // prettier-ignore
  clear: [{ poly: VIEW, grass: true }, [[-50, -52], [2, -52], [2, 50], [-50, 50]], [[-42, 44], [-6, 44], [-6, 104], [-42, 104]], [...beside(4.2), ...beside(-4.2).reverse()], [[594, 368], [624, 372], [624, 400], [594, 400]], [[-15, -30], [11, -30], [11, 16], [-15, 16]]], // prettier-ignore
  // before the doors of the tents of the front row: sleep until dawn (js/play/sleep.js)
  beds: TENTS.slice(0, 10).map(([x, z]) => [+(x + 2.15).toFixed(2), +z.toFixed(2), 5.78, 85]),
  about:
    'People drive up here at four in the morning or sleep in a tent on the ridge, sit in the dark with a glass of coffee, and wait for the sun to come up over the rocks of Phang Nga bay.',
};
