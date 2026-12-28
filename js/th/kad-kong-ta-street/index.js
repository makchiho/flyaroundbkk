// The walking street of Lampang: tables along both sides of the old market street, under its galleries. The line of the street and of those that meet it: the open
// map. Who sits where and sells what is made up.
import { CROSS, STREET } from '../kad-kong-ta/plan.js';
import { market } from '../walking-street/index.js';
export { place } from './place.js';
export function build(P) {
  market(P, {
    line: STREET.slice(1),
    half: 3.1,
    edge: 2.4,
    cross: CROSS.map(([x, w]) => [x, w]),
    sorts: ['ceramics', 'food', 'textiles', 'sweets', 'snacks', 'lanterns', 'ceramics', 'fruit', 'bags', 'food', 'wood', 'umbrellas', 'snacks', 'silver', 'trousers', 'sweets', 'flowers', 'ceramics', 'gifts'], // prettier-ignore
    rests: [[-100, 'music'], [-8, 'music'], [92, 'music']], // prettier-ignore
    keep: [[-46, -1, 2.5]], // where one waits for the carriage in the week
    seed: 63,
    hours: [17, 22],
  });
  P.point({ id: 'kad-kong-ta-street', name: 'Kad Kong Ta Walking Street', local: 'ถนนคนเดินกาดกองต้า', x: 60, z: 0, r: 7, kind: 'food', about: 'Bowls with a painted cockerel come from the kilns of this town. Buy one, have it filled three stalls further on.' }); // prettier-ignore
}
