export const place = {
  id: 'umphang-rafts',
  name: 'Mae Klong Raft Camp',
  local: 'แคมป์แพแม่กลอง อุ้มผาง',
  lon: 98.818573,
  lat: 15.918457,
  yaw: 0,
  level: 424.68, // the river at the landing
  arrive: { of: 'umphang-rafts', x: -7.5, z: 9, yaw: -50, pitch: -0.07 }, // on the sand, the rafts and the bend before them
  reach: 900,
  // prettier-ignore
  pads: [
    // the camp under the trees, cut into the inner side of the bend, and the sand before it, down to the water
    { poly: [[-8, -19], [-8, 2], [-5, 11], [0, 22], [15, 20], [17, 0], [13, -17]], y: 1.75, soft: 17 },
    { poly: [[-15.4, -21], [-16.6, -9], [-16.3, 3], [-12.4, 13.4], [-8, 24.5], [-2.5, 22.5], [-7, 11.5], [-9.6, 2], [-10, -9], [-9.6, -18]], y: 0.3, soft: 3.2, soil: 7 },
    // the lower sandbank
    { poly: [[93, 311], [92, 337], [83, 336], [83, 312]], y: 0.9, soft: 13 },
    { poly: [[103, 311], [101.4, 326], [99.8, 337], [94, 337], [95.5, 311]], y: -0.28, soft: 3, soil: 7 },
  ],
  // prettier-ignore
  clear: [
    [[-20, -26], [-21, -9], [-20, 5], [-16, 15], [-10, 28], [2, 27], [18, 22], [20, 0], [15, -20]],
    [[108, 309], [105, 326], [103, 339], [83, 338], [83, 310]],
  ],
  about:
    'Rafts of bamboo lie on a sandbank of the Mae Klong, seven kilometres from Thi Lo Su. One of them drifts down two bends of the gorge and is poled back again.',
};
