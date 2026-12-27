// A stick figure with foreign bones (four ways of naming them, arms level or hanging, axes all askew) has to walk on this game's movements
import assert from 'node:assert/strict';
import { rest, MAN, BONE, SIDES } from '../../js/play/hero/rig.js';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { LEDGE, climbTime } from '../../js/play/hero/modes.js';
import { Frame } from '../../js/play/hero/pose.js';
import { Mover } from '../../js/play/hero/motion.js';
import { Pace, Skeleton } from '../../js/play/hero/bones.js';
import { dice, len, qinv, qmul, spin, sub, turn, unit } from '../../js/play/hero/maths.js';

const F = ['thumb', 'index', 'middle', 'ring', 'little'],
  STYLES = {
    biped: (n, s, f, j) => 'Bip01 ' + (f >= 0 ? `${s} Finger${f}${j || ''}` : { hips: 'Pelvis', spine1: 'Spine', spine2: 'Spine1', chest: 'Spine2', neck: 'Neck', head: 'Head', clav: s + ' Clavicle', arm: s + ' UpperArm', fore: s + ' Forearm', hand: s + ' Hand', thigh: s + ' Thigh', shin: s + ' Calf', foot: s + ' Foot', toe: s + ' Toe0' }[n]),
    mixamo: (n, s, f, j) => { const w = s === 'L' ? 'Left' : 'Right'; return 'mixamorig:' + (f >= 0 ? `${w}Hand${['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'][f]}${j + 1}` : { hips: 'Hips', spine1: 'Spine', spine2: 'Spine1', chest: 'Spine2', neck: 'Neck', head: 'Head', clav: w + 'Shoulder', arm: w + 'Arm', fore: w + 'ForeArm', hand: w + 'Hand', thigh: w + 'UpLeg', shin: w + 'Leg', foot: w + 'Foot', toe: w + 'ToeBase' }[n]); },
    downward: (n, s, f, j) => ({ spine1: 'Spine02', spine2: 'Spine01', chest: 'Spine', neck: 'neck' })[n] ?? STYLES.mixamo(n, s, f, j).replace('mixamorig:', ''),
    humanoid: (n, s, f, j) => { const w = s?.toLowerCase(); return f >= 0 ? `${['thumb', 'index', 'middle', 'ring', 'pinky'][f]}_0${j + 1}_${w}` : { hips: 'pelvis', spine1: 'spine_01', spine2: 'spine_02', chest: 'spine_03', neck: 'neck_01', head: 'head', clav: 'clavicle_' + w, arm: 'upperarm_' + w, fore: 'lowerarm_' + w, hand: 'hand_' + w, thigh: 'thigh_' + w, shin: 'calf_' + w, foot: 'foot_' + w, toe: 'ball_' + w }[n]; },
  }; // prettier-ignore

/** a figure of `tall` metres; level: its arms are held out to the sides, as most files have it */
function stick(style, tall, level) {
  const k = tall / 1.72,
    r = rest(MAN),
    d = dice(7),
    list = [['hips', null], ['spine1', 'hips'], ['spine2', 'spine1'], ['chest', 'spine2'], ['neck', 'chest'], ['head', 'neck']]; // prettier-ignore
  for (const s of SIDES) {
    for (const [n, u] of [['clav', 'chest'], ['arm', 'clav'], ['fore', 'arm'], ['hand', 'fore'], ['thigh', 'hips'], ['shin', 'thigh'], ['foot', 'shin'], ['toe', 'foot']]) list.push([n + s, /chest|hips/.test(u) ? u : u + s]); // prettier-ignore
    F.forEach((f) => [0, 1, 2].forEach((j) => list.push([f + j + s, (j ? f + (j - 1) : 'hand') + s])));
  }
  const names = list.map((q) => q[0]),
    bones = list.map(([n, u]) => {
      const s = /[LR]$/.test(n) ? n.slice(-1) : null,
        b = s ? n.slice(0, -1) : n,
        f = F.findIndex((q) => b.startsWith(q));
      let at = r[BONE[n]].slice();
      if (level && s && (f >= 0 || b === 'fore' || b === 'hand')) {
        const o = r[BONE['arm' + s]],
          a = 0.85 * (s === 'L' ? 1 : -1);
        at = turn(spin([0, 0, 1], a), sub(at, o)).map((q, i) => q + o[i]);
      }
      const axis = unit([d() - 0.5, d() - 0.5, d() - 0.5]);
      return { name: STYLES[style](b, s, f, f >= 0 ? +b.slice(-1) : 0), parent: u ? names.indexOf(u) : -1, at: at.map((q) => q * k), turn: spin(axis, d() * 3) }; // prettier-ignore
    });
  return new Skeleton(bones, tall);
}
const flat = (x, z, y) => ({ y: 0, nx: 0, ny: 1, nz: 0 });
/** what the game's own walk looks like on these bones, as a file would have it: turns against the parent, and the hips */
function film(K, v, pictures = 48) {
  const m = new Mover(K.rest, { tall: K.tall }),
    fr = new Frame(K.rest),
    at = { x: 0, y: 0, z: 0, yaw: 0 },
    go = (dt) => ((at.z -= v * dt), m.step(dt, at, { vz: -v, still: true, look: null }, flat));
  for (let i = 0; i < 400; i++) go(1 / 60);
  const long = v ? 1 / (m.feet.phase, freq(m, go)) : 2,
    out = [];
  for (let i = 0; i < pictures; i++) {
    go(long / pictures);
    fr.bend(m.pose);
    K.take(fr);
    const world = K.bones.map((b, j) => qmul(K.r[j], b.turn));
    out.push({ turns: K.bones.map((b, j) => (b.parent < 0 ? world[j] : qmul(qinv(world[b.parent]), world[j]))), hips: K.p[K.of.hips].slice(), pose: { q: m.pose.q.slice(), at: m.pose.at.slice() } }); // prettier-ignore
  }
  return { long, out };
}
/** rounds a second, counted */
function freq(m, go) {
  let sum = 0;
  for (let i = 0; i < 600; i++) {
    const a = m.feet.phase;
    go(1 / 600);
    sum += (((m.feet.phase - a) % 1) + 1) % 1;
  }
  return sum;
}
// from the difference: the arc cosine loses half the digits near 1
const between = (a, b) => 2 * Math.min(Math.hypot(...a.map((q, i) => q - b[i])), Math.hypot(...a.map((q, i) => q + b[i])));

let worst = {};
const holds = {},
  hang = {};
for (const style in STYLES)
  for (const level of [false, true]) {
    const tall = { biped: 1.8, mixamo: 1.6, downward: 1.75, humanoid: 1.72 }[style],
      K = stick(style, tall, level),
      own = new Frame(K.rest),
      name = `${style}, arms ${level ? 'level' : 'hanging'}`;
    assert.equal(K.style, style);
    // the lengths are the figure's own
    const l = (R, a, b) => len(sub(R[BONE[a]], R[BONE[b]]));
    for (const [a, b] of [['armL', 'foreL'], ['foreR', 'handR'], ['thighL', 'shinL'], ['shinR', 'footR']]) assert.ok(Math.abs(l(K.rest, a, b) - l(rest(MAN), a, b)) < 1e-6, name + a); // prettier-ignore
    // there and back again: nothing is lost
    const clips = {};
    for (const [n, v] of [
      ['idle', 0],
      ['slow', 1.3],
      ['fast', 3.6],
    ]) {
      const { long, out } = film(K, v),
        poses = out.map((q) => K.pose(q.turns, q.hips));
      poses.forEach((q, i) => {
        const a = own.bend(q).r.map((e) => e.slice()),
          b = own.bend(out[i].pose).r;
        for (const j of ['hips', 'chest', 'head', 'foreL', 'handR', 'shinL', 'footR', 'middle2L']) assert.ok(between(a[BONE[j]], b[BONE[j]]) < 0.004, `${name}: ${j} comes back turned by ${between(a[BONE[j]], b[BONE[j]]).toFixed(4)}`); // prettier-ignore
        for (let e = 0; e < 3; e++) assert.ok(Math.abs(q.at[e] - out[i].pose.at[e]) < 1e-4, name + ': the hips come back elsewhere'); // prettier-ignore
      });
      clips[n] = K.clip(out, out.length / long, v);
    }
    // ---- walked, at speeds nobody recorded, over a stair and a turn: feet that carry do not slip, nothing goes through the floor ----
    for (const [way, v, side, bend, floor] of [
      ['slow', 0.7, 0, 0, 0],
      ['between', 2.2, 0, 0, 0],
      ['fast', 4.5, 0, 0, 0],
      ['back', -1.1, 0, 0, 0],
      ['aside', 0, 1.2, 0, 0],
      ['a curve', 1.4, 0, 1.2, 0],
      ['on the spot', 0, 0, 1.5, 0],
      ['steps', 1.2, 0, 0, 1],
    ]) {
      // prettier-ignore
      const m = new Mover(K.rest, { tall }),
        fr = new Frame(K.rest),
        at = { x: 0, y: 0, z: 0, yaw: 0 },
        ground = floor ? (x, z) => ({ y: Math.max(0, Math.floor(-z / 0.32)) * 0.15, nx: 0, ny: 1, nz: 0 }) : flat,
        was = {};
      m.clips = { idle: clips.idle, pace: new Pace([clips.slow, clips.fast]) };
      let slip = 0, under = 0, steps = 0, held = 0, jump = 0, last = null; // prettier-ignore
      const T = 5;
      for (let t = 0; t < T; t += 1 / 60) {
        const f = [Math.sin(at.yaw), -Math.cos(at.yaw)],
          vx = f[0] * v - f[1] * -side * -1,
          vz = f[1] * v + f[0] * side * -1;
        at.x += vx / 60;
        at.z += vz / 60;
        at.yaw += bend / 60;
        at.y = ground(at.x, at.z).y;
        m.step(1 / 60, at, { vx, vz, still: true }, ground);
        steps += m.events.filter((e) => e[0] === 'step').length;
        fr.bend(m.pose);
        K.take(fr);
        assert.ok(K.m.every(Number.isFinite), name + ' ' + way);
        const world = (p) => [at.x + -Math.cos(at.yaw) * p[0] + Math.sin(at.yaw) * p[2], at.y + p[1], at.z - Math.sin(at.yaw) * p[0] - Math.cos(at.yaw) * p[2]]; // prettier-ignore
        for (const s of SIDES) {
          const o = m.record[s],
            i = K.of['foot' + s],
            // the point of the sole that touches, on their foot
            b = K.bones[i].at,
            tip = K.bones[K.of['toe' + s]].at,
            q = o.sole === 'heel' ? [b[0], 0, b[2] - 0.05 * K.k] : [tip[0], 0, tip[2]],
            p = world([0, 4, 8].map((r) => K.m[i * 12 + r] * q[0] + K.m[i * 12 + r + 1] * q[1] + K.m[i * 12 + r + 2] * q[2] + K.m[i * 12 + r + 3])); // prettier-ignore
          if (t > 1) {
            under = Math.max(under, ground(p[0], p[2]).y - p[1] - (floor ? 0.15 : 0));
            if (o.on && was[s]?.on && !(o.hop > 0) && was[s].sole === o.sole) ((slip = Math.max(slip, Math.hypot(p[0] - was[s].p[0], p[2] - was[s].p[2]))), held++); // prettier-ignore
          }
          was[s] = { on: o.on, sole: o.sole, p };
        }
        if (t > 1 && last) jump = Math.max(jump, Math.abs(K.p[K.of.hips][1] + at.y - last - 0));
        last = K.p[K.of.hips][1] + at.y;
      }
      const r = { slip, under, jump, steps };
      for (const q in r) worst[way] = { ...worst[way], [q]: Math.max(worst[way]?.[q] ?? 0, r[q]) };
      if (process.argv.includes('--say'))
        console.log(name, way, Object.entries(r).map(([a, b]) => a + ' ' + (+b).toFixed(4)).join('  '), 'held', held); // prettier-ignore
      else {
        assert.ok(
          slip < Math.max(0.006, Math.hypot(v, side) * 0.0025),
          `${name}, ${way}: a foot that carries slips ${(slip * 1000).toFixed(1)} mm in a picture`,
        );
        assert.ok(under < 0.012, `${name}, ${way}: ${(under * 100).toFixed(1)} cm through the floor`);
        assert.ok(jump < 0.045, `${name}, ${way}: the hips jump ${(jump * 100).toFixed(1)} cm`);
        assert.ok(held > 60, `${name}, ${way}: the feet carry in ${held} pictures only`);
        assert.ok(!v || (steps > 4 && steps < 24), `${name}, ${way}: ${steps} footfalls`);
      }
    }
    // ---- at the wheel and at the handlebar of everything there is to drive: their hands are on it ----
    for (const [id, V] of Object.entries(SPECS)) {
      if (!V.bars || !V.seats?.[0]) continue;
      const { at, w, tilt, r: R } = V.bars,
        round = [Math.PI - 0.38, 0.38],
        grips = [-1, 1].map((e, n) => (R ? [at[0] + Math.sin(tilt) * Math.sin(round[n]) * R, at[1] + Math.cos(tilt) * Math.sin(round[n]) * R, at[2] + Math.cos(round[n]) * R] : [at[0], at[1], at[2] + e * w])), // prettier-ignore
        gripDir = grips.map((g, n) => {
          if (!R) return grips[1 - n].map((q, i) => (q - g[i]) / (2 * w));
          const e = n ? 1 : -1;
          return [e * Math.sin(tilt) * Math.cos(round[n]), e * Math.cos(tilt) * Math.cos(round[n]), -e * Math.sin(round[n])];
        }),
        seat = V.seats[0],
        ride = { S: V, speed: 0, g: [0, 0, 0], look: [0, 0], grips, gripDir },
        m = new Mover(K.rest, { tall }),
        fr = new Frame(K.rest);
      m.clips = { idle: clips.idle, pace: new Pace([clips.slow, clips.fast]) };
      for (let i = 0; i < 90; i++) m.step(1 / 60, { x: 0, y: 0, z: 0, yaw: 0 }, { mode: 'ride', ride, seat, driver: true, k: K.k, enter: 0 }, flat); // prettier-ignore
      fr.bend(m.pose);
      K.take(fr);
      SIDES.forEach((s, n) => {
        // the middle of the grip in the figure's own space; it runs 10 cm from the wrist, see TUBE in limbs.js
        const g = [seat.hip[2] - grips[n][2], grips[n][1] - seat.hip[1] + K.rest[0][1] * K.k, grips[n][0] - seat.hip[0]],
          off = Math.abs(len(sub(g, K.p[K.of['hand' + s]])) - Math.hypot(0.102, 0.03) * K.k);
        if (off > (holds.off ?? 0)) Object.assign(holds, { off, who: `${name}, ${id}, ${s}` });
      });
    }
    // ---- up on to a ledge: on top of it the hands leave, until then they lie on its edge ----
    {
      const m = new Mover(K.rest, { tall }),
        fr = new Frame(K.rest),
        high = 1.5;
      m.clips = { idle: clips.idle, pace: new Pace([clips.slow, clips.fast]) };
      for (let t = 0; t < climbTime(high); t += 1 / 60) {
        const [ahead, up] = LEDGE(t, high),
          y = up;
        m.step(1 / 60, { x: 0, y, z: -ahead, yaw: 0 }, { mode: 'climb', t, high, ledge: [0, high, -0.45] }, flat);
        fr.bend(m.pose);
        K.take(fr);
        assert.ok(K.m.every(Number.isFinite), name + ' climbing');
        const mine = fr.p[BONE.handL].map((q) => q * K.k);
        assert.ok(len(sub(mine, K.p[K.of.handL])) < 0.004, name + ' climbing: a hand of theirs is elsewhere than ours');
        const u = t / climbTime(high);
        if (u > 0.3 && u < 0.6) hang.off = Math.max(hang.off ?? 0, Math.abs(K.p[K.of.handL][1] + y - high - 0.035 * K.k));
      }
    }
    // ---- what the game does with a body still works on these bones ----
    for (const S of [
      { mode: 'air', vy: -4 },
      { mode: 'swim', vz: -1 },
      { act: 'wave' },
      { act: 'phone' },
      { look: [3, 1.6, -3] },
    ]) {
      const m = new Mover(K.rest, { tall }),
        fr = new Frame(K.rest);
      m.clips = { idle: clips.idle, pace: new Pace([clips.slow, clips.fast]) };
      for (let i = 0; i < 90; i++) m.step(1 / 60, { x: 0, y: 0, z: 0, yaw: 0 }, S, flat);
      fr.bend(m.pose);
      K.take(fr);
      // the hand is where our own body would have it
      const mine = fr.p[BONE.handR],
        theirs = K.p[K.of.handR];
      assert.ok(len(sub(mine.map((q) => q * K.k), theirs)) < 0.004, `${name}: a hand is ${len(sub(mine.map((q) => q * K.k), theirs)).toFixed(3)} m off (${JSON.stringify(S)})`); // prettier-ignore
    }
  }
console.log(
  `bones: hands at most ${(holds.off * 1000).toFixed(0)} mm off wheel or bar (${holds.who}), ${(hang.off * 1000).toFixed(0)} mm off a ledge`,
);
assert.ok(holds.off < 0.03, 'a hand holds nothing: ' + holds.who);
assert.ok(hang.off < 0.05, 'the hands are not on the ledge');
assert.throws(() => new Skeleton([{ name: 'Bone', parent: -1, at: [0, 0, 0], turn: [0, 0, 0, 1] }], 1.7), /no skeleton/);
console.log(
  'bones:',
  JSON.stringify(worst, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)),
);
