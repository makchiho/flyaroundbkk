export const place = {
  id: 'inthanon',
  name: 'The twin chedis of Doi Inthanon',
  local: 'พระมหาธาตุนภเมทนีดล และ พระมหาธาตุนภพลภูมิสิริ ดอยอินทนนท์',
  lon: 98.4797,
  lat: 18.5533,
  yaw: 0,
  reach: 5000, // they are seen from the ridges all round
  pads: [
    { poly: [[-60.8, 85.1], [-46.5, 76.9], [-28.9, 81.4], [-13, 92.6], [-7.6, 102.7], [-14.9, 127.7], [-38.5, 132.4], [-51.3, 124.5], [-65.2, 122.1], [-75.7, 109.7], [-74.2, 96.2]], y: -2.2, soft: 12 }, // prettier-ignore
    { poly: [[-50.5, -31.4], [-63.5, -23.9], [-69.8, -17], [-83.2, -11.8], [-95.9, -17.1], [-102.5, -30.3], [-114.2, -40.8], [-103.3, -52], [-94, -64], [-82, -62], [-76, -52], [-60, -50], [-49, -44]], y: -1.2, soft: 12 }, // prettier-ignore
    { poly: [[-9, 55], [4, 52], [15.6, 50.5], [51, 42], [60, 41], [77, 44], [79, 79], [60, 91], [31, 91], [20, 82], [-8, 77]], y: -12, soft: 9 }, // prettier-ignore
    { x: -26.6, z: 54, w: 24, d: 15, y: -9.5, soft: 5 },
    { x: -36, z: -10, r: 21.5, y: 0.5, soft: 8 },
    { x: 13.5, z: 132.5, r: 28, y: 0.5, soft: 8 },
    { x: 0, z: 2, r: 9, y: 0, soft: 8 },
    // cut into the slope under the stairs, never higher than they are
    { x: -6, z: 46, w: 16, d: 14, turn: -20, y: -8.6, soft: 4, cap: true },
    { x: -11, z: 33, w: 16, d: 13, turn: -20, y: -5, soft: 4, cap: true },
    { x: -16, z: 20, w: 16, d: 13, turn: -20, y: -1.4, soft: 4, cap: true },
    { x: 1, z: 82, w: 14, d: 12, turn: 5, y: -9.8, soft: 4, cap: true },
    { x: 2, z: 94, w: 14, d: 12, turn: 5, y: -6, soft: 4, cap: true },
    { x: 3, z: 104, w: 14, d: 10, turn: 5, y: -2.4, soft: 4, cap: true },
  ],
  clear: [
    [[-60.8, 85.1], [-46.5, 76.9], [-28.9, 81.4], [-9, 90], [-9, 64], [-38, 62], [-38, 45], [-22, 44], [-31, 14], [-52, 6], [-58, -10], [-70, -14], [-83.2, -9.8], [-97.9, -16.1], [-116.2, -40.8], [-104.3, -54], [-94, -67], [-80, -64], [-74, -54], [-60, -52], [-46, -44], [-34, -32], [-22, -30], [-12, -18], [4, -10], [18, -6], [46, 17], [60, 38], [80, 43], [80, 80], [60, 92], [30, 92], [18, 86], [12, 104], [36, 112], [43, 133], [32, 156], [8, 161], [-10, 148], [-15, 128], [-38.5, 135], [-51.3, 127], [-67, 124], [-78, 110], [-76, 95]], // prettier-ignore
  ],
  replaces: ['Royal Pagodas - Twin Pagoda', 'Twin Pagoda', 'พระมหาธาตุเจดีย์นภเมทนีดล-พระมหาธาตุนภพลภูมิสิริ ดอยอินทนนท์'],
  about:
    'Two chedis on two shoulders of the mountain, about 2100 metres up, built in 1987 and 1992. The brown one stands on eight sides, the lilac one on twelve. Gardens of flowers from cool countries lie at their feet, often above the clouds.',
};
