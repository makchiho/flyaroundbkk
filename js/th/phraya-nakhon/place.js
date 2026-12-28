// Phraya Nakhon Cave in the hills of Sam Roi Yot: two chambers whose roofs have fallen in, a wood on their floor, and in the second one a small open
// pavilion that the sun finds through the hole at about half past ten. The path from the beach and the way in are the open map's, the hill is the
// survey's; the shape of the chambers, their depth and the stair are made up.
import { strip } from '../ang-thong/place.js';
/** the path from the beach over the headland to the mouth of the cave */
export const TRAIL = [[290,-399],[262,-381],[230.6,-360.3],[197,-326.5],[179.5,-303.6],[163,-281],[146,-259.8],[117,-242],[88.8,-223.9],[80,-202],[73,-180.3],[45.4,-159],[27.4,-155.5],[14,-128],[1.6,-101.1],[-4,-76],[-8,-58]]; // prettier-ignore
export const SEA = [[365,-472],[355.4,-449],[337.2,-436.1],[324.3,-426.2],[290,-399]]; // prettier-ignore
export const FLOOR = 100; // the floor of the chambers, metres over the sea
/** the pavilion: its middle, and the bearing its stair looks to */
export const HALL = { x: 16, z: 40, y: FLOOR + 1.1, turn: 126 };
/** the stair down: from the rim through the first chamber, under the bridge of rock, into the second */
export const STAIR = [[-8,129.3,-58],[-7.4,130.6,-51],[-7.6,129.4,-45.5],[-9,124.6,-37],[-9,121.2,-27],[-3,117.4,-17],[5,113.8,-9],[12,110.6,-3],[18,108,4],[26,105,11]]; // prettier-ignore
export const DECK = [28, 105, 14.5]; // the landing from which one sees it all
/** the outline of the hill that is hollow, and what is taken away of the land under it */
export const HILL = [[-32,-30],[-24,-50],[-4,-58],[20,-52],[42,-34],[62,-8],[80,24],[84,62],[74,96],[44,116],[10,112],[-20,92],[-36,56],[-38,10]]; // prettier-ignore
const PIT = [[-19,-28],[-14,-39],[-3,-44],[14,-39],[31,-24],[50,0],[67,30],[70,60],[62,86],[39,102],[14,99],[-10,82],[-23,52],[-25,12]]; // prettier-ignore
export const place = {
  id: 'phraya-nakhon',
  name: 'Phraya Nakhon Cave',
  local: 'ถ้ำพระยานคร',
  lon: 100.0114,
  lat: 12.1976,
  level: 0, // heights are metres above the sea
  reach: 3000,
  whole: true,
  arrive: { of: 'sam-roi-yot', x: DECK[0], z: DECK[2], y: DECK[1], yaw: 200, pitch: 0.12 },
  start: [[290, -399, 1]],
  pads: [
    // the land has no caves: it goes down to the floor of the chambers, and the rock of index.js stands over it
    { poly: PIT, y: FLOOR, soft: 5, cap: true, soil: 1 },
    { x: HALL.x, z: HALL.z, r: 6.4, y: HALL.y, soft: 7, soil: 1 },
  ],
  clear: [{ poly: HILL, roads: true }, { poly: strip(TRAIL, 2.4), roads: true }, { poly: [[80, -204], [92, -192], [150, -196], [250, -236], [236, -330], [166, -300], [128, -262], [92, -236]], grass: true }, { poly: strip(SEA, 2.4), roads: true }],
  about:
    'A steep path climbs from the beach over the headland and goes down again into the hill. The roof of the cave has fallen in, and a wood grows on its floor. At about half past ten in the morning the sun comes through the hole and finds a small pavilion.',
}; // prettier-ignore
