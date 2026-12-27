// A teak merchant's house in Phrae with a dye yard beside it. It stands where the map sets one down, on Charoen Mueang Road at the roundabout. +z looks at the road.
export const place = {
  id: 'phrae-teak',
  name: 'Teak house and dye yard, Phrae',
  local: 'บ้านไม้สักและลานย้อมหม้อห้อม แพร่',
  lon: 100.140353,
  lat: 18.144253,
  yaw: 240.6,
  arrive: { x: -4.5, z: 0.9, yaw: 9, pitch: 0.16 }, // where a visitor stands first, and which way they look
  reach: 900,
  pads: [{ poly: [[-16.7, -29], [12.4, -29], [12.4, 3.4], [-16.7, 3.4]], y: 0, soft: 2.5, soil: 6 }], // prettier-ignore
  clear: [{ poly: [[-16.9, -30], [13, -30], [13, 3.6], [-16.9, 3.6]], parked: true }], // prettier-ignore
  about:
    'A hundred years ago whoever traded in teak built with it, and had the gables sawn like lace. The blue is older: cotton dipped in vats of fermented indigo leaves comes out green and turns blue in the air. A mo hom is the plain shirt made of it. This house is made up, after the ones that stand in the old town.',
};
