// Ko Muk, Trang: Tham Morakot, the emerald cave. A tunnel of some 80 m through the foot of the cliff, dark in the middle, and behind it a beach at the
// bottom of a shaft that is open to the sky. The coast is the open map's and the heights are the survey's; where on this coast the mouth lies, how the
// tunnel bends and the shape of the shaft are made up.
export const SHAFT = [14, 6];
export const BEACH = [[14, -6], [34, -8], [36, 22], [14, 26], [6, 22], [10, 8]]; // prettier-ignore
export const RAFT = [-114, -91];
/** the middle of the tunnel: x, height, z, radius */
export const TUNNEL = [[-84, 0.9, -65, 4.7], [-71, 0.6, -51, 4], [-60, 0.4, -34, 3.5], [-52, 0.3, -16, 3.3], [-37, 0.3, -7, 3.3], [-22, 0.4, -13, 3.5], [-8, 0.6, -12, 3.9], [3, 1.1, -2, 4.6]]; // prettier-ignore
const FOOT = [[-128, 2], [-116, -34], [-98, -62], [-74, -90], [-44, -116], [-4, -128], [34, -108], [50, -40], [56, 8], [42, 40], [8, 50], [-36, 40], [-84, 20]]; // prettier-ignore
export const place = {
  id: 'morakot',
  name: 'Emerald Cave, Ko Muk',
  local: 'ถ้ำมรกต เกาะมุก',
  lon: 99.28729,
  lat: 7.37419,
  level: 0, // heights are metres above the sea
  reach: 3000,
  arrive: { of: 'morakot', x: -114, z: -91, yaw: 128, see: [[-86, 3, -67, 6], [-86, 4, -67, 6]] }, // on the pontoon, the mouth before one's eyes
  pads: [
    // the land has no tunnels: under the rock of index.js it goes down below the sea, and a strip before it as well, for the map's own cliff stands
    // further out. (That also takes away a pond on the hill, for which the picture from space held the shade of the cliff)
    { poly: FOOT, y: -4.4, soft: 9, cap: true, soil: 8 },
    { poly: BEACH, y: 1.3, soft: 9, soil: 8 },
  ], // prettier-ignore
  clear: [{ poly: [[-130, 20], [-100, -50], [-40, -120], [40, -100], [90, 0], [60, 70], [-60, 70]] }], // prettier-ignore
  about: 'Boats wait before a low mouth in the cliff. One swims in with a lamp, loses the light behind one bend, and sees green water glow behind the next.',
}; // prettier-ignore
