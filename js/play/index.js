import { len, len3 } from './len.js';
// The game: who you are, where, and what you are doing. One mode at a time; each is registered with
//   play.mode_(name, { start(how, was), step(dt), stop(next), camera(dt) })
// camera() says what it wants to see, see follow() in camera.js; index.js moves the picture. 'map' and 'fly' belong to js/controls.js and
// js/mod/bird.js, which move it themselves. On foot is at home here; 'drive' comes from js/play/drive.js.
//
//   play.enter('foot', { x, z })            on the nearest pavement, facing the street; with y and yaw, or from a vehicle, just there
//   play.enter('drive', { ride })  play.enter('map')  play.enter('fly')
//   play.use(name, f)                       things one can use: f(me, reach) -> null or { id, en, th, d: metres, go() }, asked ten times a
//                                           second; the nearest is offered as play.offer and go() is called when the player presses "use".
//                                           of: which one it is, if there are several of the same name
//                                           A shop, a food stall or a ticket gate is one call of this.
//   play.spot(name, { E, N, y, r, id, en, th, go })    the same for one fixed place, in country metres; without go: takes it away
//   play.low(name, { E, N, y, r, en, th })  something low to look into or to look up to from below: kneeling down is offered there, without a key
//                                           for it on a phone; null takes it away. Everywhere else it is C, or the left stick pressed
//   play.act('eat', 3)                      a movement of the body by name (js/play/hero/SEAMS.md), for so many seconds
import * as solid from './solid.js';
import { stat as shapes, update as shown, measured } from './places.js';
import * as walk from './walk.js';
import * as camera from './camera.js';
import * as descent from './descent.js';
import * as spot from './spot.js';
import * as brink from './brink.js';
import * as below from './below.js';
import * as lanes from './lanes.js';
import * as whistle from './whistle.js';
import { hooks, awaited, unmade, waiting as busy } from '../hooks.js';
import { O, toCountry, toScene, home } from '../land/frame.js';
import { land } from '../land/index.js';
import { old } from '../border.js';
import { cover, covered, need } from '../clouds.js';
import { rushing } from '../sector.js';
const modes = new Map(),
  ears = new Map(),
  uses = new Map(),
  spots = new Map(),
  lows = new Map();
let ctx = null, // { E, C, Tr, still } once the page is there
  early = false, // on foot before all that is solid had come
  blind = false, // and before the houses
  late = null, // { x, z, how, from: [x, z] }: put down where a place wants its visitors, but before it stood
  hero = null, // js/play/hero/index.js
  dress = null, // puts the first clothes on, once
  mods = null,
  around = null, // js/play/around.js
  veil = 0,
  chat = 0, // how much of a conversation it is
  partner = null; // and with whom, for as long as it takes to fade
export const play = {
  mode: 'map',
  me: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 }, // scene metres, radians (0 looks north, clockwise), metres a second
  ride: null, // what you sit in
  offer: null, // what "use" would do now: { id, en, th }
  paused: false,
  read: null, // js/play/input.js: called first in every step to fill input
  input: {
    move: [0, 0],
    look: [0, 0],
    run: false,
    jump: false,
    duck: false,
    use: false,
    brake: false,
    horn: false,
    lights: false,
  },
  vehicles: null, // js/play/vehicles.js puts itself here: near(), hail(), solids()
  view: camera.view,
  body: walk.body,
  mode_: (name, m) => modes.set(name, m),
  on: (event, f) => (ears.get(event) ?? ears.set(event, []).get(event)).push(f), // 'mode', 'ride', 'place', 'splash', 'bump' ...
  tell: (event, ...a) =>
    (ears.get(event) ?? []).forEach((f) => {
      try {
        f(...a);
      } catch (e) {
        console.error('play', event, e.stack || e);
      }
    }),
  use: (name, f) => (f ? uses.set(name, f) : uses.delete(name)),
  spot: (name, s) => (s?.go ? spots.set(name, s) : spots.delete(name)),
  low: (name, s) => (s ? lows.set(name, s) : lows.delete(name)),
  act: (name, seconds) => walk.act(name, seconds),
  enter(name, how = {}) {
    if (!modes.has(name)) return false;
    const was = this.mode;
    if (was === name && !how.again) {
      if (name === 'foot' && how.x !== undefined) modes.get(name).start(how, was);
      return true;
    }
    this.offer = null;
    modes.get(was)?.stop?.(name);
    this.mode = name;
    modes.get(name).start?.(how, was);
    this.tell('mode', name, was);
    return true;
  },
  step: (dt) => modes.get(play.mode)?.step?.(dt),
};
export default play;
const { body } = walk,
  EYE = 1.6,
  mine = (name) => name !== 'map' && name !== 'fly'; // modes whose camera is moved from here

// A step of the game is .1 s at most, and a slow machine takes a second or more for one: what somebody waits for goes by the clock on the
// wall. (Tests run faster than that: then a step is a step.)
const clock = (most) => {
  let was = 0;
  return (dt) => {
    const now = performance.now(),
      d = Math.min(most, (now - was) / 1000);
    was = now;
    return Math.max(dt, d);
  };
};
const passed = clock(1.5),
  drawn = clock(0.5);

// ---- on foot ----
let waiting = null, // { x, z, how, since, there }: until the ground there has arrived, since when it waits and has the houses, in seconds
  climbs = false, // pressed 'Climb up': the next step is a jump
  going = null, // on the way to a door: { x, z, yaw, then, t }
  wanted = false, // the flying tuk-tuk has been whistled for: get in when it is there
  aloft = false, // it takes the player up
  landed = null, // { x, z }: where one was set down last
  eye = null, // the camera as it was in the flight, while that is being left
  hover = null; // { x, z }: somebody wants to go there, but which street is not known yet
// has the ground made by hand come there, the measured streets round Siam too?
const laid = (x, z) => (mods?.places?.stands?.(x, z) ?? false) && measured(x, z);
// "Landing …" goes in the frame in which somebody stands, or gets on something instead, whichever way that came about
let saying = false;
function hush() {
  if (saying) play.tell('hint', '', 0);
  saying = false;
}
// there, or within three metres if something is in the way, on that same floor: a raft or a hall has little room beside a bed. null: no such floor
function level(x, z, y) {
  for (let r = 0; r < 3.2; r += 0.6)
    for (let k = 0; k < (r ? 12 : 1); k++) {
      const X = x + Math.sin((k * Math.PI) / 6) * r,
        Z = z + Math.cos((k * Math.PI) / 6) * r,
        g = solid.ground(X, Z, y + 0.4);
      if (g && g.water === null && Math.abs(g.y - y) < 1 && !solid.inside(X, Z, 0.3, g.y + 0.5, 1.1).length)
        return { x: X, z: Z, y: g.y };
    }
  return null;
}
// where one stood, exactly, after the page has begun anew: on that floor, or if it is not there (not yet, or the note does not know the height) on what
// lies there under the open sky. null: water, or something solid, and nothing beside it
const again = (x, z, y) => level(x, z, y) || level(x, z, solid.ground(x, z, solid.bare(x, z) + 1.5).y);
const wishes = (x, z, how) => [x, z, how.yaw, ctx?.E.sky?.uSun?.value, how.over, how.roam];
// Looks for the best place to stand, a few milliseconds in each picture: true when it is known, or when nobody has to look for one
function chosen(w) {
  const { x, z, how } = w;
  if (ctx?.still || how.y !== undefined || Number.isFinite(how.stood) || how.spot) return true;
  w.search ??= spot.choosing(...wishes(x, z, how));
  for (const t = performance.now(); performance.now() - t < 5;) {
    const { done, value } = w.search.next();
    if (done) return ((w.how = { ...how, found: value }), true);
  }
  return false;
}
function arrive({ x, z, how }) {
  hush();
  let s;
  const same = Number.isFinite(how.stood) ? again(x, z, how.stood) : null;
  if (how.y !== undefined) s = { x, z, y: how.y, yaw: how.yaw ?? 0 };
  // the page has begun anew (js/again.js), or one comes to a friend: right where one stood, or where they do, unless the floor has not come yet
  else if (same) s = { ...same, sure: true, yaw: how.yaw };
  else if (how.spot && mods?.places?.zero?.(how.spot.id) != null) {
    // a place has said where its visitors arrive (js/th/index.js, arrival)
    const y = mods.places.zero(how.spot.id) + how.spot.y;
    s = { x, z, y: solid.ground(x, z, y + 0.4).y };
    if (solid.inside(x, z, 0.4, s.y + 0.6, 0.9).length) s = spot.choose(x, z, how.yaw, ctx?.E.sky?.uSun?.value, how.over); // a train is there just now
  } else s = how.found || spot.choose(...wishes(x, z, how));
  walk.put(s.x, s.z, s.sure || s.good !== undefined ? s.yaw : (how.yaw ?? s.yaw), s.y);
  // with the back to a wall there is no room for the camera: look along the street rather than across it
  // and whoever comes from afar looks along it one way or the other, but not at a wall that ends the walk after three steps
  if (!s.sure && !s.good && (how.yaw === undefined || how.roam)) {
    const along = how.yaw !== undefined,
      from = body.yaw,
      y = body.y + 1.5,
      sight = (a, k) => {
        const x = s.x + Math.cos(a) * k,
          z = s.z + Math.sin(a) * k;
        return 9 * solid.ray(x, y, z, x + Math.sin(a) * 9, y, z - Math.cos(a) * 9);
      };
    let best = -9;
    for (const turn of [0, ...(along ? [Math.PI] : []), 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57, 1.9, -1.9]) {
      const a = from + turn,
        free = camera.room(s.x, y, s.z, a, 3.4),
        ahead = along ? Math.min(sight(a, 0.3), sight(a, -0.3)) * 0.4 : sight(a, 0) * 0.1,
        worth = free + ahead - (turn === Math.PI ? 0.3 : Math.abs(turn) * 0.5);
      if (worth > best) ((best = worth), (body.yaw = a));
    }
  }
  camera.cut(how.from === 'drive' ? null : body.yaw, how.spot?.pitch);
  waiting = awaited.at = null;
  landed = { x: body.x, z: body.z };
  late = early && (how.spot || Number.isFinite(how.stood)) ? { x, z, how, from: [s.x, s.z] } : null;
  stand();
  play.tell('place', play.me);
}
function stand() {
  const { me } = play;
  for (const k of ['x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz']) me[k] = body[k];
}
// lets the player walk somewhere by itself, then calls back; whoever steers meanwhile calls it off
export const walkTo = (x, z, yaw, then) => (going = { x, z, yaw, then, t: 0 });
play.walkTo = walkTo;
// begun already, before the flight was left, it goes on from there and not from where the map would look on; to a place far off it begins anew
let goal = null;
function down(x, z) {
  dress?.();
  if (descent.active() && !descent.landing() && goal && len(goal[0] - x, goal[1] - z) < 400) descent.over(x, z);
  else descent.begin(eye || ctx.E.camera, x, z);
  goal = [x, z];
  if (!ctx.still) cover(x, z);
}
// the picture stays in the air over there until play.enter() is called, however long that takes
play.hover = (x, z) => {
  if (!ctx || ctx.still) return;
  hover = { x, z };
  down(x, z);
  drawn(0);
  ctx.C.stop?.();
  ctx.C.hold?.(0);
  ctx.C.pilot = pilot;
};
play.mode_('foot', {
  start(how, was) {
    if (was === 'fly') {
      const { mode, p, yaw } = mods.bird.state;
      if (how.x === undefined) how = { ...how, ...fromAir() };
      if (how.off === 'water') whistle.away(p, yaw);
      else if (mode === 'perch') whistle.stay(p, yaw); // it waits
    }
    const { x = play.me.x, z = play.me.z } = how;
    brink.forget();
    going = null;
    wanted = aloft = false;
    if (how.off && how.off !== 'water' && ctx && !ctx.still) {
      // round the tuk-tuk to behind the player, not straight across its roof
      descent.begin(eye || ctx.E.camera, x, z);
      const b = [];
      whistle.box(b);
      descent.shy(b[0]);
    }
    if (how.from === 'drive' || (how.y !== undefined && solid.ready(x, z)))
      arrive({ x, z, how: { ...how, y: how.y ?? play.me.y } });
    else if (how.firm && solid.ready(x, z, 30)) {
      // put down in a blink of dark: the street carries already, what is built by hand beside it may come later
      blind = early = !laid(x, z);
      descent.end();
      arrive({ x, z, how });
    } else {
      waiting = { x, z, how, since: 0, there: 0, told: 0.25 }; // told: when they next read that they are landing
      passed(0);
      drawn(0);
      ctx?.C.hold?.(0); // the page's own way over there goes through everything
      if (ctx) down(x, z);
      play.me.x = x;
      play.me.y = solid.bare(x, z);
      play.me.z = z;
    }
  },
  stop() {
    waiting = going = struck = awaited.at = null;
    hush();
    brink.forget();
    descent.end();
    hero?.hide?.();
  },
  step(dt) {
    const i = play.input;
    awaited.at = waiting;
    if (waiting) {
      const d = passed(dt);
      solid.hurry(waiting.x, waiting.z, 60, awaited.most / 2);
      mods?.places?.expect?.(waiting.x, waiting.z);
      const { soon } = waiting.how,
        come = solid.ready(waiting.x, waiting.z, waiting.since < 6 && !soon ? 50 : 30) && !spot.blind(waiting.x, waiting.z);
      waiting.since += d;
      if (come) waiting.there += d;
      if (waiting.since > waiting.told) {
        waiting.told += 3;
        // (in the cloud there is a line already, js/clouds.js)
        if (!covered()) {
          saying = true;
          play.tell('hint', { en: 'Landing …', th: 'กำลังลงจอด…' }, 3.5);
        }
      }
      // The street itself. Work for the streets does not say where it is, and over a city there are hundreds of such jobs far off, all the time:
      // once this street stands they hold nobody up for more than a second
      const here = come && laid(waiting.x, waiting.z) && spot.furnished(waiting.x, waiting.z);
      if (here) waiting.here = (waiting.here || 0) + d;
      // (asked at once, whatever else is missing: the question is what sends for them)
      const stocked = here && hooks.roadside?.(waiting.x, waiting.z) !== false;
      const made =
        here && (!busy(waiting, 60) || (waiting.here > 1 && !unmade(waiting.x, waiting.z, 60))) && (stocked || waiting.here > 4);
      // after 20 seconds on whatever ground there is; a house that comes later puts the player beside it
      // the woods round the spot too, but nobody waits longer than 6 seconds for a tree
      const grown = waiting.since > 6 || land.planted(waiting.x, waiting.z);
      // (under the cloud nobody sees the wait: a visitor of a bridge or a pier would otherwise be set into the water first)
      const patient = waiting.how.spot || Number.isFinite(waiting.how.stood) ? (covered() ? 23 : 14) : 8;
      // soon: a street known by heart, and nothing between them and their first step. With the ground there, and all one could walk into, the rest has
      // one second more; what is not there by then comes while they walk
      const enough = soon && come && laid(waiting.x, waiting.z) && waiting.there > 1;
      if (
        waiting.search ||
        enough ||
        (come && grown && (made || waiting.there > patient)) ||
        waiting.since > (covered() ? 25 : 20)
      ) {
        if (!chosen(waiting)) return;
        early = !made;
        blind = !come || early;
        arrive(waiting);
      } else return;
    }
    // it began before the ground made by hand was there: once that has come, up on to it
    // (there, not where one was put for the time being, which may be a street some way off)
    const due = late || body;
    if (early && !aloft && laid(due.x, due.z) && solid.ready(due.x, due.z)) {
      early = false;
      // where a place wants its visitors there may be a deck or a bridge by now: once more, unless they have walked off
      const l = late;
      late = null;
      if (l && len(l.from[0] - body.x, l.from[1] - body.z) < 4) {
        const s = Number.isFinite(l.how.stood) ? again(l.x, l.z, l.how.stood) : null;
        if (!s || len(s.x - body.x, s.z - body.z) > 0.6) return arrive(l);
        body.y = s.y; // the right spot already: the view stays as it is
        return stand();
      }
      const g = solid.ground(body.x, body.z, body.y + 2.5);
      // set down before anybody knew where the kerbs are, and still standing there: not in the lane, among the cars
      const still = landed && len(body.x - landed.x, body.z - landed.z) < 1.5;
      if (g?.kind === 'asphalt' && still && body.mode === 'foot') arrive({ x: body.x, z: body.z, how: { yaw: body.yaw } });
      else if (g && g.y > body.y + 0.3 && body.mode === 'foot') body.y = g.y;
    }
    // a house has come where the player stands: out of it, on to the nearest pavement
    if (blind && !aloft && body.mode === 'foot' && solid.ready(body.x, body.z)) {
      blind = false;
      if (solid.inside(body.x, body.z, 0.1, body.y + 0.6, 0.9).length) arrive({ x: body.x, z: body.z, how: {} });
    }
    if (aloft) return hero?.hide?.();
    const tuk = whistle.at();
    if (wanted && tuk?.state === 'stands') {
      wanted = false;
      // whoever has walked off meanwhile finds it waiting
      if (len(tuk.x - body.x, tuk.z - body.z) < 13 && !going && body.mode === 'foot') board();
    }
    let input = climbs ? { ...i, jump: true } : i,
      yaw = camera.view.yaw;
    if (going) {
      const dx = going.x - body.x,
        dz = going.z - body.z,
        d = len(dx, dz);
      going.t += dt;
      if (Math.hypot(...i.move) > 0.5 && going.t > 0.4) going = null;
      else if (d < 0.18 || (going.t > 4 && d < 3.2)) {
        const g = going;
        going = null;
        if (g.yaw !== undefined) body.yaw = g.yaw;
        g.then();
        if (play.mode !== 'foot') return;
      } else if (going.t > 6) going = null;
      else {
        yaw = Math.atan2(dx, -dz);
        input = { move: [0, d > 1.5 ? 0.75 : 0.45], run: false, jump: false };
      }
    }
    climbs = false;
    count(dt);
    aid(dt);
    // cars and the like: they stop one, and what comes fast enough knocks one over
    for (const m of near) if (m.v !== undefined && body.mode !== 'down' && body.mode !== 'climb') hit(m);
    if (hero?.backs?.() && !going) input = { ...input, back: 0.45 };
    for (const n of walk.step(dt, input, yaw, camera.view.pitch)) {
      if (n === 'splash' || n === 'land' || n === 'fall' || n === 'climb' || n === 'jump') play.tell(n, body);
      if (n === 'fall') play.tell('bump', 0.6);
    }
    // over the edge of a cliff: up there again, in a blink of dark
    const up = brink.step(dt, body);
    if (up) {
      arrive({ x: up.x, z: up.z, how: up });
      play.tell('back', body);
    }
    stand();
    if (i.view && !aloft) camera.swap();
    if (i.use) {
      if (play.offer?.go && !going) ((spent = true), meant().go());
      else if (body.mode === 'sit' && !play.offer?.busy) walk.stand();
    }
    pose(dt);
  },
  camera() {
    const low =
        body.mode === 'sit'
          ? 1.15
          : body.mode === 'down'
            ? 0.7
            : body.mode === 'swim'
              ? 1.5
              : body.mode === 'dive'
                ? 1.1
                : 1.42 - 0.62 * body.low,
      e = hero?.points?.eyes;
    if (aloft) {
      const p = whistle.seat();
      return { at: [p.x, p.y + 0.9, p.z], yaw: body.yaw, back: 7.2, up: 1.1, fov: 54, view: 'over' };
    }
    // in a talk: close over the shoulder, the other one's face in the upper half, room for the answers below
    const other = !play.story?.run && body.speed < 0.5 ? play.folk?.with?.p : null;
    return {
      face: other ? [other.x, other.y + 1.52 - (other.seat || 0), other.z] : null,
      at: [body.x, body.y + low, body.z],
      yaw: body.yaw,
      speed: len(body.vx, body.vz),
      way: Math.atan2(body.vx, -body.vz),
      show: tasting(),
      fall: body.mode === 'air' ? body.vy : 0,
      back: body.mode === 'swim' ? 4.2 : 2.9 - 0.7 * body.low + Math.min(1, body.speed / 6.4) * 0.8,
      up: 0.28,
      side: body.mode === 'down' ? 0 : 0.42,
      rise: body.mode === 'down' ? 1.3 : 0,
      fov: 54,
      view: 'over',
      under: body.mode === 'dive' ? body.water : null,
      eye: e
        ? [e[0], e[1] + (body.y + 0.8 - e[1]) * body.low, e[2]] // crouching the eyes go lower than the figure can
        : [
            body.x + Math.sin(body.yaw) * 0.08,
            body.y + (body.mode === 'sit' ? 1.15 : EYE - 0.8 * body.low),
            body.z - Math.cos(body.yaw) * 0.08,
          ],
    };
  },
});
// Whoever eats or drinks standing sees what is in the hand: the picture comes round to the side with more room. -> where from (yaw), or undefined
let bite = null;
function tasting() {
  if (body.mode !== 'foot' || (body.act !== 'eat' && body.act !== 'drink') || camera.view.eyes || play.story?.run)
    return (bite = null)?.yaw;
  if (!bite || bite.act !== body.act) {
    const { x, z, yaw } = body,
      [best, far] = [1.35, -1.35]
        .map((a) => [
          yaw + a,
          camera.room(x, body.y + 1.42, z, yaw + a, 2.2) - (Math.cos(a - camera.view.yaw + yaw) < -0.4 ? 0.6 : 0),
        ])
        .sort((a, b) => b[1] - a[1])[0];
    bite = { act: body.act, yaw: far > 1.3 ? best : undefined };
  }
  return bite.yaw;
}
// ---- the flying tuk-tuk, from the ground ----
function board() {
  const [x, , z, yaw] = whistle.door();
  walkTo(x, z, yaw, () => {
    aloft = true;
    play.offer = null;
    play.tell('board', play.me);
    whistle.board((p, yaw, v) => play.enter('fly', { from: { p, yaw, v } }));
  });
}
// true when it is on its way, or the player on the way to it
play.whistle = () => {
  if (play.mode !== 'foot' || waiting || aloft) return false;
  const { me } = play,
    tuk = whistle.at();
  if (tuk?.state === 'stands' && len(tuk.x - me.x, tuk.z - me.z) < 14 && body.mode === 'foot') return (board(), true);
  if (body.mode !== 'foot' && body.mode !== 'sit') return false;
  if (!whistle.come(me.x, me.z, me.y)) return false;
  if (body.mode === 'foot') walk.act('whistle', 0.9);
  play.tell('whistle', me.x, me.y + 1.6, me.z);
  return (wanted = true);
};
play.use('flying', (me, reach) => {
  const t = whistle.at(),
    d = t ? len(t.x - me.x, t.z - me.z) - 0.9 : 99;
  return t?.state !== 'stands' || d > reach || Math.abs(t.y - me.y) > 1.5
    ? null
    : { id: 'in', en: 'Flying tuk-tuk', th: 'ตุ๊กตุ๊กบิน', d, go: board };
});
// stepping out of the flying tuk-tuk: beside it where it stands, on a roof too, else on the pavement below
function fromAir() {
  const { mode, p, yaw } = mods.bird.state;
  if (mode !== 'perch') return { x: p.x, z: p.z };
  const y = p.y - 0.92; // its feet, see LEG in js/bird/body.js
  for (const side of [1, -1])
    for (const far of [1.6, 2.2]) {
      const x = p.x + Math.cos(yaw) * side * far,
        z = p.z - Math.sin(yaw) * side * far,
        g = solid.ground(x, z, y);
      if (Math.abs(g.y - y) < 0.6 && !solid.push(x, z, 0.3, g.y + 0.5, 1.2)[2]) return { x, z, y: g.y, yaw: -yaw };
    }
  return { x: p.x, z: p.z, y, yaw: -yaw };
}
// ---- E in the air: down to whatever one can stand on, and off ----
let site = null, // where it is coming down: what js/play/below.js has found
  under = null, // the same, looked for now and then for the words of the hint
  looked = 0,
  search = null, // one that is still going on, a little in every picture: for the hint, or for where one gets off
  hasty = null, // E has been pressed before a place was found: { what } the hint had said, so long it goes on looking
  stale = 0; // so long the words of the hint have been waiting for it
const off = () => {
  const s = site;
  site = under = null;
  play.offer = null;
  search = null;
  if (s) solid.hurry(s.x, s.z, 14, 60);
  // on foot at once: the map need not be shown for a moment in between
  return s ? play.enter('foot', { x: s.x, y: s.over ?? s.y, z: s.z, yaw: s.yaw, off: s.what }) : play.enter('foot');
};
function ways() {
  // at the bars of the flying tuk-tuk sits whoever one is
  const S = { bars: { at: [0.98, 1.08, 0], w: 0.3 } }, // prettier-ignore
    ride = { id: 'flytuk', S, matrix: null, seat: { style: 'tuk', hip: [0.27, 0.91, 0], lean: 0.04 }, grips: [[0, 0, 0], [0, 0, 0]], gripDir: [[0, 0, -1], [0, 0, 1]], free: [0, 0], pedals: [[0.74, 0.33, -0.2], [0.74, 0.33, 0.2]], look: [0, 0], g: [0, 0, 0], speed: 0, steer: 0, lean: 0 }; // prettier-ignore
  mods.bird.ways.seat = (matrix, steer, dt) => {
    if (play.mode !== 'fly' || !hero?.sit) return false;
    dress?.();
    ride.matrix = matrix;
    ride.steer = steer;
    ride.speed = mods.bird.state.v;
    const c = Math.cos(steer),
      s = Math.sin(steer);
    for (const n of [0, 1]) {
      const z = n ? 0.3 : -0.3,
        x = -0.095;
      ride.grips[n] = [0.98 + x * c + z * s, 1.13, z * c - x * s];
      ride.gripDir[n] = [Math.sign(z) * s, 0, Math.sign(z) * c];
    }
    hero.show?.();
    hero.head?.(true);
    hero.sit(ride, dt, 0, play.online?.doing);
    return !!hero.self?.()?.posed;
  };
  mods.bird.ways.off = () => (off(), true);
  mods.bird.ways.going = () => !!site; // somebody gets off as soon as it stands
  mods.bird.ways.down = () => {
    const { p } = mods.bird.state;
    // from high up as from the map: whoever presses the word comes down, wherever they are
    if (p.y - solid.bare(p.x, p.z) > 260) return drop();
    solid.hurry(p.x, p.z, 30, 30);
    // what is down there is still on its way: the picture waits for it in the air and then comes down, as from the map
    if (!solid.ready(p.x, p.z, 30) || !laid(p.x, p.z)) return drop();
    const { vel, yaw } = mods.bird.state;
    const way = under?.way && below.holds(under, p, vel);
    if (way) return come({ ...under, way });
    // a few thousandths of a second now, and if that is not enough the rest in the next pictures: none of them has to wait
    search = below.look(p, -yaw, vel);
    hasty = under ?? {};
    under = null;
    return seek(6) !== false || drop();
  };
}
const drop = () => {
  const { p, yaw } = mods.bird.state;
  return play.enter('foot', { x: p.x, z: p.z, yaw: -yaw, roam: true });
};
const come = (place) => {
  hasty = search = null;
  site = place;
  settle();
  play.offer = null;
  return true;
};
// goes on looking for whoever has pressed E -> true: down it goes, false: there is nowhere, null: not yet known
function seek(ms) {
  const n = below.slice(search, ms);
  if (!n.done) return null;
  const { p, vel } = mods.bird.state,
    said = hasty,
    found = n.value;
  search = hasty = null;
  // the hint has said something else: that then, if it still can be
  if (said.way && said.what !== found?.what) {
    const way = below.again(said, p, vel);
    if (way) return come({ ...said, way });
  }
  if (!found) return false;
  // it has flown on a little meanwhile
  const way = below.holds(found, p, vel) || below.again(found, p, vel);
  return come(way ? { ...found, way } : found);
}
function settle() {
  const { state, flight } = mods.bird;
  flight.settle(
    site.tuk ? { ...site.tuk, yaw: -site.tuk.yaw } : { x: site.x, y: site.over, z: site.z, yaw: state.yaw },
    site.way,
  );
  search = site.tuk && below.stand(site.tuk, -state.yaw);
  under = null;
  looked = 0.15;
}
// while it comes down: where one gets off is chosen, and if something has come where it wants to stand (a hall, a house) it goes elsewhere
function settling(dt, ms) {
  const { state } = mods.bird;
  if (search) {
    const n = below.slice(search, ms);
    if (n.value) Object.assign(site, n.value);
    if (n.done) search = null;
  }
  if ((looked -= dt) > 0) return;
  looked = 0.15;
  if (below.stays(site)) return;
  const other = below.now(below.look(state.p, -state.yaw, state.vel));
  if (other) ((site = other), settle());
}
// once a picture while somebody flies
function airborne(dt) {
  const { state, flying } = mods.bird;
  if (play.mode !== 'fly' || !flying() || state.auto) return void (play.offer = site = search = hasty = null);
  if (state.mode === 'perch') {
    if (site) return void off();
    return void (play.offer = { id: 'down', d: 0, say: { en: 'Get off', th: 'ลงจากรถ' }, go: () => mods.bird.land() });
  }
  // so long a search may take of a picture; of a slow machine's long pictures a sixteenth
  const ms = Math.min(20, Math.max(0.7, dt * 62));
  if (state.mode === 'land') {
    play.offer = null;
    return void (site && settling(dt, ms));
  }
  site = null;
  if (hasty) {
    play.offer = null;
    if (seek(Math.max(ms, 5)) === false && !drop()) mods.bird.nowhere();
    return;
  }
  const { x, y, z } = state.p;
  if (search) {
    const n = below.slice(search, ms);
    stale += dt;
    if (n.done) ((under = n.value), (search = null), (looked = n.value ? 0.4 : 0.1));
    else if (stale > 0.5) under = null; // old words must not lie
  } else if ((looked -= dt) <= 0) {
    looked = 0.4;
    if (!solid.ready(x, z, 30) || !laid(x, z))
      under =
        y - Math.max(solid.bare(x, z), solid.wet(x, z) ?? -1e9) < below.DEEP
          ? { what: solid.wet(x, z) === null ? 'street' : 'water' }
          : null;
    else if (y - solid.bare(x, z) > 200) under = null;
    else if (!under?.way || !below.holds(under, state.p, state.vel)) {
      if (below.sea(state.p)) under = { what: 'water' };
      search = below.look(state.p, -state.yaw, state.vel);
      stale = 0;
    }
  } else return;
  const w = under && below.WORDS[under.what];
  play.offer = w ? { id: 'down', d: 0, say: { en: w[0], th: w[1] }, go: () => mods.bird.land() } : null;
}
// ---- cars ----
const NEW = 180, // so many seconds on foot, over all visits, somebody is new here
  WALKED = 'flyaround.walked';
let walked = null,
  noted = 0,
  kerb = null, // where they last stood beside the road, country metres
  struck = null; // { t, dark }: run over, since when
play.newcomer = () => {
  if (walked === null)
    try {
      walked = +localStorage.getItem(WALKED) || 0;
    } catch {
      walked = 0; // private windows have no memory
    }
  return walked < NEW;
};
play.newcomer.set = (seconds) => (walked = noted = seconds); // for tests
function count(dt) {
  if (body.mode === 'foot' && body.kind !== 'asphalt' && body.water === null && !struck) {
    const [E, N] = toCountry(body.x, body.z);
    // (a step back from the edge: every metre one)
    if (!kerb || len(kerb.E - E, kerb.N - N) > 1)
      kerb = { E, N, y: body.y, was: kerb && len(kerb.E - E, kerb.N - N) < 4 ? { ...kerb, was: null } : null };
  }
  if (!play.newcomer()) return;
  walked += dt;
  if (walked < NEW && walked - noted < 5) return;
  noted = walked;
  try {
    localStorage.setItem(WALKED, Math.round(walked));
  } catch {
    // see above
  }
}
// Whoever has been run over does not get up among the cars: in a blink of dark they come to stand on the pavement
function aid(dt) {
  if (!struck) return;
  struck.t += dt;
  if (body.mode !== 'down' && !struck.dark) return void (struck.t > 0.3 && (struck = null));
  if (struck.t > 0.8 && !struck.said) {
    struck.said = true;
    play.tell('hint', { en: 'A car. Look right first.', th: 'รถมา มองขวาก่อนข้าม' }, 4);
  }
  if (struck.t < 1.5) return;
  if (!struck.dark) {
    const q = solid.street(body.x, body.z, 12);
    if (!(lanes.among(body.x, body.z, body.y) || (q && q.off < q.half + 0.3))) return void (struck = null); // it lies beside the road
    struck.dark = true;
  }
  if (struck.t < 1.85) return;
  struck = null;
  const k = kerb?.was ?? kerb,
    [x, z] = k ? toScene(k.E, k.N) : [0, 0],
    p = k && len(x - body.x, z - body.z) < 40 ? level(x, z, k.y) : null,
    to = p ?? walk.pavement(body.x, body.z);
  walk.put(to.x, to.z, body.yaw, to.y);
  camera.cut(body.yaw);
}
// a moving box that touches the player at speed
function hit(m) {
  const c = Math.cos(m.yaw),
    s = Math.sin(m.yaw),
    dx = body.x - m.x,
    dz = body.z - m.z,
    u = dx * c - dz * s,
    w = dx * s + dz * c;
  if (Math.abs(u) > m.hl + 0.35 || Math.abs(w) > m.hw + 0.3 || body.y > m.y1 - 0.2 || body.y + 1.7 < m.y0) return;
  // how fast it comes at the player, not past
  const vx = m.v * c - body.vx,
    vz = -m.v * s - body.vz,
    ahead = Math.abs(w) < m.hw + 0.1 && u * Math.sign(m.v || 1) > 0;
  if (Math.abs(m.v) < 2.6 || !ahead) return;
  // somebody who is new here is never run over: it stands
  if (play.newcomer()) return void (m.ride?.from === 'traffic' && (m.id.v = 0));
  walk.knock(vx, vz);
  struck = { t: 0 };
  play.tell('bump', Math.min(1, Math.abs(m.v) / 12), m);
}
// the body: what js/play/hero/ wants to know, or a passer-by as a stand-in until it is there
let stride = 0;
const look = { seed: 0.37, who: null };
function pose(dt) {
  const b = body;
  if (hero) {
    hero.show?.();
    if (b.mode === 'foot' && b.speed < 0.1 && !b.act && !play.input.still) b.yaw += hero.faces(dt);
    hero.place(b.x, b.y, b.z, b.yaw);
    hero.head?.(!camera.view.eyes || !!play.lens);
    const s = { mode: b.mode, vx: b.vx, vy: b.vy, vz: b.vz };
    if (b.water !== null) s.water = b.water;
    if (walk.manner.soft) s.crouch = walk.manner.lug ? 0.15 : 0.45;
    if (b.low) s.crouch = Math.max(s.crouch ?? 0, b.low);
    if (b.act) ((s.act = b.act), (s.t = b.actTime));
    else if (walk.manner.lug) s.act = 'lug';
    else if (walk.manner.lamp) s.act = 'lamp';
    else if (walk.manner.down) s.act = walk.manner.down;
    if (b.mode === 'climb') {
      s.t = (b.time * hero.climbTime(b.ledge.high)) / walk.CLIMB(b.ledge.high, b.ledge.pace); // at the body's own pace
      s.ledge = [b.ledge.x, b.ledge.y, b.ledge.z];
      s.high = b.ledge.high;
    }
    if (b.fall) s.fall = b.fall;
    if (b.seat) s.seat = b.seat.high;
    if (play.lens) ((s.camera = play.lens), (s.holy = solid.isHoly(b.x, b.z)));
    // a picture with friends (js/play/online/): all make the same gesture, with their eyes on the camera
    if (play.lens?.act)
      Object.assign(s, {
        act: play.lens.act,
        t: Math.min(1.42, (performance.now() - play.lens.since) / 1000),
        look: [play.lens.x, play.lens.y, play.lens.z],
      });
    s.still = play.input.still; // on stage: no scratching and yawning while others speak
    hero.pose(s, dt);
  } else if (mods?.people?.lead && !camera.view.eyes) {
    const P = mods.people;
    look.who ??= P.outfitOf(look.seed, 'walk');
    stride = (stride + (b.speed * dt) / P.strideOf(Math.max(b.speed, 0.6), look.seed, look.who)) % 1000;
    P.lead(
      b.x,
      b.y,
      b.z,
      Math.PI / 2 - b.yaw,
      Math.min(1, b.speed / 1.2),
      stride,
      Math.max(b.speed, 0.6),
      0,
      look.seed,
      look.who,
      b.mode === 'sit' ? 7 : b.speed > 2.4 ? 1 : 0,
    );
  }
}

// ---- things to use ----
let asked = 0;
play.use('vehicle', (me, reach) => {
  const v = play.vehicles?.near?.(me.x, me.y, me.z, reach + 1.5);
  if (!v) return null;
  const [x, y, z] = v.door;
  return {
    id: 'in',
    of: v.ride,
    ...(v.label || {}),
    astride: v.astride,
    busy: v.busy,
    d: len(x - me.x, z - me.z),
    go() {
      const { still } = play.vehicles;
      if (still && !still(v)) return;
      play.vehicles.hail?.(v.ride);
      const way = [...(v.way || [])], // round its corners
        next = () =>
          way.length
            ? walkTo(...way.shift(), undefined, next)
            : walkTo(x, z, v.yaw, () => {
                if (still && !still(v)) return; // its driver has lost patience
                walk.act('open', 0.6);
                play.enter('drive', { ride: v.ride });
              });
      next();
    },
  };
});
// A press of "use" that comes while the offer is gone for a moment (the ground made by hand arrives, one is set down anew) is kept for half a
// second and goes to that same offer when it is back, never to another one
const PATIENCE = 0.5;
let spent = false, // this frame's press has done something
  seen = null, // the last offer: { o, x, z, t: seconds since it was there }
  held = null; // the press: { o, x, z, t }
const same = (a, b) =>
  a.id === b.id && a.en === b.en && a.who === b.who && a.of === b.of && (a.say?.en ?? a.say) === (b.say?.en ?? b.say);
// A finger lands on what the button said when it set out. If that has changed since, within the time a hand needs, the press still goes to what was read:
// "Talk to Mac" never waves down a taxi instead
const HAND = 0.35;
let was = null; // the offer before this one: { o, x, z, t: seconds since it was replaced }
function meant() {
  const o = play.offer;
  return was && was.t < HAND && play.mode === 'foot' && body.mode !== 'sit' && beside(was) ? was.o : o;
}
const beside = (q) => len(play.me.x - q.x, play.me.z - q.z) < 3;
function press(dt, use) {
  if (spent || (seen && (seen.t += dt) > PATIENCE)) seen = null;
  if (held && ((held.t += dt) > PATIENCE || play.mode !== 'foot' || going)) held = null;
  if (use && !spent && seen && play.mode === 'foot' && !going && body.mode !== 'sit' && beside(seen)) held = { ...seen, t: 0 };
  if (held) asked = 0;
  offers(dt);
  const o = play.offer;
  if (!o?.go || play.mode !== 'foot') return;
  if (held) {
    const mine = same(o, held.o) && beside(held);
    held = null; // what is offered instead is not what was meant
    if (mine) return void ((seen = null), o.go());
  }
  seen = { o, x: play.me.x, z: play.me.z, t: 0 };
}
// A seat may have something of its own for the key: seat.offer() -> { id, en, th, go } or null, asked ten times a second. To stand up one walks off
// or jumps then, on every device; { busy: true } without go: not just now, and the key does not make one stand up either; `also` says so to whoever draws the hint
function seated() {
  try {
    const o = body.seat?.offer?.();
    return o ? { d: 0, also: { by: 'jump', en: 'Stand up', th: 'ลุกขึ้น' }, ...o } : null;
  } catch (e) {
    body.seat.offer = null;
    console.error('seat', e.stack || e);
    return null;
  }
}
function offers(dt) {
  if (was && (was.t += dt) > HAND) was = null;
  if ((asked -= dt) > 0) return;
  asked = 0.1;
  const { me } = play;
  let best = null;
  if (play.mode === 'foot' && !waiting && !going && (body.mode === 'foot' || body.mode === 'swim')) {
    // whoever walks by does not take the key away from the door one stands at, and an offer is not lost for a hand's breadth
    const rank = (o) =>
        o.d + (o.id === 'talk' && o.who !== undefined ? 1.4 : 0) - (play.offer?.id === o.id && play.offer.en === o.en ? 0.4 : 0),
      take = (o) => o && (!best || rank(o) < rank(best)) && (best = o);
    for (const [name, f] of uses)
      try {
        take(f(me, 2.4));
      } catch (e) {
        uses.delete(name);
        console.error('play use', name, e.stack || e);
      }
    const [E, N] = toCountry(me.x, me.z);
    for (const s of spots.values()) {
      const d = len(s.E - E, s.N - N);
      if (d < (s.r || 2) && Math.abs((s.y ?? me.y) - me.y) < 2.5) take({ ...s, d });
    }
    if (body.duck)
      best ??= { id: 'rise', en: 'Get up', th: 'ลุกขึ้น', say: { en: 'Get up', th: 'ลุกขึ้น' }, d: 1, go: () => walk.duck(false) };
    else if (!best)
      for (const [name, s] of lows)
        if (s.of?.state === 'gone') lows.delete(name);
        else if (len(s.E - E, s.N - N) < (s.r || 1.5) && Math.abs((s.y ?? me.y) - me.y) < 1.5) {
          const say = { en: s.en ?? 'Kneel down', th: s.th ?? 'ย่อตัวลง' };
          best = { id: 'duck', ...say, say, d: 1, go: () => walk.duck(true) };
        }
    if (!best && body.speed < 0.4) {
      const s = walk.bench() ?? walk.brink();
      if (s) best = { id: 'sit', en: 'Sit down', th: 'นั่ง', d: 1, go: () => walk.sit(s) };
    }
    if (!best) {
      const l = walk.ledge();
      if (l && l.high > 0.7 && !body.duck) best = { id: 'climb', en: 'Climb up', th: 'ปีนขึ้น', d: 1, go: () => (climbs = true) };
    }
  } else if (body.mode === 'sit' && play.mode === 'foot')
    best = seated() ?? { id: 'stand', en: 'Stand up', th: 'ลุกขึ้น', d: 0, go: walk.stand };
  else best = modes.get(play.mode)?.offer?.() ?? null;
  const old = play.offer;
  if (old?.go && best && play.mode === 'foot' && !same(old, best)) was = { o: old, x: me.x, z: me.z, t: 0 };
  play.offer = best;
}

// ---- the frame ----
let near = []; // what moves near the player, this frame
const movers = [];
// people a vehicle can knock over: f(x, z, r, out) puts { who, x, z, y0, y1, r, mass, hit({ x, y, z, vx, vz, mass, speed, side }) } into out
play.bodies ??= [];
play.movers = movers; // f(x, z, r, out): puts { x, z, y0, y1, yaw, hl, hw, v, id } of everything that moves there into out
let kept = 0;
const STORE = 'flyaround.place';
export const last = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE));
  } catch {
    return null;
  }
};
play.last = last;
function keep(dt) {
  if ((kept += dt) < 4 || ctx?.still) return;
  kept = 0;
  const { me } = play,
    [E, N] = toCountry(me.x, me.z);
  try {
    localStorage.setItem(STORE, JSON.stringify({ E: Math.round(E), N: Math.round(N), yaw: +me.yaw.toFixed(2), mode: play.mode }));
  } catch {
    // private windows have no memory
  }
}
export function update(dt) {
  if (!mine(play.mode)) {
    // from the map and from the air: where one would be if one stepped out now
    if (ctx) {
      const p = play.mode === 'fly' ? mods?.bird?.state?.p : ctx.C.t;
      if (p) ((play.me.x = p.x), (play.me.y = p.y), (play.me.z = p.z));
      if (ctx.E.alt() < 400 && !rushing()) solid.near(play.me.x, play.me.z, true);
      if (mods?.bird?.ways) airborne(dt);
    }
    play.read?.(dt);
    return;
  }
  play.read?.(dt);
  play.hands?.(play.input); // js/play/missions/ holds them still while a scene is on
  around?.update();
  const { me } = play;
  shown(me.x, me.z);
  solid.near(me.x, me.z);
  near = [];
  whistle.update(play.paused ? 0 : Math.min(dt, 0.1), me);
  if (!mine(play.mode)) return; // it has taken off with the player
  for (const f of movers) f(me.x, me.z, 30, near);
  whistle.box(near);
  solid.moving(near);
  if (!play.paused) {
    const had = play.ride,
      use = play.input.use;
    spent = false;
    play.step(Math.min(dt, 0.1));
    // whoever has just got in: until its first step a vehicle is not drawn, nor who sits in it, and both would blink
    if (play.ride && play.ride !== had) {
      play.input.use = false; // that press is spent: else who gets on beside the door is off again at once
      play.step(1 / 240);
    }
    press(dt, use);
    keep(dt);
    // before the camera of the photo mode whoever stands still may smile and pose; a run or a jump stays frozen for the picture
  } else pose(play.lens && play.mode === 'foot' && body.mode === 'foot' && body.speed < 0.1 && !body.act ? Math.min(dt, 0.1) : 0);
  if (play.lens && play.mode === 'foot') me.yaw = body.yaw; // others see them turn to it
}
// below the surface one sees a few metres and light from above; made only for who goes into the water
let deep = null;
const floor = {};
function submerge(v, dt) {
  const wet = play.mode === 'foot' && (body.mode === 'swim' || body.mode === 'dive');
  if (ctx.E.swims) ctx.E.swims.on = wet;
  if (wet && !deep) {
    deep = {};
    import('./deep.js').then(
      (m) => (deep = m),
      (e) => console.error('deep', e.stack || e),
    );
  }
  if (!deep?.under) return;
  const top = wet ? body.water : null;
  // only the old map of Bangkok has rivers without a bed; the country's land goes on under water
  const bare = old(...toCountry(v.x, v.z));
  deep.under(top !== null && v.y < top ? top : null, !home(), bare ? solid.ground(v.x, v.z, v.y - 1.2, floor).y : -99);
  // a swimmer lies flat: the mouth is ahead of the middle of the body
  const { x, y, z, yaw } = body;
  const string = deep.breathe(
    dt,
    wet && body.mode === 'dive' ? [x + Math.sin(yaw) * 0.75, y + 0.95, z - Math.cos(yaw) * 0.75] : null,
    body.water ?? 0,
  );
  if (string) play.tell('bubbles');
}
// a blink of dark over the picture, as long as `shut` (the look of it: js/play/hud/)
let lid = null;
function blink(shut) {
  if (shut === !!lid || typeof document === 'undefined' || !document.body) return;
  if (shut) {
    lid = document.createElement('div');
    lid.className = 'h-blink';
    document.body.append(lid);
    lid.offsetWidth;
    lid.classList.add('shut');
  } else {
    const old = lid;
    lid = null;
    old.classList.remove('shut');
    setTimeout(() => old.remove(), 700);
  }
}
function turnTo(c, p) {
  c.position.set(p.x, p.y, p.z);
  c.rotation.order = 'YXZ';
  c.rotation.set(p.rx, -p.ry, 0);
  c.fov = p.fov;
}
// the picture: called by js/controls.js in the place of its own movement
function pilot(dt) {
  const { E, C } = ctx;
  // at the wheel of a new one too, until the ground is there to set it down on
  const seat = play.mode === 'drive' && !play.ride && descent.active() ? play.me : null,
    over = waiting ?? hover ?? seat;
  if (seat && over === seat) {
    const d = passed(dt);
    solid.hurry(seat.x, seat.z, 60, Math.min(60, Math.max(2, d * 60)));
  }
  if (over && descent.active()) {
    blink(false);
    const { x, z } = over,
      p = descent.hang(drawn(dt));
    turnTo(E.camera, p);
    C.t.set(x, solid.bare(x, z), z);
    C.d = len3(p.x - x, p.y - C.t.y, p.z - z);
    if (E.G?.uWide) E.G.uWide.value = E.G.uVeil.value.w = E.G.uTalk.value.w = veil = chat = 0;
    return;
  }
  const m = modes.get(play.mode),
    w = m?.camera?.(dt);
  if (!w) {
    if (E.G?.uWide) E.G.uWide.value = E.G.uVeil.value.w = E.G.uTalk.value.w = veil = chat = 0;
    return;
  }
  const v = camera.follow(dt, w, play.paused ? [0, 0] : play.input.look, play.input.kind),
    c = E.camera;
  const down = descent.active() && !ctx.still ? descent.land(drawn(dt), v) : null;
  if (ctx.still) descent.end();
  blink(descent.dark() || brink.dark() || !!struck?.dark);
  c.position.set(v.x, v.y, v.z);
  submerge(v, dt);
  // what stands loose between the eye and the player is left out, not when one sees with their eyes
  const chase = w.view === 'chase',
    behind = chase || (play.mode === 'foot' && !v.eyes);
  veil += ((behind && v.back > 1 ? 1 : 0) - veil) * Math.min(1, dt * 5);
  if (E.G?.uVeil) {
    // of a vehicle the end that is nearer
    const k = chase ? Math.min(0.5, 2.2 / v.back) : 0;
    // in a conversation everything stays but what covers one of the two faces
    const other = (behind && play.mode === 'foot' && hero?.self?.().manners?.with) || null,
      head = hero?.points?.eyes;
    if (other) partner = other;
    chat += ((other && head ? 1 : 0) - chat) * Math.min(1, dt * 5);
    if (chat < 0.01) ((chat = 0), (partner = null));
    const h = chat && head ? chat : 0,
      at = [0, 1, 2].map((i) => v.at[i] + ((h ? head[i] : v.at[i]) - v.at[i]) * h);
    E.G.uVeil.value.set(
      at[0] + (v.x - v.at[0]) * k,
      at[1] + (v.y - v.at[1]) * k,
      at[2] + (v.z - v.at[2]) * k,
      veil * (1 - h) < 0.01 ? 0 : veil * (1 - h),
    );
    if (partner && h) E.G.uTalk?.value.set(partner.x, partner.y + 1.52 - (partner.seat || 0), partner.z, h);
    else if (E.G.uTalk) E.G.uTalk.value.w = 0;
    E.G.uWide.value = chase ? 1.7 : 1;
  }
  c.rotation.order = 'YXZ';
  c.rotation.set(v.rx, -v.ry, v.roll);
  c.fov = v.fov * (c.aspect < 0.8 ? 1.2 : 1);
  if (down) turnTo(c, down);
  c.closest = v.eyes ? 0.12 : 0.25;
  C.t.set(v.at[0], v.at[1], v.at[2]);
  C.d = down ? len3(down.x - v.at[0], down.y - v.at[1], down.z - v.at[2]) : Math.max(v.back, 2);
  // (out on the water nothing stands near the boat: the shore is the picture, and stays sharp)
  mods?.lens?.set?.({
    focus: Math.max(4, down ? C.d : v.back * 2.2),
    dof: down || mods.lens.current === 'clean' ? 0 : w.clear ? 0.06 : 0.12,
  });
}
/** After everybody is set up: the page may have taken off already, behind the loading screen */
export function notice() {
  if (play.mode !== 'map' || !mods.bird.flying?.()) return;
  play.mode = 'fly';
  play.tell('mode', 'fly', 'map');
}
export async function init(c) {
  ctx = c;
  play.ctx = c;
  Promise.all([import('./around.js'), import('../traffic/models.js')]).then(([a, m]) => {
    a.start(c, m.TYPES);
    around = a;
  });
  // whoever comes down on foot or at the wheel: no bare field where the houses are still on their way
  need(
    'houses',
    ['the houses', 'บ้านเรือน'],
    (x, z) => {
      const on = waiting ?? hover ?? (play.mode === 'drive' && !play.ride ? play.me : null);
      return !on || len(on.x - x, on.z - z) > 100 || (solid.ready(x, z, 50) && !busy({ x, z }, 60));
    },
    15,
  );
  import('../traffic/net.js').then(lanes.traffic, (e) => console.warn('landing without the traffic:', e.message));
  ({ mods } = await import('../mods.js'));
  const { bird } = mods;
  if (bird.ways) ways();
  // the way into and out of the modes that were there before
  play.mode_('map', {
    start(how, was) {
      const { C } = ctx;
      if (was === 'fly') return bird.flying?.() && bird.leave();
      if (how.quiet) return;
      const { me } = play;
      C.set({ x: me.x, z: me.z, y: me.y, d: 260, yaw: -camera.view.yaw, pit: 0.6 });
    },
  });
  play.mode_('fly', {
    start(how) {
      whistle.drop(true);
      if (!how.quiet) bird.enter?.(how);
      if (how.from) bird.from?.(how.from.p, how.from.yaw, how.from.v);
    },
    stop() {
      hero?.hide?.();
      return bird.flying?.() && bird.leave();
    },
  });
  let nested = false;
  const enter = play.enter,
    // the picture goes back to those who moved it before
    hand = () => {
      around?.update('map');
      if (ctx.C.pilot === pilot) ctx.C.pilot = null;
      ctx.E.camera.closest = undefined;
      if (ctx.E.swims) ctx.E.swims.on = false;
      deep?.under?.(null);
      mods.lens?.focusOn?.(null);
      mods.lens?.preset?.(mods.lens.current);
    };
  play.enter = function (name, how) {
    const { C } = ctx,
      was = play.mode;
    // on foot it is whistled for first; whoever asks twice does not want to wait
    if (name === 'fly' && was === 'foot' && !how?.sudden && !how?.from && !wanted && !ctx.still && play.whistle()) return true;
    nested = true;
    hover = null;
    // where one sees it from now: leaving the flight puts the camera back over the map
    const cam = ctx.E.camera;
    eye = was === 'fly' && {
      position: cam.position.clone(),
      quaternion: cam.quaternion?.clone(),
      rotation: cam.rotation?.clone(),
      fov: cam.fov,
    };
    if (name !== 'foot') descent.end();
    try {
      if (mine(name) && !mine(was)) C.stop?.();
      if (mine(name) !== mine(was) && !how?.sudden) C.hold?.(how?.off && how.off !== 'water' ? 0 : 1.2);
      if (!mine(name)) (hand(), blink(false));
      if (name === 'map') whistle.drop();
      const ok = enter.call(play, name, how);
      if (mine(play.mode)) C.pilot = pilot;
      // a new vehicle somewhere else: the picture hangs over the place and comes down behind it
      if (play.mode === 'drive' && !play.ride && how?.sudden && how.x !== undefined && !ctx.still) down(how.x, how.z);
      return ok;
    } finally {
      nested = false;
      eye = null;
    }
  };
  // the buttons of the page start and end the flight by themselves
  bird.onChange?.push((w) => {
    if (nested) return;
    if (w === 'enter' && play.mode !== 'fly') {
      if (mine(play.mode)) {
        modes.get(play.mode).stop?.('fly');
        hand();
        whistle.drop(true);
      }
      const was = play.mode;
      play.mode = 'fly';
      play.tell('mode', 'fly', was);
    } else if (w === 'leave' && play.mode === 'fly') {
      play.mode = 'map';
      play.tell('mode', 'map', 'fly');
    }
  });
  import('./drive.js').then((d) => d.init(c));
  import('./sleep.js').then((s) => s.init(c));
  play.on('mode', (m) => mine(m) && dress?.());
  import('./hero/index.js').then(
    async (h) => {
      await h.init?.({ later: true });
      // the clothes that stories have given hang there before anybody asks what is worn
      await Promise.all([import('./missions/gifts.js'), import('./missions/save.js')]).then(
        ([g, s]) => g.hang(s.load().outfits, h),
        () => {},
      );
      hero = play.hero = h;
      // as one was last time. The body and its pictures are fetched when somebody comes down, not while they still look on from the air
      dress = () => (
        (dress = null),
        import('./hud/who.js').then((w) => void w.dress(h)).catch(() => void h.look?.(h.OUTFITS?.[0].look))
      );
      if (mine(play.mode) || hover) dress();
    },
    () => {}, // not there yet: a passer-by stands in
  );
}
hooks.shift.push((dx, dz) => {
  walk.shift(dx, dz);
  camera.shift(dx, dz);
  descent.shift(dx, dz);
  play.me.x += dx;
  play.me.z += dz;
  for (const o of [waiting, going, hover, landed, late, waiting?.how.over, seen, held, site, site?.tuk, under, under?.tuk])
    if (o) ((o.x += dx), (o.z += dz));
  search = null; // it reckons with the old numbers
  if (late) ((late.from[0] += dx), (late.from[1] += dz));
  if (goal) ((goal[0] += dx), (goal[1] += dz));
});
export { solid, walk, camera, shapes, O, toScene };
