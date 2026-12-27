// Rings and drops (rings.js) round the visitor's own body in still water. Only for the page, inside P.here():
//   const step = touch(P, water, at)   at(x, y, z) -> null or { y: height of the water, room: metres to its edge }, all in metres of the place; step(dt)
import { play } from '../../play/index.js';
import { toCountry } from '../../land/frame.js';
import { body } from '../../play/walk.js';
export function touch(P, water, at) {
  let was = null, x0 = 0, z0 = 0, rest = 0; // prettier-ignore
  const sound = (s, p) => import('../../play/horn.js').then((m) => m.splash(s, p)).catch(() => {});
  return (dt) => {
    const { me } = play, on = play.mode === 'foot'; // prettier-ignore
    const [x, z] = P.site.toPlace(...toCountry(me.x, me.z)), y = me.y - P.y0, w = on ? at(x, y, z) : null; // prettier-ignore
    if (!w) return void (was = null);
    const far = Math.max(0.35, Math.min(1.5, w.room + 0.1));
    if (!was) {
      // stepped in: the harder, the higher one came from
      const s = Math.min(1, 0.45 + Math.abs(me.vy || 0) * 0.14);
      (water.splash(x, w.y, z, s), water.ring(x, w.y, z, 1, far), sound(0.6 + s, [me.x, P.y0 + w.y, me.z]));
      [x0, z0, rest] = [x, z, 0];
    }
    was = w;
    rest += dt;
    const way = Math.hypot(x - x0, z - z0);
    if (way > 0.42 || rest > (body.mode === 'sit' ? 3.4 : 2.4)) {
      water.ring(x, w.y, z, way > 0.42 ? 0.9 : 0.4, far);
      if (way > 0.42 && body.speed > 2) water.splash(x, w.y, z, 0.25);
      [x0, z0, rest] = [x, z, 0];
    }
  };
}
