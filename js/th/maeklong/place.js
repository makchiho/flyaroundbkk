export const place = {
  id: 'maeklong',
  name: 'Mae Klong Railway Market',
  local: 'ตลาดร่มหุบ',
  lon: 99.99945,
  lat: 13.40748,
  yaw: -1.3,
  arrive: { of: 'maeklong', x: 46.5, z: 0, yaw: 270 }, // where a visitor stands first, and which way they look
  reach: 1100,
  lay: true, // no monks among the guests: every twelfth of them was one, in the heat of the afternoon
  pads: [
    { poly: [[-152, -34], [128, -34], [128, 14], [66, 30], [40, 72], [-72, 72], [-86, 14], [-152, 14]], y: 0, soft: 14 },
    { x: 0, z: 0, r: 20, y: 0, soft: 4 },
  ],
  clear: [
    [[-152, -20], [-68, -23], [-68, 8], [-152, 8]],
    [[-60, -32], [128, -34], [128, 8], [62, 28], [28, 74], [-36, 54], [-40, 50], [-70, 50], [-58, 8]],
  ],
  about:
    'The market of Samut Songkhram stands on the railway. When the train comes, the awnings fold back and the baskets slide aside; when it has passed, all is open again.',
}; // prettier-ignore
