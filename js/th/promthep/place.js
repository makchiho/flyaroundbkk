// The back of the cape along the trail, [x, z, height]: the height model breaks off there in a wall of twelve metres right across the way, where in
// life one walks down an even ridge of grass
const RIDGE = [[-29.5, 101.2, 12.5], [-23.7, 105.2, 11.6], [-22.1, 112.1, 10.8], [-27.1, 118.3, 8.6], [-32.6, 124.1, 6.5], [-38.1, 129.9, 4.3], [-41.4, 137.0, 2.3], [-43.6, 144.7, 0.4], [-47.2, 151.8, -1.5], [-51.8, 158.3, -3.9], [-54.0, 165.5, -6.7], [-52.6, 173.1, -9.5], [-56.0, 179.6, -12.3], [-61.5, 185.5, -15.2], [-64.9, 192.6, -18.2], [-68.1, 200.0, -21.2], [-74.0, 204.8, -23.9], [-78.8, 210.4, -26.5], [-79.4, 218.2, -29.0], [-77.1, 225.8, -31.6], [-81.4, 232.4, -32.7], [-83.5, 240.1, -33.9], [-85.6, 247.8, -35.0]]; // prettier-ignore
export const place = {
  id: 'promthep',
  name: 'Promthep Cape',
  local: 'แหลมพรหมเทพ',
  lon: 98.3053,
  lat: 7.76241,
  arrive: { of: 'promthep', x: -8, z: 91, y: 15.8, yaw: 207, pitch: -0.03 }, // where a visitor stands first, and which way they look
  yaw: 0,
  level: 44.9, // stated, so that the rocks keep to the sea whatever is measured anew of the land; see SEA in index.js
  reach: 2200,
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 2.5, y: 0, soft: 4 },
    { x: -0.5, z: -25.6, r: 12.4, y: -4.4, soft: 4 },
    { x: 37, z: 48, w: 24, d: 15, turn: 0, y: 7.6, soft: 4 },
    { poly: [[-16, 62], [-18, 78], [-11, 92], [2, 98], [16, 97], [27, 90], [30, 80], [19, 72], [2, 66]], y: 15.7, soft: 5 },
    // the height model has 30 m between its points and ends the cape in a wall like a sawn plank: let it come down to the rocks as it does
    { poly: [[-146, 205], [-144, 285], [-172, 298], [-214, 316], [-238, 345], [-254, 372], [-272, 398], [-288, 418], [-420, 418], [-420, 205]], y: -37.6, soft: 34, cap: true },
    { poly: [[30, 214], [-36, 212], [-50, 246], [-64, 268], [-82, 295], [-101, 318], [-113, 345], [-136, 372], [-166, 396], [-200, 420], [-100, 480], [30, 480]], y: -40.6, soft: 44, cap: true },
    { poly: [[-300, 412], [-262, 440], [-214, 424], [-190, 500], [-340, 500]], y: -41.2, soft: 88, cap: true },
    ...RIDGE.map(([x, z, y]) => ({ x, z, r: 8, y, soft: 16 })),
    // a lump of the height model beside the trail, as high as a house, that stood dark before the sunset
    ...[[-15, 127, 5.8], [-16, 136, 3.6], [-18, 145, 0.6]].map(([x, z, y]) => ({ x, z, r: 5, y, soft: 9 })),
    // and the wall it makes of the slope over the trail further down: a swell of grass instead
    ...[[-102, 205, -28.5], [-105, 214, -29.6], [-106, 223, -30.4], [-106, 232, -30.8], [-107, 241, -31], [-107, 250, -31.2], [-108, 259, -31.4], [-109, 268, -31.8]].map(([x, z, y]) => ({ x, z, r: 5, y, soft: 13 })), // prettier-ignore
  ],
  // prettier-ignore
  clear: [
    [[24, 38], [50, 38], [50, 58], [24, 58]],
    [[11, 27], [20, 27], [20, 41], [11, 41]],
    [[-18, 60], [-20, 78], [-12, 95], [2, 101], [18, 100], [30, 92], [33, 80], [19, 69], [2, 62]],
    [[-13, -26], [-9, -36], [0, -39], [9, -35], [12, -26], [9, -16], [0, -12], [-10, -16]],
    [[17, -30], [44, -44], [48, -36], [21, -22]],
    [[78, -92], [94, -94], [92, -24], [82, -24], [77, -74]], // the row of minibuses in the car park
    { poly: [[-150, -70], [-34, -56], [-20, -10], [-16, 60], [30, 78], [52, 96], [66, 150], [60, 215], [-40, 262], [-90, 330], [-200, 450], [-300, 460], [-300, 380], [-170, 250], [-150, 100]], grass: true },
  ],
  // the back and the western side of the cape are grass, where the map has woods: from the wall one looks over it to the sea
  ground: [
    // the car park, on its outline
    { kind: 6, poly: [[79, -97], [116, -102], [109, -66], [97, -12], [83, -16], [77, -40], [73, -76]] }, // prettier-ignore
    {
      kind: 3,
      poly: [
        [-150, -70],
        [-34, -56],
        [-20, -10],
        [-16, 60],
        [30, 78],
        [52, 96],
        [66, 150],
        [60, 215],
        [-40, 262],
        [-90, 330],
        [-200, 450],
        [-300, 460],
        [-300, 380],
        [-170, 250],
        [-150, 100],
      ],
    },
  ],
  about:
    'The southern end of Phuket, where people gather in the evening to see the sun go down behind the islands. A path runs down through grass and sugar palms to the last rocks, and a white lighthouse looks out from the hill.',
};
