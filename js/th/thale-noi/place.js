// The long pier at the village of Thale Noi, a shallow lake north of the great one of Songkhla. Line, length and the hut at its end come from the open
// map; planks, stalls and where the flowers stand are made up. 0 is the water, the pier runs along -z out into the lake, the village street lies at +z.
export const place = {
  id: 'thale-noi',
  name: 'Thale Noi',
  local: 'ทะเลน้อย พัทลุง',
  lon: 100.123309,
  lat: 7.781806,
  yaw: 97.6,
  arrive: { of: 'thale-noi', x: 0.2, z: -27, y: 1.35, yaw: 14, pitch: -0.02 }, // where a visitor stands first, and which way they look: along the pier, the herd to the right
  level: 0, // heights are metres above the sea
  reach: 1500,
  pads: [{ poly: [[-15, -1], [15, -1], [15, 7], [-15, 7]], y: 1.3, soft: 4 }], // prettier-ignore
  clear: [[[-14, -3], [14, -3], [14, 7], [-14, 7]], [[-6, -182], [6, -182], [6, 0], [-6, 0]]], // prettier-ignore
  about:
    'The buffalo here swim out in the morning and dive for the grass on the bottom. The village behind the pier weaves mats and bags from the sedge that grows in the lake.',
};
