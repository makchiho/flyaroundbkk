// A yard for kolae boats on the river of Sai Buri, a little above its mouth. River and bank are those of the map; the yard, its painter and the
// pattern on the boats are made up. 0 is the water, which lies at +z, the village behind at -z.
export const FLOOR = 1.2;
/** where the last boat stands, its bow to the river: [x, y, z] of the place */
export const STOCKS = [0, FLOOR + 0.46, -17];
export const place = {
  id: 'kolae-yard',
  name: 'Kolae boatyard',
  local: 'อู่เรือกอและ สายบุรี',
  lon: 101.630759,
  lat: 6.711399,
  yaw: 296.6,
  arrive: { x: -4.6, z: -6.4, yaw: 28 }, // where a visitor stands first, and which way they look: at the bow
  level: 0, // heights are metres above the sea
  reach: 900,
  pads: [{ poly: [[-7, -27], [9.5, -27], [9.5, -8.6], [-7, -8.6]], y: 1.2, soft: 5, soil: 6 }], // prettier-ignore
  clear: [[[-15, -29], [19, -29], [19, 6], [-15, 6]]], // prettier-ignore
  about:
    'Boats of the far south are painted from the waterline to the rail: waves, flowers, birds, never two alike. The yard is made up, the craft is not.',
};
