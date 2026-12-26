export const place = {
  id: 'white-temple',
  name: 'Wat Rong Khun, the White Temple',
  local: 'วัดร่องขุ่น',
  lon: 99.76322,
  lat: 19.82424,
  yaw: 278.8, // the hall looks a little south of east
  reach: 1600,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10 },
    { poly: [[-106, -108], [36, -108], [27, -20], [12, 71], [-106, 74]], y: 0, soft: 14 }, // prettier-ignore
  ],
  clear: [
    [[-106, -110], [38, -110], [29, -20], [14, 72], [-48, 73], [-104, 76]], // prettier-ignore
  ],
  replaces: ['Wat Rong Khun', 'White Temple', 'วัดร่องขุ่น'],
  about:
    'The White Temple. An artist from the village began it in 1997 and has built on it ever since: white for the purity of the Buddha, mirror glass for his wisdom that shines over the world.',
};
