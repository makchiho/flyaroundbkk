// Who is there while it is open: the cook at the block, one at the steamers, one with the coffee sock, somebody with a tray, and the guests at the tables.
import { country, guests } from '../andaman-life.js';
import { any, CHAIRS } from './food.js';
import { TABLES, FLOOR } from './house.js';
const { sin, cos, PI } = Math;
/** is chair k of table i taken? The first table on the right is left to visitors, but for one chair */
export const taken = (i, k) => (i === 1 ? k === 3 : any(i * 5 + k, 7) <= 0.66);
export function life(P, HOURS, crew = {}) {
  guests(P, [0, -3], HOURS, (folk, say) => {
    const put = (id, x, z, turn, o) => say({ ...country(P, x, FLOOR, z, turn), id: `${P.id} ${id}`, ...o });
    crew.block = put('block', -2.2, -1.42, 0, { role: 'cook', act: 'chop' });
    put('steamers', 2.7, -1.42, 0, { role: 'cook', act: 'tray' });
    put('coffee', -2.9, -9.55, 0, { role: 'cook' });
    put('tray', 1.45, -6.2, 200, { role: 'market', act: 'tray' });
    // those who wait before the block, and somebody who chooses from the small dishes
    put('waits', -2.35, 0.62, 180, { role: 'walker' });
    put('chooses', 2.4, 0.62, 180, { role: 'market', act: 'point' });
  });
  // the tables empty one after the other in the last hour, the one by the street last
  TABLES.forEach(([x, z], i) =>
    guests(P, [0, -3], [HOURS[0] + 0.07 * ((i * 3) % 5), HOURS[1] - 0.08 - 0.13 * ((i * 4) % 7)], (folk, say) =>
      CHAIRS.forEach(([u, v, t], k) => {
        if (!taken(i, k)) return;
        const a = (t * PI) / 180, b = 0.03; // prettier-ignore
        say({ ...country(P, x + u + b * sin(a), FLOOR, z + v + b * cos(a), t), id: `${P.id} guest ${i} ${k}`, sit: 0.46, act: ['eat', 'drink', 'talk', 'eat', 'listen'][(i * 3 + k) % 5] }); // prettier-ignore
      }),
    ),
  );
}
