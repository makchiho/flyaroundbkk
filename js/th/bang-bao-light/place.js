// The light on the cape of Bang Bao, at the southern end of Ko Chang: a terrace cut into the foot of the hill, a small white lighthouse with its
// keeper's hut, steps down to a landing for one boat. The cape is that of the map and the open height model; the light itself is made up.
export const LEVEL = 6, FOOT = -4.5, STAIR = [5, -6.4, -26.4], JETTY = [5, -34, -61]; // prettier-ignore
/** where the lamp burns: metres of the place */
export const LAMP = [-3, 11.05, 1.4];
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
const [SX, S0, S1] = STAIR,
  BITS = 7;
export const place = {
  id: 'bang-bao-light',
  name: 'Bang Bao Light',
  local: 'ประภาคารแหลมบางเบ้า',
  lon: 102.318755,
  lat: 11.962943,
  yaw: 0,
  arrive: { x: 5, z: -3.6, yaw: 212 }, // where a visitor stands first, and which way they look
  reach: 3200,
  level: LEVEL, // metres above the sea
  pads: [
    { poly: box(-8, -6.2, 8, 7.4), y: 0, soft: 5, soil: 6 },
    ...Array.from({ length: BITS }, (_, i) => {
      const at = (k) => S0 + ((S1 - S0) * k) / BITS;
      return { poly: box(SX - 2, at(i + 1), SX + 2, at(i)), y: +((FOOT * (i + 0.9)) / BITS - 0.35).toFixed(2), soft: 3, soil: 7 };
    }),
    { poly: box(SX - 3, -37, SX + 3, S1), y: FOOT, soft: 4, soil: 6 },
  ],
  clear: [box(-9, -9, 44, 34), box(SX - 4, -40, SX + 4, -6)],
  about: 'Seven squid boats steer by it. The keeper has had the same chair for thirty-one years.',
};
