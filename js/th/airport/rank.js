// The rank before an airport, page side: cars that stand there are real ones (js/play/vehicles.js) and can be taken; whoever stands at the post of a
// bay is driven at once to where it says. Only for P.here(): it needs the page.
//   rank(P, { cars: [{ id: 'taxi', x, z, turn }], bays: [{ x, z, to: { th, en, E, N, yaw }, how: { th, en } }] })   x, z, turn: metres of the place
import { toScene } from '../../land/frame.js';
const RAD = Math.PI / 180;
export async function rank(P, { cars = [], bays = [] }) {
  const [{ play }, V, ride, { land }] = await Promise.all([
    import('../../play/index.js'),
    import('../../play/vehicles.js'),
    import('../transit/ride.js'),
    import('../../land/index.js'),
  ]);
  if (P.state === 'gone') return;
  const mine = `${P.id} rank`;
  // a car that somebody took is not there again until the place has been left and comes back
  const put = () => {
    for (const s of V.stands.filter((q) => q.rank === mine)) V.stands.splice(V.stands.indexOf(s), 1);
    cars.forEach((c, i) => {
      const [x, z] = P.toScene(c.x, c.z), [u, w] = P.toScene(c.x + Math.sin(c.turn * RAD), c.z + Math.cos(c.turn * RAD)); // prettier-ignore
      V.leave({ id: c.id, x, z, y: P.y0 + (c.y ?? 0), a: Math.atan2(-(w - z), u - x), look: { seed: (0.137 + i * 0.381) % 1 }, rank: mine }); // prettier-ignore
    });
  };
  let stands = false;
  const go = ({ E, N, yaw, th, en }) =>
    ride.doze(
      () => {
        const [x, z] = toScene(E, N);
        play.enter('foot', { x, z, yaw: yaw * RAD });
      },
      { en: `Later: ${en}`, th: `ต่อมา ${th}` },
      () => { const [x, z] = toScene(E, N); return land.ready(x, z); }, // prettier-ignore
    );
  play.use(mine, (me, reach) => {
    if (P.state !== 'on') return null;
    let best = null;
    for (const b of bays) {
      const [x, z] = P.toScene(b.x, b.z), d = Math.hypot(x - me.x, z - me.z); // prettier-ignore
      if (d < reach && Math.abs(me.y - P.y0) < 2 && (!best || d < best.d)) best = { d, b };
    }
    if (!best) return null;
    const { to, how } = best.b;
    return { id: 'rank', en: `${how.en} to ${to.en}`, th: `${how.th}ไป${to.th}`, d: best.d, go: () => go(to) };
  });
  const watch = setInterval(() => {
    if (P.state === 'gone') {
      clearInterval(watch);
      play.use(mine, null);
      for (const s of V.stands.filter((q) => q.rank === mine)) V.stands.splice(V.stands.indexOf(s), 1);
    } else if (!stands && P.state === 'on') ((stands = true), put());
  }, 700);
}
