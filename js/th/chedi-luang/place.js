export const place = {
  id: 'chedi-luang',
  name: 'Wat Chedi Luang',
  local: 'วัดเจดีย์หลวงวรวิหาร',
  lon: 98.986571,
  lat: 18.786955,
  arrive: { of: 'chedi-luang', x: 45, z: 45, yaw: 312, pitch: 0.25 }, // where a visitor stands first, and which way they look
  yaw: 268.3,
  reach: 1600,
  pads: [
    { x: 0, z: 0, r: 40, y: 0, soft: 10 },
    { poly: [[-49, -79], [24, -79], [41, -52], [41, 44], [30, 50], [30, 152], [-36, 152], [-36, 60], [-49, 46]], y: 0, soft: 6 },
    { poly: [[74, 91], [98, 91], [98, 146], [74, 146]], y: 0, soft: 4 },
  ],
  clear: [
    { poly: [[-41.5, -42], [42, -42], [42, 42], [29.8, 47.5], [29.8, 150], [-35.6, 150], [-35.6, 106], [-30, 60], [-41.5, 46]], roads: true },
    [[-49, -79.5], [6, -79.5], [6, -57], [24.6, -57], [24.6, -41], [-49, -41]],
    [[-50, -12], [-41, -12], [-41, -4], [-50, -4]],
    [[78, 93], [97, 93], [97, 143.5], [79.5, 143.5]],
    // shelters of the map along the lane, which stand as bare frames before the chedi
    [[31, 49], [73, 49], [73, 151], [31, 151]],
  ],
  replaces: ['Wat Chedi Luang Stupa 3.0', 'Pra Wihan Luang', 'Ho Inthakhin City Pillar Shrine Chiang Mai', 'วิหารหลวงปู่มั่น ภูริทตฺโต'],
  about:
    'The great brick chedi in the middle of the old town was about 82 metres high until an earthquake broke it in 1545. The city pillar and its giant yang tree stand by the entrance.',
}; // prettier-ignore
