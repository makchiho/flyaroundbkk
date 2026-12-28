// node tools/test/hero.mjs : the player's body in motion, without a page. Feet stay where they stand, joints stay within what joints can
// do, arms stay out of the trunk; outfits and poses survive being packed.
import assert from 'node:assert/strict';
import { ACTS, Mover } from '../../js/play/hero/motion.js';
import { HEEL, OUT, TOE } from '../../js/play/hero/gait.js';
import { LIMITS } from '../../js/play/hero/limbs.js';
import { BONE, MAN, WOMAN, rest } from '../../js/play/hero/rig.js';
import { make } from '../../js/play/hero/build.js';
import { form } from '../../js/play/hero/form.js';
import { dice, qinv, turn } from '../../js/play/hero/maths.js';
import * as wardrobe from '../../js/play/hero/wardrobe.js';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { packPose, unpackPose } from '../../js/play/hero/wire.js';

const dt = 1 / 60,
  report = process.argv.includes('-v'),
  people = [MAN, WOMAN].map((b, i) => {
    const at = rest(b);
    return { name: ['man', 'woman'][i], at, trunk: form(b, at).trunk, fem: b.fem };
  });

/** runs f(t) -> state with v: [forward, left] or [x, y, z] of the way for so many seconds; calls look(m, W, t) after each frame */
function run(who, seconds, f, look, ground, tall = 1.72) {
  const m = new Mover(who.at, { tall, fem: who.fem, seed: 7 }),
    W = { x: 0, y: 0, z: 0, yaw: 0.6 };
  for (let t = 0; t < seconds; t += dt) {
    const s = f(t);
    W.yaw += (s.turn ?? 0) * dt;
    const [a, b] = s.v ?? [0, 0],
      S = { mode: 'foot', ...s };
    S.vx = Math.sin(W.yaw) * a - Math.cos(W.yaw) * b;
    S.vz = -Math.cos(W.yaw) * a - Math.sin(W.yaw) * b;
    S.vy = s.vy ?? 0;
    W.x += S.vx * dt;
    W.z += S.vz * dt;
    W.y = s.y ?? (ground ? ground(W.x, W.z, W.y).y : 0);
    m.step(dt, { ...W }, S, ground);
    look(m, W, t, S);
  }
  return m;
}

// ---- feet ----
/** how far the part of a standing foot that carries it is from where it was set down */
function slip(m, W, side) {
  const f = m.feet[side];
  if (f.air || m.free || m.solid || !f.reached) return 0;
  const p = m.c.of(m.pose, 'foot' + side),
    pivot = f.reached.pitch > 0 ? TOE : HEEL,
    k = f.m,
    o = turn(p.r, [k * Math.sin(OUT) * pivot, -m.feet.high, Math.cos(OUT) * pivot]),
    b = [p.p[0] + o[0], p.p[2] + o[2]],
    c = Math.cos(Math.PI - W.yaw),
    s = Math.sin(Math.PI - W.yaw),
    x = W.x + (b[0] * c + b[1] * s) * m.k,
    z = W.z + (-b[0] * s + b[1] * c) * m.k,
    // the spot: f.x, f.z is under the ankle, the pivot lies ahead of it along the foot
    dx = Math.sin(f.yaw) * pivot * m.k,
    dz = -Math.cos(f.yaw) * pivot * m.k;
  return Math.hypot(x - f.x - dx, z - f.z - dz);
}
const flat = undefined,
  hill = (x, z) => {
    const n = 1 / Math.hypot(1, 0.22, 0.1);
    return { y: 0.22 * x + 0.1 * z, nx: -0.22 * n, ny: n, nz: -0.1 * n };
  },
  stairs = (x, z) => ({ y: Math.floor((z + 1000) / 0.3) * -0.16 + 533.28, nx: 0, ny: 1, nz: 0 });
const walks = {
  stand: (t) => ({ v: [0, 0] }),
  stroll: () => ({ v: [0.8, 0] }),
  walk: () => ({ v: [1.4, 0] }),
  jog: () => ({ v: [3.2, 0] }),
  sprint: () => ({ v: [6.2, 0] }),
  bend: () => ({ v: [1.6, 0], turn: 0.9 }),
  'running bend': () => ({ v: [4.5, 0], turn: 0.8 }),
  'start and stop': (t) => ({ v: [t % 3 < 1.6 ? Math.min(3, (t % 3) * 6) : Math.max(0, 3 - ((t % 3) - 1.6) * 9), 0] }),
  backwards: () => ({ v: [-1.1, 0] }),
  sideways: () => ({ v: [0, 1.1] }),
  'turning on the spot': (t) => ({ turn: t % 3 < 1.5 ? 2.2 : -1.4 }),
};
let worst = [0, ''];
for (const who of people)
  for (const [ground, where] of [
    [flat, 'on the flat'],
    [hill, 'on a slope'],
    [stairs, 'on stairs'],
  ])
    // prettier-ignore
    for (const [name, f] of Object.entries(walks)) {
      if (ground === stairs && /sprint|running/.test(name)) continue;
      let far = 0,
        all = 0,
        n = 0;
      run(who, 6, f, (m, W, t) => {
        for (const s of 'LR') {
          const d = slip(m, W, s);
          if (t > 0.3) ((all += d), n++, (far = Math.max(far, d)));
          if (d > worst[0] && d>0.015 && report) console.log(who.name,name,where,t.toFixed(2),s,d.toFixed(3));if (d > worst[0]) worst = [d, `${who.name}, ${name} ${where} at ${t.toFixed(2)} s`];
        }
      }, ground); // prettier-ignore
      if (report)
        console.log(who.name, name, where, 'slip up to', (far * 100).toFixed(2), 'cm, mean', ((all / n) * 100).toFixed(3));
    }
console.log(`feet: at most ${(worst[0] * 100).toFixed(2)} cm off their spot (${worst[1]})`);

// ---- steep stairs, as in a teak house: no foot flies up into the back, and the hips go up and down evenly ----
for (const who of people)
  for (const up of [1, -1])
    for (const v of [1.4, 2.4, 3.4, 5]) {
      // level ground, a flight of twenty stairs, and level ground again
      const steep = (x, z) => ({ y: Math.min(20, Math.max(0, Math.floor(-z / 0.22) - 6)) * 0.2 * up, nx: 0, ny: 1, nz: 0 });
      let high = 0,
        jolt = 0,
        was = null;
      run(who, 5, () => ({ v: [v, 0] }), (m, W, t) => {
        const hips = W.y + m.c.of(m.pose, 'hips').p[1] * m.k,
          on = -W.z / 0.22 > 6 && -W.z / 0.22 < 28,
          even = on ? (up * v * Math.cos(W.yaw) * dt * 0.2) / 0.22 : 0;
        if (t > 0.3) {
          for (const s of 'LR') high = Math.max(high, m.c.of(m.pose, 'foot' + s).p[1] - m.feet.high);
          jolt = Math.max(jolt, Math.abs(hips - was - even));
        }
        was = hips;
      }, steep); // prettier-ignore
      const what = `${who.name}, ${v} m/s ${up > 0 ? 'up' : 'down'} steep stairs`;
      if (report) console.log(what, 'foot', high.toFixed(2), 'm up, hips jolt', (jolt * 100).toFixed(1), 'cm');
      assert(high < 0.65, `${what}: a foot flies ${high.toFixed(2)} m up`);
      assert(jolt < 0.13, `${what}: the hips jump ${(jolt * 100).toFixed(0)} cm in one picture`);
    }

// ---- joints and arms ----
const angle = (p, i) => 2 * Math.acos(Math.min(1, Math.abs(p.q[i * 4 + 3])));
const through = {},
  beyond = {};
function check(m, who, name, t) {
  const p = m.pose;
  for (const q of p.q) assert(Number.isFinite(q), `${name}: a turn that is no number at ${t}`);
  for (const [n, most] of Object.entries(LIMITS))
    for (const b of BONE[n] === undefined ? [n + 'L', n + 'R'] : [n]) {
      const a = angle(p, BONE[b]);
      if (a > most + 0.02 && a - most > (beyond[name + ' ' + b]?.[0] ?? 0)) beyond[name + ' ' + b] = [a - most, a, t];
    }
  // points along the forearm against the trunk, seen from the chest
  const C = m.c.of(p, 'chest'),
    I = qinv(C.r),
    r = who.at[BONE.chest];
  for (const s of 'LR') {
    const e = m.c.of(p, 'fore' + s).p,
      w = m.c.of(p, 'hand' + s).p;
    for (const u of [0, 0.5, 0.9]) {
      const q = e.map((a, i) => a + (w[i] - a) * u - C.p[i]),
        l = turn(I, q).map((a, i) => a + r[i]);
      if (l[1] < 1.12) continue; // the belly bends with other bones
      const d = who.trunk(Math.abs(l[0]), l[1], l[2]) - 0.022;
      if (d < (through[name]?.[0] ?? 0)) through[name] = [d, s, u, t];
    }
  }
}
const seat = {
  matrix: null,
  speed: 0,
};
const states = {
  ...Object.fromEntries(Object.entries(walks).map(([n, f]) => [n, f])),
  jump: (t) => {
    const u = t % 1.6,
      y = Math.max(0, 4 * u - 4.9 * u * u);
    return y > 0 ? { mode: 'air', v: [3, 0], vy: 4 - 9.8 * u, y } : { v: [3, 0], y: 0 };
  },
  fall: (t) => (t < 1.2 ? { mode: 'air', vy: -9.8 * t, y: 7.1 - 4.9 * t * t } : { y: 0, act: t < 2 ? 'roll' : undefined }),
  swim: (t) => ({ mode: 'swim', v: [t % 4 < 2 ? 1.1 : 0, 0], water: 1.35, y: 0 }),
  dive: () => ({ mode: 'dive', v: [1, 0], vy: -0.4, water: 5, y: 0 }),
  sit: () => ({ mode: 'sit' }),
  crouch: () => ({ v: [1.2, 0], crouch: 1 }),
  squat: () => ({ v: [0, 0], crouch: 1 }),
  creep: () => ({ v: [0.8, 0], crouch: 1 }),
  knock: (t) => ({ act: 'knock', knock: [2, 1] }),
};
for (const n of Object.keys(ACTS)) states['act ' + n] ??= (t) => ({ act: t % 5 > 0.4 ? n : undefined });
for (const n of ['wave', 'phone', 'eat', 'drink', 'photo', 'point'])
  states['walking, ' + n] = (t) => ({ v: [1.4, 0], act: t % 7 > 0.4 ? n : undefined });
for (const who of people)
  for (const [name, f] of Object.entries(states)) run(who, 7, f, (m, W, t) => check(m, who, `${who.name}: ${name}`, t));
const bad = [
  ...Object.entries(beyond).map(([n, [d, a, t]]) => `${n} ${a.toFixed(2)} rad, ${d.toFixed(2)} too far, at ${t.toFixed(2)} s`),
  ...Object.entries(through)
    .filter(([, [d]]) => d < -0.012)
    .map(([n, [d, s, u, t]]) => `${n}: arm ${s} at ${u} is ${(-d * 100).toFixed(1)} cm in the trunk at ${t.toFixed(2)} s`),
];
bad.slice(0, 60).forEach((b) => console.log('  ' + b));
if (report) console.log(through, beyond);
// ---- hands: closed round the wheel or the bar of everything there is to drive, straight ahead and turned as far as it goes ----
{
  let worst = [0, ''];
  const TUBE = [0.102, 0.03]; // where the tube runs through the hand, see clasp() in limbs.js
  for (const [id, V] of Object.entries(SPECS)) {
    if (!V.bars || !V.seats?.[0]) continue;
    for (const who of people)
      for (const part of [-1, 0, 1]) {
        const { at, w, tilt, r: R } = V.bars,
          grips = [-1, 1].map((e) => {
            if (!R) return [at[0] - e * w * Math.sin(part * V.lock), at[1], at[2] + e * w * Math.cos(part * V.lock)];
            const a = (e < 0 ? Math.PI - 0.38 : 0.38) - part * 1.1;
            return [at[0] + Math.sin(tilt) * Math.sin(a) * R, at[1] + Math.cos(tilt) * Math.sin(a) * R, at[2] + Math.cos(a) * R];
          }),
          gripDir = grips.map((g, n) => {
            if (!R) return grips[1 - n].map((q, i) => (q - g[i]) / (2 * w));
            const a = (n ? 0.38 : Math.PI - 0.38) - part * 1.1,
              e = n ? 1 : -1;
            return [e * Math.sin(tilt) * Math.cos(a), e * Math.cos(tilt) * Math.cos(a), -e * Math.sin(a)];
          }),
          ride = { S: V, speed: 0, g: [0, 0, 0], look: [0, 0], grips, gripDir },
          m = run(
            who,
            1.5,
            () => ({ mode: 'ride', ride, seat: V.seats[0], driver: true, k: 1, enter: 0 }),
            () => {},
          );
        'LR'.split('').forEach((s, n) => {
          const h = m.c.of(m.pose, 'hand' + s),
            hip = V.seats[0].hip,
            g = [-(grips[n][2] - hip[2]), grips[n][1] - hip[1] + who.at[0][1], grips[n][0] - hip[0]],
            off = Math.abs(Math.hypot(...g.map((q, i) => q - h.p[i])) - Math.hypot(...TUBE));
          if (off > worst[0]) worst = [off, `${who.name}, ${id}, ${s} hand, turned ${part}`];
        });
      }
  }
  console.log(`hands: at most ${(worst[0] * 1000).toFixed(0)} mm off what they hold (${worst[1]})`);
  if (worst[0] > 0.02) bad.push('a hand holds nothing: ' + worst[1]);
}
console.log(`joints and arms: ${Object.keys(states).length} ways of moving, ${bad.length} faults`);

// ---- packing ----
for (let i = 0; i < 400; i++) {
  const o = wardrobe.random(i),
    bytes = wardrobe.pack(o);
  assert(bytes.length <= 16);
  assert.deepEqual(wardrobe.unpack(bytes), o);
  wardrobe.cut(wardrobe.unpack(Uint8Array.from({ length: 16 }, (_, j) => (i * 97 + j * 31) & 255)));
}
const s = { mode: 'foot', vx: 1.4, vy: 0, vz: -2.2, act: 'wave', wet: 0.5 },
  back = unpackPose(packPose(s));
assert(Math.abs(back.vx - 1.4) < 0.1 && Math.abs(back.vz + 2.2) < 0.1 && back.act === 'wave' && back.mode === 'foot');
for (let i = 0; i < 300; i++) unpackPose(Uint8Array.from({ length: 9 }, (_, j) => (i * 53 + j * 77) & 255));
assert(worst[0] < 0.015, 'a foot slides: ' + worst[1]);
assert(!bad.length, 'joints or arms out of bounds');
// ---- a body can be made ----
// one with a bare head, one under a hat, one covered: they take different ways through build.js
for (const look of [{}, { head: 'straw', sex: 'f', hair: 'long' }, { head: 'scarf', sex: 'f' }]) {
  const b = make(wardrobe.cut(wardrobe.whole(look)), 1);
  assert(b.index.length / 3 > 20000 && b.index.length / 3 < 52000, `triangles: ${b.index.length / 3}`);
  assert(b.pos.every(Number.isFinite), 'every point of the body has a place');
}
// however wide trousers are and however coarse the net: two legs, no cloth between them, and each held by its own bones
const LEG = ['thigh', 'thighT', 'midThigh', 'midKnee', 'shin', 'foot', 'toe'];
for (const cut of [
  { hem: 0.1, radius: [0.115, 0.11, 0.09], gather: 0.05, ease: 0.02 },
  { hem: 0.045, radius: [0.105, 0.1, 0.112], ease: 0.014 },
  { hem: 0.3, radius: [0.12, 0.12, 0.12], ease: 0.02 },
  { hem: 0.46, radius: [0.1, 0.092, 0.092] },
])
  for (const detail of [0.12, 0.22, 0.5, 1]) {
    const { pos, info, bones, shares, index } = make({ legs: { cut, stuff: 'linen' } }, detail),
      cloth = (i) => info[i * 4 + 1] === 5,
      what = `trousers ${cut.radius} at detail ${detail}`;
    let n = 0;
    for (let i = 0; i < info.length / 4; i++) {
      if (!cloth(i) || pos[i * 3 + 1] > 0.6) continue;
      n++;
      const other = LEG.map((b) => BONE[b + (pos[i * 3] > 0 ? 'R' : 'L')]);
      for (let k = i * 4; k < i * 4 + 4; k++)
        assert.ok(!other.includes(bones[k]) || shares[k] < 6, what + ': held by the other leg');
    }
    assert.ok(n > 100, what + ': no cloth');
    for (let t = 0; t < index.length; t += 3) {
      const c = [...index.subarray(t, t + 3)];
      if (!c.every((i) => cloth(i) && pos[i * 3 + 1] < 0.68)) continue;
      const x = c.map((i) => pos[i * 3]);
      assert.ok(Math.min(...x) * Math.max(...x) >= 0, what + ': cloth between the legs');
    }
  }
// ---- manners: a wai is answered once, whoever speaks is looked at, nobody stares ----
{
  const { Manners } = await import('../../js/play/hero/manners.js'),
    at = { x: 0, y: 0, z: 0, yaw: 0 },
    // two steps ahead (north is -z), turned to the player
    other = { x: 0, y: 0, z: -2, yaw: Math.PI, act: null, speak: 0, seat: 0 },
    folk = { minds: [other] },
    go = (seconds, S = {}, m = new Manners(() => 0.5)) => {
      let wais = 0,
        looks = 0;
      for (let t = 0; t < seconds; t += dt) {
        const r = m.step(dt, at, S, folk);
        wais += r.wai;
        looks += r.look ? dt : 0;
      }
      return { wais, looks, m };
    };
  const quiet = go(30);
  assert(quiet.wais === 0 && quiet.looks > 3 && quiet.looks < 20, `glances at a stranger: ${quiet.looks.toFixed(1)} s of 30`);
  other.act = 'wai';
  assert.equal(go(10).wais, 1, 'a wai is answered, once');
  assert.equal(go(10, { act: 'eat' }).wais, 0, 'not with full hands');
  assert.equal(go(10, { vz: -1.2 }).wais, 0, 'not while walking');
  assert.equal(go(10, { still: true }).wais, 0, 'not in the middle of a scene');
  other.yaw = 0;
  assert.equal(go(10).wais, 0, 'it was meant for somebody else');
  other.act = null;
  other.with = true;
  assert(go(5, { still: true }).looks > 4.9, 'in a conversation the eyes stay on the other one');
  // face to face: a greeting, nods while the other one speaks, lips and one gesture while the player does
  const count = (m, seconds, S = {}) => {
    const n = { wai: 0, tell: 0, nod: 0, jaw: 0, turn: 0 };
    for (let t = 0; t < seconds; t += dt) {
      const r = m.step(dt, at, S, folk);
      if (r.tell) m.telling = false;
      for (const k in n) n[k] += k === 'turn' ? Math.abs(r.turn ?? 0) * dt : r[k] > (k === 'jaw' ? 0.01 : 0) ? 1 : 0;
    }
    return n;
  };
  const m = new Manners(() => 0.5);
  other.speak = 3;
  let n = count(m, 3);
  assert(n.wai === 1 && n.nod > 5 && !n.jaw && !n.tell, `listening: ${JSON.stringify(n)}`);
  other.speak = 0;
  m.speaks(2);
  n = count(m, 3);
  assert(n.wai === 0 && n.tell === 1 && n.jaw > 1.5 / dt, `speaking: ${JSON.stringify(n)}`);
  n = count(new Manners(() => 0.5), 3, { still: true });
  assert(!n.wai && !n.nod && !n.turn, 'on stage only the eyes move');
  // with a monk: first a step back, then the deep wai, folded hands and none that talk, and once more a wai on parting
  {
    const a = { ...at, yaw: 0 },
      monk = { ...other, z: -1, who: { role: 'monk' }, mood: 'laugh', with: true },
      two = { minds: [monk] },
      q = new Manners(() => 0.5),
      seen = [];
    q.speaks(4);
    const run = (seconds) => {
      for (let t = 0; t < seconds; t += dt) {
        const r = q.step(dt, a, {}, two);
        if (r.back) a.z += 0.45 * dt;
        if (r.wai) seen.push([r.deep, Math.hypot(a.x - monk.x, a.z - monk.z)]);
        assert(!r.tell && !(r.smile > 0.6), 'calm before a monk');
        if (r.pose) seen.fold = r.pose;
      }
    };
    run(8);
    assert(
      seen.length === 1 && seen[0][0] && seen[0][1] > 1.7 && seen.fold === 'fold',
      'greeting a monk: ' + JSON.stringify(seen),
    );
    monk.with = false;
    run(4);
    assert(seen.length === 2 && seen[1][0], 'and parting from him');
  }
  // before a camera: it is looked at and posed for, not when it stands behind, nobody poses with two fingers at a temple
  folk.minds = [];
  const poses = (S) => {
      const q = new Manners(() => 0.5),
        seen = new Set();
      for (let t = 0; t < 60; t += dt) seen.add(q.step(dt, at, S, folk).pose);
      return seen;
    },
    front = { x: 0.5, y: 1.5, z: -2 };
  assert(poses({ camera: front }).has('peace'));
  assert(!poses({ camera: { ...front, z: 2 } }).has('peace'), 'nobody poses for a camera behind them');
  const quiet_ = poses({ camera: front, holy: true });
  assert(quiet_.has('wai') && !quiet_.has('peace') && !quiet_.has('cheer'), 'before a temple');
}
// turning on the spot: the legs never cross and the feet come along
for (const w of [1.5, 3, 5, -5]) {
  const m = new Mover(rest(MAN), { tall: 1.72, fem: 0, seed: 1 });
  for (let i = 0; i < 240; i++) {
    const yaw = Math.sign(w) * Math.min(2.8, Math.abs(w) * Math.max(0, i / 60 - 0.5)),
      W = { x: 0, y: 0, z: 0, yaw, k: 1 };
    m.step(1 / 60, W, { vx: 0, vz: 0 }, () => ({ y: 0, nx: 0, ny: 1, nz: 0 }));
    const [a, b] = [m.feet.ankle(m.feet.L, W), m.feet.ankle(m.feet.R, W)];
    assert(a.p[0] - b.p[0] > 0.06, `turning at ${w}: legs cross, ${(a.p[0] - b.p[0]).toFixed(3)} m`);
    assert(Math.max(Math.abs(a.d), Math.abs(b.d)) < 0.95, `turning at ${w}: a foot is left behind`);
  }
}
// the edge of a neckline never runs back on itself: that is a small dark flap beside the neck
{
  const { dressed, measures } = await import('../../js/play/hero/build.js'),
    { form } = await import('../../js/play/hero/form.js'),
    { top } = await import('../../js/play/hero/garments.js'),
    { tailor, rim } = await import('../../js/play/hero/cloth.js'),
    { lines } = await import('../../js/play/hero/mesh.js'),
    { OUTFITS, cut } = await import('../../js/play/hero/wardrobe.js');
  for (const o of OUTFITS) {
    const look = dressed(cut(o.look)),
      { b, at } = measures(look);
    if (look.dress) continue;
    const g = top(form(b, at), at, look.top.cut),
      st = g.step * 1.4,
      m = tailor(g, lines(-0.66, 0.66, st), lines(0, 1.52, st), lines(-0.36, 0.42, st), 1),
      next = rim(m),
      way = (i, j) => [0, 1, 2].map((k) => m.P[j * 3 + k] - m.P[i * 3 + k]);
    for (const [i, j] of next) {
      if (m.P[i * 3 + 1] < 1.36 || Math.abs(m.P[i * 3]) > 0.15 || !next.has(j)) continue;
      const u = way(i, j),
        v = way(j, next.get(j));
      assert(u[0] * v[0] + u[1] * v[1] + u[2] * v[2] > 0, `${o.id}: the neckline runs back on itself`);
    }
  }
}
// who has just stopped stands quietly: no arms spread in the first three quarters of a minute
for (let seed = 1; seed < 30; seed++) {
  const m = new Mover(people[0].at, { tall: 1.72, fem: 0, seed });
  for (let t = 0; t < 45; t += 1 / 20) {
    m.step(1 / 20, { x: 0, y: 0, z: 0, yaw: 0 }, { mode: 'foot', vx: 0, vy: 0, vz: 0 });
    assert(m.idle.act !== 'stretch', `stretches after ${t.toFixed(0)} s`);
    assert(!(t < 5 && m.idle.act), `${m.idle.act} already after ${t.toFixed(1)} s`);
  }
}

// two minutes on the ground of a temple: no hand on the hip, no stretching
{
  const { Mover } = await import('../../js/play/hero/motion.js'),
    m = new Mover(rest(MAN), { tall: 1.72, fem: 0, seed: 1 }),
    seen = new Set();
  for (let i = 0; i < 7200; i++)
    (m.step(1 / 60, { x: 0, y: 0, z: 0, yaw: 0 }, { holy: true }, () => ({ y: 0, nx: 0, ny: 1, nz: 0 })), seen.add(m.idle.act));
  assert(seen.size > 1 && !seen.has('hip') && !seen.has('stretch'), 'idle in a temple: ' + [...seen]);
}
// shoes left at the door: all of them, nothing else, standing on the floor side by side; bare feet leave none
{
  const { pairOf } = await import('../../js/play/hero/build.js');
  for (const o of wardrobe.OUTFITS) {
    const worn = wardrobe.whole(o.look),
      A = make(wardrobe.cut(worn), 0.5),
      pair = pairOf(A);
    if (worn.feet === 'bare') continue;
    assert(pair, o.id + ': no shoes to take off');
    let [low, high, near] = [9, 0, 9];
    for (const i of pair.index) {
      low = Math.min(low, pair.pos[i * 3 + 1]);
      high = Math.max(high, pair.pos[i * 3 + 1]);
      near = Math.min(near, Math.abs(pair.pos[i * 3]));
    }
    assert(Math.abs(low) < 0.012 && high < 0.2 && near > 0.002, `${o.id}: shoes from ${low} to ${high}, ${near} from the middle`);
    assert(pair.index.length < A.index.length / 3, o.id + ': more than shoes');
    assert.equal(pairOf(make(wardrobe.cut({ ...worn, feet: 'bare' }), 0.5)), null, o.id + ': bare feet with shoes');
  }
}
// the glance: rests and jumps, looks that leave a face again and come back, lids that blink no more and no less than somebody's
{
  const { Gaze } = await import('../../js/play/hero/gaze.js');
  for (const [name, o] of Object.entries({ talk: { yaw: 0.5, held: true, face: true }, alone: {} })) {
    const g = new Gaze(dice(7)),
      T = 600,
      f = 1 / 60;
    let on = 0,
      blinks = 0,
      jumps = 0,
      slow = 0,
      was = false,
      p = [0, 0];
    for (let i = 0; i < T * 60; i++) {
      g.step(f, { yaw: 0, pitch: 0, ...o });
      const at = [g.head[0] + g.eye[0], g.head[1] + g.eye[1]],
        v = Math.hypot(at[0] - p[0], at[1] - p[1]) / f;
      if (Math.hypot(at[0] - (o.yaw ?? 0), at[1]) < 0.08) on++;
      if (g.shut > 0.5 && !was) blinks++;
      was = g.shut > 0.5;
      if (g.jump && !g.jump.t) jumps++;
      if (!g.jump && i > 120 && v > 0.5) slow++;
      p = at;
      assert(Math.abs(g.eye[0]) <= 0.42 && g.shut >= 0 && g.shut <= 1, name + ': the eyes stay in their holes');
    }
    const share = on / T / 60;
    console.log(`glance, ${name}: ${(share * 100).toFixed(0)} % of the time straight at it, ${(jumps / T).toFixed(2)} jumps a second, ${((blinks / T) * 60).toFixed(0)} blinks a minute, ${((slow / T / 60) * 100).toFixed(1)} % gliding`); // prettier-ignore
    if (o.face) assert(share > 0.65 && share < 0.95, 'looks at who speaks, but does not stare');
    assert(blinks / T > 9 / 60 && blinks / T < 40 / 60, 'blinks');
    assert(jumps / T > 0.25 && jumps / T < 2, 'rests of half a second to three');
    assert(slow / T / 60 < 0.05, 'eyes jump, they glide only while the head brings them to where they cannot turn');
  }
}
console.log('hero ok');
