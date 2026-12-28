// A place on the rope for the player: whoever takes it goes along with the wagon until they walk off. In the page only.
import { play } from '../../play/index.js';
import * as walk from '../../play/walk.js';
import { clock } from '../../play/online/clock.js';
import { between, lane, set } from './road.js';
const { hypot, atan2, max, min } = Math;
// with the evening chosen at the temple's board (js/th/lanna/evening.js) the first wagon is just coming up to the gate
const start = (now) => set(clock.time(), now?.id === 'ubon' ? 34 : null);
play.on('evening', start);
start(play.evening?.now?.());
export function tug(P, [ahead, side]) {
  let held = null, spots = [], since = 0, gone = 0; // prettier-ignore
  const let_ = () => {
    if (!held) return;
    held = null;
    walk.manner.lug = false;
  };
  play.use('candle rope', (me, reach) => {
    if (held) return { id: 'rope', say: { en: 'Let go of the rope', th: 'ปล่อยเชือก' }, d: 0, go: let_ };
    if (P.state !== 'on' || play.mode !== 'foot' || play.story?.run) return null;
    const [x, z] = P.toLocal(me.x, me.z);
    let best = null;
    for (const [i, s] of spots.entries()) {
      const [u, v] = lane(s, side), d = hypot(u - x, v - z); // prettier-ignore
      if (d < max(1.8, reach) && (!best || d < best.d)) best = { i, d };
    }
    if (!best || walk.manner.lug) return null;
    const go = () => ((held = { i: best.i }), (since = gone = 0), (walk.manner.lug = true));
    return { id: 'rope', say: { en: 'Take the rope', th: 'ช่วยดึงเชือก' }, d: best.d, go };
  });
  // whoever stands in the way of a wagon is moved out of it, gently, to the nearer side
  function aside(dt, at, n) {
    const b = walk.body;
    if (play.mode !== 'foot' || b.mode !== 'foot') return;
    const [x, z] = P.toLocal(b.x, b.z);
    for (let i = 0; i < n; i++) {
      const [u, v, t] = between(at(i) - 3.2, at(i) + 3.2), a = (t * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); // prettier-ignore
      const l = (x - u) * s + (z - v) * c,
        d = (x - u) * c - (z - v) * s; // along the wagon, across it // prettier-ignore
      if (Math.abs(l) > 5.5 || Math.abs(d) > 1.95) continue;
      const go = (d < 0 ? -1 : 1) * min(1.95 - Math.abs(d), 2.4 * dt), [x1, z1] = P.toScene(x + c * go, z - s * go); // prettier-ignore
      ((b.x = x1), (b.z = z1));
      return;
    }
  }
  return {
    let: let_,
    step(dt, at, n, pace) {
      spots = Array.from({ length: n }, (_, i) => at(i) + ahead);
      if (!held) return void aside(dt, at, n);
      const b = walk.body, i = play.input; // prettier-ignore
      since += dt;
      if (play.mode !== 'foot' || b.mode !== 'foot' || i.jump || (since > 0.6 && hypot(...i.move) > 0.3)) return void let_();
      const s = spots[held.i], [x, z] = P.toScene(...lane(s, side)), [x1, z1] = P.toScene(...lane(s + 1, side)); // prettier-ignore
      // the first steps to the rope at a walk, then with it
      let d = hypot(x - b.x, z - b.z);
      // the clock runs on while the page stands still (another tab, a long frame): whoever was at the rope is still at it
      if (d > 4 && held.x !== undefined && hypot(held.x - b.x, held.z - b.z) < 1) [b.x, b.z, d] = [x, z, 0];
      if (d > 4) return void let_();
      const k = d > 0.05 ? min(1, (1.4 * dt) / d) : 1;
      b.x += (x - b.x) * k;
      b.z += (z - b.z) * k;
      if (d < 0.5) [held.x, held.z] = [x, z];
      const yaw = atan2(x1 - x, -(z1 - z)), w = atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)); // prettier-ignore
      b.yaw += w * min(1, dt * 5);
      b.speed = d > 0.3 ? 1.2 : pace;
      gone += pace * dt;
      if (gone > 40 && !held.told) {
        held.told = true;
        play.tell('hint', { en: 'Forty metres. The wax weighs tons, and nobody here has let go yet.', th: 'สี่สิบเมตรแล้ว เทียนหนักหลายตัน แต่ยังไม่มีใครปล่อยเชือกเลย' }, 7); // prettier-ignore
      }
    },
  };
}
