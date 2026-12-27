export const place = {
  id: 'brick-ruin',
  name: 'Wat Ton Tan',
  local: 'วัดต้นตาล (ร้าง)',
  lon: 100.4875,
  lat: 14.3215,
  yaw: 270,
  arrive: { x: 9, z: 40, yaw: 346 }, // where a visitor stands first, and which way they look
  reach: 1300,
  level: 2.9, // the zero the land gave it (tools/dev/sukhothai/zero.mjs), said so that it stays there
  pads: [
    { x: 0, z: 0, r: 22, y: 0, soft: 6 },
    {
      poly: [
        [-30, -34],
        [30, -34],
        [30, 50],
        [-30, 50],
      ],
      y: 0,
      soft: 18,
    },
  ],
  clear: [
    [
      [-44, -50],
      [44, -50],
      [44, 66],
      [-44, 66],
    ],
  ],
  about:
    'A temple of the old capital, left four hundred years ago: a prang of brick, two chedis that lean, a hall without a roof. Made up from many like it in the fields round Ayutthaya.',
};
