// The person you play, and the few others who are drawn as finely (friends online, whoever a mission brings close). What others need to
// know stands in SEAMS.md. Bodies are made in a worker; until the first one is there nothing shows and nothing fails.
import { KEY } from './key.js';
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { shines } from '../../th/lamplight.js';
import { salt } from './sea.js';
import { shaper } from '../../th/pads.js';
import { SITES } from '../../th/animals/sites.js';
import { toCountry } from '../../land/frame.js';
import { land } from '../../land/index.js';
import { old } from '../../land/height.js';
import { Figure, everyone, linear, ready } from './draw.js';
import { ACTS } from './acts.js';
import { doorway } from './getin.js';
import { leave } from './left.js';
import { Manners } from './manners.js';
import { LEDGE, climbTime } from './modes.js';
import { Mover } from './motion.js';
import { Frame } from './pose.js';
import { Soft } from './soft.js';
import { BONE, rest, MAN } from './rig.js';
import { FIGURES, PEOPLE, figure, painted } from './figures.js';
import { painting } from './draw.js';
import { CHOICES, OUTFITS, cut, pack, paint, random, shape, unpack, whole } from './wardrobe.js';

export { ACTS, CHOICES, OUTFITS, PEOPLE, pack, random, unpack };
export { packPose, unpackPose } from './wire.js';
const PI = Math.PI,
  ears = new Map(),
  tell = (event, ...a) => (ears.get(event) ?? []).forEach((f) => f(...a));
export const on = (event, f) => (ears.get(event) ?? ears.set(event, []).get(event)).push(f);

// ---- bodies are made away from the page, one after the other, and the last few are kept ----
let worker = null,
  busy = null;
const queue = [],
  kept = new Map(),
  KEEP = 8;
function start() {
  worker = new Worker(new URL('./work.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const job = busy;
    busy = null;
    if (data.error) console.error('hero', data.error);
    else {
      kept.set(job.key, data.A);
      if (kept.size > KEEP) kept.delete(kept.keys().next().value);
    }
    for (const f of job.then) f(data.A ?? null);
    next();
  };
}
function next() {
  if (busy || !queue.length) return;
  busy = queue.sort((a, b) => b.first - a.first).shift();
  worker.postMessage({ id: 0, look: JSON.parse(busy.look), detail: busy.detail });
}
/** a promise of a body in these clothes */
function made(outfit, detail, first = false) {
  const { figure: name } = whole(outfit);
  // out of a file, with its colours: a figure without them would stand there black. The relief comes later, see paint() in draw.js
  if (name) {
    const { colours, masks } = painted(name);
    return Promise.all([figure(name), painting(colours).ready, painting(masks).ready])
      .then(([A]) => A)
      .catch((e) => (console.error('hero', name, e), null));
  }
  const look = shape(outfit),
    key = detail + look;
  if (kept.has(key)) return Promise.resolve(kept.get(key));
  if (!worker) start();
  return new Promise((ok) => {
    const same = busy?.key === key ? busy : queue.find((j) => j.key === key);
    if (same) return same.then.push(ok);
    queue.push({ key, look, detail, first, then: [ok] });
    next();
  });
}

const WORLD = { p: [0, 0, 0] },
  m4 = new THREE.Matrix4(),
  m5 = new THREE.Matrix4(),
  spare = new THREE.Matrix4(),
  one = new THREE.Vector3(1, 1, 1),
  P0 = new THREE.Vector3(),
  P1 = new THREE.Vector3(),
  Q0 = new THREE.Quaternion(),
  Q1 = new THREE.Quaternion();
// what can be done sitting down. Under the roof of a car nobody throws up their arms, and whoever drives keeps a hand on the wheel
const SEATED = new Set(['wave', 'point', 'wai', 'cheer', 'photo', 'phone', 'eat', 'drink', 'stretch', 'scratch', 'wipe']),
  INSTEAD = { dance: 'cheer' },
  LOW = { cheer: 'wave', stretch: 'wave' };
function seated_(doing, seat, driver, ride) {
  if (!doing?.act) return null;
  let act = INSTEAD[doing.act] ?? doing.act;
  if (seat.style === 'car' || seat.style === 'tuk') act = LOW[act] ?? act;
  if (driver && Math.abs(ride.speed ?? 0) > 0.5 && act !== 'point') act = act === 'wave' || act === 'cheer' ? 'wave' : null;
  return SEATED.has(act) ? { act, t: doing.t } : null;
}
/** One person. The player is the first; extra() gives more */
/** mud on the player, 0..1: a story may set it, and washes it off again */
export const soil = { mud: 0 };
class Person {
  constructor(first) {
    this.first = first;
    this.figure = null;
    this.outfit = null;
    this.wanted = true;
    this.at = null; // { x, y, z, yaw }
    this.deck = null; // the carriage one is in, see aboard()
    this.lag = null; // the hem, see hem()
    this.points = { head: null, eyes: null, chest: null, hips: null, handL: null, handR: null, footL: null, footR: null };
    this.wind = [0, 0, 0];
    this.dress({ rest: rest({ ...MAN }), body: { tall: MAN.tall, fem: 0 }, soft: [] });
  }
  /** what the movements need to know of a body */
  dress({ rest: at, body, soft, whole: file }) {
    const was = this.mover;
    this.rest = at;
    this.k = body.tall / 1.72;
    this.mover = new Mover(at, { tall: body.tall, fem: body.fem, seed: this.first ? 5 : (Math.random() * 1e6) | 0 });
    if (was) Object.assign(this.mover, { time: was.time });
    if (file) this.mover.clips = file.clips();
    this.frame = new Frame(at);
    this.soft = new Soft(soft, at);
  }
  /** puts these clothes on: at once if only colours change, else as soon as they are made. -> promise */
  async look(outfit) {
    // chosen while a helmet is on: that one stays on, and what was chosen is there when it comes off
    this.bathes = false;
    if (this.bare) ((this.bare = whole(outfit)), (outfit = helmeted(outfit)));
    this.outfit = whole(outfit);
    const o = this.unshod ? unshod(this.outfit) : this.outfit,
      was = this.wears;
    this.wears = o;
    if (was && this.A && shape(was) === shape(o)) return this.colour(o);
    const A = await made(o, this.first ? 1 : 0.5, this.first);
    if (!A || this.wears !== o || this.gone) return;
    const same = this.A && ['rest', 'body', 'soft'].every((k) => JSON.stringify(this.A[k]) === JSON.stringify(A[k]));
    this.A = A;
    this.figure ??= new Figure(this.first);
    this.figure.wear(A);
    if (!same) this.dress(A); // else only the shoes are others, and the step goes on
    this.colour(o);
    this.shown();
  }
  colour(o) {
    const u = this.figure.u,
      p = paint(o);
    for (const k in p.col) u.uCol.value[k].copy(linear(p.col[k]));
    for (const k in p.alt) u.uAlt.value[k].copy(linear(p.alt[k]));
    u.uPat.value.fill(0);
    for (const k in p.pat) u.uPat.value[k] = p.pat[k];
    u.uFace.value.set(...p.face);
    u.uFace2.value.set(...p.face2);
    u.uIris.value.copy(linear(p.iris));
    u.uBrow.value.copy(linear(p.brow));
    u.uLip.value.copy(linear(p.lip));
  }
  shown() {
    this.figure?.show(this.wanted && !!this.posed);
  }
  show(yes = true) {
    if (this.wanted === yes) return;
    this.wanted = yes;
    if (!yes) this.posed = false;
    this.shown();
  }
  hide() {
    this.show(false);
    if (this.first) E.ride.on = false;
  }
  /** Nobody walks into the hall of a temple with shoes on. They stay at the edge of the floor, where one stepped up, and are put on again on the way out */
  async threshold(inn, stay = true) {
    if (inn === !!this.unshod || !this.outfit || this.outfit.feet === 'bare') return;
    this.unshod = inn;
    const { A, figure, k } = this,
      at = (this.door = this.sill()),
      painted = FIGURES[this.outfit.figure]?.pair; // shoes that are only painted: over them come socks, and the pair is one of ours
    if (!inn) this.pair = this.pair?.free();
    const theirs = painted && inn && { ...cobbler(FIGURES[this.outfit.figure]), feet: 'trainers' },
      shoes = painted ? theirs && (await made(theirs, 0.5)) : (await this.look(this.outfit), A);
    if (!inn || !stay || !this.unshod || this.gone || !shoes || this.pair || (!painted && this.A === A)) return;
    // beside the way, on the same floor, and not in a column
    const spot = [0.42, -0.42, 0.7, -0.7, 0].map((q) => [at.x + Math.cos(at.yaw) * q, at.z + Math.sin(at.yaw) * q]),
      level = ([x, z]) =>
        Math.abs(floor_(x, z, at.y + 0.3).y - at.y) < 0.06 && !solid_?.inside(x, z, 0.18, at.y + 0.1, 0.5).length,
      [x, z] = spot.find(level) ?? spot[4];
    this.pair = leave(
      shoes,
      painted ? dyed(theirs, painted) : figure,
      { x, y: floor_(x, z, at.y + 0.3).y, z, yaw: at.yaw + 0.12 },
      k,
    );
  }
  /** where the floor one stands on begins, on the way from where one last was outside */
  sill() {
    const { at, outside: o } = this,
      d = o ? Math.hypot(at.x - o.x, at.z - o.z) : 0;
    if (d < 0.3 || d > 14) return { ...at };
    const [dx, dz] = [(at.x - o.x) / d, (at.z - o.z) / d],
      on = (q) => Math.abs(floor_(o.x + dx * q, o.z + dz * q, at.y + 0.3).y - at.y) < 0.06;
    let q = d;
    while (q > 0.2 && on(q - 0.2)) q -= 0.2;
    q = Math.min(d, q + 0.35);
    return { x: o.x + dx * q, y: at.y, z: o.z + dz * q, yaw: Math.atan2(dx, -dz) };
  }
  free() {
    this.gone = true;
    this.pair?.free();
    this.figure?.free();
    this.figure = null;
    people.delete(this);
  }
  /** for the view through the eyes; the shadow keeps its head */
  head(yes = true) {
    if (this.figure) this.figure.u.uBare.value = yes ? 0 : 1;
  }
  place(x, y, z, yaw) {
    this.at = { x, y, z, yaw };
  }
  /** in a train or on a ferry: from now on place() and pose() are in the axes of this Matrix4, which is read at every pose(); null: the ground */
  aboard(matrix = null) {
    if (!matrix !== !this.deck) this.glide = this.seated = null;
    this.deck = matrix;
  }
  pose(S = {}, dt = 0) {
    if (!this.at) return;
    if (this.figure) this.figure.rides = !!this.deck;
    const { x, y, z, yaw } = this.at,
      out = this.seated; // just got out of something
    if (out) this.rise(x, y, z, S.act === 'knock');
    else if ((this.bare || this.helmet) && S.act !== 'knock') this.unhelm();
    this.shelter(dt, S);
    if (this.first)
      S = {
        ...S,
        hot: S.hot ?? this.heat ?? 0,
        holy: S.holy ?? this.holy,
        view: this.deck || this.figure?.u.uBare.value > 0.5 ? null : E.camera.position,
      };
    this.mover.kit = this.outfit;
    this.mover.load = this.outfit?.back === 'sling' ? 'R' : null;
    if (this.first && !this.deck) {
      const does = (this.manners ??= new Manners()).step(dt, this.at, S, folk),
        { mover } = this,
        { idle, brolly } = mover;
      if (idle.act === 'respect') does.look = null; // head and eyes go down with it
      if (does.look) ((S = { ...S, look: does.look }), (idle.wait = Math.max(idle.wait, 2.5))); // no stretching in somebody's face
      if (does.pose && !S.act) S = { ...S, act: does.pose };
      if (does.wai && !brolly.up) idle.act = does.deep ? 'respect' : 'wai';
      else if (does.tell && !brolly.up && !idle.act) ((idle.act = 'tell'), (this.manners.telling = false)); // a wai is finished first
      // the mover takes these for one picture; a gesture may overrule them
      if (does.smile !== undefined) mover.smile = does.smile;
      if (does.nod) mover.nod = does.nod;
      if (does.jaw) mover.jaw = does.jaw;
      this.aside = does.turn ?? 0;
      this.backs = !!does.back;
    }
    this.mover.step(dt, this.at, out && this.glide ? { ...S, blend: S.act === 'knock' ? 0.25 : 0.7 } : S, S.ground ?? floor_);
    m4.makeRotationY(PI - yaw)
      .scale(one.setScalar(this.k))
      .setPosition(x, y, z);
    this.slide(dt, m4);
    // hair and hems feel what one does in there, not that the train moves
    if (this.deck) return void this.after(dt, spare.multiplyMatrices(this.deck, m4), S, m4);
    if (this.glide?.soon) {
      // on the way out of a low seat the legs are straight before the body is up: no foot goes under the road
      const { c, pose, feet } = this.mover,
        low = Math.min(...['footL', 'footR'].map((n) => c.of(pose, n).p[1])) - feet.high;
      // but not at once: while still inside, that would put the head through the roof
      m4.elements[13] += Math.max(0, y - low * this.k - m4.elements[13]) * Math.min(1, this.glide.t / 0.22) ** 2;
    }
    this.after(dt, m4, S);
    if (this.first) {
      E.ride.on = true;
      E.ride.matrix.copy(m4);
    }
  }
  /** in or on a vehicle; place: which seat, 0 the driver's; doing: { act, t, look }, a gesture meanwhile and a point of the scene to look at */
  sit(ride, dt = 0, place = 0, doing = null) {
    // under a roof and behind doors the sun lays the body's shadow on the seat, not through the metal onto the road
    if (this.figure) ((this.figure.rides = true), (this.figure.shut = !!ride.hinge && !(ride.way < 1)));
    const s = ride.seats?.[place] ?? ride.seat; // the driver's is the first
    // the vehicle looks along x with z to the right, the body along z with x to the left
    const two = s.style === 'bike' || s.style === 'cycle',
      sits = this.seated;
    if (!sits) this.settle(ride, s, two ? 0.7 : ride.hinge && !place && ride.way < 1 ? 0.3 : 1.1);
    // also when one changes from a car to a scooter without getting up in between, and back
    if (!!s.helmet !== !!this.helmet) this.helm(!!s.helmet);
    this.at = { x: 0, y: 0, z: 0, yaw: 0 };
    const g = this.glide;
    const h = s.hip;
    m4.set(0, 0, 1, h[0], 0, 1, 0, h[1] - this.rest[0][1] * this.k, -1, 0, 0, h[2], 0, 0, 0, 1);
    m4.scale(one.setScalar(this.k));
    // through the door of a car: drive.js says how far, getin.js what that means
    let door;
    if (ride.hinge && !place && ride.way < 1) {
      const d = doorway(ride, h, this.rest[0][1] * this.k, ride.way),
        c = Math.cos(d.yaw),
        n = Math.sin(d.yaw);
      // the body looks along its z, its left is its x
      m4.set(n, 0, c, d.at[0], 0, 1, 0, d.at[1], -c, 0, n, d.at[2], 0, 0, 0, 1).scale(one.setScalar(this.k));
      door = d;
      if (g && ride.way > 0.12) this.glide = null;
    }
    this.byDoor = door && ride.way < 0.3;
    this.slide(dt, m4); // measured from the vehicle, which may roll already
    if (door) {
      m5.copy(m4).invert();
      const own = (q) => P0.fromArray(q).applyMatrix4(m5).toArray(),
        outer = door.side > 0 ? 'R' : 'L',
        inner = outer === 'R' ? 'L' : 'R',
        { out, in: in_ } = door.feet;
      door = {
        sit: door.sit,
        takes: door.takes,
        bow: door.bow,
        outer,
        feet: {
          [outer]: { ...out, p: own(out.p), yaw: door.yaw - out.yaw },
          [inner]: { ...in_, p: own(in_.p), yaw: door.yaw - in_.yaw },
        },
        hand: { p: own(door.hand.p), w: door.hand.w },
      };
    }
    // the feet stay where they stood until it is their turn
    const held = !door && g?.held && (m5.copy(m4).invert(), g.held.map((q) => P0.copy(q).applyMatrix4(m5).toArray()));
    // the point to look at, seen from the seat: the body believes that it faces north at the origin
    let look;
    if (doing?.look) {
      P0.set(...doing.look)
        .applyMatrix4(m5.multiplyMatrices(ride.matrix, m4).invert())
        .multiplyScalar(this.k);
      look = [-P0.x, P0.y, -P0.z];
    }
    this.mover.brolly.want = 0;
    // no gesture before one has sat down
    this.mover.step(dt, this.at, { mode: 'ride', look, ride, seat: s, driver: !place, k: this.k, door, enter: g && !door ? Math.min(1, g.t / g.T) : 0, held, blend: g && !sits ? (door ? 0.3 : g.T * 0.6) : undefined, ...(g || door ? null : seated_(doing, s, !place, ride)) }, floor_); // prettier-ignore
    spare.multiplyMatrices(ride.matrix, m4);
    this.after(dt, spare, {});
  }
  recent() {
    return this.last && performance.now() - this.lastAt < 1500;
  }
  /** from where one stood to the seat, when that is close by; a helmet goes on where one is worn */
  settle(ride, seat, T) {
    this.seated = ride;
    this.glide = null;
    const f = this.last;
    if (this.recent() && Math.hypot(f.elements[12] - ride.matrix.elements[12], f.elements[14] - ride.matrix.elements[14]) < 4.5) {
      const from = new THREE.Matrix4().copy(ride.matrix).invert().multiply(f),
        held = ['footL', 'footR'].map((n) => new THREE.Vector3().fromArray(this.frame.p[BONE[n]]).applyMatrix4(from));
      this.glide = { t: 0, T, from, held, high: T < 0.5 ? 0 : T < 1 ? 0.1 : -0.06 };
    }
  }
  helm(on) {
    if (!on) return this.unhelm();
    // a figure out of a file has a helmet that is put over it, see pose()
    this.helmet = true;
    if (this.outfit && this.outfit.head !== 'helmet' && !this.outfit.figure) {
      this.bare = this.outfit;
      this.look(this.outfit);
    }
  }
  /** and back on one's feet */
  // thrown: off the saddle in one go, and the helmet stays on until one stands
  rise(x, y, z, thrown = false) {
    const f = this.last,
      near = this.recent() && Math.hypot(f.elements[12] - x, f.elements[13] - y, f.elements[14] - z) < 4.5;
    this.glide = !near ? null : this.byDoor || thrown ? { t: 0, T: 0.25, from: f.clone(), high: 0 } : { t: 0, T: 0.8, from: f.clone(), high: 0, soon: 0.6 }; // prettier-ignore
    this.byDoor = false;
    this.seated = null;
    if (!thrown) this.unhelm();
  }
  unhelm() {
    this.helmet = false;
    const { bare } = this;
    this.bare = null;
    if (bare) this.look(bare);
  }
  /** M, on its way from where it was */
  slide(dt, M) {
    const g = this.glide;
    if (!g) return;
    g.t += dt;
    if (g.t >= g.T) return void (this.glide = null);
    // out of a seat the body is up before the legs are straight, or the feet would dip into the road
    const u = (g.t / g.T) ** (g.soon ?? 1),
      e = u * u * (3 - 2 * u);
    g.from.decompose(P0, Q0, one);
    M.decompose(P1, Q1, one);
    M.compose(P0.lerp(P1, e), Q0.slerp(Q1, e), one);
    M.elements[13] += g.high * Math.sin(PI * u);
  }
  after(dt, M, S, L = M) {
    const { frame, mover } = this;
    (this.last ??= new THREE.Matrix4()).copy(M);
    this.lastAt = performance.now();
    frame.bend(mover.pose);
    const e = M.elements,
      l_ = L.elements;
    this.weather(dt, e, S);
    this.soft.step(
      dt,
      frame,
      { x: l_[12], y: l_[13], z: l_[14], yaw: PI - Math.atan2(l_[8], l_[10]), k: this.k },
      this.wind,
      this.damp,
    );
    for (const [k, ...a] of mover.events) if (k === 'step' && this.first) tell('step', ...a);
    const to = (b, off = null) => {
      const r = this.rest[BONE[b]],
        q = frame.carry(BONE[b], off ? [r[0] + off[0], r[1] + off[1], r[2] + off[2]] : r);
      return [
        e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + e[12],
        e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13],
        e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + e[14],
      ];
    };
    const p = this.points;
    p.head = to('head', [0, 0.08, 0]);
    p.eyes = to('head', [0, 0.062, 0.085]);
    if (this.figure) this.figure.eyes = this.seated ? null : p.eyes; // see ready() in draw.js; in a vehicle the hands have to stay at the wheel
    p.chest = to('chest');
    p.hips = to('hips');
    p.handL = to('middle0L');
    p.handR = to('middle0R');
    p.footL = to('toeL');
    p.footR = to('toeR');
    const f = this.figure;
    if (!f) return;
    f.root.copy(M);
    if (this.A?.whole) this.A.whole.take(frame, f.bones);
    else f.bones.set(frame.m);
    f.helmet(this.helmet);
    this.change(dt, S, M.elements);
    f.swim(this.bathes);
    f.paint(mover.closed ?? 0, mover.gaze.eye, this.unshod || this.bathes, mover.says);
    // where there are corals to look at: put on with the head under water, and kept on until one is out
    const wet = S.mode === 'swim' || S.mode === 'dive';
    this.masked = wet && !!(this.masked || (S.mode === 'dive' && this.reef && this.sea));
    f.goods.mask = this.masked;
    f.goods.step(mover, Math.min(1, (air?.rain ?? S.wet ?? 0) * 3));
    const u = f.u,
      q = mover.pose.q,
      l = BONE.eyeL * 4,
      r = BONE.eyeR * 4;
    u.uFold.value.set(...mover.fold);
    u.uStride.value.set(...mover.stride);
    u.uReach.value.set(...mover.reach);
    u.uGaze.value.set(2 * q[l + 1], -2 * q[l], 2 * q[r + 1], -2 * q[r]);
    u.uBeat.value = mover.time;
    this.hem(dt, L, u);
    u.uSoaked.value += (this.damp - u.uSoaked.value) * Math.min(1, dt * 1.5);
    u.uMud.value = soil.mud;
    u.uGrin.value = mover.grin ?? 0;
    u.uSweat.value = S.hot ?? this.heat ?? 0;
    if (!this.posed) {
      this.posed = true;
      this.shown();
    }
  }
  /** whoever swims in the sea wears swimming clothes, and has changed again twenty seconds after coming out; a river takes one as one is */
  change(dt, S, e) {
    const wet = S.mode === 'swim' || S.mode === 'dive',
      at = this.stood;
    // set down on dry ground, not climbed out: under a pier that had not come yet nobody has bathed
    this.put = !!at && Math.hypot(e[12] - at[0], e[13] - at[1], e[14] - at[2]) > 1.5 + 30 * dt;
    this.stood = [e[12], e[13], e[14]];
    if (wet && this.sea) {
      this.dry = 0;
      if (!this.bathes) {
        // one ducks under with the first stroke, and it happens down there; made by then, a step a picture
        this.duck = (this.duck ?? 0) + dt;
        const made = this.figure.sew();
        if (made && (S.mode === 'dive' || this.duck > 0.55)) this.bathes = true;
      } else if (this.duck) this.duck = this.duck > 1.1 ? 0 : this.duck + dt;
    } else if (this.bathes && !wet && ((this.dry += dt) > 20 || this.unshod || this.put)) this.bathes = false;
    if (!wet) this.duck = 0;
    this.mover.duck =
      S.mode === 'swim' && this.duck && this.figure.A?.whole ? Math.sin(Math.PI * Math.min(1, this.duck / 1.1)) : 0;
    if (this.first && this.shore && !this.bathes) this.figure.sew();
  }
  /** rain soaks whoever stands in it within half a minute, the sun takes ten to dry them; under a roof neither rain nor wind arrives */
  weather(dt, e, S) {
    if ((this.nextLook = (this.nextLook ?? 0) - dt) <= 0) {
      this.nextLook = 0.6;
      const [x, y, z] = [e[12], e[13] + 1.9, e[14]],
        car = this.deck || this.seated?.seat.style === 'car';
      this.holy = !!solid_?.isHoly(x, z);
      const steep = this.holy && !car && gabled(x, y, z);
      this.open = car
        ? 0
        : steep || (solid_ && solid_.ray(x, y, z, x + 1, y + 25, z) < 1)
          ? 0.12
          : this.seated?.seat.style === 'tuk'
            ? 0.25
            : 1;
      this.hall = !car && this.open < 0.2 && this.holy ? 1 : 0;
      this.shone = shines(x, z);
      const [E_, N_] = toCountry(x, z);
      this.reef = SITES.some((s) => s.kind === 'reef' && Math.hypot(s.E - E_, s.N - N_) < s.r + 80);
      // water at the height of the sea; rivers of the country lie higher but for their mouths, and those of the old map of Bangkok are no sea
      const sea = (a, b) => land.on && Math.abs(land.water(a, b) ?? 9) < 0.8 && !old(...toCountry(a, b));
      this.sea = salt(sea, x, z);
      this.shore = this.sea || [[40, 0], [-40, 0], [0, 40], [0, -40]].some(([a, b]) => sea(x + a, z + b)); // prettier-ignore
      // a hall has a floor raised over the ground and a roof on three sides at least; a gate or a bell tower has not
      const { at } = this,
        roofed = ([dx, dz]) => solid_.ray(x + dx, y, z + dz, x + dx + 1, y + 25, z + dz) < 1,
        round = steep ? 4 : this.holy && !car ? [[1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]].filter(roofed).length : 0, // prettier-ignore
        inn =
          this.hall &&
          !this.seated &&
          at.y > solid_.bare(at.x, at.z) + 0.12 &&
          round > 2; // prettier-ignore
      if (this.holy && this.first && !this.ahead && this.outfit) ((this.ahead = true), made(unshod(this.outfit), 1)); // so that it is ready at the door
      if (!this.holy) this.ahead = false;
      this.outs = this.hall || round ? 0 : (this.outs ?? 0) + 1; // between two roofs of one hall the look up finds none: still inside
      if (!inn) this.outside = { ...at };
      // and where the ground itself is a place's own that one walks barefoot, as up a waterfall: there they are carried along
      const own = !car && !this.seated && shaper(E_, N_),
        wade = own && own.rock.barefoot?.(own.x, own.z);
      if (inn || wade || this.outs > 1) this.threshold(!!(inn || wade), !wade);
    }
    // in the hall of a temple the lamps burn at night; as far as js/th/lamplight.js brings them to people they need no light besides
    const lit = (1 - (this.shone ?? 0)) * (this.hall ?? 0) * E.G.uNight.value,
      room = KEY.uRoom.value;
    this.room = (this.room ?? lit) + (lit - (this.room ?? lit)) * Math.min(1, dt * 2);
    room.set(1, 0.68, 0.36).multiplyScalar(0.55 * this.room);
    const rain = (air?.rain ?? 0) * this.open,
      water = S.mode === 'swim' || S.mode === 'dive';
    this.rained = water
      ? 1
      : Math.max(
          0,
          Math.min(1, (this.rained ?? 0) + dt * (rain > 0.02 ? rain * 0.045 * (1 - 0.8 * this.mover.brolly.open) : -0.0016)),
        );
    this.damp = Math.max(this.rained, S.wet ?? 0);
    // the sun high in the sky makes one hot within a minute or two, running anywhere; shade, rain and water cool
    const sun =
        Math.max(0, Math.min(1, (E.G.uSun.value.y - 0.3) / 0.5)) * (1 - 0.7 * (air?.cover ?? 0)) * (0.3 + 0.7 * this.open),
      effort = this.seated ? 0 : Math.min(1, Math.hypot(S.vx ?? 0, S.vz ?? 0) / 6),
      warm = water || car_(this) ? 0 : Math.max(0, Math.min(1, 0.12 + 0.6 * sun + 0.55 * effort - rain));
    this.heat ??= warm * 0.7;
    this.heat += (warm - this.heat) * Math.min(1, dt / (warm > this.heat ? 45 : 90));
    const w = this.wind,
      k = (0.35 + 0.65 * this.open) * (this.deck || this.seated?.seat.style === 'car' ? 0 : 1),
      s = this.seated ? (this.seated.speed ?? 0) * 0.5 : 0; // the wind of one's own speed blows from ahead
    w[0] = (air?.wind[0] ?? 0) * k - (s * e[8]) / this.k;
    w[2] = -(air?.wind[1] ?? 0) * k - (s * e[10]) / this.k;
  }
  /** radians to turn on the spot in this picture, towards whom one talks to or a camera; not for a little, the head does that */
  faces(dt) {
    const a = this.aside ?? 0,
      far = Math.abs(a);
    this.aside = 0;
    if (far < 0.12) this.turns = false;
    else if (far > 0.55) this.turns = true;
    return this.turns ? Math.sign(a) * Math.min(far, 2.6 * dt, far * 5 * dt) : 0;
  }
  /** Whoever is caught by the rain takes out an umbrella, and puts it away to run, to use the hands or under a roof. S.umbrella: true or
   * false decides it instead */
  shelter(dt, S) {
    const b = this.mover.brolly,
      rain = (air?.rain ?? 0) * (this.open ?? 0) > 0.12,
      head = this.outfit?.head,
      free =
        (S.mode ?? 'foot') === 'foot' && !S.act && Math.hypot(S.vx ?? 0, S.vz ?? 0) < 3.8 && (S.crouch ?? 0) < 0.4 && !this.glide,
      wants = free && head !== 'helmet' && (S.umbrella ?? rain);
    this.dryFor = wants ? (this.dryFor ?? 0) + dt : 0;
    this.shutFor = b.want ? 0 : (this.shutFor ?? 99) + dt;
    // the first time it has to be found; whoever had it open a moment ago has it at hand
    b.want = wants && (S.umbrella || b.want || this.dryFor > (this.shutFor < 25 ? 0.5 : 1.6)) ? 1 : 0;
    // the wind in the body's own directions
    const { yaw } = this.at,
      [x, , z] = this.wind;
    b.wind = [-x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) - z * Math.cos(yaw)];
  }
  /** the hem of a shirt or skirt is a weight on a spring: it stays behind when the hips start, bob, turn or stop */
  hem(dt, M, u) {
    const { frame, mover } = this,
      hips = BONE.hips,
      at = P0.fromArray(frame.p[hips]).applyMatrix4(M).toArray(),
      yaw = (q) => 2 * Math.atan2(q[1], q[3]),
      low = yaw(frame.r[hips]),
      high = yaw(frame.r[BONE.chest]),
      e = M.elements,
      turn_ = Math.atan2(e[8], e[10]) + low,
      h = (this.lag ??= { x: [0, 0, 0], v: [0, 0, 0], a: 0, w: 0, at, was: [0, 0, 0], yaw: turn_, spin: 0 }),
      far = !dt || Math.hypot(at[0] - h.at[0], at[1] - h.at[1], at[2] - h.at[2]) > 1.5;
    if (far) Object.assign(h, { x: [0, 0, 0], v: [0, 0, 0], a: 0, w: 0, was: [0, 0, 0], spin: 0 });
    else {
      const d = Math.min(dt, 0.034),
        wet = u.uSoaked.value,
        k = 120 * (1 + 1.6 * wet),
        c = 6 + 9 * wet;
      for (let i = 0; i < 3; i++) {
        const v = (at[i] - h.at[i]) / dt,
          a = Math.max(-14, Math.min(14, (v - h.was[i]) / dt));
        h.was[i] = v;
        // the air holds it back as well, and the wind takes it along
        h.v[i] += (-k * h.x[i] - c * h.v[i] - a + (this.wind[i] - v) * 0.55 * (i === 1 ? 0.4 : 1)) * d;
        h.x[i] = Math.max(-0.045, Math.min(0.045, h.x[i] + h.v[i] * d));
      }
      const s = Math.atan2(Math.sin(turn_ - h.yaw), Math.cos(turn_ - h.yaw)) / dt;
      h.w += (-k * h.a - c * h.w - Math.max(-60, Math.min(60, (s - h.spin) / dt))) * d;
      h.a = Math.max(-0.3, Math.min(0.3, h.a + h.w * d));
      h.spin = s;
    }
    h.at = at;
    h.yaw = turn_;
    // from the scene into the body's own directions
    const l = 1 / (this.k * this.k),
      q = (i) => (e[i] * h.x[0] + e[i + 1] * h.x[1] + e[i + 2] * h.x[2]) * l;
    u.uSway.value.set(q(0), q(4), q(8), Math.min(1, 0.12 + mover.sp * 0.1 + Math.hypot(...this.wind) * 0.06));
    u.uSwirl.value = h.a + 0.3 * (high - low);
    u.uTwist.value = high - low;
    u.uBow.value = 2 * Math.asin(Math.max(-1, Math.min(1, frame.r[BONE.chest][0] * frame.r[hips][3] - frame.r[BONE.chest][3] * frame.r[hips][0]))); // prettier-ignore
  }
}
const helmeted = (o) => ({ ...o, head: 'helmet', headc: o.topc });
/**
 * under the steep roof of a hall. Its upper slopes count as walls (js/play/soup.js), so whoever looks straight up from the middle of the hall sees
 * the sky; slantwise the look meets them, on both sides, along the hall and across. y: of the head
 */
function gabled(x, y, z) {
  const hits = (a, b) => [8, 16].some((r) => solid_.ray(x, y, z, x + a * r, y + 25, z + b * r) < 1);
  let n = 0;
  for (const [a, b] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) if (hits(a, b) && hits(-a, -b) && ++n > 1) return true; // prettier-ignore
  return false;
}
const unshod = (o) => ({ ...o, feet: 'bare' });
// a pair for those whose shoes are painted on: from a body of ours of their size, in their colours
const cobbler = (f) => ({ sex: f.fem ? 'f' : 'm' });
const dyed = (o, [upper, sole, lace]) => {
  const p = paint(whole(o)),
    all = (c, own) => Array.from({ length: 16 }, (_, i) => linear(own[i] ?? c[i] ?? 0));
  return { u: { uCol: { value: all(p.col, { 6: upper, 8: sole, 9: lace }) }, uAlt: { value: all(p.alt, { 6: upper }) } } };
};
/** in a cool cabin */
const car_ = (p) => !!p.deck || p.seated?.seat.style === 'car';
// the weather over the page and what is solid in it, known once init() has run
let air = null,
  solid_ = null,
  folk = null; // the people round about: js/th/folk/, where there are any
let floor_ = (x, z, y) => ({ y, nx: 0, ny: 1, nz: 0 });
const people = new Set();
let me = null;
const you = () => (me ??= (people.add((me = new Person(true))), me));
/** the player's own body, for tools that measure it */
export const self = () => you();
export const points = new Proxy(WORLD, { get: (_, k) => you().points[k] });

/** The first outfit is put on here, and the game goes on while it is made; later: whoever calls does that when a body is needed */
export async function init({ later } = {}) {
  const solid = (solid_ = await import('../solid.js'));
  import('../../mod/weather.js').then((w) => (air = w.now));
  import('../../th/folk/index.js').then((m) => (folk = m.folk), () => {}); // prettier-ignore
  import('../index.js').then(({ play }) => play.on('say', (o) => o.you && you().manners?.speaks(o.secs * 0.7)), () => {}); // prettier-ignore
  floor_ = (x, z, y) => solid.ground(x, z, y) ?? { y, nx: 0, ny: 1, nz: 0 };
  hooks.shift.push((dx, dz) => {
    for (const p of people) {
      // aboard something everything is measured from there
      if (!p.deck) {
        p.mover.shift(dx, dz);
        p.soft.shift(dx, dz);
        if (p.at) ((p.at.x += dx), (p.at.z += dz));
        for (const q of [p.door, p.outside]) if (q) ((q.x += dx), (q.z += dz)); // prettier-ignore
      }
      for (const f of [p.figure, p.pair]) if (f) ((f.root.elements[12] += dx), (f.root.elements[14] += dz)); // prettier-ignore
      for (const m of [p.last, p.seated ? null : p.glide?.from]) if (m) ((m.elements[12] += dx), (m.elements[14] += dz)); // prettier-ignore
    }
  });
  hooks.draw.push(() => ready());
  if (!later && !you().outfit) look(OUTFITS[0].look);
}
export const look = (outfit) => you().look(outfit);
export const outfit = () => you().outfit;
export const place = (x, y, z, yaw) => you().place(x, y, z, yaw);
export const pose = (state, dt) => you().pose(state, dt);
export const faces = (dt) => you().faces(dt);
/** whether one stands too close to a monk and steps back */
export const backs = () => !!you().backs;
export const sit = (ride, dt, seat, doing) => you().sit(ride, dt, seat, doing);
export const aboard = (matrix) => you().aboard(matrix);
export const stand = () => {};
export const show = (yes) => you().show(yes);
export const hide = () => you().hide();
export const head = (yes) => you().head(yes);
export const climb = LEDGE;
export { climbTime };
/** another person like you: a.look(outfit), a.place(), a.pose(), a.sit(), a.show(bool), a.head(), a.points, a.free(). Up to eleven */
export function extra() {
  if (everyone.size > 11) return null;
  const p = new Person(false);
  people.add(p);
  return p;
}
export { picture } from './picture.js';
export { made, everyone };
