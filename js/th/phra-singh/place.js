export const place = {
  id: 'phra-singh',
  name: 'Wat Phra Singh',
  local: 'วัดพระสิงห์วรมหาวิหาร',
  lon: 98.981862,
  lat: 18.788562,
  yaw: 274.2,
  arrive: { x: 13, z: 45, yaw: 335 }, // where a visitor stands first, and which way they look
  reach: 1500,
  pads: [
    { x: 0, z: 0, r: 34, y: 0, soft: 10 },
    { poly: [[-37, -106], [38.5, -106], [38.5, 61], [-37, 61]], y: 0, soft: 6 },
  ],
  clear: [{ poly: [[-37.5, -107], [38.6, -107], [38.6, 62], [-41, 62], [-41, 55], [-37.5, 40]], roads: true }],
  replaces: ['Wat Phra Singh', 'Phra That Wat Phra Sing', 'Library Hall'],
  about:
    'The great temple at the west end of Ratchadamnoen Road, founded in 1345. Its small painted hall, the Viharn Lai Kham, keeps the Phra Singh, the image from which the temple has its name.',
}; // prettier-ignore
