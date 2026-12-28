// The Mon bridge of Sangkhla Buri; the origin lies on it, over the channel. y counts from the water of the lake.
import { LINE } from './line.js';
const strip = (w) => {
  const side = (s) => LINE.map(([x, z], i) => { const a = LINE[Math.max(0, i - 1)], b = LINE[Math.min(LINE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [+(x - ((b[1] - a[1]) / l) * s * w).toFixed(1), +(z + ((b[0] - a[0]) / l) * s * w).toFixed(1)]; }); // prettier-ignore
  return [...side(1), ...side(-1).reverse()];
};
export const place = {
  id: 'mon-bridge',
  name: 'The Mon Bridge',
  local: 'สะพานมอญ สังขละบุรี',
  lon: 98.449884,
  lat: 15.143481,
  yaw: 0,
  level: 147,
  arrive: { x: 27.6, z: -188, yaw: 352 }, // where a visitor stands first, and which way they look
  reach: 2600,
  clear: [{ poly: strip(7), roads: true, parked: true }, [[44, -108], [58, -108], [60, 40], [58, 124], [46, 124]]], // prettier-ignore
  replaces: ['สะพานมอญ', 'Saphan Mon Bridge', 'สะพานไม้อุตตมานุสรณ์ (สะพานมอญ)', 'Uttamanusorn Wooden Bridge (Mon Bridge)', 'สะพานไม้อุตตมานุสรณ์', 'Mon Bridge', 'Wooden Mon Bridge', 'สะพานอุตตมานุสรณ์ - สะพานไม้'], // prettier-ignore
  about:
    'More than 400 metres of timber, put up by hand by the people of the Mon village when the old crossing had gone under the lake. A flood took the middle away in 2013; it was built again.',
};
