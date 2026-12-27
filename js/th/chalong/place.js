export const place = {
  id: 'chalong',
  name: 'Wat Chalong',
  local: 'วัดไชยธาราราม (วัดฉลอง)',
  lon: 98.337,
  lat: 7.8465,
  arrive: { x: 8, z: 12, yaw: 50, pitch: 0.34 }, // where a visitor stands first, and which way they look
  yaw: 0,
  reach: 2600,
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 3, y: 0, soft: 5 },
    { poly: [[-32, -46], [-46, -66], [-39, -84], [2, -70], [40, -62], [70, -42], [120, -4], [104, 38], [66, 24], [18, 4], [4, -10], [-16, -14]], y: 0, soft: 8 },
    { poly: [[-54, -14], [-22, -3], [-31, 18], [-62, 6]], y: 0, soft: 5 },
  ],
  // prettier-ignore
  clear: [
    [[-29, -48], [-48, -64], [-40, -84], [2, -71], [6, -93], [30, -88], [32, -66], [40, -60], [70, -42], [120, -4], [104, 38], [66, 24], [30, 14], [18, 2], [6, -12], [-18, -14]],
    [[-54, -14], [-22, -3], [-31, 18], [-62, 6]],
    // the paving by the long sala: no blade between its slabs
    [[-21, -5], [-33, -9], [-55, -17], [-66, 6], [-34, 19], [-27, 12], [-10, 17], [0, 24], [10, 27], [20, 23], [18, 6], [3, -10], [-16, -14.5]],
  ],
  // kept lawns before the halls
  // prettier-ignore
  ground: [
    // the paved yard first: no grass between its slabs
    { kind: 6, poly: [[-30, -46], [-44, -66], [-38, -82], [2, -69], [39, -60.5], [70, -40.5], [118, -4], [103, 36], [66, 23], [30, 12], [18, 3], [4, -10], [-16, -14.5]] },
    { kind: 6, poly: [[-21, -5], [-33, -9], [-55, -17], [-66, 6], [-34, 19], [-27, 12], [-10, 17], [0, 24], [10, 27], [20, 23], [18, 6], [3, -10], [-16, -14.5]] },
    { kind: 3, poly: [[-70, -20], [-62, 22], [-34, 40], [-3, 49], [17, 55], [53, 66], [66, 44], [104, 38], [120, -4], [70, -42], [-20, -48]] },
  ],
  about:
    'The largest and best loved temple of Phuket. In 1876, when miners rose in revolt, the people sheltered here with its abbot Luang Pho Chaem, who was known for his herbs and his calm. They still come to press gold leaf on his image.',
};
