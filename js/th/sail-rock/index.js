// The rock itself is the ground (rock.js), what grows on it and swims round it comes from js/th/animals; here are the boats that bring the divers.
import { fleet, buoys } from '../andaman.js';
import { moor, aboard, landmark, DECK } from './boat.js';
import { height } from './rock.js';
import { place } from './place.js';
export { place };
export function build(P) {
  const BOATS = [
    [-30, -8, 12, 0x2f7fb8],
    [34, 26, 200, 0x2f9a62],
  ];
  moor(P, BOATS);
  landmark(P, height, 24, 0xb3a58c);
  fleet(P, 'speedboats', 'speedboat', [[8, 36, 160, 0xd8452f]]);
  buoys(P, 'mooring', [[-19, -27], [-20, -31]], 4); // prettier-ignore
  P.crowd(...aboard(BOATS[0], 0.2, -7.2), 3, 0.8, { y: DECK, turn: 100, who: 'beach', hours: [7, 17] });
  P.crowd(...aboard(BOATS[1], 0, -7.1), 2, 0.8, { y: DECK, turn: 290, who: 'beach', hours: [7, 17] });
  P.sound('water', -8, 0.5, 6, { r: 90 });
  P.sound('water', 14, 0.5, -4, { r: 90 });
  P.point({ id: 'chimney', name: 'The chimney', local: 'ปล่องหินใบ', x: -20, y: -10, z: -20, r: 5, kind: 'view', about: 'A slot in the wall that leads from eighteen metres up to the light. Swim in at the bottom and let yourself rise. Your breath lasts fifty seconds.' }); // prettier-ignore
}
