// Heights: the court is 0, the avenue lies 12.7 m lower, its foot 17.5 m. The axis of the temple points 5.8 degrees north of east.
export const place = {
  id: 'phanom-rung',
  name: 'Phanom Rung',
  local: 'ปราสาทพนมรุ้ง',
  lon: 102.940256,
  lat: 14.531904,
  yaw: 264.2,
  arrive: { of: 'phanom-rung', x: 0, z: 160, y: -12.6, yaw: 0 }, // where a visitor stands first, and which way they look
  reach: 4500,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10 },
    { poly: [[-6, 352], [6, 352], [6, 410], [-6, 410]], y: -17.5, soft: 10 }, // the way in, cut a little into the hill
    { x: -3, z: 446, r: 4, y: -19.4, soft: 4 },
    { poly: [[-26, 338], [24, 338], [24, 356], [-26, 356]], y: -17.5, soft: 14 },
    { poly: [[-14, 324], [14, 324], [14, 340], [-14, 340]], y: -16, soft: 8 },
    { poly: [[-16, 126], [16, 126], [16, 326], [-16, 326]], y: -12.75, soft: 12, soil: 3 },
    { poly: [[14, 288], [88, 288], [88, 352], [14, 352]], y: -12.75, soft: 14 },
    { poly: [[-24, 66], [24, 66], [24, 87.4], [-24, 87.4]], y: -0.8, soft: 10, soil: 6 },
    { poly: [[-40, -36], [36, -36], [36, 70], [-40, 70]], y: 0, soft: 14, soil: 6 },
    // under the stair, a hand below its landings; the lower one wins, so that no earth lies on a step
    { poly: [[-13, 88.5], [13, 88.5], [13, 96.9], [-13, 96.9]], y: -3.28, soft: 4 },
    { poly: [[-13, 96.7], [13, 96.7], [13, 105.1], [-13, 105.1]], y: -5.36, soft: 4 },
    { poly: [[-13, 104.9], [13, 104.9], [13, 113.3], [-13, 113.3]], y: -7.44, soft: 4 },
    { poly: [[-13, 113.1], [13, 113.1], [13, 121.5], [-13, 121.5]], y: -9.52, soft: 4 },
    { poly: [[-13, 121.3], [13, 121.3], [13, 129.7], [-13, 129.7]], y: -11.60, soft: 4 },
    // the same under the three flights at the foot of the avenue
    { poly: [[-7.5, 314.9], [7.5, 314.9], [7.5, 324], [-7.5, 324]], y: -14.42, soft: 5 },
    { poly: [[-7.5, 323.9], [7.5, 323.9], [7.5, 333], [-7.5, 333]], y: -16.06, soft: 5 },
    { poly: [[-7.5, 332.9], [7.5, 332.9], [7.5, 352], [-7.5, 352]], y: -17.7, soft: 6 },
  ], // prettier-ignore
  clear: [
    [[-37, -32], [32, -32], [32, 90], [-37, 90]],
    { poly: [[-14, 88], [16, 88], [16, 350], [-14, 350]], roads: true },
    [[14, 294], [84, 294], [84, 350], [14, 350]],
    { poly: [[-6, 340], [6, 340], [7, 440], [13, 474], [18, 480], [92, 475], [92, 490], [12, 493], [0, 480], [-8, 452], [-8, 440]], grass: true },
    // and no blade on the path itself
    [[-2.1, 342], [2.1, 342], [2.1, 396], [3.4, 430], [7.2, 462], [10, 476], [17, 483.6], [40, 484.6], [66, 481.6], [79, 480], [79, 485.4], [66, 486.4], [40, 489.6], [15, 488.4], [6, 479], [2.8, 462], [-1, 430], [-2.1, 396]],
    // the axis is open to the west: the evening sun reaches the temple over the slope
    { poly: [[-44, -110], [44, -110], [40, -30], [-46, -30]], grass: true },
  ], // prettier-ignore
  replaces: ['Phanom Rung', 'ปราสาทพนมรุ้ง', 'Prasat Phanom Rung'],
  about:
    'A Khmer temple of the 10th to 13th century on the rim of an extinct volcano, dedicated to Shiva. An avenue, three bridges of serpents and a great stair lead up to it; on a few days of the year the sun rises straight through its fifteen doorways.',
};
