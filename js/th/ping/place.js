// The west bank of the Ping just below Nawarat Bridge, Chiang Mai. x points over the river, z down the stream; the zero is the top of the bank.
export const place = {
  id: 'ping',
  name: 'The Ping at Nawarat Bridge',
  local: 'ท่าน้ำแม่ปิง สะพานนวรัฐ',
  lon: 99.004123,
  lat: 18.787238,
  yaw: 337.4,
  arrive: { x: 1.5, z: 9, yaw: 62 }, // where a visitor stands first, and which way they look
  reach: 1200,
  level: 307, // metres over the sea; the river lies five metres lower
  pads: [
    { poly: [[-13, -33], [7, -33], [7, 40], [-13, 40]], y: 0, soft: 4 },
    // cut out below the steps (index.js), which lie over it
    { poly: [[7.4, -20.4], [30, -20.4], [30, 20.4], [7.4, 20.4]], y: -8.2, soft: 1.6, cap: true },
  ], // prettier-ignore
  clear: [[[-15, -33], [32, -33], [32, 42], [-15, 42]]], // prettier-ignore
  about:
    'Steps lead down to the river that Chiang Mai was built beside. On the full moon of the twelfth month people set little rafts of banana leaf with a candle on the water here, and lanterns of paper rise over the bridge.',
};
