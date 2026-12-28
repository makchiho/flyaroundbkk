// The world as a mission sees it (the contract is at the top of engine.js), made of the parts of the game: the player and what they ride
// (js/play), the flying tuk-tuk (js/mod/bird.js), people (js/th/folk), hour, weather and sound. Whatever is missing is done without.
import * as traffic from '../../traffic/sim.js';
import * as things from './things.js';
import * as E from '../../engine.js';
import { play } from '../index.js';
import * as solid from '../solid.js';
import { shine } from '../../th/lamplight.js';
import { view, cut } from '../camera.js';
import { land } from '../../land/index.js';
import { here as sky } from '../../sky/index.js';
import { sunTimes } from '../../sky/almanac.js';
import { geo, toCountry, toScene } from '../../land/frame.js';
import { place as YARD, STOCKS } from '../../th/kolae-yard/place.js';
import { buildLater, calm, hooks, waiting } from '../../hooks.js';
import { purse, kept, keep } from '../hud/save.js';
import { t } from '../hud/say.js';
import { SPECS } from '../vehicles-specs.js';
import P from './places.js';
import POINTS from './points.js';
import { standing, stands } from '../../th/index.js';
import WAYS from './ways.js';
import { RIDES } from './rides.js';
import * as walk from '../walk.js';
import { KEY } from '../hero/key.js';
import { BONE } from '../hero/rig.js';
import { who as cast, whereabouts } from './cast.js';
import { body, does, sits } from './bodies.js';
import { Stage, spokenTo } from './stage.js';
import { mouthTime, readTime } from './steps.js';
import { eye } from '../../th/fire-boat/state.js';
import { fetched } from '../../th/salt-pans/state.js';
import { CLOTH, told as borrowed } from '../../th/nang-talung/play.js';
import { among } from '../lanes.js';
import { tread } from '../../th/pads.js';
for (const [E1, N1, kind] of Object.values(P)) if (!/^(water|road|air|roof)$/.test(kind)) tread(E1, N1);
const { hypot, sin, cos, atan2, max, min, PI, exp, abs } = Math,
  RAD = PI / 180,
  turn = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  G = { fixed: true };
let mods = null,
  ctx = null,
  folk = null,
  veh = null, // js/play/vehicles.js
  dark = null; // the curtain
export const me = { E: 0, N: 0, up: 0, yaw: 0, v: 0, g: 0, bump: 0, ride: null, auto: false };
let named = null, // what the vehicle under the player is called in the story
  shook = 0,
  shot = false;
const pressed = { use: false, left: false, up: false, right: false },
  before = { left: false, up: false, right: false };
// is a place made by hand still at the finer shape of what stands round here?
const modelled = (x, z) =>
  [...standing.values()].some((o) => {
    if (o.state !== 'on' || o.rough || !o.parts) return false;
    const [a, b] = o.toLocal(x, z);
    return o.parts.some(
      (p) => p.state.includes?.(1) && a > p.box[0] - 60 && a < p.box[3] + 60 && b > p.box[2] - 60 && b < p.box[5] + 60,
    );
  });
export const W = {
  me,
  hour: 12,
  sky: 'clear',
  crew: [],
  use: false,
  left: false,
  up: false,
  right: false,
  shot: false,
  horn: false,
  held: {},
  plain: false,
  thumbs: false, // played with fingers: other words for the same thing
  stage: null, // the scene that is on
  at(name) {
    if (typeof name !== 'string') return name;
    const p = P[name];
    if (!p) return { ...me, h: 0 };
    const s = (spots[name] ??= { E: p[0], N: p[1], h: 0, yaw: (p[3] ?? 0) * RAD, kind: p[2], point: POINTS[name] });
    if (s.point) point(s, p);
    // while its place is still being built, what lies on top there is a roof at best
    if (s.kind === 'roof' && !s.floor) s.y = s.point ? undefined : above(s);
    if (s.deck !== undefined && hypot(s.E - me.E, s.N - me.N) < 90) deck(s);
    return s;
  },
  path(names, ride, f) {
    const out = [];
    for (let i = 1; i < names.length; i++) {
      const w = WAYS[names[i - 1] + '>' + names[i]],
        [a, b] = [W.at(names[i - 1]), W.at(names[i])];
      if (w) for (let k = 0; k < w.length; k += 2) out.push([w[k], w[k + 1]]);
      else out.push([a.E, a.N], [b.E, b.N]);
    }
    f(out);
  },
  clock(asked, sec = 5) {
    const hour = byTheSun(asked);
    const d = (((hour - E.hour) % 24) + 24) % 24;
    sun = sec > 0 && d > 0.02 ? { from: E.hour, d: d > 23 ? d - 24 : d, t: 0, sec } : null; // an hour back is an hour back, not a day on
    if (!sun) E.setHour(hour);
  },
  weather: (kind, sec = 6) => mods.weather?.set?.(kind, sec),
  // what is carried is seen where there is room for it
  cargo(what, harm) {
    const r = play.ride;
    if (play.mode !== 'drive' || r?.id !== 'pickup' || !things.loads(what)) return;
    things.load(what, r.matrix, harm);
    hauled = 3;
  },
  // what has been fetched is no longer where it was
  fetched(ids) {
    fetched.until = Date.now() + 600e3;
    fetched.heaps = new Set(ids.map((id) => +id.at(-1)));
  },
  cue(name, where) {
    if (name === 'fireboat') eye.until = Date.now() + 240e3; // the last lamp of the naga burns
    mods.sound?.cue?.(name, where);
  },
  fade(k, sec = 0.8) {
    calm.dark = k > 0; // what is still to be built is built now
    dark.style.transition = `opacity ${sec}s ease`;
    dark.style.opacity = k;
    // a cut is over sooner than this; where it takes longer it says that something is coming
    dark.classList.toggle('long', k > 0);
    if (k > 0) dark.firstChild.textContent = t('wait_dark');
  },
  move,
  actor,
  company,
  vehicle: Object.assign(vehicle, { where: whereCar }),
  mover,
  pose,
  scene,
  spoken,
  wet: (e, n) => solid.wet(...toScene(e, n)),
  /** whoever stands looks towards it, unless they have it before them */
  faces(m) {
    const e = m.E - me.E,
      n = m.N - me.N,
      yaw = atan2(e, n);
    if (play.mode !== 'foot' || hypot(e, n) < 4) return;
    walk.body.yaw = play.me.yaw = me.yaw = yaw; // (the other two are copies of the body's)
    if (cos(yaw - view.yaw) < 0.8) cut(yaw);
  },
  sees(p) {
    const [x, z] = toScene(p.E, p.N),
      c = E.camera,
      y = (p.y ?? high(p.E, p.N)) + 2,
      v = [x - c.position.x, y - c.position.y, z - c.position.z],
      l = hypot(...v) || 1,
      m = c.matrixWorld.elements;
    return Math.acos(max(-1, min(1, -(v[0] * m[8] + v[1] * m[9] + v[2] * m[10]) / l)));
  },
  give(g) {
    if (g.baht) purse.add(g.baht, 'story');
    const id = g.car && RIDES[g.car]?.ids.find((i) => SPECS[i]);
    if (id && !kept.garage.includes(id)) (kept.garage.push(id), keep());
    W.book?.gifts(g);
  },
  train: () => null, // until js/th/transit has seats: the journey is a cut
  settled: () => {
    // The curtain is down: nothing is drawn behind it but what has just come, a little at a time (Q.blind in engine.js), and when all is there
    // two whole pictures. So the first one that is seen is one like the others
    asked = performance.now();
    if (veil === 2) {
      if ((E.stat.drawn ?? 0) < shownAt + 2 && asked - sureAt < 1500) return false;
      veil = 3;
    }
    // asked once more before the curtain goes up; by now everybody has been moved on to the floor, and the camera finds their eyes there
    if (veil === 3 && since) return (anew(), true);
    if (veil === 3) veil = 0; // meanwhile one has been taken somewhere else
    if (!veil && !E.Q.blind) ((veil = 1), (E.Q.blind = true));
    if (!there() || (E.unready() && Date.now() - began < 8e3)) return false;
    if (veil !== 1) return true;
    E.Q.blind = false;
    grounded();
    anew();
    ((veil = 2), (sureAt = asked), (shownAt = E.stat.drawn ?? 0));
    return false;
  },
  where: (id) => actors.get(id) ?? null,
  soon,
  ready: () => all(),
  done: () => W.saved?.(),
};
// 1: drawing waits for what is being made, 2: the two pictures after it, 3: all there; when settled() was asked last
let veil = 0,
  asked = 0,
  sureAt = 0,
  shownAt = 0;
/** whoever waited has gone (a press on Esc, a story left): drawing goes on */
const unveil = () => {
  if (!veil || performance.now() - asked < 400) return;
  if (veil === 1) E.Q.blind = false;
  veil = 0;
};
hooks.draw.push(unveil);
const anew = () => (W.stage?.anew(), (framed = null));
/** The paving of a terrace may come after the land under it. Whoever was put there in between stood on the bare land, up to the chest in the
 *  stone, for the whole of the scene: just before the curtain goes up they are lifted on to what lies there now. */
function grounded() {
  if (!W.stage?.spec.at) return;
  const low = (p, y) => high(p.E, p.N) > y + 0.3 && p.kind !== 'water';
  if (play.mode === 'foot' && goal && goal.y === undefined && hypot(goal.E - me.E, goal.N - me.N) < 2 && low(goal, play.me.y)) {
    const [x, z] = toScene(goal.E, goal.N);
    play.enter('foot', { x, z, y: high(goal.E, goal.N), yaw: play.me.yaw, sudden: true, again: true });
  }
  for (const id of W.stage.cast) {
    const a = actors.get(id),
      p = a?.api?.person;
    if (p && a.y === null && !a.on && !a.with && low(a, p.place[1])) ((p.place[1] = high(a.E, a.N)), (p.fresh = true));
  }
}
/** does the place one is being taken to stand? */
function there() {
  const [x, z] = toScene(me.E, me.N);
  if (!since) began = Date.now();
  since += 1;
  if (travels()) return false;
  // a journey ends on the nearest street, and that may be 300 m off: all is built there, and nobody of the scene has come. First to one's place
  if (pin && play.mode === 'foot' && Date.now() - began < 25e3) return ((quiet = 0), false);
  // up on a terrace one waits until the terrace is there
  if (goal?.point) point(goal, [goal.E, goal.N]);
  if (pin && (goal?.point || hypot(pin.E - me.E, pin.N - me.N) > 60) && Date.now() - began < 25e3) return false;
  if (goal?.kind === 'roof' && !goal.floor && (goal.point || above(goal) === undefined) && Date.now() - began < 25e3)
    return false;
  // and until it bears
  if (goal?.floor && high(goal.E, goal.N, goal.y) < goal.y - 0.3 && Date.now() - began < 25e3) return false;
  // nor before it is known how high the deck lies on which everybody will stand
  if (goal?.deck !== undefined && hypot(goal.E - me.E, goal.N - me.N) < 90 && Date.now() - began < 8e3) {
    deck(goal);
    if (goal.deck !== undefined) return false;
  }
  // work comes in waves with nothing to do in between: it has to be quiet for a while
  quiet =
    (all() || Date.now() - began > 6e3) && solid.ready(x, z, 30) && !waiting({ x, z }, 60) && stands(x, z) && !modelled(x, z)
      ? quiet + 1
      : 0;
  // what does not come at all keeps nobody waiting for ever; but many quick pictures are no proof of that
  const ms = Date.now() - began;
  // (nor does a slow machine sit in the dark until it has made 900 of them)
  return (since > 900 && ms > 25e3) || (since > 20 && ms > 40e3) || quiet > 20;
}
const spots = {};
/** where the builder of a famous place has put it, as soon as that place stands */
function point(s, p) {
  const [place, id] = s.point.split('/'),
    o = standing.get(place),
    q = o?.rows.points.find((q) => q.id === id);
  // 'place/@4.5': here, on whatever floor lies 4.5 m over the zero of that place
  if (o && !o.rough && id[0] === '@') return void ((s.deck = o.y0 + +id.slice(1)), (s.point = null));
  // from afar it stands as a rough one, on coarser land: a height taken from that is metres out
  if (!q || o.rough) return;
  const [E, N] = toCountry(...o.toScene(q.x, q.z));
  if (hypot(E - p[0], N - p[1]) < 700) {
    // whoever was given a mark beside it while it was only a dot on the map comes along; the camera looks to the place as it is now
    const [dE, dN] = [E - s.E, N - s.N];
    if (pin?.of === s) ((pin.E += dE), (pin.N += dN));
    for (const a of actors.values()) if (a.on === s) ((a.E += dE), (a.N += dN), a.api?.move(a.E, a.N, a.y, a.yaw));
    ((s.E = E), (s.N = N));
    // indoors and on terraces the floor lies above the land, and the roof is no floor
    if (q.y > 0.5 || (q.y > 0 && bare(E, N) < o.y0 + q.y - 0.5)) ((s.y = o.y0 + q.y), (s.floor = true));
    // a bridge or a step under it is only told once one is near
    else s.deck = o.y0 + (q.y ?? 0);
  } else console.warn('mission place far from its point', s.point, E | 0, N | 0);
  s.point = null;
}
function deck(s) {
  const [x, z] = toScene(s.E, s.N);
  if (!solid.ready(x, z)) return;
  const y = solid.ground(x, z, s.deck + 2, G).y;
  if (y > bare(s.E, s.N) + 0.5) ((s.y = y), (s.floor = true), (s.deck = undefined));
  else if (abs(y - s.deck) < 1) s.deck = undefined; // the land itself bears it
}
let pin = null,
  sun = null,
  began = 0, // when that was, ms
  quiet = 0, // pictures in a row with nothing left to build
  since = 0,
  under = 0; // on the way across the country since then, ms: until one is there one still sits in the old seat, at the old place
const travels = () => under && Date.now() - under < 25e3;
/** ground under a point, metres above the sea */
export const high = (e, n, y = null) => {
  const [x, z] = toScene(e, n);
  const g = solid.ground(x, z, y ?? land.at(x, z) + 1.2, G);
  // a raft or a jetty over deep water lies far above the bed
  return y === null && g.water !== null && g.water > g.y + 1.1 ? solid.ground(x, z, g.water + 1.2, G).y : g.y;
};

// the ground, or the water over it, for a camera that is not to dive
const dry = (e, n, y) => max(high(e, n, y), solid.wet(...toScene(e, n)) ?? -1e9);
/** the ground itself, and the top of whatever stands on it */
export const bare = (e, n) => solid.bare(...toScene(e, n)),
  // how high one stands on a roof or terrace, if it is built yet
  above = (p) => {
    const y = roof(p.E, p.N);
    return y > bare(p.E, p.N) + 2.5 ? y : undefined;
  },
  roof = (e, n) => {
    const [x, z] = toScene(e, n);
    return solid.ground(x, z, bare(e, n) + 300, G).y;
  };

// ---- the player ----
function sense(dt) {
  const { mode, ride } = play,
    bird = mods.bird;
  if (mode === 'fly') {
    const S = bird.state;
    [me.E, me.N] = toCountry(S.p.x, S.p.z);
    me.y = S.p.y;
    me.floor = undefined;
    me.up = S.p.y - solid.bare(S.p.x, S.p.z);
    me.yaw = -S.yaw;
    me.v = S.mode === 'perch' ? 0 : S.v;
    me.auto = !!S.auto;
    me.ride = { id: 'flytuk', name: 'flytuk', damage: 0 };
    me.g = 0;
  } else {
    const p = play.me;
    [me.E, me.N] = toCountry(p.x, p.z);
    me.y = p.y;
    me.floor = mode === 'foot' && p.y > bare(me.E, me.N) + 2 ? p.y : undefined; // on a floor over the land: to it one comes back
    me.up = p.y - high(me.E, me.N, p.y + 0.5);
    me.yaw = p.yaw;
    me.v = hypot(p.vx, p.vz);
    me.auto = false;
    if (ride) {
      const g = ride.g ?? [0, 0, 0],
        s = 1 - exp(-dt * 9);
      me.g += (hypot(g[0], g[2]) - me.g) * s;
      me.ride ??= {};
      me.ride.id = ride.id;
      me.ride.name = named ?? ride.id;
      me.ride.damage = min(1, (ride.stand?.dents?.length ?? 0) / 14);
      if (mode === 'wing') {
        me.ride.id = me.ride.name = ride.craft;
        me.v = ride.speed ?? me.v;
      }
    } else ((me.ride = null), (me.g = 0));
    // out of the air and on foot, without having come to a stop: it is broken
    me.fell = mode === 'foot' && soared > 2;
    soared = mode === 'wing' ? me.v : mode === 'foot' && me.fell ? soared : 0;
  }
  me.bump = shook;
  shook = 0;
  W.hour = told(E.hour);
  W.sky = mods.weather?.current ?? 'clear';
}
// The stories are written for a sun that rises at six and six minutes and sets at 18.24. On the day and at the place where one plays it
// may be half an hour out: the hours round dawn and dusk go with it, so first light is first light
const RISE = 6.1,
  SET = 18.4,
  near = (h, at) => max(0, min(1, (1.6 - Math.abs(h - at)) / 1)),
  byTheSun = (h) => {
    const { rise, set } = sunTimes(sky.lat, sky.lon, sky.day);
    return h + (rise - RISE) * near(h, RISE) + (set - SET) * near(h, SET);
  },
  // and back: the hour of the story that a clock shows
  told = (h) => {
    let a = h;
    for (let i = 0; i < 12; i++) a += h - byTheSun(a);
    return a;
  };
let goal = null; // where one was sent last
function move(to, o = {}) {
  const p = W.at(to),
    yaw = o.yaw ?? p.yaw ?? 0,
    [x, z] = toScene(p.E, p.N),
    far = hypot(p.E - me.E, p.N - me.N);
  since = quiet = 0;
  goal = p.on ?? p;
  if (o.hour !== undefined) W.clock(o.hour, 0);
  if (o.ride === 'flytuk' && (p.up > 6 || play.mode === 'fly')) {
    // in the air again, where one was
    if (play.mode !== 'fly') play.enter('fly', { sudden: true }); // without this it only whistles for it
    const b = mods.bird;
    b.steer?.();
    const v = b.state.p.clone().set(x, high(p.E, p.N) + max(p.up ?? 60, 25), z);
    b.flight.start(v, -yaw, 15, 0);
    return sense(0);
  }
  const id = o.ride && RIDES[o.ride]?.ids.map((i) => (i === 'flytuk' ? 'tuktuk' : i)).find((i) => SPECS[i]);
  named = lent = id ? o.ride : null;
  soared = 0;
  if (o.ride === 'paramotor' && wings) {
    // under the wing: up there where one was, or with both feet on the grass
    const g = high(p.E, p.N),
      y = p.up > 6 ? g + max(p.up, 40) : g;
    play.enter('wing', { kind: 'paramotor', again: true, x, y, z, yaw, speed: p.up > 6 ? 10 : 0, power: p.up > 6 ? 0.5 : 0 });
    return sense(0);
  }
  // just here and nowhere else, where the next street would be the wrong place: on a stand of its own
  if (p.exact && id && veh && solid.ready(x, z)) {
    const stand = veh.leave({
      id,
      x,
      z,
      y: high(p.E, p.N),
      a: PI / 2 - yaw,
      mine: true,
      look: PAINT[o.ride] ?? looks[o.ride],
    });
    if (play.mode === 'drive') play.enter('foot', { x, z, y: stand.y, yaw, sudden: true, again: true });
    play.enter('drive', { ride: { from: 'stand', v: stand, id }, sudden: true, again: true });
    [me.E, me.N] = [p.E, p.N];
    return;
  }
  const how = {
    x,
    z,
    yaw,
    sudden: true,
    again: true,
    ...(id ? { ride: id, look: PAINT[o.ride] ?? looks[o.ride] } : {}),
  };
  // the game looks for the nearest pavement; in a scene one stands just where one should, as soon as there is ground
  pin = id ? null : { E: p.E, N: p.N, yaw, t: 0, kind: p.kind, y: p.y, of: p.on ?? p };
  // where a floor is still to be found one waits for it (see below), or one would stand under it
  const open = pin && (pin.of.point || pin.of.deck !== undefined);
  if (pin && !open && solid.ready(x, z) && (p.y === undefined ? p.kind !== 'roof' : stands(x, z)))
    ((how.y = p.y ?? high(p.E, p.N)), (pin = null));
  // across the country the frames have to come along first. Whoever is on their way still and is sent on (into the scene that a story is taken
  // up again with) goes the same way: the last journey counts, or the first would end after it, in the old seat
  if ((far > 2500 || travels()) && play.jump) {
    const mine = (under = Date.now()),
      there = () => under === mine && (under = 0);
    // a boat is not looked a street for
    Promise.resolve(
      play.jump(p.E, p.N, {
        mode: id ? 'drive' : 'foot',
        yaw,
        ride: id,
        look: how.look,
        found: p.kind === 'water' || (!id && p.kind === 'field'),
      }),
    ).then(there, there);
  } else play.enter(id ? 'drive' : 'foot', how);
  [me.E, me.N] = [p.E, p.N];
}

// ---- the others ----
const actors = new Map(), // who -> { E, N, yaw, y, act, api, tall, with }
  side = (yaw, right, ahead) => [sin(yaw) * ahead + cos(yaw) * right, cos(yaw) * ahead - sin(yaw) * right];
function actor(id, place, o = {}) {
  const was = actors.get(id);
  if (place === null) {
    if (was?.wears) things.wear(was.wears, null);
    was?.api?.remove();
    if (was?.hull) gone(was.hull);
    actors.delete(id);
    return null;
  }
  const p = W.at(place),
    C = cast(id),
    a = was ?? { id, tall: 1.62 };
  Object.assign(a, { E: p.E, N: p.N, y: p.y ?? null, yaw: o.yaw ?? p.yaw ?? atan2(me.E - p.E, me.N - p.N), pose: o.pose ?? null, with: false, stays: o.stays ?? true }); // prettier-ignore
  a.sits = sits(a.pose);
  a.floor = !!p.floor;
  a.on = p.point || p.deck !== undefined ? p : null; // the floor it stands on is not known yet
  a.kind = p.kind ?? o.kind;
  if (was) {
    // who drove along gets out here, or they would be drawn in the parked car for the whole of the scene
    if (a.api?.person?.inside) Object.assign(a.api.person, { inside: null, ridden: false });
    a.inside = false;
    a.api?.move(a.E, a.N, a.y, a.yaw);
    a.api?.act(does(a.pose));
    a.api?.be?.({ sit: a.sits || undefined, mud: a.pose === 'mud' ? 0.85 : 0 }); // they may be far off still: it is kept until they come
  } else {
    actors.set(id, a);
    if (LOOSE[movers.get(id)?.kind]) mover(id, null); // it has stopped running away
    if (C && !C.animal && !folk) a.wants = o; // as soon as the crowd is there
    if (C && !C.animal && folk) {
      const b = body(id, C.look);
      a.tall = b.tall;
      a.api = folk.put({ id: 'story/' + id, E: a.E, N: a.N, y: a.y, yaw: a.yaw, row: b.row, seed: b.seed, role: b.role, name: { th: C.name[0], en: C.name[1] }, act: does(a.pose), sit: a.sits || undefined, mute: !o.own, mud: a.pose === 'mud' ? 0.85 : 0, lines: (C.hum ?? []).map(([th, en]) => ({ th, en })) }); // prettier-ignore
    } else if (C?.animal) ((a.tall = 0.5), (a.yaw = o.yaw ?? a.yaw), (a.api = furry(a, C)));
  }
  return a;
}
/** somebody who waits turns to the player who comes up to them */
W.turns = (id) => {
  const a = actors.get(id),
    p = a?.api?.person;
  if (!p || a.sits || a.with || a.turns !== undefined) return;
  const yaw = atan2(me.E - a.E, me.N - a.N);
  if (abs(turn(yaw - p.yaw)) > 0.5) a.turns = yaw;
};
/** the people of a mission are sewn before one meets them */
W.people = (steps) => {
  const ids = new Set(),
    look = (v) => {
      if (typeof v === 'string') return void (v.length < 16 && cast(v)?.look && !cast(v).animal && ids.add(v));
      if (v && typeof v === 'object') for (const k in v) (Array.isArray(v) || look(k), look(v[k]));
    };
  look(steps);
  folk?.expect?.([...ids].filter((id) => !actors.has(id)).slice(0, 9).map((id) => { const b = body(id, cast(id).look); return { id: 'story/' + id, row: b.row, seed: b.seed, role: b.role }; })); // prettier-ignore
};
/** the animals of a mission get their bodies as it begins, not when they are first looked at */
W.beasts = (steps) => {
  const t = JSON.stringify(steps);
  if (/"(tok)"/.test(t)) play.animals?.ready?.('dog');
  if (t.includes('"monkey"')) play.animals?.ready?.('macaque');
  if (t.includes('"pod"')) play.animals?.ready?.('dolphin');
  if (t.includes('"lizard"')) play.animals?.ready?.('monitor');
  if (t.includes('"billy"')) play.animals?.ready?.('goat');
  for (const k of ['elephant', 'buffalo', 'pony']) if (t.includes(`"kind":"${k}"`)) play.animals?.ready?.(k);
  if (t.includes('"glasses"') && t.includes('"monkey"')) setTimeout(() => things.wear('glasses', null, true), 1500);
  if (t.includes('"kind":"hat"')) things.wear('hat', null, true);
};
/** An animal with a part, behind the same handle as a person: the dog of the counter, the monkey of Lopburi */
const PAWS = { graze: 'graze', nap: 'sleep', sit: 'sit', eat: 'eat', sleep: 'sleep' },
  paws = (pose) => PAWS[pose] ?? 'stand';
function furry(a, C) {
  if (!play.animals?.put) return null;
  const floor = (E, N, y) => y ?? high(E, N),
    make = () =>
      play.animals.put({ kind: C.animal, id: 'story/' + a.id, E: a.E, N: a.N, y: floor(a.E, a.N, a.y), yaw: PI / 2 - a.yaw, pose: paws(a.pose), scale: C.look.scale, coat: C.look.fur, tips: C.look.tips, seed: 4412 }); // prettier-ignore
  let g = make(),
    go = null;
  return {
    beast: () => g,
    act: (what) => (g.busy || g.act(paws(what)), g),
    move(E, N, y, yaw) {
      if (y === -500) return g.remove();
      if (hypot(g.E - E, g.N - N) < 0.3) return g.act(paws(a.pose), PI / 2 - yaw);
      g.remove();
      g = make();
    },
    // it stands somewhere before it sets out
    walk(way, v, then, done, yaw) {
      go = () => g.walk(way, { v, then: paws(then), yaw: yaw === undefined ? undefined : PI / 2 - yaw }, done);
    },
    step: () => go && g.beast.here && (go(), (go = null)),
    remove: () => g.remove(),
  };
}
const person = (id) => actors.get(id)?.api?.person ?? null;
// somebody comes along: on foot a step behind, else in the seat
function company(id, on) {
  const a = actors.get(id);
  if (!on) {
    if (a?.with) actor(id, null);
    return;
  }
  const [e, n] = side(me.yaw, 1.1, -1.2),
    b = actor(id, a ? { E: a.E, N: a.N, yaw: a.yaw } : { E: me.E + e, N: me.N + n, yaw: me.yaw });
  b.with = true;
}
/** The camera looks at their heads: it goes along slowly, quicker when they sit down or get up, and all at once only at a cut */
function eyes(a, y, far, dt) {
  const off = abs(y - (a.eyes ?? 9)) > far;
  if (a.eyes === undefined || (off && !(W.stage?.t > 0.1))) a.eyes = y;
  else a.eyes += (y - a.eyes) * min(1, dt * (off ? 5 : 1.5));
}
const wades = (E, N) => {
  const [x, z] = toScene(E, N);
  return solid.wet(x, z) !== null;
};
function walkers(dt) {
  let k = 0;
  for (const [id, a] of actors) {
    a.api?.step?.();
    if (a.wears && a.api?.beast) onNose(a.wears, a.api.beast());
    else if (a.wears && a.api?.person) onFace(a.wears, a.api.person);
    // an animal's head is higher when it sits and near the ground when it sleeps or grazes: the camera has to know
    const b = a.api?.beast?.()?.beast,
      r = b?.here && b.body?.rig;
    if (r?.no?.head !== undefined) {
      const y = (r.X[r.no.head * 3 + 1] + 0.04) * b.scale;
      if (y > 0.05 && y < 3) eyes(a, y, 0.4, dt);
    }
    // whoever plays a part does not hold a hand over their head when it rains
    const p = a.api?.person;
    if (p) p.dry = true;
    // where their eyes are, however they sit; slowly, so that no camera nods with them
    if (p?.body?.p && !p.fresh) {
      const i = BONE.head * 3,
        y = p.body.toScene([p.body.p[i], p.body.p[i + 1], p.body.p[i + 2]])[1] + 0.07 * (p.body.k || 1) - p.y;
      if (y > 0.3 && y < 2) eyes(a, y, 0.25, dt);
    }
    if (p && a.turns !== undefined) {
      const left = turn(a.turns - p.yaw),
        by = max(-2.6 * dt, min(2.6 * dt, left));
      a.yaw = p.yaw = p.home = p.yaw + by;
      if (abs(left) < 0.03) a.turns = undefined;
    }
    // the ground was still coarse when they came: up or down with it when the fine one is there
    if (p?.place && !a.with && a.y === null && (a.tread = (a.tread ?? 0) - dt) < 0) {
      a.tread = 0.4;
      const y = high(a.E, a.N);
      if (abs(y - p.place[1]) > 0.03) p.y = p.place[1] = y;
    }
    if (!a.with || !a.api) continue;
    do k++;
    while (play.online?.seated?.(k)); // there sits somebody else who plays
    const inside = play.mode !== 'foot',
      seats = play.ride?.matrix && play.ride.seats?.length;
    if (inside !== !!a.inside) {
      a.inside = inside;
      const [e, n] = side(me.yaw, 1.4, -0.6);
      if (!inside) {
        if (p) Object.assign(p, { inside: null, ridden: false, seat: 0 });
        ((a.E = me.E + e), (a.N = me.N + n), a.api.move(a.E, a.N, null, me.yaw));
        a.api.act?.('stand');
      } else if (!(p && seats > k)) a.api.move(a.E, a.N, -500, 0); // no seat for them to be seen on: a flying tuk-tuk, a bicycle, a cat
    }
    // their company sends away whoever is far from where it was put, and lets them come when one is near; said without move(), at which they blink
    const q = inside && seats > k && folk?.company?.puts.get('story/' + id);
    if (q) ((q.E = a.E = me.E), (q.N = a.N = me.N));
    // the seat behind the driver, or beside; js/th/folk keeps them on it
    if (inside && p && seats > k && p.inside?.seat !== k) {
      Object.assign(p, {
        inside: { seat: k },
        ridden: true,
        seat: 0.36,
        act: null,
        base: null,
        off: [0, 0],
        offV: [0, 0],
        fresh: true,
      });
    } else if (inside && p?.inside && !(seats > k)) {
      Object.assign(p, { inside: null, ridden: false, seat: 0 });
      a.api.move(a.E, a.N, -500, 0);
    }
    if (inside) continue;
    // whoever has brought an elephant walks at her shoulder, the others behind the player
    const her = [...movers.values()].find((m) => m.kind === 'elephant' && m.at_)?.at_,
      q_ = her ?? me,
      [e, n] = her ? side(her.yaw, 1.75, 1.1) : side(me.yaw, k % 2 ? 1.2 : -1.2, -1 - 0.7 * k),
      d = hypot(q_.E + e - a.E, q_.N + n - a.N);
    if (her && wades(q_.E + e, q_.N + n)) continue; // he stays on the bank
    if (d > 25) ((a.E = q_.E + e), (a.N = q_.N + n), a.api.move(a.E, a.N, null, q_.yaw));
    else if (d > 1.6) {
      const v = min(max(1.2, (her ? 1.7 : me.v) * 1.05), 6.9, d * 1.6); // whoever runs is not left alone: 6.4 m/s
      a.E += ((q_.E + e - a.E) / d) * v * dt;
      a.N += ((q_.N + n - a.N) / d) * v * dt;
      if ((a.due = (a.due ?? 0) - dt) < 0) ((a.due = 0.25), a.api.walk([[a.E, a.N], [q_.E + e, q_.N + n]], v)); // prettier-ignore
    }
  }
}

// ---- animals with a part to play ----
/** list: [{ kind, scale, from, to: [right, ahead], v, after, halt: [right, ahead, seconds, pose] }], metres from the player at the moment of
 *  herd.go(). Until then they wait somewhere aside, so that their bodies are ready; they are gone when far away.
 *  shots: [[second, which, [right, ahead, up], fov, height it looks at], ...]: the camera stands there and keeps its eye on that one */
let beasts = [];
function herd(list) {
  for (const b of beasts.splice(0)) b.g?.remove();
  list?.forEach((q, i) => {
    const [e, n] = side(me.yaw, 70, 40 + i * 6);
    beasts.push({ ...q, i, at: [me.E + e, me.N + n], yaw: 0, t: null, k: 0 });
  });
}
const beast = (b) => play.animals?.put?.({ kind: b.kind, id: 'story/beast' + b.i, E: b.at[0], N: b.at[1], yaw: b.yaw, scale: b.scale, seed: 40 + b.i * 7 }); // prettier-ignore
// while the camera is on them the traffic waits behind the player and on the far side, and whoever was just between is out of the picture
let waits = [];
function halt(at) {
  for (const g of waits.splice(0)) traffic.guests.splice(traffic.guests.indexOf(g), 1);
  if (!at) return;
  const spot = (q) => {
      const p = at(q),
        [x, z] = toScene(...p);
      return { x, y: -z, h: high(...p) };
    },
    mid = spot([0, 13]);
  for (const v of [...traffic.cars]) if (hypot(v.x - mid.x, v.y - mid.y) < 24) traffic.leave(v);
  waits = [-3, 34].map((a) => ({ ...spot([0, a]), r: 7 }));
  traffic.guests.push(...waits);
}
function beastly(dt) {
  if (waits.length && !W.stage) halt(null);
  for (let i = beasts.length - 1; i >= 0; i--) {
    const b = beasts[i];
    b.g ??= beast(b);
    if (!b.g || b.t === null) continue;
    b.t += dt;
    if (b.k === 0 && b.t > (b.after ?? 0)) {
      b.k = 1;
      b.g.walk([b.way[0]], { v: b.v ?? 1.3, then: b.halt?.[3] ?? 'stand' }, () => ((b.k = b.halt ? 2 : 4), (b.t = 0)));
      if (b.halt) b.g.look('me');
    } else if (b.k === 2 && b.t > b.halt[2]) {
      b.k = 3;
      b.g.look(null).walk([b.way[1]], { v: b.v ?? 1.3, then: 'eat' }, () => (b.k = 4));
    }
    if (hypot(b.g.E - me.E, b.g.N - me.N) > 160) (b.g.remove(), beasts.splice(i, 1));
  }
}
herd.go = (shots) => {
  const o = { E: me.E, N: me.N, yaw: me.yaw },
    at = ([r, a]) => {
      const [e, n] = side(o.yaw, r, a);
      return [o.E + e, o.N + n];
    };
  for (const b of beasts) {
    b.g?.remove();
    b.at = at(b.from);
    b.way = [b.halt && at(b.halt), at(b.to)].filter(Boolean);
    b.yaw = PI / 2 - atan2(b.way[0][0] - b.at[0], b.way[0][1] - b.at[1]);
    b.t = 0;
    b.g = beast(b);
  }
  if (!shots || !beasts.length || play.mode === 'map') return;
  halt(at);
  const all = [...beasts],
    st = { cast: [], shot: 0, t: 0, eyes: null, line() {}, cut() {} };
  st.frame = (dt) => {
    st.t += dt;
    st.shot = max(
      0,
      shots.findLastIndex((q) => q[0] <= st.t),
    );
    const [, who, [r, a, up], fov, h] = shots[st.shot],
      [E, N] = at([r, a]),
      b = all[who],
      to = [b.g?.E ?? b.at[0], b.g?.N ?? b.at[1]],
      want = [...to, high(...to) + h];
    // slowly after it, as a hand turns a camera
    st.eyes = st.eyes?.shot === st.shot ? st.eyes : Object.assign(want.slice(), { shot: st.shot });
    for (let i = 0; i < 3; i++) st.eyes[i] += (want[i] - st.eyes[i]) * min(1, dt * 2.5);
    return { eye: [E, N, high(E, N) + up], at: st.eyes, fov, dof: 0.35 };
  };
  W.stage = st;
  if (ctx.C.pilot !== shoot) before_ = ctx.C.pilot;
  ctx.C.pilot = shoot;
};
W.herd = herd;

// whoever sits has a stool to sit on, unless on the floor or in a boat
function stools() {
  const L = [];
  for (const a of actors.values()) if (a.sits > 0.2 && !a.with && a.api?.person && !a.api.person.fresh && a.kind !== 'water') L.push({ E: a.E, N: a.N, y: a.y ?? high(a.E, a.N), yaw: a.yaw }); // prettier-ignore
  things.stools(L);
}

// whoever sits in a boat on the water has one under them, the paddle across the knees; it rocks with the water, and they with it
function hulls() {
  for (const a of actors.values()) {
    const rows = a.pose === 'row' && a.kind === 'water' && !a.with;
    if (!rows) {
      if (a.hull) (gone(a.hull), (a.hull = null), a.api?.person && (a.api.person.ridden = false));
      continue;
    }
    const p = a.api?.person;
    if (!veh || !p || hypot(a.E - me.E, a.N - me.N) > 250) continue;
    const S = SPECS.rowboat,
      [hx, hy] = S.seats[0].hip,
      d = PI / 2 - a.yaw,
      [px, pz] = toScene(a.E, a.N),
      x = px - cos(d) * hx,
      z = pz + sin(d) * hx,
      wet = solid.wet(px, pz);
    if (wet === null) continue;
    const t = performance.now() / 1000 + a.E,
      y = wet + 0.02 * sin(t * 1.1);
    a.hull ??= veh.leave({ id: 'rowboat', x, z, y, a: d, led: true });
    Object.assign(a.hull, { x, z, y, a: d, v: 0, va: 0, roll: 0.025 * sin(t * 0.8) });
    const sy = y + hy - 0.262 * a.tall;
    Object.assign(p, {
      ridden: true,
      seat: 0.36,
      x: px,
      y: sy,
      z: pz,
      yaw: a.yaw,
      home: a.yaw,
      place: [px, sy, pz],
      base: 'sit',
    });
  }
}

// ---- vehicles that wait, and those that drive ahead ----
const looks = {}; // ride -> the colour of the one that was driven last: it comes back in the same
let lent = null; // what one was put into, until it is known as the one of the story
const cars = new Map(), // name -> { ride, id, E, N, yaw, stand }
  movers = new Map();
function vehicle(name, ride, place, stays = false) {
  const old = cars.get(name);
  if (ride === null) {
    if (old?.stand && old.stand !== play.ride?.stand) gone(old.stand);
    return void cars.delete(name);
  }
  if (place === null && old && hypot(old.E - me.E, old.N - me.N) < 40) return;
  const p = place ? W.at(place) : { E: me.E, N: me.N, yaw: undefined };
  // it stood there in the scene before already: the same one, not another in another colour
  if (place && old?.stand && old.ride === ride && old.at === place && hypot(old.stand.x - toScene(p.E, p.N)[0], old.stand.z - toScene(p.E, p.N)[1]) < 3) return void (old.stays = stays); // prettier-ignore
  if (place) delete looks[ride]; // another one
  if (old?.stand && old.stand !== play.ride?.stand) gone(old.stand);
  cars.set(name, { ride, at: place, id: RIDES[ride].ids.map((i) => (i === 'flytuk' ? 'tuktuk' : i)).find((i) => SPECS[i]) ?? 'tuktuk', E: p.E, N: p.N, yaw: p.yaw, stand: null, stays, road: !place || P[place]?.[2] === 'road', wing: ride === 'paramotor' && ctx?.E ? 'story ' + name : null }); // prettier-ignore
}
const gone = (s) => {
  if (s.away) return s.away();
  const i = veh?.stands.indexOf(s) ?? -1;
  if (i >= 0) veh.stands.splice(i, 1);
};
// the real thing, as it stands on beaches and hills (js/th/transit/wings.js); without it a flying tuk-tuk will do
let wings = null,
  asking = null,
  soared = 0; // how fast one went under the wing a moment ago
const wing_ = () =>
  (asking ??= import('../../th/transit/wings.js').then(
    (m) => (wings = m),
    () => {
      for (const c of cars.values()) c.wing = null;
    },
  ));
function whereCar(name) {
  const c = cars.get(name) ?? [...cars.values()].reverse().find((c) => c.ride === name);
  if (!c) return null;
  if (c.stand) [c.E, c.N] = toCountry(c.stand.x, c.stand.z);
  return { E: c.E, N: c.N, h: 0, yaw: c.stand ? PI / 2 - c.stand.a : (c.yaw ?? 0) };
}
// they are put there once the ground is
function park() {
  if (!veh || travels()) return;
  // put into the seat of a new one: that is the one of the story now, and the old one does not stay behind in the ditch
  if (lent && play.mode === 'drive' && play.ride?.stand) {
    const c = [...cars.values()].reverse().find((c) => c.ride === lent && !c.wing);
    if (c && c.stand !== play.ride.stand) {
      if (c.stand) gone(c.stand);
      c.stand = play.ride.stand;
    }
    lent = null;
  }
  if (play.mode === 'drive' && named && play.ride?.stand?.look) looks[named] = play.ride.stand.look;
  for (const c of cars.values()) {
    if (c.wing) {
      if (!wings) wing_();
      else if (!wings.leave.there(c.wing) && hypot(c.E - me.E, c.N - me.N) < 400 && solid.ready(...toScene(c.E, c.N), 12)) {
        const w = wings.leave(c.wing, 'paramotor', c.E, c.N, c.yaw ?? 0, high(c.E, c.N));
        c.stand = { get x() { return toScene(w.E, w.N)[0]; }, get z() { return toScene(w.E, w.N)[1]; }, away: () => wings.leave.gone(c.wing) }; // prettier-ignore
      }
      continue;
    }
    if (c.stand) {
      if (play.ride?.stand === c.stand) named = c.ride;
      continue;
    }
    if (hypot(c.E - me.E, c.N - me.N) > 180) continue;
    const [x, z] = toScene(c.E, c.N);
    if (!solid.ready(x, z, 20)) continue;
    // a boat comes to whoever waits on the pier for it
    const [mx, mz] = toScene(me.E, me.N),
      q =
        !c.stays && // who knows a way to it finds it there and nowhere else
        ((SPECS[c.id].water && play.mode === 'foot' && hypot(c.E - me.E, c.N - me.N) < 60 && veh.berth(c.id, mx, mz)) ||
          ((c.road || SPECS[c.id].water) && veh.room(c.id, x, z, c.yaw ?? null)));
    c.stand = veh.leave({ id: c.id, x, z, a: PI / 2 - (c.yaw ?? 0), mine: true, look: PAINT[c.ride], ...(q || {}) });
  }
}
function mover(key, o) {
  const m = movers.get(key);
  if (!o) {
    if (m) (m.loose ? m.away() : gone(m.stand), m.api?.remove(), movers.delete(key));
    return;
  }
  // the one that took it is the one that runs
  if (LOOSE[o.kind] && actors.has(key)) actor(key, null);
  if (!m && LOOSE[o.kind]) return void movers.set(key, { kind: o.kind, stand: null, loose: LOOSE[o.kind], away: () => (things.wear(o.kind, null), things.wear('glasses', null), stays(m_(key)) || off(m_(key))) }); // prettier-ignore
  if (!m) movers.set(key, { id: RIDES[o.kind].ids.map((i) => (i === 'flytuk' ? 'tuktuk' : i)).find((i) => SPECS[i]), kind: o.kind, who: o.who, n: o.n, stand: null }); // prettier-ignore
}
function pose(key, e, n, yaw, v) {
  const m = movers.get(key);
  if (!m || !(m.loose || (m.id && veh))) return;
  const [x, z] = toScene(e, n),
    a = PI / 2 - yaw;
  Object.assign(m, { E: e, N: n, yaw, v });
  if (m.loose) return ((m.led = true), m.loose(m));
  // under a bridge no water is found: as high as before
  const y = SPECS[m.id].water ? (solid.wet(x, z) ?? m.stand?.y ?? 0) : high(e, n, m.stand?.y ? m.stand.y + 1 : null);
  if (!m.stand)
    m.stand = veh.leave({ id: m.id, x, z, y, a, led: true, look: PAINT[m.kind] ?? (m.n && { colour: veh.paintOf(m.id, m.n) }) });
  const s = m.stand;
  Object.assign(s, { x, z, y: s.y + (y - s.y) * 0.4, a: s.a + turn(a - s.a) * 0.3, v, va: 0 });
  s.vx = v * cos(s.a);
  s.vz = -v * sin(s.a);
  helm(m, key);
}
// the elephant one walks beside: her own pace and her own feet, the bell at her throat; at the end of the way she goes on into the water and bathes
const bathers = []; // still there when the story is over or given up, in the water or grazing, until nobody is near
function stays(m) {
  if (m?.kind !== 'elephant' || !m.g) return false;
  if (!m.bath) {
    m.g.gone();
    m.g = play.animals.put({ kind: 'elephant', id: 'story/elephant', scale: 0.98, seed: 5212, E: m.at_.E, N: m.at_.N, y: m.y, yaw: PI / 2 - m.at_.yaw, pose: 'eat' }); // prettier-ignore
    m.g.gone = m.g.remove;
  }
  return bathers.push(m.g);
}
function amble(dt) {
  for (let i = bathers.length - 1; i >= 0; i--)
    if (hypot(bathers[i].E - me.E, bathers[i].N - me.N) > 300) bathers.splice(i, 1)[0].gone();
  for (const m of movers.values()) {
    if (m.kind !== 'elephant' || m.E === undefined) continue;
    const from = m.at_ ?? { E: m.E, N: m.N, yaw: m.yaw },
      led = (m.idle = m.led ? 0 : (m.idle ?? 0) + dt) < 0.5;
    m.led = false;
    if (!m.bath) {
      const k = min(1, dt * 3),
        [x0, z0] = toScene(from.E, from.N);
      from.E += (m.E - from.E) * k;
      from.N += (m.N - from.N) * k;
      const [x, z] = toScene(from.E, from.N),
        v = hypot(x - x0, z - z0) / max(dt, 1e-3);
      // she turns slowly, and stops with her feet
      m.v_ = (m.v_ ?? 0) + (v - (m.v_ ?? 0)) * min(1, dt * 4);
      if (m.v_ > 0.15) from.yaw += max(-0.7 * dt, min(0.7 * dt, turn(m.yaw - from.yaw)));
      m.y = high(from.E, from.N, m.y ? m.y + 1 : null);
      m.at_ = from;
      m.g ??= play.animals?.puppet?.({ kind: 'elephant', id: 'story/elephant', scale: 0.98, seed: 5212 });
      m.g?.put(x, m.y, z, PI / 2 - from.yaw, m.v_ > 0.06 ? m.v_ : 0, min(0.1, dt));
      // a scene may say where she bathes, bath: [right, ahead, yaw]: she is in it when the picture cuts there
      const sc = W.stage?.spec,
        at = sc?.bath && W.at(sc.at);
      if ((!led || at) && m.g) {
        const to = at ? side(at.yaw, sc.bath[0], sc.bath[1]).map((q, i) => q + (i ? at.N : at.E)) : deep(from.E, from.N);
        if (at) (([from.E, from.N] = to), (from.yaw = at.yaw + sc.bath[2] * RAD));
        if (to) {
          m.g.gone();
          m.bath = m.g = play.animals.put({ kind: 'elephant', id: 'story/elephant', scale: 0.98, seed: 5212, E: from.E, N: from.N, yaw: PI / 2 - from.yaw }); // prettier-ignore
          m.g.gone = m.g.remove;
          if (at) m.g.act('douse');
          else m.g.walk([to], { v: 1.5, then: 'douse' });
        }
      }
    }
    if (m.bath) ((from.E = m.g.E), (from.N = m.g.N), (from.yaw = PI / 2 - m.g.beast.yaw));
    const b = m.g?.beast,
      R = b?.body?.rig,
      i = R?.no.neck1;
    if (i === undefined || !b.here || !(b.near > 0)) things.wear('bell', null);
    else {
      const q = [1.0 - R.at[i * 3], 1.36 - R.at[i * 3 + 1], 0],
        p = [0, 1, 2].map((k) => R.X[i * 3 + k] + R.R[i * 9 + k * 3] * q[0] + R.R[i * 9 + k * 3 + 1] * q[1]);
      things.wear('bell', { x: b.x + p[0] * b.scale, y: b.y + p[1] * b.scale, z: b.z + p[2] * b.scale, turn: [0.12 * sin(b.beat), -b.yaw, 0.1 * sin(b.beat * 0.5)], size: 1.6 }); // prettier-ignore
    }
  }
}
// where the water near a bank is deep enough to bathe in
function deep(E, N) {
  for (let r = 6; r < 60; r += 3)
    for (let a = 0; a < 24; a++) {
      const [e, n] = [E + sin(a * 0.2618) * r, N + cos(a * 0.2618) * r],
        [x, z] = toScene(e, n),
        wet = solid.wet(x, z);
      if (wet !== null && wet - bare(e, n) > 0.9 && wet - bare(e, n) < 1.9) return [e, n];
    }
  return null;
}
const m_ = (key) => movers.get(key),
  off = (m) => (m?.g?.gone ?? m?.g?.remove)?.();
// what is chased and is no vehicle
const LOOSE = {
  // runs ahead on its four hands, the spectacles on its nose
  monkey(m, caught) {
    const y = high(m.E, m.N, m.stand ? m.stand.y + 1 : null),
      [x, z] = toScene(m.E, m.N),
      now = performance.now();
    m.stand = { y };
    m.tall = caught ? 0.42 : 0.52;
    if (caught) {
      if (m.sat) return m.bare || onNose('glasses', m.g);
      off(m);
      m.turned = atan2(me.E - m.E, me.N - m.N);
      m.sat = m.g = play.animals?.put?.({ kind: 'macaque', id: 'story/runaway', E: m.E, N: m.N, y, yaw: PI / 2 - m.turned, pose: 'sit', scale: 1.15, seed: 77 }); // prettier-ignore
      if (m.g) m.g.beast.chin = 0.95;
      return m.g?.look('me');
    }
    if (m.sat) (off(m), (m.g = m.sat = m.bare = null));
    m.g ??= play.animals?.puppet?.({ kind: 'macaque', id: 'story/runaway', scale: 1.15, seed: 77 });
    m.turned = (m.turned ?? m.yaw) + turn(m.yaw - (m.turned ?? m.yaw)) * 0.12;
    m.g?.put(x, y, z, PI / 2 - m.turned, m.v, min(0.1, (now - (m.at ?? now - 16)) / 1000));
    m.at = now;
    if (m.g) onNose('glasses', m.g);
  },
  elephant(m) {
    m.stand = { y: m.y }; // she is moved in amble()
  },
  // a straw hat in the wind: rolls on its brim, hops, and turns over
  hat(m) {
    const y = high(m.E, m.N, m.stand ? m.stand.y + 1 : null);
    m.stand = { y };
    const t = (m.t = (m.t ?? 0) + m.v * 0.011),
      hop = abs(sin(t * 1.7)) * (m.led ? 1.1 + 1.6 * sin(t * 0.6) ** 2 : 0.4),
      // from one side of the lane to the other, or whoever rides behind it hides it from the eye
      aside = m.led ? 2.1 * sin(t * 0.75) : 0,
      [x, z] = toScene(m.E + aside * cos(m.yaw), m.N - aside * sin(m.yaw));
    things.wear('hat', {
      x,
      y: y + 0.22 + hop + (m.lift ?? 0),
      z,
      turn: [t * 3.1, PI - m.yaw, 0.5 + 0.7 * sin(t * 0.9)],
      size: m.led ? 3 : 1.25, // it has to be seen from a motorbike behind it
    });
  },
};
// spectacles sit where the eyes are, whatever the head does
function onNose(id, g) {
  const b = g.beast,
    r = b.body?.rig,
    h = r?.no.head;
  if (h === undefined || !b.here) return things.wear(id, null);
  const q = [0.294 - r.at[h * 3], 0.403 - r.at[h * 3 + 1], 0],
    p = [0, 1, 2].map((k) => r.X[h * 3 + k] + r.R[h * 9 + k * 3] * q[0] + r.R[h * 9 + k * 3 + 1] * q[1]);
  things.wear(id, { x: b.x + p[0] * b.scale, y: b.y + p[1] * b.scale, z: b.z + p[2] * b.scale, R: r.R, o: h * 9, size: 0.72 * b.scale, hold: [0, 0.029, 0.03], twist: 20 }); // prettier-ignore
}
// the same before the eyes of a person
function onFace(id, { body: b, fresh }) {
  if (fresh || !b?.p || !isFinite(b.p[BONE.head * 3])) return things.wear(id, null);
  const [o, front, top] = [[0, 1.515, 0.1], [0, 1.515, 1.1], [0, 2.515, 0.1]].map((v) => b.point(BONE.head, ...v)),
    size = b.scale || 1,
    [f, u] = [front, top].map((q) => q.map((v, i) => (v - o[i]) / size)),
    R = [0, 1, 2].flatMap((i) => { const [j, k] = [(i + 1) % 3, (i + 2) % 3]; return [f[i], u[i], f[j] * u[k] - f[k] * u[j]]; }); // prettier-ignore
  things.wear(id, { x: o[0], y: o[1], z: o[2], R, o: 0, size, hold: [0, 0.029, 0.03], twist: 20 });
}
// what is known by its colour
const PAINT = {
  blackpickup: { colour: [0.022, 0.024, 0.029], seed: 0.31 },
  flytuk: { colour: [0.42, 0.016, 0.02], seed: 0.31 }, // Number One, before it takes off
  van: { colour: [0.012, 0.17, 0.075], seed: 0.31 }, // the puppet troupe's
  songthaew: { colour: [0.45, 0.02, 0.02], seed: 0.31 }, // the red trucks of Chiang Mai: the only ones the story drives
};
// whoever steers sits in it, unless they are standing somewhere else in the story just now
function helm(m, key) {
  const C = cast(m.who),
    near = hypot(m.E - me.E, m.N - me.N) < 60 && !actors.has(m.who);
  if (!near || !folk || !C?.look) {
    m.api?.remove();
    m.api = null;
    return;
  }
  const s = m.stand,
    [hx, hy, hz] = SPECS[m.id].seats[0].hip,
    c = cos(s.a),
    q = sin(s.a),
    x = s.x + c * hx + q * hz,
    z = s.z - q * hx + c * hz,
    b = (m.body ??= body(m.who, C.look)),
    y = s.y + hy - 0.262 * b.tall,
    [E, N] = toCountry(x, z),
    yaw = PI / 2 - s.a;
  m.api ??= folk.put({ id: 'story at the wheel ' + key, E, N, y, yaw, row: b.row, seed: b.seed, role: b.role, name: { th: C.name[0], en: C.name[1] }, act: 'steer', sit: 0.36, mute: true }); // prettier-ignore
  m.api.goes?.(E, N, y, yaw);
  const p = m.api.person;
  if (p) Object.assign(p, { ridden: true, x, y, z, yaw, home: yaw, place: [x, y, z], act: null, base: 'steer' });
}

// Who stands on the deck of a sound truck and goes on dancing while somebody else drives. deck: { id: the vehicle, y: how high, on: [[who, along, to the right,
// turned, what they do, from this step on], ...] } of a mission. Whoever plays a part in a scene just now is not up there
const band = new Map();
/** people of the story who are drawn elsewhere, on a boat of the fleet: who -> { E, N, y, yaw, tall }, so that the camera of a scene finds them */
export const aboard = new Map();
let truck = null; // where it was when it was last driven
/** the crowd of js/th/folk, once it is there */
export const people = () => folk;
export function onDeck(D, i) {
  if (!D) {
    for (const b of band.values()) b.api?.remove();
    band.clear();
    truck = null;
    return;
  }
  if (play.mode === 'drive' && play.ride?.id === D.id && play.ride.matrix)
    (truck ??= new Float64Array(16)).set(play.ride.matrix.elements);
  if (!truck || !folk) return;
  const m = truck,
    along = atan2(m[0], -m[2]); // which way it looks
  for (const [id, x, z, turn, act, from = 0] of D.on) {
    let b = band.get(id);
    if (i < from || actors.has(id) || hypot(play.me.x - m[12], play.me.z - m[14]) > 120) {
      b?.api?.remove();
      band.delete(id);
      continue;
    }
    const at = (k) => m[k] * x + m[4 + k] * D.y + m[8 + k] * z + m[12 + k],
      [E, N] = toCountry(at(0), at(2)),
      yaw = along + turn * RAD,
      C = cast(id);
    if (!b) {
      b = body(id, C.look);
      b.api = folk.put({ id: 'story on deck ' + id, E, N, y: at(1), yaw, row: b.row, seed: b.seed, role: b.role, name: { th: C.name[0], en: C.name[1] }, act: does(act), mute: true }); // prettier-ignore
      band.set(id, b);
    }
    Object.assign(b, { E, N, y: at(1), yaw });
    b.api.goes?.(E, N, at(1), yaw);
    const p = b.api.person;
    if (p)
      Object.assign(p, {
        ridden: true,
        x: at(0),
        y: at(1),
        z: at(2),
        yaw,
        home: yaw,
        place: [at(0), at(1), at(2)],
        base: does(act),
        dry: true,
      });
  }
}

// ---- scenes ----
let before_ = null; // who moved the camera until now
const eyeOf = {
  aspect: () => E.camera.aspect,
  who(id) {
    if (id === 'you') {
      const p = play.me;
      // in a boat one sits far from its middle
      const S = play.mode === 'drive' && SPECS[play.ride?.id],
        m = S?.water && play.ride.matrix;
      if (m) {
        const [a, b, c] = S.seats[0].hip,
          e = m.elements ?? m,
          at = (i) => e[i] * a + e[4 + i] * b + e[8 + i] * c + e[12 + i],
          [E, N] = toCountry(at(0), at(2));
        return { E, N, y: at(1) - 0.45, yaw: me.yaw, tall: 1.68, sits: 0.36 };
      }
      return play.mode === 'map' ? null : { E: me.E, N: me.N, y: p.y - (play.mode === 'fly' ? 0.9 : 0), yaw: me.yaw, tall: 1.68 };
    }
    const a = actors.get(id);
    if (a) {
      // where they really stand: walls and other people may have moved them aside. A dog nobody can draw yet is not looked at
      const p = person(id);
      if (!a.api) return null;
      const [E, N] = p && !p.fresh ? toCountry(p.x, p.z) : [a.E, a.N],
        off = hypot(E - a.E, N - a.N) < 6;
      return { E: off ? E : a.E, N: off ? N : a.N, y: p?.y ?? a.y ?? high(a.E, a.N), yaw: p && !p.fresh ? p.yaw : a.yaw, tall: a.tall, sits: a.sits, eyes: a.eyes, rides: !!(a.with && a.inside) }; // prettier-ignore
    }
    const up = band.get(id) ?? aboard.get(id);
    if (up) return { E: up.E, N: up.N, y: up.y, yaw: up.yaw, tall: up.tall };
    const m = movers.get(id) ?? cars.get(id);
    return m?.stand ? { E: m.E, N: m.N, y: m.stand.y, yaw: m.turned ?? m.yaw ?? 0, tall: m.tall ?? 1.5 } : null;
  },
  place(name) {
    if (!P[name]) return null;
    const p = W.at(name),
      [x, z] = toScene(p.E, p.N);
    return { ...p, y: p.floor ? p.y : p.kind !== 'roof' ? dry(p.E, p.N) : solid.ground(x, z, 400, G).y };
  },
  /** the middle of the cloth of the shadow theatre, and which way it faces */
  cloth() {
    const p = standing.get('nang-talung');
    if (!p?.at) return null;
    const [E, N] = toCountry(...p.toScene(0, CLOTH.z)),
      [a, b] = toCountry(...p.toScene(0, CLOTH.z + 1));
    return { E, N, y: p.y0 + CLOTH.foot + CLOTH.high / 2, yaw: atan2(a - E, b - N) };
  },
  high: dry,
  up: () => W.soars?.() ?? null,
  passing: () => performance.now() < gone_,
  size: (id) => (things.knows(id) ? things.size(id) : null),
  clear(a, b) {
    const [ax, az] = toScene(a[0], a[1]),
      [bx, bz] = toScene(b[0], b[1]);
    return solid.ray(ax, a[2], az, bx, b[2], bz);
  },
};
/** the places of a scene: [right, ahead, turn] -> where that is. The same before it as in it */
const turned_ = new WeakMap();
function marks(at, spec) {
  if (at.kind === 'side' && !turned_.has(spec)) turned_.set(spec, aside(at, spec));
  const yaw = at.yaw + (turned_.get(spec) ?? 0);
  return ([right = 0, ahead = 0, to = 0] = []) => {
    const [e, n] = side(yaw, right, ahead);
    return {
      E: at.E + e,
      N: at.N + n,
      yaw: yaw + to * RAD,
      kind: at.kind,
      y: at.kind === 'roof' || at.floor ? at.y : undefined,
      on: at,
    };
  };
}
/** a scene or a talk is coming: a step of the story or null; asked again every half second */
function soon(s, talks) {
  // whoever was not ready in time gets their fine face now
  for (const id of W.stage?.cast ?? []) {
    const p = actors.get(id)?.api?.person;
    if (p?.stir && folk?.closer && !folk.closer(p)) return;
  }
  if (!s || W.stage) return;
  const spec = s.spec ?? s.scene ?? {},
    shots = [...Object.values(spec.shots ?? {}), ...(s.lines ?? []).map((l) => l[3]?.shot)];
  // one thing at a time: each is a few milliseconds of clay
  for (const c of shots) if (c?.[0] === 'insert' && things.ready(c[1])) return;
  for (const id of [s.who, ...Object.keys(spec.cast ?? {})]) {
    const p = actors.get(id)?.api?.person;
    if (p?.stir && folk?.closer && !folk.closer(p)) return;
  }
  const at = spec.at ? W.at(spec.at) : null,
    here = (p) => hypot(p.E - me.E, p.N - me.N) < 130 && solid.ready(...toScene(p.E, p.N)) && !p.point && p.deck === undefined;
  if (s.do === 'meet' && s.at && !actors.has(s.who) && here(W.at(s.at)) && cast(s.who)) {
    if (!(play.mode === 'fly')) actor(s.who, s.at, { pose: s.pose });
    return;
  }
  // (before a talk nobody of the scene after it is there: they would stand in its picture)
  if (talks || !at || spec.keep || at.kind === 'water' || play.mode === 'fly' || !here(at)) return;
  const put = marks(at, spec);
  for (const id in spec.cast ?? {}) {
    const c = spec.cast[id];
    // whoever has a part in what goes on now comes when it is their turn
    if (!c || id === 'you' || actors.has(id) || movers.has(id)) continue;
    const q = put(c),
      a = actor(id, q, { yaw: q.yaw, pose: c[3], kind: at.kind });
    if (a) a.extra = true;
    return; // the next one half a second later
  }
}
/** does everybody of the scene that is on stand there with a body of their own? */
function all() {
  for (const id of W.stage?.cast ?? []) {
    const a = actors.get(id);
    if (!a || a.with || hypot(a.E - me.E, a.N - me.N) > 28) continue;
    const b = a.api?.beast?.(),
      p = a.api?.person;
    if (b && !b.beast?.here) return false;
    // sent to its place, and still on the old one in this picture
    if (p?.fresh && !a.on) {
      const [x, z] = toScene(a.E, a.N);
      if (hypot(p.x - x, p.z - z) > 0.6) return false;
    }
    if (!b && a.api && (!p?.stir || !(p.drawn || !p.fit || p.shown > 0.5) || !(folk?.closer?.(p) ?? true))) return false;
  }
  return true;
}
function scene(spec, run) {
  Object.assign(borrowed, {
    on: spec?.at === 'phatthalung-stage' || !!(spec?.keep && borrowed.on),
    act: spec?.keep ? borrowed.act : null,
  });
  if (!spec) {
    W.stage = framed = null;
    buildLater(false);
    KEY.uKeyCol.value.set(0, 0, 0);
    home = [me.E, me.N];
    // whoever was caught has given back what it took
    for (const m of movers.values()) if (m.sat && !m.bare) ((m.bare = true), things.wear('glasses', null));
    things.show(null);
    if (ctx.C.pilot === shoot) {
      ctx.C.pilot = before_;
      ctx.C.hold?.(0.7);
    }
    before_ = null;
    // who only came for the scene goes about their day again
    for (const [id, a] of actors) if (!a.with && a.extra) ((a.extra = false), leaving.push([id, 30]));
    return;
  }
  const lines = run.talk?.lines ?? [];
  if (spec.keep && W.stage) {
    W.stage.lines = lines;
    W.stage.spec = { ...W.stage.spec, shots: spec.shots };
    return;
  }
  const at = spec.at ? W.at(spec.at) : null,
    put = at && marks(at, spec);
  if (at && spec.you) {
    const q = put(spec.you);
    if (at.kind === 'water') {
      // a place that says which way one looks there turns the boat as well
      const turned = P[spec.at]?.[3] !== undefined && (abs(turn(q.yaw - me.yaw)) > 0.12 || hypot(q.E - me.E, q.N - me.N) > 1.5);
      const [x, z] = toScene(q.E, q.N),
        y = solid.wet(x, z);
      // the boat one sits in is shifted; a second one is only fetched when there is none, or from far away
      if (turned && play.ride?.put && y !== null)
        (play.ride.put(x, y, z, PI / 2 - q.yaw), ([me.E, me.N, me.yaw] = [q.E, q.N, q.yaw]));
      else if (turned || hypot(q.E - me.E, q.N - me.N) > (me.ride?.name === 'rowboat' ? 1 : 60))
        move(q, { ride: me.ride?.name, yaw: turned ? q.yaw : undefined });
    } else if (
      play.mode !== 'foot' ||
      (travels() && lent) || // on foot still, but on the way to here in a vehicle, as a story that is taken up again begins
      hypot(q.E - me.E, q.N - me.N) > 1 ||
      (q.y !== undefined && abs((me.y ?? q.y) - q.y) > 2.2)
    )
      move(q, { ride: null, yaw: q.yaw });
    if (spec.back) me.yaw = q.yaw;
    if (spec.you[3] === 'mud' && play.hero?.soil) play.hero.soil.mud = 0.8; // until the mission is over
  }
  for (const id in spec.cast ?? {}) {
    const c = spec.cast[id];
    if (!c || id === 'you') continue;
    if (at) {
      const q = put(c);
      // on open water nobody stands beside the boat, which would be on the bed of the lake: they are in it
      if (at.kind === 'water' && c[3] !== 'row' && c[3] !== 'floor' && (!me.ride || SPECS[RIDES[me.ride.name]?.ids[0]]?.water)) {
        if (!actors.get(id)?.with) company(id, true);
        continue;
      }
      const a = actor(id, q, { yaw: q.yaw, pose: c[3], kind: at.kind });
      if (a) ((a.extra = true), (a.on = at.point || at.deck !== undefined ? at : null));
    }
  }
  if (!at && play.mode === 'foot') {
    apart(Object.keys(spec.cast ?? {}));
    besides(spec);
    // who stands turns all of themselves to whoever has come, not only the head: the camera counts on their face
    for (const id in spec.cast ?? {}) {
      const a = actors.get(id);
      if (!a || a.sits || a.with || cast(id)?.animal) continue;
      const to = atan2(me.E - a.E, me.N - a.N),
        off = turn(to - (a.yaw ?? to));
      if (abs(off) > 0.4) a.turns = to - Math.sign(off) * 0.15;
    }
  }
  const s = new Stage(eyeOf, { ...spec, said: heard, cast: spec.cast ?? {} }, lines);
  W.stage = s;
  if (spec.pass) railway();
  for (const c of Object.values(spec.shots ?? {})) if (c[0] === 'insert') things.ready(c[1]);
  for (const l of lines) if (l[3]?.shot?.[0] === 'insert') things.ready(l[3].shot[1]);
  if (spec.ready) things.ready(spec.ready);
  s.line(0, lines[0]);
  if (play.mode !== 'map' || at) {
    if (ctx.C.pilot !== shoot) before_ = ctx.C.pilot;
    ctx.C.pilot = shoot;
  }
}
/** A song or a match on the beat: note k has begun (now: just this moment) and the next one is u away, 0..1.
 *  s.scene as a scene; s.shots { note: shot }, s.acts { note: [who, what] }, s.ball: who has the ball at each note, or [right, ahead, up];
 *  s.throws [thing, who]: at every note it lands with the player, flung by that one just before: left, right or high, as the note says */
function beat(s, k, u, now, t, notes) {
  const st = W.stage;
  if (!st) return;
  if (now) {
    if (s.shots?.[k]) st.cut(s.shots[k], k);
    const [who, what] = s.acts?.[k] ?? [];
    if (who) person(who)?.do(does(what));
  }
  if (s.throws) {
    const n = notes.find((q) => q.at > t),
      p = eyeOf.who(s.throws[1]),
      q = eyeOf.who('you'),
      f = n && 1 - (n.at - t) / min(1.2, n.at - (notes[notes.indexOf(n) - 1]?.at ?? 0));
    if (!p || !q || !(f > 0)) return void (st.thing = null);
    const [e, r] = side(q.yaw, n.key === 'left' ? -0.45 : n.key === 'right' ? 0.45 : 0, 0.4),
      from = [p.E + sin(p.yaw) * 0.6, p.N + cos(p.yaw) * 0.6, p.y + 1.2],
      to = [q.E + e, q.N + r, q.y + (n.key === 'up' ? 1.75 : 1.25)],
      up = (n.key === 'up' ? 3.4 : 2) * 4 * f * (1 - f);
    st.thing = { id: s.throws[0], E: from[0] + (to[0] - from[0]) * f, N: from[1] + (to[1] - from[1]) * f, y: from[2] + (to[2] - from[2]) * f + up, yaw: t * 5, lies: true }; // prettier-ignore
    return;
  }
  if (!s.ball) return;
  const at = W.at(s.scene.at),
    spot = (q) => {
      if (Array.isArray(q)) {
        const [e, n] = side(at.yaw, q[0], q[1]);
        return [at.E + e, at.N + n, (at.y ?? high(at.E, at.N)) + (q[2] ?? 0)];
      }
      const p = eyeOf.who(q);
      return p ? [p.E + sin(p.yaw) * 0.42, p.N + cos(p.yaw) * 0.42, p.y] : null;
    },
    a = spot(s.ball[min(k, s.ball.length - 1)]),
    b = spot(s.ball[min(k + 1, s.ball.length - 1)]);
  if (!a || !b) return;
  const way = hypot(a[0] - b[0], a[1] - b[1]),
    up = min(2.6, 0.1 + way * 0.16) * 4 * u * (1 - u);
  st.thing = { id: 'football', E: a[0] + (b[0] - a[0]) * u, N: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u + up, yaw: (k + u) * 2, lies: true }; // prettier-ignore
}
W.beat = beat;
W.press = (k) => (pressed[k] = true); // struck on the glass while a tune is on
/** A real train on cue: the timetable of its line is put forward or back so that its nose comes to that place in so many seconds. The noise,
 *  the gates and the awnings go by the same timetable. way: 1 towards growing metres of the line, -1 the other; on: its nose so
 *  many metres past the place; hold: it stands there while the scene is on */
let rails = null,
  held = null,
  gone_ = 0; // when the last one is by
async function railway() {
  return (rails ??= await Promise.all([import('../../th/transit/index.js'), import('../../th/transit/barrier.js')]).catch(
    () => null,
  ));
}
async function passes({ line, sec = 4, way = 1, on = 0, hold }, place) {
  const R = await railway(),
    l = R?.[0].transit.lines.find((l) => l.id === line),
    p = W.at(place),
    q = l?.plan && l.course?.project(p.E, p.N, 60);
  if (!q) return;
  const now = R[0].transit.time() + sec,
    { plan } = l,
    n = Math.floor((now - plan.phase) / plan.H);
  let best = null;
  for (let no = n - 12; no <= n + 12; no++) {
    // one with people in it
    const kind = plan.order[((no % plan.order.length) + plan.order.length) % plan.order.length];
    if (kind < 0 || l.runs[kind] === 'freight') continue;
    const w = R[1].passage(l, no, way, q[0] + on * way);
    if (w && (best === null || abs(w[0] - now) < abs(best))) best = w[0] - now;
  }
  if (best === null) return;
  plan.phase -= best;
  // held at the signal: its timetable waits with it for as long as the scene is on
  if (hold) return void (held = { plan, time: () => R[0].transit.time(), t: R[0].transit.time(), stage: W.stage });
  gone_ = performance.now() + (sec + 17) * 1000;
}
/** Beside a road the scene turns until nobody stands among the traffic, nor in a wall: radians to turn it by */
function aside(at, spec) {
  const all = [spec.you ?? [0, 0], ...Object.values(spec.cast ?? {})].filter(Boolean),
    cost = (turn) => {
      let road = 0,
        shut = 0;
      for (const [right = 0, ahead = 0] of all) {
        const [e, n] = side(at.yaw + turn, right, ahead),
          [x, z] = toScene(at.E + e, at.N + n),
          y = solid.ground(x, z, bare(at.E + e, at.N + n) + 0.6, G).y,
          s = solid.street(x, z, 12),
          p = solid.push(x, z, 0.3, y + 0.35, 1.2);
        if ((s && s.off < s.half - 0.1) || among(x, z, y)) road++;
        if (hypot(p[0], p[1]) > 0.05 || eyeOf.clear([at.E, at.N, y + 1.2], [at.E + e, at.N + n, y + 1.2]) < 0.98) shut++;
      }
      return [road, road + 2 * shut];
    };
  if (!cost(0)[0]) return 0;
  const turns = [0, 90, -90, 60, -60, 120, -120, 180, 150, -150].map((d) => d * RAD),
    C = turns.map((t) => cost(t)[1]);
  return turns[C.indexOf(min(...C))];
}
const leaving = []; // [who, seconds]
/** Whoever ran up to somebody stands a step in front of them when the talk begins, not inside them */
function apart(cast) {
  const them = cast.map((id) => id !== 'you' && eyeOf.who(id)).filter((p) => p && hypot(p.E - me.E, p.N - me.N) < 6),
    p = them.sort((a, b) => hypot(a.E - me.E, a.N - me.N) - hypot(b.E - me.E, b.N - me.N))[0],
    d = p ? hypot(p.E - me.E, p.N - me.N) : 9;
  if (d > 1.15) return;
  const from = d > 0.3 ? atan2(me.E - p.E, me.N - p.N) : (p.yaw ?? 0),
    free = (o) => {
      const w = from + o,
        [E, N] = [p.E + Math.sin(w) * 1.4, p.N + Math.cos(w) * 1.4],
        y = high(E, N, p.y + 0.6);
      return them.every((q) => q === p || hypot(q.E - E, q.N - N) > 0.9) && Math.abs(y - p.y) < 0.5 && eyeOf.clear([p.E, p.N, p.y + 1.1], [p.E + Math.sin(w) * 1.7, p.N + Math.cos(w) * 1.7, p.y + 1.1]) > 0.98 && { E, N, y, yaw: w + Math.PI }; // prettier-ignore
    };
  for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
    const q = free(o);
    if (q) return move(q, { ride: null, yaw: q.yaw });
  }
}
/** A talk without a place of its own: whoever joins in stands beside the two, [right, ahead, turn] of whoever is talked to, ahead being the way
 *  the player looks. Where there is a wall on that side, on the other one */
function besides({ who, cast: them = {} }) {
  const a = actors.get(who);
  if (!a) return;
  const yaw = atan2(a.E - me.E, a.N - me.N);
  for (const [id, c] of Object.entries(them)) {
    const old = actors.get(id);
    if (!c || id === who || (old && !old.gone && hypot(old.E - a.E, old.N - a.N) < (old.with ? 5 : 3))) continue;
    for (const s of [1, -1]) {
      const [e, n] = side(yaw, s * c[0], c[1]),
        [E, N] = [a.E + e, a.N + n],
        y = high(E, N, (a.y ?? high(a.E, a.N)) + 0.6),
        foot = a.y ?? high(a.E, a.N);
      if (abs(y - foot) > 0.5 || eyeOf.clear([a.E, a.N, foot + 1.1], [E + e * 0.25, N + n * 0.25, foot + 1.1]) < 0.98) continue;
      const b = actor(
        id,
        { E, N, y: a.y == null ? undefined : y },
        { yaw: atan2((a.E + me.E) / 2 - E, (a.N + me.N) / 2 - N), pose: c[3] },
      );
      if (b) b.extra = true;
      break;
    }
  }
}
// how high over their place somebody's eyes are, also of who sits
const gazeOf = (t) => t.eyes ?? t.tall * 0.92 * (t.sits ? (t.sits < 0.2 ? 0.52 : 0.76) : 1);
// somebody says something: a new picture, a gesture, heads turn
function spoken(line, how, n) {
  const [who, th, en, o = {}] = line;
  if (how === 'scene' && W.stage)
    (W.stage.line(n, line), W.stage.spec?.pass?.n === n && passes(W.stage.spec.pass, W.stage.spec.at));
  const p = person(who),
    long = o.wait ?? readTime(th, en),
    words = mouthTime(en, long);
  if (p) {
    p.speak = words;
    p.mood = o.mood ?? 'plain';
    const act = o.act && does(o.act);
    if (act) p.do(act);
    if (o.wears && actors.has(who)) actors.get(who).wears = o.wears; // spectacles, put on while they speak
    const seat = o.act && o.act !== 'eat' ? sits(o.act) : 0,
      a = actors.get(who);
    // who sits down in the middle of a talk stays down
    if (seat && a) ((a.sits = p.seat = seat), (a.pose = o.act), a.api.act(act));
    if (o.act === 'stand' && a?.pose) ((a.sits = p.seat = 0), (a.pose = 'stand'), a.api.act('stand'));
  }
  if (o.walk && how === 'scene') sends(o.walk);
  const to = spokenTo(who, o, heard),
    look = (from, at) => {
      const q = person(from),
        t = eyeOf.who(at);
      if (!q || !t) return;
      let [x, z] = toScene(t.E, t.N);
      // who does not see turns an ear to a voice, and looks past whoever it belongs to
      if (from === 'mek') {
        const a = actors.get('mek'),
          [ax, az] = toScene(a.E, a.N);
        [x, z] = [x - (z - az) * 0.55, z + (x - ax) * 0.55];
      }
      q.see(x, t.y + gazeOf(t), z, 9);
    };
  look(who, to);
  // the player listens as well, or speaks
  play.hero?.self?.().manners?.attends?.(
    () => {
      const t = eyeOf.who(who === 'you' ? to : who);
      if (!t || (who === 'you' && to === 'you')) return null;
      const [x, z] = toScene(t.E, t.N);
      return [x, t.y + gazeOf(t), z];
    },
    long + 0.4,
    who === 'you' ? words : 0,
  );
  // spoken to somebody by name who stands behind them: then the whole body turns, not only the head
  const me_ = actors.get(who),
    t = o.look && how === 'scene' && me_ && !me_.sits && !me_.with && eyeOf.who(o.look);
  if (t && p) {
    const yaw = atan2(t.E - me_.E, t.N - me_.N);
    if (abs(turn(yaw - p.yaw)) > 1.2) me_.turns = yaw - Math.sign(turn(yaw - p.yaw)) * 0.4;
  }
  if (how === 'scene') for (const id of W.stage?.cast ?? []) if (id !== who) look(id, who);
  heard = who;
  W.said?.(line, how);
}
let heard = null,
  blown = null;
/** walk: [who, [[right, ahead], ...], { v, then, takes, to }]: somebody comes or goes while a line is spoken, along points of the scene (of the
 *  player, where the scene has no place). takes: what is on its nose from the first point on */
function sends([id, way, { v = 1.6, then = 'sit', takes, to } = {}]) {
  const spec = W.stage?.spec,
    at = spec?.at ? W.at(spec.at) : { E: me.E, N: me.N, yaw: me.yaw },
    pts = way.map(([r, f]) => {
      const [e, n] = side(at.yaw, r, f);
      return [at.E + e, at.N + n];
    });
  // a thing the wind takes along: from the first point, at the height of a head, to the last
  if (id === 'hat') return void (blown = { from: pts[0], to: pts.at(-1), v, s: 0, stand: null });
  let a = actors.get(id);
  // still somewhere from before: it comes from where it is wanted
  if (a && hypot(a.E - pts[0][0], a.N - pts[0][1]) > 2.5) a = actor(id, null);
  if (!a) {
    const [s, t] = [pts.shift(), pts[0]];
    a = actor(id, { E: s[0], N: s[1], y: at.floor ? at.y : undefined }, { yaw: atan2(t[0] - s[0], t[1] - s[1]) });
    a.extra = true;
  }
  const end = pts.at(-1),
    from = pts.at(-2) ?? [a.E, a.N];
  Object.assign(a, {
    E: end[0],
    N: end[1],
    pose: then,
    yaw: to === undefined ? atan2(end[0] - from[0], end[1] - from[1]) : at.yaw + to * RAD,
  });
  if (!takes) return void a.api?.walk(pts, v, then, undefined, a.yaw);
  a.api?.walk([pts.shift()], v, 'stand', () => {
    a.wears = takes;
    a.api?.walk(pts, v * 1.6, then);
  });
}
// Nobody of the crowd stands among those who talk, or between them and the camera: seen to at every cut
let cooking = false,
  framed = null,
  crowd = null,
  // where the last scene was: whoever was sent off for it comes back once one is too far away to see them do so
  home = null;
import('../../mod/people.js').then((m) => (crowd = m), () => {}); // prettier-ignore
function clear_(s, f) {
  const line = (a, b, r) => [...toScene(a[0], a[1]), ...toScene(b[0], b[1]), r],
    all = [...new Set(['you', ...s.cast])].map((id) => eyeOf.who(id)).filter(Boolean),
    // past the one it looks at as well: nobody looks over their shoulder
    past = [0, 1].map((k) => f.at[k] + ((f.at[k] - f.eye[k]) / (hypot(f.at[0] - f.eye[0], f.at[1] - f.eye[1]) || 1)) * 2.2),
    L = [line(f.eye, past, 0.9)];
  for (const p of all) if (hypot(p.E - me.E, p.N - me.N) < 12) L.push(line([p.E, p.N], [me.E, me.N], 1.9));
  home = null;
  crowd?.spare(L);
}
// moves the picture while a scene is on; the city goes on behind it
function shoot(dt) {
  const s = W.stage,
    c = E.camera,
    f = s?.frame(dt);
  if (!f) return;
  things.show(s.thing?.id, s.thing);
  const cut = framed !== s.shot;
  globalThis.B?.gov?.still(true, cut);
  if (cut) {
    framed = s.shot;
    clear_(s, f);
    if (borrowed.on && s.shot?.[0] === 'screen') borrowed.act = s.shot[1];
  }
  // nobody is left out for standing before the player, as they are in play (js/play/index.js)
  E.G.uVeil.value.w = 0;
  if (E.G.uTalk) E.G.uTalk.value.w = 0;
  // the bird flies on
  const [x, z] = toScene(f.eye[0], f.eye[1]),
    [ax, az] = toScene(f.at[0], f.at[1]),
    dx = ax - x,
    dy = f.at[2] - f.eye[2],
    dz = az - z,
    d = hypot(dx, dy, dz) || 1;
  // the crew's lamp: beside the camera and above, the stronger the darker it is
  const dark_ = min(1, max(0, 1 - E.sky.uSun.value.y * 6)),
    sky_ = E.G.uSkyCol.value, // and by day a white board, that gives back some of the sky: under a roof, in a storm, against the light
    board = 0.6 * (0.3 * sky_.x + 0.59 * sky_.y + 0.11 * sky_.z),
    w = atan2(x - ax, z - az) + 0.75;
  KEY.uKeyAt.value.set(sin(w) * 0.8, 0.6, cos(w) * 0.8).normalize();
  KEY.uKeyCol.value.set(0.4 * dark_ + 1.06 * board, 0.29 * dark_ + board, 0.19 * dark_ + 0.9 * board);
  c.position.set(x, f.eye[2], z);
  c.rotation.order = 'YXZ';
  c.rotation.set(Math.asin(dy / d), atan2(-dx, -dz), 0);
  c.fov = f.fov * (c.aspect < 0.8 ? 1.35 : 1);
  c.closest = 0.2;
  ctx.C.t.set(ax, f.at[2], az);
  ctx.C.d = max(d, 2);
  mods.lens?.set?.({ focus: d, dof: mods.lens.current === 'clean' ? 0 : (f.dof ?? 0.8) });
}

// ---- every frame ----
let hauled = 0;
/** before the mission's step */
export function read(dt) {
  sense(dt);
  // a load lies in the back for as long as the step says so; while time stands still nobody says anything
  if (dt > 0 && hauled && !--hauled) things.load(null);
  // whoever was set down for a scene gets a camera of their own a moment later: the scene keeps the picture
  if (W.stage && play.mode !== 'map' && ctx.C.pilot !== shoot) ((before_ = ctx.C.pilot), (ctx.C.pilot = shoot));
  Object.assign(W, pressed, { shot, horn: !!play.input.horn });
  pressed.use = pressed.left = pressed.up = pressed.right = shot = false;
  if (sun) {
    sun.t += dt;
    const k = min(1, sun.t / sun.sec),
      h = (sun.from + sun.d * k * k * (3 - 2 * k) + 24) % 24;
    if (k >= 1 || (sun.due = (sun.due ?? 0) - dt) < 0) ((sun.due = 0.1), E.setHour(h));
    else E.lightAt(h); // in every picture, or the shadows go in jerks
    if (k >= 1) sun = null;
  }
  if (pin) {
    // its place may only now have got its floor
    if (pin.of.deck !== undefined) deck(pin.of);
    if (pin.of.floor) pin.y = pin.of.y;
    const [x, z] = toScene(pin.E, pin.N);
    // from the map one is on foot only a moment later; and in a scene nobody walks off, so that it waits for slow ground longer
    if ((pin.t += dt) > (play.mode === 'foot' ? (W.stage ? 120 : me.v > 0.5 ? 25 : 90) : play.mode === 'map' ? 60 : 6))
      pin = null; // (over a slow line a raft or a terrace takes longer than 25 s; whoever has walked off is not fetched back)
    else if (play.mode !== 'foot');
    // the nearest street was hundreds of metres off, and what one is to stand on is only built where somebody is: there first, on to the land
    else if (!pin.led && !travels() && hypot(pin.E - me.E, pin.N - me.N) > 60) {
      pin.led = true;
      play.enter('foot', { x, z, y: high(pin.E, pin.N), yaw: pin.yaw, sudden: true, again: true });
    } else if (
      solid.ready(x, z) &&
      !((pin.of.point || pin.of.deck !== undefined) && pin.t < 20) &&
      (pin.y === undefined ? pin.kind !== 'roof' || above(pin) !== undefined : stands(x, z))
    ) {
      const { E, N, yaw } = pin,
        y = pin.y ?? ((pin.kind === 'roof' && above(pin)) || high(E, N));
      pin = null;
      // the game itself looks for the nearest street, and to a temple on a hill that may be far
      if (hypot(E - me.E, N - me.N) < 450) play.enter('foot', { x, z, y, yaw });
    }
  }
  if (folk) for (const [id, a] of actors) if (!a.api && a.wants) (actors.delete(id), Object.assign(actor(id, a, a.wants) ?? {}, { with: a.with, extra: a.extra })); // prettier-ignore
  // whose place was not built yet when they were called to it: up on to its floor now that there is one
  for (const a of actors.values())
    if (a.on && !a.on.point) {
      if (a.on.deck !== undefined) {
        if (hypot(a.E - me.E, a.N - me.N) > 90) continue;
        deck(a.on);
        if (a.on.deck !== undefined) continue;
      }
      if (a.on.floor) (a.api?.move(a.E, a.N, (a.y = a.on.y), a.yaw), (a.floor = true));
      a.on = null;
    }
  park();
  walkers(dt);
  amble(dt);
  beastly(dt);
  if (home && hypot(home[0] - me.E, home[1] - me.N) > 150) ((home = null), crowd?.spare([]));
  if (blown) {
    const b = blown,
      long = hypot(b.to[0] - b.from[0], b.to[1] - b.from[1]),
      k = (b.s += b.v * dt) / long;
    Object.assign(b, { E: b.from[0] + (b.to[0] - b.from[0]) * k, N: b.from[1] + (b.to[1] - b.from[1]) * k, yaw: atan2(b.to[0] - b.from[0], b.to[1] - b.from[1]), lift: 1.45 * max(0, 1 - k * 2.2) }); // prettier-ignore
    if (k > 1 || !W.stage) ((blown = null), things.wear('hat', null));
    else LOOSE.hat(b);
  }
  if (held) {
    const t = held.time();
    held.plan.phase += t - held.t;
    held.t = t;
    if (W.stage !== held.stage) held = null;
  }
  // nobody leads it any more: it sits down and looks round
  for (const m of movers.values()) if (m.loose && m.stand && !(m.led = !m.led)) ((m.v = 0), m.loose(m, true), (m.led = false));
  stools();
  hulls();
  for (let i = leaving.length - 1; i >= 0; i--) {
    const l = leaving[i],
      a = actors.get(l[0]);
    if (!a || a.extra || a.with) leaving.splice(i, 1);
    else if ((l[1] -= dt) < 0 && hypot(a.E - me.E, a.N - me.N) > 25) (actor(l[0], null), leaving.splice(i, 1));
  }
}
/** Hands off while a scene is on or something is cooked; keys are read before they are taken away. Called by js/play/index.js */
export function hands(input, still) {
  input.still = !!still;
  W.thumbs = input.kind === 'touch';
  const m = input.move ?? [0, 0],
    now = { left: m[0] < -0.5, up: m[1] > 0.5, right: m[0] > 0.5 };
  for (const k in now) {
    if (now[k] && !before[k]) pressed[k] = true;
    before[k] = now[k];
  }
  if (input.use) pressed.use = true;
  if (!still) return;
  input.move = [0, 0];
  input.look = [0, 0];
  input.steer = input.gas = 0;
  input.back = 0;
  input.brake = play.mode === 'drive';
  input.run = input.jump = input.use = false;
}
// ---- on tiptoe ----
/** The dogs of a step, asleep where it says so. The nearest hears first: it lifts its head, sits up, and then everybody is told */
const dogs = new Map(); // place -> { g, pose }
let loud = 0;
function guard(s, m, dt) {
  for (const n of s.dogs ? s.past : []) {
    if (dogs.has(n) || !play.animals?.put) continue;
    const p = W.at(n);
    if (hypot(p.E - me.E, p.N - me.N) > 120) continue;
    const i = dogs.size,
      g = play.animals.put({ kind: 'dog', id: 'story/' + n, E: p.E, N: p.N, yaw: p.yaw || i * 2.1, pose: 'sleep', coat: i, seed: 31 + i * 11, scale: 0.95 + 0.12 * (i % 3) }); // prettier-ignore
    dogs.set(n, { g, pose: 'sleep', p });
  }
  if (!dogs.size) return;
  const wake = m.wake ?? 0,
    near = [...dogs.values()].sort((a, b) => hypot(a.g.E - me.E, a.g.N - me.N) - hypot(b.g.E - me.E, b.g.N - me.N));
  near.forEach((d, i) => {
    const k = wake - i * 0.25,
      pose = k >= 0.95 ? 'stand' : k > 0.65 ? 'sit' : k > 0.25 || (d.pose !== 'sleep' && k > 0.08) ? 'lie' : 'sleep';
    if (pose === d.pose) return;
    d.pose = pose;
    d.g.act(pose);
    d.g.look(pose === 'sleep' ? null : 'me');
    if (pose === 'sit') sounds('dog.whine', d.g, 0.35);
  });
  // caught: three short words about it
  if (wake >= 1 && (loud -= dt) < 0) ((loud = 0.45), sounds('dog.bark', near[0].g, 0.9));
  if (near[0].d > 160) hush();
}
function hush() {
  for (const d of dogs.values()) d.g.remove();
  dogs.clear();
}
const sounds = (name, g, gain) => mods.sound?.play?.(name, { x: g.x, y: g.y + 0.4, z: g.z, gain });
/** The last line on the last boat of the yard at Sai Buri (js/th/kolae-yard), 0..1 of it */
let wet = 0;
export function painted(share) {
  const at = P['saiburi-yard'],
    here = share > 0 && hypot(me.E - at[0], me.N - at[1]) < 260;
  if (!here) return wet && ((wet = 0), things.wear('bowwave', null));
  wet = share;
  const [e, n] = geo(YARD.lon, YARD.lat),
    a = (YARD.yaw * PI) / 180,
    [X, Y, Z] = STOCKS,
    [x, z] = toScene(e + cos(a) * X - sin(a) * Z, n - sin(a) * X - cos(a) * Z);
  things.wear('bowwave', { x, y: Y, z, turn: [0, -a, 0], size: 1, share });
}
/** What a step has the player carry in both arms (`load`), or what lies there to be picked up (`lies`: [what, where]) */
let burden = null;
// at: a place, or [right, ahead, up, turned] of the place of the scene, for what is set into a wall there
function lug(what, at) {
  walk.manner.lug = !!what && !at && play.mode === 'foot';
  if (burden && burden !== what) things.wear(burden, null);
  burden = what;
  if (!what) return;
  if (Array.isArray(at)) {
    const p = W.stage?.spec.at && W.at(W.stage.spec.at);
    if (!p) return things.wear(what, null);
    const [e, n] = side(p.yaw, at[0], at[1]),
      [x, z] = toScene(p.E + e, p.N + n);
    return things.wear(what, { x, y: high(p.E, p.N, p.y) + at[2], z, turn: [0, PI - p.yaw + (at[3] ?? 0) * RAD, 0], size: 1 });
  }
  if (at) {
    const p = W.at(at),
      [x, z] = toScene(p.E, p.N);
    return things.wear(what, { x, y: high(p.E, p.N, p.y), z, turn: [0, PI - p.yaw, 0], size: 1 });
  }
  const { handL: a, handR: b } = play.hero?.points ?? {};
  if (!a || !walk.manner.lug) return things.wear(what, null);
  const yaw = play.me.yaw;
  if (what === 'branch') return trail(what, b, yaw);
  things.wear(what, {
    x: (a[0] + b[0]) / 2 + sin(yaw) * 0.04,
    y: (a[1] + b[1]) / 2 - 0.13,
    z: (a[2] + b[2]) / 2 - cos(yaw) * 0.04,
    turn: [0, -yaw, 0],
    size: 1,
  });
}
/** Something long, held by one end at the right hand (scene metres): the rest of it comes along behind on the ground, as a trailer does */
let tail = null;
function trail(what, hand, yaw) {
  const long = 3.2,
    [c, s] = [cos(yaw), sin(yaw)],
    x = hand[0] + c * 0.16,
    z = hand[2] + s * 0.16;
  if (!tail || hypot(tail[0] - x, tail[1] - z) > 2 * long) tail = [x - s * long + c, z + c * long + s];
  let [dx, dz] = [tail[0] - x, tail[1] - z];
  // never through whoever pulls it: always to the right of them
  const ahead = dx * s - dz * c,
    right = max(dx * c + dz * s, 0.42 * abs(ahead), 0.3);
  dx = ahead * s + right * c;
  dz = -ahead * c + right * s;
  const l = hypot(dx, dz) || 1;
  tail = [x + (dx / l) * long, z + (dz / l) * long];
  const y = solid.ground(tail[0], tail[1], hand[1]).y,
    rise = atan2(y + 0.05 - hand[1], long);
  things.wear(what, { x, y: hand[1] - 0.05, z, turn: [0, atan2(-dz, dx), rise], size: 1, hold: [-1.55, 0.13, 0] });
}
/** The green lamp of the railway, held up; what is near stands in its light */
let lit = null;
/** how the player is in a scene, by the fourth word of its `you` */
const DOWN = { kneel: 'kneel', sit: 'sitfloor', floor: 'sitfloor', drum: 'sitfloor' };
function raise(yes) {
  walk.manner.lamp = yes && play.mode === 'foot';
  const a = walk.manner.lamp && play.hero?.points?.handR;
  if (!a) {
    if (lit) (things.wear('signal', null), shine('lost: lamp', null), (lit = null));
    return;
  }
  const { E, N, yaw } = W.me;
  things.wear('signal', { x: a[0], y: a[1], z: a[2], turn: [0, PI - yaw, 0], size: 1 });
  if (lit && hypot(lit[0] - E, lit[1] - N) < 1) return;
  lit = [E, N];
  shine('lost: lamp', [{ E: E + sin(yaw) * 0.6, N: N + cos(yaw) * 0.6, y: play.me.y, r: 7, s: 1.5, c: [0.12, 1, 0.42] }]);
}
/** Everybody goes home */
export function clear() {
  tail = null;
  raise(false);
  walk.manner.down = null;
  onDeck(null);
  hush();
  lug(null);
  walk.manner.soft = false;
  for (const id of [...actors.keys()]) actor(id, null);
  for (const k of [...movers.keys()]) mover(k, null);
  herd(null);
  for (const c of cars.values()) if (c.stand && play.ride?.stand !== c.stand) gone(c.stand);
  cars.clear();
  leaving.length = 0;
  heard = null;
  named = null;
  if (W.stage) scene(null);
}
/** The day of a feast, on any day (js/th/lanna/evening.js): it stays until one leaves the town, sleeps or begins another story */
let dusk = 0; // since when the eyes are closed for it: until they open nobody walks, and nobody speaks unseen
W.feast = (id) => {
  dusk = Date.now();
  import('../../th/lanna/evening.js')
    .then((e) => e.go(id, { quiet: true }))
    .catch((e) => console.error('feast', id, e.message))
    .then(() => (dusk = 0));
};
W.turning = () => dusk > 0 && Date.now() - dusk < 20e3;
/** Steps that change how one gets about: down from the saddle, up into the air */
let staged = null; // the stage nothing is built behind
export function ease(run, dt) {
  const s = run.step_,
    up = calm.dark ? null : W.stage;
  if (up !== staged) {
    staged = up;
    buildLater(false);
    buildLater(!!up);
  }
  if (!s || run.over) return raise(false);
  walk.manner.soft = s.do === 'sneak' && run.m.ear > 0.02 && !W.stage; // out of earshot one walks as always
  // they lie there before anybody creeps past them
  guard(s.dogs ? s : ([1, 2].map((k) => run.steps[run.i + k]).find((q) => q?.dogs) ?? s), s.dogs ? run.m : {}, dt);
  // pod: [from, to] of the way: dolphins keep the boat company, two on the left, one on the right
  const far = s.pod && play.mode === 'drive' ? (run.m.p ?? 0) : -1;
  play.animals?.escort?.(
    far >= 0 && far >= s.pod[0] && far <= s.pod[1] ? { yaw: PI / 2 - play.me.yaw, v: abs(me.v ?? 0) } : null,
  );
  const load = s.load ?? s.spec?.load;
  if (load) lug(load);
  else lug(...(s.lies ?? s.spec?.lies ?? [null]));
  raise(s.you === 'lamp' || s.spec?.you?.[3] === 'lamp');
  walk.manner.down = (W.stage && play.mode === 'foot' && DOWN[(s.spec ?? s.scene)?.you?.[3]]) || null;
  // nobody leans over the pan while something is cooked
  if ((s.do === 'cook') !== cooking && !W.stage) {
    cooking = s.do === 'cook';
    const [x, z] = toScene(me.E, me.N),
      c = E.camera.position;
    home = cooking ? null : [me.E, me.N];
    if (cooking) crowd?.spare([[x, z, x, z, 2.4], [c.x, c.z, x, z, 1.2]]); // prettier-ignore
  }
  const fly = play.mode === 'fly',
    ground = s.do === 'off' || s.by === 'foot' || (s.do === 'meet' && !s.sit) || s.do === 'cook' || s.do === 'sneak';
  if (fly && !me.auto && ground && !run.down) {
    // number one comes down by itself where one wants to walk
    const p = s.to ?? s.at,
      q = p ? W.at(p) : null;
    if (!q || hypot(q.E - me.E, q.N - me.N) < 160) {
      const [x, z] = toScene(me.E, me.N);
      play.enter('foot', { x, z });
    }
  } else if (s.do === 'fly' && play.mode === 'drive' && play.ride?.id === 'tuktuk' && (run.m.up = (run.m.up ?? 0) + dt) > 1.4)
    play.enter('fly', {});
}
/** The people of the story go about their day when no mission is on: whoever has been met can be met again, at the same place and hour in
 *  every player's town. ids: whom one knows; once a second is enough. waits: { who: place } of those who have a story to begin: they stand
 *  at its beginning, whatever the hour, and wave */
export function life(ids, hour, waits = {}) {
  for (const id of new Set([...Object.keys(waits), ...ids])) {
    const w = waits[id] ? { place: waits[id], doing: 'beckon' } : whereabouts(id, hour),
      p = w && P[w.place] ? W.at(w.place) : null,
      far = p ? hypot(p.E - me.E, p.N - me.N) : 1e9,
      was = actors.get(id);
    if (was && was.place === w?.place && far < 180) continue;
    if (was && hypot(was.E - me.E, was.N - me.N) > 25) actor(id, null);
    const [x, z] = far < 140 ? toScene(p.E, p.N) : [0, 0];
    if (far > 140 || actors.has(id) || !solid.ready(x, z)) continue;
    const a = actor(id, w.place, { yaw: p.yaw, pose: w.doing, own: true });
    a.place = w.place;
  }
}
export async function init(c) {
  ctx = c;
  ({ mods } = await import('../../mods.js'));
  dark = document.createElement('div');
  dark.id = 'curtain';
  dark.style.cssText = 'position:fixed;inset:0;background:#05060a;opacity:0;pointer-events:none;z-index:4';
  dark.append(document.createElement('p'));
  document.body.append(dark);
  import('../../th/folk/index.js').then((m) => m.folk.up.then(() => (folk = m.folk)), () => {}); // prettier-ignore
  import('../vehicles.js').then((m) => (veh = m), () => {}); // prettier-ignore
  play.on('bump', (p) => (shook = max(shook, p)));
  play.on('photo', () => (shot = true));
}
hooks.shift.push(() => since && (since = quiet = 0));
