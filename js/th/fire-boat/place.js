// A fire boat on the Mekong at Nakhon Phanom: a bamboo frame on rafts, a picture of lamps hung on it, and the raft at the bank from which one goes out.
// Such boats are sent down the river here at the end of the rains; this one, its picture and the raft are made up. It lies here all year.
export const place = {
  id: 'fire-boat',
  name: 'A boat of lights',
  local: 'เรือไฟ',
  lon: 104.788088,
  lat: 17.406501,
  yaw: 0,
  reach: 1800,
  level: 131, // the river, not its bed
  pads: [{ poly: [[-30, -30], [30, -30], [30, 30], [-30, 30]], y: -3, soft: 10 }], // prettier-ignore
  clear: [[[-116, -8], [-96, -8], [-96, 8], [-116, 8]]], // prettier-ignore
  about: 'Ten thousand oil lamps on bamboo, lit one by one and given to the river at the end of the rains.',
};
