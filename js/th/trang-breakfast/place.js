export const place = {
  id: 'trang-breakfast',
  name: 'Breakfast in Trang',
  local: 'ข้าวเช้าเมืองตรัง',
  lon: 99.608349,
  lat: 7.557483,
  yaw: 315.6, // z runs out of the door to Ratchadamnoen Road, into the morning sun
  arrive: { x: 5.6, z: 1.9, yaw: 266 }, // where a visitor stands first, and which way they look
  reach: 700,
  pads: [{ poly: [[-14.4, -12.6], [14.4, -12.6], [14.4, 3.1], [-14.4, 3.1]], y: -0.04, soft: 2 }], // prettier-ignore
  // the long block of the map gives way to a row of old houses
  clear: [[[-14, -11.8], [14, -11.8], [14, 5], [-14, 5]], { poly: [[-14, 0], [14, 0], [14, 9], [-14, 9]], parked: true }], // prettier-ignore
  about:
    'Trang gets up before the sun to eat. Pork that has roasted in a pit all night, its skin like glass, dim sum by the tray, and coffee poured through a cloth sock. By eleven it is all gone.',
};
