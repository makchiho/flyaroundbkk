// Who else is on the train: passengers in the seats, looking out, on the phone or eating, and somebody who sells grilled chicken up and down
// the aisle. They are guests in the minds of js/th/folk like the people on the back of a pick-up. Who sits where follows from the train and
// the seat alone, and where the seller walks from the clock: the same for everybody aboard.
import { len, len3 } from '../../play/len.js';
import * as E from '../../engine.js';
import { play } from '../../play/index.js';
import { dice } from '../../play/online/clock.js';
import { world as placeIn } from './axes.js';
import { held } from '../folk/hold.js';
import { O } from '../../land/frame.js';
import { emit } from './many.js';
import { transit, hold, passing, poolFor } from './index.js';
import { train, boat } from './ride.js';
import { POSTS, mooring, doing, bollard, pieces } from './rope.js';
const { PI, floor, sin, min, max } = Math,
  // seats nearer than `near` metres fill, beyond `far` they empty, `most` at a time; a film (tools/dev/transit/clip.mjs) wants all of them
  reach = { near: 26, far: 34, most: 15 };
export { reach };
let folk = null,
  F = null; // Person, dressFor, whoIs
const seated = new Map(), // id -> { p, part, seat, trip }
  at = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0, v: 0 };
let trip = null,
  due = 0,
  seller = null,
  hand = null; // at the stern of a river boat
export const share = (kind) =>
  ({ road: 0, bus: 0.5, cool: 0.5, volt: 0.5, sleeper: 0.5, express: 0.6, railcar: 0.55, local: 0.62 })[kind] ?? 0.6;
const hash = (s) => {
  let h = 7;
  for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return h;
};
/** is that seat of a train somebody else's? */
export const taken = (key, part, i, kind) =>
  (['bus', 'coach', 'cool', 'volt', 'tail', 'raft'].includes(kind) && i === 0) || dice(hash(key), part, i, 11) < share(kind);
const small = () => E.Q.near < 2000;
export async function init() {
  const [a, b, c] = await Promise.all([import('../folk/index.js'), import('../folk/mind.js'), import('../folk/cast.js')]);
  folk = a.folk;
  F = { ...b, ...c };
  folk.carried.push(step);
}
const ROLES = ['walker', 'market', 'walker', 'keeper', 'campus', 'farmer', 'tourist', 'walker', 'market', 'office', 'giver'],
  DOES = [null, null, null, 'phone', 'phone', null, 'eat', null, 'phone', null];
function person(id, seed, role, sits) {
  let k = 0;
  const row = new Float32Array(24);
  row.set(F.dressFor(() => dice(seed, 4, k++), role, 'stand'), 12); // prettier-ignore
  row[8] = dice(seed, 5);
  row[10] = sits ? 3 : 2;
  const p = new F.Person(id, row, 0, F.whoIs(row, 12, row[8], role, folk.region?.() ?? 'central'), [0, 0, 0]);
  Object.assign(p, { a: null, ridden: true, place: [0, 0, 0], dry: true, mute: true });
  folk.minds.guests.set(id, p);
  return p;
}
function out(id) {
  const q = seated.get(id);
  if (!q) return;
  seated.delete(id);
  gone(q.p);
}
function gone(p) {
  p.gone = true;
  folk.close?.forget(p);
  folk.minds.guests.delete(p.id);
  folk.company?.held.delete(p.id);
}
// the train the player sits in, or one that is so near that one looks in at its windows
function nearest(eye, t) {
  if (play.mode === 'aboard') return transit.riding().trip;
  let best = 45,
    is = null;
  passing(eye.x + O.x, -(eye.z + O.z), 190, t, (kind, l, no, way, w) => {
    if (kind === 'plane' || Math.abs(w.v) > 14) return;
    const T = known(kind, l, no, kind === 'train' ? way : w.way);
    if (kind !== 'train') T.when(t);
    T.parts.forEach((p, i) => {
      if (!p.model.walk) return;
      T.place(i, w, at);
      const d = len(at.E - O.x - eye.x, -at.N - O.z - eye.z);
      if (d < best) ((best = d), (is = T));
    });
  });
  return is;
}
const trips = new Map();
function known(kind, l, no, way) {
  const key = `${l.id}:${no}:${way}`;
  if (trips.size > 30) trips.clear();
  return trips.get(key) ?? trips.set(key, (kind === 'train' ? train : boat)(l, no, way)).get(key);
}
function empty() {
  for (const id of [...seated.keys()]) out(id);
  if (seller) (gone(seller.p), (seller = null));
  if (hand) (gone(hand.p), (hand = null));
}
const aisled = (T) => T.parts.map((p, i) => [p, i]).filter(([p]) => /^third|^railcar|^trailer/.test(p.name));
const seatsOf = (p) => p.model.seats || poolFor(p.name, 0)?.seats || [];
// who should be there: the nearest seats round the eye, but never the player's own
function fill(eye, w) {
  const T = trip,
    mine = play.mode === 'aboard' && transit.riding()?.trip.key === T.key ? transit.me.seat : null,
    want = [];
  T.parts.forEach((p, i) => {
    if (!p.model.walk) return;
    T.place(i, w, at);
    if (len(at.E - O.x - eye.x, -at.N - O.z - eye.z) > p.model.half + reach.far) return;
    seatsOf(p).forEach((s, n) => {
      const id = `${T.key} ${i} ${n}`;
      if ((!s.crew && !taken(T.key, i, n, p.name)) || (mine && s === mine && i === transit.me.part)) return;
      const q = placeIn(at, s.hip[0], s.hip[1], s.hip[2]),
        d = len3(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z);
      if (play.online?.taken(...q)) return; // a friend sits there
      if (len(q[0] - eye.x, q[2] - eye.z) < 0.3 || d > (seated.has(id) ? reach.far : reach.near)) return;
      want.push([s.crew ? 0 : d, id, i, n, s]);
    });
  });
  want.sort((a, b) => a[0] - b[0]);
  want.length = min(want.length, small() ? 5 : reach.most);
  const ids = new Set(want.map((q) => q[1]));
  for (const id of seated.keys()) if (!ids.has(id)) out(id);
  for (const [, id, part, n, seat] of want) {
    if (seated.has(id)) continue;
    const seed = hash(T.key) + part * 977 + n * 31,
      role = ROLES[floor(dice(seed, 1) * ROLES.length)],
      p = person(id, seed, role, true);
    p.base = seat.crew ? 'steer' : DOES[floor(dice(seed, 2) * DOES.length)];
    if (T.line?.city && p.base === 'eat') p.base = 'phone'; // nobody eats on the trains of the city
    p.seat = seat.hip[1] - 0.09 - T.parts[part].model.floor;
    seated.set(id, { p, part, seat, seed });
  }
}
// the seller goes from end to end and back, a few steps and a pause: [part, x in its axes, which way, share of a walk, seconds of this pause]
const STEP = 1.55,
  TURN = 5.2; // seconds for a bay: so much of it walking
function stroll(T, t) {
  const L = aisled(T);
  if (!L.length) return null;
  const long = 14.4,
    bays = floor(long / STEP),
    all = bays * L.length,
    n = floor(t / TURN),
    u = t - n * TURN,
    go = 2.1,
    k = min(1, u / go),
    tri = (q) => {
      const r = ((q % (2 * all)) + 2 * all) % (2 * all);
      return r < all ? r : 2 * all - r;
    },
    a = tri(n),
    b = tri(n + 1),
    x = a + (b - a) * k * k * (3 - 2 * k),
    c = min(L.length - 1, floor(x / bays)),
    [p, i] = L[c],
    along = long / 2 - (x - c * bays) * STEP; // from the front of the carriage backwards
  return { part: i, x: p.turned ? -along : along, way: b > a ? -1 : 1, go: u < go ? sin(k * PI) : 0, rest: u - go, n };
}
/** where on that train the seller is at t */
export const selling = (T, t) => stroll(T, t + dice(hash(T.key), 6) * 600);
const CALLS = [
  { th: 'ไก่ย่างร้อนๆ จ้า ไก่ย่าง ข้าวเหนียว', en: 'Hot grilled chicken! Chicken and sticky rice!' },
  { th: 'ไก่ย่างไหมจ๊ะ ไม้ละสามสิบ', en: 'Grilled chicken? Thirty baht a stick.' },
  { th: 'ข้าวเหนียวไหมจ๊ะ ห่อละสิบบาท', en: 'Sticky rice? Ten baht a bag.' },
];
/** once a frame, before everybody's pose is worked out */
function step(dt, eye) {
  const t = hold(false, dt),
    near = nearest(eye, t);
  if (near?.key !== trip?.key) (empty(), (trip = near), (due = 0));
  if (!trip) return;
  const w = trip.when(t);
  if (!w) return;
  if ((due -= dt) <= 0) {
    due = 0.5;
    fill(eye, w);
  }
  let on = -1;
  const v = play.mode === 'aboard' ? play.me : null;
  for (const { p, part, seat, seed } of seated.values()) {
    if (part !== on) (trip.place(part, w, at), (on = part));
    const [x, , z] = placeIn(at, seat.hip[0], seat.hip[1], seat.hip[2]),
      fl = placeIn(at, seat.hip[0], trip.parts[part].model.floor, seat.hip[2]);
    p.x = x;
    p.z = z;
    p.y = fl[1];
    p.yaw = p.home = PI / 2 - at.a + (seat.side ? (seat.side * PI) / 2 : seat.f < 0 ? PI : 0);
    p.place = [p.x, p.y, p.z];
    p.along = !!v; // see js/th/folk/close.js
    p.lit = 1;
    // now and then out of the window, at the seller, or at whoever has just sat down opposite
    const g = floor(t / 7 + dice(seed, 8) * 7),
      r = dice(seed, 9, g);
    if (seat.crew) {
      // whoever steers looks ahead
      p.eyes = placeIn(at, seat.hip[0] + 40, 1.6, (dice(seed, 10, g) - 0.5) * 16).slice(0, 3);
      p.eyesFor = 1;
    } else if (r < 0.55) {
      const o = placeIn(at, seat.hip[0] + (dice(seed, 10, g) - 0.3) * 18 * (seat.f || 1), 1.4, Math.sign(seat.hip[2]) * 14);
      p.eyes = [o[0], o[1], o[2]];
      p.eyesFor = 1;
    } else if (r > 0.93 && v && p.d < 5) p.see(v.x, v.y + 1.1, v.z, 1);
    else if (r > 0.8 && seller && len(seller.p.x - p.x, seller.p.z - p.z) < 6) p.see(seller.p.x, seller.p.y + 1.4, seller.p.z, 1);
  }
  sell(dt, t, w, eye, v);
  moor(dt, t, w, eye, v);
}
function sell(dt, t, w, eye, v) {
  const q = trip.kind === 'train' ? selling(trip, t) : null;
  if (!q) return;
  trip.place(q.part, w, at);
  const part = trip.parts[q.part],
    [x, y, z] = placeIn(at, q.x, part.model.floor, 0),
    d = len(x - eye.x, z - eye.z);
  if (d > reach.far) {
    if (seller) (gone(seller.p), (seller = null));
    return;
  }
  if (!seller) {
    const seed = hash(trip.key) + 5;
    seller = { p: person(trip.key + ' seller', seed, 'market', false), said: -1 };
    seller.p.base = 'bowl';
    folk.company?.held.set(seller.p.id, []);
  }
  const { p } = seller,
    ahead = PI / 2 - at.a + (part.turned ? PI : 0) + (q.way < 0 ? PI : 0),
    // in the pause towards the benches, to one side and the other
    aside = q.rest > 0 ? (q.n & 1 ? 1 : -1) * 1.15 * max(0, min(1, q.rest / 0.6, (TURN - 2.1 - q.rest) / 0.5)) : 0;
  Object.assign(p, { x, y, z, go: q.go, speed: 0.95 * q.go, place: [x, y, z], along: !!v });
  p.yaw = p.home = ahead + aside;
  p.steps += (p.speed * dt) / 1.1;
  if (v && p.d < 3.2 && q.rest > 0) p.see(v.x, v.y + 1.2, v.z, 1);
  if (q.rest > 0.2 && seller.said !== q.n && q.n % 3 === 0) {
    seller.said = q.n;
    if (p.d < 12) folk.say(p, CALLS[floor(q.n / 3) % CALLS.length]);
  }
}
// the hand at the stern: under way they stand in the middle and look out, at a pier they hold the rope (rope.js)
function moor(dt, t, w, eye, v) {
  const post = trip.kind === 'boat' && POSTS[trip.parts[0].name];
  if (!post) return;
  trip.place(0, w, at);
  const m = mooring(trip.line, trip.no, t),
    q = doing(m),
    c = Math.cos(at.a),
    s = sin(at.a),
    b = m && bollard(m.station, at.E + c * post.work[0], at.N + s * post.work[0]),
    // which side the pier is on: z of a boat runs to its right
    side = b ? Math.sign((b[0] - at.E) * s - (b[1] - at.N) * c) || 1 : 1,
    k = q.work,
    floor_ = trip.parts[0].model.floor,
    [x, y, z] = placeIn(at, post.rest[0] + (post.work[0] - post.rest[0]) * k, floor_, side * post.work[1] * k);
  if (len(x - eye.x, z - eye.z) > reach.far) {
    if (hand) (gone(hand.p), (hand = null));
    return;
  }
  if (!hand) {
    hand = { p: person(trip.key + ' stern', hash(trip.key) + 11, 'keeper', false) };
    folk.company?.held.set(hand.p.id, []);
  }
  const { p } = hand,
    ahead = PI / 2 - at.a,
    // looks aft, and to the pier when it comes; in between one turns
    to = ahead + (side > 0 ? 1 : -1) * (PI - (PI / 2) * k);
  Object.assign(p, { x, y, z, go: q.walk * 0.6, speed: 0.5 * q.walk, place: [x, y, z], along: !!v });
  p.yaw = p.home = to;
  p.steps += (p.speed * dt) / 1.1;
  p.base = q.line > 0.02 || (k > 0.9 && m.in < 9 && m.left > 0) ? 'tray' : null;
  hand.line = null;
  if (b && k > 0.9) {
    const Y = at.h + b[3] - 0.04,
      end = [b[0] - O.x, Y, -b[1] - O.z];
    p.see(end[0], end[1], end[2], 1);
    hand.line = { end, ...q, holds: m.left > 0.7 };
  }
}
function drawRope() {
  const p = hand?.p,
    l = hand?.line;
  if (!l || !p.body || !(p.shown > 0.3)) return;
  const R = held('tray', p.body, 'R')[3],
    L = held('tray', p.body, 'L')[3],
    pool = poolFor('rope', 0),
    ring = poolFor('coil', 0);
  if (pool) for (const [x, y, z, a, pitch] of pieces(R, l.end, l.line, l.taut, l.thrown)) emit(pool, x, y, z, a, pitch, 0, 0, 1, 0.4, 0, 0); // prettier-ignore
  if (!ring) return;
  if (l.holds) emit(ring, L[0], L[1] - 0.12, L[2], PI / 2 - p.yaw, 0, 1.35, 0, 1, 0.4, 0, 0);
  if (l.line > 0.98) emit(ring, l.end[0], l.end[1] - 0.08, l.end[2], 0, 0.1, 0, 0, 1, 0.4, 0, 0);
}
/** the basket in the seller's hands, once the pose is known */
export function draw() {
  drawRope();
  const p = seller?.p;
  if (!p?.body || !(p.shown > 0.3)) return;
  const pool = poolFor('basket', 0);
  if (!pool) return;
  const L = held('tray', p.body, 'L')[3],
    R = held('tray', p.body, 'R')[3];
  emit(
    pool,
    (L[0] + R[0]) / 2 + sin(p.yaw) * 0.09,
    (L[1] + R[1]) / 2 + 0.05,
    (L[2] + R[2]) / 2 - Math.cos(p.yaw) * 0.09,
    PI / 2 - p.yaw,
    0,
    0,
    0,
    p.along ? 5 : 1, // 4: it goes with the player
    0.3,
    0,
    0,
  );
}
export const crowd = () => ({
  seated: seated.size,
  seller: seller && [...seller.p.place],
  hand: hand && { at: [...hand.p.place], ...hand.line },
  trip: trip?.key,
});
