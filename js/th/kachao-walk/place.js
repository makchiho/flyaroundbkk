// The gardens of Bang Kachao, in the loop of the river across from the towers: a path of concrete on posts, five feet wide and without a rail,
// from the street through the trees to a house by the ditches. Path, house and yard are made up; the forest round them is that of the map.
import { DITCH, LONG, YARD, strip } from './way.js';
const [X, Z] = YARD;
export const place = {
  id: 'kachao-walk',
  name: 'The Narrow Way',
  local: 'ทางแคบ บางกะเจ้า',
  lon: 100.56781,
  lat: 13.693332,
  arrive: { x: 137.6, z: 41.2, yaw: 253 }, // where a visitor stands first, and which way they look
  yaw: 0,
  reach: 900,
  pads: [
    { x: 0, z: 0, r: 2, y: 0 },
    { poly: [[X - 13, Z - 13], [X + 13, Z - 13], [X + 13, Z + 13], [X - 13, Z + 13]], y: 0, soft: 4 }, // prettier-ignore
    ...DITCH.map(([a, b]) => ({ poly: strip(a, b, -1.7, -4.4, 6), y: -1.25, soft: 0.9, dry: true, pool: -0.42 })),
    { x: X + 9, z: Z + 9, r: 3.6, y: -0.8, soft: 1.4, dry: true, pool: -0.3 },
  ],
  clear: [
    // every third stretch is wider, or no sun would ever fall on the path
    ...Array.from({ length: Math.ceil(LONG / 24) }, (_, i) =>
      strip(i * 24, Math.min(LONG, i * 24 + 25), ...(i % 3 === 1 ? [-8.5, 7.5] : i ? [-3.3, 3.3] : [-5, 7.5]), 6),
    ),
    [[X - 14, Z - 14], [X + 14, Z - 14], [X + 14, Z + 14], [X - 14, Z + 14]], // prettier-ignore
  ],
  ground: [{ poly: [[X - 11, Z - 11], [X + 13, Z - 11], [X + 13, Z + 11], [X - 11, Z + 11]], kind: 7 }], // prettier-ignore
  about: 'No cars, no rail, no hurry. Whoever is smaller gives way, except to the monitor lizards.',
};
