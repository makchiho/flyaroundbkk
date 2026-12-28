// The Saranwithi pier of Prachuap Khiri Khan. The origin is where it leaves the shore road; +z runs out along it, over the bay. y counts from the sea.
// Outline from the open map; how high the floor lies, the rail and the landing stage are guessed from common knowledge.
import { edges } from '../kit/pier-plan.js';
export const TOP = 2.9, // the floor
  LOW = 0.95, // the landing stage
  SEA = 0;
// all of its floor, in pieces that touch but do not overlap: x0, x1 (north), z0, z1
export const FLOORS = [[-4, 4, 16, 385], [-24, -4, 98, 136], [4, 17, 98, 136], [-11, -4, 250, 278], [-9, -4, 366, 385], [4, 9, 366, 385]]; // prettier-ignore
export const STAGE = [-15.4, -11.2, 256, 274]; // for boats
export const EDGES = edges(FLOORS, 16, [[-11.5, -10.5, 258.2, 260.4]]);
export const RAIL = 1.02;
export const place = {
  id: 'prachuap-pier',
  name: 'Saranwithi Pier',
  local: 'สะพานสราญวิถี',
  lon: 99.79924,
  lat: 11.80809,
  yaw: -91.6,
  level: 0,
  arrive: { x: 1, z: 200, y: TOP, yaw: 0 }, // where a visitor stands first, and which way they look
  // the map has sand under the pier, as if it were land: only the first steps from the road are
  pads: [
    {
      poly: [
        [-32, 34],
        [32, 34],
        [32, 396],
        [-32, 396],
      ],
      y: -2.6,
      soft: 6,
    },
  ],
  reach: 2000,
  clear: [{ poly: [[-9, -3], [9, -3], [14, 90], [24, 92], [24, 142], [14, 144], [16, 392], [-22, 392], [-22, 144], [-30, 142], [-30, 92], [-14, 90]], roads: true, parked: true }], // prettier-ignore
  replaces: ['สะพานสราญวิถี', 'สะพานปลาอ่าวประจวบ', 'สะพานสราญวิถี ประจวบ'],
  about:
    'A long pier into the bay between two hills. By day one looks for the wind here, by night for squid: people lower lamps from the rail, and far out the boats light the horizon green.',
};
