// A passenger pier of Ban Phe, from where the boats leave for Ko Samet. The origin is on the shore; +z runs out along it. y counts from the sea.
// The open map has the fish market on its piles, but none of the piers beside it: length, height and place of this one are guessed.
import { edges } from '../kit/pier-plan.js';
export const TOP = 2.6, // the floor
  LOW = 0.9, // the landing stage
  SEA = 0;
export const FOOT = -8,
  HEAD = 6; // the ramp // prettier-ignore
export const FLOORS = [[-2.6, 2.6, HEAD, 82], [-7, 7, 82, 94]]; // prettier-ignore
export const STAGE = [-7.2, -2.8, 58, 76]; // for boats
export const EDGES = edges(FLOORS, HEAD, [[-3.1, -2.1, 60.2, 62.4]]);
export const RAIL = 1.02;
export const place = {
  id: 'banphe-pier',
  name: 'Ban Phe Pier',
  local: 'ท่าเรือบ้านเพ',
  lon: 101.426514,
  lat: 12.618972,
  yaw: -21,
  level: 0,
  arrive: { x: 0.6, z: 22, y: TOP, yaw: 0 },
  pads: [{ poly: [[-16, 20], [16, 20], [16, 104], [-16, 104]], y: -2.6, soft: 6 }], // prettier-ignore
  reach: 1500,
  clear: [{ poly: [[-6, -12], [6, -12], [10, 78], [12, 98], [-14, 98], [-12, 54]], parked: true }], // prettier-ignore
  about:
    'Boats for Ko Samet leave from half a dozen piers along this shore, each with its own ticket desk and its own idea of the timetable. Everybody carries something: ice, eggs, a mattress, a rooster.',
};
