// The Sukta pier of Bang Pu. The origin is where it leaves the land; +z runs out along it, over the gulf. y counts from the plain of the city.
// Outline from the open map; how high the floor lies, the rail and the hall at the end are guessed from common knowledge.
import { edges } from '../kit/pier-plan.js';
export const TOP = 3.1, // the floor
  SEA = -1.6; // the water of this part of the map
// all of its floor, in pieces that touch but do not overlap: x0, x1, z0, z1
export const FLOORS = [[-7.5, 7.5, 0, 339], [-11.5, -7.5, 71, 92], [7.5, 11.5, 71, 92], [-11.5, -7.5, 161, 182], [7.5, 11.5, 161, 182], [-11.5, -7.5, 251, 273], [7.5, 11.5, 251, 273], [-22, 22, 339, 384], [-23, 23, 384, 451], [-43, -23, 405, 431], [23, 43, 405, 431]]; // prettier-ignore
export const EDGES = edges(FLOORS);
export const RAIL = 1.02; // how high the rail stands over the floor
export const place = {
  id: 'bang-pu',
  name: 'Bang Pu Seaside, the Sukta Pier',
  local: 'สถานตากอากาศบางปู สะพานสุขตา',
  lon: 100.654544,
  lat: 13.515954,
  yaw: 12.54,
  level: 0,
  arrive: { x: 2, z: 262, y: TOP, yaw: 0 }, // where a visitor stands first, and which way they look
  reach: 2200,
  clear: [{ poly: [[-14, -96], [14, -96], [16, -30], [48, 30], [70, 340], [70, 470], [-70, 470], [-70, 340], [-48, 30], [-16, -30]], roads: true, parked: true }], // prettier-ignore
  replaces: ['สะพานสุขตา', 'ศาลาสุขใจ'],
  about:
    'From November to April thousands of brown-headed gulls winter here, from the lakes of the high plateaus far to the north. Towards evening they sit on the rail in rows.',
};
