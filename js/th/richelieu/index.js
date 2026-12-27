// The towers are the ground (rock.js), what grows on them and swims round them comes from js/th/animals; here are the boats that bring the divers.
import { buoys } from '../andaman.js';
import { moor, aboard, DECK } from '../sail-rock/boat.js';
import { place } from './place.js';
export { place };
export function build(P) {
  const BOATS = [
    [30, -46, 20, 0x1f9aa6],
    [-62, 44, 60, 0xd8452f],
  ];
  moor(P, BOATS);
  buoys(P, 'mooring', [[16, -34], [17, -38]], 4); // prettier-ignore
  P.crowd(...aboard(BOATS[0], -0.2, -7.2), 3, 0.8, { y: DECK, turn: 220, who: 'beach', hours: [7, 17] });
  P.crowd(...aboard(BOATS[1], 0, -7.1), 2, 0.8, { y: DECK, turn: 120, who: 'beach', hours: [7, 17] });
  P.sound('water', 2, 0.5, -25, { r: 90 });
  P.point({ id: 'tip', name: 'The tip of the rock', local: 'ยอดหินริเชลิว', x: 2, y: 1, z: -25, r: 6, kind: 'view', about: 'At high tide the sea washes over it. Dive on its southern side: the horseshoe opens there.' }); // prettier-ignore
}
