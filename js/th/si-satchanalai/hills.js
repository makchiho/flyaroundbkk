// The two hills behind the elephants: where they are, how high (metres over the court of Wat Chang Lom), and the stairs that climb them.
// Plan after the open map; heights from the open model of the land less the height of the trees, 114 steps of laterite as on the spot.
export const FIRE = { x: 134.9, z: -207, y: 20 }, // Khao Phanom Phloeng, the hill of the holy fire
  GOLD = { x: -122.8, z: -350, y: 32 }; // Khao Suwan Khiri, the hill of gold
export const RISE = [
  { a: [119.1, -135.7], b: [135.5, -188], y0: 0.8, y1: 20, w: 3.2, n: 114 },
  { a: [-52, -318], b: [-104, -343], y0: 14.4, y1: 32, w: 2.4, n: 96 },
];
// the path from one hill to the other
export const RIDGE = [
  [FIRE.x, FIRE.z + 15],
  [FIRE.x - 9, FIRE.z],
  [FIRE.x - 24, FIRE.z - 14],
  [97, -233.8],
  [15.2, -283.6],
  [-20, -303],
  [-52, -318],
];
