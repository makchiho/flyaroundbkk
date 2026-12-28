// On board: play.mode_('aboard'). One gets on where a train or a boat stands, walks through it, takes a seat, looks out of the window or the
// open door, and gets off where it stops. Nobody can hurry the clock, for it is the same for all; who does not want to wait sleeps, and wakes
// in the train of the same line that is just coming in there.
//
//   aboard(trip, { part, x, z, seat })   trip: what train() or boat() make
//   transit.menu(), transit.board(id), transit.around(x, z, r)   for the page "Trains and boats" of the interface
import { t as say } from '../../play/hud/say.js';
import { len } from '../../play/len.js';
import { play, solid, camera } from '../../play/index.js';
import * as feet from '../../play/walk.js';
import * as E from '../../engine.js';
import { land } from '../../land/index.js';
import { shelter } from '../../mod/weather.js';
import { O } from '../../land/frame.js';
import { CARS } from './cars.js';
import { consist } from './consist.js';
import { KINDS } from './lines.js';
import { HEAD, moored } from './water.js';
import { placeBoat, level } from './afloat.js';
import { world as placeIn, matrix, lean } from './axes.js';
import * as journey from './journey.js';
import { terminal } from '../index.js';
import { CABIN, FLOOR as CARPET } from './cabin.js';
import { show } from './clouds.js';
import { giveWay, look } from './aloft.js';
import { NAME as LAKE } from './lake.js';
import { emit } from './many.js';
import { below, buried, dig } from './under.js';
import { transit, flights, placeCar, poolFor, passing, hold, railTop, rise, houseAt } from './index.js';
const { cos, sin, abs, max, min, PI } = Math,
  UP = 1.6, // eyes of who stands, and of who sits, above the floor and the seat
  SAT = 0.74, // (a seat under a low roof has its own: sat)
  FORE = 0.16,
  view = play.view;
const kindOf = (id) => KINDS[id] ?? { th: '', en: '' };
const stands = (v) => abs(v) < 0.03;

// ---- what carries ----
const Q = [0, 0, 0];
/** a train as something to ride in */
export function train(line, no, way) {
  const id = line.kindOf(no),
    k = kindOf(id),
    con = consist(line, id, no, way),
    to = line.train(no, way).to;
  return {
    kind: 'train',
    key: `${line.id}:${no}:${way}`,
    line,
    no,
    way,
    label: { th: line.city ? line.th : 'ขบวน' + k.th, en: line.city ? line.en : k.en },
    to,
    parts: con.cars.map((c) => ({ ...c, model: CARS[c.name] })),
    when(t) {
      const w = line.where(no, way, t, Q);
      return w && { s: w[0], v: w[1] };
    },
    place(i, w, out) {
      const c = this.parts[i];
      placeCar(line, way, w.s, c.at, c.model.bogies, out);
      if (c.turned) ((out.a += PI), (out.pitch = -out.pitch), (out.roll = -out.roll));
      out.v = w.v;
      return out;
    },
    // where it stands: at a station, and on which side that has a platform
    here(w) {
      if (!stands(w.v)) return null;
      return line.stations.find((q) => abs(q.s - w.s) < 170) ?? null;
    },
    /** of a train whose doors slide: on which side of this car they are open now, +1 right, -1 left, 0 all shut */
    open(p, w, t) {
      const q = this.here(w),
        r = q && line.stay(no, way, t);
      return !r || r[0] < 1.6 || r[1] < 3 ? 0 : line.doors(q, way) * (p.turned ? -1 : 1);
    },
    ahead: (t) => line.ahead(no, way, t),
    // the one that comes to that station next, of the same line and way
    next: (q, t) => line.arrivals(q, t, 4).filter((a) => a.way === way).map((a) => ({ in: a.in, trip: () => train(line, a.no, a.way) })), // prettier-ignore
  };
}
export function boat(v, no, way) {
  const S = v.stations,
    m = v.boat,
    W = {};
  return {
    kind: 'boat',
    key: `${v.id}:${no}`,
    line: v,
    no,
    way,
    // "Sathon - Taksin to Sathon" says it twice
    label: / - | Ferry$/.test(v.en) ? { th: v.kind === 'cross' || v.trade?.model === 'cross' ? 'เรือข้ามฟาก' : 'เรือ', en: 'Ferry' } : { th: v.th, en: v.en }, // prettier-ignore
    get to() {
      const ends = this.way > 0 ? [S[S.length - 1], S[0]] : [S[0], S[S.length - 1]];
      // for the first half of its stay at the end of its way it still counts as coming: whoever gets on there goes back
      return S.length > 1 && abs(W.v) < 0.05 && len(ends[0].E - W.E, ends[0].N - W.N) < 12 ? ends[1] : ends[0];
    },
    parts: [{ name: v.trade.model, model: m, at: 0, turned: false }],
    when(t) {
      placeBoat(v, no, t, W);
      // a boat goes on where its way ends: out again, to the other side
      this.way = W.way;
      return W;
    },
    place: (i, w, out) => Object.assign(out, w),
    here(w) {
      if (abs(w.v) > 0.05) return null;
      return moored(S, w.E, w.N);
    },
    ahead: (t) => v.ahead(no, W.way, t),
    next: (q, t) => v.arrivals(q, t, 4).filter((a) => S.length < 3 || a.way === way).map((a) => ({ in: a.in, trip: () => boat(v, a.no, a.way) })), // prettier-ignore
  };
}

/** a flight from one airport to another, see journey.js */
export function flight(a, b, no) {
  const W = {},
    id = `fly ${a.id}-${b.id}`,
    side = -journey.turns(a, b); // in the axes of the plane: +1 right
  let over = false;
  return {
    kind: 'plane',
    key: `${id}:${no}:1`,
    line: { id, stations: [], en: 'Flight', th: 'เที่ยวบิน' },
    a,
    b,
    no,
    way: 1,
    side,
    label: { en: 'Flight', th: 'เที่ยวบิน' },
    to: b,
    parts: [{ name: 'cabin', model: CABIN.cabin, at: 0, turned: false }],
    when: (t) => journey.where(a, b, no, t, W),
    place: (i, w, out) => Object.assign(out, w),
    here: (w) => (w.stage === 'there' ? b : null),
    ahead: () => [],
    next: () => [],
    beside: () => arrival(b),
    // it stands: a moment to look out, then one is outside
    roll() {
      if (over || !(W.s > journey.TOTAL + 6)) return;
      over = true;
      doze(() => play.mode === 'aboard' && me.trip?.key === this.key && leave(), { en: `Welcome to ${b.en}`, th: `ยินดีต้อนรับสู่${b.th}` }); // prettier-ignore
    },
    end: () => leave(),
  };
}
// where one stands after a flight: in the hall if it is built, or on the apron, beside the small aeroplanes that one can fly oneself
function arrival(f) {
  const hall = terminal(f.id);
  if (hall) {
    const x = hall.E - O.x,
      z = -hall.N - O.z,
      y = solid.ground(x, z, hall.y + 1.5).y;
    return { x, z, y: Math.abs(y - hall.y) < 1 ? y : hall.y + 0.2, yaw: hall.yaw };
  }
  const c = (f.club ??= transit.club(f)),
    r = f.runs[0],
    E = c.E - r.uy * 9 - r.ux * 7,
    N = c.N + r.ux * 9 - r.uy * 7,
    x = E - O.x,
    z = -N - O.z;
  return { x, z, y: f.top(E, N) + 0.05, yaw: PI / 2 - Math.atan2(r.uy * 7 - r.ux * 9, r.ux * 7 + r.uy * 9) + PI / 2 };
}
const LOOK = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0, v: 0 };
/** draws that flight as one sees it who sits in it; own: the player does */
export function drawFlight(T, t, own) {
  const p = poolFor('cabin', 0),
    w = Object.assign(LOOK, T.when(t));
  if (!p || !T.when(t)) return;
  const [liv, seed] = look('j', T.no),
    // the lamps of the cabin go out for the take-off and the landing, as everywhere after dark
    flags =
      (w.stage === 'over' || w.stage === 'there' ? 1 : 0) +
      (own ? 4 : 0) +
      8 +
      (w.h < w.field.top(w.E, w.N) + 700 ? 2 : 0) +
      (w.gear ? 0 : 32);
  emit(p, w.E - O.x, w.h, -w.N - O.z, w.a, w.pitch, w.roll, liv, flags, seed, Math.round(w.flap * 100) + 1000 * Math.round(w.brake * 100), (t * 13) % 6.2832); // prettier-ignore
}
/** draws what the player flies in, and the clouds it goes through; once a frame */
export function draw(eye, t) {
  const T = me.trip?.kind === 'plane' ? me.trip : null,
    w = T?.when(t);
  if (!w) return (show(0, false, 0), giveWay(null));
  const s = w.s,
    f = s < journey.SWITCH ? T.a : T.b;
  drawFlight(T, t, true);
  giveWay(w.h - f.top(w.E, w.N) < 200 ? w : null);
  show(journey.white(s), journey.over(s), T.b.top(...T.b.land.a) + journey.TOPS);
}
flights.push((E0, N0, r, t, f) => {
  if (me.trip?.kind !== 'plane') return;
  const w = me.trip.when(t);
  if (w && len(w.E - E0, w.N - N0) < r) f('plane', me.trip.line, me.trip.no, 1, { ...w, kind: 'j' });
});
/** gets on the next flight there, at a window */
export function fly(a, b) {
  poolFor('cabin', 0);
  doze(
    () => {
      const T = flight(a, b, journey.nextFrom(transit.time()));
      aboard(T, { part: 0, seat: true, yaw: 0 });
      T.when(hold(true));
      camera.cut(PI / 2 - a.leave.dir + T.side * 1.22);
    },
    { en: `To ${b.en}`, th: `ไป${b.th}` },
  );
}
/** the airport one is at, if flights leave from there */
const airport = (x, z) => {
  const E = x + O.x,
    N = -(z + O.z);
  return transit.fields?.find((f) => len(f.E - E, f.N - N) < 3500 && journey.serves(f)) ?? null;
};

// ---- where one is in there ----
const me = {
    trip: null,
    part: 0,
    x: 0, // in the axes of the carriage: forward, right
    z: 0,
    y: 0,
    seat: null, // one of the pool's seats
    lean: 0,
    step: 0,
    t: 0,
  },
  at = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0, v: 0 };
let now = null, // where the train is in this frame
  turned = 0,
  outside = false,
  asleep = null,
  said = null;
const part = () => me.trip.parts[me.part];
const seats = () => {
  const own = part().model.seats;
  if (own) return own.filter((s) => !s.crew);
  const p = poolFor(part().name, 0);
  // nobody sits down on another player
  return p
    ? [...(p.seats || []), ...(p.beds || [])].filter((s) => s === me.seat || (!s.crew && !play.online?.taken(...world(...s.hip))))
    : [];
};
const rects = (p) => p.model.walk || [];
const floorAt = (p, x, z) => {
  for (const r of rects(p)) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return r[4] ?? p.model.floor;
  return null;
};
// from the carriage's own metres to the scene
const world = (x, y, z, out) => placeIn(at, x, y, z, out);
// the way through to the next carriage, if there is one that can be walked through
function through(x, z) {
  const T = me.trip,
    p = part(),
    f = p.turned ? -1 : 1,
    along = p.at + f * x;
  for (const d of [-1, 1]) {
    const q = T.parts[me.part + d];
    if (!q?.model.walk || T.kind !== 'train' || d * (p.at - along) < p.model.pitch / 2 - 0.25) continue;
    const g = q.turned ? -1 : 1,
      x2 = g * (along - q.at),
      half = q.model.pitch / 2 - 0.3;
    me.part += d;
    me.x = max(-half, min(half, x2));
    me.z = f === g ? z : -z;
    return true;
  }
  return false;
}
function walk(dt) {
  const [r, f] = play.input.move;
  const v = (play.input.run ? 2.6 : 1.35) * min(1, len(r, f));
  me.step += v * dt;
  me.speed = v;
  // the doors shut: whoever stands in them steps back in
  if (part().model.slides && abs(me.z) > SHUT && me.z * me.trip.open(part(), now, hold()) <= 0)
    me.z -= Math.sign(me.z) * min(dt * 1.5, abs(me.z) - SHUT + 0.01);
  if (!v) return;
  const l = len(r, f),
    yaw = view.yaw,
    // over the ground, then in the axes of the carriage
    wx = (sin(yaw) * f + cos(yaw) * r) / l,
    wz = (-cos(yaw) * f + sin(yaw) * r) / l,
    c = cos(at.a),
    s = sin(at.a),
    dx = (wx * c - wz * s) * v * dt,
    dz = (wx * s + wz * c) * v * dt,
    p = part(),
    slides = p.model.slides,
    open = slides ? me.trip.open(p, now, hold()) : 0,
    // into the doorway only where the door is open
    ok = (x, z) => floorAt(p, x, z) !== null && !(slides && abs(z) > SHUT && z * open <= 0 && abs(z) > abs(me.z));
  // through an open door one simply walks out
  if (open && me.z * open > 1.3 && dz * open > abs(dx)) return leave();
  if (ok(me.x + dx, me.z + dz)) ((me.x += dx), (me.z += dz));
  else if (abs(dx) > 1e-5 && ok(me.x + dx, me.z)) me.x += dx;
  else if (abs(dz) > 1e-5 && ok(me.x, me.z + dz)) me.z += dz;
  // from the door to the aisle one is led
  else if (abs(dx) > abs(dz) * 0.5 && abs(me.z) > 0.02) {
    const z = me.z - Math.sign(me.z) * min(abs(me.z), v * dt);
    if (ok(me.x, z)) me.z = z;
  }
  // round the posts
  for (const x of p.model.posts ?? [])
    if (len(me.x - x, me.z) < 0.27) me.z = Math.sign(me.z || r || 1) * Math.sqrt(0.0729 - (me.x - x) ** 2);
  through(me.x, me.z);
}
const SHUT = 0.95; // so far from the middle one stands clear of the doors

// ---- getting on and off ----
const doorsOf = (p, open = 0) =>
  p.model.slides ? (open ? p.model.doors.map((x) => [x, 1.2 * open]) : []) : p.model.doors ? p.model.doors.flatMap((x) => [[x, 1.2], [x, -1.2]]) : p.model.door ? [[p.model.door[0], p.model.door[1]], [p.model.door[0], -p.model.door[1]]] : []; // prettier-ignore
/** the door of something standing within reach: { trip, part, x, z, d } */
export function doorNear(x, y, z, reach, t) {
  let best = null;
  const look = (trip, w) => {
    trip.parts.forEach((p, i) => {
      if (!p.model.walk) return;
      trip.place(i, w, at);
      const dx = x - (at.E - O.x),
        dz = z - (-at.N - O.z);
      if (len(dx, dz) > p.model.half + 4 + reach) return;
      if (trip.kind === 'boat') {
        // over the side, wherever the pier is
        const c = cos(at.a),
          s = sin(at.a),
          u = dx * c - dz * s,
          v = dx * s + dz * c,
          d = max(0, abs(u) - p.model.half * 0.9) + max(0, abs(v) - p.model.side);
        if (d < reach + 1.2 && y > at.h - 1 && y < at.h + 4 && (!best || d < best.d)) best = { trip, part: i, x: p.model.door[0], z: Math.sign(v) * p.model.door[1], d }; // prettier-ignore
        return;
      }
      const aside = dx * sin(at.a) + dz * cos(at.a); // from its middle, + to its right
      for (const [u, v] of doorsOf(p, trip.open?.(p, w, t))) {
        // from some way off only one that opens to this side, with no other track in between
        if (reach > 3 && (v * aside < 0 || abs(aside) > 5.2)) continue;
        const q = world(u, p.model.floor, v * 1.25),
          d = len(q[0] - x, q[2] - z);
        if (d < reach + 0.4 && abs(q[1] - y) < (reach > 3 ? 1.4 : 2.6) && (!best || d < best.d)) best = { trip, part: i, x: u, z: v, d }; // prettier-ignore
      }
    });
  };
  passing(x + O.x, -(z + O.z), 260, t, (kind, line, no, way, w) => {
    if (kind === 'plane') return;
    if (kind === 'train') stands(w.v) && look(train(line, no, way), w);
    else if (abs(w.v) < 0.05) {
      const b = boat(line, no, w.way);
      look(b, b.when(t));
    }
  });
  return best;
}
/** the place one steps out to: { x, y, z, yaw } in the scene, on the side with something to stand on */
function outOf() {
  const p = part();
  if (me.trip.beside) return me.trip.beside();
  if (me.trip.kind === 'boat') {
    const q = me.trip.here(now) ?? me.trip.line.stations.reduce((a, b) => (len(a.E - at.E, a.N - at.N) < len(b.E - at.E, b.N - at.N) ? a : b)); // prettier-ignore
    const r = q.jetty + (me.trip.line.kind === 'car' ? -4 : HEAD - 2.6),
      E = q.E0 + cos(q.out) * r,
      N = q.N0 + sin(q.out) * r,
      x = E - O.x,
      z = -N - O.z;
    return { x, z, y: solid.ground(x, z, level(E, N) + 2.5).y, yaw: view.yaw };
  }
  const open = me.trip.open?.(p, now, hold()) || 0,
    doors = doorsOf(p, open || 1).sort((a, b) => len(a[0] - me.x, a[1] - me.z) - len(b[0] - me.x, b[1] - me.z)),
    x = doors.length ? doors[0][0] : me.x,
    // where one looks, if there is a platform there; else the other side
    sides = p.model.slides && open ? [open] : me.z < 0 ? [-1, 1] : [1, -1];
  let best = null;
  for (const s of sides) {
    const q = world(x, p.model.floor, s * 2.35),
      g = solid.ground(q[0], q[2], q[1] + 0.3).y;
    if (!best || g > best.y + 0.3) best = { x: q[0], z: q[2], y: g, yaw: PI / 2 - at.a + (s * PI) / 2 };
  }
  return best;
}
/** gets on: how: { part, x, z, seat: true for the next free place by a window } */
export function aboard(trip, how = {}) {
  me.trip = trip;
  transit.mine = trip.key;
  me.part = how.part ?? trip.parts.findIndex((p) => p.model.walk);
  me.seat = null;
  const p = part();
  me.x = how.x ?? p.model.enter?.[0] ?? p.model.walk[0][0] * 0.4;
  me.z = how.z ?? (how.x === undefined ? p.model.enter?.[1] : 0) ?? 0;
  if (floorAt(p, me.x, me.z) === null) {
    // the nearest place one can stand
    let b = null;
    for (const r of rects(p)) {
      const x = max(r[0] + 0.02, min(r[2] - 0.02, me.x)),
        z = max(r[1] + 0.02, min(r[3] - 0.02, me.z)),
        d = len(x - me.x, z - me.z);
      if (!b || d < b[2]) b = [x, z, d];
    }
    [me.x, me.z] = b;
  }
  me.want = how.seat ? how.seat : null;
  me.lean = 0;
  now = trip.when(hold());
  if (!now) return false;
  trip.place(me.part, now, at);
  me.was = null;
  if (play.mode !== 'aboard') play.enter('aboard', { how });
  else tellRide();
  // one looks into the carriage, or along it
  if (how.yaw === undefined && !how.keep) camera.cut(PI / 2 - at.a);
  return true;
}
export const off = (to) => leave(to);
let left = null; // { t, x, z }: where one has just got off
function leave(to) {
  if (me.deep) {
    // up the stairs, in a blink of dark
    const q = me.trip.here(now) ?? me.trip.to;
    left = { t: transit.time() + 2, x: q.E, z: -q.N };
    return doze(() => surface(q), { en: q.en, th: q.th });
  }
  to ??= outOf();
  left = { t: transit.time(), x: to?.x + O.x, z: to?.z + O.z };
  play.enter('foot', { ...to, from: 'drive' });
}
/** on to the pavement over a station of the underground */
function surface(q) {
  const x = q.E - O.x,
    z = -q.N - O.z;
  Object.assign(play.me, { x, z, y: 0 });
  play.enter('foot', { x, z, firm: true });
}
function tellRide() {
  const T = me.trip;
  play.ride = {
    id: T.key,
    kind: T.kind,
    label: { en: `${T.label.en} to ${T.to.en}`, th: `${T.label.th} ไป${T.to.th}` },
    can: { horn: false, lights: false, brake: false },
    guest: true,
    speed: 0,
  };
  play.tell('ride', play.ride);
}

// ---- sleeping ----
let cloth = null;
function curtain(dark) {
  if (!cloth && dark && typeof document !== 'undefined') {
    cloth = document.createElement('div');
    cloth.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4;transition:opacity .7s';
    cloth.className = 'cloth';
    cloth.append(document.createElement('p'));
    document.body.append(cloth);
    void cloth.offsetWidth;
  }
  if (!cloth) return;
  cloth.style.opacity = dark ? 1 : 0;
  // where it takes longer it says that something is coming (play.css)
  cloth.classList.toggle('long', !!dark);
  if (dark) cloth.firstChild.textContent = say('wait_dark');
}
/** closes the eyes, does something, and opens them again when everything there has arrived */
//   until: asked in every frame whether one may open them; after half a minute one does anyway
export function doze(then, words, until = null) {
  if (asleep) return;
  curtain(true);
  asleep = { t: 0, then, words, until, at: performance.now() };
}
function dream(dt) {
  if (!asleep) return;
  asleep.t += dt;
  if (asleep.then && asleep.t > 0.75) {
    const f = asleep.then;
    asleep.then = null;
    f();
  }
  if (asleep.until && !asleep.then) {
    if (performance.now() - asleep.at < 30000 && !asleep.until()) return; // files take their time, not that of the game
    asleep.until = null;
    asleep.t = 1;
  }
  const { x, z } = play.me;
  if (asleep.t > 7 || (asleep.t > 2 && land.ready(x, z) && (play.mode !== 'aboard' || seats().length || !part().model.walk))) {
    curtain(false);
    if (asleep.words) play.tell('hint', asleep.words, 4);
    asleep = null;
  }
}
/** the floating train: the one that stands on the lake just now, or the next to come there: { trip, in: seconds, 0: it is there } */
function floating(t = transit.time()) {
  const l = transit.lines.find((l) => l.joined),
    q = l?.plan && l.stations.find((q) => q.en === LAKE);
  if (!q) return null;
  let best = null;
  l.each(t, q.s - 2, q.s + 2, (no, way, kind, s, v) => {
    const S = v === 0 && l.stay(no, way, t);
    if (S && S[1] > 90) best = { trip: () => train(l, no, way), in: 0 };
  });
  const [a] = l.arrivals(q, t, 3).filter((a) => a.in > 5);
  return best ?? (a && { trip: () => train(l, a.no, a.way), in: a.in });
}
const float = (f, words) => doze(() => aboard(f.trip(), { seat: true }), words);
/** on to a station further on: aboard the one that is just coming in there, or, when none is, on to its platform */
export function sleep(q) {
  // nobody is put down on a bridge in the middle of a lake
  const f = q.en === LAKE && floating();
  if (f) return float(f, { en: q.en, th: q.th });
  const T = me.trip,
    t = transit.time(),
    [a] = T.next(q, t).filter((a) => a.in > 40);
  doze(
    () => {
      if (a && a.in < 150) return aboard(a.trip(), { part: undefined, seat: true });
      put(q, T.way);
    },
    { en: q.en, th: q.th },
  );
}
// the outer end of a pier, looking over the water
const head = (q) => {
  const r = q.jetty + (q.line.kind === 'car' ? -4 : HEAD - 2.6);
  return { E: q.E0 + cos(q.out) * r, N: q.N0 + sin(q.out) * r, yaw: PI / 2 - q.out, y: level(q.E, q.N) + 0.7 };
};
/** the pier of that name near E, N (the map has it a street further back), or null: { E, N, yaw, y } */
function pierAt(E, N, name) {
  const word = (name || '').toLowerCase();
  let best = null,
    d = 300;
  for (const l of transit.boats || [])
    for (const q of l.stations) {
      const e = len(q.E - E, q.N - N);
      if (q.jetty !== undefined && e < d && (word.startsWith(q.en.toLowerCase()) || (e < 60 && /\bpier\b/.test(word))))
        ((best = q), (d = e));
    }
  return best && head(best);
}
/** metres up the line from the middle of the station to the nearest door of a train that stands there */
function atDoor(l, q, way) {
  const L = l.departures(q, transit.time(), 6),
    d = L.find((d) => d.way === way) ?? L[0];
  if (!d) return 0;
  const A = consist(l, l.kindOf(d.no), d.no, d.way).cars.flatMap((c) => (CARS[c.name].doors ?? []).map((x) => d.way * (c.at + (c.turned ? -x : x)))); // prettier-ignore
  return A.reduce((a, b) => (abs(b) < abs(a) ? b : a), 1e9) % 1e9;
}
/** on foot to the platform or pier of a station; way: to the trains that go that way */
export function put(q, way = 1) {
  if (buried(q)) return surface(q);
  let E = q.E,
    N = q.N,
    yaw = 0,
    y = 0;
  if (q.line?.water) ({ E, N, yaw, y } = head(q));
  else {
    const l = q.line,
      p = [0, 0, 0, 0, 0];
    if (l.rails) {
      const s = q.s + atDoor(l, q, way),
        m = l.doors(q, way) * way,
        [o, h] = l.track(s, way),
        off = o - m * 3.1;
      l.course.at(s, p);
      ((E = p[0] - p[3] * off), (N = p[1] + p[2] * off), (yaw = Math.atan2(-p[3] * m, p[2] * m)), (y = h + 1.1));
      const x = E - O.x,
        z = -N - O.z;
      Object.assign(play.me, { x, z });
      return play.enter('foot', { x, z, yaw, y });
    }
    l.course.at(q.s + houseAt(q), p);
    // the house stands to the right of the line when side is -1
    const m = -q.side > 0 ? 1 : -1,
      off = m * (l.apart(q.s) + 1.56 + 1.6);
    ((E = p[0] + p[3] * off), (N = p[1] - p[2] * off), (yaw = Math.atan2(-p[3] * m, p[2] * m)));
    y = railTop(l, q.s) + rise(q) + 0.05;
  }
  const x = E - O.x,
    z = -N - O.z;
  play.me.x = x;
  play.me.z = z;
  play.enter('foot', { x, z, yaw, y });
}

// ---- the mode ----
play.mode_('aboard', {
  start() {
    outside = false;
    play.offer = null;
    tellRide();
  },
  stop(next) {
    E.ride.on = next === 'foot'; // on foot the body sets it itself
    shelter();
    transit.mine = null;
    play.ride = null;
    play.tell('ride', null);
    play.hero?.aboard?.(null);
    play.hero?.stand?.();
    play.hero?.hide?.();
    me.trip = null;
    me.deep = false;
    dig(null);
  },
  step(dt) {
    const T = me.trip,
      t = hold(false, dt);
    T.roll?.(dt);
    now = T.when(t);
    if (!now) {
      // the end of the line: everybody gets off
      if (T.end) return T.end();
      const q = T.to;
      return put(q, T.way);
    }
    if (T.kind === 'train' && T.line.city) {
      // it goes under the street, or comes up again: that is in the dark
      const v = now.v,
        soon = below(T.line, now.s + v * 0.9, T.way);
      me.deep = below(T.line, now.s, T.way);
      if (soon !== me.deep && !asleep) doze(null, null);
      dig(me.deep ? T.line : null, now.s, T.way, abs(T.parts[0].at) * 2 + 22);
      if (me.deep) outside = false;
    }
    if (play.input.view && !me.deep) outside = !outside;
    if (play.input.jump && me.seat && T.kind !== 'road' && T.kind !== 'plane') up();
    if (me.want) {
      const L = seats();
      if (L.length) {
        // by the window, facing the way it goes
        const good = L.filter((q) => !q.bed && abs(q.hip[2]) > 0.9 && abs(q.hip[0]) < 6 && !(q.hip[2] * T.side < 0)),
          f = T.kind === 'train' ? (part().turned ? -1 : 1) : 1,
          list = good.filter((q) => q.f === f);
        const from = list.length ? list : good.length ? good : L,
          middle = from.length / 2;
        // the one with the best view, near the middle of the carriage
        me.seat = from.reduce(
          (a, q, i) =>
            (q.score = (q.view ?? 0.5) - Math.abs(i - middle) * 0.02 + (T.kind === 'boat' ? abs(q.hip[2]) * 0.6 : 0)) >
            (a?.score ?? -9)
              ? q
              : a,
          null,
        );
        me.want = null;
        // on a boat's bench that looks astern one looks out over the wake, not at the wall behind it
        if (T.kind === 'boat' && me.seat.f < 0) camera.cut(PI / 2 - at.a + PI);
        // on one that looks ahead over the side to the river: straight on there are seats and a roof, on an upright phone nothing else
        else if (T.kind === 'boat' && !me.seat.side && abs(me.seat.hip[2]) > 0.6)
          camera.cut(PI / 2 - at.a + Math.sign(me.seat.hip[2]) * (globalThis.innerHeight > globalThis.innerWidth ? 1.05 : 0.7));
      }
    }
    if (!me.seat) {
      walk(dt);
      if (play.mode !== 'aboard') return; // out by the open door
    } else if (T.kind !== 'road' && len(...play.input.move) > 0.6 && me.sat > 0.6) up();
    me.sat = (me.sat ?? 0) + dt;
    T.place(me.part, now, at);
    // two sat down on one seat at the same moment: one of them moves up
    if (me.seat && me.sat < 3 && play.online?.taken(...world(...me.seat.hip), true)) ((me.seat = null), (me.want = true));
    // the carriage turns, and with it who looks out of it
    turned = me.was === null || me.was === undefined ? 0 : -turn(at.a - me.was);
    if (me.on !== me.part) ((turned = 0), (me.on = me.part));
    me.was = at.a;
    const p = part(),
      s = me.seat,
      y = s ? s.hip[1] - 0.52 : (floorAt(p, me.x, me.z) ?? p.model.floor),
      q = world(s ? s.hip[0] : me.x, y, s ? s.hip[2] : me.z);
    const m = play.me;
    [m.x, m.y, m.z] = q;
    m.yaw = s ? PI / 2 - at.a + (s.side ? (s.side * PI) / 2 : s.f < 0 ? PI : 0) : view.yaw;
    const dir = T.kind === 'train' && p.turned ? -1 : 1;
    m.vx = cos(at.a) * abs(at.v) * dir;
    m.vz = -sin(at.a) * abs(at.v) * dir;
    m.vy = 0;
    if (play.ride) play.ride.speed = abs(at.v);
    body(dt, p, s);
    // tells the antialiasing what travels with the camera
    matrix(at, E.ride.matrix.elements);
    E.ride.on = true;
    // and no rain falls inside
    shelter(E.ride.matrix, [0, p.model.floor + 1.2, 0], [p.model.half, 1.35, (p.model.side ?? 1.42) * 0.98]);
    const h = T.here(now);
    if (h !== said) {
      said = h;
      // the name of a stop. "At the roadside" alone, at every red light, is none
      if (h && T.kind !== 'road' && t - (me.told ?? 0) > 5) name(h);
      me.told = t;
    }
    if (play.input.use) offer()?.go();
  },
  offer,
  camera() {
    const p = part(),
      s = me.seat,
      eye = [
        s ? s.hip[0] : me.x,
        s ? s.hip[1] + (s.sat ?? SAT) : (floorAt(p, me.x, me.z) ?? p.model.floor) + UP,
        s ? s.hip[2] : me.z,
      ],
      heading = PI / 2 - at.a;
    if (outside) {
      const long = me.trip.back ?? (me.trip.kind === 'train' ? 24 : p.model.half * (me.trip.kind === 'road' ? 3 : 2.1));
      return { at: world(0, 2.6, 0), yaw: heading + (p.turned ? PI : 0), speed: abs(at.v), back: long, up: 2.2, pitch: -0.12, fov: 56, view: 'chase', swing: 0.5, ...me.trip.outside }; // prettier-ignore
    }
    // at the window or in the door one leans out a little when one looks that way
    const off = view.yaw - heading,
      side = sin(off),
      to = eye[2] * side > 0 && abs(eye[2]) > 0.75 && abs(side) > 0.5 ? (abs(side) - 0.5) * 2 : 0;
    me.lean += (to - me.lean) * 0.12;
    if (p.model.peep && s) eye[2] += Math.sign(eye[2]) * me.lean * p.model.peep;
    else if (p.model.open || !s) eye[2] += Math.sign(eye[2] || 1) * me.lean * (s ? 0.18 : 0.12);
    // the eyes sit before the neck: else one's own shoulders fill the lower edge of the picture
    eye[0] += FORE * cos(off);
    eye[2] += FORE * side * (abs(eye[2]) > 1 && eye[2] * side > 0 ? 0.4 : 1);
    // steps, the joints of the rails, the swell
    const go = min(1, abs(at.v) / 18),
      calm = view.calm ? 0 : 1;
    eye[1] +=
      calm *
      ((me.speed && !s ? 0.018 * sin(me.step * 8.4) : 0) + (me.trip.kind === 'train' ? 0.0035 * go * sin(at.v * me.t * 1.1) : 0));
    return { at: world(eye[0], eye[1], eye[2]), eye: world(eye[0], eye[1], eye[2]), yaw: heading, speed: 0, back: p.model.peep ? 6 : 1, clear: !!p.model.peep, up: 0, fov: 62, view: 'inside', turned, swing: 0, roll: lean(at, off) }; // prettier-ignore
  },
});
const turn = (a) => a - 2 * PI * Math.round(a / (2 * PI));
const flat = { y: 0, nx: 0, ny: 1, nz: 0 },
  deck = E.ride.matrix.clone();
function body(dt, p, s) {
  me.t += dt;
  const h = play.hero;
  if (!h?.pose) return;
  const m = play.me;
  const here = [s ? s.hip[0] : me.x, s ? s.hip[1] - 0.52 : (floorAt(p, me.x, me.z) ?? p.model.floor), s ? s.hip[2] : me.z],
    yaw = m.yaw + at.a; // there x is the nose, and yaw counts from minus z
  flat.y = here[1];
  h.show?.();
  // in the axes of the carriage, or the feet would stay behind on the rails
  matrix(at, deck.elements);
  h.aboard?.(deck);
  h.place(here[0], here[1], here[2], yaw);
  h.head?.(outside);
  h.pose({ mode: s ? 'sit' : 'foot', vx: sin(yaw) * (me.speed || 0), vy: 0, vz: -cos(yaw) * (me.speed || 0), ground: () => flat, still: !outside, ...play.online?.doing }, dt); // prettier-ignore
}
function up() {
  // to the nearest place one can stand on
  const s = me.seat,
    p = part();
  let b = null;
  for (const r of rects(p)) {
    const x = max(r[0] + 0.05, min(r[2] - 0.05, s.hip[0] + (s.f || 0) * 0.2)),
      z = max(r[1] + 0.05, min(r[3] - 0.05, s.hip[2])),
      d = len(x - s.hip[0], z - s.hip[2]);
    if (!b || d < b[2]) b = [x, z, d];
  }
  if (b) [me.x, me.z] = b;
  me.seat = null;
}
/** what "use" does just now */
function offer() {
  const T = me.trip;
  if (!T || !now || asleep) return null;
  const p = part(),
    h = T.here(now);
  if (T.kind === 'plane' && h) return { id: 'off', d: 0, en: 'Get off', th: 'ลง', say: { en: `Get off: ${h.en}`, th: `ลงที่${h.th}` }, go: () => leave() }; // prettier-ignore
  if (T.kind === 'plane' && me.seat) return null; // nothing in the picture; whoever wants to walk about just walks
  if (h || (T.kind === 'train' && stands(now.v))) {
    const near = me.seat
      ? null
      : doorsOf(p, T.open?.(p, now, hold())).find((d) => len(d[0] - me.x, d[1] - me.z) < (T.kind === 'boat' ? 3 : 1.4));
    if (near) return { id: 'off', d: 0, en: 'Get off', th: 'ลง', say: h?.en ? { en: `Get off: ${h.en}`, th: `ลงที่${h.th}` } : { en: 'Get off', th: 'ลง' }, go: () => leave() }; // prettier-ignore
  }
  // on the street it stops where one likes
  if (T.kind === 'road') {
    if (stands(now.v)) return { id: 'off', d: 0, en: 'Get off', th: 'ลง', go: () => leave() };
    return T.asks ? { id: 'stop', d: 0, en: 'Ask to stop here', th: 'จอดด้วย', go: () => (T.asks?.(), (T.asks = null)) } : null;
  }
  // at a stop one wants to get off, or stays; to walk about one just walks. Not before the doors are open
  if (h?.en && (me.seat || !T.line.city || T.open(p, now, hold()))) return { id: 'off', d: 0, en: 'Get off', th: 'ลง', say: { en: `Get off: ${h.en}`, th: `ลงที่${h.th}` }, go: () => leave() }; // prettier-ignore
  if (me.seat) return { id: 'stand', d: 0, en: 'Stand up', th: 'ลุกขึ้น', go: up };
  let best = null;
  for (const s of seats()) {
    const d = len(s.hip[0] - me.x, s.hip[2] - me.z);
    // the nearest one towards which one looks
    const a = view.yaw - (PI / 2 - at.a),
      ahead = (s.hip[0] - me.x) * cos(a) + (s.hip[2] - me.z) * sin(a);
    if (d < 1.5 && (!best || d - ahead * 0.5 < best.w)) best = { s, w: d - ahead * 0.5 };
  }
  if (best) return { id: 'sit', d: 0, en: best.s.bed ? 'Lie down' : 'Sit down', th: best.s.bed ? 'นอนลง' : 'นั่ง', go: () => ((me.seat = best.s), (me.sat = 0)) }; // prettier-ignore
  return null;
}
// From anywhere on the platform one is taken to the nearest open door: whoever stands between two of them must not see the train off
play.use('transit', (m, reach) => {
  if (!transit.ready || asleep) return null;
  // whoever has just got off does not want in again: a key pressed twice must not take one along
  if (left && transit.time() - left.t < 3 && len(m.x + O.x - left.x, m.z + O.z - left.z) < 2.5) return null;
  const on = m === play.me && platform(m),
    q = doorNear(m.x, m.y, m.z, on ? RUN : reach, transit.time());
  if (!q) return null;
  const { trip } = q;
  // through the open doors of a city train one just walks in, as one walks out
  if (on && trip.line.city && q.d < 0.9 && play.mode === 'foot' && len(m.vx, m.vz) > 0.7) {
    const p = trip.parts[q.part];
    trip.place(q.part, trip.when(transit.time()), at);
    const a = world(q.x, p.model.floor, 0);
    if ((a[0] - m.x) * m.vx + (a[2] - m.z) * m.vz > 0.8 * len(a[0] - m.x, a[2] - m.z) * len(m.vx, m.vz)) return (aboard(trip, { part: q.part, x: q.x, z: q.z, keep: true }), null); // prettier-ignore
  }
  return {
    id: 'ride',
    d: on ? min(q.d, 0.2) : q.d, // it does not wait: before a word with whoever stands beside one
    en: 'Get on',
    th: 'ขึ้น',
    say: { en: `Get on: ${trip.label.en} to ${trip.to.en}`, th: `ขึ้น${trip.label.th} ไป${trip.to.th}` },
    go: () => enter(q),
  };
});

const RUN = 11; // metres to a door, no further than one gets there in time
/** through that door, or first up to it if it is a few steps away */
function enter(q) {
  const { trip, part, x, z } = q,
    go = () => aboard(trip, { part, x, z });
  if (q.d < 1.5 || trip.kind === 'boat' || play.mode !== 'foot') return go();
  const w = trip.when(transit.time());
  if (!w) return;
  trip.place(part, w, at);
  const p = trip.parts[part],
    to = world(x, p.model.floor, Math.sign(z) * 2.05),
    yaw = PI / 2 - at.a - (Math.sign(z) * PI) / 2;
  play.walkTo(to[0], to[2], yaw, () => {
    const t = transit.time(),
      w = trip.when(t);
    if (w && stands(w.v) && doorsOf(p, trip.open?.(p, w, t)).length) return go();
    play.tell('hint', { en: 'The doors have closed', th: 'ประตูปิดแล้ว' }, 3);
  }, true); // prettier-ignore
}
// ---- on a platform ----
let stood = null; // { x, z, y, p }: asked again after a metre
/** beside which track one stands on the platform: { l, q, ways, d }, or null */
function platform({ x, y, z }) {
  if (stood && len(stood.x - x, stood.z - z) < 0.7 && abs(stood.y - y) < 0.5 && stood.at === O.x) return stood.p;
  const E = x + O.x,
    N = -(z + O.z);
  let best = null;
  for (const l of transit.lines)
    for (const q of l.stations) {
      if (!l.plan || !l.course || abs(q.E - E) > 160 || abs(q.N - N) > 160) continue;
      const c = l.course.project(E, N, 40);
      if (!c || abs(c[0] - q.s) > (l.city ? 80 : 130)) continue;
      for (const way of [1, -1]) {
        const r = l.rails ? l.track(c[0], way) : null,
          left = c[1] - (r ? r[0] : l.apart(c[0]) * way), // of the track
          floor = r ? r[1] + 1.1 : railTop(l, c[0]) + rise(q);
        if (r && left * way * l.doors(q, way) > 0) continue; // on the other side of it there is no platform
        const d = abs(left);
        if (d < 1.4 || d > (r ? 8 : 6) || abs(y - floor) > 0.8) continue;
        if (best && best.l === l && best.q === q && abs(best.d - d) < 0.1) best.ways.push(way);
        else if (!best || d < best.d) best = { l, q, ways: [way], d };
      }
    }
  stood = { x, y, z, at: O.x, p: best };
  return best;
}
let due = null; // { q, way, d, until }: what comes next there, asked anew every second
const heard = { q: null, no: -1 };
// over a station of the underground: down to the trains, the side of the street says which way
play.use('metro', (m) => {
  if (!transit.ready || asleep || play.mode !== 'foot' || (left && transit.time() - left.t < 3)) return null;
  const E = m.x + O.x,
    N = -(m.z + O.z);
  for (const l of transit.lines)
    for (const q of l.stations) {
      if (!l.rails || abs(q.E - E) > 28 || abs(q.N - N) > 28 || !buried(q) || abs(m.y) > 5) continue; // not from the bridges over the street
      const c = l.course.project(E, N, 40),
        way = !c || abs(l.track(c[0], 1)[0] - c[1]) < abs(l.track(c[0], -1)[0] - c[1]) ? 1 : -1,
        w = under(q, way) ? way : -way,
        r = under(q, w);
      if (!r) continue;
      return { id: 'metro', d: 2.4, en: 'Take the underground', th: 'ลงรถไฟใต้ดิน', say: { en: `Underground: ${l.en} to ${r.to.en}`, th: `รถไฟใต้ดิน ${l.th} ไป${r.to.th}` }, go: () => straight(q, w) }; // prettier-ignore
    }
  return null;
});
play.use('platform', (m) => {
  if (!transit.ready || asleep || play.mode !== 'foot' || (left && transit.time() - left.t < 6)) return null;
  const p = platform(m);
  if (!p) return null;
  const t = transit.time();
  if (due?.q !== p.q || due.way !== p.ways[0] || t > due.until || t < due.until - 1.5)
    due = { q: p.q, way: p.ways[0], until: t + 1, d: p.l.departures(p.q, t, 12).find((d) => p.ways.includes(d.way) && d.train.to && d.train.kind !== 'freight') }; // prettier-ignore
  const { d } = due;
  if (!d) return null;
  const { to } = d.train,
    more = d.at - t,
    w = more < 400 ? train(p.l, d.no, d.way).when(t) : null,
    off = w ? (p.q.s - w.s) * d.way : 1e9; // metres it still has to go
  if (off < 1000 || more < 75) {
    // told while it can be seen coming, not of one that stands there or rolls out
    if (off > 40 && off < 1000 && abs(w.v) > 1 && !(heard.q === p.q && heard.no === d.no)) {
      ((heard.q = p.q), (heard.no = d.no));
      play.tell('hint', { en: `The train to ${to.en} is coming`, th: `ขบวนไป${to.th} กำลังเข้าสถานี` }, 5);
    }
    return null;
  }
  if (feet.bench()) return null; // one can wait sitting down
  if (!under(p.q, d.way)) return null;
  const n = Math.round(more / 60);
  return { id: 'wait', d: 2.3, en: 'Skip the wait', th: 'ไม่ต้องรอ', say: { en: `Train to ${to.en} in ${n} min: skip the wait`, th: `ขบวนไป${to.th} อีก ${n} นาที ไม่ต้องรอ` }, go: () => straight(p.q, d.way) }; // prettier-ignore
});

// on a pier from which nothing goes for a while: what the page of trains and boats can do as well, offered where one waits
let next = null, // { q, d, until }: asked anew every second
  told = null; // the pier where one has been told how long it takes
play.use('wait', (m) => {
  if (!transit.ready || asleep || play.ride || (left && transit.time() - left.t < 6)) return null;
  const E = m.x + O.x,
    N = -(m.z + O.z);
  for (const l of transit.boats || [])
    for (const q of l.stations) {
      if (q.jetty === undefined || len(q.E0 - E, q.N0 - N) > q.jetty + 40) continue;
      const h = head(q);
      if (len(h.E - E, h.N - N) > 7 || abs(h.y - m.y) > 1.6) continue;
      const t = transit.time();
      if (next?.q !== q || t > next.until || t < next.until - 1) next = { q, d: l.departures(q, t, 3).filter((d) => d.train.to)[0], until: t + 1 }; // prettier-ignore
      const { d } = next;
      if (!d) return null;
      const w = d.at - t < 240 ? boat(l, d.no, d.way).when(t) : null,
        off = w ? len(w.E - h.E, w.N - h.N) : 1e9;
      if (off < 250 || d.at - t < 60) {
        // it can be seen coming: told once, and not of one that lies there
        if (off > 40 && abs(w.v) > 0.5 && !(heard.q === q && heard.no === d.no)) {
          ((heard.q = q), (heard.no = d.no));
          play.tell('hint', { en: `The boat to ${d.train.to.en} is coming`, th: `เรือไป${d.train.to.th} กำลังมา` }, 5);
        }
        return null;
      }
      if (!under(q, d.way)) {
        const m = Math.max(1, Math.round(d.in / 60));
        if (told !== q) play.tell('hint', { en: `The next boat comes in ${m} min`, th: `เรือเที่ยวถัดไปอีก ${m} นาที` }, 5);
        told = q;
        return null;
      }
      const { to } = d.train,
        n = Math.round((d.at - t) / 60);
      return { id: 'wait', d: 2.3, en: 'Skip the wait', th: 'ไม่ต้องรอ', say: { en: `Boat to ${to.en} in ${n} min: skip the wait`, th: `เรือไป${to.th} อีก ${n} นาที ไม่ต้องรอ` }, go: () => straight(q, d.way) }; // prettier-ignore
    }
  return null;
});

// at every gate one flight, always the same: whoever stands before it can get on
play.use('gate', (m, reach) => {
  if (!transit.ready || asleep || play.mode !== 'foot') return null;
  const f = airport(m.x, m.z);
  if (!f) return null;
  const E = m.x + O.x,
    N = -(m.z + O.z),
    i = f.stands.findIndex((s) => len(s.at[0] - E, s.at[1] - N) < 26),
    to = i < 0 ? [] : journey.flightsFrom(transit.fields, f);
  if (!to.length) return null;
  const b = to[i % to.length];
  poolFor('cabin', 0);
  return { id: 'fly', d: reach, en: 'Get on', th: 'ขึ้น', say: { en: `Gate ${i + 1}: flight to ${b.en}`, th: `ประตู ${i + 1} บินไป${b.th}` }, go: () => fly(f, b) }; // prettier-ignore
});

// ---- for the interface ----
const all = () => [...transit.lines, ...(transit.boats || [])];
const stationOf = (id) => {
  for (const l of all()) for (const q of l.stations) if (`${l.id}/${q.i}` === id || q.en === id) return q;
  return null;
};
// stations of several lines at the same place are one
const group = (q) => all().flatMap((l) => (l.course || l.water ? l.stations.filter((p) => p === q || (p.en === q.en && len(p.E - q.E, p.N - q.N) < 700)) : [])); // prettier-ignore
/** what leaves there next: [{ line, name, to, in }] */
function departures(id, n = 6) {
  const q = stationOf(id),
    t = transit.time();
  if (!q) return [];
  return group(q)
    .flatMap((p) => p.line.departures(p, t, n).map((d) => ({ p, d })))
    .filter(({ d }) => d.train.to && d.train.kind !== 'freight') // one that ends here goes nowhere
    .sort((a, b) => a.d.in - b.d.in)
    .slice(0, n)
    .map(({ p, d }) => {
      const l = p.line,
        k = l.water || l.city ? l : kindOf(d.train.kind);
      return { line: l.id, name: { th: k.th, en: k.en }, to: { th: d.train.to.th, en: d.train.to.en }, in: d.in, d, p };
    });
}
function around(x, z, r = 1500) {
  const E = x + O.x,
    N = -(z + O.z),
    out = [];
  for (const l of all())
    for (const q of l.stations) {
      if (q.E === undefined) continue;
      const d = len(q.E - E, q.N - N);
      if (d < r && !out.some((o) => o.en === q.en)) out.push({ id: `${l.id}/${q.i}`, th: q.th, en: q.en, d, q });
    }
  return out.sort((a, b) => a.d - b.d);
}
// not waiting: into the one that left there last and is still under way
function straight(p, way) {
  const l = p.line,
    r = under(p, way);
  if (r) doze(() => aboard(l.water ? boat(l, r.no, way) : train(l, r.no, way), { seat: true }), { en: l.water ? l.en : `To ${r.to.en}`, th: l.water ? l.th : `ไป${r.to.th}` }); // prettier-ignore
}
/** the one that has left p that way and is not there yet, for a boat else the next that is on its way to p: { no, to }, or null */
const lately = new Map(); // station and way -> { until, r }: it is asked ten times a second
function under(p, way) {
  const id = `${p.line.id} ${p.i} ${way}`,
    t = transit.time(),
    k = lately.get(id);
  if (k && t < k.until && t > k.until - 5) return k.r;
  if (lately.size > 60) lately.clear();
  const r = last(p, way);
  lately.set(id, { until: t + 2, r });
  return r;
}
function last(p, way) {
  const l = p.line,
    t = transit.time();
  if (!l.water) {
    const d = l
      .departures(p, t - (l.city ? 1200 : 5400), 40) // a city line has twenty in as many minutes: 40 from longer ago would all have arrived
      .filter((d) => d.way === way && d.at < t - 20 && d.train.kind !== 'freight')
      .reverse()
      .find((d) => l.where(d.no, way, t));
    return d ? { no: d.no, to: d.train.to } : null;
  }
  // (a boat goes to and fro all day: the one that left last may long since have turned round and begin again at the other end)
  let past = null,
    next = null;
  for (let no = 0; no < l.boats; no++) {
    if (l.where(no, t)[0] !== way) continue;
    const A = l.ahead(no, way, t),
      here = A.find((c) => c.station === p),
      left = A.at(-1)?.in ?? 0;
    if (here) {
      if (!next || here.in < next.in) next = { no, in: here.in };
    } else if (left > 25 && (!past || left > past.left)) past = { no, left };
  }
  const q = past ?? (next && next.in < 600 ? next : null);
  return q && { no: q.no, to: l.train(q.no, way).to };
}
// at the stations where the floating train calls
function toLake(s) {
  const l = transit.lines.find((l) => l.joined),
    there = l?.plan?.tables[0].stops.some((q) => q.station?.en === s.en || q.station?.en === s.q.en),
    f = there && floating();
  if (!f) return [];
  const m = Math.max(1, Math.round(f.in / 60));
  return [{ label: f.in ? { en: `Floating train: on the Pa Sak lake in ${m} min`, th: `รถไฟลอยน้ำ ถึงเขื่อนป่าสักใน ${m} นาที` } : { en: 'Floating train: on the Pa Sak lake now', th: 'รถไฟลอยน้ำ จอดกลางเขื่อนป่าสักแล้ว' }, use: () => float(f, { en: 'The floating train', th: 'รถไฟลอยน้ำ' }) }]; // prettier-ignore
}
/** the next stop, as words, or null */
function nextStop() {
  const T = me.trip;
  if (!T || !now || (T.kind !== 'train' && T.kind !== 'boat')) return null;
  const q = T.ahead(transit.time()).find((a) => a.station?.en && a.in > 1);
  if (!q) return null;
  const m = Math.round(q.in / 60);
  return m > 1 ? { en: `Next stop: ${q.station.en}, ${m} min`, th: `ป้ายหน้า ${q.station.th} อีก ${m} นาที` } : { en: `Next stop: ${q.station.en}`, th: `ป้ายหน้า ${q.station.th}` }; // prettier-ignore
}
function menu() {
  const T = me.trip;
  if (T) {
    const t = transit.time(),
      h = now && T.here(now),
      list = [];
    if (h)
      list.push({
        label: h.en ? { en: `Get off here: ${h.en}`, th: `ลงที่นี่ ${h.th}` } : { en: 'Get off here', th: 'ลงที่นี่' },
        use: () => leave(),
      });
    list.push(me.seat ? { label: { en: 'Stand up', th: 'ลุกขึ้น' }, use: up } : { label: { en: 'Find a seat by the window', th: 'หาที่นั่งริมหน้าต่าง' }, use: () => (me.want = true) }); // prettier-ignore
    list.push(...(T.naps ?? []));
    const A = T.ahead(t)
        .map((a) => a.station)
        .filter(Boolean),
      // the next two, the great ones, and the last
      far = A.filter((q, i) => i < 2 || i === A.length - 1 || q.rank <= 2 || q.en === LAKE).slice(-7);
    for (const q of far) list.push({ label: { en: `Sleep until ${q.en}`, th: `หลับจนถึง${q.th}` }, use: () => sleep(q) });
    return list;
  }
  if (play.mode !== 'foot') return [];
  const f = airport(play.me.x, play.me.z);
  if (f) {
    poolFor('cabin', 0); // so that it is there when one gets on
    return journey
      .flightsFrom(transit.fields, f)
      .slice(0, 8)
      .map((b) => ({ label: { en: `Fly to ${b.en}`, th: `บินไป${b.th}` }, use: () => fly(f, b) }));
  }
  const [s] = around(play.me.x, play.me.z, 350),
    coaches = transit.tours?.().slice(0, s ? 5 : 11) ?? [];
  if (!s) return coaches;
  const seen = new Set();
  return departures(s.id, 8)
    .filter((q) => q.in > 70 && !seen.has(q.to.en) && under(q.p, q.d.way) && seen.add(q.to.en))
    .slice(0, 3)
    .map((q) => ({
      label: { en: `Ride to ${q.to.en} now`, th: `ไป${q.to.th}เลย` },
      use: () => straight(q.p, q.d.way),
    }))
    .concat(toLake(s))
    .concat(coaches);
}
Object.assign(transit, { fly, flight, board: departures, around, pierAt, menu, nextStop, doorNear, aboard, me, riding: () => (me.trip ? { trip: me.trip, at, now } : null) }); // prettier-ignore
play.transit = transit;
/** once a frame, also when nobody rides */
// The name of the stop stays for three seconds after one has got off, and goes at once when one walks on. The page itself gives words more time
// where pictures come slowly, and there it hung over the platform long after the train had left.
let named = null; // { words, off: seconds since one stands outside, x, z }
function name(h) {
  named = { words: { en: h.en, th: h.th }, off: 0, on: 0 };
  play.tell('hint', named.words, 4);
}
play.on('hint', (w) => named && w !== named.words && (named = null)); // somebody else speaks now
function unname(dt) {
  if (!named) return;
  const { x, z } = play.me;
  if (play.mode === 'aboard') {
    if ((named.on += dt) > 6) (play.tell('hint', '', 0), (named = null));
    return;
  }
  if (!named.off) ((named.x = x), (named.z = z));
  if ((named.off += dt) > 3 || len(x - named.x, z - named.z) > 1.2) (play.tell('hint', '', 0), (named = null));
}
export const update = (dt) => (dream(dt), unname(dt));

// ---- what gets in one's way ----
play.movers.push((x, z, r, out) => {
  if (!transit.ready) return;
  const t = transit.time();
  passing(x + O.x, -(z + O.z), r + 260, t, (kind, line, no, way, w) => {
    if (kind === 'plane') return; // they keep to their airport
    // what carries one is not in one's way
    if (me.trip && me.trip.line === line && me.trip.no === no && (kind !== 'train' || me.trip.way === way)) return;
    if (kind !== 'train') {
      const m = line.boat,
        X = w.E - O.x,
        Z = -w.N - O.z;
      if (len(X - x, Z - z) < r + m.half) out.push({ x: X, z: Z, y0: w.h - 1, y1: w.h + m.floor + (m.floor > 3 ? 0 : 0.2), yaw: w.a, hl: m.half * 0.96, hw: m.side * 0.94, v: w.v, id: line.id + no }); // prettier-ignore
      return;
    }
    const con = consist(line, line.kindOf(no), no, way);
    for (const c of con.cars) {
      const M = CARS[c.name];
      if (!M) continue;
      placeCar(line, way, w.s, c.at, M.bogies, W2);
      const X = W2.E - O.x,
        Z = -W2.N - O.z;
      if (len(X - x, Z - z) > r + M.half) continue;
      out.push({
        x: X,
        z: Z,
        y0: W2.h - 0.2,
        y1: W2.h + 3.9,
        yaw: W2.a,
        hl: M.pitch / 2,
        hw: 1.42,
        v: abs(w.v),
        id: line.id + no,
      });
    }
  });
});
const W2 = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
