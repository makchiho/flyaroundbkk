// The Saturday market of Chiang Mai in Wua Lai Road, the street of the silversmiths south of the old town.
// The line of the street and what meets it: the open map. Who sits where and sells what is made up.
import { market } from '../walking-street/index.js';
export { place } from './place.js';
const LINE = [[-500.5, -38.2], [-439.2, -15.7], [-406.1, -4.3], [-386.1, 1.3], [-372.6, 4.8], [-355.1, 8.1], [-324.7, 10.8], [-313.7, 11.5], [-246, 11.9], [-203.8, 11.6], [-161.8, 10.3], [-93.2, 7.3], [-62, 4.9], [98.6, -7.8], [151.3, -11.9], [157.3, -12.3], [197.1, -15.2], [265.3, -20], [319.6, -22.6], [415.3, -25.8], [451.5, -26.9], [463.7, -27.8], [474.1, -28.2], [505.9, -38.2]]; // prettier-ignore
const CROSS = [[-439, 4], [-386, 2.6], [-304, 2.6], [-246, 2.6], [-239, 2.6], [-209, 2.6], [-194, 2.6], [-186, 2.6], [-162, 3], [-125, 2.6], [-93, 2.6], [-62, 4.5], [98, 3], [151, 3], [157, 3], [197, 3], [239, 2.6], [265, 3], [320, 2.6], [407, 2.6], [416, 4], [454, 8], [464, 2.6], [473, 3.6]]; // prettier-ignore
export function build(P) {
  market(P, {
    line: LINE,
    half: 3.8,
    cross: CROSS,
    seed: 19,
    sorts: ['silver', 'lacquer', 'textiles', 'silver', 'food', 'lanterns', 'wood', 'silver', 'sweets', 'lacquer', 'trousers', 'silver', 'snacks', 'ceramics', 'silver', 'textiles', 'fruit', 'umbrellas', 'lacquer', 'gifts'], // prettier-ignore
    rests: [[-414, 'music'], [-345, 'massage'], [-275, 'music'], [-20, 'massage'], [40, 'music'], [125, 'massage'], [220, 'music'], [292, 'music'], [365, 'massage']], // prettier-ignore
    yards: [],
  });
  P.point({ id: 'saturday-street', name: 'Saturday Walking Street', local: 'ถนนคนเดินวัวลาย', x: 60, z: 4, r: 7, kind: 'food', about: 'Bowls, belts and small boxes beaten from the inside over a block of resin: Wua Lai has been the street of the silversmiths for some two hundred years.' }); // prettier-ignore
}
