// Several players in the same train or boat: it runs by the shared clock, so all they need to tell each other is which one and where in there.
// Fills in js/play/online's two questions: aboard() who asks where I am, carrier(id) where that carriage is just now.
//   the number of a carriage: line 12 bits, train 14, way 1, part 5; lines from 256 on are flights, two airports each (journey.js)
import * as THREE from 'three';
import { play } from '../../play/index.js';
import { matrix } from './axes.js';
import { transit, hold } from './index.js';
import { train, boat, flight, drawFlight, aboard as enter } from './ride.js';
import * as journey from './journey.js';
const all = () => [...transit.lines, ...(transit.boats || [])],
  LONG = 1 << 14,
  mod = (a, n) => ((a % n) + n) % n;
export function pack(line, no, way, part) {
  const i = all().indexOf(line);
  return i < 0 || i > 254 ? null : ((i << 20) | (mod(no, LONG) << 6) | ((way > 0 ? 1 : 0) << 5) | part) >>> 0;
}
/** which train that is among those under way at t: the number of a train goes on for ever, so the nearest one to now is meant */
export function unpack(id, t) {
  if (id >>> 20 > 255) {
    const [a, b] = transit.fields ? journey.unpack(transit.fields, (id >>> 20) - 256) : [];
    return a && b ? { a, b, no: nearest((id >> 6) & (LONG - 1), journey.nextFrom(t)), part: id & 31 } : null;
  }
  const line = all()[id >>> 20],
    way = (id >> 5) & 1 ? 1 : -1;
  if (!line || (!line.water && !line.plan)) return null;
  const now = line.water ? 0 : Math.floor((t - line.plan.phase) / line.plan.H),
    low = (id >> 6) & (LONG - 1);
  return { line, no: nearest(low, now), way, part: id & 31 };
}
const nearest = (low, now) => now + mod(low - now + LONG / 2, LONG) - LONG / 2;
const trips = new Map(), // id -> { trip, m, at, t }
  AT = () => ({ E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0, v: 0 });
/** its matrix in the scene now, or null when it does not run or its line has not been read here */
export function carrier(id) {
  const t = hold();
  let q = trips.get(id);
  if (!q) {
    const u = unpack(id, t);
    if (!u) return null;
    if (trips.size > 40) trips.clear();
    trips.set(
      id,
      (q = {
        trip: u.a ? flight(u.a, u.b, u.no) : (u.line.water ? boat : train)(u.line, u.no, u.way),
        part: u.part,
        m: new THREE.Matrix4(),
        at: AT(),
        seen: 0,
      }),
    );
  }
  q.seen = t;
  const w = q.trip.when(t);
  if (!w || !q.trip.parts[q.part]) return null;
  q.trip.place(q.part, w, q.at);
  matrix(q.at, q.m.elements);
  return q.m;
}
const inv = new THREE.Matrix4(),
  p = new THREE.Vector3();
/** where I am, in the axes of my carriage; null on foot, and in what the others cannot know: a songthaew of my own street */
export function aboard() {
  if (play.mode !== 'aboard') return null;
  const T = transit.riding()?.trip;
  if (!T || T.kind === 'road' || T.kind === 'lift') return null;
  const { me } = transit,
    id = T.kind === 'plane' ? packFlight(T) : pack(T.line, T.no, T.kind === 'boat' ? 1 : T.way, me.part),
    m = id === null ? null : carrier(id);
  if (!m) return null;
  p.set(play.me.x, play.me.y, play.me.z).applyMatrix4(inv.copy(m).invert());
  // against its forward axis, as js/play/online/others.js puts it together again
  return { id, x: p.x, y: p.y, z: p.z, yaw: play.me.yaw - Math.atan2(m.elements[0], -m.elements[2]), sits: !!me.seat };
}
/** into that carriage or onto that boat, beside somebody who stands there at x, z; false when it is not under way here */
export function board(id, x, z) {
  if (!carrier(id)) return false;
  const { trip, part } = trips.get(id);
  return enter(trip, { part, x: x - 0.8, z });
}
const packFlight = (T) => (((256 + journey.pack(transit.fields, T.a, T.b)) << 20) | (mod(T.no, LONG) << 6) | 32) >>> 0;
/** flights that only others sit in: nobody but they would know of the plane */
export function draw(eye, t) {
  for (const q of trips.values())
    if (q.trip.kind === 'plane' && t - q.seen < 1 && q.trip.key !== transit.mine) drawFlight(q.trip, t, false);
}
export function init() {
  const put = () => play.online && Object.assign(play.online, { aboard, carrier, board });
  put() || play.on('mode', put);
}
