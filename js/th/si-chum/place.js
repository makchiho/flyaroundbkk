export const place = {
  id: 'si-chum',
  name: 'Wat Si Chum',
  local: 'วัดศรีชุม',
  lon: 99.693133,
  lat: 17.026827,
  yaw: 254.6,
  arrive: { x: 1.4, z: 38, yaw: 0, pitch: 0.02 }, // where a visitor stands first, and which way they look: before the slit
  reach: 900,
  pads: [{ poly: [[-60, -44], [52, -44], [52, 92], [-60, 92]], y: 0, soft: 14 }], // prettier-ignore
  clear: [[[-46, -42], [50, -42], [50, 90], [-34, 90]], { poly: [[-30, -30], [32, -30], [32, 60], [-30, 60]], roads: true }], // prettier-ignore
  replaces: ['Main Mondop', 'Wihan Noi', 'วัดศรีชุม'],
  about:
    'A windowless cube of brick, open to the sky, and in it one seated image that fills it from wall to wall: Phra Achana, he who is not afraid. You see the face through a tall slit long before you stand at its foot.',
};
