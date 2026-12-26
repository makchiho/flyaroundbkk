export const place = {
  id: 'plai-laem',
  name: 'Wat Plai Laem',
  local: 'วัดปลายแหลม',
  lon: 100.0673,
  lat: 9.5712,
  yaw: 0,
  reach: 3000,
  level: 3, // the banks of the lake
  pads: [
    { poly: [[-112,46],[-76,-22],[-52,-62],[-46,-92],[-10,-98],[82,-90],[80,-66],[2,86],[-14,98],[-34,94],[-108,64]], y: 0, soft: 10 },
    { poly: [[-10,-80],[-5,-82.5],[66,-75.5],[66,-72],[63,-64],[-11.5,77],[-16.5,80],[-25,77.5],[-94,50.5],[-94.5,46],[-91,38],[-58.5,-20],[-43,-35.5],[-13.5,-72]], y: -3.4, soft: 3.4, dry: true },
  ],
  clear: [
    [[-104,52],[-98,30],[-66,-22],[-72,-42],[-34,-76],[-40,-92],[-10,-90],[74,-84],[76,-70],[-4,84],[-16,90],[-28,88]],
  ],
  replaces: ['Wat Plai Laem', 'วัดปลายแหลม', 'Statue of the goddess Guanyin'],
  about:
    'A young temple in a lake. Guanyin with her eighteen arms, a laughing Buddha and a painted hall stand on the water, and catfish crowd round the bridges to be fed.',
}; // prettier-ignore
