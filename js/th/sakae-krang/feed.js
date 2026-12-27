// Before a temple on a river nobody fishes, and the fish know it. At the hall afloat one buys a bag of pellets for ten baht and throws them a handful at a
// time: the big catfish come up from all sides and the water boils. In the page only (index.js fetches this file). In metres of the place.
import { play } from '../../play/index.js';
import { ACTS } from '../../play/hero/acts.js';
import { grip } from '../../play/hero/limbs.js';
import { ss } from '../../play/hero/maths.js';
import { purse } from '../../play/hud/save.js';
import { dice } from '../kit/ruins.js';
const { sin, cos, atan2, hypot, min, max, exp, PI } = Math;
const PRICE = 10, BAG = 4, THROW = 0.95; // prettier-ignore
// the left hand holds the bag before the belly; the right dips in, swings back and out
ACTS.scatter = {
  time: 1.9,
  do(m, p, t, T) {
    const w = ss(0, 0.3, t) * ss(T, T - 0.4, t), dip = ss(0.1, 0.45, t) * ss(0.75, 0.5, t), out = ss(0.62, THROW, t) * ss(1.75, 1.25, t); // prettier-ignore
    m.c.reach(p, 'L', [0.13, 1.02, 0.27], { pole: [0.8, -1, -0.3], palm: [-0.3, 1, 0], along: [-0.5, 0.1, 1], w });
    grip(p, 'L', 0.05, { oppose: 0.3, w });
    m.c.reach(p, 'R', [-0.16 + 0.24 * dip - 0.12 * out, 1.05 + 0.03 * dip + 0.28 * out, 0.2 + 0.08 * dip + 0.4 * out], { pole: [-0.9, -0.8, -0.3], palm: [0.2, out > 0.4 ? 0.7 : -0.6, 0.5], along: [0.1, 0.2, 1], w }); // prettier-ignore
    grip(p, 'R', out > 0.5 ? 0.01 : 0.12, { oppose: 0.2, w });
    m.face = [0, 0.3 * w];
    m.smile = 0.6 * w;
  },
};
/** fish, drops, food: [copies, how many]; stand, face: [x, z], where one stands and looks to; to: [x, z] the middle of the shoal, y: the water, deck: height one stands on */
export function begin(P, { fish, drops, food, stand, face, to, y }) {
  const r = dice(5),
    S = Array.from({ length: fish[1] }, (_, i) => ({ a: i * 2.4, R: 0.8 + 2.4 * r(), v: 0.25 + 0.3 * r(), size: 0.8 + 0.5 * r(), x: to[0], z: to[1], h: 0, q: r() * 9 })), // prettier-ignore
    D = Array.from({ length: drops[1] }, () => ({ t: 9 })),
    F = Array.from({ length: food[1] }, () => ({ t: 99 }));
  let bag = 0, fed = 0, spot = to, thrown = true, next = 0, last = 0, clock = 0; // prettier-ignore
  const yaw = () => {
    const [x, z] = P.toScene(...stand), [u, v] = P.toScene(...face); // prettier-ignore
    return atan2(u - x, -(v - z));
  };
  const toss = () => {
    const [X, Z] = P.toScene(...stand);
    play.walkTo(X, Z, yaw(), () => {
      thrown = false;
      play.act('scatter', ACTS.scatter.time);
    });
  };
  play.use('feed fish', (me, reach) => {
    if (P.state !== 'on' || P.hidden || play.mode !== 'foot' || play.body.act === 'scatter') return null;
    const [x, z] = P.toLocal(me.x, me.z), d = hypot(x - stand[0], z - stand[1]); // prettier-ignore
    if (d > max(reach, 2)) return null;
    return {
      id: 'feed-fish',
      say: bag ? { en: `Feed the fish (${bag} left)`, th: `ให้อาหารปลา (เหลือ ${bag})` } : { en: `Fish food, ${PRICE} baht`, th: `ซื้ออาหารปลา ${PRICE} บาท` }, // prettier-ignore
      d: d * 0.3,
      go() {
        if (!bag) {
          if (!purse.pay(PRICE, 'Fish food')) return play.tell('hint', { en: 'Not enough money', th: 'เงินไม่พอ' }, 4);
          bag = BAG;
        }
        toss();
      },
    };
  });
  return function tick(dt, eye, time) {
    clock += dt;
    if (!eye || hypot(eye.x - to[0], eye.z - to[1]) > 70) return;
    const q = min(dt, 0.1);
    if (!thrown && (play.body.act !== 'scatter' || play.body.actTime > THROW)) {
      thrown = true;
      if (play.body.act === 'scatter') {
        bag--;
        fed = 9;
        spot = [to[0] + (r() - 0.5) * 1.6, to[1] + (r() - 0.5) * 1.6];
        for (const f of F) Object.assign(f, { t: 0, l: 0.6 + 0.25 * r(), x: spot[0] + (r() - 0.5) * 1.8, z: spot[1] + (r() - 0.5) * 1.8, live: 1.5 + 6 * r() }); // prettier-ignore
        play.tell('fed', { id: 'sakae-krang', left: bag });
      }
    }
    fed = max(0, fed - q);
    const wild = min(1, fed / 2.5);
    S.forEach((s, i) => {
      // in peace they go round at their ease; at food each makes for a place of its own in the throng and never stays
      s.a += q * s.v * (1 + 1.5 * wild);
      const R = s.R * (1 - 0.62 * wild), gx = (wild ? spot[0] : to[0]) + R * sin(s.a) * 1.25, gz = (wild ? spot[1] : to[1]) + R * cos(s.a), k = 1 - exp(-q * (0.7 + 2.2 * wild)); // prettier-ignore
      const dx = (gx - s.x) * k, dz = (gz - s.z) * k, l = hypot(dx, dz); // prettier-ignore
      s.x += dx;
      s.z += dz;
      if (l > 1e-5) { const w = atan2(dx, dz) + 0.35 * wild * sin(clock * 11 + i), t = atan2(sin(w - s.h), cos(w - s.h)); s.h += t * (1 - exp(-q * 5)); } // prettier-ignore
      const up = -0.11 + 0.03 * sin(clock * 0.7 + s.q) + wild * (0.07 + 0.08 * max(0, sin(clock * 5.2 + s.q * 3)));
      fish[0].set(i, [s.x, y + up, s.z, (s.h * 180) / PI + 9 * sin(clock * (3 + 9 * wild) + i), s.size]);
      if (wild > 0.2 && r() < q * 2.2 * wild) for (let n = 0; n < 3; n++) Object.assign(D[next++ % D.length], { t: 0, x: s.x, z: s.z, u: (r() - 0.5) * 1.6, v: 1.1 + 1.3 * r(), w: (r() - 0.5) * 1.6 }); // prettier-ignore
    });
    if (wild > 0.3 && clock - last > 0.55 + 0.5 * r()) ((last = clock), play.tell('splash', 0.12));
    D.forEach((d, i) => {
      d.t += q;
      const h = d.t < 1 ? y + d.v * d.t - 4.9 * d.t * d.t : -99;
      drops[0].set(i, h > y - 0.03 ? [d.x + d.u * d.t, h, d.z + d.w * d.t, 0, 1] : [to[0], y - 30, to[1], 0, 0.01]);
    });
    F.forEach((f, i) => {
      f.t += q;
      const k = min(1, f.t / (f.l || 1)), on = f.t < f.live; // prettier-ignore
      food[0].set(i, on ? [stand[0] + (f.x - stand[0]) * k, y + 1.7 * (1 - k * k) + 0.4 * sin(PI * k) + 0.005, stand[1] + (f.z - stand[1]) * k, i * 40, 1] : [to[0], y - 30, to[1], 0, 0.01]); // prettier-ignore
    });
  };
}
