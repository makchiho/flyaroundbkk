export const place = {
  id: 'sarasin',
  name: 'Sarasin Bridge',
  local: 'สะพานสารสิน',
  lon: 98.2980825,
  lat: 8.2020816,
  yaw: 19.23, // the bridge runs along z, the mainland lies at -z, Phuket at +z
  reach: 2000,
  level: 0, // heights are metres above the sea
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 2, y: -4, soft: 3 }, // the bed of the strait
    { x: 0, z: 314, w: 15, d: 15, y: 4.5, soft: 9 }, // the ends of the bridge stand on banks of earth
    { x: 0, z: 338, w: 11, d: 34, y: 3.1, soft: 9 },
    { x: 0, z: 316, w: 13, d: 12, y: 4.5, soft: 4 },
    { x: 0, z: -302, w: 11, d: 26, y: 3.1, soft: 9 },
    { x: 0, z: -281, w: 13, d: 13, y: 4.5, soft: 6 },
    { x: -26, z: 330, w: 30, d: 26, y: 2.2, soft: 7 },
  ],
  // prettier-ignore
  clear: [
    { poly: [[-9.5, 330], [9.5, 330], [9.5, 60], [15.5, 58], [15.5, -58], [9.5, -60], [9.5, -300], [-9.5, -300]], roads: true },
    [[-44, 314], [-9, 314], [-9, 346], [-44, 346]],
  ],
  about:
    'The first bridge between Phuket and the mainland, opened in 1967 where people had crossed by ferry. Newer bridges beside it carry the traffic now; the old one was raised in the middle for boats and since 2011 belongs to walkers, anglers and those who come for the sunset.',
};
