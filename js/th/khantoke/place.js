export const place = {
  id: 'khantoke',
  name: 'A khantoke dinner with dancers',
  local: 'ขันโตกดินเนอร์',
  lon: 98.98006,
  lat: 18.7712,
  yaw: 0, // x runs to the east, from the end of the lane to the stage
  arrive: { x: -25.6, z: 0.6, yaw: 92 }, // where a visitor stands first, and which way they look
  reach: 700,
  // prettier-ignore
  pads: [{ poly: [[-26, -3], [-15.6, -9.4], [16.4, -9.8], [16.4, 9.8], [-15.6, 9.8], [-26, 7.6]], y: 0, soft: 2.5 }],
  // prettier-ignore
  clear: [[[-26, -3], [-15.6, -9.6], [16.6, -10], [16.6, 10], [-15.6, 10], [-26, 7.8]]],
  about:
    'In the north guests eat from a khantoke, a low round tray of red lacquer: sticky rice from a basket, a dip of green chillies, pork curry with ginger, crisp skin. Everybody sits on the floor round it. In Chiang Mai there are dances with it in the evening: with long brass fingernails, with swords, with candles. This hall is made up, in a free garden behind the old cultural centre; by day the dancers rehearse.',
};
