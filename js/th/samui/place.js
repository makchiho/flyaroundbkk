export const place = {
  id: 'samui',
  name: 'Wat Phra Yai, the Big Buddha of Samui',
  local: 'วัดพระใหญ่ เกาะสมุย',
  lon: 100.0598,
  lat: 9.57083,
  yaw: 0,
  arrive: { of: 'ko-samui', x: 54, z: 0, yaw: 270 }, // where a visitor stands first, and which way they look
  reach: 4000,
  level: 2.6, // the court lies a man's height or two above the sea
  pads: [
    { x: -38, z: 4, r: 46, y: -0.4, soft: 14, cap: true }, // the survey from space took the roofs here for a hill
    { poly: [[-26,-30],[6,-36],[40,-12],[92,6],[112,14],[104,48],[80,62],[10,42],[-26,30]], y: 0, soft: 9 },
    { x: 0, z: 0, r: 27, y: 0, soft: 5 },
  ],
  clear: [
    { poly: [[-44,-34],[22,-34],[22,-13],[66,-14],[96,6],[96,30],[50,18],[50,42],[14,42],[14,34],[-44,34]], roads: false },
  ],
  replaces: ['Wat Phra Yai', 'วัดพระใหญ่', 'Big Buddha'],
  about:
    'On the little island of Ko Fan, now joined to Samui by a causeway, sits a golden Buddha twelve metres high, made in 1972. He is seen from far out at sea.',
}; // prettier-ignore
