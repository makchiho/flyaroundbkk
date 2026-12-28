// A family boils palm sugar beside a lane of Ban Lat: a long stove of clay with three pans under a roof of leaves. +z looks at the lane.
export const STOVE = { x: -0.6, z: -1.9, h: 0.62, pans: [-1.55, 0, 1.55] }; // the middle one is the last and thickest
export const place = {
  id: 'sugar-hut',
  name: 'The palm sugar kitchen of Ban Lat',
  local: 'เตาเคี่ยวน้ำตาลโตนด บ้านลาด',
  lon: 99.896816,
  lat: 13.043748,
  yaw: 83.7,
  arrive: { x: 2, z: 8, yaw: 0 },
  reach: 700,
  pads: [{ poly: [[-9, -15], [11, -15], [11, 16.5], [-9, 16.5]], y: 0, soft: 3, soil: 6 }], // prettier-ignore
  clear: [{ poly: [[-10, -16], [12, -16], [12, 15], [-10, 15]], parked: true }], // prettier-ignore
  about:
    'Fresh sap turns to wine within hours, so it goes over the fire the same morning. Forty litres boil down to about six of sugar. It is stirred until the pan is off the fire and the colour of caramel, then dropped into small bowls to set.',
};
