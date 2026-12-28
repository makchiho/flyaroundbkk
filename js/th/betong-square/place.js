// The roundabout in the middle of Betong: 0 is its island, +x east, +z south.
export const place = {
  id: 'betong-square',
  name: 'Betong clock tower and giant postbox',
  local: 'หอนาฬิกาและตู้ไปรษณีย์ใหญ่ เบตง',
  lon: 101.071531,
  lat: 5.771826,
  yaw: 0,
  arrive: { x: -8.2, z: 14.5, yaw: 250 }, // on the pavement before the postbox, the tower at one's back
  level: 279.55,
  reach: 1200,
  clear: [[[-17.5, 11.6], [-13.2, 11.0], [-9.6, 14.2], [-10.8, 19.5], [-17.5, 19.5]]], // prettier-ignore
  about: 'The southernmost town of the country has a postbox taller than anybody who lives there. Letters still go in.',
};
export const BOX = [-13.4, 0.92, 15]; // where it stands; it looks at the tower
