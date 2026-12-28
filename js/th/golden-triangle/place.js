/** the ways up the hill: from the road behind it to the old temple, and from there to the viewpoint */
export const STEPS = [
  [[-57.7, -153.2], [-56.7, -121.3], [-40.5, -109.4], [-24.6, -121], [14, -118.6]],
  [[42, -131.8], [46.8, -133.8], [75.9, -163.7], [90, -174], [108, -184]],
]; // prettier-ignore
/** where the land rises from the terrace to the road, which lies higher: it would run ragged into the slabs, so broad steps lie on all of it.
 *  x along the road, z where the slope begins, height of the pavement above the terrace; measured in the game */
export const FRONT = [[-15, -9.7, 0.73], [-10, -9.7, 0.58], [-5, -9.7, 0.49], [0, -10.2, 0.43], [5, -11.5, 0.38], [10, -13.2, 0.35], [15, -15.1, 0.34], [20, -17.6, 0.36], [25, -20.1, 0.37], [30, -22.6, 0.42], [35, -25.1, 0.49], [40, -27.6, 0.58], [45, -30.2, 0.66], [51, -33.4, 0.75]]; // prettier-ignore
// a strip on both sides of a way where nothing grows
const beside = (line, d) =>
  line.slice(1).map((b, i) => {
    const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [((b[0] - a[0]) / l) * d, ((b[1] - a[1]) / l) * d]; // prettier-ignore
    return [[a[0] - u[0] + u[1], a[1] - u[1] - u[0]], [b[0] + u[0] + u[1], b[1] + u[1] - u[0]], [b[0] + u[0] - u[1], b[1] + u[1] + u[0]], [a[0] - u[0] - u[1], a[1] - u[1] + u[0]]].map((p) => p.map((v) => +v.toFixed(1))); // prettier-ignore
  });
export const place = {
  id: 'golden-triangle',
  name: 'The Golden Triangle at Sop Ruak',
  local: 'สามเหลี่ยมทองคำ สบรวก',
  lon: 100.082983,
  lat: 20.35251,
  yaw: 270, // towards the Mekong and the morning
  arrive: { of: 'golden-triangle', x: 41, z: 10.2, yaw: 269 }, // where a visitor stands first, and which way they look
  level: 370.5,
  reach: 2500,
  pads: [
    // the heights of the map reach over the road here: a shelf for the road at the foot of the hill, then the bed of the river, then the terrace on its bank
    { poly: [[-34, -34], [-34, 14], [62, -10], [62, -62], [12, -34], [-14, -30]], y: 0, soft: 34 }, // prettier-ignore
    {
      poly: [
        [-34, -34],
        [-34, 14],
        [-90, 0],
        [-90, -26],
      ],
      y: -0.4,
      soft: 30,
      cap: true,
    }, // no hillock beside the terrace
    { poly: [[62, -62], [62, -34], [106, -70], [106, -108]], y: 1, soft: 30 }, // prettier-ignore
    { poly: [[106, -108], [106, -80], [181, -138], [181, -168]], y: 4, soft: 26 }, // prettier-ignore
    { poly: [[-66, 15], [-40, 27], [-20, 34], [8, 35], [30, 26], [48, 10], [66, -4], [92, 14], [92, 230], [-66, 230]], y: -15, soft: 3, cap: true }, // prettier-ignore
    {
      poly: [
        [82, -2],
        [100, -21],
        [120, -40],
        [140, -55],
        [160, -69],
        [180, -88],
        [200, -103],
        [220, -113],
        [250, -124],
        [280, -140],
        [280, 230],
        [82, 230],
      ],
      y: -12,
      soft: 32,
      cap: true,
    }, // beside the terrace a bank of earth, not a cliff
    { x: 0, z: 0, r: 8, y: 0, soft: 3 },
    { poly: [[-64, -38], [-64, 13], [-40, 25], [-20, 32], [8, 33], [30, 23], [44, 7], [54, -7], [56, -40], [34, -30], [12, -16], [-1, -12], [-15, -12], [-35, -18]], y: 0, soft: 2.5 }, // prettier-ignore
    { x: -93, z: -13, r: 9, y: -1, soft: 6 },
    { x: 118.6, z: -182.5, r: 11, y: 26, soft: 14 }, // the viewpoint on the hill
    { x: 29, z: -130, w: 30, d: 28, turn: -13, y: 40, soft: 16 }, // the old temple above it
  ],
  clear: [
    [
      [47, -9],
      [46, -27],
      [52, -31.5],
      [64, -34],
      [64, -9],
    ], // no shed on the corner of the terrace
    ...STEPS.flatMap((line) => beside(line, 1.9)),
    { poly: [...FRONT.map(([x, z]) => [x, z + 1]), ...FRONT.map(([x, z]) => [x + 1, z - 2.6]).reverse()] }, // nothing grows through them
    {
      poly: [
        [64, -8],
        [70, -24],
        [92, -44],
        [112, -62],
        [134, -78],
        [154, -92],
        [174, -112],
        [196, -128],
        [220, -138],
        [250, -150],
        [280, -164],
        [280, -130],
        [220, -110],
        [160, -66],
        [100, -18],
      ],
      grass: true,
    }, // the slope of the bank
    {
      poly: [
        [-92, -34],
        [-92, 30],
        [-60, 22],
        [-58, -30],
      ],
      grass: true,
    }, // no house on the edge of the bank, beside the terrace
    {
      poly: [
        [104, -194],
        [134, -194],
        [142, -150],
        [120, -92],
        [84, -84],
        [44, -92],
        [74, -150],
      ],
      grass: true,
    }, // the view from the hill down to the rivers
    { poly: [[-60, -31], [-60, 12], [-40, 24.6], [-20, 32], [8, 33], [30, 24], [46, 9], [44, -30], [34, -27], [12, -15], [-1, -11], [-15, -11], [-35, -17]] }, // prettier-ignore
    { poly: [[-104, -24], [-104, -2], [-83, -2], [-83, -24]] }, // prettier-ignore
    { poly: [[108, -192], [108, -172], [128, -172], [128, -192]] }, // prettier-ignore
    { poly: [[10, -148], [48, -156], [56, -112], [18, -104]], roads: true, parked: true }, // prettier-ignore
  ],
  replaces: [
    'Golden Triangle',
    'Seated Buddha In Golden Triangle',
    'ゴールデントライアングルパーク',
    'พระพุทธนวล้านตื้อ สามเหลี่ยมทองคำ',
    'Phra Chiang Saen Si Phaendin',
    'เรือแก้วกุศลธรรม. สามเหลี่ยมทองคำ',
    'Wat Phra That Phu Khao',
    'Two elefants',
    'Sop Ruak - the center of the Golden Triangle',
  ],
  about:
    'Here the brown Ruak runs into the Mekong. You stand in Thailand; the land between the two rivers is Myanmar, the far bank is Laos. A great golden image sits on a ship on the bank and looks out over the water.',
};
