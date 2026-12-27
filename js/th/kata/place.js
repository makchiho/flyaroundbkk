export const place = {
  id: 'kata',
  name: 'Kata Beach',
  local: 'หาดกะตะ',
  lon: 98.296,
  lat: 7.82,
  level: 0, // heights are metres above the sea
  reach: 1200,
  pads: [],
  // houses of the map where our stands and umbrellas are
  clear: [
    { poly: [[352, 334], [362, 334], [362, 344], [352, 344]], grass: true }, // prettier-ignore
    { poly: [[342, 304], [352, 304], [352, 314], [342, 314]], grass: true }, // prettier-ignore
    { poly: [[4, -298], [30, -298], [30, -272], [4, -272]], grass: true }, // prettier-ignore
  ],
  about:
    'A bay of pale sand with the small island Ko Pu before it. From May to October the monsoon sends in waves, and half the town learns to surf; in winter the sea lies flat and the umbrellas stand in rows.',
};
