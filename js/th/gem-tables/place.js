// The gem market of Chanthaburi, open from Friday to Sunday. Here its tables stand on a free plot of the old waterfront street; the zero is the
// middle of the lane between them, +z the street, -z the river with the cathedral on the other bank.
export const place = {
  id: 'gem-tables',
  name: 'Gem Tables',
  local: 'ตลาดพลอยจันท์',
  lon: 102.11687,
  lat: 12.608282,
  arrive: { x: 0.3, z: 25, yaw: 0 }, // where a visitor stands first, and which way they look
  yaw: 43.8,
  reach: 700,
  pads: [{ poly: [[-9, -11], [9, -11], [9, 27], [-9, 27]], y: 0, soft: 6 }], // prettier-ignore
  clear: [[[-10, -20], [10, -20], [10, 27], [-10, 27]]], // prettier-ignore
  ground: [{ poly: [[-9, -11], [9, -11], [9, 27], [-9, 27]], kind: 7 }], // prettier-ignore
  about:
    'Rubies, sapphires and a great deal of glass. Everybody has a lamp, a pair of scales and a face that gives nothing away.',
};
