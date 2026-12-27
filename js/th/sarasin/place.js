export const place = {
  id: 'sarasin',
  name: 'Sarasin Bridge',
  local: 'สะพานสารสิน',
  lon: 98.2980825,
  lat: 8.2020816,
  arrive: { x: 0, z: 82, y: 4.6, yaw: 0 }, // where a visitor stands first, and which way they look
  yaw: 19.23, // the bridge runs along z, the mainland lies at -z, Phuket at +z
  reach: 2000,
  level: 0, // heights are metres above the sea
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 2, y: -4, soft: 3 }, // the bed of the strait
    { x: 0, z: 323, w: 9, d: 12, y: 3, soft: 9 }, // banks of earth carry the ends down to the roads
    { x: 0, z: 311, w: 13, d: 8, y: 4.5, soft: 7 },
    { x: 0, z: -288, w: 9, d: 10, y: 3, soft: 9 },
    { x: 0, z: -279, w: 13, d: 8, y: 4.5, soft: 7 },
    { x: -26, z: 330, w: 30, d: 26, y: 2.2, soft: 7 },
  ],
  // prettier-ignore
  clear: [
    { poly: [[-9.5, 321], [9.5, 321], [9.5, 60], [15.5, 58], [15.5, -58], [9.5, -60], [9.5, -272], [5, -286], [-5, -286], [-9.5, -272]], roads: true },
    [[-44, 314], [-9, 314], [-9, 346], [-44, 346]],
  ],
  about:
    'The first bridge between Phuket and the mainland, opened in 1967 where people had crossed by ferry. Newer bridges beside it carry the traffic now; the old one was raised in the middle for boats and since 2011 belongs to walkers, anglers and those who come for the sunset.',
};
