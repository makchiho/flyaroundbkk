// The sticky waterfall in the forest north of Chiang Mai. x points right for whoever looks up the falls, z down the stream; 0 is 490 m above the sea.
// Falls, spring, car park and roads lie where the open map has them; stairs, stalls and the shape of the three levels are not in it.
import { BELOW, BROOK, PATH, SPRING, STAIRS, TO_SPRING, ring, strip } from './ways.js';
export const place = {
  id: 'bua-tong',
  name: 'Bua Tong Sticky Waterfall',
  local: 'น้ำตกบัวตอง น้ำพุเจ็ดสี',
  lon: 99.079439,
  lat: 19.067986,
  yaw: 17,
  level: 490,
  reach: 1500,
  whole: true, // the water lies on the fine land
  arrive: { of: 'bua-tong', x: 1.5, z: 29.5, y: -9, yaw: 0 }, // where a visitor stands first, and which way they look: at the foot, up the three levels
  relief: [-24, -84, 24, 88],
  // prettier-ignore
  clear: [
    { poly: [[-6,-86],[6,-86],[7,-50],[11,-38],[10,-26],[12,-12],[11,0],[12,18],[7,34],[6,90],[-6,90],[-8,34],[-13,18],[-11,0],[-12,-12],[-10,-26],[-11,-38],[-7,-50]] },
    { poly: strip(STAIRS, 2), roads: true },
    { poly: strip(PATH, 2.3), roads: true },
    { poly: strip(TO_SPRING, 1.9), roads: true },
    { poly: strip(BROOK, 2) },
    { poly: strip(BELOW, 1.5) },
    { poly: ring(SPRING, 9.5) },
    { poly: [[-42,-90],[-24,-91],[-24,-76],[-40,-78]] }, // the mats
  ],
  about:
    'A waterfall one can walk up. Its water comes out of the ground at the spring of seven colours, full of lime, and has covered the slope with a pale crust so rough that bare feet hold on it in the middle of the stream.',
};
