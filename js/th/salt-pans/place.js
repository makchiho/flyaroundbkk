// Salt pans of Samut Sakhon beside the road: a lane of clay with an arm to each side, brine in some pans, white cones in the others, a barn at the road.
// Salt is made like this all along this coast; these pans, the barn and the three wind pumps are made up, on fields the map leaves open.
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
export const PANS = { x: [4.2, 38.2, 40, 74], z: [14, 46, 48, 80, 92, 122, 124, 154] }; // the corners of the pans, on both sides of the lane
export const ARM = 86; // where the arms leave the lane
export const place = {
  id: 'salt-pans',
  name: 'The salt pans',
  local: 'นาเกลือ',
  lon: 100.110764,
  lat: 13.497704,
  yaw: 0,
  arrive: { x: 2, z: 90, yaw: 246 }, // where a visitor stands first, and which way they look
  reach: 1500,
  pads: [{ poly: box(-82, -9, 82, 160), y: 0, soft: 6 }],
  clear: [box(-82, -9, 82, 160)],
  ground: [{ poly: box(-80, -9, 80, 158), kind: 7 }],
  about: 'Sea water, let in at one end, comes out four months later as a white field. Then everybody watches the sky.',
};
