export const place = {
  id: 'si-sanphet',
  name: 'Wat Phra Si Sanphet',
  local: 'วัดพระศรีสรรเพชญ์',
  lon: 100.558373,
  lat: 14.35592,
  arrive: { of: 'ayutthaya', x: 30, z: 40, yaw: 325, pitch: 0.18 }, // where a visitor stands first, and which way they look
  yaw: 264.4,
  reach: 2600,
  level: 6.25, // the zero the land gave it (tools/dev/sukhothai/zero.mjs), said so that it stays there
  pads: [
    { poly: [[-69, -159], [66, -157], [68, 186], [-67, 188]], y: 0, soft: 6 },
    { poly: [[-139, -106], [-133, -112], [-86, -112], [-80, -106], [-80, -57], [-85, -52], [-133, -51], [-139, -57]], y: 0, soft: 5 },
  ],
  clear: [
    { poly: [[-67, -157], [64, -155], [66, 185], [-65, 187], [-66, 78], [-78, 78], [-79, 55], [-66, 54]], roads: true },
    [[-139, -112], [-80, -112], [-80, -52], [-139, -52]],
  ],
  replaces: [],
  about:
    'The holiest temple of the old capital, inside the grounds of the palace, where no monks lived. Three great chedis stand in a row; the oldest two are of 1492 and 1499. Beside it Viharn Phra Mongkhon Bophit, built anew in the 1950s.',
}; // prettier-ignore
