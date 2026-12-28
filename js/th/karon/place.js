export const place = {
  id: 'karon',
  name: 'Karon Beach',
  local: 'หาดกะรน',
  lon: 98.2935,
  lat: 7.84,
  arrive: { x: 106, z: 676, yaw: 344 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 1700,
  pads: [],
  ground: [{ poly: [[80, 535], [119, 535], [119, 1000], [80, 1000]], kind: 8 }], // sand: the map has strips of grass in the open beach // prettier-ignore
  // huts of the map on the open sand, where our stands are
  clear: [
    // the sand and the shallows: what lies there is ours, not the ordinary beach of the map
    { poly: [[45, 400], [51, 480], [57, 560], [63, 640], [69, 720], [66, 800], [62, 880], [57, 960], [53, 1040], [46, 1100], [142, 1100], [144, 1040], [144, 960], [144, 880], [148, 800], [149, 720], [144, 640], [146, 560], [146, 480], [136, 400]], grass: true }, // prettier-ignore
    { poly: [[131, 714], [149, 714], [149, 732], [131, 732]], grass: true }, // prettier-ignore
    { poly: [[127, 614], [145, 614], [145, 632], [127, 632]], grass: true }, // prettier-ignore
    { poly: [[130, 627], [148, 627], [148, 645], [130, 645]], grass: true }, // prettier-ignore
    { poly: [[127, 566], [145, 566], [145, 584], [127, 584]], grass: true }, // prettier-ignore
  ],
  about:
    'Three kilometres of sand with hardly a bend in them. The grains are so fine and so nearly pure quartz that they squeak under bare feet when they are dry.',
};
