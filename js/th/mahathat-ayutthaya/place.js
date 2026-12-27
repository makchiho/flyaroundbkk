export const place = {
  id: 'mahathat-ayutthaya',
  name: 'Wat Mahathat',
  local: 'วัดมหาธาตุ',
  lon: 100.567468,
  lat: 14.356989,
  whole: true, // a jump ends only when what stands within eight metres is there: the head in the roots
  arrive: { of: 'wat-mahathat', x: -39.6, z: 79.3, yaw: 264, pitch: 0.04 }, // where a visitor stands first, and which way they look
  yaw: 264,
  reach: 1600,
  level: 6.35, // the zero the land gave it (tools/dev/sukhothai/zero.mjs), said so that it stays there
  pads: [{ poly: [[-76, -103], [77, -105], [78, 104], [31, 109], [23, 113], [-23, 112], [-31, 108], [-74, 104]], y: 0, soft: 6 }],
  clear: [{ poly: [[-74, -100], [75, -102], [77, 104], [31, 108], [23, 112], [-22, 111], [-30, 107], [-72, 103]], roads: true }],
  replaces: [],
  about:
    'The temple of the great relic, in the middle of the old capital, founded in the 14th century. Fire took it in 1767 and its great prang fell in 1904 and 1911. The head of a stone Buddha rests in the roots of a bodhi tree.',
}; // prettier-ignore
