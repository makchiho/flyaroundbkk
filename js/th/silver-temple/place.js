// The silver ordination hall of Wat Si Suphan behind the street of the silversmiths (../wua-lai). Zero is the middle of the hall, its front looks to +z.
export const place = {
  id: 'silver-temple',
  name: 'Wat Si Suphan, the Silver Temple',
  local: 'วัดศรีสุพรรณ',
  lon: 98.983465,
  lat: 18.779026,
  yaw: 213.1, // the long side of the hall on the map
  arrive: { x: -6.4, z: 21.5, yaw: 24 },
  reach: 600,
  pads: [{ poly: [[-12.3, 27], [-12.2, 10.1], [-11.7, -16.6], [2.7, -16.6], [15.6, -8.4], [15.6, 16], [1.8, 30.9]], y: 0.05, soft: 3 }],
  clear: [{ poly: [[-12.3, 27], [-12.2, 10.1], [-11.7, -16.6], [2.7, -16.6], [15.6, -8.4], [15.6, 16], [1.8, 30.9]], roads: true }],
  about:
    'The smiths of the quarter clad this hall in silver, aluminium and tin, wall, roof and naga, every plate beaten by hand. After dark the light on it wanders from violet to blue and green. By old custom only men go inside; the walls are read from without.',
}; // prettier-ignore
