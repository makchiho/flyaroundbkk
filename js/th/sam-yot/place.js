export const place = {
  id: 'sam-yot',
  name: 'Phra Prang Sam Yot',
  local: 'พระปรางค์สามยอด',
  lon: 100.614062,
  lat: 14.802926,
  yaw: 272.7,
  arrive: { x: -18.6, z: 25, yaw: 21, pitch: 0.1 }, // where a visitor stands first, and which way they look
  reach: 1500,
  level: 12.71, // the zero the land gave it (tools/dev/sukhothai/zero.mjs), said so that it stays there
  pads: [{ poly: [[-39.5, -32.5], [38.5, -34], [38.5, -13], [42, -5], [47, 25], [-39.5, 49.5]], y: 0, soft: 4 }],
  clear: [{ poly: [[-39.5, -32.5], [38.8, -34], [38.8, -13], [42.6, -5], [47, 25], [-39.5, 49.5]] }],
  replaces: [],
  about:
    'Three towers of the early 13th century in the middle of Lopburi, joined by corridors: a temple of the Khmer empire, first of Mahayana Buddhism. The brick hall in front came in the 17th century. A large troop of macaques lives around it.',
}; // prettier-ignore
