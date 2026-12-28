// The metres of the rafts: they lie in a row along the shore, x' along it from north to south, z' out over the lake
const O = [122, -34], TURN = -102.7; // prettier-ignore
const c = Math.cos((TURN * Math.PI) / 180), s = Math.sin((TURN * Math.PI) / 180); // prettier-ignore
/** from the metres of the rafts to those of the place */
export const at = (x, z) => [O[0] + x * c + z * s, O[1] - x * s + z * c];
export { O, TURN };
/** the middle of each of the eleven huts, in the metres of the rafts */
export const HUTS = Array.from({ length: 11 }, (_, i) => [-39.5 + i * 5.1, 3.3]);
const ISLAND = [[5, 48], [24, 50], [54, 68], [59, 92], [52, 130], [50, 190], [50, 232], [44, 262], [34, 292], [24, 330], [-34, 352], [-70, 352], [-78, 322], [-87, 292], [-78, 256], [-62, 212], [-52, 172], [-38, 134], [-22, 108], [-13, 84]]; // prettier-ignore
const BANK = [[150, -190], [262, -190], [262, 210], [58, 210], [56, 150], [58, 100], [74, 60], [104, 34], [128, 4], [140, -40], [148, -100]]; // prettier-ignore
export const place = {
  id: 'cheow-lan',
  name: 'The Three Friends, Cheow Lan Lake',
  local: 'เขาสามเกลอ เขื่อนเชี่ยวหลาน',
  lon: 98.7087,
  lat: 8.9971,
  arrive: { of: 'khao-sok', x: 113, z: -12, y: 0.5, yaw: 262, see: [[3, 20, -3, 34], [3, 40, -3, 34]] }, // where a visitor stands first, and which way they look
  yaw: 0,
  level: 85, // heights are metres above the lake
  reach: 5000,
  look: [2, 8, 2, 95, 325, 6, 45],
  pads: [
    // the island behind the rocks: the survey has it flat as a table
    { poly: [[-8, 118], [18, 100], [28, 140], [26, 240], [-6, 284], [-44, 292], [-46, 236], [-26, 170]], y: 12, soft: 24 }, // prettier-ignore
    { poly: [[-20, 160], [8, 150], [14, 200], [-8, 236], [-34, 226]], y: 22, soft: 22 }, // prettier-ignore
    // the foot of the wall behind the rafts, which the survey has full of teeth
    { poly: [[186, -156], [212, -160], [212, 30], [174, 30], [180, -40]], y: 11, soft: 15 }, // prettier-ignore
  ],
  // wood down to the rim the lake lays bare in the dry months. (Bare earth would be blue here: the picture from space shows the lake.) The first counts
  ground: [{ poly: ISLAND.map(([x, z]) => [-8 + (x + 8) * 0.955, 200 + (z - 200) * 0.975]), kind: 1 }, { poly: ISLAND, kind: 8 }, { poly: BANK, kind: 1 }], // prettier-ignore
  clear: [
    [
      [-38, 150],
      [2, 150],
      [2, 196],
      [-38, 196],
    ],
  ], // the tower stands there
  // beside the mattress in every hut, the lake before one: sleep until dawn (js/play/sleep.js)
  beds: HUTS.map(([x, z]) => [...at(x + 0.75, z + 0.3).map((v) => +v.toFixed(2)), 0.66, 282]),
  about:
    'When the valley was dammed in 1987 the lake rose round these hills and left only their heads above the water. Three of the smallest stand close together like friends who have nothing left to say to each other.',
};
