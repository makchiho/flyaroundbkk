export const place = {
  id: 'hua-hin',
  name: 'Hua Hin',
  local: 'หัวหิน',
  lon: 99.9547057,
  lat: 12.5673203,
  yaw: 255.2,
  arrive: { of: 'hua-hin', x: 3, z: 34, yaw: 357 }, // where a visitor stands first, and which way they look
  reach: 1000,
  level: 10, // the street before the station lies about ten metres above the sea
  pads: [
    { poly: [[-145, -47], [145, -47], [145, -12], [-145, -12]], y: -1.2, soft: 5 }, // the tracks
    { poly: [[-62, -7], [62, -7], [62, 24], [-62, 24]], y: 0, soft: 6 }, // house and forecourt
    { poly: [[254,836],[16,922],[-45,949],[-87,943],[-124,935],[-163,920],[-167,929],[-126,945],[-88,953],[-45,959],[19,931],[257,846]], y: -8.6, soft: 6 }, // the sand, falling to the water
    { poly: [[252,824],[13,910],[-47,937],[-85,931],[-121,923],[-159,909],[-162,917],[-123,931],[-86,939],[-46,945],[15,918],[253,832]], y: -7.5, soft: 5 },
    { x: 0, z: 0, r: 6, y: 0, soft: 4 },
  ],
  ground: [{ poly: [[251,822],[12,908],[-47,935],[-85,929],[-121,921],[-158,907],[-171,939],[-128,955],[-88,963],[-43,969],[23,941],[262,856]], kind: 8 }], // sand
  clear: [
    { poly: [[-26, -12], [55, -12], [55, 14], [-26, 14]], roads: true },
    [[-36, 12], [58, 12], [52, 40], [-30, 44]], // the sight of the house from the street
    [[-145, -48], [145, -48], [145, -8], [-145, -8]],
    { poly: [[250,818],[12,904],[-47,931],[-85,925],[-121,917],[-157,903],[-171,939],[-128,955],[-88,963],[-43,969],[23,941],[262,856]], roads: true },
  ],
  about:
    'A fishing village that became the first seaside resort of the country when the railway reached it in 1911. The wooden station house was built in 1926.',
}; // prettier-ignore
