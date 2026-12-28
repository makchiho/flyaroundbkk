const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
export const place = {
  id: 'phuket-airport',
  name: 'Phuket International Airport',
  names: ['Phuket Airport', 'HKT'],
  local: 'ท่าอากาศยานภูเก็ต',
  lon: 98.3064247,
  lat: 8.1079215,
  arrive: { x: -30, z: 16.3, yaw: 85, pitch: 0.12, see: [[10, 5, 14, 14], [50, 5, 14, 14]] }, // yaw counts from the turned place, not from north
  yaw: 284.1, // the front looks towards the car park and the road
  level: 7,
  reach: 1500,
  airport: 'hkt', // the id in js/th/transit/data/air.json
  pads: [{ poly: [[-362, -96], [92, -96], [92, 168], [-146, 168], [-146, 56], [-362, 56]], y: 0, soft: 9 }], // prettier-ignore
  clear: [{ poly: rect(-144, -86, 90, 164), roads: true }, rect(-362, -98, -186, 54), rect(-190, -96, -106, -12)], // prettier-ignore
  ground: [{ kind: 3, poly: rect(-144, 104, 90, 164) }],
  about:
    'Whoever flies to Phuket comes in over the sea: the runway begins a few steps behind the sand of Mai Khao. Ten million people a year walk out of these doors into the warm air, look for their name on a board, and ask how far it is to the beach. It is half an hour to the nearest and an hour to Patong.',
};
