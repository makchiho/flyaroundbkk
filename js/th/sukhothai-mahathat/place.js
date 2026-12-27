export const place = {
  id: 'sukhothai-mahathat',
  name: 'Wat Mahathat, Sukhothai',
  local: 'วัดมหาธาตุ สุโขทัย',
  lon: 99.703697,
  lat: 17.016882,
  yaw: 262,
  level: 60.445, // the untouched land at the origin; it must be said, or nobody can swim in the ponds
  arrive: { of: 'sukhothai', x: 71, z: 19, yaw: -88 }, // where a visitor stands first, and which way they look: over the lotus pond to the towers
  reach: 2200,
  // the precinct, then its waters: the moat on three sides, the ponds in the north, the one before the east front; pool: their surface, WATER of index.js
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10 },
    { poly: [[-110, -118], [121, -119], [135, -10], [150, 150], [-114, 152]], y: 0, soft: 14 },
    { poly: [[103.7, -107.3], [-95.4, -104.6], [-97.8, 146], [-111.5, 147.4], [-107.6, 26.4], [-106.5, -58], [-107.5, -110.2], [-66.9, -110.4], [7.8, -110.6], [105.6, -113.7], [108.9, -109.1], [110.2, -103.5], [113.9, -84.6], [117.1, -46.2], [120.4, -6.4], [122.8, 6.3], [124.7, 25.8], [128, 59.3], [128.1, 79.6], [133.8, 117.9], [134.2, 134], [132.1, 136], [124.3, 134.7], [117.8, 66.2]], y: -2.3, soft: 1, dry: true, pool: -0.5 },
    { poly: [[87.4, -65], [71.1, -67.1], [42.1, -66.1], [33.9, -63.1], [35.3, -41.3], [38.5, -36.6], [71.8, -37.5], [88, -42.5], [90.4, -52.9]], y: -2.3, soft: 1, dry: true, pool: -0.5 },
    { poly: [[11.3, 97.2], [-12.2, 98.8], [-15.8, 102.7], [-17.3, 126.5], [-11.4, 133.2], [-1.3, 133.6], [10.8, 132.1], [16, 126.9], [13.8, 101]], y: -2.3, soft: 1, dry: true, pool: -0.5 },
    { poly: [[69.1, 64.2], [29.2, 65], [26.5, 66.4], [24.3, 76.9], [27.5, 79.5], [59.7, 79.7], [60.6, 75.2], [66.3, 72.2], [71.5, 71.9], [70.9, 67.3]], y: -2.3, soft: 1, dry: true, pool: -0.5 },
    { poly: [[66.3, 11.5], [62.5, 8.3], [55.8, 8.8], [48.1, 11.3], [44.1, 17.2], [44, 23.6], [48.6, 26.7], [54.4, 28.4], [61.3, 28.2], [65.4, 26.2], [67.4, 20.9], [67.3, 16.2]], y: -2.3, soft: 1, dry: true, pool: -0.5 },
  ],
  // prettier-ignore
  clear: [
    [[-112, -118], [126, -120], [140, 148], [-114, 150]],
    { poly: [[-94, -103], [103, -106], [120, 98], [122, 147], [-97, 149]], roads: true },
    [[-52, 176], [-2, 176], [-2, 216], [-52, 216]], // a big roof without a name, east of the way in: it became a warehouse. The pavilions of index.js stand there
    { poly: [[-60, 158], [6, 158], [6, 218], [-60, 218]], parked: true },
  ],
  replaces: ['วัดมหาธาตุ', 'พระเจดีย์ประธาน', 'Chedi Hayod', 'pra Ubosot'],
  about:
    'The great temple in the middle of the old city of Sukhothai: a tower with a lotus bud among eight smaller ones, a hall of which the columns are left, some two hundred chedis, and ponds in which all of it stands on its head.',
};
