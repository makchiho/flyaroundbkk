export const place = {
  id: 'plai-laem',
  name: 'Wat Plai Laem',
  local: 'วัดปลายแหลม',
  lon: 100.0673,
  lat: 9.5712,
  yaw: 0,
  arrive: { x: -90, z: 11, yaw: 117 }, // where a visitor stands first, and which way they look
  reach: 3000,
  level: 3, // the banks of the lake
  pads: [
    { poly: [[-150,-145],[118,-145],[118,135],[-150,135]], y: 90, soft: 1, cap: true, dry: true }, // no water of the map on the rim either; lies above everything, so it moves no ground
    { poly: [[-120,42],[-92,-10],[-78,-36],[-58,-66],[-46,-98],[-10,-100],[82,-90],[80,-66],[2,86],[-14,98],[-34,94],[-108,64]], y: 0, soft: 26, dry: true },
    { poly: [[-10,-80],[-5,-82.5],[66,-75.5],[66,-72],[63,-64],[-11.5,77],[-16.5,80],[-25,77.5],[-94,50.5],[-94.5,46],[-91,38],[-58.5,-20],[-43,-35.5],[-13.5,-72]], y: -3.4, soft: 3.4, dry: true, pool: -1.1 },
  ],
  clear: [
    [[-62, 74], [-36, 64], [-22, 92], [-48, 104]], // two houses on tall concrete boxes behind Guanyin
    [[6, 70], [40, 66], [44, 100], [10, 104]],
    [[-112,52],[-112,30],[-84,-14],[-76,-44],[-50,-72],[-46,-98],[-10,-94],[74,-84],[76,-70],[-4,84],[-16,90],[-28,88]],
  ],
  replaces: ['Wat Plai Laem', 'วัดปลายแหลม', 'Statue of the goddess Guanyin'],
  about:
    'A young temple in a lake. Guanyin with her eighteen arms, a laughing Buddha and a painted hall stand on the water, and catfish crowd round the bridges to be fed.',
}; // prettier-ignore
