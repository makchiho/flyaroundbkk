export const place = {
  id: 'karon',
  name: 'Karon Beach',
  local: 'หาดกะรน',
  lon: 98.2935,
  lat: 7.84,
  level: 0, // heights are metres above the sea
  reach: 1700,
  pads: [],
  // huts of the map on the open sand, where our stands are
  clear: [
    { poly: [[131, 714], [149, 714], [149, 732], [131, 732]], grass: true }, // prettier-ignore
    { poly: [[127, 614], [145, 614], [145, 632], [127, 632]], grass: true }, // prettier-ignore
    { poly: [[130, 627], [148, 627], [148, 645], [130, 645]], grass: true }, // prettier-ignore
    { poly: [[127, 566], [145, 566], [145, 584], [127, 584]], grass: true }, // prettier-ignore
  ],
  about:
    'Three kilometres of sand with hardly a bend in them. The grains are so fine and so nearly pure quartz that they squeak under bare feet when they are dry.',
};
