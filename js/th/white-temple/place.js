// the shores of the pond, the canal behind the hall and the water round the island
export const POND = [[13, 17], [13, 31.4], [9.4, 38], [4, 41.4], [-4, 41.6], [-9, 43], [-10.8, 47], [-11, 52.6], [-7.9, 57.8], [-4.2, 60.6], [-10, 63.3], [-15.4, 61.9], [-20.4, 59.2], [-22.7, 56.5], [-21.8, 51.8], [-20.5, 47.3], [-22.2, 44.2], [-26.7, 42.9], [-28.6, 39.5], [-28.2, 34.6], [-24.3, 30.6], [-20.3, 28.4], [-14.2, 27.4], [-14.2, 17]]; // prettier-ignore
export const CANAL = [[21.1, -52.7], [3.9, -53.1], [-5.1, -53.4], [-10.2, -55.2], [-14.3, -57.1], [-18.9, -59], [-22.5, -58.9], [-27.4, -56.8], [-31.7, -52.7], [-31.8, -49.4], [-31.6, -46.6], [-29.4, -43.9], [-26.5, -41.8], [-21.9, -41.1], [-15.4, -42.3], [-6.8, -45.7], [6.5, -45.6], [21.5, -45.6], [23.7, -46], [25.1, -47.6], [25.3, -49.6], [24.5, -51.4]]; // prettier-ignore
export const MOAT = [[10.2, -95.4], [15.5, -96.6], [21, -94.8], [25.6, -90.8], [28.6, -85.4], [29.7, -78.8], [29.4, -74.8], [27.6, -70.5], [25.1, -66.9], [22.2, -64.8], [19.5, -63], [15.8, -62.5], [12.5, -61.6], [9.8, -62.8], [9.5, -65.2], [10.7, -67.4], [14.4, -69.5], [15.7, -71.9], [20.4, -73.8], [22.8, -77.3], [23.2, -80.1], [22.1, -82.5], [20.6, -84.5], [15.9, -85.7], [15.2, -90]]; // prettier-ignore
// an outline d metres further in
const inside = (P, d) => {
  const n = P.length, s = P.reduce((a, p, i) => a + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0) > 0 ? -1 : 1; // prettier-ignore
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n], c = P[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; // prettier-ignore
    return [+(p[0] + ((c[1] - a[1]) / l) * d * s).toFixed(1), +(p[1] - ((c[0] - a[0]) / l) * d * s).toFixed(1)];
  });
};
export const place = {
  id: 'white-temple',
  name: 'Wat Rong Khun, the White Temple',
  local: 'วัดร่องขุ่น',
  lon: 99.76322,
  lat: 19.82424,
  arrive: { of: 'white-temple', x: 0.5, z: 62, yaw: 0 }, // where a visitor stands first, and which way they look
  yaw: 278.8, // the hall looks a little south of east
  level: 408.32, // as the land has it; without a number the water of the pads is not known to those who swim
  reach: 1600,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10 },
    { poly: [[-106, -108], [36, -108], [27, -20], [12, 71], [-106, 74]], y: 0, soft: 14 }, // prettier-ignore
    // their beds, deep enough to swim. They keep clear of the stone rim: the net of the land is coarse and would sink outside it too. The water
    // itself (the first of the two pads, which leaves the height alone) reaches to the rim
    ...[
      [POND, 3],
      [CANAL, 2.6],
      [MOAT, 2.4],
    ].flatMap(([shore, d]) => [
      { poly: shore, y: 0, soft: 0.1, dry: true, pool: 0.12 },
      { poly: inside(shore, d), y: -2, soft: 0.5 },
    ]),
  ],
  clear: [
    [[-106, -110], [38, -110], [29, -20], [14, 72], [-48, 73], [-104, 76]], // prettier-ignore
  ],
  replaces: ['Wat Rong Khun', 'White Temple', 'วัดร่องขุ่น'],
  about:
    'The White Temple. An artist from the village began it in 1997 and has built on it ever since: white for the purity of the Buddha, mirror glass for his wisdom that shines over the world.',
};
