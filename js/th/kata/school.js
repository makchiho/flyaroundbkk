// The surf school on the open sand of Kata: four who learn on boards in the sand, a teacher who shows it, a rack of boards, a banner in the wind.
// In sight of whoever arrives; from eight until half past five, not in the rain.
import { country, guests } from '../andaman-life.js';
import { board } from './coast.js';
const { sin, cos, PI } = Math;
const HOURS = [8, 17.5];
const COATS = [0xf0b428, 0x2a8ab0, 0xe8604c, 0x3aa88a, 0xf4f0e6, 0xe88a3a, 0x7a5ab0, 0xd8402c];
/** x, z: the middle of the class; turn: which way it looks, to the sea */
export function school(P, x, z, turn) {
  const y = P.ground, a = (turn * PI) / 180, at = (u, v) => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)]; // prettier-ignore
  // u to their left, v towards the sea
  const CLASS = [[2.5, 0.1], [0.9, -0.2], [-0.8, 0.1], [-2.5, -0.1]], LEAD = [-0.2, 3.9]; // prettier-ignore
  let G = null, beat = null; // prettier-ignore
  P.here?.(() => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    import('../../engine.js').then((m) => (G = m.G));
    import('./lesson.js').then((m) => (beat = m.beat));
  });
  P.tick?.((dt, eye, time) => beat && (beat.t = time));
  const flat = (g, colour) => g.at(0, 0, -1.1, 180, 1, (g) => g.tilt(-90) && board(g, colour));
  P.part('surf school', { near: 90, close: 9 }, (g) => {
    CLASS.forEach(([u, v], i) => { const [X, Z] = at(u, v); g.at(X, y(X, Z) + 0.045, Z, turn, 1.1, (g) => flat(g, COATS[i])); }); // prettier-ignore
    { const [X, Z] = at(...LEAD); g.at(X, y(X, Z) + 0.045, Z, turn + 180, 1.15, (g) => flat(g, COATS[4])); } // prettier-ignore
    // the rack: two rails on trestles, the boards leaning in it
    const [X, Z] = at(-4.6, 0.9);
    g.at(X, y(X, Z), Z, turn + 145, 1, (g) => {
      g.ink('bamboo', 0xb89058, { age: 0.3 }).both((g) => g.beam([1.75, -0.2, 0.35], [1.75, 1.35, -0.2], 0.07).beam([1.75, -0.2, -0.65], [1.75, 1.35, -0.1], 0.07)); // prettier-ignore
      g.beam([-1.95, 1.2, -0.16], [1.95, 1.2, -0.16], 0.07).beam([-1.95, 0.32, 0.2], [1.95, 0.32, 0.2], 0.06);
      COATS.forEach((c, i) => g.at(-1.55 + i * 0.44, -0.04, 0.5, 6 * sin(i * 7), 0.95 + 0.06 * sin(i * 3), (g) => g.tilt(-15) && board(g, c))); // prettier-ignore
    });
    // the banner on its bent pole
    const [bx, bz] = at(3.6, 2.4);
    g.at(bx, y(bx, bz), bz, turn + 180, 1, (g) => {
      g.ink('steel', 0xe8e8e4).tube([[-0.42, -0.3, 0, 0.03], [-0.42, 2.6, 0, 0.022], [-0.3, 3.3, 0, 0.014], [0.1, 3.55, 0, 0.008]], 6); // prettier-ignore
      g.at(0, 0.75, 0, 0, 1, (g) => P.sign(g, ['SURF', 'สอน', 'โต้คลื่น', 'KATA'], 0.8, 2.6, { back: 0xf0b428, ink: 0x14486a, thick: 0.02 })); // prettier-ignore
      g.at(0, 0.75, -0.03, 180, 1, (g) => P.sign(g, ['SURF', 'สอน', 'โต้คลื่น', 'KATA'], 0.8, 2.6, { back: 0xf0b428, ink: 0x14486a, thick: 0.02 })); // prettier-ignore
    });
  });
  // In the rain they run to the thatch of the bar next door and wait there; when it is dry they come back to their boards
  // (its middle and its turn as coast() puts them; one stands between the stools)
  const BAR = [162.4, -104, -55.7], b = (BAR[2] * PI) / 180, roof = (u, v) => [BAR[0] + u * cos(b) + v * sin(b), BAR[1] - u * sin(b) + v * cos(b)]; // prettier-ignore
  const crew = [...CLASS, LEAD].map(([u, v], i) => ({ i, lead: i > 3, own: at(u, v), wet: roof(0.8 * (i - 2), 2.05), who: null, in: null })); // prettier-ignore
  let rain = false;
  const place = ([X, Z], t, up = 0.09) => country(P, X, y(X, Z) + up, Z, t);
  const stay = (q) => {
    const c = q.in ? place(q.wet, BAR[2] - 28 * (q.i - 2), 0.05) : place(q.own, q.lead ? turn + 180 : turn);
    q.who.move(c.E, c.N, c.y, c.yaw).act(q.in ? 'talk' : q.lead ? 'surf lead' : 'surf ' + (q.i + 1));
    if (q.who.person) q.who.person.under = q.in;
  };
  guests(
    P,
    [x, z],
    HOURS,
    (folk, say, keep) => {
      for (const q of crew) {
        q.in = rain;
        q.who = say({ id: 'kata class ' + q.i, ...place(q.in ? q.wet : q.own, turn), role: q.lead || q.i === 1 ? 'surfer' : 'beach', wear: { gear: 0, hat: 0 }, arrived: () => stay(q) }); // prettier-ignore
        stay(q);
      }
      keep({ remove: () => crew.forEach((q) => (q.who = null)) });
    },
    () => {
      rain = G?.uRain.value > (rain ? 0.05 : 0.12);
      for (const q of crew) {
        if (!q.who || q.in === rain) continue;
        q.in = rain;
        const to = place(rain ? q.wet : q.own, 0);
        if (q.who.person) ((q.who.person.under = false), (q.who.person.dry = false));
        q.who.act(null).move(...(({ E, N }) => [E, N, null])(place(rain ? q.own : q.wet, 0))).walk([[to.E, to.N]], rain ? 2.1 : 1.3); // prettier-ignore
      }
    },
  );
}
