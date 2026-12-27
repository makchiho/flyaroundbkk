// The walking street of Chiang Khan: tables along both sides before the old houses. The line of the street and its lanes: the open map.
// Who sits where and sells what is made up.
import { market } from '../walking-street/index.js';
import { KINDS } from '../chiang-khan/house.js';
import { lay, placer, ruler, SOIS, STREET } from '../chiang-khan/plan.js';
export { place } from './place.js';
export function build(P) {
  const R = ruler(STREET), here = placer(P, R), { lots } = lay(here); // prettier-ignore
  // no table before a café or the hall of a guest house, nor before some of the shops
  const keep = lots
    .filter(({ k, i }) => ['cafe', 'lobby'].includes(KINDS[k].below) || (KINDS[k].below === 'shop' && i % 2))
    .map(({ s, side, w }) => [R.at(s)[0], side, w * 0.32]);
  market(P, {
    line: STREET.slice(1, 12),
    half: 3.6,
    edge: 2.95,
    cross: SOIS.map(([x]) => [x, 2.6]),
    sorts: [
      'textiles',
      'food',
      'gifts',
      'sweets',
      'bags',
      'snacks',
      'textiles',
      'fruit',
      'wood',
      'food',
      'trousers',
      'paintings',
      'sweets',
      'gifts',
      'snacks',
      'lanterns',
      'ceramics',
    ],
    rests: [[-190, 'music'], [-20, 'music'], [146, 'music'], [235, 'music']], // prettier-ignore
    keep,
    bare: true,
    seed: 41,
    hours: [17, 22],
  });
  P.point({ id: 'chiang-khan-street', name: 'Chiang Khan Walking Street', local: 'ถนนคนเดินเชียงคาน', x: 40, z: 4, r: 7, kind: 'food', about: { en: 'Grilled over charcoal, folded in banana leaf, eaten while walking.', th: 'ย่างบนเตาถ่าน ห่อใบตอง เดินไปกินไป' } }); // prettier-ignore
}
