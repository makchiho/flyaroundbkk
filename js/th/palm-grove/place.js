// Sugar palms on the dykes of the paddies of Ban Lat, beside a small lane. +z looks at the lane.
/** the palms: [x, z, height, is one climbed up?]; the first is the one the story looks up */
export const PALMS = [
  [0, 0, 15, 1], [-9.5, -3, 17, 1], [9, -7, 16, 1], [-3.5, -13, 18, 0], [17, -1.5, 14, 1], [-19, 2, 16, 0], [15, -18, 18, 1], [-14, -19, 15, 1],
  [3, -29, 17, 0], [-27, -10, 18, 1], [27, -13, 16, 0], [25, -32, 17, 0], [-23, -35, 16, 0], [-37, 1, 15, 0], [38, 0, 17, 0], [-8, -44, 18, 0], [43, -25, 15, 0], [-42, -27, 17, 0],
]; // prettier-ignore
export const TOP = 10.4; // the boards the tapper of the first palm stands on
export const place = {
  id: 'palm-grove',
  name: 'Sugar palms of Ban Lat',
  local: 'ดงตาลบ้านลาด',
  lon: 99.907711,
  lat: 13.045967,
  yaw: -99.2,
  arrive: { x: 5, z: 12, yaw: 20, pitch: 0.2 },
  reach: 900,
  pads: [
    { poly: [[-7, -6], [14, -6], [14, 21], [-7, 21]], y: 0, soft: 3, soil: 6 }, // prettier-ignore
  ],
  clear: [{ poly: [[-9, -8], [15, -8], [15, 20], [-9, 20]], parked: true }, { poly: [[-46, -48], [46, -48], [46, 8], [-46, 8]], grass: false }], // prettier-ignore
  about:
    'Phetchaburi’s sweets are made of palm sugar. Twice a day a tapper goes up a bamboo pole to the crown, shaves the flower stalk and changes the tube beneath it. A palm has to be twenty years old before it gives any sap, and then it gives it for eighty.',
};
