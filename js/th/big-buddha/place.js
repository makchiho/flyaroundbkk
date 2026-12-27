export const place = {
  id: 'big-buddha',
  name: 'Big Buddha of Phuket',
  local: 'พระพุทธมิ่งมงคลเอกนาคคีรี',
  lon: 98.3128,
  lat: 7.8277,
  arrive: { of: 'big-buddha', x: 124, z: -2.5, yaw: 269, pitch: 0.08 }, // where a visitor stands first, and which way they look
  yaw: 0,
  reach: 9000,
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 3, y: 0, soft: 4 },
    { poly: [[42, 17], [97, 3], [104, 32], [49, 47]], y: -11.5, soft: 7 },
    { poly: [[61, -14], [84, -26], [121, -20], [146, 42], [121, 58], [114, 30], [103, 33], [97, 4], [61, 2]], y: -19.6, soft: 5 },
    { x: 57, z: -5.5, w: 12, d: 13, turn: 0, y: -13.2, soft: 4 },
    // the southern court, one level from his feet to the little shrine
    { poly: [[-12, 8], [13, 8], [15, 18], [14, 33], [3, 40], [-8, 34], [-15, 21]], y: 0, soft: 6 },
    { x: 1.2, z: -3.3, r: 18.4, y: 0, soft: 7 },
    // under the great stair the hill keeps below the steps
    { x: 22.4, z: -5.2, w: 7.2, d: 7.6, turn: 0, y: -2.6, soft: 4 },
    { x: 29.6, z: -5.2, w: 7, d: 7.6, turn: 0, y: -4.8, soft: 4 },
    { x: 36.6, z: -5.2, w: 7, d: 7.6, turn: 0, y: -7.1, soft: 4 },
    { x: 43.6, z: -5.2, w: 7, d: 7.6, turn: 0, y: -9.3, soft: 4 },
    { x: 50.6, z: -5.2, w: 7, d: 7.6, turn: 0, y: -11.6, soft: 4 },
  ],
  // prettier-ignore
  clear: [
    { poly: [[-49, -52], [44, -50], [119, -26], [150, 43], [121, 63], [60, 58], [26, 66], [-6, 64], [-20, 34], [-46, 12]], roads: true, grass: true },
    [[-20, -36], [6, -40], [26, -34], [22, -20], [15, -12], [15, 6], [18, 16], [15, 34], [2, 41], [-9, 34], [-16, 22], [-25, 6], [-26, -18]],
  ],
  // the slope under him is a kept lawn, not the bare earth of the map
  ground: [
    // the paved court first: no grass between its slabs
    { kind: 6, poly: [[-20, -36], [6, -40], [26, -34], [22, -20], [15, -12], [15, 6], [18, 16], [15, 34], [2, 41], [-9, 34], [-16, 22], [-25, 6], [-26, -18]] }, // prettier-ignore
    // and the terrace with the view, below the great stair
    { kind: 6, poly: [[62, -13], [84, -25], [120.5, -19.5], [145.5, 42], [121, 57.5], [114.5, 30], [103.5, 32.6], [97.4, 4.2], [62, 1.5]] }, // prettier-ignore
    {
      kind: 3,
      poly: [
        [-46, -50],
        [44, -48],
        [116, -26],
        [146, 43],
        [119, 60],
        [60, 56],
        [26, 64],
        [-6, 62],
        [-20, 34],
        [-44, 12],
      ],
    },
  ],
  about:
    'Seated on Nakkerd Hill, 45 metres high and clad in white marble from Burma, he looks over the bay of Chalong. Pilgrims and travellers paid for him slab by slab, writing their names and wishes on the marble.',
};
