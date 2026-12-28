// Everything alive that is neither person nor plant. Squares of 128 m come to life round the eye and are forgotten behind it; who lives in one
// and what each does follows from the square and the common clock (habitat.js, flocks.js, swimmers.js), what they make of the player from
// life.js. Drawn by show.js (full bodies) and swarm.js (small and many).
//
//   animals.near(x, z, r)       -> [{ id, kind, en, th, x, y, z, d, can: ['feed', 'pet', 'photo'], doing }], nearest first
//   animals.act(id, 'feed')     feeds or strokes it; true when it liked that. Also 'pet'
//   play.animals                the same, for the desk and for missions
//   play.on('animal', f)        f({ what: 'fed' | 'petted' | 'met' | 'snatched' | 'scared', id, kind, en, th, x, y, z })
//   animals.stat                numbers for checks
import { hypot } from './sum.js';
import { hooks, later } from '../../hooks.js';
import * as E from '../../engine.js';
import { play } from '../../play/index.js';
import { clock, dice } from '../../play/online/clock.js';
import { nearby } from '../../mod/people.js';
import * as weather from '../../mod/weather.js';
import * as sound from '../../mod/sound.js';
import { season } from '../../sound/place.js';
import { standing } from '../index.js';
import { site as siteOf } from '../site.js';
import * as show from './show.js';
import * as swarm from './swarm.js';
import * as reef from './reef.js';
import { grown } from './stones.js';
import { colony, moved } from './cave.js';
import { gulls } from './gulls.js';
import * as deep from './deep.js';
import * as smoke from './smoke.js';
import { trees } from './woods.js';
import { guest, puppet as led } from './guests.js';
import * as pieces from './pieces.js';
import * as sleeper from './sleeper.js';
import * as spray from './spray.js';
import { attend } from './keepers.js';
import { FROM, TO } from './bath.js';
import * as flocks from './flocks.js';
import { dive, beside } from './swimmers.js';
import { SIDE, KIND, settle, planning, holds, wash } from './habitat.js';
import { Beast, feetOf } from './life.js';
import { newPose, posture, P } from './rig.js';
import { KINDS, COATS } from './kinds/index.js';
import { PETS } from './sites.js';
import { geo } from '../../land/frame.js';
import { here as sky } from '../../sky/index.js';
import { sunTimes } from '../../sky/almanac.js';
import { w, country, wires, lamps, solid, land, toCountry, flat, known } from './world.js';
const { floor, max, min, abs, sin, cos, PI, tan, atan2 } = Math,
  phone = () => E.Q.slim;
export const stat = { squares: 0, herds: 0, live: 0, bodies: 0, small: 0, tris: 0, calls: 0, ms: 0, most: 0 };
export const hold = { t: null, still: false }; // for pictures: the clock stands still at this second; still: nobody moves either
const squares = new Map(); // 'i,j' -> { i, j, herds, firm }
let on = false,
  queued = 0,
  asking = false, // while this part itself asks for what moves
  tick = 0,
  cars = [],
  bulbs = [],
  since = 9,
  Tr = null;
const guests = []; // elephants, buffalo and cattle on a street: the drivers of Bangkok wait for them
const c = {
  T: 0,
  dt: 0,
  hour: 12,
  x: { rain: 0, wet: 0, hot: 0 },
  me: { x: 0, y: -999, z: 0, v: 0, still: 0, eats: false },
  cars,
  w,
  say,
  calm: true,
  cool: false,
  seen: show.seen,
};

// what is over a spot, within four metres
const overhead = (x, y, z) => {
  const k = solid.ray(x, y, z, x, y + 4, z, 0.02);
  return k < 1 ? y + 4 * k : null;
};
function say(name, b, gain = 1) {
  sound.play(name, { x: b.x, y: b.y + 0.4, z: b.z, gain, pitch: 1.18 - 0.36 * b.seed + (b.scale < 0.75 ? 0.25 : 0) });
}

// a macaque has got hold of what the player was eating
function snatch(b) {
  play.body.act = null;
  play.tell('animal', { what: 'snatched', ...info(b) });
}

// ---- squares ----
const reach = () => (phone() ? 480 : 900);
let stale = true, // the list of herds within reach has to be made anew
  reachTo = 0, // ... when the eye has gone so far
  reachAt = 0; // ... or then
const within = [];
const waits = new Map(); // squares of which nothing is known yet -> when they are asked for again
let settled = null; // where the eye was when all round it was known
function look(eye) {
  const [E0, N0] = toCountry(eye.x, eye.z);
  if (settled && land.on === settled[2] && hypot(E0 - settled[0], N0 - settled[1]) < 16) return;
  settled = null;
  const R = land.on && !flat(eye.x, eye.z) ? reach() : 300,
    n = Math.ceil(R / SIDE),
    i0 = floor(E0 / SIDE),
    j0 = floor(N0 / SIDE),
    away = (i, j) => hypot((i + 0.5) * SIDE - E0, (j + 0.5) * SIDE - N0);
  for (const [k, q] of squares)
    if (away(q.i, q.j) > R + SIDE * 1.5) (q.herds?.forEach(release), squares.delete(k), (stale = true));
  const list = [];
  for (let i = i0 - n; i <= i0 + n; i++)
    for (let j = j0 - n; j <= j0 + n; j++) {
      const d = away(i, j),
        q = squares.get(`${i},${j}`);
      if (d < R && (!q || (!q.firm && d < 330)) && !(waits.get(`${i},${j}`) > tick)) list.push([d, i, j]);
    }
  if (!list.length && !queued && !waits.size) settled = [E0, N0, land.on];
  if (waits.size && tick % 200 === 1) for (const [k, t] of waits) if (t <= tick) waits.delete(k);
  list.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of list) {
    if (queued > 5) break;
    const x = (i + 0.5) * SIDE,
      z = (j + 0.5) * SIDE,
      [sx, sz] = w.scene(x, z),
      firm = known(sx, sz, SIDE * 0.6),
      k = `${i},${j}`,
      q = squares.get(k);
    if (q ? !firm : !firm && !(land.on && land.ready(sx, sz) && !flat(sx, sz))) {
      if (away(i, j) > 200) waits.set(k, tick + 50 + ((i * 7 + j * 13) & 31)); // those at hand are asked for every time
      continue;
    } // in the old city only the streets know what is there
    queued++;
    later(() => {
      queued--;
      const [E1, N1] = toCountry(eye.x, eye.z);
      if (hypot(x - E1, z - N1) > R + SIDE) return;
      const herds = q?.herds ?? settle(i, j, country);
      // the streets and houses are there now: whoever stood in the middle of one finds a better place
      for (const h of herds) ((h.way = null), (h.tried = 0), (h.job = null), (h.bath = h.trees = null), middle(h));
      squares.set(k, { i, j, herds, firm });
      stale = true;
    });
  }
}
function middle(h) {
  const [x, z] = w.scene(h.E, h.N);
  h.x = x;
  h.z = z;
  h.y = land.at(x, z);
  h.skip = 0;
  stale = true;
}
const release = (h) => {
  h.beasts = null;
};

// ---- places known for their animals ----
// the mouth of a cave: in the steepest slope near the place on the map, two thirds up its hill. Where the ground knows of no hill they come up
// from among the trees
function mouth(s) {
  const low = land.at(s.x, s.z);
  if (s.low !== undefined && abs(s.low - low) < 0.5 && s.asks > tick) return void rooted(s);
  s.low = low;
  s.asks = tick + 1200; // finer ground may have come
  let best = 0.25,
    at = null;
  for (let r = 0; r <= 420; r += 30)
    for (let k = 0; k < 24; k++) {
      const x = s.x + r * cos(k * 0.2618),
        z = s.z + r * sin(k * 0.2618),
        gx = land.at(x + 12, z) - land.at(x - 12, z),
        gz = land.at(x, z + 12) - land.at(x, z - 12),
        steep = hypot(gx, gz) / 24;
      if (steep * (1 - r / 900) > best) ((best = steep * (1 - r / 900)), (at = [x - s.x, z - s.z, Math.atan2(gz, -gx)]));
    }
  const [dx, dz, out] = at ?? [0, 0, s.toward];
  s.to = { dx, dz, out, up: at ? 4 : 11, y: land.at(s.x + dx, s.z + dz) };
  if (s.out === undefined || s.d > 4000) Object.assign(s, s.to);
  rooted(s);
}
const rooted = (s) => ((s.x += s.dx), (s.z += s.dz));
// finer ground may show the mouth elsewhere: the ribbon in the sky wanders there within some ten seconds and does not jump
function wander(s, dt) {
  const { to } = s,
    k = 1 - Math.exp(-dt / 3.5),
    x = (to.dx - s.dx) * k,
    z = (to.dz - s.dz) * k;
  s.dx += x;
  s.dz += z;
  s.x += x;
  s.z += z;
  for (const q of ['up', 'y']) s[q] += (to[q] - s[q]) * k;
  s.out += atan2(sin(to.out - s.out), cos(to.out - s.out)) * k;
}
let spots = null;
// no branches there for a flying fox to hang from
const BARE = new Set(['mast', 'bamboo', 'coconut', 'royal', 'banana', 'sugar', 'oilpalm', 'beachpalm']);
function sites(eye) {
  spots ??= w.sites.filter((s) => s.kind === 'bats' || s.kind === 'roost' || s.kind === 'foxes' || s.kind === 'passage');
  for (const s of spots) {
    [s.x, s.z] = w.scene(s.E, s.N);
    s.d = hypot(s.x - eye.x, s.z - eye.z);
    if (s.d < 5000) s.kind === 'bats' ? mouth(s) : (s.y = land.at(s.x, s.z));
    if (s.kind === 'roost' && s.d < 700) s.wires = wires(s.x, s.z, s.r);
    // trees round the temple; they come after the ground
    if (s.kind === 'foxes' && s.d < 900 && tick >= (s.asks ?? 0)) {
      s.asks = tick + (s.trees?.length ? 1500 : 200);
      const all = trees(s.x, s.z, s.r, 7),
        L = all
          .filter(([, , , r, kind]) => r > 3 && !BARE.has(kind))
          .sort((a, b) => b[2] - a[2] || a[0] - b[0])
          .slice(0, 14);
      // of the tallest the three that stand most freely: a colony crowds, and one wants to see it
      for (const t of L) t.hid = all.filter((q) => q !== t && q[2] > t[2] * 0.6 && hypot(q[0] - t[0], q[1] - t[1]) < t[3] + q[3] + 5).length; // prettier-ignore
      s.trees = L.sort((a, b) => a.hid - b.hid || b[2] - a[2] || a[0] - b[0])
        .slice(0, 3)
        .map(([x, z, tall, ...more]) => [x - s.x, land.at(x, z), z - s.z, tall, ...more]);
    }
  }
  // the floodlights of the nearest place whose stones are lit (P.flood) fall on what sits there too
  show.uGlowAt.value.w = 0;
  let next = 160;
  for (const p of standing.values()) {
    const f = p.look?.u.uFlood.value,
      d = f && hypot(p.at[0] - eye.x, p.at[1] - eye.z);
    if (!(d < next) || (f.x === 1 && f.y === 0.72)) continue; // that is the one nobody has asked for
    next = d;
    show.uGlow.value.copy(f);
    show.uGlowAt.value.set(p.at[0], p.y0, p.at[1], min(p.spec.r ?? 40, 45));
  }
  // places built by hand say where a macaque may sit, what grows on their blocks in the sea, and where bats hang
  for (const p of standing.values()) {
    if (p.perched === p.rows.points.length) continue;
    p.perched = p.rows.points.length;
    const growth = p.rows.points.find((q) => q.kind === 'growth');
    if (growth) grown(p.spec.id, growth.corals, siteOf(p.spec), p.y0);
    const dorm = p.rows.points.find((q) => q.kind === 'dorm');
    if (dorm) moved(p.spec.id, dorm, siteOf(p.spec), p.y0);
    const L = p.rows.points.filter((q) => q.kind === 'perch');
    if (!L.length) continue;
    const at = siteOf(p.spec),
      s = w.sites.filter((s) => s.kind === 'macaque' && s.one && hypot(s.E - at.E, s.N - at.N) < 300)[0];
    if (!s) continue;
    s.perch = L.map((q) => {
      const [e, n] = at.toCountry(q.x, q.z),
        [x, z] = w.scene(e, n);
      const o = [e, n, max(0, (q.y ?? 0) + p.y0 - land.at(x, z))];
      return q.nest ? Object.assign(o, { nest: q.nest, top: (q.y ?? 0) + p.y0, from: q.from, to: q.to }) : o;
    });
    // and where food is laid out for it (meal.js)
    s.food = p.rows.points
      .filter((q) => q.kind === 'feast')
      .map((q) => {
        const [E, N] = at.toCountry(q.x, q.z);
        return { E, N, top: (q.y ?? 0) + p.y0, r: q.r, from: q.from, to: q.to };
      });
    resettle(s);
  }
  // and where a troop is at home in a street, some sit on its wires: two lines, once the poles are there
  for (const s of w.sites) {
    if (s.wired || tick < (s.asks ?? 0) || !s.perch?.some((q) => q.nest)) continue;
    s.asks = tick + 40;
    const [x, z] = w.scene(s.E, s.N),
      W = hypot(x - eye.x, z - eye.z) < 250 ? wires(x, z, 95).filter((q) => q[7] > 12) : [],
      two = [W[0], W.find((q) => hypot(q[0] - W[0][0], q[2] - W[0][2]) > 8)].filter(Boolean);
    if (!two.length) continue;
    s.wired = true;
    two.forEach((q, i) => {
      for (const k of [0.2, 0.36, 0.52, 0.68, 0.84]) {
        const p = flocks.along(q, k, []),
          [e, n] = toCountry(x + p[0], z + p[2]);
        s.perch.push(
          Object.assign([e, n, max(0, p[1] - land.at(x + p[0], z + p[2]))], { nest: `wire ${i}`, top: p[1], apart: true }),
        );
      }
    });
    resettle(s);
  }
}
function resettle(s) {
  for (const q of squares.values())
    for (const h of q.herds) if (h.site === s) ((h.way = null), (h.tried = 0), (h.job = null), release(h));
}

// ---- who is looking ----
const was = { x: 0, z: 0, t: 0 };
function meet(dt, eye) {
  const { me } = c,
    walks = play.mode === 'foot' || play.mode === 'drive',
    P0 = walks ? play.me : play.mode === 'fly' ? eye : null;
  c.drives = play.mode === 'drive';
  me.drive = play.mode !== 'foot';
  me.yaw = play.me.yaw;
  me.eats = play.mode === 'foot' && (play.body.act === 'eat' || play.body.act === 'drink');
  if (!P0) ((me.x = eye.x), (me.y = -9999), (me.z = eye.z), (me.v = 0), (me.still = 0));
  else {
    const v = hypot(P0.x - me.x, P0.z - me.z) / max(dt, 1e-3);
    me.v += ((v > 90 ? 0 : v) - me.v) * min(1, dt * 6);
    ((me.x = P0.x), (me.y = P0.y), (me.z = P0.z));
    me.still = me.v < 0.35 ? me.still + dt : 0;
  }
  if (since > 0.12) {
    since = 0;
    cars.length = 0;
    asking = true;
    try {
      // nobody there who would mind: the traffic is not asked
      if (close < 110) for (const f of play.movers) f(walks ? me.x : eye.x, walks ? me.z : eye.z, 105, cars);
    } finally {
      asking = false;
    }
    c.calm = !c.x.rain && !cars.some((q) => abs(q.v || 0) > 3 && hypot(q.x - me.x, q.z - me.z) < 8);
    // nobody is run over by somebody on foot
    if (play.mode === 'foot' && me.v > 2)
      cars.push({ x: me.x, z: me.z, y0: me.y, y1: me.y + 1.7, yaw: PI / 2 - Math.atan2(play.me.vx, -play.me.vz), hl: 0.3, hw: 0.3, v: me.v, runner: true }); // prettier-ignore
    // who is on the way, with the bend it is in: from one look to the next (0.12 s) they go on by themselves
    fast.length = 0;
    for (const q of cars) {
      if (q.beast || abs(q.v || 0) < 0.3) continue;
      const old = bends.get(q.id ?? q),
        turn = old && c.T > old.T && c.T - old.T < 0.5 ? turnTo(q.yaw - old.yaw) / (c.T - old.T) : 0,
        now = { T: c.T, yaw: q.yaw, turn: old ? old.turn + (max(-2, min(2, turn)) - old.turn) * 0.5 : 0 };
      if (q.id && typeof q.id === 'object') bends.set(q.id, now);
      fast.push({ x: q.x, z: q.z, y0: q.y0, y1: q.y1, yaw: q.yaw, hl: q.hl, hw: q.hw, v: q.v, id: q.id ?? q, turn: now.turn, runner: q.runner, course: q.course }); // prettier-ignore
    }
  } else
    for (const q of fast) {
      const a = q.course ?? q.yaw,
        v = q.course === undefined ? q.v : abs(q.v);
      ((q.x += cos(a) * v * dt),
        (q.z -= sin(a) * v * dt),
        (q.yaw += q.turn * dt),
        q.course !== undefined && (q.course += q.turn * dt));
    }
  own(dt);
}
const fast = [],
  bends = new WeakMap(), // vehicle -> how it stood a moment ago
  mine = { x: 0, z: 0, y0: 0, y1: 0, yaw: 0, hl: 0, hw: 0, v: 0, id: 'mine', turn: 0, course: 0 },
  turnTo = (a) => a - 2 * PI * Math.round(a / (2 * PI));
// what the player sits in, exactly and in every frame: where it really goes, however it slides
function own(dt) {
  const { ride, me } = play,
    i = fast.indexOf(mine),
    v = hypot(me.vx, me.vz);
  c.fast = fast;
  if (!c.drives || !ride?.S || v < 0.3 || ride.S.air) return void (i >= 0 && fast.splice(i, 1));
  const [L, W, H] = ride.S.size,
    course = atan2(-me.vz, me.vx),
    turn = v > 1.5 && i >= 0 && dt > 0 ? max(-2, min(2, turnTo(course - mine.course) / dt)) : 0;
  mine.turn += (turn - mine.turn) * min(1, dt * 8);
  Object.assign(mine, { x: me.x, z: me.z, y0: me.y - 0.3, y1: me.y + H, yaw: PI / 2 - me.yaw, hl: L / 2, hw: W / 2, v, course });
  if (i < 0) fast.push(mine);
}

// ---- drawing ----
const pose = newPose(),
  F = new Array(12).fill(9),
  packed = new Map();
const coat = (kind, set) => {
  const k = `${kind},${set}`;
  return packed.get(k) ?? (packed.set(k, show.pack(COATS[kind][set] ?? COATS[kind][0])), packed.get(k));
};
function body(b, px, dt) {
  const cast = show.want(b.kind);
  if (!cast) return false;
  const r = show.room();
  if (!r) return false;
  if (!b.body) {
    const rig = cast.rig();
    rig.tips = b.tips;
    b.body = { rig, feet: feetOf(rig), rel: null, flew: true };
  }
  const { rig, feet } = b.body,
    s = b.scale,
    big = abs(px) > 110,
    air = (b.act === 'fly' && b.h.K.flies) || b.swims || b.climbs > 0;
  pose.set(b.q);
  if (feet && !air) {
    const own = big && !(b.I.h > 0.05) && !b.aboard,
      ground = own ? (x, z) => b.floor(x, z, w) : b.plane();
    ground.dear = own; // a foot that stands asks for it only now and then
    if (b.body.flew) feet.put(b.x / s, b.y / s, b.z / s, b.yaw, ground); // each foot on its own piece of ground
    feet.step(dt, b.x / s, b.y / s, b.z / s, b.yaw, b.v / s, b.w, ground, pose, b.mode === 'dodge' ? b.goes : undefined);
    if (big && b.kind !== 'chick')
      for (let i = 0; i < 4; i++)
        if (feet.beat[i] && B_HEAVY.has(b.kind) && b.d < 25)
          sound.step(w.under(b.x, b.z, b.y), { x: b.x, y: b.y, z: b.z, gain: 0.5, heavy: true });
  }
  if (b.body) b.body.flew = air;
  // the tail hangs down behind who sits on an edge, and lies behind who sits in the middle of a floor
  if (!(b.I.h > 0.15)) rig.over = false;
  else if (!b.h.jumps) rig.over = true;
  else if (b.edge !== b.x + b.z + b.yaw || (tick + b.m) % 32 === 0)
    ((b.edge = b.x + b.z + b.yaw), (rig.over = b.y - w.ground(b.x - cos(b.yaw) * 0.4, b.z + sin(b.yaw) * 0.4, b.y - 1) > 0.15));
  rig.solve(pose, b.yaw, b.act === 'fly' ? 0 : b.slope, b.act === 'fly' ? 0 : b.lean, feet && !air ? feet.rel : null, r[0], r[1]);
  for (let i = 0; i < 12; i++) F[i] = rig.legs[floor(i / 3)]?.D?.[i % 3] ?? 9;
  A.x = b.x;
  A.y = b.y;
  A.z = b.z;
  A.scale = s;
  A.yaw = b.yaw;
  A.coat = b.own ? (b.ownPack ??= show.pack(b.own)) : coat(b.kind, b.set);
  A.blink = b.blink;
  A.seed = b.seed;
  A.wet = min(1, b.wet + c.x.rain * 0.8);
  A.mud = b.mud;
  A.marks = b.marks;
  A.girth = b.girth;
  A.level = undefined;
  A.lift = b.act === 'fly' || b.aboard ? b.y - w.ground(b.x, b.z, b.y) : 0;
  A.gx = tan(b.slope) * cos(b.yaw);
  A.gz = -tan(b.slope) * sin(b.yaw);
  A.low = b.up > 0.5 ? 0.55 : 1;
  show.add(cast, A, r[2], px, feet && !air ? F : null);
  if (b.fruit && b.kind === 'macaque' && abs(px) > 14 && (b.loot > c.T || b.found > c.T || b.grab > 0.62)) inHand(b, rig, s);
  if (b.kind === 'elephant' && b.in > 0.2) splash(b, rig, s);
  stat.bodies++;
  return true;
}
function splash(b, rig, s) {
  const y = w.water(b.x, b.z),
    e = E.camera.position;
  if (y === null || hypot(b.x - e.x, b.z - e.z) > 140) return;
  spray.rings(b.x, y, b.z, 4.6 * s ** 0.5, b.seed);
  if (!(b.jet > 0)) return;
  const { X, no } = rig,
    i = no.trunk6 * 3,
    j = no.trunk5 * 3,
    end = (k) => X[i + k] + (X[i + k] - X[j + k]) * 0.6;
  spray.jet(b.x + end(0) * s, b.y + end(1) * s, b.z + end(2) * s, b.yaw, s, b.jet, y - e.y);
}
// the people who belong to a herd in the river, once for both its groups
function bathers() {
  const L = [];
  if (c.hour > FROM - 0.3 && c.hour < TO)
    for (const q of squares.values())
      for (const h of q.herds)
        if (h.ford && h.d < 260 && floor(h.site.E / 128) === h.i) L.push({ key: h.key, seed: h.seed, ford: h.ford });
  attend(L, w, c.x.rain);
}
// the piece it has: in the hand that took it, in both hands while it sits and eats, in the mouth on the way
function inHand(b, rig, s) {
  const how = b.grab ? ((b.s >> 3) & 1 ? 'left' : 'right') : b.act === 'hold' ? 'both' : 'mouth';
  pieces.hold(
    b,
    rig,
    s,
    how,
    b.grab ? 1 : b.loot > c.T ? min(1, (b.loot - c.T) / 18) : 0.2,
    b.fruit,
    (b.seed * 7 + (b.piece || 0) * 0.37) % 1,
  );
}
const B_HEAVY = new Set(['elephant', 'buffalo', 'cow']);
const A = { x: 0, y: 0, z: 0, scale: 1, yaw: 0, coat: null };
// birds that are too small on the screen for a body of their own
const SMALL = new Set(swarm.looks);
const small = (b) => {
  const fly = b.act === 'fly',
    H = b.B.height * b.scale;
  swarm.fly(
    b.kind,
    b.x,
    b.y + (fly ? H * 0.4 : H * 0.62),
    b.z,
    b.yaw,
    fly ? b.rise || 0 : b.kind === 'egret' ? 0.3 : 0.45,
    b.bank || 0,
    fly ? b.flap || 0 : 0,
    fly ? 1 : b.air,
    b.seed,
    b.scale,
    fly ? 0 : b.act === 'peck' || b.act === 'hunt' ? 1 : 0,
  );
  stat.small++;
};

// ---- the large ones of the sea ----
const S = {},
  sp = newPose();
// the small fish that travel before the mouth and round the head of a whale shark
function pilots(o, s, long) {
  const e = Math.cos(o.yaw),
    f = -Math.sin(o.yaw);
  for (let i = 0; i < 34; i++) {
    const q = c.T * (0.35 + 0.3 * dice(s, i, 31)) + 6.28 * dice(s, i, 32),
      on = long * (0.47 + 0.13 * dice(s, i, 33)) + 0.35 * Math.sin(q),
      side = (dice(s, i, 34) + dice(s, i, 35) - 1) * long * 0.14 + 0.16 * Math.sin(q * 1.7 + i),
      up = (dice(s, i, 36) + dice(s, i, 37) - 1.1) * long * 0.075 + 0.12 * Math.sin(q * 1.3);
    swarm.swim('snapper', o.x + e * on - f * side, Math.min(o.level - 0.2, o.y + up), o.z + f * on + e * side, o.yaw + 0.2 * Math.sin(q * 1.1), 0, c.T * 13 + i, dice(s, i, 38), 0.11 + 0.1 * dice(s, i, 39), o.level, 0.07, 1); // prettier-ignore
  }
}
function sea(h) {
  for (let m = 0; m < h.n; m++) {
    const o = h.pod ? beside(h, m, c, S) : dive(h, m, c, S);
    if (!o) continue;
    const K = KINDS[h.id],
      s = h.seed + m * 7919,
      scale = h.id === 'whaleshark' ? 0.97 + 0.1 * dice(s, 21) : 0.8 + 0.35 * dice(s, 21),
      px = show.size(K, o.x, o.y - K.height * 0.5 * scale, o.z, scale);
    if (abs(px) < 6 || !px) continue;
    if (h.id === 'whaleshark' && px > 60) pilots(o, s, K.size * scale);
    // splash where a dolphin breaks through
    const rigs = (h.rigs ??= []);
    const cast = show.want(h.id),
      r = cast && show.room();
    if (!r) continue;
    const rig = (rigs[m] ??= cast.rig());
    sp.set(ZERO);
    sp[P.beat] = o.beat;
    sp[P.wave] = o.wave;
    sp[P.bend] = o.bend;
    sp[P.pitch] = o.pitch;
    sp[P.roll] = -o.bend * 0.5;
    rig.solve(sp, o.yaw, 0, 0, null, r[0], r[1]);
    A.x = o.x;
    A.y = o.y;
    A.z = o.z;
    A.scale = scale;
    A.yaw = o.yaw;
    A.coat = coat(h.id, h.id === 'dolphin' ? (h.site?.lat < 10 ? 0 : 1) : floor(dice(s, 22) * COATS[h.id].length));
    A.blink = 0;
    A.seed = dice(s, 23);
    A.marks = 0;
    A.level = o.level;
    A.clear = h.id === 'dolphin' ? 0.3 : h.id === 'turtle' || h.id === 'ray' ? 0.07 : 0.09;
    A.low = 1;
    show.add(cast, A, r[2], px, null);
    stat.bodies++;
    if (h.id === 'dolphin' && o.out !== rigs[m].out) {
      rigs[m].out = o.out;
      if (o.d < 120) sound.play('splash', { x: o.x, y: o.level, z: o.z, gain: o.out ? 0.5 : 1 });
    }
  }
}
const ZERO = newPose();

// ---- geckos on lit walls, squirrels on the cables: found once per herd, near the player ----
// one of them on the wall that was felt from x, y, z at d metres to the side a, and at e metres a little further round: that tells which way it faces
function cling(h, x, y, z, a, d, e, s) {
  const p = [cos(a) * d, -sin(a) * d],
    q = [cos(a + 0.02) * e, -sin(a + 0.02) * e];
  if (abs(d - e) > 0.5) return;
  // a wall, and no bank of earth: half a metre further in, the ground still lies well below
  const k = 1 + 0.5 / d;
  if (y - land.at(x + p[0] * k, z + p[1] * k) < 1.1) return;
  let nx = -(q[1] - p[1]),
    nz = q[0] - p[0];
  if (nx * p[0] + nz * p[1] > 0) ((nx = -nx), (nz = -nz));
  const l = hypot(nx, nz) || 1;
  h.wall.push([x - h.x + p[0] + (nx / l) * 0.008, y, z - h.z + p[1] + (nz / l) * 0.008, atan2(nz / l, -nx / l), s]);
}
function climbers(h, dt) {
  const { K } = h;
  if (h.wall === undefined && h.d < 40) {
    h.wall = [];
    // where a lamp shines on a wall there are moths: that is where they hunt
    for (const [X, top, Z] of lamps(h.x, h.z, 38, 7)) {
      if (h.wall.length >= h.n) break;
      const y = min(top - 0.3, w.ground(X, Z) + 3.1),
        hit = (a) => solid.ray(X, y, Z, X + cos(a) * 6, y, Z - sin(a) * 6, 0.4, true) * 6;
      let near = 5.9,
        at = 0;
      for (let k = 0; k < 12; k++) {
        const d = hit(k * 0.5236);
        if (d > 0.3 && d < near) ((near = d), (at = k * 0.5236));
      }
      if (near > 5.8) continue;
      for (let k = 0; k < 3 && h.wall.length < h.n; k++) {
        const s = h.seed + 17 * h.wall.length,
          a = at + (0.35 + 0.5 * dice(s, 1)) * (k - 1),
          d = hit(a);
        if (d < 5.9 && d > 0.3) cling(h, X, y + (dice(s, 4) - 0.5) * 0.7, Z, a, d, hit(a + 0.02), s);
      }
    }
    for (let m = 0; m < h.n * 3 && h.wall.length < h.n; m++) {
      const s = h.seed + m * 31,
        x = h.x + (dice(s, 1) - 0.5) * 60,
        z = h.z + (dice(s, 2) - 0.5) * 60,
        a = dice(s, 3) * 2 * PI,
        y = w.ground(x, z) + 1.9 + 1.6 * dice(s, 4),
        hit = (a) => solid.ray(x, y, z, x + cos(a) * 14, y, z - sin(a) * 14, 0.4, true) * 14,
        d = hit(a);
      if (d > 13.9 || d < 0.6) continue;
      cling(h, x, y, z, a, d, hit(a + 0.02), s);
    }
  }
  if (!h.wall?.length) return;
  const cast = show.want('gecko');
  if (!cast) return;
  h.rigs ??= [];
  h.wall.forEach(([x, y, z, yaw, s], m) => {
    // darts up and down by small runs
    const L = 3 + 5 * dice(s, 5),
      q = c.T / L + dice(s, 6),
      n = floor(q),
      f = min(1, ((q - n) * L) / 0.45),
      at = (n) => (dice(s, floor(n / 2), 7) - 0.5) * 1.1,
      y0 = at(n - 1),
      y1 = at(n),
      dy = y1 - y0,
      down = dice(s, floor(n / 2), 8) < 0.35 !== dy < 0 && abs(dy) > 0.02 ? dy < 0 : dice(s, 9) < 0.3,
      go = f < 1 && abs(dy) > 0.02 ? 1 : 0,
      X = h.x + x,
      Z = h.z + z,
      Y = y + y0 + dy * f,
      px = show.size(cast.K, X, Y, Z);
    h.wall[m][5] = Y; // for tests and pictures
    // chik-chak-chak
    const call = floor(c.T / 5);
    if (h.d < 40 && m === call % h.wall.length && h.calls !== call && dice(s, call, 13) < 0.16)
      say('gecko.house', { x: X, y: Y, z: Z, seed: Math.random() }, 0.8);
    if (m === h.wall.length - 1) h.calls = call;
    if (px < 6) return;
    const r = show.room();
    if (!r) return;
    const rig = (h.rigs[m] ??= cast.rig());
    sp.set(ZERO);
    sp[P.bend] = go * 0.5 * sin(c.T * 34);
    sp[P.look] = (dice(s, n, 10) - 0.5) * 0.7;
    sp[P.side] = 0.4 * sin(c.T * 0.7 + s);
    // belly to the wall: head up it faces the wall and rears by a right angle, head down it turns its back and tips over
    rig.solve(sp, down ? yaw + PI : yaw, down ? -PI / 2 : PI / 2, 0, null, r[0], r[1]);
    Object.assign(A, {
      x: X,
      y: Y,
      z: Z,
      scale: 0.85 + 0.3 * dice(s, 11),
      yaw,
      coat: coat('gecko', s % 2),
      blink: 0,
      seed: dice(s, 12),
      wet: 0,
      mud: 0,
      marks: 0,
      girth: 0,
      level: undefined,
      low: 1,
      lift: 50,
      gx: 0,
      gz: 0,
    });
    show.add(cast, A, r[2], px, null);
    stat.bodies++;
  });
}

const seat = [0, 0, 0];
function runners(h, dt) {
  c.dt = min(0.1, dt);
  h.beasts ??= Array.from({ length: h.n }, (_, m) => new Beast(h, m));
  for (const b of h.beasts) {
    const line = h.wires[floor(dice(b.s, 90) * h.wires.length)],
      long = line[7],
      L = 9 + 9 * dice(b.s, 91),
      q = c.T / L + dice(b.s, 92),
      n = floor(q),
      at = (n) => 0.06 + 0.88 * dice(b.s, n, 93),
      [u0, u1] = [at(n - 1), at(n)],
      go = min(L * 0.8, (abs(u1 - u0) * long) / 2.4), // seconds on the way
      f = ((q - n) * L) / go,
      u = u0 + (u1 - u0) * min(1, f),
      way = u1 > u0 ? 1 : -1;
    const p = flocks.along(line, u, seat);
    b.x = h.x + p[0];
    b.z = h.z + p[2];
    b.y = p[1] + 0.002;
    b.yaw = atan2(-(line[5] - line[2]) * way, (line[3] - line[0]) * way);
    b.v = f < 1 ? (abs(u1 - u0) * long) / go : 0;
    b.w = 0;
    b.act = f < 1 ? 'go' : n & 1 ? 'sit' : 'stand';
    b.d = hypot(c.me.x - b.x, c.me.z - b.z);
    b.here = true;
    b.I.h = 9; // nothing but the cable underfoot
    b.up = 0;
    b.pose(c, b.act, false);
    stat.live++;
    const px = show.size(b.B, b.x, b.y, b.z, b.scale);
    if (abs(px) > 5) ((b.px = px), cand.push(b));
  }
}

// ---- a frame ----
const cand = [],
  heavy = []; // large ones near by, in the picture or not: people and cars must not go through them
let month = 0;
let travel = 0, // metres the eye has gone
  close = 1e9; // how far the nearest animal is that minds the traffic
const last = { x: 0, y: 0, z: 0 };
const lazy = (b, h) => {
  if (h.K.big || h.lead || h.nests || b.mode !== 'calm' || b.trip || b.visit || b.den || b.gone || b.aboard || b.hops)
    return false;
  const S = h.scare,
    { me } = c;
  if (S && (S.x || S.z || c.T - S.t < 6)) return false;
  // a vehicle is coming: it lives, and sees it
  if (fast.length && (h.K.flies ? b.comes(fast, b.x, b.z) || b.low(fast, b.y) : b.danger(fast, c))) return false;
  const near = 34 + KINDS[b.kind].size;
  return (
    abs(b.x - me.x) + abs(b.z - me.z) > near * 1.42 &&
    abs(b.x - last.x) + abs(b.z - last.z) > near * 1.42 &&
    (b.near > 0 || !show.seen(b.x, b.y + 1, b.z, 7))
  );
};
// who treads so heavily that one hears it behind one's back
const heard = (b) => (B_HEAVY.has(b.kind) && b.v > 0 && b.d < 25 ? -14 : 0);
function live(h, dt) {
  if (h.d < close) close = h.d;
  // a body takes a second or two to grow: it is asked for as soon as they are near, not when somebody turns round to them
  if (!h.known && h.d < (phone() ? 60 : 150)) {
    h.known = true;
    for (const b of h.beasts) if (!SMALL.has(b.kind) || h.d < 40) show.want(b.kind);
  }
  const slow = h.d > 60 + 30 * h.K.r ? 3 : 1,
    thrifty = phone();
  for (const b of h.beasts) {
    // on a phone those that are small on the screen, or out of it, think every other time
    // and whoever is out of the picture, its shadow too, ten times a second
    // nobody sees it for a while, it is far off and does what the clock says: it is put in its place twice a second, and in time before it comes into the picture
    // (or too small to be drawn: they grow no faster than that)
    if (b.here && !(b.near >= (SMALL.has(b.kind) ? 1 : 4.2) || b.near < 0) && lazy(b, h)) {
      b.owed = (b.owed || 0) + dt;
      if (b.owed > 0.45) {
        c.dt = 0.1;
        b.owed = 0;
        b.here = false;
        b.step(c, true);
        b.d = hypot(b.x - c.me.x, b.z - c.me.z);
        b.sound(c, b.act);
        b.near = max(0, show.size(b.B, b.x, b.y, b.z, b.scale));
      }
      stat.live++;
      continue;
    }
    // a bird of three dots that walks about far away as well
    if (
      !b.here ||
      (b.near
        ? (tick + b.m) %
            (slow < 2 ? (thrifty && b.near < 90 ? 2 : 1) : b.near > 0 && b.near < 4.2 && b.act !== 'fly' ? 6 : slow) ===
          0
        : (b.owed || 0) + dt > 0.099)
    ) {
      c.dt = min(0.1, b.owed || dt);
      b.owed = 0;
      b.step(c, h.d > 25 + 14 * KINDS[b.kind].size);
    }
    b.owed = (b.owed || 0) + dt;
    stat.live++;
    if (b.gone && b.h.lead) continue;
    const px = show.size(b.B, b.x, b.y, b.z, b.scale, b.act === 'fly' ? 8 : b.I.h || 0) || heard(b);
    b.near = px;
    if (b.gone) continue;
    if (h.K.big && b.d < 160) heavy.push(b);
    if (!px || abs(px) < 5) {
      if (px > 1.2 && SMALL.has(b.kind)) small(b);
      continue;
    }
    // a heron is all neck and legs: it keeps its own body for longer
    if (abs(px) < (b.kind === 'egret' ? 20 : 42) && SMALL.has(b.kind)) small(b);
    else ((b.px = px), cand.push(b));
  }
}
function herd(h, eye, dt) {
  // too far off, and the eye has not come far enough since to change that
  if (h.skip > travel) return;
  const { K } = h;
  h.d = hypot(h.x - eye.x, h.z - eye.z, max(0, eye.y - h.y) * 0.8);
  // those on walls hang wherever there is a wall, up to forty metres from the middle
  const far = K.wall ? 60 : K.sight * (phone() ? 0.6 : 1) + (K.roam || 0);
  if (h.d > far) return void ((h.skip = travel + h.d - far), h.beasts && release(h));
  // whether they are out at this hour is asked four times a second
  if (!(h.outAt > tick) || h.outOf !== c.hour >> 0)
    ((h.outAt = tick + 15), (h.outOf = c.hour >> 0), (h.out = K.seen ? K.seen(c.hour, c.x, h.seed) : true));
  const seen = h.out;
  if (K.air) {
    if (h.id === 'swallow' && c.cool && (h.d < 200 || h.throng)) strung(h, 60);
    if (h.throng && h.wires?.length) {
      const r = flocks.roost(h, c, phone() ? h.throng >> 1 : h.throng);
      if (r && swarm.roost(h, r, c.T, true)) flocks.sitters(h, r, c.T, swarm.fly, eye);
    }
    // on their wires one sees them all night
    if (!seen && !(h.id === 'swallow' && c.cool && h.wires?.length && !h.throng)) return;
    h.show = 1;
    if (h.id === 'firefly' && tick >= (h.asks ?? 0)) ((h.asks = tick + (h.trees?.length ? 1500 : 240)), (h.trees = banks(h))); // trees may come later, and finer ground under them
    return flocks.fly(h, c, swarm.fly, swarm.glow);
  }
  if (h.id === 'school') return (h.ring ? flocks.ring : flocks.school)(h, c, swarm.swim, phone() ? 0.5 : 1);
  if (K.dive) return sea(h);
  if (!seen && !h.beasts) return;
  if (K.wall) return seen ? climbers(h, dt) : null;
  if (K.wire && h.d < 90) {
    strung(h, 45);
    if (h.wires.length) return c.hour > 5.8 && c.hour < 18.6 ? runners(h, dt) : null;
  }
  if (!h.way) {
    if (h.tried > 2 || performance.now() > plans) return;
    // there is no shade before the temple stands
    if (h.site?.wat) {
      const p = standing.get(h.site.wat);
      if (!p || p.rough || !p.firm(h.x, h.z)) return;
    }
    // bit by bit, as far as this frame has time
    h.job ??= planning(h, country);
    let r;
    do r = h.job.next();
    while (!r.done && performance.now() < plans);
    if (!r.done) return;
    h.job = null;
    h.tried = (h.tried || 0) + 1;
    if (!r.value) return (h.way = null);
  }
  if (!h.way.length) return;
  // which fields are under water is known only from nearer than where cattle are seen first
  if (K.big && !h.site && h.d > 50 && tick >= (h.proof ?? 0)) {
    h.proof = tick + 90 + (h.seed % 60);
    if (h.way.some(([E, N]) => country.soaked(E, N, K))) {
      h.way = null;
      h.tried = 0;
      h.job = null;
      return release(h);
    }
  }
  // garden walls stand only near the player, later than the houses: whose way they cut finds another, as long as nobody sees it
  if (!K.big && !h.site && h.d < 58 && tick >= (h.proof ?? 0) && performance.now() < plans) {
    h.proof = tick + 90 + (h.seed % 60);
    if ((h.d > 34 || !h.beasts?.some((b) => b.near > 25)) && !holds(h, country)) {
      h.way = null;
      h.tried = 0;
      h.job = null;
      return release(h);
    }
  }
  wash(h.host ?? h, c.hour);
  if (h.host) h.wash = 0;
  h.beasts ??= Array.from({ length: phone() ? Math.ceil(h.n * 0.5) : h.n }, (_, m) => new Beast(h, m));
  live(h, dt);
}
let plans = 0; // until when
// trees full of fireflies stand on the bank and hang over the water: the real ones, those nearest to the water first. [x, y, z, height of the tree]
function banks(h) {
  const most = Math.ceil(h.n / (h.site?.thick ?? 22)),
    near = [],
    rest = [];
  for (const [x, z, tall, broad] of [...trees(h.x, h.z, 70, 3), ...planted(h.x, h.z, 70)]) {
    if (w.water(x, z) !== null) continue;
    const [E, N] = toCountry(x, z),
      wet = [4, 9, 16].find((r) => country.shore(E, N, r)) ?? 99;
    (wet < 99 ? near : rest).push([wet + 4 * dice(h.seed, Math.round(E), Math.round(N)), x, z, tall, broad]);
  }
  near.sort((a, b) => a[0] - b[0]);
  // away from any water a few in the low trees, as in the hills
  const L = near.length || h.site ? near : rest.slice(0, 2);
  return L.slice(0, most).map(([, x, z, tall, broad]) => [x - h.x, w.ground(x, z), z - h.z, tall, broad]);
}
// the trees that places built by hand have planted near a point of the scene
function planted(X, Z, r) {
  const out = [];
  for (const p of standing.values())
    for (const [, x, z, tall, , , wide] of p.rows.trees) {
      const [sx, sz] = p.toScene(x, z);
      if (hypot(sx - X, sz - Z) < r) out.push([sx, sz, tall, 0.475 * (0.6 + 0.1 * wide)]); // half as broad as tall: mango, tamarind
    }
  return out;
}
// the wires near a herd; poles are planted a while after the ground is there, so ask again until some are found
function strung(h, r) {
  if ((h.wires?.length && !h.throng) || tick < (h.asks ?? 0)) return;
  h.asks = tick + 90;
  // a street comes piece by piece: a gathering looks again, so that in the end it sits on the same wires for everybody
  const L = wires(h.x, h.z, r);
  if (L.length !== h.wires?.length) h.wires = L;
}
export function init(ctx) {
  ({ Tr } = ctx);
  show.init();
  pieces.init();
  spray.init();
  swarm.init(show.seen);
  on = true;
  // large animals are in the way of people and vehicles
  play.movers.push((x, z, r, out) => {
    if (asking) return;
    for (const b of large) if (abs(b.x - x) < r && abs(b.z - z) < r) out.push(box(b));
  });
  play.use('animal', offer);
  hooks.shift.push((dx, dz) => {
    for (const q of squares.values())
      for (const h of q.herds) {
        h.x += dx;
        h.z += dz;
        for (const b of h.beasts ?? []) b.move(dx, dz);
      }
    for (const g of placed.values()) if (g.beast.here) g.beast.move(dx, dz);
    fast.length = 0;
    ((c.me.x += dx), (c.me.z += dz), (was.x += dx), (was.z += dz));
    cars.length = bulbs.length = 0;
    reef.forget();
  });
}
const large = [];
// the nearest person within two metres of a point, [x, z], for whoever walks between them
c.people = (x, y, z) => {
  let best = null,
    near = 2;
  nearby({ x, y, z }, 2, (a, i, p, d) => d < near && ((near = d), (best = [p[0], p[2]])));
  return best;
};
const box = (b) => {
  const [L, W] = b.B.trunk ?? [b.B.size * 0.3, 0.2];
  return {
    x: b.x,
    z: b.z,
    y0: b.y,
    y1: b.y + max(1.3, b.B.height * b.scale), // never lower than a step (STEP_UP in play/solid.js), or a calf climbs its own back
    yaw: b.yaw,
    hl: L * b.scale * 1.15,
    hw: W * b.scale,
    v: b.v,
    id: b,
    beast: true,
  };
};
export function update(dt, eye) {
  if (hold.still) dt = 0;
  if (!on) return;
  const t0 = performance.now(),
    over = eye.y - land.at(eye.x, eye.z);
  stat.live = stat.bodies = stat.small = 0;
  tick++;
  since += dt;
  travel += hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z);
  ((last.x = eye.x), (last.y = eye.y), (last.z = eye.z));
  c.T = hold.t ?? clock.time();
  c.hour = E.hour;
  c.x.rain = weather.now.rain ?? 0;
  c.x.wet = weather.now.wet ?? 0;
  if (!month || tick % 600 === 0) month = clock.date().month;
  const m = month;
  c.eye = eye;
  c.tick = tick;
  c.cool = m >= 10 || m <= 3;
  plans = t0 + 1.2; // looking for places takes milliseconds in a dense quarter: this long a frame, and on with it in the next
  if (over > 1300) {
    deep.own.on = false;
    smoke.begin();
    smoke.end(stat);
    if (squares.size) (squares.forEach((q) => q.herds.forEach(release)), squares.clear());
    settled = null;
    stale = true;
    (show.begin(E.camera), show.end(), swarm.begin(E.camera), swarm.end());
    return;
  }
  if (tick % 20 === 1) (look(eye), sites(eye), keep(eye));
  meet(dt, eye);
  show.begin(E.camera);
  pieces.begin(E.camera);
  sleeper.begin(E.camera);
  spray.begin(E.camera);
  swarm.begin(E.camera);
  cand.length = heavy.length = 0;
  close = 1e9;
  // hundreds of herds, a few within reach: the others are gone through once a second, or when the eye has come thirty metres nearer
  if (stale || travel > reachTo || tick > reachAt) {
    within.length = 0;
    for (const q of squares.values()) for (const h of q.herds) if (!(h.skip > travel + 30)) within.push(h);
    ((stale = false), (reachTo = travel + 30), (reachAt = tick + 60));
  }
  for (const h of within) herd(h, eye, min(dt, 0.1));
  if (escorts) {
    const near = escorts.lead ? 1 : -1;
    escorts.near = max(0, min(1, escorts.near + (near * min(dt, 0.1)) / 4));
    if (escorts.near > 0 || escorts.lead) sea(escorts);
    else escorts = null;
  }
  for (const g of placed.values()) {
    const { h } = g.beast,
      [x, z] = g.goal ? w.scene(...g.goal()) : [g.beast.x, g.beast.z];
    h.d = hypot(x - eye.x, z - eye.z);
    if (h.d > 260 && (!g.follows || !g.goal)) continue;
    live(h, min(dt, 0.1));
  }
  cand.sort((a, b) => abs(b.px) - abs(a.px));
  for (const b of cand) if (!body(b, b.px, min(dt, 0.1)) && SMALL.has(b.kind)) small(b);
  smoke.begin();
  const now_ = c; // the hour of the clock
  for (const s of spots ?? []) {
    if (s.kind === 'bats' && s.d < 5000 && flocks.leaving(c.hour) > 0) {
      if (s.to) wander(s, min(dt, 0.1));
      if (smoke.inView(s, show.seen)) smoke.put(s, c.T, flocks.leaving(c.hour), E.camera, E.renderer.domElement.height);
      if (s.d < 400) flocks.stream(s, c, swarm.fly, phone() ? 120 : 320);
    }
    if (s.kind === 'foxes' && s.d < 1500) {
      // they go by the light, not by the clock: flocks.js counts for a sun that rises at 6.1 and sets at 18.4
      const { rise, set } = sunTimes(sky.lat, sky.lon, sky.day),
        c = { ...now_, hour: now_.hour - (now_.hour > 12 ? set - 18.4 : rise - 6.1) };
      flocks.foxes(s, c, swarm.fly, phone() ? 400 : 1000, eye);
      const r = flocks.exodus(s, c, phone() ? 1200 : 3000);
      if (r) swarm.exodus(s, r, c.T);
    }
    if (s.kind === 'passage' && s.d < 4500 && flocks.passing(c.hour) && c.x.rain < 0.2)
      swarm.passage(s.way.map(([E, N, y]) => [w.scene(E, N)[0], y, w.scene(E, N)[1]]), flocks.passage(), c.T); // prettier-ignore
    if (s.kind === 'roost' && s.d < 700) {
      const r = flocks.roost(s, c, phone() ? 900 : 2400);
      if (r) (swarm.roost(s, r, c.T), flocks.sitters(s, r, c.T, swarm.fly, eye));
    }
  }
  colony(eye, c.hour, c.T, w.scene, swarm.fly, overhead, sleeper.put);
  if (land.on) gulls(c, swarm.fly, w.scene, eye, phone() ? 420 : 1700);
  if ((c.hour > 18.4 || c.hour < 5.6) && c.x.rain < 0.2 && over < 40) {
    if (tick % 45 === 2) bulbs = lamps(eye.x, eye.z, 28, 5);
    flocks.moths(bulbs, c, swarm.fly);
  }
  if (land.on) reef.update(eye, c.T, w.sites, w, swarm.swim);
  deep.look(eye, c.T, w);
  show.end();
  pieces.end();
  sleeper.end();
  spray.end(c.T);
  if (tick % 30 === 7) bathers();
  swarm.end();
  // whom the traffic has to wait for
  large.length = 0;
  for (const b of heavy.sort((a, b) => a.d - b.d)) large.push(b);
  if (Tr?.sim?.guests) {
    for (const g of guests.splice(0)) Tr.sim.guests.splice(Tr.sim.guests.indexOf(g), 1);
    for (const b of large.slice(0, 12)) {
      const g = { x: b.x, y: -b.z, h: b.y, r: b.B.size * b.scale * 0.4 };
      guests.push(g);
      Tr.sim.guests.push(g);
    }
  }
  stat.squares = squares.size;
  stat.small = swarm.stat.flying + swarm.stat.swimming;
  stat.tris = spray.stat.tris + pieces.stat.tris + sleeper.stat.tris + show.stat.tris + swarm.stat.tris + reef.stat.tris;
  stat.calls = spray.stat.calls + pieces.stat.calls + sleeper.stat.calls + show.stat.calls + swarm.stat.calls + reef.stat.calls;
  smoke.end(stat);
  const ms = performance.now() - t0;
  stat.ms += (ms - stat.ms) * 0.05;
  stat.most = max(stat.most * 0.995, ms);
}

// ---- for the others ----
const NAMES = { pet: ['Stroke', 'ลูบ'], feed: ['Feed', 'ให้อาหาร'], photo: ['Photograph', 'ถ่ายรูป'] };
const info = (b) => ({
  id: b.id,
  kind: b.kind,
  en: b.B.en,
  th: b.B.th,
  x: b.x,
  y: b.y,
  z: b.z,
  d: b.d,
  can: b.can(),
  doing: b.act,
});
export function near(x, z, r = 12) {
  const out = [];
  for (const q of squares.values())
    for (const h of q.herds)
      if (h.beasts && h.d < r + 90)
        for (const b of h.beasts)
          if (b.here && !b.gone && hypot(b.x - x, b.z - z) < r) out.push({ ...info(b), d: hypot(b.x - x, b.z - z) });
  for (const { beast: b, hidden } of placed.values())
    if (b.here && !hidden && hypot(b.x - x, b.z - z) < r) out.push({ ...info(b), d: hypot(b.x - x, b.z - z) });
  return out.sort((a, b) => a.d - b.d);
}
const placed = new Map();
// the single ones that belong to a spot (PETS in sites.js) are there while somebody is near and it is dry
const pets = PETS.map(([kind, lon, lat, y, yaw, pose, more], i) => ({ kind, id: 'pet ' + i, at: geo(lon, lat), y, yaw: (yaw * PI) / 180, pose, more, g: null })); // prettier-ignore
function keep(eye) {
  for (const p of pets) {
    const [x, z] = w.scene(...p.at),
      d = hypot(x - eye.x, z - eye.z),
      rain = c.x.rain > 0.12;
    if (!p.g && d < 90 && !rain) {
      p.g = put({ ...p.more, kind: p.kind, id: p.id, E: p.at[0], N: p.at[1], y: p.y, yaw: p.yaw, pose: p.pose });
      if (p.more.chin) p.g.beast.chin = p.more.chin;
    } else if (p.g && (d > 110 || (rain && d > 12))) (p.g.remove(), (p.g = null));
  }
}
/** Three dolphins beside the player's boat, as long as this is called with { yaw (from the east, against the clock), v }; null: they turn away */
let escorts = null;
export function escort(lead) {
  if (lead) escorts ??= { id: 'dolphin', n: 3, seed: 5, K: KIND.dolphin, near: 0, pod: true };
  if (escorts) ((escorts.lead = lead), (escorts.last = lead ?? escorts.last));
}
/** One animal placed by hand, see guests.js: a handle to walk it, to have it follow, sit, look, and to take it away again */
export function put(o) {
  const g = guest(o, toCountry);
  g.beast.h.beasts = [g.beast];
  placed.get(g.id)?.remove();
  placed.set(g.id, g);
  g.remove = () => placed.get(g.id) === g && placed.delete(g.id);
  return g;
}
/** an animal led from outside, frame by frame (guests.js): the pony before a carriage */
export function puppet(o) {
  const g = led(o);
  g.beast.h.beasts = [g.beast];
  placed.set(g.id, g);
  g.gone = () => placed.delete(g.id);
  return g;
}
/** the caves near by whose bats are out, for the ear: how many, 0 to 1, and where their ribbon is d metres from the mouth, in the scene */
export const bats = () => {
  const on = flocks.leaving(c.hour);
  return on > 0
    ? (spots ?? [])
        .filter((s) => s.kind === 'bats' && s.d < 1200 && s.y !== undefined)
        .map((s) => ({ id: s.E, on, at: (d) => ((p) => [s.x + p[0], s.y + p[1], s.z + p[2]])(flocks.ribbon(s, c.T, d, [0, 0, 0])) })) // prettier-ignore
    : [];
};
/** the ponies led by a place, for the ear (js/sound/hooves.js) */
export const ponies = () => [...placed.values()].map((g) => g.beast).filter((b) => b.kind === 'pony' && b.here);
/** The cocks within r metres, for the round in which all farms answer each other at dawn (js/sound/fields.js). For the next two seconds no cock
 *  crows of its own accord; crow(id, s) lets one do it in s seconds, without the sound */
export function choir(x, z, r) {
  c.choir = c.T + 2;
  return near(x, z, r)
    .filter((q) => q.kind === 'rooster')
    .map((q) => {
      const b = find(q.id),
        [E, N] = toCountry(b.x, b.z);
      return { id: q.id, x: b.x, y: b.y, z: b.z, d: q.d, E, N, no: floor(b.seed * 9973) };
    });
}
export function crow(id, s = 0) {
  const b = find(id);
  if (b) b.crowed = c.T + s;
}
const find = (id) => {
  if (placed.has(id)) return placed.get(id).beast;
  const [k, i, j, m] = id.split(',');
  return squares.get(`${i},${j}`)?.herds.find((h) => h.key === `${k},${i},${j}`)?.beasts?.[m];
};
export function act(id, what) {
  const b = find(id);
  if (!b || !b.can().includes(what)) return false;
  if (what !== 'photo') b.take(what, c.T);
  if (b.kind === 'dog' && what === 'pet') say('dog.whine', b, 0.5);
  play.tell('animal', { what: { feed: 'fed', pet: 'petted', photo: 'met' }[what], ...info(b) });
  return true;
}
// what the "use" key offers next to a tame animal
function offer(me, far) {
  const a = near(me.x, me.z, far + 0.6).find((q) => q.can.includes('pet'));
  if (!a) return null;
  const [en, th] = NAMES.pet;
  return {
    id: 'pet',
    en: `${en} the ${a.en.toLowerCase()}`,
    th: th + a.th,
    d: a.d,
    go: () => (play.act('pick', 2), act(a.id, 'pet')),
  };
}
/** a story will need this kind: its body is made now, in the worker */
const ready = (kind) => void show.want(kind);
/** For a still picture: is anybody near the camera still looking for his place, or without a body? Asked between two update() */
export const pending = () => {
  if (!on || tick < 30 || queued || show.growing()) return on;
  for (const h of within) if (h.d < 150 && !h.K.air && h.out && !h.way && !(h.tried > 2)) return true;
  return false;
};
export const animals = {
  near,
  act,
  choir,
  bats,
  ponies,
  crow,
  put,
  puppet,
  ready,
  stat,
  squares,
  hold,
  fast,
  escort,
  names: NAMES,
};
play.animals = animals;
