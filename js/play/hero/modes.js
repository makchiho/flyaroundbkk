// What the whole body does: on foot, in the air, in the water, climbing, sitting, lying. Each fills the pose and says how the legs go on.
import {
  PI,
  TAU,
  abs,
  atan2,
  clamp,
  cos,
  dist,
  ease,
  hypot,
  max,
  min,
  mix,
  qmul,
  sin,
  slerp,
  spin,
  ss,
  mad,
  unit,
} from './maths.js';
import { SIDES, BONE } from './rig.js';
import { set, get } from './pose.js';
import { clasp, clasped, grip } from './limbs.js';
import { lie } from './acts.js';

const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  euler = (x, y, z) => qmul(spin(Y, y), qmul(spin(X, x), spin(Z, z)));
const ARM = ['clav', 'arm', 'armT', 'fore', 'foreT', 'hand'];
const AT = [0.5, 0.5, 0.5]; // a shoulder or an elbow, written anew each time it is asked for
export { euler, X, Y, Z };
/** the bend of the back spread over its three joints */
export const back = (p, x, y, z, w = [0.3, 0.34, 0.36]) =>
  ['spine1', 'spine2', 'chest'].forEach((n, i) => set(p, n, euler(x * w[i], y * w[i], z * w[i])));

// what one does with the hands while nothing happens takes so long
const LASTS = { wipe: 2.4, stretch: 3, phone: 6, scratch: 2.6, neck: 3.4, hip: 7, clasp: 8 };
/** what somebody does who stands about; calm: 1 standing, 0 on the move */
export function waiting(m, S, dt, calm) {
  const { idle } = m;
  // the weight goes from one leg to the other now and then
  if (calm > 0.99 && !S.act) {
    idle.t += dt;
    if ((idle.next -= dt) < 0) {
      idle.want = m.rnd() < 0.2 ? 0 : -Math.sign(idle.want || 1) * (0.55 + 0.45 * m.rnd());
      idle.next = 3.5 + m.rnd() * 6;
    }
    if (S.holy && /hip|stretch/.test(idle.act)) idle.act = null;
    if (S.still) ((idle.act = null), (idle.wait = max(idle.wait, 4)));
    else if ((idle.wait -= dt) < 0) {
      const list = (S.hot ?? 0) > 0.5 ? ['wipe', 'wipe', 'wipe', 'phone'] : ['scratch', 'phone', 'phone', 'neck'];
      list.push('hip', 'hip');
      // arms wide apart and up: only who has stood about for long does that, not who has just stopped or got up from a fall
      if (idle.t > 45) list.push('stretch');
      // on the ground of a temple nobody stretches or stands with a hand on the hip
      if (S.holy) list.splice(0, 9, 'phone', 'scratch');
      // both hands go behind the back where nothing hangs there
      if (!m.kit || m.kit.back === 'none') list.push('clasp', 'clasp');
      idle.act = list[(m.rnd() * list.length) | 0];
      idle.wait = LASTS[idle.act] + 5 + m.rnd() * 9;
    }
  } else if (calm < 0.99) {
    idle.t = 0;
    idle.act = null;
    idle.wait = 5 + m.rnd() * 6;
  }
}
const foot = (m, p, S, ground) => {
  const { W, dt, feet, idle, c } = m,
    sp = m.sp,
    crouch = clamp(S.crouch ?? 0),
    calm = 1 - ss(0.1, 0.7, sp); // standing about
  waiting(m, S, dt, calm);
  idle.side += (idle.want * calm - idle.side) * ease(2.6, dt);
  const sd = idle.side,
    w = feet.wide,
    stance = {
      L: [w * (1 + crouch * 0.4), 0.012 + 0.03 * max(0, -sd), 0.15 + 0.16 * max(0, -sd)],
      R: [w * (1 + crouch * 0.4), -0.014 + 0.03 * max(0, sd), 0.15 + 0.16 * max(0, sd)],
    };
  feet.step(dt, W, m.v[0], m.v[2], m.spinning, ground, stance);
  for (const q of feet.heard) m.events.push(['step', ...q]);
  // ---- moving: everything swings with the feet ----
  const go = feet.go ? ss(0.05, 0.8, feet.speed) : 0,
    v = feet.speed,
    run = ss(1.9, 3.3, v),
    fast = ss(3.2, 6.4, v),
    a = TAU * feet.phase, // 0: the left heel lands
    along = feet.along ?? 1,
    t = m.time,
    breath = sin(t * mix(1.5, 3.4, max(run, m.puff ?? 0))),
    sway = 0.02 * go * mix(1, 0.4, run);
  m.puff = clamp((m.puff ?? 0) + dt * (fast * 0.12 - 0.05));
  m.swing = (m.swing ?? 0) + (go - (m.swing ?? 0)) * ease(9, dt);
  const g = m.swing,
    mid = feet.duty ? feet.duty / 2 : 0.3,
    bob = cos(2 * (a - TAU * mid)) * mix(0.014, -0.034, ss(1.7, 2.7, v)) * g * mix(1, 0.8, fast);
  p.at[0] = sd * 0.046 * (1 - g) + sway * cos(a - TAU * mid);
  p.at[1] =
    (m.base - W.y) / W.k -
    0.011 -
    0.008 * abs(sd) * (1 - g) +
    bob -
    0.012 * g -
    0.03 * run -
    0.02 * fast -
    crouch * 0.3 -
    m.squash +
    0.0015 * breath;
  p.at[2] = 0.012 * g + 0.03 * run - 0.05 * crouch - 0.12 * m.squash;
  const lean = (mix(0.035, 0.12, run) + 0.13 * fast) * g * along + m.lean[0] + 0.5 * crouch + m.squash * 1.6,
    list = 0.055 * cos(a - TAU * mid) * g * mix(1, 0.7, run) + 0.08 * sd * (1 - g),
    tw = mix(0.085, 0.13, run) * (1 + 0.5 * fast) * g * cos(a) * along,
    side = m.lean[1],
    strafe = clamp(m.side / max(sp, 0.6), -1, 1) * go * 0.42 * Math.sign(m.fwd + 0.3 || 1);
  // hips: leaning (all of the body from the ankles), dropping on the side of the free leg, turning with the stride
  set(p, 'hips', qmul(euler(lean * 0.45, 0, -side), euler(0, -tw + strafe + 0.05 * sd * (1 - g), list)));
  p.at[2] += lean * 0.1;
  p.at[0] += sin(side) * 0.9;
  p.at[1] -= (1 - cos(side)) * 0.9;
  back(
    p,
    lean * 0.55 - 0.02 + 0.012 * breath * (1 - g),
    tw * 2.1 - strafe * 0.9 - 0.07 * sd * (1 - g),
    -list * 1.25 - side * 0.1 - 0.02 * sd * (1 - g),
  );
  // ---- arms: against the legs, from the shoulder, the forearm a little late ----
  const A = mix(0.33, 0.62, run) + 0.38 * fast,
    amp = A * g * mix(0.25, 1, ss(0.2, 1.3, v)),
    shrug = 0.03 * breath * (1 - 0.6 * g) + 0.06 * run;
  // what is left over when the body starts, stops or lands
  const lag = m.soft;
  lag.armV += (-(m.lean[0] * 1.4) - lag.arm) * 60 * dt - lag.armV * 7 * dt;
  lag.arm += lag.armV * dt;
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      b = cos(a - 0.14) * q, // 1: this side's leg is ahead, the arm behind
      late = cos(a - 0.62) * q,
      bag = m.load === s ? 1 - 0.5 * run : 0, // the arm on the side of a shoulder bag hangs outside it and swings little
      idleSwing = 0.02 * sin(t * 1.1 + q);
    m.c.arm(p, s, {
      flex: 0.02 - 0.05 * g * (1 - run) - lean * 0.7 - amp * b * (1 - 0.55 * bag) + 0.10 * run + lag.arm + idleSwing + 0.35 * crouch + 0.02 * q * sd,
      out: mix(0.135, 0.128, g) + 0.06 * run + abs(m.squash) * 1.2 + max(0, q * side) * 0.5 + 0.2 * bag,
      roll: 0.04 + 0.34 * run,
      elbow: 0.27 + 0.03 * (1 - g) + g * (0.02 + 0.13 * (1 - late) * (1 - run)) + run * (1.18 - 0.28 * late) + 0.12 * fast + 0.5 * crouch + m.squash,
      twist: mix(0.62, 0.45, run),
      hand: [0.06 - 0.07 * late * g * (1 - run), 0],
    }); // prettier-ignore
    set(p, 'clav' + s, euler(0, (s === 'L' ? 1 : -1) * 0.1 * amp * b, (s === 'L' ? 1 : -1) * shrug));
    grip(p, s, [0.3 + 0.28 * run, 0.17 + 0.47 * run, 0.22 + 0.46 * run, 0.27 + 0.44 * run, 0.32 + 0.4 * run], {
      oppose: 1.1,
      spread: -0.75,
    });
  }
  m.level = 0.93;
};

/** ankles in the body's space for legs that are not standing: up, ahead and apart from where they rest, and how the foot points */
const hold = (m, p, s, { up = 0, ahead = 0, apart = 0, point = 0, pole }) => {
  const r = m.rest[BONE['footL']],
    q = s === 'L' ? 1 : -1;
  m.c.step(p, s, [(r[0] - 0.02 + apart) * q + p.at[0], r[1] + up, r[2] + ahead], {
    pole: pole ?? [0.15, 0, 1],
    foot: spin(X, point),
  });
};

const air = (m, p) => {
  // leaving the ground stretched, knees up at the top, legs reaching down for the landing
  const vy = m.v[1],
    rise = ss(0.3, 3.2, vy),
    fall = ss(-1, -6, vy),
    long = ss(0.7, 1.6, m.modeT) * ss(-6, -10, vy), // a real fall: arms beat about
    // only a step off something, or set down a little too high: arms stay by the sides and knees nearly straight until it becomes a fall
    calm = m.leapt ? 0 : 1 - ss(0.3, 0.8, m.modeT),
    wide = fall * (1 - calm),
    top = (1 - max(rise, fall)) * (1 - 0.8 * calm),
    go = ss(1, 4, m.sp),
    t = m.time;
  m.free = true;
  p.at[1] = -0.02;
  const lean = 0.1 + 0.16 * go - 0.12 * fall + m.lean[0];
  set(p, 'hips', euler(lean * 0.6, 0, -m.lean[1]));
  back(p, lean * 0.5 + 0.12 * top - 0.05 * rise, 0.1 * go, 0);
  const lead = (m.feet.phase < 0.5 ? 1 : -1) * go;
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      k = q * lead; // the leg in front in a running jump
    hold(m, p, s, {
      up: 0.03 * rise * (1 - k) + top * (0.24 + 0.10 * k) + fall * 0.07 + go * max(0, -k) * 0.16,
      ahead: k * 0.26 * go * (1 - 0.6 * fall) + 0.09 * top + 0.1 * fall,
      apart: 0.02 + 0.05 * fall,
      point: mix(0.75 * rise + 0.35 * top, 0.12, fall) + go * max(0, -k) * 0.5,
    }); // prettier-ignore
    set(p, 'toe' + s, spin(X, 0.1 * rise));
    m.c.arm(p, s, {
      flex: 0.35 - k * 0.55 + 0.55 * rise + 0.25 * top - 0.1 * fall + long * 0.7 * sin(t * 9 + q),
      out: 0.25 - 0.13 * calm + 0.35 * top + 0.55 * wide + long * 0.3 * cos(t * 9 + q),
      roll: 0.2,
      elbow: 0.75 - 0.25 * wide - 0.4 * calm,
    }); // prettier-ignore
    set(p, 'clav' + s, spin(Z, q * (0.08 * (1 - calm) + 0.1 * wide)));
    grip(p, s, 0.18 + 0.1 * top, { spread: 0.35 * wide });
  }
};

const swim = (m, p, S) => {
  const deep = S.mode === 'dive',
    // (the body rises by itself without a key: that is drifting, not swimming up)
    vy = deep ? Math.sign(m.v[1]) * max(0, Math.abs(m.v[1]) - 0.4) : 0,
    v3 = hypot(m.sp, vy),
    go = (m.flat = (m.flat ?? 0) + (ss(0.15, 0.7, v3) - (m.flat ?? 0)) * ease(3, m.dt)),
    W = m.W,
    beat = mix(0.85, 1.05, go) * (1 + 0.35 * ss(1.2, 2.2, v3));
  m.stroke = ((m.stroke ?? 0) + m.dt * beat * 0.62) % 1;
  m.free = true;
  // under water nobody treads water: at rest one hangs there nearly level, legs long, the hips a little lower than the shoulders
  m.drift = (m.drift ?? 0) + ((deep ? 1 : 0) - (m.drift ?? 0)) * ease(2, m.dt);
  const u = m.stroke, // 0 glide, .25 pull, .5 hands at the chest, .7 kick and reach
    pull = ss(0.12, 0.42, u) * ss(0.72, 0.52, u),
    reach = 1 - ss(0.12, 0.4, u) + ss(0.55, 0.78, u),
    draw = ss(0.35, 0.6, u) * ss(0.78, 0.66, u), // heels drawn up
    kick = ss(0.62, 0.74, u) * ss(0.92, 0.8, u),
    climb = deep ? atan2(-vy, max(m.sp, 0.3)) : 0,
    rest = (1 - go) * m.drift,
    lie = go + rest,
    // on the surface the shoulders come up to breathe with every stroke
    tilt = go * (deep ? PI / 2 + clamp(climb, -1.3, 1.3) - 0.1 : 1.36 - 0.22 * pull) + rest * (1.32 + 0.05 * sin(m.time * 0.9));
  const surface = S.water ?? W.y + 0.25,
    hips = deep
      ? W.y + 0.35
      : surface - mix(0.49, 0.17 - 0.03 * pull, go) * W.k + 0.025 * sin(m.time * 1.7) - 0.45 * (m.duck ?? 0);
  p.at = [0, (hips - W.y) / W.k - m.rest[0][1], -0.35 * lie];
  set(p, 'hips', euler(tilt, 0, -m.lean[1] * 0.8 + 0.04 * sin(m.time * 1.3)));
  back(p, -0.16 * go - 0.22 * pull * go + 0.05 * (1 - lie) - 0.12 * rest, 0.05 * sin(m.time * 1.1) * (1 - go), 0);
  m.level = 1;
  const t = m.time * 2.6;
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      B = m.c.of(p, 'chest'),
      from = m.rest[BONE.chest],
      place = (x, y, z) => { const o = turn_(B.r, [x * q - from[0], y - from[1], z - from[2]]); return [B.p[0] + o[0], B.p[1] + o[1], B.p[2] + o[2]]; },
      dirr = (x, y, z) => turn_(B.r, [x * q, y, z]); // prettier-ignore
    // stroke, in the space of the chest: up is ahead when lying in the water
    const out = pull * sin(PI * ss(0.12, 0.5, u)),
      to = [
        mix(0.055, 0.4, out) * (1 - draw) + 0.07 * draw,
        1.9 * reach + (1 - reach) * mix(1.5, 1.3, ss(0.3, 0.5, u)),
        mix(0.03, 0.26, 1 - reach),
      ];
    // treading water: hands sweep to and fro, legs turn like a beater
    const tread = [0.42 + 0.13 * sin(t + 0.4), 1.17 + 0.03 * cos(t), 0.3 + 0.05 * cos(t)],
      slow = m.time * 1.5 + q * 0.5,
      scull = [0.37 + 0.05 * sin(slow), 1.02 + 0.05 * cos(slow), 0.17 + 0.03 * sin(slow + 1)],
      x = to.map((k, i) => mix(mix(tread[i], scull[i], m.drift), k, go));
    m.c.reach(p, s, place(...x), { pole: dirr(1, mix(-0.4, 0.2, go), mix(-0.6, 0.5, go)), palm: dirr(mix(0.15 * cos(t), 0.5, go), mix(-1, -0.7, go * out), mix(0.1, 0.35, go)), along: dirr(mix(0.7, 0.05, reach * go), go, mix(0.7, 0.1, go)) }); // prettier-ignore
    grip(p, s, 0.06, { oppose: 0.1 });
    // frog legs, or the beater
    const c = t + (q > 0 ? 0 : PI),
      H = m.c.of(p, 'hips'),
      r = m.rest[BONE.footL],
      hr = m.rest[0],
      F = [
        mix(0.2 + 0.09 * cos(c), 0.08 + 0.2 * draw + 0.24 * kick, go),
        mix(0.44 + 0.07 * sin(c), 0.09 + 0.42 * draw + 0.12 * kick, go),
        mix(0.08 + 0.13 * sin(c), -0.04 - 0.02 * draw + 0.02 * sin(t * 1.5 + q) * (1 - draw), go),
      ].map((k, i) => mix(k, [0.1, 0.12, -0.05 + 0.07 * sin(m.time * 1.4 + (q > 0 ? 0 : PI))][i], rest)), // prettier-ignore
      o = turn_(H.r, [F[0] * q - hr[0], F[1] - hr[1], F[2] - hr[2]]);
    void r;
    m.c.step(p, s, [H.p[0] + o[0], H.p[1] + o[1], H.p[2] + o[2]], {
      pole: turn_(H.r, [mix(0.5, 0.9, max(draw, kick)) * (q > 0 ? 1 : 1), 0.1, mix(1, 0.7, draw)]).map((k, i) => (i ? k : k)),
      foot: qmul(H.r, spin(X, mix(0.3, mix(1.1, -0.1, max(draw, kick) * (1 - rest)), lie))),
    });
  }
};
const turn_ = (q, v) => {
  const [x, y, z, w] = q,
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
export { turn_ };

/** [forward, up] in metres while a ledge of that height is climbed; t in seconds */
export const LEDGE = (t, high) => {
  const T = climbTime(high),
    u = clamp(t / T);
  return [0.42 * ss(0.62, 1, u) + 0.0 * u, high * (ss(0.12, 0.7, u) * 0.86 + 0.14 * ss(0.62, 0.96, u))];
};
export const climbTime = (high) => clamp(0.55 + high * 0.27, 0.7, 1.1);
const climb = (m, p, S) => {
  const W = m.W,
    L = S.ledge ?? [W.x, W.y + 1, W.z],
    high = max(S.high ?? L[1] - W.y + LEDGE(S.t ?? m.modeT, 1.6)[1], 0.3),
    u = clamp((S.t ?? m.modeT) / climbTime(high)),
    c = cos(PI - W.yaw),
    s_ = sin(PI - W.yaw),
    x = (L[0] - W.x) / W.k,
    z = (L[2] - W.z) / W.k,
    edge = [x * c - z * s_, (L[1] - W.y) / W.k, x * s_ + z * c], // the ledge in the body's space
    over = ss(0.45, 0.72, u), // the body has come above its hands
    up = ss(0.72, 1, u);
  m.free = true;
  p.at = [0, -0.05 - 0.28 * over * (1 - up) - 0.05 * ss(0, 0.12, u) * (1 - over), -0.02 + 0.05 * over * (1 - up)];
  const lean = 0.1 + 0.75 * over * (1 - up);
  set(p, 'hips', euler(lean * 0.7, 0, 0.05 * sin(u * PI)));
  back(p, lean * 0.6, 0.12 * sin(u * TAU), 0);
  // the body rises only as far as the arms can press it up from the ledge, until the hands leave
  const press = ss(0.1, 0.2, u) * (1 - ss(0.74, 0.92, u)),
    arm = (m.c.up + m.c.low) * 0.97;
  let deep = 0;
  for (const s of SIDES) {
    const h = m.c.of(p, 'arm' + s).p,
      d = [edge[0] + (s === 'L' ? 0.2 : -0.2) - h[0], edge[2] + 0.035 - h[2]],
      room = Math.sqrt(max(arm * arm - d[0] ** 2 - d[1] ** 2, 0.01));
    deep = max(deep, h[1] - edge[1] - 0.035 - room);
  }
  p.at[1] -= clamp(deep, 0, 0.42) * press;
  m.face = [0, mix(-0.6, 0.25, over) * (1 - up)];
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      let_ = ss(0.74, 0.92, u);
    m.c.arm(p, s, { flex: 0.2, out: 0.15, elbow: 0.4 });
    m.c.reach(p, s, [edge[0] + 0.2 * q, edge[1] + 0.035, edge[2] + 0.035], { pole: [0.5 * q, mix(-1, 0.4, over), mix(-0.5, -1, over)], palm: [0, -1, 0.12], along: [-0.25 * q * over, 0.15, 1], w: ss(0, 0.1, u) * (1 - let_) }); // prettier-ignore
    grip(p, s, mix(0.35, 0.12, over) * (1 - let_) + 0.2 * let_);
    // one knee comes up to the ledge, the other leg follows
    const lead = s === 'R',
      k = lead ? ss(0.42, 0.66, u) : ss(0.62, 0.86, u),
      f = m.rest[BONE['foot' + s]],
      from = [f[0] * 0.8, 0.12 - 0.1 * sin(u * 9 + q) * (1 - over), f[2] - 0.16 * (1 - up) - 0.1 * sin(PI * k) * (1 - k)],
      onto = [f[0] * 0.9, max(edge[1], 0) * (1 - up) + f[1], mix(edge[2] + 0.1, f[2] + (lead ? 0.03 : -0.03), up)];
    m.c.step(
      p,
      s,
      from.map((a, i) => mix(a, onto[i], k) + (i === 1 ? 0.13 * sin(PI * k) : 0)),
      { pole: [0.25, 0.3, 1], foot: spin(X, mix(0.7, 0, k)) },
    );
  }
};

const sit = (m, p, S, ground) => {
  // on a bench or a step: place.y is the ground in front of it, high the height of the seat
  const high = (S.high ?? 0.45) / m.W.k + 0.085,
    t = m.time,
    b = sin(t * 1.5);
  p.at = [0.01 * sin(t * 0.31), high - m.rest[0][1], -0.02];
  set(p, 'hips', euler(-0.16, 0.02 * sin(t * 0.23), 0));
  back(p, 0.3 + 0.012 * b, 0.05 * sin(t * 0.23), 0.02 * sin(t * 0.31));
  m.solid = {};
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      f = m.rest[BONE.footL];
    m.solid[s] = {
      p: [0.125 * q, f[1], 0.4 - 0.05 * q + (high > 0.62 ? -0.06 : 0)],
      q: qmul(spin(Y, 0.08 * q), ONE_),
      pole: [0.12, 0.5, 1],
    };
    m.c.arm(p, s, { flex: 0.5, out: 0.12, elbow: 0.9 });
    const K = [0.125 * q, high + 0.03, 0.3 - 0.02 * q];
    m.c.reach(p, s, [K[0] * 1.02 + 0.012 * q, K[1] + 0.045, K[2] - 0.05], {
      pole: [1 * q, -0.4, -0.5],
      palm: [-0.1 * q, -1, 0],
      along: [-0.22 * q, -0.12, 1],
    });
    grip(p, s, [0.2, 0.22, 0.25, 0.28, 0.3]);
  }
};
const ONE_ = [0, 0, 0, 1];
/** At the wheel, on the saddle, in the back. S: { ride, seat, driver, k }, see js/play/garage/SEAMS.md; the vehicle's x is the body's z */
const ride = (m, p, S) => {
  const { ride: V, seat, driver, k, door } = S,
    sat = door ? door.sit : 1, // on the way through a door one stands first
    h = seat.hip,
    st = seat.style,
    H = m.rest[0],
    to = (q) => [-(q[2] - h[2]) / k, (q[1] - h[1]) / k + H[1], (q[0] - h[0]) / k],
    way = (q) => [-q[2], q[1], q[0]],
    g = V.g ?? [0, 0, 0],
    v = V.speed ?? 0,
    dt = m.dt,
    t = m.time;
  // the body is thrown about a little by what the vehicle does, and holds against it
  m.sat ??= [0, 0, 0, 0];
  const q = m.sat,
    want = [clamp(-g[0] * 0.014, -0.16, 0.2), clamp(g[2] * 0.016, -0.2, 0.2)];
  for (const i of [0, 1]) {
    q[i + 2] += ((want[i] - q[i]) * 70 - q[i + 2] * 9) * dt;
    q[i] += q[i + 2] * dt;
  }
  const two = st === 'bike' || st === 'cycle',
    open = two || st === 'tuk',
    behind = driver && v < -0.3 && !(V.look && (V.look[0] || V.look[1])) ? 1 : 0;
  m.over = (m.over ?? 0) + (behind - (m.over ?? 0)) * ease(4, dt);
  const over = m.over,
    lean = (seat.lean ?? 0.1) - q[0] * -1 * (two ? 0.5 : 1),
    b = 0.008 * sin(t * 1.5),
    side = q[1] * (two ? 0.25 : 1);
  p.at = [0, 0, 0];
  // while getting on or in: a leg swung over the saddle, or a bow under the roof
  const up = S.enter ? sin(PI * clamp(S.enter)) : 0;
  const tilt = st === 'stand' ? 0 : two ? -lean * 0.65 - 0.1 : -lean * 0.8 - 0.12;
  const bow = door ? door.bow : 0,
    pitch = tilt * sat + 0.3 * bow;
  set(p, 'hips', euler(pitch, 0.05 * over, side * 0.4));
  // the shoulders turn with a handlebar
  let along = 0;
  if (driver && !door && V.grips && V.S?.bars?.w) {
    const [L, R] = V.grips.map(to);
    along = -1.1 * atan2(L[2] - R[2], L[0] - R[0]) * (1 - over);
  }
  back(p, (two ? 0.2 - lean * 0.35 : 0.2) * sat + b + up * (two ? 0.3 : 0.75) + 0.6 * bow, 0.42 * over + along, side * 0.6);
  // one sits so that the elbows stay bent: whoever is too far from the bar leans towards it (not while getting in through a door)
  if (driver && V.grips) {
    const far = (d) => {
      set(p, 'hips', euler(pitch + d, 0.05 * over, side * 0.4));
      return Math.max(...SIDES.map((s, i) => (i || over < 0.5 ? dist(to(V.grips[i]), m.c.place(p, 'arm' + s, AT)) : 0))) - m.c.up - m.c.low - 0.075; // prettier-ignore
    };
    let d = 0;
    if (!door) {
      d = clamp(far(0) / 0.4, 0, 0.42);
      for (let n = 0; n < 3; n++) d = clamp(d + far(d) / 0.4, 0, 0.62);
    }
    // out of the door and in again it comes and goes by degrees
    m.bow = !door && (m.bow === undefined || S.enter) ? d : (m.bow || 0) + (d - (m.bow || 0)) * ease(9, dt);
    far(m.bow);
  }
  m.free = true;
  m.level = open ? 0.95 : 0.8;
  const look = V.look ?? [0, 0];
  m.face =
    over > 0.1
      ? [1.25 * over, 0.02]
      : driver && (look[0] || look[1])
        ? [-look[0], -look[1]]
        : [clamp(-(m.steer ?? 0), -0.5, 0.5), 0.02];
  // ---- legs ----
  const well = (V.S?.well ?? (st === 'car' ? 0.3 : 0.42)) / k;
  for (const s of SIDES) {
    const e = s === 'L' ? 1 : -1,
      i = s === 'L' ? 0 : 1;
    let foot, turn;
    if (driver && V.pedals) {
      const d = V.pedalDir?.[i] ? way(V.pedalDir[i]) : [0.1 * e, st === 'car' ? 0.62 : st === 'boat' ? 0.25 : 0, 1],
        pitch = -atan2(d[1], hypot(d[0], d[2])),
        yaw = atan2(d[0], d[2]);
      turn = qmul(spin(Y, yaw), spin(X, pitch));
      const ball = to(V.pedals[i]),
        o = turn_(turn, [0, m.feet.high, -0.122]);
      foot = [ball[0] + o[0], ball[1] + o[1], ball[2] + o[2]];
    } else if (st === 'stand') {
      turn = spin(Y, 0.12 * e);
      foot = [0.12 * e, m.feet.high + 0.02, 0.02 * e];
    } else {
      const low = two ? 0.42 : well,
        out = two ? 0.2 : 0.12,
        z = two ? 0.14 : clamp(0.44 + (0.42 - low) * 0.7, 0.36, 0.62);
      turn = spin(X, st === 'car' ? -0.25 : 0);
      foot = [out * e, H[1] - low + m.feet.high, z + 0.03 * e];
    }
    if (up && (two ? s === 'R' : true)) {
      foot[1] += up * (two ? 0.42 : 0.12);
      foot[2] -= up * (two ? 0.62 : 0.05);
      foot[0] -= up * (two ? 0.22 : 0);
    }
    if (S.held && S.enter < 1 && !(two && s === 'R')) {
      // one foot after the other, the nearer one first
      const near = (q) => hypot(q[0], q[2] - 0.4),
        first = !two && near(S.held[i]) < near(S.held[1 - i]),
        w = first ? ss(0.1, 0.55, S.enter) : ss(0.42, 0.95, S.enter),
        lift = 0.2 * sin(PI * w);
      foot = foot.map((o, j) => mix(S.held[i][j], o, w) + (j === 1 ? lift : 0));
      turn = slerp([0, 0, 0, 1], turn, w);
    }
    if (door) {
      const F = door.feet[s],
        w = 1 - F.w,
        lift = 0.13 * sin(PI * w),
        a = F.yaw;
      foot = foot.map((o, j) => mix(F.p[j] + (j === 1 ? m.feet.high : 0), o, w) + (j === 1 ? lift : 0));
      turn = slerp(spin(Y, a), turn, w);
    }
    m.c.step(p, s, foot, { pole: [two ? 0.3 : 0.16, 0.6 * sat, 1], foot: turn });
  }
  // ---- arms ----
  const takes = door ? door.takes : !S.enter || two ? 1 : ss(0.45, 0.95, S.enter), // one sits down before one takes the wheel
    C = m.c.of(p, 'chest'),
    w1 = (x, y, z) => turn_(C.r, [x, y, z]);
  for (const s of SIDES) {
    const e = s === 'L' ? 1 : -1,
      i = s === 'L' ? 0 : 1,
      knee = m.c.of(p, 'shin' + s).p;
    m.c.arm(p, s, { flex: mix(0.1, 0.5, takes), out: 0.15, elbow: mix(0.4, 0.8, takes) });
    if (driver && V.grips && !(s === 'L' && over > 0.5)) {
      const G = to(V.grips[i]),
        B = unit(way(V.gripDir?.[i] ?? [0, 1, 0])),
        pole = w1(0.75 * e, two ? -0.45 : -1, -0.25),
        lets = V.free?.[i] || 0, // on the way to another place on the wheel
        was = takes < 1 && ARM.map((b) => [...get(p, b + s)]);
      let q = m.c.place(p, 'arm' + s, AT),
        ahead = [G[0] - q[0], G[1] - q[1] - 0.08, G[2] - q[2]],
        push = 0,
        slip = 0;
      // hand and forearm decide about each other: a few rounds, each half way; where the arm is too short the shoulder comes forward
      for (let k = 0; k < 8; k++) {
        const h = clasped(s, slip ? G.map((v, o) => v + B[o] * slip) : G, B, ahead, V.roll),
          short = dist(h.wrist, m.c.place(p, 'arm' + s, AT)) - (m.c.up + m.c.low) * 0.985;
        push = clamp(push + short / 0.17, 0, 0.6);
        // a small driver at full lock: the hand slides along the bar towards its middle
        if (V.S?.bars?.w && push > 0.59) slip = clamp(slip + short * 0.8, 0, 0.1);
        if (!door) set(p, 'clav' + s, spin([0, 1, 0], -push * e));
        m.c.reach(p, s, h.wrist, { pole, palm: h.palm, along: h.along });
        q = m.c.place(p, 'fore' + s, AT);
        ahead = [0, 1, 2].map((o) => mix(k ? ahead[o] : h.wrist[o] - q[o], h.wrist[o] - q[o], 0.5));
      }
      clasp(p, s, max(takes, 0.35));
      // not there yet: part of the way from where the arm hung
      if (was) ARM.forEach((b, j) => set(p, b + s, slerp(was[j], get(p, b + s), takes)));
      if (lets) grip(p, s, 0.25, { oppose: 0.4, w: lets });
    } else if (s === 'L' && over > 0.5) {
      // the arm goes over the back of the seat beside
      m.c.reach(p, s, [0.42, H[1] + 0.42, -0.12], { pole: [0.6, 0.3, -1], palm: [0, -1, -0.2], along: [0.8, 0.1, -0.5] });
      grip(p, s, 0.35);
    } else {
      m.c.reach(p, s, [knee[0] * 0.98 + 0.01 * e, knee[1] + 0.062, knee[2] - 0.11], { pole: [1 * e, -0.5, -0.4], palm: [-0.1 * e, -1, 0.05], along: [-0.2 * e, -0.05, 1], w: takes }); // prettier-ignore
      grip(p, s, [0.2, 0.2, 0.24, 0.27, 0.3]);
    }
    if (door && s === door.outer && door.hand.w > 0) {
      const S0 = m.c.of(p, 'arm' + s).p,
        A = unit(door.hand.p.map((o, j) => o - S0[j] - (j === 1 ? 0.05 : 0)));
      m.c.reach(p, s, door.hand.p.map((o, j) => o - A[j] * 0.085), { pole: [0.7 * e, -1, -0.3], palm: [-0.7 * e, -0.35, 0.2], along: A, w: door.hand.w }); // prettier-ignore
      grip(p, s, 0.6, { w: door.hand.w });
    }
  }
};
const down = (m, p, S) => lie(m, p, S);
export const MODES = { foot, air, swim, dive: swim, climb, sit, ride, down };
void [abs, min, get, mad];
