export const place = {
  id: 'hua-hin-night',
  name: 'Hua Hin Night Market',
  local: 'ตลาดโต้รุ่งหัวหิน',
  lon: 99.955852,
  lat: 12.571233,
  yaw: 339.3, // x runs along the street, towards the sea
  arrive: { x: 30, z: 0, yaw: 270 }, // where a visitor stands first, and which way they look
  lay: true, // no monks among the bars and stalls of the evening
  reach: 700,
  level: 8.3, // the survey from space sees the roofs; the street lies about eight metres above the sea
  pads: [{ poly: [[-66,-9.5],[74,-10.5],[74,8.5],[-66,8.5]], y: 0, soft: 26, cap: true }],
  clear: [{ poly: [[-58,-9.2],[66,-9.6],[66,7.4],[-58,7.4]], roads: true }],
  about:
    'Every evening the street between the two main roads of the town belongs to the cooks: prawns and squid on ice, charcoal, sweets, and a crowd until midnight.',
}; // prettier-ignore
