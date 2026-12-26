// Together in one train or boat (js/th/transit/). Everybody has the same one at the same place at the same time, so nothing is sent but its number
// and the place in there. Fills play.online.carrier and aboard, see SEAMS.md; costs nothing while nobody rides.
//   number, 32 bits: 7 which line (64 and up: boats), 1 which way, 5 which carriage, 19 which train of the line
import * as THREE from 'three';
import { play } from '../index.js';
const NO = 2 ** 19,
  BOATS = 64,
  wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)),
  at = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0, v: 0 },
  M = new THREE.Matrix4(),
  p = new THREE.Vector3(),
  trips = new Map(); // number -> what train() or boat() of transit/ride.js make
let kit = null; // { train, boat, hold, matrix }, once somebody needs it
function tools() {
  if (kit) return kit.train ? kit : null;
  kit = {};
  Promise.all(['ride', 'index', 'axes'].map((n) => import(`../../th/transit/${n}.js`))).then(
    ([r, i, a]) => (kit = { train: r.train, boat: r.boat, hold: i.hold, matrix: a.matrix }),
    (e) => console.error('online aboard', e.stack || e),
  );
  return null;
}
export function number(trip, part) {
  const T = play.transit,
    b = trip.kind === 'boat',
    line = (b ? T.boats : T.lines)?.indexOf(trip.line) ?? -1;
  if (line < 0 || line >= BOATS || part > 31) return null;
  // a boat turns round and stays the same boat: its way is not part of the number
  const no = ((trip.no % NO) + NO) % NO;
  return ((line + (b ? BOATS : 0)) * 2 ** 25 + (!b && trip.way > 0 ? 2 ** 24 : 0) + part * NO + no) >>> 0;
}
// the whole number of a train from its last 19 bits: the one that runs about now
function whole(no, line, t) {
  const about = Math.round(t / line.plan.H);
  return no + NO * Math.round((about - no) / NO);
}
export function find(id, t) {
  let q = trips.get(id);
  if (q) return q;
  const T = play.transit,
    l = id >>> 25,
    way = (id >>> 24) & 1 ? 1 : -1,
    part = (id >>> 19) & 31,
    no = id % NO,
    line = l < BOATS ? T?.lines?.[l] : T?.boats?.[l - BOATS];
  if (!line || (l < BOATS && !(line.course && line.plan))) return null; // not read yet: too far away to be seen
  if (l >= BOATS && no >= line.boats) return null;
  const trip = l < BOATS ? kit.train(line, whole(no, line, t), way) : kit.boat(line, no, way);
  if (!trip.parts[part]?.model) return null;
  if (trips.size > 60) trips.clear();
  trips.set(id, (q = { trip, part }));
  return q;
}
/** where that carriage is in this picture: a matrix to scene metres, good until the next call, or null */
export function carrier(id) {
  if (!play.transit?.ready || !tools()) return null;
  const t = kit.hold(),
    q = find(id, t),
    w = q?.trip.when(t);
  if (!w) return null;
  q.trip.place(q.part, w, at);
  kit.matrix(at, M.elements);
  return M;
}
const mine = { id: 0, x: 0, y: 0, z: 0, yaw: 0, sits: false };
/** and where I am in the one I ride in */
export function aboard() {
  if (play.mode !== 'ride') return null;
  const r = play.transit?.riding?.();
  if (!r?.now || !tools()) return null;
  const { me } = play.transit,
    id = number(r.trip, me.part);
  if (id === null) return null;
  kit.matrix(r.at, M.elements);
  p.set(play.me.x, play.me.y, play.me.z).applyMatrix4(M.invert());
  return Object.assign(mine, { id, x: p.x, y: p.y, z: p.z, yaw: wrap(play.me.yaw - Math.PI / 2 + r.at.a), sits: !!me.seat });
}
