// Who bathes at the Emerald Pool: some swim slow rounds, some stand in the water up to the chest, some sit on the shelf with their feet in it. In shorts and
// shirts or bathing things, as it is asked for on the board. All rounds follow from the clock.
import { country, guests } from '../andaman-life.js';
import { POOL } from './ways.js';
const { sin, cos, PI } = Math;
const BARE = { hat: 0, gear: 0, foot: 'bare', wear: 0 };
// swimmers: middle and size of the round, seconds for one, where on it
const ROUNDS = [[3, 11, 6.5, 5, 150, 0], [-1, 14, 7, 5.5, 185, 0.35], [6, 14, 3.6, 5.5, 130, 0.6], [2, 7, 8.5, 4.4, -170, 0.15], [-3, 10, 4.5, 4, 120, 0.8]]; // prettier-ignore
export function bathers(P, y) {
  P.here?.(() => import('../beach/acts.js'));
  let on = [];
  const spot = ([x, z, a, b, T, f], t) => {
    const w = (t / T + f) * 2 * PI, s = Math.sign(T); // prettier-ignore
    return [x + a * sin(w), z + b * cos(w), (Math.atan2(a * cos(w) * s, -b * sin(w) * s) * 180) / PI];
  };
  guests(P, [0, 10], [7.6, 17.6], (folk, say) => {
    on = ROUNDS.map((R, i) => { const [x, z, a] = spot(R, 0); return [R, say({ id: 'emerald swimmer ' + i, ...country(P, x, -0.17, z, a), role: 'beach', act: 'swim', wear: BARE, mute: true })]; }); // prettier-ignore
    const put = (id, a, r, h, turn, act, more = {}) => { const [x, z] = POOL.at(a, r > 0 ? r : 0, r > 0 ? 1 : 1 + r); say({ id: 'emerald ' + id, ...country(P, x, h ?? y(x, z), z, (a * 180) / PI + turn), role: 'beach', act, wear: BARE, ...more }); }; // prettier-ignore
    // up to the chest, near the shelf on the western side
    put('wader 1', -1.45, -0.26, -1.1, 200, 'wade');
    put('wader 2', -1.32, -0.3, -1.16, 60, 'wade');
    put('wader 3', -0.5, -0.24, -1.0, 170, 'wade');
    put('wader 4', 0.5, -0.22, -1.05, 150, 'wade');
    put('wader 5', -2.5, -0.2, -0.8, 30, 'wade');
    // on the shelf
    put('sits 1', -1.75, 0.5, 0.1, 180, 'perch');
    put('sits 2', -1.66, 0.55, 0.1, 172, 'perch');
    put('sits 3', 0.2, 0.6, 0.1, 185, 'perch');
    put('sits 4', 1.7, 0.6, 0.1, 180, 'perch');
    put('stands 1', -1.15, 0.7, 0.14, 175, 'photo', { role: 'walker', star: 20 });
    put('stands 2', -2.1, 0.8, 0.14, 160, 'talk');
    put('stands 3', -2.2, 0.9, 0.14, 330, 'talk');
  }, (t) => { for (const [R, q] of on) { const [x, z, a] = spot(R, t), c = country(P, x, -0.17, z, a); q?.move?.(c.E, c.N, c.y, c.yaw); } }); // prettier-ignore
}
