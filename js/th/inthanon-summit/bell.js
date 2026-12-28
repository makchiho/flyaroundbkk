// A bell to ring before the small chedi: three hang in a frame under a little roof of shingles, and whoever stands before them can strike the one in the
// middle. That there are bells up here is guessed: such rows stand beside chedis all over the north, and each stroke is a wish shared with everybody who hears it.
import { bell } from '../kit/parts.js';
const { exp, sin, hypot, abs } = Math;
const TOP = 1.86; // where they hang
export function frame(g) {
  g.ink('teak', 0x5a3a26, { age: 0.45 });
  for (const s of [-1, 1]) g.box(s * 1.25, -0.3, 0, 0.14, 2.4, 0.14).box(s * 1.25, 0, 0, 0.12, 0.12, 0.8);
  g.box(0, TOP, 0, 3, 0.15, 0.15, { under: true });
  g.ink('shingle', 0x5a4a3c, { age: 0.6 });
  for (const s of [1, -1]) g.quad([s * -1.65, 2.02, s * 0.55], [s * 1.65, 2.02, s * 0.55], [s * 1.65, 2.42, 0], [s * -1.65, 2.42, 0]); // prettier-ignore
  if (g.fine) for (const s of [1, -1]) g.quad([s * 1.65, 2.0, s * 0.55], [s * -1.65, 2.0, s * 0.55], [s * -1.65, 2.4, 0], [s * 1.65, 2.4, 0], { E: false }); // prettier-ignore
  for (const x of [-0.78, 0.78]) g.at(x, TOP, 0, 0, 1, (g) => bell(g, 0.5));
  // the mallet that hangs beside the middle one
  g.ink('teak', 0x8a6238, { age: 0.3 }).tube([[0.42, TOP, 0.1, 0.006], [0.42, 1.3, 0.12, 0.006]], 4).tube([[0.42, 1.3, 0.12, 0.014], [0.42, 1.02, 0.12, 0.014]], g.sides(8, 4)).tube([[0.34, 1.02, 0.12, 0.035], [0.5, 1.02, 0.12, 0.035]], g.sides(10, 5)); // prettier-ignore
}
/** the frame's middle bell, at x, y, z with its front towards turn (degrees, 0: +z) */
export function ring(P, x, y, z, turn) {
  let at = -99, now = 0; // prettier-ignore
  const a = (turn * Math.PI) / 180;
  P.moves('bell', { at: [x, y + TOP, z], far: 120 }, (g) => g.turn(turn).push() && bell(g, 0.66), (m) => {
    const t = now - at;
    m.rotation.set(0, 0, 0);
    if (t < 0 || t > 12) return;
    const s = 0.16 * exp(-t / 3) * sin(t * 3.4);
    m.rotation.set(-s * Math.cos(a), 0, s * sin(a));
  }); // prettier-ignore
  P.tick((dt, eye, time) => (now = time));
  P.here(async (Q) => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    const [{ play }, sound] = await Promise.all([import('../../play/index.js'), import('../../mod/sound.js')]);
    if (Q.state === 'gone') return;
    const name = 'bell of ' + Q.id;
    play.use(name, (me, reach) => {
      if (Q.state === 'gone') return (play.use(name, null), null);
      if (Q.hidden || play.mode !== 'foot' || play.story?.run || now - at < 1.6) return null;
      const [u, v] = Q.toLocal(me.x, me.z), d = hypot(u - x - sin(a) * 0.9, v - z - Math.cos(a) * 0.9); // prettier-ignore
      if (d > Math.min(1.9, reach) || abs(me.y - Q.y0 - y) > 1.2) return null;
      return {
        id: 'bell',
        d,
        en: 'Ring the bell',
        th: 'ตีระฆัง',
        go() {
          at = now;
          const [X, Z] = Q.toScene(x, z);
          play.act('point', 0.8);
          sound.play('temple.bell', { x: X, y: Q.y0 + y + 1.6, z: Z, gain: 1.4, pitch: 1.25 });
        },
      };
    });
  });
}
