// Wat Thung Si Mueang in Ubon Ratchathani. Pond, library, footbridge and the halls stand on their outlines in the open map; x is east, z south, 0 the
// middle of the library.
export const POND = [[-16.5, -9.2], [13.1, -10], [13, 12.5], [-16.9, 13.1]]; // prettier-ignore
export const place = {
  id: 'thung-si-mueang',
  name: 'Wat Thung Si Mueang',
  local: 'วัดทุ่งศรีเมือง',
  lon: 104.861209,
  lat: 15.229938,
  yaw: 0,
  level: 120.16,
  arrive: { x: 21, z: 4.6, yaw: 283, pitch: 0.05 },
  reach: 1200,
  // the long strip in clear is the lane north of the pond: no poles there, so that no wires cross the library
  // prettier-ignore
  pads: [
    { poly: [[-34, -56], [28, -56], [28, 17], [-20, 17]], y: 0, soft: 9 },
    { poly: POND, y: -2.7, soft: 0.8, dry: true, pool: -0.62 },
  ],
  clear: [[[-20, -13], [20, -13], [20, 15.6], [-20, 15.6]], [[-33, -55], [28, -55], [28, -12], [-33, -12]], [[-49, -4], [-49, -19], [34, -22], [34, -9]], [[17, -12], [31, -12], [31, 24], [17, 24]]], // prettier-ignore
  replaces: ['Ho Trai', 'หอไตร'],
  about:
    'A library of wood stands on stilts in the middle of its pond, so that no termite and no ant could reach the scriptures written on palm leaf. It was built in the first half of the nineteenth century, when Ubon was young, and its roofs step up in the manner of three countries.',
};
