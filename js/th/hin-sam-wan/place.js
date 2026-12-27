// The Three Whale Rock on Phu Sing in Bueng Kan. The origin is the point of the open map; the outlines of the rocks, the paths, the road and the hut
// are its lines too. No picture was measured.
import { OUTLINES } from './rock.js';
// the paths of the map, as trodden earth; the first one runs up on the tail of the first rock, the third on that of the second
const PATHS = [
  [[-188, -254], [-173, -251], [-166, -232], [-164, -214], [-158, -203], [-145, -194], [-127, -180]],
  [[-173, -251], [-153, -260], [-136, -277], [-134, -290]],
  [[-94, -122], [-82, -108], [-70, -92], [-60, -73], [-44, -54]],
]; // prettier-ignore
const strip = (line, w) => {
  const side = (s) => line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = s * w * (0.85 + 0.3 * ((i * 0.618) % 1)); return [+(x - ((b[1] - a[1]) / l) * e).toFixed(1), +(z + ((b[0] - a[0]) / l) * e).toFixed(1)]; }); // prettier-ignore
  return [...side(1), ...side(-1).reverse()];
};
export const place = {
  id: 'hin-sam-wan',
  name: 'Three Whale Rock',
  local: 'หินสามวาฬ',
  lon: 103.8138637,
  lat: 18.2507423,
  yaw: 0,
  arrive: { of: 'hin-sam-wan', x: -9, z: -51, y: 18, yaw: 160 }, // where a visitor stands first, and which way they look
  reach: 7000,
  rock: { tint: 0xae9c7e, r: 400 }, // the sandstone below the heads as light as they are (read by the land as soon as it knows the field)
  // the open heights know one point in some 30 m and fill the clefts between the heads
  pads: [
    { poly: [[-22, -62], [30, -20], [46, 60], [6, 64], [-28, 24], [-38, 8], [-26, -12], [-20, -32]], y: -5, soft: 15, cap: true },
    { poly: [[-54, -14], [-34, -22], [-18, 4], [-28, 18], [-50, 14]], y: 2, soft: 11, cap: true },
    { poly: [[26, -44], [44, -20], [62, 70], [40, 74], [30, 20]], y: -24, soft: 18, cap: true },
  ], // prettier-ignore
  clear: [
    ...OUTLINES,
    ...PATHS.map((p) => ({ poly: strip(p, 3.2), grass: true })),
    ...PATHS.map((p) => ({ poly: strip(p, 1.4) })),
  ],
  ground: PATHS.map((p) => ({ poly: strip(p, 1.25), kind: 7 })),
  about:
    'Three backs of sandstone rise side by side out of the forest on Phu Sing, and from the air they look like a family of whales. One may walk out on the two bigger ones; in front of their heads the rock falls sheer, and the view goes over the plain to the Mekong.',
};
