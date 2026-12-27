// Who bathes in the hot basins: they sit on the ledge with the water to the waist, talk and look down to the river; some cool off there. In shirts and shorts
// or bathing things. Everybody has a place of their own by the clock: the same for all who look.
import { country, guests } from '../andaman-life.js';
import { SEAT, edgeOf } from '../emerald-pool/basins.js';
import { TUBS } from './ways.js';
const { sin, cos, PI } = Math;
const BARE = { hat: 0, gear: 0, foot: 'bare', wear: 0 };
// basin, where on its ledge (degrees from where it brims over)
// (js/th/folk pushes everybody off a wall behind them: free are the sides of a basin, not its back under the next one)
const SIT = [[16, 75], [16, 105], [17, 60], [17, 90], [17, 270], [18, 105], [12, 75], [12, 300], [13, 75], [13, 105], [11, 105], [11, 75], [9, 60], [9, 120], [8, 90], [4, 90], [5, 120], [0, 120], [1, 105]]; // prettier-ignore
export function bathers(P, y) {
  P.here?.(() => import('../beach/acts.js'));
  guests(P, [48, 18], [7.2, 18], (folk, say) => {
    SIT.forEach(([i, a], k) => {
      const b = TUBS[i], w = (a * PI) / 180, r = edgeOf(b)(w > PI ? w - 2 * PI : w) - 0.68, t = ((b.turn + a) * PI) / 180; // prettier-ignore
      say({ id: 'hot basin ' + k, ...country(P, b.x + sin(t) * r, b.y + SEAT + 0.02, b.z + cos(t) * r, b.turn + a + 180), role: 'beach', act: 'perch', wear: BARE, star: k < 5 ? 12 : 0 }); // prettier-ignore
    });
    const put = (id, x, z, h, turn, act, more) => say({ id: 'hot ' + id, ...country(P, x, h ?? y(x, z), z, turn), role: 'beach', act, wear: BARE, ...more }); // prettier-ignore
    // in the cool river
    put('wader 1', 33.8, 29.4, -1.1, 60, 'wade');
    put('wader 2', 35.4, 30.2, -1.12, 250, 'wade');
    put('wader 3', 52.5, 38.6, -1.05, 320, 'wade');
    // on the deck and at the towels
    put('deck 1', 28.2, 24, 0.8, 80, 'talk');
    put('deck 2', 29.1, 24.6, 0.8, 290, 'talk');
    put('towel', 30.2, 20.6, null, 200, 'stand');
    put('steps', 43.2, 8.6, null, 40, 'photo', { role: 'walker' });
  }); // prettier-ignore
}
