// Songthaews, tuk-tuks and the old open buses of the street, to wave down and ride along in: they drive where the traffic takes them (js/traffic/sim.js), and stop
// when one asks. While the player sits in one, the traffic moves on before the camera is set, not after it, so that
// nothing trembles.
import { play } from '../../play/index.js';
import { SPECS } from '../../play/vehicles-specs.js';
import { O } from '../../land/frame.js';
import { transit, poolFor } from './index.js';
import { emit } from './many.js';
import { SEATS, WALK, FLOOR, DOOR } from './bus.js';
import { aboard, off } from './ride.js';
const { cos, sin, hypot, abs, min, max, PI } = Math,
  SOFT = 1.9; // how hard it brakes for somebody at the roadside, m/s2
// the benches: as in js/play/vehicles-specs.js, but one looks across, and nobody sits at the wheel
const bench = (id) =>
  SPECS[id].seats
    .slice(id === 'tuktuk' ? 1 : 2)
    .map(({ hip: [x, y, z] }) => ({ hip: [x, y + 0.02, z], f: id === 'tuktuk' ? 1 : 0, side: id === 'tuktuk' ? 0 : -Math.sign(z), view: x > -1.2 ? 0.6 : 1 })); // prettier-ignore
const KIND = {
  pickup: {
    label: { th: 'สองแถว', en: 'Songthaew' },
    model: { half: 2.7, side: 0.86, floor: 0.68, open: true, seats: bench('songthaew'), walk: [[-2.75, -0.3, -1.0, 0.3]], doors: null, door: [-2.75, 0.3] }, // prettier-ignore
  },
  tuk: {
    label: { th: 'ตุ๊กตุ๊ก', en: 'Tuk-tuk' },
    model: { half: 1.5, side: 0.7, floor: 0.36, open: true, seats: bench('tuktuk'), walk: [[-0.5, -0.45, -0.3, 0.45]], doors: null, door: [-0.4, 0.45] }, // prettier-ignore
  },
};
KIND.bus = {
  label: { th: 'รถเมล์', en: 'Bus' },
  name: 'bus', // its passengers are those of js/th/transit/riders.js
  model: { half: 5.9, side: 1.2, floor: FLOOR, open: true, seats: SEATS, walk: WALK, doors: null, door: DOOR },
};
const kindOf = (v) =>
  v.k === 'bus' ? (v.vr === 1 ? KIND.bus : null) : v.k === 'tuk' ? KIND.tuk : v.k === 'pickup' && v.vr === 2 ? KIND.pickup : null;
let Tr = null, // js/traffic.js
  folk = null,
  mine = null, // the vehicle one sits in
  wants = null, // one that has been waved to: { v, t }
  off_ = false; // asked to stop
const pose = [0, 0, 0, 0];
const NOWHERE = { th: 'ที่ที่ถนนพาไป', en: 'wherever the road goes' };
let count = 0;
// the places that nobody has taken: those on the benches are guests of js/th/folk/aboard.js
function free(v, seats) {
  const taken = [];
  for (const p of folk?.minds?.guests.values() ?? [])
    if (p.berth && hypot(p.x - (v.x + v.rx) / 2, -p.z - (v.y + v.ry) / 2) < 3.4) taken.push(p.berth);
  const room = (q) => min(9, ...taken.map(([x, left]) => hypot(q.hip[0] - x, q.hip[2] + left)));
  const best = max(...seats.map(room));
  return seats.filter((q) => room(q) > min(0.45, best - 0.01));
}
function trip(v) {
  const k = kindOf(v),
    model = k.name ? k.model : { ...k.model, seats: free(v, k.model.seats) },
    W = { v: 0, E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
  return {
    kind: 'road',
    // the same people sit in a bus when one gets on again
    key: k.name ? `road bus ${Math.floor(v.sd * 1e6)}` : `road ${++count}`,
    car: v,
    line: { id: 'road', stations: [], en: k.label.en, th: k.label.th },
    no: count,
    way: 1,
    label: k.label,
    to: NOWHERE,
    parts: [{ name: k.name ?? 'road', model, at: 0, turned: false }],
    roll: (dt) => Tr.roll(dt),
    when: () => (alive(v) ? body(v, W) : null),
    place: (i, w, out) => Object.assign(out, w),
    here: (w) => (abs(w.v) < 0.25 ? { th: 'ริมถนน', en: 'at the roadside', E: w.E, N: w.N } : null),
    ahead: () => [],
    next: () => [],
    beside,
    asks: off_ ? null : ask,
    end: () => ((mine = null), off(beside())),
  };
}
// whoever tidies up the streets does not see that somebody sits in it: back into the row
function alive(v) {
  const { sim } = Tr;
  if (sim.cars.has(v)) return true;
  const w = v.lane?.way;
  if (!w || w.dead || !w.on || v.p >= w.len) return false;
  const go = v.v;
  if (v.lane.q.includes(v)) sim.cars.add(v);
  else sim.join(v);
  v.v = go;
  return true;
}
// where it is in this frame, as js/traffic.js will draw it: it steps thirty times a second and rolls straight on in between
function body(v, W) {
  const go = v.v * Tr.lag,
    slope = (v.h - v.rh) / v.wb,
    x = (v.x + v.rx) / 2 + cos(v.an) * go,
    y = (v.y + v.ry) / 2 + sin(v.an) * go,
    h = (v.h + v.rh) / 2;
  W.E = x + O.x;
  W.N = y - O.z;
  W.h = h + Tr.tarmac(x, y, h);
  W.a = v.an;
  W.pitch = Math.atan(slope);
  W.roll = -(v.roll || 0);
  W.v = v.v;
  return W;
}
/** beside it, on the pavement's side: { x, y, z, yaw } */
function beside(v = mine ?? wants?.v) {
  // traffic keeps left
  const c = cos(v.an),
    s = sin(v.an),
    d = v.W / 2 + 0.75,
    back = v.k === 'bus' ? DOOR[0] : v.k === 'tuk' ? -0.2 : -v.wb / 2 - 0.6;
  return { x: (v.x + v.rx) / 2 + c * back - s * d, z: -((v.y + v.ry) / 2 + s * back + c * d), y: v.h, yaw: PI / 2 - v.an };
}
const ask = () => (off_ = true);
// brakes gently, and stands for as long as it takes
function stop(v) {
  v.v00 ??= v.v0;
  if (v.v < 0.9) v.held = 0.4;
  else v.v0 = v.v / (1 + SOFT / v.a) ** 0.25;
}
function go(v) {
  if (v.v00) ((v.v0 = max(v.v0, v.v00)), delete v.v00);
}
/** gets on */
export function take(v) {
  mine = v;
  wants = null;
  off_ = false;
  v.held = 0;
  if (!aboard(trip(v), { part: 0, seat: true })) mine = null;
  go(v);
}
const W0 = { v: 0, E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
/** the bus one sits in, with an inside; that of the traffic stays away meanwhile */
export function draw() {
  if (mine?.k !== 'bus') return;
  const p = poolFor('bus', 0);
  mine.own = !!p;
  if (!p) return;
  const w = body(mine, W0);
  emit(
    p,
    w.E - O.x,
    w.h,
    -w.N - O.z,
    w.a,
    w.pitch,
    w.roll,
    0,
    5 | (mine.br > 0.5 ? 8 : 0),
    mine.sd * 255,
    (mine.run ?? 0) % 500,
    0,
  );
}
/** once a frame */
export function update(dt) {
  if (!Tr) return;
  const T = play.mode === 'aboard' ? transit.riding()?.trip : null;
  if (mine && T?.car !== mine) (go(mine), (mine.own = false), (mine = null), (off_ = false));
  if (mine && off_) stop(mine);
  if (!wants) return;
  const { v } = wants;
  wants.t += dt;
  const d = hypot(v.x - play.me.x, -v.y - play.me.z);
  if (!Tr.sim.cars.has(v) || wants.t > 25 || (d > 22 && wants.t > 6) || play.mode !== 'foot') return (go(v), (wants = null));
  stop(v);
}
// one near by that comes this way or stands
function near(m, most) {
  let best = null;
  for (const v of Tr.sim.cars) {
    if (!kindOf(v) || v.an === undefined) continue;
    const dx = m.x - v.x,
      dy = -m.z - v.y,
      d = hypot(dx, dy);
    if (d > most || abs(v.h - m.y) > 3) continue;
    // past already?
    const ahead = dx * cos(v.an) + dy * sin(v.an);
    if (v.v > 1 && ahead < (v.v * v.v) / (2 * SOFT) - 4) continue;
    if (!best || d < best.d) best = { v, d };
  }
  return best;
}
export async function init() {
  Tr = await import('../../traffic.js');
  folk = (await import('../folk/index.js')).folk;
  play.use('songthaew', (m, reach) => {
    if (play.mode !== 'foot') return null;
    const q = near(m, 38);
    if (!q) return null;
    if (q.v.k === 'bus') poolFor('bus', 0); // so that it is there when one gets on
    const { v } = q,
      k = kindOf(v),
      b = beside(v),
      d = min(hypot(b.x - m.x, b.z - m.z), abs(q.d - 1));
    if (v.v < 0.3 && d < reach + 1.2)
      return {
        id: 'ride',
        d,
        en: 'Get on',
        th: 'ขึ้น',
        say: { en: `Get on the ${k.label.en.toLowerCase()}`, th: `ขึ้น${k.label.th}` },
        go: () => take(v),
      };
    if (wants?.v === v || v.v < 0.3) return null;
    return { id: 'wave', d: min(reach, 1.4), en: 'Wave it down', th: 'โบกเรียก', say: { en: `Wave down the ${k.label.en.toLowerCase()}`, th: `โบกเรียก${k.label.th}` }, go: () => ((wants = { v, t: 0 }), play.hero?.wave?.()) }; // prettier-ignore
  });
}
export const state = () => ({ mine, wants, asked: off_ });
export const about = (r = 200) => [...Tr.sim.cars].filter((v) => kindOf(v) && hypot(v.x - play.me.x, v.y + play.me.z) < r);
