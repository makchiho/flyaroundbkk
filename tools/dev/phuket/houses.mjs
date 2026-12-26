// the list of the old town's houses: where, how wide, how many storeys, what shop
import { houses } from '../../../js/th/phuket-old-town/index.js';
for (const h of houses())
  console.log(
    h.n,
    h.row,
    h.i,
    'part',
    Math.floor(h.i / 3) + 1,
    'x',
    h.x.toFixed(1),
    'z',
    h.z.toFixed(1),
    'w',
    h.w.toFixed(1),
    h.way,
    h.up,
    h.top,
    h.shop.front,
    h.shop.trade,
    h.shop.en,
  );
