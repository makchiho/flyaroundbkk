// My own movement, the way the others are told of it (wire.js): made from play.me, play.ride and the flight once a frame. No picture in here.
import { play } from '../index.js';
import { O, toCountry } from '../../land/frame.js';
import { MODE, BIT, EMPTY, wrap } from './wire.js';
import { ACTS, GESTURES } from './words.js';
import * as craft from './craft.js';
const { hypot, atan2, asin, abs, exp, max, min } = Math,
  ON_FOOT = new Set(['foot', 'air', 'swim', 'dive', 'climb', 'sit', 'down']),
  me = { ...EMPTY },
  slow = { E: 0, N: 0, y: 0, vE: 0, vN: 0, vy: 0, wrong: 0, way: 0, turn: 0, pace: 1, fresh: true };
// a gesture from the wheel, also while sitting in something: play.act() moves one's own body, this tells the others
const act = { n: 0, from: 0, till: 0 };
export function gesture(name, seconds = GESTURES.find((g) => g[0] === name)?.[3] ?? 3) {
  const now = performance.now();
  Object.assign(act, { n: Math.max(0, ACTS.indexOf(name)), from: now, till: now + seconds * 1000 });
}
/** the same for my own body where play.act() does not reach: at the wheel, on a back seat, in a train. null or { act, t } */
export function doing() {
  const now = performance.now();
  return now < act.till && act.n ? { act: ACTS[act.n], t: (now - act.from) / 1000 } : null;
}
// which vehicle: its place in the list of the garage (js/play/vehicles-specs.js), 254 the flying tuk-tuk, 255 none
export const FLYING = 254,
  NONE = 255;
export const kinds = { list: ['tuktuk', 'scooter', 'motorbike', 'sedan', 'taxi', 'pickup', 'songthaew', 'van', 'bus', 'lorry', 'sports', 'offroad', 'bicycle', 'samlor', 'longtail', 'speedboat', 'jetski'], specs: {} }; // prettier-ignore
export const WET = new Set(['longtail', 'speedboat', 'jetski', 'rowboat', 'kolae', 'ferry']);
export const onSome = () => me.mode === MODE.drive || me.mode === MODE.boat;
/** What I sit in, for the look: { kind, colour 0xrrggbb, variant, tone, seed }. The others see the same roof, the same stickers and lorry load */
export function vehicle() {
  if (play.mode === 'fly') return { kind: FLYING, colour: 0x1c4fa0 };
  const c0 = craft.mine();
  if (c0) return { colour: 0xffffff, ...c0 };
  const r = play.mode === 'drive' ? play.ride : null,
    k = r ? kinds.list.indexOf(r.id) : -1;
  if (k < 0) return { kind: NONE, colour: 0 };
  const c = r.colour ?? r.stand?.look?.colour,
    { variant = 0, tone = 0, seed = 0.37 } = r.stand?.look ?? {};
  return { kind: k, colour: Array.isArray(c) ? c.reduce((s, x) => s * 256 + Math.round(255 * Math.min(1, Math.max(0, x)) ** (1 / 2.2)), 0) : (c ?? 0x808080), variant, tone, seed }; // prettier-ignore
}
const NOBODY = { ride: null, aboard: null };
/** bird: js/mod/bird.js; aboard: null or { id, x, y, z, yaw }, my place in a train or ferry that is at the same place for everybody */
export function mine(dt, { bird, aboard } = NOBODY) {
  const p = play.me,
    i = play.input || {},
    ride = play.ride,
    m = play.mode,
    now = performance.now();
  let mode = MODE.away,
    x = p.x,
    y = p.y,
    z = p.z,
    yaw = p.yaw,
    vx = p.vx,
    vy = p.vy,
    vz = p.vz,
    pitch = 0,
    roll = 0,
    bits = 0;
  if (m === 'foot') {
    const b = play.body?.mode ?? 'foot';
    mode = ON_FOOT.has(b) ? MODE[b] : MODE.foot;
    if (i.run) bits |= BIT.run;
  } else if (m === 'drive' && ride) {
    mode = WET.has(ride.id) || ride.kind === 'boat' ? MODE.boat : MODE.drive;
    const e = ride.matrix?.elements ?? ride.matrix;
    if (e?.length === 16) {
      // forward is x, up y, right z
      x = e[12];
      y = e[13];
      z = e[14];
      yaw = atan2(e[0], -e[2]);
      pitch = asin(Math.max(-1, Math.min(1, e[1])));
      roll = atan2(-e[9], e[5]);
    }
    if (ride.horn ?? i.horn) bits |= BIT.horn;
    if (ride.brake ?? (i.brake || (i.back > 0.1 && ride.speed > 1))) bits |= BIT.brake;
    if (ride.ind < 0 || ride.ind === 2) bits |= BIT.left;
    if (ride.ind > 0) bits |= BIT.right;
    if (ride.speed < -0.3) bits |= BIT.back;
    if (ride.lit) bits |= BIT.lights;
  } else if (m === 'fly' && bird?.state) {
    const S = bird.state;
    mode = MODE.fly;
    ({ x, y, z } = S.p);
    y -= 0.92; // it turns about a point above its wheels (js/bird/body.js)
    yaw = -S.yaw;
    pitch = S.gam * 0.7;
    roll = S.bank;
    vx = S.vel.x;
    vy = S.vel.y;
    vz = S.vel.z;
  } else if (m === 'wing') {
    const c = craft.state();
    if (c) {
      mode = MODE.fly;
      ({ x, y, z, yaw, pitch, roll, vx, vy, vz } = c);
      bits |= (c.busy ? BIT.engine : 0) | (c.air ? 0 : BIT.ground);
    }
  } else if (m === 'guest')
    mode = MODE.sit; // as somebody's guest: ride.js moves me along
  else if (aboard) {
    // before the next: a train calls whoever is in it a guest as well
    mode = MODE.aboard;
    if (aboard.sits) bits |= BIT.sits;
  } else if (ride?.guest)
    mode = MODE.sit; // rowed about by one of the country's own people
  else if (m !== 'map') mode = MODE.foot;
  if (mode === MODE.away) {
    // looking at the map: for the others I stand where I was
    vx = vy = vz = 0;
    if (!slow.fresh) [x, y, z] = [slow.E - O.x, slow.y, -slow.N - O.z];
  }
  const [E, N] = toCountry(x, z),
    d = hypot(E - slow.E, N - slow.N);
  let vE = vx || 0,
    vN = -vz || 0;
  // A page that makes fewer than ten pictures a second plays slower than the clock (js/main.js). Told at full speed the others would see me far
  // ahead, and jump back again and again
  const t = performance.now(),
    real = (t - (slow.t ?? t)) / 1000;
  slow.t = t;
  if (real > 0.11 && real < 3 && real > dt && !aboard) {
    slow.pace += (dt / real - slow.pace) * (1 - exp(-2.5 * real));
  } else slow.pace += (1 - slow.pace) * (1 - exp(-2.5 * dt));
  if (slow.pace < 0.97) ((vE *= slow.pace), (vN *= slow.pace), (vy = (vy || 0) * slow.pace), (dt = max(dt, min(3, real))));
  me.jump = slow.fresh || d > 40 + hypot(vE, vN) * dt * 4;
  if (me.jump || !dt) Object.assign(slow, { vE, vN, vy: vy || 0, wrong: 0, turn: 0, way: atan2(vE, vN) });
  else {
    // the speed that goes with the way really made, in case whoever moves me says nothing or something else
    const k = 1 - exp(-6 * dt);
    slow.vE += ((E - slow.E) / dt - slow.vE) * k;
    slow.vN += ((N - slow.N) / dt - slow.vN) * k;
    slow.vy += ((y - slow.y) / dt - slow.vy) * k;
    const off = hypot(slow.vE - vE, slow.vN - vN) > 1 + 0.35 * hypot(slow.vE, slow.vN);
    slow.wrong = Math.max(0, Math.min(1, slow.wrong + (off ? dt : -dt)));
    if (slow.wrong > 0.4) [vE, vN, vy] = [slow.vE, slow.vN, slow.vy];
  }
  Object.assign(slow, { E, N, y, fresh: false });
  const v = hypot(vE, vN),
    way = v > 0.4 ? atan2(vE, vN) : slow.way,
    bend = dt ? wrap(way - slow.way) / dt : 0;
  slow.way = way;
  slow.turn += ((v > 0.4 && abs(bend) < 6 ? bend : 0) - slow.turn) * (1 - exp(-8 * dt));
  const body = m === 'foot' ? play.body?.act : null,
    // js/play/sleep.js: till morning; with friends in a room it is only a nap, and no hour changes
    bed = m === 'sleep' ? ACTS.indexOf(play.online?.room ? 'sitfloor' : 'sleep') : 0,
    g = bed || now < act.till ? bed || act.n : body ? Math.max(0, ACTS.indexOf(body)) : 0;
  return Object.assign(me, {
    E,
    N,
    y,
    yaw: wrap(yaw),
    vE: v < 0.02 ? 0 : vE,
    vN: v < 0.02 ? 0 : vN,
    vy: abs(vy) < 0.05 ? 0 : vy || 0,
    turn: slow.turn,
    pitch,
    roll,
    mode,
    bits, // prettier-ignore
    act: g,
    age: g && !bed ? (now < act.till ? (now - act.from) / 1000 : (play.body?.actTime ?? 0)) : 0,
    on: mode === MODE.aboard ? aboard : null,
    seat: null, // prettier-ignore
  });
}
/** After a pause: whatever comes next is no movement but a new place */
export const forget = () => (slow.fresh = true);
export { me };
