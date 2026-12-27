// The Sunday market of Chiang Mai in Ratchadamnoen Road: eleven hundred metres from the gate of Tha Phae to the wall of Phra Singh.
// The line of the street, what meets it and where the temples have open yards: the open map. Who sits where and sells what is made up.
import { market } from '../walking-street/index.js';
export { place } from './place.js';
const LINE = [[-561.2, 5.2], [-477.2, 5.1], [-361.2, 5.3], [-266.7, 5.3], [-163.8, 5.4], [-88.5, 3.8], [15.3, -0.7], [208.5, 5.6], [258.7, 5.6], [313.9, 5.6], [367, 5.7], [412, 5.7], [465.2, 5.7], [530.4, 5.8], [561.1, 5.2]]; // prettier-ignore
const CROSS = [[-477, 4], [-423, 2.6], [-361, 4], [-342, 2.6], [-288, 2.6], [-267, 4], [-206, 2.6], [-164, 2.4], [-88, 2.6], [15.7, 6], [118.7, 2.6], [208.6, 2.6], [258.6, 6], [292.6, 2.6], [313.6, 2.4], [342.6, 2.6], [366.6, 2.6], [411.6, 2.4], [424.6, 3.6], [453.6, 2.6], [465.6, 2.4], [480.6, 2.2], [530.6, 2.4]]; // prettier-ignore
export function build(P) {
  market(P, {
    line: LINE,
    half: 3.8,
    cross: CROSS,
    seed: 7,
    sorts: ['lanterns', 'textiles', 'sweets', 'wood', 'trousers', 'umbrellas', 'gifts', 'ceramics', 'food', 'paintings', 'bags', 'flowers', 'silver', 'snacks', 'textiles', 'lanterns', 'fruit', 'lacquer', 'trousers', 'gifts'], // prettier-ignore
    rests: [[-450, 'music'], [-315, 'massage'], [-236, 'music'], [-126, 'massage'], [-40, 'music'], [70, 'music'], [165, 'massage'], [233, 'music'], [389, 'massage'], [505, 'music']], // prettier-ignore
    yards: [
      { x: 330, z: -12.5, w: 26, d: 16 },
      { x: -388, z: -8.5, w: 36, d: 14 },
      { x: -226, z: -13, w: 32, d: 19 },
    ],
  });
  P.point({ id: 'sunday-street', name: 'Sunday Walking Street', local: 'ถนนคนเดินท่าแพ', x: 505, z: 9.6, r: 7, kind: 'food', about: 'Paper lanterns, painted parasols from Bo Sang, cloth of the hill weavers. Whoever is hungry turns off into the yard of a temple; whoever is tired sits down and has their feet rubbed.' }); // prettier-ignore
}
