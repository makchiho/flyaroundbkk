// Songthaews, tuk-tuks and the old open buses of the street, to wave down and ride along in: they drive where the traffic takes them (js/traffic/sim.js), and stop
// when one asks. While the player sits in one, the traffic moves on before the camera is set, not after it, so that
// nothing trembles.
import { play, solid, camera } from '../../play/index.js';
import { SPECS } from '../../play/vehicles-specs.js';
import { O, geo } from '../../land/frame.js';
import { transit, poolFor } from './index.js';
import { emit } from './many.js';
import { SEATS, WALK, FLOOR, DOOR } from './bus.js';
import { aboard, off, doze } from './ride.js';
import { COACH } from './coach.js';
import { COOL } from './cool.js';
import { livery } from './kinds.js';
import { CITIES, lay, townAt, bound, ways, kerb } from './cities.js';
import { land } from '../../land/index.js';
import { old } from '../../land/height.js';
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
// Ayutthaya's: two benches along the sides
KIND.frog = {
  label: { th: 'ตุ๊กตุ๊กหัวกบ', en: 'Frog-nose tuk-tuk' },
  model: { half: 1.5, side: 0.7, floor: 0.4, open: true, seats: [[-1.0, -1, 1], [-0.42, -1, 0.8], [-0.42, 1, 0.6], [-1.08, 1, 0.5]].map(([x, s, view]) => ({ hip: [x, 0.6, s * 0.42], f: 0, side: -s, view, sat: 0.72 })), walk: [[-1.4, -0.2, 0, 0.2]], doors: null, door: [-1.5, 0.2] }, // prettier-ignore
};
KIND.bus = {
  label: { th: 'รถเมล์', en: 'Bus' },
  name: 'bus', // its passengers are those of js/th/transit/riders.js
  model: { half: 5.9, side: 1.2, floor: FLOOR, open: true, seats: SEATS, walk: WALK, doors: null, door: DOOR },
};
// the coach between the cities
KIND.coach = { label: { th: 'รถทัวร์', en: 'Coach' }, name: 'coach', model: COACH.coach };
// the cooled ones of the city, and the electric ones
KIND.cool = { label: { th: 'รถเมล์ปรับอากาศ', en: 'Air-conditioned bus' }, name: 'cool', model: COOL.cool };
KIND.volt = { label: { th: 'รถเมล์ไฟฟ้า', en: 'Electric bus' }, name: 'volt', model: COOL.volt };
const BUSES = [null, KIND.bus, KIND.cool, KIND.volt, KIND.coach]; // by the variant in js/traffic/sim.js
// a coach of the long roads stops for nobody in the middle of Bangkok: there one waves to the buses of the city
const waved = (v) => kindOf(v) && !(v.vr === 4 && v.k === 'bus' && old(v.x + O.x, v.y - O.z));
const kindOf = (v) =>
  v.k === 'bus'
    ? (BUSES[v.vr] ?? null)
    : v.k === 'tuk'
      ? v.m === 'frog'
        ? KIND.frog
        : KIND.tuk
      : v.k === 'pickup' && v.vr === 2
        ? KIND.pickup
        : null;
let Tr = null, // js/traffic.js
  folk = null,
  mine = null, // the vehicle one sits in
  wants = null, // one that has been waved to: { v, t }
  off_ = false, // asked to stop
  gape = 0; // how far the doors of a cooled bus stand open, 0 to 1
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
  const tour = k === KIND.coach ? (journey ??= { from: townHere(), to: bound(townHere(), v.sd), t: 0, there: false }) : null;
  return {
    kind: 'road',
    // the same people sit in a bus when one gets on again
    key: tour ? `road coach ${tour.from?.id} ${tour.to.id}` : k.name ? `road bus ${Math.floor(v.sd * 1e6)}` : `road ${++count}`,
    car: v,
    line: { id: 'road', stations: [], en: k.label.en, th: k.label.th },
    no: count,
    way: 1,
    side: tour ? -1 : 0, // away from the traffic
    label: k.label,
    to: tour?.to ?? NOWHERE,
    parts: [{ name: k.name ?? 'road', model, at: 0, turned: false }],
    roll: (dt) => (Tr.roll(dt), tour && travel(tour, dt)),
    when: () => {
      if (alive(v)) return body(v, W);
      if (!tour || !W.E) return null;
      // the road it was on is gone: the journey goes on all the same
      if (!tour.asleep) tour.there ? arrive(tour) : cross(tour);
      return W;
    },
    place: (i, w, out) => Object.assign(out, w),
    here: (w) => (abs(w.v) < 0.25 ? { E: w.E, N: w.N } : null),
    ahead: () => [],
    next: () => [],
    beside: () => ashore(v),
    asks: off_ ? null : ask,
    naps:
      tour && !tour.there
        ? [{ label: { en: `Sleep until ${tour.to.en}`, th: `หลับจนถึง${tour.to.th}` }, use: () => (tour.t = LEG + 1) }]
        : null,
    end: () => {
      const to = ashore(v);
      mine = journey = null;
      off(to);
    },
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
    back = v.k === 'bus' ? (v.vr === 4 ? 2.2 : (kindOf(v)?.model.door[0] ?? DOOR[0])) : v.k === 'tuk' ? -0.2 : -v.wb / 2 - 0.6;
  return { x: (v.x + v.rx) / 2 + c * back - s * d, z: -((v.y + v.ry) / 2 + s * back + c * d), y: v.h, yaw: PI / 2 - v.an };
}
// where one is set down: over the kerb if it is near, or the motorbikes that squeeze past push one along
function ashore(v) {
  const b = beside(v),
    k = kerb(Tr.net.edges, b.x, -b.z, 24);
  if (!k) return b;
  // to the left of its side, never under it where it stands close to the kerb
  const out = -(k[0] - b.x) * sin(v.an) + (-k[1] - b.z) * -cos(v.an);
  // and on a bridge there is nothing over the edge
  const there = out > 0 && hypot(k[0] - b.x, -k[1] - b.z) < 15 && abs(solid.ground(k[0], -k[1], b.y + 1).y - b.y) < 0.4;
  return there ? { ...b, x: k[0], z: -k[1] } : b;
}
const ask = () => (off_ = true);
// brakes gently, and stands for as long as it takes
function stop(v) {
  v.v00 ||= v.v0;
  if (v.v < 0.9) v.held = 0.4;
  else v.v0 = v.v / (1 + SOFT / v.a) ** 0.25;
}
function go(v) {
  if (v.v00) ((v.v0 = max(v.v0, v.v00)), (v.v00 = 0));
}
/** gets on */
export function take(v) {
  mine = v;
  wants = null;
  off_ = false;
  gape = 1;
  v.held = 0;
  if (!aboard(trip(v), { part: 0, seat: true })) mine = null;
  // out of the window at once
  else if (v.vr === 4) camera.cut(PI / 2 - v.an - 1.05);
  go(v);
}
// ---- between two cities ----
// Half a minute on the road out of the one, eyes shut, half a minute on the road into the other, and it stops for one to get off.
let journey = null; // { from, to, t, there }
const LEG = 32;
const townHere = () => townAt(play.me.x + O.x, -(play.me.z + O.z));
function travel(j, dt) {
  if (!mine) return;
  // a red light is not the journey: that time counts for a third
  j.t += mine.v < 2 ? dt / 3 : dt;
  if (!off_) hurry(mine);
  else if (j.there && !j.asleep) {
    // it stands: whoever does not get up is woken, at the stop in the middle of the town
    j.late = (j.late ?? 0) + dt;
    j.rest = mine.v < 0.25 ? (j.rest ?? 0) + dt : 0;
    if (j.rest > 4 || j.late > 16) arrive(j);
  }
  if (!off_ && j.t > LEG) j.there ? (off_ = true) : cross(j); // there it draws in at the side
}
// it keeps its pace, and so do those right in front of it, or half a minute is a queue
const PACE = 21;
function hurry(v) {
  const q = v.lane?.q;
  if (!q || v.lane.way.c > 3.5) return;
  for (let i = q.indexOf(v), first = i; i >= 0 && q[i].p - v.p < 90 && first - i < 8; i--)
    if (q[i].v0 < PACE) q[i].v0 = PACE + (first - i) * 0.4;
}
function arrive(j) {
  const { to } = j;
  j.asleep = true;
  let snapped = false;
  doze(
    () => {
      if (mine) (go(mine), (mine.own = false));
      mine = journey = null;
      off_ = false;
      play.enter('foot', { x: to.E - O.x, z: -to.N - O.z });
    },
    { en: `Welcome to ${to.en}`, th: `ยินดีต้อนรับสู่${to.th}` },
    () => {
      const x = to.E - O.x,
        y = to.N + O.z;
      if (!land.ready(x, -y) || Tr.sim.alive() === 0) return false;
      const k = !snapped && kerb(Tr.net.edges, x, y);
      if (k) ((snapped = true), play.enter('foot', { x: k[0], z: -k[1], yaw: PI / 2 - k[2] }));
      return true;
    },
  );
}
// a coach of the traffic on a big road near that point (country metres) that leads towards another; null as long as there is none
function board(E, N, E1, N1, since) {
  const x = E - O.x,
    y = N + O.z,
    [w] = ways(Tr.net.edges, x, y, E1 - O.x, N1 + O.z);
  if (!w) return null;
  // the road itself, and what follows on it: streets arrive piece by piece
  const m = w.e.X.length >> 1,
    there =
      hypot(w.e.X[m] - x, w.e.Y[m] - y) < 260 + w.len / 2 &&
      (w.len > 400 || w.to.out.some((q) => q.e !== w.e && q.on && q.c < 3.5));
  if (!there && performance.now() - since < 12000) return null;
  const lanes = w.lanes.filter((l) => !l.moto),
    lane = lanes[0] ?? w.lanes[0],
    v = Tr.sim.place(lane, min(26, w.len * 0.5), { k: 'bus', col: [0.7, 0.68, 0.66], vr: 4, tone: 0, sd: 0.37 }, 160);
  v.v0 = max(v.v0 * 1.3, 21);
  v.v = v.v0 * 0.85;
  take(v);
  return mine;
}
function cross(j) {
  if (j.asleep) return;
  j.asleep = true;
  const since = performance.now();
  doze(
    () => {
      go(mine);
      mine.own = false;
      mine = null;
      const [x, z] = [j.to.E1 - O.x, -j.to.N1 - O.z];
      j.there = true;
      j.t = 0;
      journey = null; // whoever only stands there meanwhile has arrived, if nothing drives
      play.enter('foot', { x, z });
    },
    { en: `Hours later: ${j.to.en}`, th: `หลายชั่วโมงต่อมา ${j.to.th}` },
    () => {
      if (!arrived(j.to.E1, j.to.N1)) return false;
      journey = j;
      j.asleep = false;
      return !!board(j.to.E1, j.to.N1, j.to.E, j.to.N, since);
    },
  );
}
const arrived = (E, N) => land.ready(E - O.x, -N - O.z) && poolFor('coach', 0) && Tr.sim.alive() > 0;
/** gets on the coach to one of CITIES */
export function tour(to) {
  const from = townHere(),
    j = { from, to, t: 0, there: false };
  if (!from) return;
  poolFor('coach', 0);
  const since = performance.now();
  // the streets of the town are left out: it begins where the road is open
  doze(
    () => play.enter('foot', { x: from.E1 - O.x, z: -from.N1 - O.z }),
    { en: `To ${to.en}`, th: `ไป${to.th}` },
    () => {
      if (!arrived(from.E1, from.N1)) return false;
      journey = j;
      return !!board(from.E1, from.N1, to.E, to.N, since);
    },
  );
}
/** what one can choose from: the coaches out of the town one is in */
export function tours() {
  const from = Tr && play.mode === 'foot' ? townHere() : null;
  if (!from) return [];
  poolFor('coach', 0);
  return CITIES.filter((c) => c !== from).map((c) => ({
    label: { en: `Coach to ${c.en}`, th: `รถทัวร์ไป${c.th}` },
    use: () => tour(c),
  }));
}

const PAINTS = { 4: 'busBlue', 2: 'busSun', 6: 'busLeaf' }; // by the second colour
const W0 = { v: 0, E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
/** the bus one sits in, with an inside; that of the traffic stays away meanwhile */
export function draw() {
  if (mine?.k !== 'bus') return;
  const p = poolFor(kindOf(mine)?.name ?? 'bus', 0);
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
    mine.vr === 3 ? livery.busSea : mine.vr === 2 ? (livery[PAINTS[mine.tone]] ?? livery.busBlue) : 0,
    5 | 16 | (mine.br > 0.5 ? 8 : 0),
    mine.sd * 255,
    (mine.run ?? 0) % 500,
    gape - 1,
  );
}
/** once a frame */
export function update(dt) {
  if (!Tr) return;
  const T = play.mode === 'aboard' ? transit.riding()?.trip : null;
  if (mine && T?.car !== mine) (go(mine), (mine.own = false), (mine = null), (off_ = false), (journey = null));
  if (mine && off_) stop(mine);
  if (mine) gape = min(1, max(0, gape + (off_ && mine.v < 0.25 ? dt : -dt) / 0.9));
  if (!wants) return;
  const { v } = wants;
  wants.t += dt;
  const d = hypot(v.x - play.me.x, -v.y - play.me.z);
  // how far it still is to whoever waved, along the way it drives: it rolls up to them and does not stop where it was, thirty metres off and
  // perhaps behind their back
  const b = beside(v),
    ahead = (play.me.x - b.x) * cos(v.an) - (play.me.z - b.z) * sin(v.an);
  if (!Tr.sim.cars.has(v) || wants.t > 25 || (d > 22 && wants.t > 6 && ahead < 0) || d > 60 || play.mode !== 'foot') {
    // it never stood: whoever waved is told, or they go on waiting for it
    if (play.mode === 'foot' && !wants.stood)
      play.tell('hint', { en: 'It drove on. Wave to the next one', th: 'รถไม่จอด โบกคันต่อไปนะ' }, 4);
    return (go(v), (wants = null));
  }
  if (v.v < 0.3 && d < 12) wants.stood = true;
  if (ahead < (v.v * v.v) / (2 * SOFT) + 1.5) stop(v);
}
// a coach says where it goes
function goes(v) {
  if (kindOf(v) !== KIND.coach) return { en: '', th: '' };
  const c = bound(townHere(), v.sd);
  return { en: ` to ${c.en}`, th: `ไป${c.th}` };
}
// would it drive on at once? Not in a queue, nor before a red light: whoever gets on there sits and waits. on: metres it still rolls
function leaves(v, on = 0) {
  const w = v.lane?.way,
    q = v.lane?.q;
  if (!w || !q) return false;
  const lead = q[q.indexOf(v) - 1],
    rest = w.len - v.p - on,
    next = lead ? null : v.path[0]?.q.at(-1),
    ahead = lead ?? next,
    room = lead ? lead.p - lead.L - v.p - on : next ? rest + next.p - next.L : 99;
  if (ahead && ahead.v < 2.5 && room < 12) return false;
  const { clock } = Tr.sim;
  return !(w.sig && rest < 45 && (Tr.net.light(w, clock) < 2 || Tr.net.light(w, clock + 5) < 2));
}
// one near by that comes this way or stands (tools/test/transit-streets.mjs asks it with vehicles of its own)
export function near(m, most, cars = Tr.sim.cars) {
  let best = null;
  for (const v of cars) {
    if (v.an === undefined || !waved(v)) continue;
    const dx = m.x - v.x,
      dy = -m.z - v.y,
      d = hypot(dx, dy);
    if (d > most || abs(v.h - m.y) > 3) continue;
    // past already?
    const ahead = dx * cos(v.an) + dy * sin(v.an);
    if (v.v > 1 && ahead < (v.v * v.v) / (2 * SOFT) - 4) continue;
    if (v.k === 'bus' && wants?.v !== v && !leaves(v, (v.v * v.v) / (2 * SOFT))) continue;
    // it keeps to the left: who stands far off to its right is across the road, often behind the hedge in the middle
    if (v.v > 0.3 && dy * cos(v.an) - dx * sin(v.an) < -7) continue;
    if (!best || d < best.d) best = { v, d };
  }
  return best;
}
export async function init() {
  Tr = await import('../../traffic.js');
  transit.towns = lay(geo);
  transit.tours = tours;
  transit.tour = tour;
  folk = (await import('../folk/index.js')).folk;
  play.use('songthaew', (m, reach) => {
    if (play.mode !== 'foot') return null;
    const q = near(m, 38);
    if (!q) return null;
    if (q.v.k === 'bus') poolFor(kindOf(q.v).name, 0); // so that it is there when one gets on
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
        say: { en: `Get on the ${k.label.en.toLowerCase()}${goes(v).en}`, th: `ขึ้น${k.label.th}${goes(v).th}` },
        go: () => take(v),
      };
    if (wants?.v === v || v.v < 0.3) return null;
    // last of all: whatever is at hand, such as the door of one's own tuk-tuk, is not taken away by a bus that happens to pass
    return { id: 'wave', d: reach + 1.6, en: 'Wave it down', th: 'โบกเรียก', say: { en: `Wave down the ${k.label.en.toLowerCase()}`, th: `โบกเรียก${k.label.th}` }, go: () => ((wants = { v, t: 0 }), play.hero?.wave?.()) }; // prettier-ignore
  });
}
export const state = () => ({ mine, wants, asked: off_ });
export const about = (r = 200) => [...Tr.sim.cars].filter((v) => kindOf(v) && hypot(v.x - play.me.x, v.y + play.me.z) < r);
