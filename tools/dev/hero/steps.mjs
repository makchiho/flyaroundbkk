// How the player's feet stand while one plays: the real walking of js/play/walk.js under the real body, through starts, stops, corners and
// turns on the spot. node tools/dev/hero/steps.mjs [-v]: for each of them how far a standing foot slides, how fast a joint moves against the
// body from one picture to the next, and when.
import * as walk from '../../../js/play/walk.js';
import * as solid from '../../../js/play/solid.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { BONE, MAN, WOMAN, rest } from '../../../js/play/hero/rig.js';
import { turn, wrap } from '../../../js/play/hero/maths.js';
import { HEEL, OUT, TOE } from '../../../js/play/hero/gait.js';

const { hypot, sin, cos, max, min, PI } = Math,
  X = 50000,
  Z = 50000;
solid.add('stage', { x: X, y: 0, z: Z, boxes: [[900, 900, 0, 1, 1, 0, 1]].flat() });
solid.load(X, Z, 90);
const jog = { move: [0, 1] },
  walks = { move: [0, 0.4] },
  runs = { move: [0, 1], run: true },
  rest_ = { move: [0, 0] };
// seconds -> [what is pressed, where the camera looks]
export const WAYS = {
  'walk, stop': (t) => [t < 2.5 ? walks : rest_, 0],
  'jog, stop': (t) => [t < 2.5 ? jog : rest_, 0],
  'run, stop': (t) => [t < 3 ? runs : rest_, 0],
  'jog, run, jog, walk': (t) => [t < 2 ? jog : t < 4 ? runs : t < 6 ? jog : walks, 0],
  'jog, about turn': (t) => [t < 2.5 ? jog : t < 5 ? { move: [0, -1] } : rest_, 0],
  'run, about turn': (t) => [t < 3 ? runs : t < 5.5 ? { move: [0, -1], run: true } : rest_, 0],
  'jog, a corner': (t) => [t < 2.5 ? jog : t < 5 ? { move: [1, 0] } : rest_, 0],
  'jog in a circle': (t) => [jog, t * 1.6],
  'walk in a circle': (t) => [walks, t * 1.4],
  'a tap backwards': (t) => [t > 1 && t < 1.12 ? { move: [0, -1] } : rest_, 0],
  'a tap to the side': (t) => [t > 1 && t < 1.12 ? { move: [1, 0] } : rest_, 0],
  'taps to and fro': (t) => [t > 1 && t < 4 ? { move: [Math.floor(t * 4) % 2 ? 1 : -1, 0] } : rest_, 0],
};
// as in tools/test/hero.mjs: how far the part of a standing foot that carries it is from where it was set down
function slip(m, W, side) {
  const f = m.feet[side];
  if (f.air || m.free || m.solid || !f.reached) return 0;
  const p = m.c.of(m.pose, 'foot' + side),
    pivot = f.reached.pitch > 0 ? TOE : HEEL,
    o = turn(p.r, [f.m * sin(OUT) * pivot, -m.feet.high, cos(OUT) * pivot]),
    b = [p.p[0] + o[0], p.p[2] + o[2]],
    c = cos(PI - W.yaw),
    s = sin(PI - W.yaw);
  return hypot(
    W.x + (b[0] * c + b[1] * s) * m.k - f.x - sin(f.yaw) * pivot * m.k,
    W.z + (-b[0] * s + b[1] * c) * m.k - f.z + cos(f.yaw) * pivot * m.k,
  );
}
export function play(way, { body = MAN, dt = 1 / 60, secs = 8 } = {}) {
  const R = rest(body),
    m = new Mover(R, { tall: body.tall ?? 1.72, fem: body.fem, seed: 7 }),
    out = { slip: 0, slipAt: 0, fast: 0, fastAt: 0, joint: '', total: 0 };
  walk.put(X, Z, 0, 0);
  const b = walk.body;
  let last = null;
  for (let t = 0; t < secs; t += dt) {
    const [i, yaw] = way(t);
    walk.step(dt, i, yaw);
    m.step(dt, { x: b.x, y: b.y, z: b.z, yaw: b.yaw }, { mode: b.mode, vx: b.vx, vy: b.vy, vz: b.vz });
    const at = (n) => m.c.of(m.pose, n).p;
    for (const q of ['L', 'R']) {
      const d = slip(m, { x: b.x, z: b.z, yaw: b.yaw }, q);
      if (t > 0.3 && d > out.slip) ((out.slip = d), (out.slipAt = t), (out.side = q));
      if (t > 0.3) out.total += d * dt;
      if (process.argv[2] === '-v' && d > 0.004) console.log(`   ${t.toFixed(2)} ${q} ${(d * 100).toFixed(1)} cm, go ${m.feet.go} speed ${b.speed.toFixed(1)} foot turned ${wrap(b.yaw - m.feet[q].yaw).toFixed(2)} pitch ${m.feet[q].pitch.toFixed(2)}/${m.feet[q].reached.pitch.toFixed(2)} away ${hypot(m.feet[q].x - b.x, m.feet[q].z - b.z).toFixed(2)}`); // prettier-ignore
    }
    const now = Object.keys(BONE)
      .slice(0, 24)
      .map((n) => at(n).slice());
    if (last && t > 0.3)
      now.forEach((q, k) => {
        const v = hypot(q[0] - last[k][0], q[1] - last[k][1], q[2] - last[k][2]) / dt;
        if (v > out.fast) ((out.fast = v), (out.fastAt = t), (out.joint = Object.keys(BONE)[k]));
      });
    last = now;
  }
  return out;
}
if (process.argv[1]?.endsWith('hero/steps.mjs'))
  for (const [who, body] of [
    ['he', MAN],
    ['she', WOMAN],
  ])
    // prettier-ignore
    for (const [n, way] of Object.entries(WAYS)) {
      const o = play(way, { body });
      console.log(who.padEnd(4), n.padEnd(22), `slides ${(o.slip * 100).toFixed(1).padStart(5)} cm at ${o.slipAt.toFixed(2)} (${o.side}), in all ${(o.total * 100).toFixed(0).padStart(4)}; ${o.joint} ${o.fast.toFixed(1)} m/s at ${o.fastAt.toFixed(2)}`); // prettier-ignore
    }
