// Pattaya: the letters on Pratumnak hill, Bali Hai pier, Walking Street and the southern half of the beach.
// Relied on: the open map for the pier, the street, the letters' places and the line of the sand; Wikipedia for the years of the new sand.
import { pier } from './pier.js';
import { sign, ledge } from './sign.js';
import { walkingStreet } from './street.js';
import { theBeach } from './beach.js';
export { place } from './place.js';
export function build(P) {
  P.flood(0xe8f0ff, 0.9, 12);
  sign(P);
  pier(P);
  walkingStreet(P);
  theBeach(P);
  const [x, z] = ledge(52, 3.4);
  for (const t of [6, 40, 76, 110]) P.crowd(...ledge(t, 3.3), 3, 1.4, { y: 48.06 });
  P.point({ id: 'sign', name: 'The letters on the hill', local: 'ป้ายเมืองพัทยา', x, y: 48, z, r: 9, kind: 'view', about: 'From the slope of Pratumnak hill one looks over the pier and along the whole curve of the bay. After dark the letters go through all colours.' }); // prettier-ignore
}
