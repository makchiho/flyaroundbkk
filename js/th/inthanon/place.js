const OPEN = [[-128, -40], [-112, -66], [-88, -78], [-58, -64], [-30, -44], [4, -26], [40, -6], [78, 24], [104, 48], [122, 84], [138, 130], [134, 186], [104, 236], [40, 262], [-28, 250], [-86, 214], [-126, 160], [-138, 104], [-120, 56], [-104, 16]]; // prettier-ignore
// narrow steps cut into the land under a flight from a up to b ([x, y, z]), w wide: a pad is level, a stair is not
const under = (a, b, w, n) =>
  Array.from({ length: n }, (_, i) => {
    const at = (k, t) => a[k] + (b[k] - a[k]) * t,
      d = Math.hypot(b[0] - a[0], b[2] - a[2]) / n;
    return {
      x: at(0, (i + 0.5) / n),
      z: at(2, (i + 0.5) / n),
      w,
      d,
      turn: (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI,
      y: at(1, i / n) - (i ? 0.3 : 0.05),
      soft: 4,
      cap: true,
    };
  });
export const POND = [[-77.8, -29], [-78.9, -31.8], [-81.5, -33.2], [-84, -35.5], [-85.3, -36.6], [-85.8, -39.2], [-85.7, -41.7], [-87.5, -42.7], [-89.2, -41.2], [-88.6, -39.8], [-91.4, -38.3], [-94.8, -41.2], [-97.8, -41.1], [-99.3, -39.4], [-98.8, -38.3], [-95.6, -35.5], [-92.9, -34.8], [-91.2, -34], [-89.1, -29.2], [-86, -26.6], [-81, -26.6]]; // prettier-ignore
// the same outline d metres further in, so that the land outside the wall stays whole
const inner = (P, d) => {
  const up = Math.sign(P.reduce((s, [x, z], i) => ((q) => s + x * q[1] - q[0] * z)(P[(i + 1) % P.length]), 0));
  return P.map(([x, z], i) => {
    const a = P.at(i - 1), b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    return [x - (up * d * (b[1] - a[1])) / l, z + (up * d * (b[0] - a[0])) / l];
  });
};
export const place = {
  id: 'inthanon',
  name: 'The twin chedis of Doi Inthanon',
  local: 'พระมหาธาตุนภเมทนีดล และ พระมหาธาตุนภพลภูมิสิริ ดอยอินทนนท์',
  lon: 98.4797,
  lat: 18.5533,
  yaw: 0,
  arrive: { x: -92, z: -62, yaw: 138, pitch: 0.13 }, // where a visitor stands first, and which way they look
  level: 2142.26, // the zero the game finds here by itself; a pool has to know it
  reach: 5000, // they are seen from the ridges all round
  pads: [
    { poly: [[-60.8, 85.1], [-46.5, 76.9], [-28.9, 81.4], [-13, 92.6], [-7.6, 102.7], [-14.9, 127.7], [-38.5, 132.4], [-51.3, 124.5], [-65.2, 122.1], [-75.7, 109.7], [-74.2, 96.2]], y: -2.2, soft: 22 }, // prettier-ignore
    { poly: [[-50.5, -31.4], [-63.5, -23.9], [-69.8, -17], [-83.2, -11.8], [-95.9, -17.1], [-102.5, -30.3], [-114.2, -40.8], [-103.3, -52], [-94, -64], [-82, -62], [-76, -52], [-60, -50], [-49, -44]], y: -1.2, soft: 30 }, // prettier-ignore
    { poly: [[-9, 55], [4, 52], [15.6, 50.5], [51, 42], [60, 41], [77, 44], [79, 79], [60, 91], [31, 91], [20, 82], [-8, 77]], y: -12, soft: 9 }, // prettier-ignore
    { x: -26.6, z: 54, w: 24, d: 15, y: -9.5, soft: 5 },
    { x: -36, z: -10, r: 21.5, y: 0.5, soft: 8 },
    { x: 13.5, z: 132.5, r: 28, y: 0.5, soft: 8 },
    { x: 0, z: 2, r: 9, y: 0, soft: 8 },
    // cut into the slope under the stairs, never higher than they are: the great stair and the moving one beside it on both sides, the one from the car park
    ...under([-3.1, -11.95, 54.2], [-15.9, 0.1, 19], 15, 9),
    ...under([-19.8, -0.8, 20.6], [-25.4, 0.35, 9.4], 5, 3),
    ...under([0.9, -11.95, 75.7], [4.2, 0.55, 109.8], 13.6, 9),
    ...under([55.6, -11.95, 44.8], [46.6, -4.85, 32.8], 3.4, 5),
    { x: -16.5, z: 12.5, r: 7, y: 0.25, soft: 2.5, cap: true }, // the paving at the head of the stair
    {
      poly: inner(POND, 0.8),
      y: -3,
      soft: 0.7,
      dry: true,
      pool: -1.35,
    }, // the bed of the pond, deep enough to swim in // prettier-ignore
  ],
  clear: [
    { poly: OPEN, grass: true },
    [[-60.8, 85.1], [-46.5, 76.9], [-28.9, 81.4], [-9, 90], [-9, 64], [-38, 62], [-38, 45], [-22, 44], [-31, 14], [-52, 6], [-58, -10], [-70, -14], [-83.2, -9.8], [-97.9, -16.1], [-116.2, -40.8], [-104.3, -54], [-94, -67], [-80, -64], [-74, -54], [-60, -52], [-46, -44], [-34, -32], [-22, -30], [-12, -18], [4, -10], [18, -6], [46, 17], [60, 38], [80, 43], [80, 80], [60, 92], [30, 92], [18, 86], [12, 104], [36, 112], [43, 133], [32, 156], [8, 161], [-10, 148], [-15, 128], [-38.5, 135], [-51.3, 127], [-67, 124], [-78, 110], [-76, 95]], // prettier-ignore
  ],
  // the ridge is mown: from the platforms one looks down over the slopes to the south and into the valleys
  ground: [{ poly: OPEN, kind: 3 }],
  replaces: ['Royal Pagodas - Twin Pagoda', 'Twin Pagoda', 'พระมหาธาตุเจดีย์นภเมทนีดล-พระมหาธาตุนภพลภูมิสิริ ดอยอินทนนท์'],
  about:
    'Two chedis on two shoulders of the mountain, about 2100 metres up, built in 1987 and 1992. The brown one stands on eight sides, the lilac one on twelve. Gardens of flowers from cool countries lie at their feet, often above the clouds.',
};
