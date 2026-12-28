// Above the southern mouth of the Khun Tan tunnel: a trodden way from the end of the road up to the rails, and the watchman's hut on a terrace
// beside them. The tunnel and the road are those of the map; way, terrace and hut are made up.
import { strip, WAY } from './way.js';
const PIECE = 2;
export const place = {
  id: 'khuntan-track',
  name: 'The far mouth of Khun Tan',
  local: 'ปากอุโมงค์ขุนตานด้านใต้',
  lon: 99.2649654,
  lat: 18.4870434,
  yaw: 0,
  arrive: { x: 3, z: 2, yaw: 300 }, // where a visitor stands first, and which way they look
  reach: 900,
  level: 628.2, // the terrace lies as high as the rails that go by it
  pads: [
    ...Array.from({ length: Math.ceil((WAY.length - 1) / PIECE) }, (_, i) => ({
      poly: strip(i * PIECE, Math.min(WAY.length - 1, (i + 1) * PIECE), 1.5),
      y: +WAY[Math.min(WAY.length - 1, i * PIECE + 1)][2].toFixed(2),
      soft: 3,
      soil: 7,
    })),
    { poly: [[-8.5, -6.5], [8, -6.5], [8, 7], [-8.5, 7]], y: 0, soft: 5, soil: 6 }, // prettier-ignore
  ],
  clear: [strip(0, WAY.length - 1, 3), strip(0, 6, 5) /* a gap in the barrier of the road */, [[-12, -10], [11, -10], [11, 10], [-12, 10]]], // prettier-ignore
  about: 'A watchman once walked these rails every night with a lamp: 1,352 metres in, and 1,352 metres back.',
};
