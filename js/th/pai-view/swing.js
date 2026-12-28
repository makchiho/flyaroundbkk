// The swing over the valley, to sit down on: the seat of js/play/walk.js is asked where it is at every picture, so it may move. The plank swings by
// the clock whether somebody sits on it or not, and is the same for all who look at it. One gets off on the grass before it, not over the drop.
const { sin, cos, hypot, abs, PI } = Math;
/** ropes from x, y, z, l long to the top of the plank; P: the place, plank: what P.moves() gave; off: where one steps down, [x, z], and
 *  how high the ground is there */
export function swing(P, plank, { at: [x, y, z], l, off, floor, high = 0.45 }) {
  if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
  Promise.all([import('../../play/index.js'), import('../../play/walk.js')])
    .then(([{ play }, walk]) => {
      const name = 'swing of ' + P.id,
        lean = () => plank.o.rotation.x,
        here = () => P.toScene(x, z - l * sin(lean())),
        yaw = () => {
          const [a, b] = P.toScene(x, z),
            [u, v] = P.toScene(x, z + 1);
          return Math.atan2(u - a, b - v);
        },
        still = () => {}; // the frame of the scene has moved: worked out anew anyway
      const seat = {
        get x() { return here()[0]; }, set x(_) { still(); }, // prettier-ignore
        get z() { return here()[1]; }, set z(_) { still(); }, // prettier-ignore
        get y() { return P.y0 + y - l * cos(lean()) - high; },
        get yaw() { return yaw(); }, // prettier-ignore
        get out() { return [...P.toScene(...off), yaw() + PI, P.y0 + floor + 0.1]; }, // prettier-ignore
        high,
        of: P,
      }; // prettier-ignore
      play.use(name, (me) => {
        if (P.state === 'gone') return (play.use(name, null), null);
        if (P.state !== 'on' || P.hidden || play.mode !== 'foot') return null;
        const [u, v] = P.toLocal(me.x, me.z),
          d = hypot(u - x, v - z);
        if (d > 3 || abs(me.y - P.y0 - y + l) > 2.2) return null;
        const say = { en: 'Sit on the swing', th: 'นั่งชิงช้า' };
        return { id: 'sit', ...say, say, d: d / 3, go: () => walk.sit(seat) };
      });
    })
    .catch((e) => console.error('swing', e.message));
}
