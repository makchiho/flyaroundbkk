export const place = {
  id: 'nakhon-pathom',
  name: 'Phra Pathom Chedi',
  local: 'พระปฐมเจดีย์',
  lon: 100.060113,
  lat: 13.819672,
  yaw: 171.6, // the great stair looks north, to the railway station
  level: 6.6, // the streets round it: the radar took the chedi itself for a hill
  arrive: { of: 'pathom-chedi', x: 0, z: 150, yaw: 0, pitch: 0.27 }, // where a visitor stands first, and which way they look: on the avenue
  reach: 6000,
  pads: [{ x: 0, z: 0, r: 114, y: 0, soft: 16 }],
  ground: [{ poly: [[-122, -118], [122, -118], [122, 150], [-122, 150]], kind: 3 }], // prettier-ignore
  // prettier-ignore
  clear: [
    [[0, 90], [27, 86], [52, 73], [73, 53], [86, 28], [90, 0], [86, -28], [73, -53], [52, -73], [27, -86], [0, -90], [-27, -86], [-52, -73], [-73, -53], [-86, -28], [-90, 0], [-86, 28], [-73, 53], [-52, 73], [-27, 86]],
    [[-30, 80], [30, 80], [30, 120.5], [-30, 120.5]],
    // the grounds of the temple, all lawn and old trees up to the four streets round them
    { poly: [[-122, -118], [122, -118], [122, 150], [-122, 150]], grass: true },
  ],
  replaces: ['Phra Pathom Chedi', 'พระปฐมเจดีย์', 'องค์พระปฐมเจดีย์'],
  about:
    'With 120 metres one of the tallest chedis in the world, a bell of brick under glazed tiles the colour of honey. Much older towers are hidden inside it. A round cloister with four halls runs about its foot.',
};
