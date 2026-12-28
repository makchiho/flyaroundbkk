// Heights are metres above the sea: the court lies at 27, the summit of the stair at 278. The survey from space sees only some 140 m up there, so
// the whole horn above that is modelled, and the cliff over the court with it.
export const COURT = 27,
  TOP = 278;
export const place = {
  id: 'tiger-cave',
  name: 'Wat Tham Suea',
  local: 'วัดถ้ำเสือ',
  lon: 98.9245,
  lat: 8.1265,
  arrive: { of: 'tiger-cave', x: 49, z: 79, yaw: 338, pitch: 0.3, see: [[51, 31, 70, 6], [51, 34, 64, 9]] }, // where a visitor stands first, and which way they look
  level: 0,
  reach: 6000,
  pads: [
    { poly: [[52, -70], [130, -70], [165, 100], [172, 215], [150, 306], [20, 340], [-20, 330], [-6, 262], [14, 212], [22, 180], [44, 168], [44, 122], [30, 108], [36, 74], [54, 50], [52, 0]], y: COURT, soft: 34 }, // prettier-ignore
    // the gorge of the stair to the valley
    ...[[38, 14, 26], [28, 0, 33], [15, -15, 56], [4, -27, 73], [-10, -38, 86]].map(([x, z, y]) => ({ x, z, r: 7, y, soft: 12, cap: true })),
  ],
  clear: [
    // the summit, the stair and the cliff
    [[-206, -14], [-172, -14], [-168, 28], [-150, 36], [-132, 12], [-106, -6], [-86, 0], [-66, -22], [-34, -26], [-10, -44], [36, -8], [58, 10], [62, 78], [30, 82], [0, 40], [-30, 14], [-62, 0], [-86, 24], [-120, 32], [-140, 58], [-160, 70], [-206, 72]], // prettier-ignore
    [[30, 118], [76, 126], [74, 176], [30, 176]],
    [[74, 176], [168, 214], [130, 308], [38, 272]],
  ],
  about:
    'A temple of forest monks since 1975, among caves at the foot of a limestone wall. One cave shows the paw of a tiger in the rock. 1,237 steps, some of them knee-high, go up to the great golden image on the peak; whoever is down again knows what a step is.',
}; // prettier-ignore
