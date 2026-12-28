// A made-up evening of music in the free yard beside the school hall of Maha Sarakham. The zero lies on the ground in the middle of the stage; it looks
// to +z, where people sit; behind its curtain, at -z, it is dark.
export const FLOOR = 0.9;
export const place = {
  id: 'khaen-stage',
  name: 'An Evening of Khaen',
  local: 'ค่ำคืนเสียงแคน มหาสารคาม',
  lon: 103.295834,
  lat: 16.183703,
  yaw: 0,
  arrive: { x: 3, z: 19, yaw: 0 },
  reach: 700,
  pads: [{ poly: [[-11, -13], [11, -13], [11, 21], [-11, 21]], y: 0, soft: 3 }], // prettier-ignore
  clear: [{ poly: [[-13, -16], [13, -16], [13, 24], [-13, 24]], parked: true }], // prettier-ignore
  about:
    'The khaen has sixteen pipes of bamboo and sounds both ways, breathing in and breathing out. The players of Maha Sarakham learn it at school.',
};
