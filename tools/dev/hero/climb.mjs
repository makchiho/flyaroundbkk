// up on to a ledge of 1.5 m and one of 1 m, eight moments each, seen from the side: node climb.mjs -> shots/hero-climb.png
import { make } from '../../../js/play/hero/build.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { LEDGE, climbTime } from '../../../js/play/hero/modes.js';
import { view, sheet, SHOTS } from './ras.mjs';
import { posed } from './whole.mjs';

const A = make({ top: {}, legs: {}, feet: { kind: 'trainers' }, hair: { kind: 'short' } }, 0.5),
  V = [];
/** a block whose upper front edge is the ledge */
function block(y, z) {
  const P = [], N = [], C = [], I = [], bones = [], shares = []; // prettier-ignore
  const quad = (a, b, c, d, n) => {
    const o = P.length / 3;
    for (const q of [a, b, c, d])
      (P.push(...q), N.push(...n), C.push(0.5, 0.52, 0.55), bones.push(0, 0, 0, 0), shares.push(1, 0, 0, 0));
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  quad([-0.6, y - 3, z], [0.6, y - 3, z], [0.6, y, z], [-0.6, y, z], [0, 0, -1]);
  quad([-0.6, y, z], [0.6, y, z], [0.6, y, z + 1], [-0.6, y, z + 1], [0, 1, 0]);
  quad([-0.6, y - 3, z], [-0.6, y, z], [-0.6, y, z + 1], [-0.6, y - 3, z + 1], [-1, 0, 0]);
  quad([0.6, y - 3, z], [0.6, y, z], [0.6, y, z + 1], [0.6, y - 3, z + 1], [1, 0, 0]);
  return { P, N, C, I, two: true };
}
for (const high of [1.5, 1]) {
  const m = new Mover(A.rest, {}),
    T = climbTime(high);
  let next = 0.12;
  for (let t = 0; t <= T; t += 1 / 120) {
    const [ahead, up] = LEDGE(t, high);
    m.step(1 / 120, { x: 0, y: up, z: -ahead, yaw: 0 }, { mode: 'climb', t, high, ledge: [0, high, -0.35] });
    if (t / T < next || V.length % 8 === 7 && next < 0.9) continue; // prettier-ignore
    next += 0.12;
    V.push(view([posed(A, m.pose, [0, 0]), block(high - up, 0.35 - ahead)], { yaw: 1.35, pitch: 0.1, at: [0, 0.85, 0.15], size: 2.3, w: 240, h: 300 })); // prettier-ignore
  }
}
sheet(V, 8, SHOTS + 'hero-climb.png');
