// Where the cabbages of Phu Thap Boek are weighed and packed, in a bend of the road 400 metres further down. Made up, on open ground of the map.
export const place = {
  id: 'cabbage-yard',
  name: 'The cabbage scales',
  local: 'ลานชั่งกะหล่ำ',
  lon: 101.110469,
  lat: 16.877625,
  yaw: 0,
  arrive: { x: -3, z: -8, yaw: 165 }, // where a visitor stands first, and which way they look
  reach: 700,
  pads: [{ poly: [[-11, -9], [11, -9], [11, 10], [-11, 10]], y: 0, soft: 7, soil: 6 }], // prettier-ignore
  clear: [[[-13, -16], [13, -16], [13, 12], [-13, 12]]], // prettier-ignore
  about: 'Everything that grows up there comes past this scale. The scale has never been wrong, says the scale’s owner.',
};
