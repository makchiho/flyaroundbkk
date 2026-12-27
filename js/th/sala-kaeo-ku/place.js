// The park of figures at Nong Khai. The origin is the point the open map gives it; x is east, z south. The land falls gently to the east.
export const place = {
  id: 'sala-kaeo-ku',
  name: 'Sala Kaeo Ku',
  local: 'ศาลาแก้วกู่',
  lon: 102.7825449,
  lat: 17.8873677,
  yaw: 0,
  arrive: { of: 'sala-kaeo-ku', x: 9, z: -19.4, yaw: 95 }, // where a visitor stands first, and which way they look
  reach: 3000,
  pads: [
    { x: 0, z: 0, r: 2, y: 0, soft: 6 },
    { x: 107, z: 4, r: 16, y: -1, soft: 6 },
    { x: -42, z: 24, r: 16, y: 0.4, soft: 6 },
  ], // prettier-ignore
  clear: [{ poly: [[-76, -30], [0, -66], [60, -84], [128, -70], [140, 10], [124, 40], [60, 8], [10, 60], [-30, 66], [-76, 24]] }], // prettier-ignore
  ground: [
    {
      poly: [
        [-76, -30],
        [0, -66],
        [60, -84],
        [128, -70],
        [140, 10],
        [124, 40],
        [60, 8],
        [10, 60],
        [-30, 66],
        [-76, 24],
      ],
      kind: 3,
    },
  ], // mown grass
  about:
    'One man dreamt it and hundreds built it, from 1978 on, of brick and cement and without a plan on paper: Hindu gods, Buddhas and serpents as high as houses, side by side in one garden. Here the great ones stand by memory of what such a park is like, not by measure: the garden is laid out freely round its real paths.',
};
