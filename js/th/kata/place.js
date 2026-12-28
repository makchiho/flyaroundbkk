export const place = {
  id: 'kata',
  name: 'Kata Beach',
  local: 'หาดกะตะ',
  lon: 98.296,
  lat: 7.82,
  arrive: { x: 176.8, z: -63.4, yaw: 303, pitch: 0.03 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 1200,
  pads: [],
  // houses of the map where our stands and umbrellas are
  clear: [
    // the sand and the shallows: what lies there is ours, not the ordinary beach of the map
    { poly: [[-235, -420], [-113, -340], [-25, -260], [34, -180], [93, -100], [139, -20], [177, 60], [207, 140], [230, 220], [256, 300], [274, 380], [280, 420], [374, 420], [368, 380], [346, 300], [322, 220], [298, 140], [263, 60], [224, -20], [175, -100], [136, -180], [67, -260], [-11, -340], [-138, -420]], grass: true }, // prettier-ignore
    { poly: [[352, 334], [362, 334], [362, 344], [352, 344]], grass: true }, // prettier-ignore
    { poly: [[342, 304], [352, 304], [352, 314], [342, 314]], grass: true }, // prettier-ignore
    { poly: [[4, -298], [30, -298], [30, -272], [4, -272]], grass: true }, // prettier-ignore
  ],
  about:
    'A bay of pale sand with the small island Ko Pu before it. From May to October the monsoon sends in waves, and half the town learns to surf; in winter the sea lies flat and the umbrellas stand in rows.',
};
