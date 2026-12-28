// Phu Chi Fa, the mountain that points a finger at the sky: grass up to an edge, and beyond the edge the valleys of Laos. The origin lies 22 m north
// of the viewpoint of the open map.
import { PATHS, RIM, WAY_UP } from './rock.js';
const strip = (line, w) => {
  const side = (s) => line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [+(x - ((b[1] - a[1]) / l) * s * w).toFixed(1), +(z + ((b[0] - a[0]) / l) * s * w).toFixed(1)]; }); // prettier-ignore
  return [...side(1), ...side(-1).reverse()];
};
const ways = [[...WAY_UP, ...PATHS[0].slice(1)], ...PATHS.slice(1)];
export const place = {
  id: 'phu-chi-fa',
  name: 'Phu Chi Fa',
  local: 'ภูชี้ฟ้า',
  lon: 100.45407,
  lat: 19.85027,
  yaw: 0,
  arrive: { x: -132.2, z: 43.3, yaw: 112, pitch: -0.03 }, // where a visitor stands first, and which way they look
  level: 1620, // the survey the land was made from is some 60 m too low just here
  reach: 6000,
  rock: { tint: 0x8f8d86, r: 500 }, // grey limestone
  relief: [-330, -320, 330, 330], // rock.js: the rim of the map, the wall under it, the slope of grass behind it
  pads: [
    {
      poly: [
        [-660, -82],
        [-628, -80],
        [-624, -58],
        [-640, -38],
        [-648, -8],
        [-672, -8],
        [-676, -50],
      ],
      y: -124,
      soft: 9,
      soil: 6,
    },
  ], // the car park // prettier-ignore
  clear: [
    [[-141, 34], [-132, 25], [-118, 30], [-108, 36], [-106, 44], [-122, 56], [-142, 56]], // trodden down by those who sit there: the first look goes over it
    ...ways.map((p) => ({ poly: strip(p, 2.6), grass: true })),
    ...ways.map((p) => strip(p, 1.2)),
    [[-7, 42], [-4, 55], [3, 58], [10, 55], [12, 46], [6, 39], [-1, 37]],
    { poly: strip(RIM.slice(2, 19).map(([x, z]) => [x, z]), 17), grass: true }, // the wall
    [[-662, -86], [-622, -86], [-622, -50], [-640, -34], [-646, -6], [-664, -6]], { poly: [[-150, -25], [-100, -30], [-40, -30], [20, -45], [60, -85], [110, -112], [160, -110], [120, -40], [80, 30], [60, 90], [10, 108], [-60, 100], [-140, 90], [-190, 80], [-180, 20]], grass: true }], // prettier-ignore
  about:
    'The name means the mountain that points at the sky. A slope of grass climbs to a tip of rock 1,628 metres up, and there it ends: below lies Laos. On cold mornings from November to January people walk up in the dark, sit down in the grass and wait for the sun to come up out of a sea of mist.',
};
