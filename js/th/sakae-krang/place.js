export const place = {
  id: 'sakae-krang',
  name: 'Floating Houses of the Sakae Krang',
  local: 'ชุมชนเรือนแพสะแกกรัง',
  lon: 100.030555,
  lat: 15.383841,
  yaw: 0,
  level: 20.7, // the ground of the temple; the river lies 4.6 m lower
  arrive: { of: 'sakae-krang', x: -14.45, z: 89.15, y: 4.2, yaw: 126 }, // where a visitor stands first, and which way they look: on the footbridge, both rows of rafts before them
  reach: 1600,
  // prettier-ignore
  pads: [
    { poly: [[-46, -48], [-34, -21], [-16, 1], [2, 20], [40, 20], [46, 0], [46, -56], [-40, -58]], y: 0, soft: 10 },
    // the promenade of the market, behind its wall
    { poly: [[-170.2, -61.1], [-163.6, -44.2], [-157.6, -27.8], [-150.9, -11.1], [-144.8, 5.7], [-144.2, 14.9], [-144.9, 24.3], [-138.4, 30.3], [-133.4, 37.6], [-132, 45.6], [-133.8, 54.2], [-130.2, 61.6], [-123.5, 67.4], [-117.9, 74.5], [-115.7, 83.2], [-114.3, 92.2], [-109.9, 100.3], [-103.2, 106.2], [-95.2, 110.5], [-86.6, 114.1], [-78.8, 117.9], [-74.7, 125.7], [-70.3, 133.8], [-68.3, 137.5], [-77.8, 147.8], [-87, 132.4], [-100.9, 123.3], [-111.1, 117.8], [-121.1, 108.7], [-127.6, 96.7], [-130.3, 80.9], [-139.3, 72.2], [-147.8, 53.6], [-150, 40], [-158.1, 28.8], [-158.5, 8.7], [-167.2, -14.2], [-176.4, -38.7], [-183.4, -56.3]], y: 0.5, soft: 0.8, soil: 17 },
  ],
  ground: [
    {
      poly: [
        [-19, -29],
        [-13, -34],
        [34, -36],
        [40, -27],
        [40, 5],
        [20, 10],
        [-5, 4],
        [-17, -7],
      ],
      kind: 17,
    },
  ], // nothing grows through the slabs of the court
  // prettier-ignore
  clear: [
    [[-56, -50], [-42, -18], [-24, 6], [-4, 26], [38, 26], [44, 6], [44, -30], [37, -40], [18, -46], [-6, -50]],
    [[-172, -64], [-146, 6], [-146, 26], [-133, 38], [-135, 56], [-112, 100], [-66, 138], [-78, 150], [-122, 112], [-151, 54], [-162, 28], [-186, -58]],
    { poly: [[-76, 146], [-80, 142], [34, 39], [38, 44]], roads: true }, // the footbridge is drawn here
  ],
  replaces: ['สะพานน้ำใจประชาชนสมโภชกรุงรัตนโกสินทร์ 200ปี', 'วัดอุโปสถาราม'],
  about:
    'More than a hundred houses still float on this quiet river at Uthai Thani, on bundles of bamboo that have to be renewed every few years. People raise giant gourami in cages beside them and grow fragrant pandanus on rafts. Over a footbridge lies Wat Ubosatharam with its painted halls.',
};
