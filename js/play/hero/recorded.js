// On foot with recorded movements: what somebody once walked, ran or stood is mixed by speed, and the feet are held to the ground. For the
// Mover (motion.js) it is one way of moving like the others, so gestures, looking round and the change to a seat or into water stay.
//   mover.clips = { idle: Clip, pace: Pace }   both of bones.js, speeds in lengths of the resting body
import {
  PI,
  abs,
  add,
  atan2,
  clamp,
  cos,
  ease,
  hypot,
  mad,
  max,
  min,
  mix,
  mul,
  qmul,
  sin,
  spin,
  ss,
  sub,
  turn,
  unit,
  wrap,
} from './maths.js';
import { BONE, SIDES } from './rig.js';
import { get, set, still } from './pose.js';
import { mixed } from './bones.js';
import { waiting } from './modes.js';
import { HEEL } from './gait.js';
import { grip, sided } from './limbs.js';

const Y = [0, 1, 0],
  UP = 0.018, // a sole this little above the ground carries
  FAR = 0.17, // a foot is never held farther than this from where the recording has it
  ASKEW = 0.6; // nor turned more against it

export function recorded(m, p, S, ground) {
  const { W, dt, clips, c, rest } = m,
    v = m.sp,
    crouch = clamp(S.crouch ?? 0),
    squat = ss(0.5, 1, crouch), // half way down is the stoop of someone who sneaks, all the way sits on the heels
    slow = clips.pace.clips[0].speed;
  waiting(m, S, dt, 1 - ss(0.1, 0.7, v));
  const R = (m.record ??= { go: 0, u: 0, way: 0, sunk: 0, L: { x: 0, z: 0, yaw: 0, y: 0 }, R: { x: 0, z: 0, yaw: 0, y: 0 } });
  R.go += (ss(0.08, slow * 0.55, v) - R.go) * ease(11, dt);
  // sideways the legs turn towards the way, backwards the walk runs backwards
  const to = v > 0.15 ? atan2(m.side, m.fwd) : 0,
    back = abs(to) > 1.75,
    want = back ? wrap(to + PI) : to;
  R.way += wrap(want - R.way) * ease(9, dt);
  const legs = clips.pace.step(dt, back ? -v : v),
    now = mixed(
      [
        [clips.idle.at(m.time / clips.idle.long), 1 - R.go],
        [legs, R.go],
      ],
      (R.now ??= still()),
    );
  p.q.set(now.q);
  p.at = now.at.slice();
  m.swing = R.go;
  const y = R.way * R.go,
    turned = spin(Y, y);
  if (abs(y) > 1e-3) {
    p.at = turn(turned, p.at);
    set(p, 'hips', qmul(turned, get(p, 'hips')));
    for (const n of ['spine1', 'spine2', 'chest']) set(p, n, qmul(spin(Y, -y / 3), get(p, n)));
  }
  // broad shoulders in a thick jacket: the arms hang closer than those of whoever was recorded
  if (clips.arms)
    for (const s of SIDES) set(p, 'arm' + s, qmul(spin([0, 0, 1], s === 'L' ? -clips.arms : clips.arms), get(p, 'arm' + s)));
  // recorded hands hang flat with the thumb ahead: at rest fingers curl and close, the little one most, and the thumb lies towards them; in a run looser fists
  const fist = ss(2.4, 4.5, v);
  for (const s of SIDES)
    grip(p, s, [0.34, 0.24, 0.31, 0.37, 0.42].map((q) => q + 0.22 * fist), { oppose: 1.1, spread: -0.8, w: 0.85 }); // prettier-ignore
  // where the recording has the feet, before the body leans or stoops
  const feet = {};
  for (const s of SIDES) feet[s] = { ankle: c.of(p, 'foot' + s), knee: c.of(p, 'shin' + s).p, hip: c.of(p, 'thigh' + s).p };
  // close to the ground there is no room for a step: the feet are hardly lifted, and flatter
  if (squat > 0)
    for (const s of SIDES) {
      const a = feet[s].ankle,
        [, , z] = turn(a.r, [0, 1, 0]);
      a.r = qmul(spin([1, 0, 0], -Math.asin(clamp(z, -1, 1)) * 0.75 * squat), a.r);
      a.p[1] = mix(a.p[1], rest[BONE['foot' + s]][1] + 0.3 * (a.p[1] - rest[BONE['foot' + s]][1]), squat);
    }
  // ---- the body gives: to its own starts and stops, to a landing, to a stoop ----
  p.at[1] += (m.base - W.y) / W.k - crouch * 0.3 - squat * (0.34 - 0.13 * R.go) - m.squash;
  p.at[2] -= 0.05 * crouch + squat * (0.13 + 0.17 * R.go) + 0.12 * m.squash;
  // (creeping like that the feet stay ahead of the hips: a knee has no room behind them)
  const lean = m.lean[0] * 0.6 + 0.5 * crouch + 0.3 * squat * R.go + m.squash * 1.6;
  set(p, 'hips', qmul(qmul(spin([1, 0, 0], lean * 0.4), spin([0, 0, 1], -m.lean[1] * 0.7)), get(p, 'hips')));
  for (const n of ['spine1', 'spine2']) set(p, n, qmul(spin([1, 0, 0], lean * 0.35), get(p, n)));
  // the arms forward, elbows outside the knees and the hands together before them
  if (squat > 0)
    for (const s of SIDES) {
      const q = s === 'L' ? squat : -squat;
      set(p, 'arm' + s, qmul(qmul(spin([0, 0, 1], 0.3 * q), spin([1, 0, 0], -0.95 * squat)), get(p, 'arm' + s)));
      set(p, 'fore' + s, qmul(qmul(spin(Y, -0.75 * q), spin([1, 0, 0], -0.75 * squat)), get(p, 'fore' + s)));
    }
  // ---- the feet ----
  const k = W.k,
    f = [sin(W.yaw), -cos(W.yaw)],
    l = [-cos(W.yaw), -sin(W.yaw)],
    out = (q) => [W.x + (l[0] * q[0] + f[0] * q[2]) * k, W.z + (l[1] * q[0] + f[1] * q[2]) * k],
    high = rest[BONE.footL][1];
  m.solid = {};
  // the body may have come up a whole step at once; the feet have not
  const rose = clamp((W.y - (R.y ?? W.y)) / k, -0.5, 0.5);
  R.y = W.y;
  let drop = 0;
  for (const s of SIDES) {
    const o = R[s],
      { ankle, knee } = feet[s],
      hip = c.of(p, 'thigh' + s).p,
      tip = sub(rest[BONE['toe' + s]], rest[BONE['foot' + s]]),
      under = { heel: [0, -high, HEEL], ball: [tip[0], -high, tip[2]] }, // the two ends of the sole, seen from the ankle
      heights = [under.heel, under.ball].map((q) => ankle.p[1] + turn(ankle.r, q)[1]),
      sole = o.heel < 0 ? 'heel' : o.heel > 0 || heights[0] >= heights[1] ? 'ball' : 'heel',
      low = min(...heights),
      ahead = turn(ankle.r, [0, 0, 1]),
      facing = atan2(ahead[0], ahead[2]) - W.yaw, // against the world
      // in a run a leg stretched out behind lets go: rather that than hips pulled down at every step of a run
      stretched = v > 2.6 && ankle.p[2] < hip[2] && hypot(...sub(ankle.p, hip)) > c.leg * 0.985,
      gone = (o.gone &&= low < UP + 0.004), // let go, and not been up since
      // a foot that still swings forwards low over the ground has not landed: planted now, it would be left behind at once
      there = out(add(ankle.p, turn(ankle.r, under[sole]))),
      glides =
        !o.on &&
        v > 0.5 &&
        dt &&
        o.seen?.sole === sole &&
        hypot(there[0] - o.seen.at[0], there[1] - o.seen.at[1]) > 0.45 * v * k * dt,
      carries = low < UP + (o.on ? 0.012 : 0) && !stretched && !gone && !glides,
      stood = o.on && carries;
    o.seen = { sole, at: there };
    if (stretched && o.on) o.gone = true;
    let bears = carries;
    if (bears && !o.on && dt) {
      const [x, z] = out(ankle.p);
      m.events.push(['step', x, W.y, z, s === 'L', clamp(v / 6)]);
    }
    if (o.hop > 0) o.hop = max(0, o.hop - dt / 0.26);
    const loose = !bears || o.hop > 0,
      fades = loose ? 1 - ease(o.hop > 0 ? 16 : 12, dt) : 1;
    o.yaw = (o.yaw - (stood ? wrap(facing - o.facing) : 0)) * fades;
    o.facing = facing;
    // the slope of the ground as the body sees it, felt only by a foot that stands on it
    const [gx, gz] = out(ankle.p),
      g = ground(gx + o.x, gz + o.z, W.y),
      n = g.ny > 0.6 ? [g.nx, g.ny, g.nz] : Y,
      part = 1 - ss(0.01, 0.12, low),
      up = Math.atan((n[0] * f[0] + n[2] * f[1]) / n[1]) * part,
      over = Math.atan((n[0] * l[0] + n[2] * l[1]) / n[1]) * part,
      q0 = qmul(qmul(spin([1, 0, 0], up), spin([0, 0, 1], -over)), qmul(spin(Y, o.yaw), ankle.r)),
      ends = { heel: turn(q0, under.heel), ball: turn(q0, under.ball) };
    // what touches the ground stays where it touched it, though the foot rolls and the body goes on
    const at0 = out(add(ankle.p, ends[sole]));
    if (stood && !loose) ((o.x = o.touch[sole][0] - at0[0]), (o.z = o.touch[sole][1] - at0[1]));
    else ((o.x *= fades), (o.z *= fades));
    const far = hypot(o.x, o.z) / k;
    // the body has turned or been pushed too far away from this foot: it takes a small step, the other one waits
    if (bears && !(o.hop > 0) && (far > FAR || abs(o.yaw) > ASKEW) && !(R[s === 'L' ? 'R' : 'L'].hop > 0)) o.hop = 1;
    if (far > FAR * 1.6) ((o.x *= (FAR * 1.6) / far), (o.z *= (FAR * 1.6) / far));
    // back into the body's own space
    const at = [ankle.p[0] + (o.x * l[0] + o.z * l[1]) / k, ankle.p[1], ankle.p[2] + (o.x * f[0] + o.z * f[1]) / k];
    // the ground under it: at once when it carries, before that it comes nearer, and never through it
    const level = clamp((g.y - W.y) / k, -0.5, 0.5);
    o.y -= rose;
    o.y += (level - o.y) * ease(bears ? 30 : 12, dt || 1);
    at[1] += max(o.y, level - max(0, low)) - min(0, low) + 0.05 * sin(PI * (o.hop ?? 0));
    const reach = c.leg * 0.998,
      short = () => hip[1] - at[1] - Math.sqrt(max(reach * reach - hypot(at[0] - hip[0], at[2] - hip[2]) ** 2, 0.04));
    // a leg that gets too long behind the body lifts its heel, over the ball of the foot; if that is not enough the foot lets go
    let q = q0,
      heel = 0;
    // one that reaches too far ahead lifts its toes, over the heel
    if (bears) {
      const behind = at[2] < hip[2] + 0.12,
        end = behind ? 'ball' : 'heel',
        point = add(at, ends[end]);
      while (short() > 0 && abs(heel) < (behind ? 0.7 : 0.4)) {
        heel += behind ? 0.03 : -0.02;
        q = qmul(q0, spin([1, 0, 0], heel));
        at.splice(0, 3, ...sub(point, turn(q, under[end])));
      }
      if (heel > 0) set(p, 'toe' + s, qmul(get(p, 'toe' + s), spin([1, 0, 0], -heel)));
    }
    // once gone it does not carry again before it has been up
    if (bears && short() > (heel > 0.7 ? 0.004 : 0.03) && !loose) ((bears = false), (o.gone = true));
    Object.assign(o, { on: bears, sole, heel, touch: { heel: out(add(at, turn(q, under.heel))), ball: out(add(at, turn(q, under.ball))) } }); // prettier-ignore
    if (bears) drop = max(drop, short());
    // the knee points where the recording has it; a straight leg has no such direction, then it is the foot's
    const pole = mad(mul(sub(knee, mul(add(feet[s].hip, ankle.p), 0.5)), 6), turn(q, [0, 0, 1]), 0.4);
    // on the heels: up in front, between the arms
    const knees = unit([s === 'L' ? 0.16 : -0.16, 0.8, 0.55]);
    m.solid[s] = { p: at, q, pole: sided(s, squat > 0 ? add(mul(unit(pole), 1 - squat), mul(knees, squat)) : pole) };
  }
  // one leg too short: the hips come down to it, softly
  R.sunk += (drop - R.sunk) * ease(18, dt);
  p.at[1] -= clamp(R.sunk, 0, 0.4);
  m.level = 0.93 * mix(0.5, 1, R.go);
}
