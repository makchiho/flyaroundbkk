// The two temples in the middle of the old city of Kamphaeng Phet, on one line 450 m long: from the chedi of the elephants to the relic chedi
export const place = {
  id: 'kamphaeng-phet',
  name: 'Wat Phra Kaeo, Kamphaeng Phet',
  local: 'วัดพระแก้ว กำแพงเพชร',
  lon: 99.518034, // the great chedi
  lat: 16.488273,
  yaw: 291.2, // the temples look east-south-east
  arrive: { of: 'kamphaeng', x: 8.5, z: -43.5, yaw: -24 }, // before the three images
  reach: 2000,
  // prettier-ignore
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10 },
    { poly: [[-41, -146], [28, -146], [28, 204], [57, 204], [57, 345], [-41, 345]], y: 0, soft: 14, soil: 3 },
    { poly: [[34, 131], [57, 131], [57, 168], [34, 168]], y: 0, soft: 8, soil: 3 },
    { poly: [[-4, 334], [26, 334], [26, 343], [-4, 343]], y: -1.5, soft: 1.6 },
  ],
  // prettier-ignore
  clear: [
    { poly: [[-40, -146], [28, -146], [28, 204], [57, 204], [57, 345], [-40, 345]], roads: true },
    [[34, 131], [57, 131], [57, 168], [34, 168]],
  ],
  // prettier-ignore
  ground: [{ kind: 3, poly: [[-41, -146], [28, -146], [28, 204], [57, 204], [57, 345], [-41, 345]] }],
  replaces: ['วัดพระแก้ว', 'วัดพระธาตุ', 'เจดีย์ช้างเผือก', 'Chedi Chang Phueak', 'Wat Phra That'],
  about:
    'The chief temple of the city with the diamond walls. Rain has washed the stucco off its images, and what sits here in long rows is the laterite they were built of; only three have kept their faces.',
};
