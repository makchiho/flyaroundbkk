// The people you meet. js/mod/people.js draws the crowd and walks it about; whoever comes near the player is woken here: given a mind
// (mind.js), a moving body (stir.js), a figure one can look in the face (close.js) and something to say (talk.js). SEAMS.md tells the other
// parts of the game what they can ask for. Loaded by js/mod/people.js once the city stands.
import { LOW, STOOL } from './seats.js';
import * as E from '../../engine.js';
import * as people from '../../mod/people.js';
import { play } from '../../play/index.js';
import { clock, dice } from '../../play/online/clock.js';
import * as solid from '../../play/solid.js';
import * as walk from '../../play/walk.js';
import { hides, view } from '../../play/camera.js';
import { hooks } from '../../hooks.js';
import { land, KIND } from '../../land/index.js';
import { toCountry, toScene } from '../../land/frame.js';
import { Minds, Person, REACH } from './mind.js';
import { bodies } from './crash.js';
import { whoIs, dressFor } from './cast.js';
import { KNEELS } from './temple.js';
import { fit } from './fit.js';
import { Stir } from './stir.js';
import { AT } from './pose.js';
import { faceCode, headCode } from '../../traffic/child.js';
import { lamps } from './lamps.js';
import { Company, covers } from './company.js';
import { Things } from './things.js';
import { Aboard } from './aboard.js';
import * as traffic from '../../traffic.js';
import { junctions } from '../../traffic/net.js';
import { PROP } from './acts.js';
import { regionOf, speech } from './who.js';
import { locals, townAt } from './local.js';
import * as talk from './talk.js';
import * as places from './places.js';
import { goodsOf, wares } from './goods.js';
import { nameOf } from './names.js';

const { sin, cos, hypot, abs, min, max, floor, PI } = Math,
  phone = () => E.Q.near < 2000;
let waited = 0; // seconds that the bodies have been wanted
let minds = null,
  Bodies = null, // the class Close, once its file is there
  close = null, // the detailed bodies; without them the crowd's own figures do
  company = null,
  things = null,
  aboard = null,
  painted = null, // drawn.js: the crowd in the style of the player's own figures
  hot = 0;

// ---- the world as the minds see it ----
const me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, on: '', size: [0.75, 1.6] },
  G = {};
const height = (x, z, y, last = null) => {
  // whoever has stopped on a stair while their round went on climbs from the step they stood on, not from where the round is by now
  if (last !== null && abs(last - y) < 4) {
    const h = solid.ground(x, z, last - 0.75, G).y; // it reaches 1.2 m up by itself: so no more than 0.45 m above the last step
    if (abs(h - last) < 0.45) return h;
  }
  const h = solid.ground(x, z, y + 0.05, G).y;
  // where nothing is known of a deck or a stair one keeps to the height of the round
  return abs(h - y) < 0.45 ? h : y;
};
// work that is seen from afar: the pose of the crowd's own bodies (people.lead)
const WORK = { reap: 9, plant: 9, shovel: 10, squat: 3, chop: 3 };
let here = { E: 1e9, N: 0, region: 'central', near: '', lon: 100, lat: 14 };
function spot(x, z) {
  const [e, n] = toCountry(x, z);
  if (hypot(e - here.E, n - here.N) > 400) {
    const [lon, lat] = places.lonlat(e, n);
    let near = '';
    for (let r = 60; r <= 240 && !near; r += 60)
      for (let a = 0; a < 6.2; a += PI / 4)
        if (solid.wet(x + sin(a) * r, z + cos(a) * r) !== null)
          near = land.at(x, z) < 6 && land.kind(x, z) === KIND.sand ? 'sea' : 'river';
    here = { E: e, N: n, lon, lat, region: regionOf(lon, lat), near };
  }
  return here;
}
/** the hour, the weather and the place, as the lines of speech want them */
function now() {
  const s = spot(me.x, me.z),
    d = clock.date();
  return {
    hour: hourNow(),
    month: d.month,
    day: d.day,
    weekday: d.weekday,
    wx: weather(),
    region: speech(s.region),
    near: s.near,
  };
}
// what the sun on the screen says, not the clock: the page may show another hour than the true one
const hourNow = () => E.hour;
const weather = () => {
  const r = E.G.uRain.value;
  return r > 0.6 ? 'storm' : r > 0.12 ? 'rain' : hot > 0.5 ? 'hot' : 'clear';
};
// where one can stand out of the rain: right by the nearest wall
function wall(x, y, z) {
  const R = 9;
  let best = 1,
    a = 0;
  for (let k = 0; k < 12; k++) {
    const t = solid.ray(x, y + 1.3, z, x + sin((k * PI) / 6) * R, y + 1.3, z - cos((k * PI) / 6) * R);
    if (t < best) ((best = t), (a = (k * PI) / 6));
  }
  if (best === 1) return null;
  const d = max(0, best * R - 0.42),
    q = [x + sin(a) * d, z - cos(a) * d, a + PI],
    s = solid.street(q[0], q[1], 9);
  return s && hypot(s.x - q[0], s.z - q[1]) < s.half + 0.2 ? null : q; // not in the road
}
// the names of the country round here, from the worker that also searches the map (js/play/hud/desk.js)
let learnt = [1e9, 0];
function learn() {
  const [e, n] = toCountry(me.x, me.z);
  if (hypot(e, n) < 20000 || hypot(e - learnt[0], n - learnt[1]) < 2500) return;
  learnt = [e, n];
  import('../../play/hud/desk.js')
    .then(({ desk }) => desk.near(e, n, 6000, 200))
    .then(places.heard)
    .catch(() => {}); // then only the sights are known
}
const world = {
  me,
  wall,
  nearby: (eye, R, f) => people.nearby({ x: eye.x, y: eye.y + 1, z: eye.z }, R, f),
  round: people.roundOf,
  clock: () => traffic.sim.clock,
  rows: people.rowsOf,
  wake: people.wake,
  snaps: people.snaps,
  away: people.away,
  skirted: people.skirted,
  steps: people.stepsOf,
  push: solid.push,
  height,
  who: (a, i) => whoIs(a, i + 12, a[i + 8], a.roles?.[i / 24] ?? null, spot(me.x, me.z).region),
  heard: (p, topic) => {
    remark(p, topic);
    if (topic === 'bump' && me.on === 'foot') trip();
  },
  // somebody jumps out of the way: js/sound/crash.js has a yelp for it
  dodges: (p) =>
    play.tell('dodge', { x: p.x, y: p.y + 1.55 * (p.who.size ?? 1), z: p.z, who: p.who.sex === 'f' ? 'woman' : 'man' }),
  // before the camera or behind it
  seen: (x, z) => {
    const e = E.camera.matrixWorld.elements;
    return (x - e[12]) * -e[8] + (z - e[14]) * -e[10] > 0;
  },
};
// what was sat on or at when a vehicle threw it over: js/th/roadside/loose.js tells of it
const SAT = new Set(['stool', 'stools', 'tables', 'tableBare', 'bench', 'umbrella']);
// the player has run into somebody: half of the speed is gone and the body lurches, but nobody is a wall
function trip() {
  const b = walk.body;
  if (b.mode !== 'foot' || b.speed < 2.4) return;
  b.speed *= 0.45;
  if (!b.act) play.act('stumble', 0.65);
}
function sense(dt) {
  const m = play.mode,
    p = play.me;
  hot += ((E.G.uSun.value.y > 0.62 && E.G.uRain.value < 0.05 ? 1 : 0) - hot) * min(1, dt || 1);
  if (m === 'map' || m === 'fly') {
    // nobody is there in person: people wake round the camera so that they can be looked at, and take no notice
    const c = E.camera.position;
    Object.assign(me, { x: c.x, y: c.y - 1.6, z: c.z, vx: 0, vz: 0, on: '' });
    return c.y < land.at(c.x, c.z) + 40;
  }
  Object.assign(me, { x: p.x, y: p.y, z: p.z, vx: p.vx, vz: p.vz, yaw: p.yaw, on: play.ride ? 'ride' : 'foot' });
  // whoever sits in a train or a boat threatens nobody on the platform
  if (m === 'aboard' && play.ride?.kind !== 'road') Object.assign(me, { vx: 0, vz: 0, on: '' });
  if (play.ride) {
    const s = play.ride.size; // [width, height, length]
    me.size[0] = s ? s[0] / 2 : 0.8;
    me.size[1] = s ? s[2] / 2 : 1.7;
    me.high = s ? s[1] : 1.6;
    if (play.input.horn) minds.sign !== 'horn' && minds.gesture('horn', true);
    else if (minds.sign === 'horn') minds.gesture('horn', false);
  }
  return true;
}

// ---- places for the small scenes of company.js ----
// by the kerb of a large crossing
const corner = (q) => junctions.some((J) => hypot(J.x - q.x, -J.y - q.z) < 32);
// undefined: the ground there has not arrived; null: nothing goes there; else where, which way to look at it, and what kind of place it is
function site(x, z, roll) {
  if (!solid.ready(x, z, 6)) return undefined;
  const s = spot(me.x, me.z),
    kind = land.kind(x, z),
    [E, N] = toCountry(x, z),
    known = places.near(E, N, 170),
    has = (k) => known.some((p) => p.kind === k),
    base = { region: s.region, near: s.near, high: land.at(x, z), lon: s.lon, town: townAt(x, z), kind },
    q = solid.street(x, z, 26);
  if (q) {
    // on the pavement, a little way from the kerb
    const l = hypot(q.dx, q.dz) || 1,
      side = roll < 0.5 ? 1 : -1,
      nx = (-q.dz / l) * side,
      nz = (q.dx / l) * side,
      off = q.half + 1.7;
    return { x: q.x + nx * off, z: q.z + nz * off, yaw: Math.atan2(nx, -nz), spot: { ...base, at: corner(q) ? 'junction' : has('t') ? 'temple' : has('m') ? 'market' : has('e') ? 'school' : has('q') ? 'pier' : has('s') ? 'station' : (roll * 13) % 1 < 0.05 ? 'site' : base.town < 0.25 ? 'village' : 'street', half: q.half } }; // prettier-ignore
  }
  if (solid.wet(x, z) !== null) return null;
  const yaw = roll * 2 * PI;
  if (kind === KIND.paddy || kind === KIND.crop) return { x, z, yaw, spot: { ...base, at: 'field' } };
  if (kind === KIND.sand && s.near) {
    // look at the sea
    for (let a = 0; a < 6.2; a += PI / 8)
      if (solid.wet(x + sin(a) * 45, z - cos(a) * 45) !== null)
        return { x, z, yaw: a + PI, spot: { ...base, near: 'sea', at: 'beach' } };
    return null;
  }
  if (has('p')) return { x, z, yaw, spot: { ...base, at: 'park' } };
  if (has('t')) return { x, z, yaw, spot: { ...base, at: 'temple' } };
  if (kind === KIND.town || (kind === KIND.grass && base.town > 0)) return { x, z, yaw, spot: { ...base, at: 'village' } };
  return null;
}
const outdoors = {
  me,
  eye: null,
  region: () => spot(me.x, me.z).region,
  crowded: (x, z) => people.standing(x, z, 4),
  roofed: (x, z) => roofed(x, outdoors.height(x, z), z),
  height: (x, z, y = null) => (y === null ? solid.ground(x, z, land.at(x, z) + 1, G).y : height(x, z, y)),
  clear: (x, z, r) => {
    const q = solid.street(x, z, 12);
    return (
      solid.push(x, z, r, solid.ground(x, z, land.at(x, z) + 1, G).y, 1.6, OUT)[2] === 0 &&
      !(q && hypot(q.x - x, q.z - z) < q.half + 0.1)
    );
  },
  site,
  open: (E, N) => (locals(E, N)?.town ?? 1) < 0.5,
  // what stands about and is not walked through: [{ x, z, yaw, size: [half length, half width, height], y }]
  block: (key, list) => {
    if (!list) return void solid.remove('folk ' + key);
    const { x, z } = list[0],
      boxes = list.flatMap((q) => [q.x - x, q.z - z, PI - q.yaw, q.size[0], q.size[1], q.y, q.y + q.size[2]]);
    solid.add('folk ' + key, { x, z, boxes });
  },
  lamp: (x, y, z, low) => lamps.at(x, y, z, (a, b) => height(a, b, low)),
  // where the traffic has to wait: { x, z, y, r }
  hold: (list) => {
    const { guests } = traffic.sim;
    for (let i = guests.length - 1; i >= 0; i--) if (guests[i].folk) guests.splice(i, 1);
    for (const q of list) guests.push({ x: q.x, y: -q.z, h: q.y, r: q.r, care: q.care, folk: true });
  },
  skirt: people.skirt,
  forget: (p) => close?.forget(p),
  say: (p, line) => say(p, line),
  // somebody on the back of a pick-up shouts hello
  call: (p) => say(p, talk.say('call', { ...p.who, role: 'pickup' }, now(), {}, roll(p, 53))),
};
const OUT = [0, 0, 0];

// ---- one frame ----
const list = [];
let fault = 0,
  when = 0; // the time everybody moves by
function update(dt) {
  if (!minds || fault > 5) return;
  try {
    step(dt);
    fault = 0;
  } catch (e) {
    if (!fault++) console.error('folk', e.stack || e);
  }
}
function step(dt) {
  const near = sense(dt);
  // a still picture is drawn over and over with dt 0: nobody may move on meanwhile, or they leave ghosts of themselves
  if (dt || !when) when = clock.time();
  outdoors.when = when;
  minds.wx = weather();
  if (near && !me.on) solid.near(me.x, me.z); // on foot and at the wheel the game does it
  if (near) learn();
  if (near) company.step(dt, now());
  if (near || minds.all.size) minds.step(dt, when);
  const eye = E.camera.position,
    t = when % 5000;
  if (near) aboard.step(dt, eye, traffic.lag);
  for (const f of folk.carried) f(dt, eye); // who sits in trains and boats: js/th/transit/riders.js
  carry();
  speech_(dt);
  list.length = 0;
  for (const p of minds) {
    if (!p.stir || (!p.drawn && painted?.takes(p))) ready(p);
    p.far = hypot(p.x - eye.x, p.y + 1 - eye.y, p.z - eye.z);
    if (p.far < (p.fell ? 150 : 30)) list.push(p);
  }
  // whoever has the finer body keeps it until somebody is clearly nearer: in a full carriage they would change places with every sway, each
  // time fading through dots (close.js has four of them)
  const rank = (p) => p.far - (p.places?.big ? 0.5 : 0) - (p.star ?? 0); // star: so many metres sooner, for dancers on a stage
  list.sort((a, b) => rank(a) - rank(b));
  const how = { wx: minds.wx, height, ground: false };
  for (const p of list) {
    how.ground = p.far < 10;
    if (p.under) p.dry = true;
    p.sweat = p.act === 'sweat' ? 0.7 : hot * 0.35;
    p.soaked = minds.wx === 'rain' || minds.wx === 'storm' ? (p.brolly ? 0.15 : p.dry ? 0.35 : 0.7) : 0;
    p.stir.step(dt, t, how);
  }
  // over the player's shoulder nobody stands in the picture between the lens and the body: they thin out while they pass
  // (in a scene of a story the lens goes close to its people on purpose)
  const shoulder = me.on === 'foot' && !view.eyes,
    // while one plays or dances along the bars are away, and it is filmed all the same
    filmed = !!(play.story?.run?.ui.wide || (play.story?.run?.ui.beat && play.story.run.staged)),
    // so near the lens one fills a quarter of the picture; as in js/traffic/gait.js
    lens = min(2.1, max(1.2, Math.hypot(me.x - eye.x, me.z - eye.z) * 0.7));
  for (const p of list) {
    const gone =
      shoulder &&
      covers(p, filmed) &&
      p.far < 6 &&
      (Math.hypot(p.x - eye.x, p.z - eye.z) < lens ||
        hides(p.x, p.z, eye.x, eye.z, me.x, me.z, p.brolly && !p.dry && p.soaked && p.far < 3 ? 0.45 : 0));
    p.thin = min(1, max(0, (p.thin ?? 0) + (gone ? dt : -dt) / 0.22));
    // where a scene is made nobody else stands about: gone with the cut, and back when the player is far (whoever keeps a shop stays in it)
    p.off_stage = !p.with && !/^(story|shop)/.test(p.id) && people.spares(p.x, p.z) && (filmed || !!p.off_stage);
    if (p.off_stage) p.thin = 1;
  }
  // their buffers are made when somebody is near for the first time: who only flies never needs them. Whoever is painted (drawn.js), or will be
  // as soon as the figure has come, needs none; the few others (monks, dancers, scarves) take fewer places, on a phone 6 MB instead of 12.
  // On a phone they wait until what stands around is made: both at once is where a page is closed for want of memory
  const sewn = painted ? list.filter((p) => !(p.model >= 0)) : list;
  if (!close && Bodies && (due.length || sewn.some((p) => p.fit)) && (!phone() || E.idle() || (waited += dt) > 25))
    close = new Bodies(
      painted
        ? phone() ? { big: 1, small: 5, keep: 8, budget: 32500 } : { big: 3, small: 12, keep: 40 }
        : phone() ? { big: 2, small: 10, budget: 45000 } : { big: 4, small: 22 },
    ); // prettier-ignore
  close?.show(sewn, eye, dt);
  if (painted) painted.sewn = close?.stats.tris ?? 0;
  if (due.length && dt) sews();
  // ---- what they hold and what stands about ----
  things.begin();
  const bodies = list.filter((p) => (p.fit || p.drawn) && p.shown > 0.5 && !(p.thin > 0.5));
  for (const p of bodies) {
    if (company.held.has(p.id) || p.fall) continue; // told by whoever put them there
    const wet = minds.wx === 'rain' || minds.wx === 'storm',
      has = PROP[wet && p.brolly && !p.dry ? 'brolly' : (p.act ?? p.base)] ?? PROP[p.base] ?? [];
    things.rides = !!p.along;
    for (let i = 0; i < has.length; i += 2) things.hold(has[i], p.body, has[i + 1] || 'belly', p.fit?.tone);
  }
  // a boy who plays the khaen stays the simple figure, but one sees what he plays
  things.rides = false;
  for (const p of list) if (!p.fit && p.base === 'khaen' && p.body) things.hold('khaen', p.body, 'belly');
  outdoors.eye = eye;
  lamps.begin();
  const T = clock.time() % 1000;
  for (const p of minds) {
    if (p.d > 40 || PROP[p.act ?? p.base]?.[0] !== 'candle') continue;
    const f = 0.42 + 0.04 * sin(T * 9 + p.seed * 50) * sin(T * 5.3 + p.seed * 20); // a flame before the breast, never quite still
    lamps.at(p.x + 0.38 * sin(p.yaw), p.y + 1.36, p.z - 0.38 * cos(p.yaw), () => p.y, f);
  }
  company.things(things, bodies);
  lamps.end();
  things.end();
  for (const p of minds) {
    if (LIES.has(p.base) || (p.far < 30 && /^(ghost|candle) /.test(p.act ?? p.base))) continue; // the crowd's figure has no mask and holds no rope: their places draw a double until the body is there
    const sit = p.seat > 0 || (p.mode > 2.5 && p.mode < 3.5);
    people.lead(
      p.x,
      p.y - (p.rise ?? 0),
      p.z,
      PI / 2 - p.yaw,
      p.go,
      p.steps % 1000,
      max(p.speed, 0.4),
      (p.lit ?? 0) * E.G.uNight.value, // under the lamps of a carriage
      p.seed,
      !p.who.close && p.base === 'khaen' ? hands(p, 12) : p.look,
      // on a mat, on a seat, on their knees
      sit
        ? p.base?.startsWith('mat ')
          ? KNEELS
          : p.seat && p.seat < LOW
            ? 3.25
            : 7
        : p.kneels || (p.go < 0.1 && (p.base === 'pray' || p.base === 'lap'))
          ? KNEELS
          : !p.who.close && p.base === 'dance'
            ? 4 // children stay the simple figures: they hop as those of the aerobics do
            : p.go < 0.3
              ? (WORK[p.act ?? p.base] ?? 0)
              : 0,
      p.drawn ? 1 : p.shown || 0, // of the painted ones only the shade on the ground
      ...living(p),
    );
  }
}
const STILL = [0, 0];
/** head and face of a child near by, for js/traffic/child.js: they look at whoever they talk to, blink and speak as the others do */
function living(p) {
  if (p.who.close || !p.stir || p.far > 20 || p.drawn) return STILL;
  const P = p.stir.P,
    [shut, open] = p.stir.face,
    f = AT.face,
    out = (p.face ??= [0, 0]);
  out[0] = headCode(P[AT.head + 2], P[AT.head]);
  out[1] = faceCode(P[f + 4] * 0.45, P[f + 5] * 0.8, shut, open);
  return out;
}
/** those awake whom drawn.js has a figure for */
function drawAwake(D, dt) {
  for (const p of minds) {
    const posed = p.far < (p.fell ? 150 : 30) && !p.leaving;
    if (!p.drawn || (!posed && LIES.has(p.base))) continue;
    p.alone = !p.a;
    D.person(p, when % 5000, dt, posed);
  }
}
// the crowd's figure can only stand, walk, sit and kneel: whoever swims or lies on the sand would stand upright on the water or the towel.
// the simple figure with its arms as in ACT of js/traffic/wardrobe-acts.js: 12 holds something before the breast with both hands
function hands(p, act) {
  if (p.armed?.[0] !== act) {
    const look = p.look.slice();
    look[2] += (act - (floor(look[2] / 64) % 16)) * 64;
    p.armed = [act, look];
  }
  return p.armed[1];
}
// Until the finer body is there, js/th/beach/crowd.js draws them
const LIES = new Set(['swim', 'sun', 'perch', 'lounge']);
// those who ride with the player; and those who have been let out are gone once nobody looks
function carry() {
  for (const p of minds.guests.values()) {
    if (p.went && p.d > 45) {
      p.gone = true;
      close?.forget(p);
      minds.guests.delete(p.id);
    }
    const ride = p.inside && play.ride;
    if (!ride?.matrix) continue;
    const m = ride.matrix.elements,
      h = (ride.seats?.[p.inside.seat] ?? ride.seats?.at(-1) ?? ride.seat)?.hip ?? [-0.6, 0.8, 0],
      at = (k) => m[k] * h[0] + m[4 + k] * h[1] + m[8 + k] * h[2] + m[12 + k];
    [p.x, p.z] = [at(0), at(2)];
    p.y = at(1) - 0.445 * p.who.size;
    p.yaw = p.home = Math.atan2(m[0], -m[2]);
    p.lean = Math.asin(Math.max(-0.7, Math.min(0.7, m[9]))); // on two wheels everybody lies into the bend
    p.along = true;
    p.place = [p.x, p.y, p.z];
  }
}
// under a roof on the ground of a temple, on a raised floor
const roofed = (x, y, z) => solid.ray(x, y + 1.9, z, x + 1, y + 27, z) < 1,
  inHall = ({ x, y, z }) => solid.isHoly(x, z) && y > solid.bare(x, z) + 0.12 && roofed(x, y, z);
// whoever will be needed soon: their finer bodies are sewn before anybody sees them, else they stand there as the crowd's plain figure for the
// first seconds, which can neither hold nor do anything
const due = []; // { o, fit }
function sews() {
  if (!close || !company) return;
  const q = due[0];
  if (!q.fit) {
    const p = company.made({ id: q.o.id, o: q.o, E: 0, N: 0, y: 0, yaw: 0, act: null });
    // whoever has a painted figure needs none; asking sends for the figure
    if (painted && (painted.takes(p) || p.model >= 0)) return void due.shift();
    q.fit = p.who.close ? fit(p.look, 0, p.who) : null;
    q.kinds = phone() ? ['small'] : ['small', 'big'];
    if (!q.fit) return void due.shift();
  }
  // asked for one after the other: those who stand here already come first
  if (close.jobs.size > 1) return;
  q.kinds = q.kinds.filter((k) => !close.shapes.has(k + q.fit.key));
  if (q.kinds.length) close.shape(q.fit, q.kinds[0], 9);
  else due.shift();
}
// a body for somebody who has just woken up
function ready(p) {
  p.unshod = !!(p.kneels || p.indoors || inHall(p));
  p.fit = p.who.close ? fit(p.look, 0, p.who, p.unshod, p.base === 'lap') : null; // whoever kneels has the cloth tucked in at the knee
  if (p.fit?.look.on?.face === 'shades' && (hourNow() < 6.3 || hourNow() > 18.6)) delete p.fit.look.on.face;
  p.brolly = floor(p.look[2] / 262144) % 2 > 0;
  p.under ??= p.a && p.mode > 2.5 && p.mode < 3.5 && roofed(p.x, p.y, p.z); // sits in a hall
  if (p.a && p.mode > 2.5 && p.mode < 3.5) p.seat = p.high ?? STOOL;
  p.drawn = !!painted?.takes(p);
  if (p.drawn) close?.forget(p);
  p.stir = new Stir(
    p,
    p.fit?.look ?? { sex: p.who.sex },
    p.who.size * 1.7,
    p.drawn ? painted.rest(p) : null,
    p.drawn ? painted.front(p) : 0,
  );
  p.body = p.stir.poser;
}

// ---- talking ----
let speaker = null; // whose bubble is up
const lines = []; // { at, who, line }: what will be said in a moment
function say(p, line, you = false) {
  if (!line || !line.th) return;
  const secs = clamp(1.6 + line.en.length * 0.045, 2, 6.5);
  if (!you && p) {
    p.speak = secs * 0.75;
    p.mood = line.mood || 'plain';
    speaker = p;
  }
  play.tell('say', {
    who: p?.id ?? null,
    name: p ? nameFor(p) : null,
    th: line.th,
    en: line.en,
    secs,
    mood: line.mood || 'plain',
    you: !!you,
    whose: p?.who, // for the voice
  });
  return secs;
}
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  nameFor = (p) => ({ th: p.who.name[0], en: p.who.name[1] }),
  roll = (p, ...n) => dice(p.dice, floor(clock.time() / 20), ...n);
let quiet = 0;
const LOUD = new Set(['miss', 'wai', 'bump', 'knocked']);
// something has happened that people have a word for; not everybody says it, and never all at once
function remark(p, topic) {
  if (p.with) return;
  const often =
    { wai: 0.9, wave: 0.7, horn: 0.6, miss: 1, laugh: 0.7, bump: 1, shock: 1, knocked: 0.85, stare: 0.3, gather: 0.35 }[topic] ??
    0.4;
  if ((quiet > 0 && !LOUD.has(topic)) || roll(p, 3) > often) return;
  quiet = 2.2;
  const l = talk.say(topic, p.who, now(), {}, roll(p, 4));
  if (l) lines.push({ at: 0.35, p, l });
}
let calls = 4;
function speech_(dt) {
  quiet = max(0, quiet - dt);
  for (const p of minds) if (p.speak > 0) p.speak -= dt;
  for (let i = lines.length - 1; i >= 0; i--) {
    const q = lines[i];
    if ((q.at -= dt) > 0) continue;
    lines.splice(i, 1);
    if (!q.p.gone) say(q.p, q.l, q.you);
    q.then?.();
  }
  const w = folk.with;
  if (w) {
    if (w.p.d > 4.2 || play.mode !== 'foot' || !minds.get(w.who)) folk.bye(true);
  } else if (me.on === 'foot' && (calls -= dt) < 0) {
    // a few times a minute somebody nearby calls out, sells, sighs about the heat
    calls = 9 + 12 * dice(floor(clock.time()), 5);
    const n = now(),
      who = [...minds].filter(
        (p) =>
          p.d < 9 && p.d > 1.4 && !p.act && !p.mute && p.who.role !== 'monk' && !String(p.id ?? p.key ?? '').startsWith('story'),
      ),
      p = who[floor(dice(floor(clock.time()), 6) * who.length)],
      l = p && !quiet && (talk.could('call', p.who, n).length ? talk.say('call', p.who, n, {}, roll(p, 7)) : null);
    if (l) say(p, l);
  }
}
// one in seven or so is waiting for a ride somewhere: { E, N, th, en, baht } or null
const RIDES = new Set(['walker', 'tourist', 'keeper', 'market', 'campus', 'office', 'farmer', 'giver']);
function wish(p) {
  if (p.wish !== undefined) return p.wish;
  p.wish = null;
  if (!p.who.close || !RIDES.has(p.who.role) || p.lines || p.goods || p.mode > 2.5 || dice(p.dice, 71) > 0.15) return null;
  const [e, n] = toCountry(p.x, p.z),
    all = places.near(e, n, 6000, (q) => q.sight || 'sqtmbc'.includes(q.kind)).filter((q) => q.d > 900);
  if (!all.length) return null;
  const g = all[floor(dice(p.dice, 72) * all.length)];
  return (p.wish = { E: g.E, N: g.N, th: g.th, en: g.en, baht: 5 * Math.round((40 + g.d * 0.016) / 5) });
}
// the way there along the streets, from the worker that also leads the player (js/play/hud/desk.js)
async function wayOn(w, from) {
  const g = w.goal;
  if (!g || hypot(g.E - from[0], g.N - from[1]) > 6000) return;
  try {
    const { desk } = await import('../../play/hud/desk.js'),
      r = await desk.route(from, [g.E, g.N], { by: 'foot' });
    if (!r?.line || w.goal !== g) return;
    const L = r.line,
      n = L.length;
    if (hypot(L[n - 2] - g.E, L[n - 1] - g.N) > 250 || hypot(L[0] - from[0], L[1] - from[1]) > 60) return; // ends or starts elsewhere
    w.path = Array.from({ length: n / 2 }, (_, i) => [L[i * 2], L[i * 2 + 1]]);
    w.long = r.length;
  } catch {
    // without it they point the way
  }
}
function openings(p) {
  // what the player can say next: at most four, goodbye the last
  const w = folk.with,
    s = spot(p.x, p.z),
    [e, n] = toCountry(p.x, p.z),
    o = [];
  if (!w.seen.has('chat') || w.seen.size > 2) o.push({ key: 'chat', ...talk.ask('chat', true) });
  if (w.lift) {
    w.ask = [
      { key: 'lift', ...talk.ask('lift', true) },
      { key: 'nolift', ...talk.ask('nolift', true) },
    ];
    return;
  }
  const goods = p.goods ?? wares(p.who.role, speech(s.region), p.seed);
  if (goods && !w.item) o.push({ key: 'sell', ...talk.ask('sell', true) });
  if (w.item) o.push({ key: 'buy', ...talk.ask('buy', true, { item: [w.item.th, w.item.en], baht: w.item.baht }) });
  if (w.place) o.push({ key: 'show', ...talk.ask('show', true) });
  else {
    if (!w.goal && (w.goal = places.toAsk(e, n, roll(p, 21)))) wayOn(w, [e, n]);
    if (w.goal && !w.seen.has('way')) o.push({ key: 'way', ...talk.ask('way', true, { place: [w.goal.th, w.goal.en] }) });
    if (!w.seen.has('rumour') && o.length < 3) o.push({ key: 'rumour', ...talk.ask('rumour', true) });
  }
  w.ask = [...o.slice(0, 3), { key: 'bye', th: 'ไปก่อนนะครับ', en: 'Goodbye.' }];
}
const WHAT = { guest: ['ลูกค้า', 'customer'], elder: ['นักดนตรีพื้นเมือง', 'folk musician'], walker: ['คนผ่านทาง', 'passer-by'], keeper: ['ชาวบ้าน', 'villager'], office: ['พนักงานออฟฟิศ', 'office worker'], school: ['นักเรียน', 'pupil'], campus: ['นักศึกษา', 'student'], market: ['แม่ค้า', 'market seller'], cook: ['คนขายอาหาร', 'street cook'], monk: ['พระ', 'monk'], win: ['วินมอเตอร์ไซค์', 'motorbike taxi'], warden: ['อาสาจราจร', 'crossing volunteer'], rider: ['ไรเดอร์', 'delivery rider'], tuk: ['คนขับตุ๊กตุ๊ก', 'tuk-tuk driver'], guard: ['รปภ.', 'security guard'], tourist: ['นักท่องเที่ยว', 'visitor'], farmer: ['ชาวนา', 'farmer'], fisher: ['ชาวประมง', 'fisher'], hill: ['ชาวดอย', 'hill farmer'], staff: ['พนักงาน', 'staff'], flower: ['คนขายดอกไม้', 'flower seller'], lottery: ['คนขายลอตเตอรี่', 'lottery seller'], sweeper: ['พนักงานกวาดถนน', 'street sweeper'], builder: ['ช่างก่อสร้าง', 'builder'], police: ['ตำรวจจราจร', 'traffic officer'], runner: ['นักวิ่ง', 'runner'], musician: ['นักดนตรี', 'musician'] }; // prettier-ignore

let risen;
export const folk = {
  up: new Promise((r) => (risen = r)), // wait for this before put(), scene() and stall(): the people begin with the player's first steps
  carried: [], // f(dt, eye): moves guests of the Minds who are taken along by something
  with: null,
  /** the nearest one the player could speak to: in front rather than behind */
  near(reach = 2.6) {
    if (!minds || me.on !== 'foot') return null;
    let best = null,
      least = 1e9;
    for (const p of minds) {
      if (p.d > reach || p.mute || (p.act && FLEE.has(p.act))) continue;
      const side = (p.x - me.x) * sin(me.yaw) - (p.z - me.z) * cos(me.yaw), // ahead of the player
        w = p.d * (side > p.d * 0.3 ? 1 : 1.8);
      if (w < least) ((least = w), (best = p));
    }
    return best;
  },
  offer() {
    const p = folk.near();
    if (!p || (folk.with && folk.with.p === p)) return null;
    return { id: 'talk', who: p.id, d: p.d, en: p.who.name[1], th: p.who.name[0], say: { en: `Talk to ${p.who.name[1]}`, th: `คุยกับ${p.who.name[0]}` }, go: () => folk.talk(p.id) }; // prettier-ignore
  },
  /** go up to somebody and say hello */
  talk(id) {
    const p = minds?.get(id);
    if (!p) return false;
    folk.bye(true);
    const w = WHAT[p.who.role] ?? WHAT.walker;
    folk.with = {
      who: p.id,
      p,
      name: nameFor(p),
      what: { th: w[0], en: w[1] },
      ask: [],
      seen: new Set(),
      item: null,
      place: null,
    };
    p.with = true;
    p.act = null;
    play.tell('folk', 'talk', { who: p.id });
    const to = wish(p);
    if (to) folk.with.lift = to;
    if (to) say(p, talk.say('lift', p.who, now(), { place: [to.th, to.en], baht: to.baht }, roll(p, 73)));
    else say(p, p.lines ? word(p, 'hello') : talk.say('hello', p.who, now(), {}, roll(p, 1, floor(clock.time()))));
    openings(p);
    return true;
  },
  answer(key) {
    const w = folk.with;
    if (!w) return;
    const { p } = w,
      n = now(),
      s = spot(p.x, p.z),
      [e, nn] = toCountry(p.x, p.z),
      q = w.ask.find((a) => a.key === key);
    if (key === 'bye') return folk.bye();
    if (q) say(p, { th: q.th, en: q.en }, true);
    w.seen.add(key);
    const later = (l, then) => l && lines.push({ at: 1.1, p, l, then }),
      r = roll(p, 9, w.seen.size, floor(clock.time()));
    if (key === 'chat') {
      later(p.lines ? word(p, 'chat') : talk.say('chat', p.who, n, {}, r));
      w.seen.delete('chat');
      w.seen.add('chat' + w.seen.size);
    } else if (key === 'sell') {
      const g = p.goods ?? wares(p.who.role, speech(s.region), p.seed);
      w.item = g[floor(r * g.length)];
      later(talk.say('sell', p.who, n, { item: [w.item.th, w.item.en], baht: w.item.baht }, r));
    } else if (key === 'buy') {
      // whoever keeps the purse can refuse by setting ok to false
      const deal = { who: p.id, item: { th: w.item.th, en: w.item.en }, baht: w.item.baht, ok: true };
      play.tell('folk', 'buy', deal);
      later(talk.say(deal.ok ? 'sold' : 'broke', p.who, n, {}, r));
      if (deal.ok) p.do('give');
      w.item = null;
    } else if (key === 'lift') {
      const { baht, ...to } = w.lift;
      w.lift = p.wish = null;
      p.with = false;
      folk.with = null;
      p.held = 60; // waits for the vehicle
      play.tell('folk', 'lift', { who: p.id, name: nameFor(p), to, baht });
      play.tell('folk', 'bye', { who: p.id });
      return void lines.push({ at: 0.8, p, l: talk.say('lifted', p.who, n, {}, r) });
    } else if (key === 'nolift') {
      w.lift = p.wish = null;
      later(talk.say('nolift', p.who, n, {}, r));
    } else if (key === 'way') {
      const g = w.goal,
        d = hypot(g.E - e, g.N - nn),
        words = { place: [g.th, g.en], far: talk.far(w.long ?? d), compass: talk.compass(g.E - e, g.N - nn) };
      if (d < 60) later(talk.say('wayhere', p.who, n, words, r));
      else if (d > 6000) later(talk.say('wayfar', p.who, n, words, r));
      else {
        const [x, z] = toScene(g.E, g.N),
          first = w.path?.find((q) => hypot(q[0] - e, q[1] - nn) > 15), // down the street, not through the houses
          [px, pz] = first ? toScene(first[0], first[1]) : [x, z],
          a = Math.atan2(px - p.x, -(pz - p.z)) - p.yaw;
        words.turn = talk.directions([e, nn], [g.E, g.N], p.yaw, w.path);
        p.point = [-sin(a), cos(a)];
        later(talk.say('way', p.who, n, words, r), () => p.do('point'));
      }
      w.place = g;
    } else if (key === 'rumour') {
      const g = places.rumour(e, nn, r);
      if (g) {
        w.place = g;
        later(
          talk.say('rumour', p.who, n, { place: [g.th, g.en], far: talk.far(g.d), compass: talk.compass(g.E - e, g.N - nn) }, r),
        );
        play.tell('folk', 'rumour', { E: g.E, N: g.N, th: g.th, en: g.en });
      }
    } else if (key === 'show') {
      const g = w.place;
      play.tell('folk', 'way', { E: g.E, N: g.N, th: g.th, en: g.en });
      w.place = null;
      p.do('point');
    } else p.asks?.(key);
    openings(p);
  },
  bye(quietly = false) {
    const w = folk.with;
    if (!w) return;
    folk.with = null;
    w.p.with = false;
    if (!quietly) {
      say(w.p, { th: 'ไปก่อนนะ', en: 'Goodbye.' }, true);
      const l = talk.say('bye', w.p.who, now(), {}, roll(w.p, 8));
      if (l) lines.push({ at: 0.8, p: w.p, l });
    }
    play.tell('folk', 'bye', { who: w.who });
  },
  /** let somebody say something fitting, or a line of your own: { th, en, mood } */
  say(id, line = null) {
    const p = typeof id === 'object' ? id : minds?.get(id);
    if (!p) return null;
    const l = line ?? talk.say('chat', p.who, now(), {}, roll(p, 2));
    say(p, l);
    return l;
  },
  /** everybody who is awake near the player, see Person in mind.js */
  awake: () => minds ?? [],
  head(id) {
    const p = minds?.get(id);
    return p ? [p.x, (p.stir?.high ?? p.y) + (p.mode > 2.5 && p.mode < 3.5 ? 1.35 : p.who.size * 1.7) + 0.24, p.z] : null;
  },
  gesture: (what, on = true) => minds?.gesture(what, on),
  /** somebody awake (or their id) is knocked over by what comes with push = [vx, vz], metres a second in the scene. They fly, land, get up, dust
   * themselves off and go on; p.fall.phase: air, lie, sit, up, brush. how: { kind } as in KINDS of js/play/hero/tumble.js */
  knock(who, push, how) {
    const p = typeof who === 'object' ? who : minds?.get(who);
    return p && !p.ridden ? minds.knock(p, push, how) : null;
  },
  /** somebody of your own, see SEAMS.md */
  put: (o) => company.put(o),
  /** the same words as for put(): they will be put there soon, so that their bodies are ready by then */
  expect: (all) => (due.splice(0, 99, ...all.map((o) => ({ o }))), due.length),
  scene: (name, o) => company.scene(name, o),
  /** a camera will come close to this person: asked until it says yes, everything about them is there when it does */
  closer: (p) => !painted || painted.closer(p),
  /** the keeper of a stall that somebody else has modelled, and a few customers when it is open */
  stall({ id, E, N, yaw = 0, kind = 'grill', goods = null, open = [7, 21] }) {
    const role =
        { flower: 'flower', lottery: 'lottery', craft: 'hill', market: 'market', fruit: 'market', hat: 'market' }[kind] ?? 'cook',
      act = { wok: 'cook', noodle: 'cook', grill: 'cook', salad: 'chop' }[kind] ?? null,
      h = hourNow(),
      on = open[0] < open[1] ? h >= open[0] && h < open[1] : h >= open[0] || h < open[1];
    if (!on) return { remove() {} };
    const back = [E - sin(yaw) * 0.75, N - cos(yaw) * 0.75],
      p = company.put({
        id: 'stall ' + id,
        E: back[0],
        N: back[1],
        yaw,
        role,
        act,
        goods: goods ?? goodsOf(kind, speech(spot(me.x, me.z).region)),
      });
    return p;
  },
  /** they get into the player's vehicle, on to seat number `seat` of ride.seats, and are driven along until they are let out */
  board(who, ride, seat = 1) {
    const p = minds?.get(who?.id ?? who);
    if (!p) return null;
    if (folk.with?.p === p) folk.bye(true);
    if (p.a) {
      // no longer on their round
      minds.all.delete(p.id);
      minds.guests.set(p.id, p);
      p.a = null;
    } else company.release(p);
    Object.assign(p, { mute: true, ridden: true, inside: { seat }, seat: 0.36, act: null, base: null, roof: null, ring: null });
    play.tell('folk', 'board', { who: p.id, ride, seat, look: p.fit?.look ?? null, name: nameFor(p) });
    return p;
  },
  alight(who, x, y, z) {
    const p = minds?.get(who?.id ?? who);
    if (!p) return;
    const a = me.yaw + PI / 2;
    Object.assign(p, {
      mute: false,
      along: false,
      ridden: false,
      inside: null,
      seat: 0,
      off: [0, 0],
      offV: [0, 0],
      fresh: true,
      home: a - PI,
      went: true,
    });
    p.place = [x + sin(a) * 1.5, y, z - cos(a) * 1.5];
    p.do('wai');
    say(p, talk.say('arrive', p.who, now(), {}, roll(p, 31)));
  },
  stats: () => ({ awake: minds?.all.size ?? 0, guests: minds?.guests.size ?? 0, ...(close?.stats ?? {}) }),
  kinds: { Person },
  get painted() {
    return painted;
  },
  get minds() {
    return minds;
  },
  get close() {
    return close;
  },
  get company() {
    return company;
  },
};
const FLEE = new Set(['startle', 'fist']);
const word = (p, topic) => {
  const L = typeof p.lines === 'function' ? p.lines(topic) : p.lines[floor(roll(p, floor(clock.time() / 4)) * p.lines.length)];
  return L ?? talk.say(topic, p.who, now(), {}, roll(p, 2));
};

// ---- beginning ----
export function start() {
  if (minds) return folk;
  minds = new Minds(world, phone() ? 16 : 30);
  // whoever drives into them: js/play/wheels-thing.js
  (play.bodies ??= []).push((x, z, r, out) => bodies(minds, x, z, r, out));
  play.on('knock', (e) => SAT.has(e.what) && minds.unseat(e.x, e.z, 1.4));
  things = new Things(phone() ? 90 : 170);
  company = new Company(Object.assign(outdoors, { minds, now, most: phone() ? 40 : 90 }));
  risen();
  aboard = new Aboard(outdoors, traffic.sim.cars, phone() ? 1 : 3);
  import('./close.js').then((m) => (Bodies = m.Close)).catch((e) => console.error('folk, close up:', e.stack || e));
  if (!/[?&]folk=old/.test(globalThis.location?.search ?? ''))
    import('./drawn.js')
      .then((m) => {
        painted = people.painted.by = new m.Drawn();
        people.painted.persons = drawAwake;
      })
      .catch((e) => console.error('folk, painted:', e.stack || e));
  hooks.shift.push((dx, dz) => minds.shift(dx, dz));
  play.folk = folk; // js/play/hud draws the bubbles and the box to answer in
  play.use?.('talk', () => folk.offer());
  fetch('data/places.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((rows) => places.load(() => rows))
    .catch(() => {});
  people.mind.update = update;
  return folk;
}
export { Person, REACH, nameOf, dressFor };
