// The rocks at the point of Samila Beach, where a mermaid sits. Spot and round plaza: the open map (OpenStreetMap, Overture).
export const place = {
  id: 'samila-mermaid',
  name: 'The Mermaid of Samila',
  local: 'นางเงือก หาดสมิหลา',
  lon: 100.5958,
  lat: 7.215495,
  yaw: 0, // the sea lies in the north (-z)
  arrive: { of: 'samila', x: 6.5, z: 13.5, yaw: 332, pitch: 0.02 },
  reach: 900,
  level: 0, // heights are metres above the sea
  pads: [
    { poly: [[-34, 14], [-16, 3], [-8, 1], [9, 1], [18, 5], [40, 16], [48, 30], [-40, 30]], y: 1.5, soft: 9, soil: 8 },
    { poly: [[-9, -7], [9, -7], [11, 1], [-11, 1]], y: 0.2, soft: 4, soil: 8 },
  ],
  clear: [[[-30, -14], [36, -14], [44, 24], [-34, 24]]],
  about:
    'A mermaid of bronze has sat on these rocks since 1966, and nobody leaves Songkhla without a picture with her. This one is not a copy: she was drawn anew for this map, and she looks out for a ship.',
}; // prettier-ignore
