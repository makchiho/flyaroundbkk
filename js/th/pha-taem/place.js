// Pha Taem: a cliff of sandstone over the Mekong, some 200 m above the sea and 100 over the river. 0 is 200 m above the sea.
import { at, box, EAST, NOSE, TRAIL, WEST } from './rock.js';
const strip = (L, w) => { const side = (k) => L.map(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [+(x - ((b[1] - a[1]) / l) * w * k).toFixed(1), +(z + ((b[0] - a[0]) / l) * w * k).toFixed(1)]; }); return [...side(1), ...side(-1).reverse()]; }; // prettier-ignore
const thin = TRAIL.filter((_, i) => i % 4 === 0 || i === TRAIL.length - 1);
// a line d metres out from the edge, every 20 m
const line = (d, a = WEST - 6, b = EAST + 4) => Array.from({ length: Math.ceil((b - a) / 20) + 1 }, (_, i) => at(Math.min(b, a + i * 20), d).slice(0, 2).map(Math.round)); // prettier-ignore
/** the way from the visitor centre to the edge, as the open map has it */
export const WAY = [[-253, -95], [-257, -70], [-256, -47], [-222, -22], [-186, 6], [-160, 12], [-138, 14]]; // prettier-ignore
/** the two mushrooms of stone by the road, where the open map has them */
export const SAO = [-861, -690];
const [X, Z] = at(NOSE, 0.6);
export const place = {
  id: 'pha-taem',
  name: 'Pha Taem',
  local: 'ผาแต้ม',
  lon: 105.51,
  lat: 15.398,
  yaw: 0,
  level: 200,
  arrive: { of: 'pha-taem', x: +X.toFixed(1), z: +Z.toFixed(1), y: -3, yaw: 98, pitch: -0.08 }, // where a visitor stands first, and which way they look
  reach: 5000,
  rock: { tint: 0xa8926e, r: 700 },
  relief: box, // rock.js: the edge, the foot of the wall, the slope below it
  pads: [],
  clear: [
    [...line(-22), ...line(9).reverse()],
    strip(thin, 2.4),
    { poly: strip(WAY, 1.8) },
    [[SAO[0] - 20, SAO[1] - 16], [SAO[0] + 20, SAO[1] - 16], [SAO[0] + 20, SAO[1] + 18], [SAO[0] - 20, SAO[1] + 18]],
  ], // prettier-ignore
  about:
    'Nowhere in Thailand does the sun rise earlier. Below the edge runs the Mekong, and on the wall under your feet people painted catfish, traps and their own hands some three thousand years ago.',
};
