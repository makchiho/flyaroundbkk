// The axis of the temple points 21 degrees east of south; the court is 0.
export const place = {
  id: 'phimai',
  name: 'Phimai',
  local: 'ปราสาทหินพิมาย',
  lon: 102.493816,
  lat: 15.221043,
  arrive: { of: 'phimai', x: 6, z: 88, yaw: 354 }, // where a visitor stands first, and which way they look
  yaw: 338.7,
  reach: 3000,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10, soil: 3 },
    { poly: [[-56, 145], [24, 145], [24, 258], [-56, 258]], y: 0, soft: 12, soil: 3 },
    { poly: [[-114, -133], [114, -133], [114, 150], [-114, 150]], y: 0, soft: 12, soil: 3 },
  ], // prettier-ignore
  clear: [
    { poly: [[-116, -138], [116, -138], [116, 152], [20, 152], [20, 256], [-14, 256], [-14, 152], [-116, 152]], roads: true },
    [[-56, 198], [-14, 198], [-14, 232], [-56, 232]],
  ], // prettier-ignore
  replaces: ['Phimai', 'ปรางค์ประธาน', 'Prasat Hin Phimai'],
  about:
    'One of the largest Khmer temples in Thailand, built from the end of the 11th century and older than Angkor Wat. Unlike most, it was a Buddhist temple from the beginning, and it looks south-east, down the old road to Angkor.',
};
