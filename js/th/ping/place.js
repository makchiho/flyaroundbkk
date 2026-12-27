// The west bank of the Ping just below Nawarat Bridge, Chiang Mai. x points over the river, z down the stream; the zero is the top of the bank.
export const place = {
  id: 'ping',
  name: 'The Ping at Nawarat Bridge',
  local: 'ท่าน้ำแม่ปิง สะพานนวรัฐ',
  lon: 99.004123,
  lat: 18.787238,
  yaw: 337.4,
  arrive: { x: 1.9, z: 6.6, yaw: 66 }, // where a visitor stands first, and which way they look
  reach: 1200,
  level: 307, // metres over the sea; the river lies five metres lower
  pads: [
    { poly: [[-13, -33], [7, -33], [7, 40], [-13, 40]], y: 0, soft: 4 },
    // cut out below the steps (index.js), which lie over it
    { poly: [[5.7, -20.4], [30, -20.4], [30, 20.4], [5.7, 20.4]], y: -8.2, soft: 1.4, cap: true },
    // cut back on the other bank for the walk along the water (index.js), which lies over it
    { poly: [[93, 8], [88.5, 20], [86, 30], [82, 40], [75, 50], [68.5, 60], [62.5, 70], [58.5, 80], [68.5, 80], [72.5, 70], [78.5, 60], [85, 50], [92, 40], [96, 30], [98.5, 20], [103, 8]], y: -7, soft: 1.6, cap: true },
  ], // prettier-ignore
  clear: [[[-15, -33], [32, -33], [32, 42], [-15, 42]]], // prettier-ignore
  about:
    'Steps lead down to the river that Chiang Mai was built beside. On the full moon of the twelfth month people set little rafts of banana leaf with a candle on the water here, and lanterns of paper rise over the bridge.',
};
