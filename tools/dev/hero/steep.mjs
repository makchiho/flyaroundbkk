// node tools/dev/hero/steep.mjs : up and down steep stairs (20 cm on 22) at four speeds: how high a foot flies, how far the hips bob, how
// deep a sole cuts into a stair, how much the hips jerk
import { Mover } from '../../../js/play/hero/motion.js';
import { BONE, MAN, rest } from '../../../js/play/hero/rig.js';

const at = rest(MAN),
  dt = 1 / 60;
for (const eased of [0, 1])
  for (const up of [1, -1])
    for (const v of [1.4, 2.4, 3.4, 5]) {
      const m = new Mover(at, { tall: 1.72, fem: 0, seed: 7 }),
        ground = (x, z) => ({ y: Math.floor(-z / 0.22) * 0.2 * up, nx: 0, ny: 1, nz: 0 }),
        W = { x: 0, y: 0, z: 0, yaw: 0 };
      let high = 0,
        cut = 0,
        low = 9,
        top = 0,
        jerk = 0,
        was = 0;
      for (let t = 0; t < 5; t += dt) {
        W.z -= v * dt;
        const g = ground(W.x, W.z).y;
        W.y = eased ? W.y + (g - W.y) * (1 - Math.exp(-14 * dt)) : g; // the game lets the body glide over the steps
        m.step(dt, { ...W }, { mode: 'foot', vx: 0, vz: -v, vy: 0 }, ground);
        if (t < 1) {
          was = W.y + m.c.of(m.pose, 'hips').p[1] * m.k;
          continue;
        }
        const h = m.c.of(m.pose, 'hips').p[1],
          on = W.y + h * m.k;
        jerk = Math.max(jerk, Math.abs(on - was - (up * v * dt * 0.2) / 0.22));
        was = on;
        low = Math.min(low, h);
        top = Math.max(top, h);
        for (const s of ['L', 'R']) {
          const p = m.c.of(m.pose, 'foot' + s).p,
            y = p[1] - m.feet.high;
          high = Math.max(high, y);
          cut = Math.max(cut, (ground(0, W.z - p[2] * m.k).y - W.y) / m.k - y);
        }
      }
      console.log(eased ? 'glides' : 'steps ', up > 0 ? 'up  ' : 'down', v, 'm/s: foot', high.toFixed(2), 'm up, hips', low.toFixed(2), 'to', top.toFixed(2), 'm, cuts', (cut * 100).toFixed(0), 'cm in, off an even climb', (jerk * 100).toFixed(0), 'cm in one picture'); // prettier-ignore
    }
