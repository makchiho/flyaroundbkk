export const place = {
  id: 'village-wat',
  name: 'Wat Ban Thung',
  local: 'วัดบ้านทุ่ง',
  lon: 98.3625,
  lat: 18.4975,
  yaw: 270,
  arrive: { x: 1.5, z: 62, yaw: 359 }, // where a visitor stands first, and which way they look
  reach: 1300,
  pads: [
    {
      poly: [
        [-37, -52],
        [37, -52],
        [37, 52],
        [-37, 52],
      ],
      y: 0,
      soft: 14,
    },
    { x: 0, z: 0, r: 20, y: 0, soft: 4 },
  ],
  clear: [
    [
      [-42, -58],
      [42, -58],
      [42, 66],
      [-42, 66],
    ],
  ],
  about:
    'A village temple of the north, made up from many like it: a low vihara with sweeping roofs, a gilded chedi behind, a library on its high base, drums that call to the evening chant.',
};
