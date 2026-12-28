// The player knocked over, frame by frame: the real js/play/walk.js under the real body, on the level and down a flight of stairs.
// node tools/dev/hero/downstairs.mjs [-v]: for every kind of fall how fast the head and the hips ever move from one picture to the next.
import * as walk from '../../../js/play/walk.js';
import * as solid from '../../../js/play/solid.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { MAN, WOMAN, rest } from '../../../js/play/hero/rig.js';
const X = 50000,
  Z = 52000,
  { cos, hypot, sin } = Math;
// twenty stairs, 16 cm high and 30 deep, that go down to the east from a landing
const block = (x, z, hl, hw, top) => [x, z, 0, hl, hw, 0, top];
solid.add('flight', {
  x: X,
  y: 0,
  z: Z,
  boxes: [
    ...block(-3, 0, 3, 2, 3.2),
    ...Array.from({ length: 20 }, (_, i) => block(0.15 + i * 0.3, 0, 0.15, 2, 3.2 - 0.16 * (i + 1))).flat(),
  ],
});
solid.load(X, Z, 90);
export const KINDS = ['back', 'roll', 'bonnet', 'sit', 'stumble'];
export function fall(kind, { body = MAN, dt = 1 / 60, stairs = true, v = 3.5, dice = 0.5, say } = {}) {
  walk.put(X + (stairs ? 1.35 : 20), Z, Math.PI / 2, stairs ? 2.4 : 0);
  const b = walk.body,
    m = new Mover(rest(body), { tall: body.tall ?? 1.72, fem: body.fem, seed: 3 }),
    G = (x, z, y) => solid.ground(x, z, y - 0.4, {}),
    out = { fast: 0, at: 0, joint: '', end: 0, modes: [], kinds: [] };
  let last = null;
  for (let t = -0.5; t < 9; t += dt) {
    if (t >= 0 && t < dt) walk.knock(v, 0, { kind, dice });
    walk.step(dt, { move: [0, 0] }, 0);
    const s = { mode: b.mode, vx: b.vx, vy: b.vy, vz: b.vz };
    if (b.act) ((s.act = b.act), (s.t = b.actTime));
    if (b.fall) s.fall = b.fall;
    m.step(dt, { x: b.x, y: b.y, z: b.z, yaw: b.yaw }, s, G);
    if (out.modes.at(-1) !== b.mode) out.modes.push(b.mode);
    if (b.mode === 'down' && b.fall && out.kinds.at(-1) !== b.fall.kind) out.kinds.push(b.fall.kind);
    const c = cos(Math.PI - b.yaw),
      s_ = sin(Math.PI - b.yaw), // prettier-ignore
      now = ['head', 'chest', 'hips'].map((n) => {
        const p = m.c.of(m.pose, n).p;
        return [b.x + (p[0] * c + p[2] * s_) * m.k, b.y + p[1] * m.k, b.z + (-p[0] * s_ + p[2] * c) * m.k];
      });
    if (last)
      now.forEach((p, i) => {
        const d = hypot(p[0] - last[i][0], p[1] - last[i][1], p[2] - last[i][2]) / dt;
        if (d > out.fast) ((out.fast = d), (out.at = t), (out.joint = ['head', 'chest', 'hips'][i]));
        if (say && d > say) console.log(`   ${t.toFixed(2)} ${['head', 'chest', 'hips'][i]} ${d.toFixed(1)} m/s, ${b.mode} ${b.time.toFixed(2)} act ${b.act} ${(b.actTime ?? 0).toFixed(2)} y ${b.y.toFixed(2)} head ${(now[0][1] - b.y).toFixed(2)}`); // prettier-ignore
      });
    last = now;
    if (b.mode === 'down') out.end = t;
  }
  out.high = last[0][1] - b.y;
  return out;
}
if (process.argv[1]?.endsWith('hero/downstairs.mjs'))
  for (const [who, body] of Object.entries({ he: MAN, she: WOMAN }))
    for (const stairs of [false, true])
      for (const kind of KINDS) {
        const o = fall(kind, { body, stairs, say: process.argv[2] === '-v' ? 7 : 0 });
        console.log(who.padEnd(4), stairs ? 'stairs' : 'level ', kind.padEnd(7), `${o.joint} ${o.fast.toFixed(1)} m/s at ${o.at.toFixed(2)}, up at ${o.end.toFixed(1)}, ${o.modes.join('>')}, ${o.kinds}, head ${o.high.toFixed(2)}`); // prettier-ignore
      }
