// Heights: the court is 0, the avenue lies 12.7 m lower, its foot 17.5 m. The axis of the temple points 5.8 degrees north of east.
export const place = {
  id: 'phanom-rung',
  name: 'Phanom Rung',
  local: 'ปราสาทพนมรุ้ง',
  lon: 102.940256,
  lat: 14.531904,
  yaw: 264.2,
  reach: 4500,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10 },
    { poly: [[-26, 338], [24, 338], [24, 356], [-26, 356]], y: -17.5, soft: 14 },
    { poly: [[-14, 324], [14, 324], [14, 340], [-14, 340]], y: -16, soft: 8 },
    { poly: [[-16, 126], [16, 126], [16, 326], [-16, 326]], y: -12.75, soft: 12 },
    { poly: [[14, 288], [88, 288], [88, 352], [14, 352]], y: -12.75, soft: 14 },
    { poly: [[-12, 120], [12, 120], [12, 129], [-12, 129]], y: -11.6, soft: 6 },
    { poly: [[-12, 112], [12, 112], [12, 121], [-12, 121]], y: -9.5, soft: 6 },
    { poly: [[-12, 104], [12, 104], [12, 113], [-12, 113]], y: -7.4, soft: 6 },
    { poly: [[-12, 96], [12, 96], [12, 105], [-12, 105]], y: -5.3, soft: 6 },
    { poly: [[-12, 87], [12, 87], [12, 97], [-12, 97]], y: -3.2, soft: 6 },
    { poly: [[-24, 66], [24, 66], [24, 87.4], [-24, 87.4]], y: -0.8, soft: 10 },
    { poly: [[-40, -36], [36, -36], [36, 70], [-40, 70]], y: 0, soft: 14 },
  ], // prettier-ignore
  clear: [
    [[-37, -32], [32, -32], [32, 90], [-37, 90]],
    { poly: [[-14, 88], [16, 88], [16, 350], [-14, 350]], roads: true },
    [[14, 294], [84, 294], [84, 350], [14, 350]],
  ], // prettier-ignore
  replaces: ['Phanom Rung', 'ปราสาทพนมรุ้ง', 'Prasat Phanom Rung'],
  about:
    'A Khmer temple of the 10th to 13th century on the rim of an extinct volcano, dedicated to Shiva. An avenue, three bridges of serpents and a great stair lead up to it; on a few days of the year the sun rises straight through its fifteen doorways.',
};
