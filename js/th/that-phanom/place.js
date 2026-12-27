// Fronts look a little north of east, to the Mekong; the court is 0.
export const place = {
  id: 'that-phanom',
  name: 'Phra That Phanom',
  local: 'พระธาตุพนม',
  lon: 104.7239,
  lat: 16.942657,
  yaw: 266.5,
  arrive: { of: 'that-phanom', x: 14, z: 47, yaw: 341, pitch: 0.4 }, // where a visitor stands first, and which way they look
  reach: 6000,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10, soil: 6 },
    { x: 91.8, z: 246.5, r: 14, y: 0, soft: 6 },
    { poly: [[-46, -42], [49, -42], [42, 80], [-46, 78]], y: 0, soft: 10, soil: 6 },
  ], // prettier-ignore
  clear: [
    { poly: [[-46, -42], [48, -42], [40, 77], [-46, 76]], roads: true },
    [[80, 235], [104, 235], [104, 258], [80, 258]],
    [[-10, 312], [20, 312], [20, 326], [-10, 326]],
  ], // prettier-ignore
  replaces: ['Phra That Phanom', 'พระธาตุพนม', 'Wat Phra That Phanom'],
  about:
    'The holiest place of the north-east: a slender tower of white and gold, 53 metres high, said to hold a relic of the Buddha. It fell in the rains of August 1975 and was built again by the gifts of the people within four years.',
};
