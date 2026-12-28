// The line of the horse carriages, as they drive it, on the left: the market street, the White Bridge, the road on the other bank, the second bridge, home. While the
// street belongs to those on foot they come by the river road instead, which is narrow: there one gets on from the side of the town. All of it from the open map; where they halt is guessed.
import { open } from '../../traffic/closed.js';
import { beside } from '../lanna/round.js';
const far = [[133.8, -9.7], [159.3, -139.5], [160, -147.4], [104.7, -183.1], [89.8, -188.7], [5.8, -211.2], [-16.2, -215.9], [-94.3, -227.7]], home = [[-94.3, -227.7], [-103.7, -189.2], [-106.1, -176.6], [-130.2, -106.2]]; // prettier-ignore
const street = [
  [-138.6, -65.2],
  [-154.7, -0.7],
  [-124.7, 0.5],
  [-29.8, 1.2],
  [29, -2.1],
  [123.2, -0.8],
  [132.1, -0.8],
];
const river = [[-18.4, -71.8], [44.7, -58.1], [129.9, -41.4], [123.2, -0.8], [132.1, -0.8]]; // prettier-ignore
const half = [16, -211 + 1.4]; // before the houses of the other bank
export const way = {
  id: 'kong-ta',
  rest: [26, 16],
  line: beside([...street, ...far, ...home.slice(1)], 1.5),
  halts: [[-44, -0.6], half],
  stops: [
    { th: 'กาดกองต้า', en: 'the old market street', door: 0, out: [-44, 0.15, -3.2], yaw: 180 },
    { th: 'ฝั่งเวียงเหนือ', en: 'the other bank', door: 0, out: [15, 0, -204.6], yaw: 180 },
  ],
  other: {
    line: [...beside(river.slice(0, 3), 0.4), ...beside([...river.slice(3), ...far, ...home.slice(1)], 1.5)],
    halts: [[-44, -80], half],
    stops: [
      { th: 'ริมน้ำวัง', en: 'the river road', door: 0, out: [-43.6, 0, -77.3], yaw: 0 },
      { th: 'ฝั่งเวียงเหนือ', en: 'the other bank', door: 0, out: [15, 0, -204.6], yaw: 180 },
    ],
    forks: [[133.8, -9.7], [-124, -124]], // prettier-ignore
    when: () => !open('kongta'),
  },
};
