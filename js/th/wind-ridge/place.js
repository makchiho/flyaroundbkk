// The wind turbines on the ridge above Sap Yai, along the lane over the plateau: +x is east, -z is north.
// The hills of Chaiyaphum carry some of the largest wind farms of the country. How many stand here and where is made up, on open ground of the map.
export const WIND = 30; // degrees from +z towards +x: where the rotors look, into the wind
// [x, z] of the feet
export const MILLS = [[-28, 236], [172, 128], [-112, 92], [118, -96], [-250, -62], [-36, -212], [236, 372], [-318, -330], [-150, -372]]; // prettier-ignore
const ring = ([x, z], r) =>
  Array.from({ length: 10 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 5), z + r * Math.sin((i * Math.PI) / 5)]);
export const place = {
  id: 'wind-ridge',
  name: 'The wind ridge',
  local: 'ทุ่งกังหันลม ชัยภูมิ',
  lon: 101.391134,
  lat: 15.638577,
  yaw: 0,
  level: 745.8, // the ridge's height above the sea at the zero, for one arrives 360 m from it
  arrive: { x: 150, z: 330, yaw: 215 }, // where a visitor stands first, and which way they look
  reach: 5000,
  clear: MILLS.map((p) => ring(p, 15)),
  ground: MILLS.map((p) => ({ poly: ring(p, 11), kind: 17 })),
  about: 'Nine white towers, a hundred metres to the hub. The wind here has a job, and it is never late.',
};
