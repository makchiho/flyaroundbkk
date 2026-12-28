// A meadow in a bend of the Mae Taeng, where elephants in people's care go into the river every evening (js/th/animals/bath.js). River, bank and
// meadow are those of the open map; no camp of this name exists, and what stands on the meadow is made up.
export const place = {
  id: 'elephant-river',
  name: 'Elephants in the Mae Taeng',
  local: 'ช้างลงน้ำ แม่แตง',
  lon: 98.8621605,
  lat: 19.2136111,
  yaw: 131, // -z looks across the river
  arrive: { x: 3.5, z: 5, yaw: -6, pitch: -0.14 },
  reach: 900,
  ground: [
    { poly: [[-24, -15.5], [-10, -17.5], [10, -18], [21, -15], [17, -5], [11, 1], [9, 13], [-3, 16], [-17, 13], [-13, 1], [-21, -6]], kind: 6 },
    { poly: [[-14, 1], [-6, 3], [-5, 12], [-17, 13]], kind: 7 },
  ],
  clear: [[[-25, -20], [22, -20], [19, -5], [15, 2], [14, 18], [-20, 18], [-16, 0]]],
  about:
    'From four in the afternoon the elephants of the valley go into the river to drink, to throw water over themselves and to lie down in it, the calves at their mothers’ sides. They carry nobody and wear no chains; people watch from behind the rail.',
}; // prettier-ignore
