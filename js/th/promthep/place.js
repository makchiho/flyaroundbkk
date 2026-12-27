export const place = {
  id: 'promthep',
  name: 'Promthep Cape',
  local: 'แหลมพรหมเทพ',
  lon: 98.3053,
  lat: 7.76241,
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
  ],
  // prettier-ignore
  clear: [
    [[24, 38], [50, 38], [50, 58], [24, 58]],
    [[11, 27], [20, 27], [20, 41], [11, 41]],
    [[-18, 60], [-20, 78], [-12, 95], [2, 101], [18, 100], [30, 92], [33, 80], [19, 69], [2, 62]],
    [[-13, -26], [-9, -36], [0, -39], [9, -35], [12, -26], [9, -16], [0, -12], [-10, -16]],
    [[17, -30], [44, -44], [48, -36], [21, -22]],
    { poly: [[-150, -70], [-34, -56], [-20, -10], [-16, 60], [30, 78], [52, 96], [66, 150], [60, 215], [-40, 262], [-90, 330], [-200, 450], [-300, 460], [-300, 380], [-170, 250], [-150, 100]], grass: true },
  ],
  // the back and the western side of the cape are grass, where the map has woods: from the wall one looks over it to the sea
  ground: [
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
