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
    { poly: [[99, 8], [94.5, 20], [92, 30], [88, 40], [81, 50], [74.5, 60], [68.5, 70], [64.5, 80], [70.9, 80], [74.9, 70], [80.9, 60], [87.4, 50], [94.4, 40], [98.4, 30], [100.9, 20], [105.4, 8]], y: -4.8, soft: 2, cap: true },
  ], // prettier-ignore
  clear: [
    [[-15, -33], [32, -33], [32, 42], [-15, 42]],
    [[101, 8], [96.5, 20], [94, 30], [90, 40], [83, 50], [76.5, 60], [70.5, 70], [66.5, 80], [69.8, 80], [73.8, 70], [79.8, 60], [86.3, 50], [93.3, 40], [97.3, 30], [99.8, 20], [104.3, 8]],
  ], // prettier-ignore
  ground: [{ kind: 3, poly: [[99, 8], [94.5, 20], [92, 30], [88, 40], [81, 50], [74.5, 60], [68.5, 70], [64.5, 80], [73.0, 80], [77.0, 70], [83.0, 60], [89.5, 50], [96.5, 40], [100.5, 30], [103.0, 20], [107.5, 8]] }], // prettier-ignore
  about:
    'Steps lead down to the river that Chiang Mai was built beside. On the full moon of the twelfth month people set little rafts of banana leaf with a candle on the water here, and lanterns of paper rise over the bridge.',
};
