export const place = {
  id: 'pai-springs',
  name: 'Hot springs of Tha Pai',
  local: 'โป่งน้ำร้อนท่าปาย',
  lon: 98.476008,
  lat: 19.307405,
  yaw: 0,
  arrive: { x: 32, y: 2.6, z: -18, yaw: 235 }, // where a visitor stands first, and which way they look: over the hottest pool
  reach: 900,
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 5, y: 0, soft: 13 },
    { x: 27, z: -13, r: 6, y: 2.6, soft: 13 },
    { x: -22, z: -30, r: 6, y: -1.7, soft: 13 },
    { x: -44, z: -45, r: 7, y: -3.2, soft: 14 },
    { poly: [[-104, -58], [-84, -58], [-84, -40], [-104, -40]], y: -2.4, soft: 7 },
    { x: -68, z: -62, r: 10, y: -4.4, soft: 10 }, // last, or the platform lifts the ground into the pool
  ],
  // prettier-ignore
  clear: [[[-108, -76], [-60, -78], [-10, -44], [40, -28], [40, 4], [6, 10], [-16, -8], [-58, -36], [-108, -36]], [[-104.2, -48.1], [-86.2, -46.1], [-72.7, -44.3], [-58.9, -34.4], [-47.0, -29.4], [-33.1, -18.5], [-17.3, -7.7], [-6.1, 8.6], [8.6, 8.8], [19.0, 0.6], [27.7, -2.7], [26.3, -6.3], [17.0, -2.6], [7.4, 5.2], [-3.9, 5.4], [-14.7, -10.3], [-30.9, -21.5], [-45.0, -32.6], [-57.1, -37.6], [-71.3, -47.7], [-85.8, -49.9], [-103.8, -51.9]]],
  about:
    'Water comes out of the hillside near eighty degrees, hot enough for an egg, and runs down among teak trees from pool to pool. Each is cooler than the one above it. Go in where the board says you may.',
};
