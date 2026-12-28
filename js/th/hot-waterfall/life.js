// Who bathes in the hot basins: they sit on the ledge with the water to the waist, talk and look down to the river; some cool off there. In shirts and shorts
// or bathing things. Everybody has a place of their own by the clock: the same for all who look.
import { country, guests } from '../andaman-life.js';
import { SEAT, edgeOf } from '../emerald-pool/basins.js';
import { RIVER, TUBS, WIDE, off } from './ways.js';
const { sin, cos, PI } = Math;
const BARE = { hat: 0, gear: 0, foot: 'bare', wear: 0 };
// basin, where on its ledge (degrees from where it brims over)
// (js/th/folk pushes everybody off a wall behind them: free are the sides of a basin, not its back under the next one)
const SIT = [[16, 75], [16, 105], [17, 60], [17, 90], [17, 270], [18, 105], [12, 75], [12, 300], [13, 75], [13, 105], [11, 105], [11, 75], [9, 60], [9, 120], [8, 90], [4, 90], [5, 120], [0, 120], [1, 105]]; // prettier-ignore
export function bathers(P, y) {
  P.here?.(() => import('../beach/acts.js'));
  const sit = ([i, a], back = 0) => { const b = TUBS[i], w = (a * PI) / 180, r = edgeOf(b)(w > PI ? w - 2 * PI : w) - 0.68 - back, t = ((b.turn + a) * PI) / 180; return [b.x + sin(t) * r, b.y, b.z + cos(t) * r, b.turn + a + 180]; }; // prettier-ignore
  // a third of them stays until the forest is dark
  for (const late of [false, true])
    guests(P, [48, 18], [7.2, late ? 20 : 18], (folk, say) =>
      SIT.forEach((s, k) => {
        if ((k % 3 === 0) !== late) return;
        const [x, h, z, turn] = sit(s);
        say({ id: 'hot basin ' + k, ...country(P, x, h + SEAT + 0.02, z, turn), role: 'beach', act: 'perch', wear: BARE, dry: true, star: k < 5 ? 12 : 0 }); // prettier-ignore
      }),
    );
  P.here?.((P) => water(P, sit));
  guests(P, [48, 18], [7.2, 18], (folk, say) => {
    const put = (id, x, z, h, turn, act, more) => say({ id: 'hot ' + id, ...country(P, x, h ?? y(x, z), z, turn), role: 'beach', act, wear: BARE, dry: act === 'wade', ...more }); // prettier-ignore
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
/** rings round the visitor's legs, and now and then round one of those who sit there */
function water(P, sit) {
  if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
  const at = (x, y, z) => {
    for (const b of TUBS) {
      const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); // prettier-ignore
      if (d > b.r * 1.4 || y > b.y - 0.1 || y < b.y - 1) continue;
      const a = Math.atan2(dx, dz) - (b.turn * PI) / 180, room = edgeOf(b)(Math.atan2(sin(a), cos(a))) - 0.13 - d; // prettier-ignore
      if (room > 0) return { y: b.y, room };
    }
    const room = y < -0.08 && y > -1.6 ? WIDE - off(RIVER, x, z) : 0;
    return room > 0 ? { y: 0, room } : null;
  };
  Promise.all([import('./rings.js'), import('./touch.js')])
    .then(([m, t]) => {
      if (P.state === 'gone') return;
      const w = m.rings(P), mine = t.touch(P, w, at); // prettier-ignore
      let turn = -1;
      P.tick((dt, eye, time, h) => {
        w.step(dt);
        mine(dt);
        const n = Math.floor(time / 0.9);
        if (n === turn || h < 7.2 || h >= 20) return;
        turn = n;
        const k = (n * 7) % SIT.length, [x, y, z] = sit(SIT[k], 0.28); // prettier-ignore
        if ((h < 18 || k % 3 === 0) && Math.hypot(eye.x - x, eye.z - z) < 16) w.ring(x, y, z, 0.45, 0.8);
      });
    })
    .catch((e) => console.error('rings', P.id, e.message));
}
