export const place = {
  id: 'yai-chai-mongkhon',
  name: 'Wat Yai Chai Mongkhon',
  local: 'วัดใหญ่ชัยมงคล',
  lon: 100.592392,
  lat: 14.345513,
  yaw: 262.6,
  arrive: { x: -15.5, z: 34.5, yaw: 24, pitch: 0.54 }, // where a visitor stands first, and which way they look
  reach: 3200,
  level: 3.7, // the zero the land gave it (tools/dev/sukhothai/zero.mjs), said so that it stays there
  pads: [{ poly: [[-67, -86], [70, -86], [71, 104], [20, 104], [20, 119], [-20, 119], [-20, 104], [-68, 103]], y: 0, soft: 6 }],
  clear: [{ poly: [[-65.5, -83.5], [68, -83.2], [68.7, 102], [14, 102], [14, 119], [11, 119], [11, 103], [-8.5, 103], [-8.5, 119], [-12, 119], [-12, 102], [-66, 101]], roads: true }],
  replaces: [],
  about:
    'Founded in 1357 for monks of the forest order. Its great chedi, of 1592, is the tallest of the old capital, 62 metres high; a steep stair leads up to a chamber inside it. The images round the court wear robes of yellow cloth.',
}; // prettier-ignore
