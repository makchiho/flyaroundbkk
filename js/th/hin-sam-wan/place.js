// The Three Whale Rock on Phu Sing in Bueng Kan. The origin is the point of the open map; the outlines of the rocks, the paths, the road and the hut
// are its lines too. No picture was measured.
import { OUTLINES } from './rock.js';
export const place = {
  id: 'hin-sam-wan',
  name: 'Three Whale Rock',
  local: 'หินสามวาฬ',
  lon: 103.8138637,
  lat: 18.2507423,
  yaw: 0,
  arrive: { of: 'hin-sam-wan', x: -9, z: -51, y: 18, yaw: 160 }, // where a visitor stands first, and which way they look
  reach: 7000,
  // the open heights know one point in some 30 m and fill the clefts between the heads
  pads: [
    { poly: [[-22, -62], [30, -20], [46, 60], [6, 64], [-28, 24], [-38, 8], [-26, -12], [-20, -32]], y: -5, soft: 15, cap: true },
    { poly: [[-54, -14], [-34, -22], [-18, 4], [-28, 18], [-50, 14]], y: 2, soft: 11, cap: true },
    { poly: [[26, -44], [44, -20], [62, 70], [40, 74], [30, 20]], y: -24, soft: 18, cap: true },
  ], // prettier-ignore
  clear: OUTLINES,
  about:
    'Three backs of sandstone rise side by side out of the forest on Phu Sing, and from the air they look like a family of whales. One may walk out on the two bigger ones; in front of their heads the rock falls sheer, and the view goes over the plain to the Mekong.',
};
