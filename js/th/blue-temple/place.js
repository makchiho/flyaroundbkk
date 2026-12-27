export const place = {
  id: 'blue-temple',
  name: 'Wat Rong Suea Ten, the Blue Temple',
  local: 'วัดร่องเสือเต้น',
  lon: 99.841755,
  lat: 19.923359,
  yaw: 254, // the hall looks east-north-east, to the roundabout and the road
  arrive: { of: 'blue-temple', x: -5.5, z: 38, yaw: 8, pitch: 0.04 }, // where a visitor stands first, and which way they look
  reach: 1500,
  pads: [
    { x: 0, z: 0, r: 26, y: 0, soft: 8 },
    { poly: [[-34, -34], [-20, -82], [22, -80], [34, -30], [32, 4], [24, 78], [-24, 78], [-34, 8]], y: 0, soft: 10 }, // prettier-ignore
  ],
  clear: [
    [[-37, -15], [-32, -34], [-17, -82], [13, -79], [14, -62], [40, -31], [31, 3], [24, 81], [-9, 77], [-23, 78], [-35, 5]], // prettier-ignore
  ],
  replaces: ['Wat Rong Suea Ten', 'Blue Temple', 'วัดร่องเสือเต้น', 'วัดสีน้ำเงิน เชียงราย'],
  about:
    'The Blue Temple. The village began its new hall in 2005 and finished it in 2016: deep blue and gold outside and in, with a white Buddha image 6.5 metres high.',
};
