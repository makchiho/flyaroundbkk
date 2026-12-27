// The rocks at the southern end of Lamai. The survey from space makes one round hill of them; the floor of rock by the sea is levelled here.
export const FLOOR = [[-31, -2], [-20, 13], [-3, 19], [19, 20], [27, 10], [32, 2], [29, -13], [18, -13], [8, -20], [-8, -22], [-22, -18]]; // prettier-ignore
export const LANE = [[-65, -80], [-60, -72], [-51, -61], [-43, -53], [-30, -39], [-25, -31], [-18, -23], [-10, -13]]; // prettier-ignore
export const VIEW = { x: 27, z: -36, y: 5 };
const beside = (L, w) => {
  const a = [], b = []; // prettier-ignore
  L.forEach(([x, z], i) => {
    const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = ((q[0] - p[0]) / l) * w, v = ((q[1] - p[1]) / l) * w; // prettier-ignore
    a.push([x - v, z + u]);
    b.unshift([x + v, z - u]);
  });
  return [...a, ...b];
};
export const place = {
  id: 'hin-ta',
  name: 'Hin Ta, the Grandfather Rock',
  local: 'หินตา เกาะสมุย',
  lon: 100.03969,
  lat: 9.45201,
  arrive: { of: 'hin-ta', x: -2.5, z: -0.5, yaw: 152 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 1500,
  pads: [
    // no puddles of the map's sea on the sand. Dry land gets its height of the survey back, so each has one of its own
    { x: 19, z: -17, r: 7, y: 1.4, soft: 6, dry: true },
    { x: 18, z: -58, r: 7, y: 1, soft: 6, dry: true },
    { poly: beside(LANE.slice(1), 3), y: 4.4, soft: 16, cap: true }, // the hill of the survey gives way to the lane
    { poly: FLOOR, y: 3, soft: 9 },
    { poly: [[-16, -30], [-4, -30], [2, -18], [-16, -16]], y: 4.4, soft: 6 },
  ],
  clear: [
    { poly: beside(LANE, 9), roads: true },
    { poly: [[-40, -10], [-24, 20], [-3, 28], [24, 28], [36, 12], [40, -10], [34, -44], [10, -34], [-10, -34], [-30, -26]], roads: true },
  ],
  about:
    'Granite that the sea and the weather have rounded. The tale says that an old couple was shipwrecked here on the way to ask for a bride, and turned to stone to show that they had meant it. In the lane behind they stir kalamae, a caramel of coconut and sticky rice.',
}; // prettier-ignore
