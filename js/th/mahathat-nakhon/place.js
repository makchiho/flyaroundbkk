export const place = {
  id: 'mahathat-nakhon',
  name: 'Wat Phra Mahathat, Nakhon Si Thammarat',
  local: 'วัดพระมหาธาตุวรมหาวิหาร นครศรีธรรมราช',
  lon: 99.966185,
  lat: 8.411004,
  yaw: 352.36, // the temple lies along the old beach ridge, not quite north and south; the great chedi is its zero
  arrive: { of: 'wat-mahathat-nst', x: 82, z: 26, yaw: 287, pitch: 0.1 }, // where a visitor stands first, and which way they look: by the street, up to the golden tip
  reach: 5000,
  pads: [{ poly: [[-44, -88], [45, -88], [84, -60], [84, 72], [45, 72], [-44, 72]], y: 0, soft: 7 }],
  ground: [{ poly: [[45, -86], [84, -60], [84, 72], [34, 72], [34, 46], [45, 46]], kind: 3 }],
  clear: [
    { poly: [[-44.5, -88], [45, -88], [45, -2.5], [85, -2.5], [85, 72], [-44.5, 72]], roads: true },
    { poly: [[45, -88], [84, -62], [84, 0], [45, 0]], roads: true, grass: true },
  ],
  replaces: ['Wat Phra Mahathat Woramahawihan', 'วัดพระมหาธาตุวรมหาวิหาร'],
  about:
    'The great temple of the south. A white bell of the kind built on Lanka stands 56 metres high, its tip under gold; elephants look out of its base, and a crowd of small chedis has gathered round it. Once a year the people of the town carry a long cloth round it and wind it about the bell.',
}; // prettier-ignore
