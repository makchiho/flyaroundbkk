// The towers are the ground (rock.js), what grows on them and swims round them comes from js/th/animals; here are the boats that bring the divers.
import { fleet, buoys } from '../andaman.js';
import { place } from './place.js';
export { place };
export function build(P) {
  fleet(P, 'dive boats', 'tourboat', [
    [30, -46, 330, 0xf2f0e8],
    [-62, 44, 60, 0x1f9aa6],
  ]);
  buoys(P, 'mooring', [[16, -34], [17, -38]], 4); // prettier-ignore
  P.crowd(30.6, -50, 3, 1.4, { y: 1.13, turn: 220, who: 'beach', hours: [7, 17] });
  P.sound('water', 2, 0.5, -25, { r: 90 });
  P.point({ id: 'tip', name: 'The tip of the rock', local: 'ยอดหินริเชลิว', x: 2, y: 1, z: -25, r: 6, kind: 'view', about: 'At high tide the sea washes over it. Dive on its southern side: the horseshoe opens there.' }); // prettier-ignore
}
