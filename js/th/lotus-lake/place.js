// The pier of Ban Diam on the north shore. 0 is the water of the lake, 167.75 m above the sea; the origin is the tip of the spit.
export const place = {
  id: 'lotus-lake',
  name: 'Red Lotus Lake',
  local: 'ทะเลบัวแดง กุมภวาปี',
  lon: 103.033776,
  lat: 17.211125,
  yaw: 0,
  arrive: { of: 'red-lotus', x: -3, z: -4, y: 1.1, yaw: 180 }, // where a visitor stands first, and which way they look
  level: 167.75,
  reach: 3500,
  pads: [
    { poly: [[-50, -73], [-15, -83], [6, -6], [-10, 5]], y: 1.1, soft: 4, soil: 3 }, // prettier-ignore
    { poly: [[-48, -76], [-14, -84], [16, -87], [36, -101], [28, -124], [-22, -104]], y: 1.5, soft: 7, soil: 3 }, // prettier-ignore
  ],
  clear: [[[-50, -72], [-22, -105], [29, -125], [40, -100], [14, -82], [10, 0], [-14, 10]], [[-16, -101], [-17, -115], [-4, -121], [-4, -101]], { poly: [[-19, -110], [-25, -122], [4, -135], [10, -122]], parked: true }], // prettier-ignore
  about:
    'From December to February the shallow lake of Nong Han Kumphawapi is covered with pink water lilies. Boats go out from the villages on its shore before sunrise, because the flowers close again before noon.',
};
