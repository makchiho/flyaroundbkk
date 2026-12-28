// At the wheel: the mode 'drive' of js/play/index.js. It gets you in, gives what your hands do to the physics (wheels.js, wheels-water.js),
// moves the model (garage/), the sound (horn.js), dust, spray and tracks (wheels-fx.js), and gets you out again.
//   play.enter('drive', { ride })            ride from play.vehicles.near(), or the name of one: a new one on the nearest street or water
//   play.enter('drive', { ride: 'taxi', x, z, yaw })
// While you sit in something play.ride describes it, see js/play/garage/SEAMS.md. play.assist 1..0: how much the vehicle helps to stay on the road.
import * as THREE from 'three';
import * as E from '../engine.js';
import { SPECS } from './vehicles-specs.js';
import { Rig, SURFACE } from './wheels.js';
import { Boat } from './wheels-water.js';
import { ajar } from './hero/getin.js';
import { swell } from './wheels-waves.js';
import { make } from './garage/index.js';
import * as vehicles from './vehicles.js';
import * as horn from './horn.js';
import * as fx from './wheels-fx.js';
import { play } from './index.js';
import { furnished, wheel } from './spot.js';
import * as solid from './solid.js';
import * as roadside from '../th/roadside/loose.js';
import * as rear from './rear.js';
import { knock } from './walk.js';
import { view as eye, cut } from './camera.js';
import { ahead } from './around.js';
import { hooks, later, waiting as busy } from '../hooks.js';
import { toCountry, toScene } from '../land/frame.js';
import { now as weather } from '../mod/weather.js';
import { seam, greeted } from '../traffic/express.js';
const { abs, hypot, min, max, sin, cos, atan2, asin, floor, PI } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  KMH = 3.6;
let on = null, // what you sit in: { stand, id, S, rig, car, phase, t, ... }
  parkedAs = null, // the one you got out of last
  mods = null,
  view = 'chase';
play.assist ??= 1;

// ---- the models: built once, kept for the next one of the same kind ----
const shed = [];
/** The model for a stand. It is built in a quiet moment; now: at once. */
function fetch(s, now = false) {
  let it = shed.find((c) => c.id === s.id && c.dress(s.look));
  if (it) {
    shed.splice(shed.indexOf(it), 1);
    shed.unshift(it);
    return it;
  }
  if (!now) {
    if (!s.ordered) ((s.ordered = true), later(() => fetch(s, true)));
    return null;
  }
  s.ordered = false;
  it = make(s.id, { ...s.look });
  it.show(false);
  shed.unshift(it);
  while (shed.length > 3) shed.pop().done();
  return it;
}

// ---- the world as the physics sees it ----
const G = { fixed: true }, // stands on what does not move; the rest is met as boxes, below
  boxes = [],
  close = [],
  world = {
    wet: 0,
    ground: (x, z, y) => solid.ground(x, z, y, G),
    push: (x, z, r, y, h, out) => solid.push(x, z, r, y, h, out, false), // what moves is met as a box with a weight, below
    water(x, z) {
      const w = solid.wet(x, z);
      return w === null || !on.S.water ? w : w + swell(x, z, on.high);
    },
    others(x, z, r) {
      close.length = 0;
      for (const o of boxes) if (abs(o.x - x) < r + o.hl && abs(o.z - z) < r + o.hl) close.push(o);
      return close;
    },
    bodies: () => folk,
  };
const near = [],
  folk = []; // people who can be knocked over, from play.bodies
// another player's: gets the push over the network
function pushOther(b, h, m) {
  if (!h.jx && !h.jz) return; // only made room
  const c = cos(b.yaw),
    s = sin(b.yaw),
    x = h.x - b.x,
    z = h.z - b.z,
    at = { along: cl((x * c - z * s) / b.hl, -1, 1), side: cl((x * s + z * c) / b.hw, -1, 1) };
  play.online?.bump?.(b.player, cl(h.jx / m, -15, 15), cl(h.jz / m, -15, 15), at, [-h.jx / on.S.mass, -h.jz / on.S.mass]);
}
function look(x, z) {
  near.length = boxes.length = folk.length = 0;
  for (const f of play.bodies) f(x, z, on.S.size[0] / 2 + 6, folk);
  vehicles.solids(x, z, 14, near);
  vehicles.others(x, z, 14, near);
  for (const f of play.crowds || []) f(x, z, 14, near); // whoever else has something in the way: js/play/index.js, movers
  for (const b of near) {
    if (b.id === on.stand || !Number.isFinite(b.x + b.z + b.yaw + b.v)) continue; // somebody else's slip must not become ours
    const m = b.m ?? vehicles.massOf(b);
    // the others are taken for lighter than they are: whoever ploughs through them keeps going
    const light = b.ride ? 0.55 : 1,
      s = b.ride?.from === 'stand' ? b.ride.v : null;
    const o = { x: b.x, z: b.z, a: b.yaw, hl: b.hl, hw: b.hw, y0: b.y0, y1: b.y1, vx: s && !s.homing ? s.vx : b.vx ?? b.v * cos(b.yaw), vz: s && !s.homing ? s.vz : b.vz ?? -b.v * sin(b.yaw), m: m * light, light, two: !!SPECS[b.ride?.id]?.two, soft: b.ride?.from === 'traffic', hit: null }; // prettier-ignore
    o.hit = (h) => {
      h.light = light;
      if (b.player !== undefined) return pushOther(b, h, m);
      if (!b.ride) return b.hit?.(h);
      vehicles.shove(b, h);
      // several steps fall into one picture: the next one finds it where this one has put it
      if (b.ride.from !== 'stand') return;
      o.soft = false;
      const { v } = b.ride;
      [o.x, o.z, o.vx, o.vz] = [v.x, v.z, v.vx, v.vz];
    };
    boxes.push(o);
  }
}

// ---- getting in ----
const say = (en, th, sec = 4) => play.tell('hint', { en, th }, sec);
function start(how = {}, was) {
  let what = how.ride;
  if (what === undefined && parkedAs && vehicles.stands.includes(parkedAs) && hypot(parkedAs.x - play.me.x, parkedAs.z - play.me.z) < 60) what = { from: 'stand', v: parkedAs, id: parkedAs.id }; // prettier-ignore
  what ??= 'tuktuk';
  const name = typeof what === 'string' ? what : what.id;
  if (!SPECS[name]) return void setTimeout(() => play.enter(name === 'flying' ? 'fly' : 'foot', {}));
  on = { id: name, S: SPECS[name], phase: 'wait', t: 0, wait: 0, how, was, doors: [0, 0], stand: null, rig: null, car: null };
  if (typeof what === 'object') {
    on.stand = vehicles.take(what);
    const { side } = vehicles.doorOf(boxOf(on.stand), on.S, play.me.x, play.me.z);
    on.side = side;
    sit(false);
  } else {
    // a new one: beside x, z as soon as the ground there has arrived
    play.me.x = how.x ?? play.me.x;
    play.me.z = how.z ?? play.me.z;
    on.new = true;
  }
}
const boxOf = (s) => ({ x: s.x, z: s.z, y0: s.y, yaw: s.a, hl: s.S.size[0] / 2, hw: s.S.size[1] / 2, id: s });
function sit(seated) {
  const { S, stand: s } = on;
  s.driven = s.mine = true;
  s.car = null; // its driver has given it away
  s.hurt = undefined;
  s.homing = false;
  s.down = s.roll = s.vx = s.vz = s.va = 0;
  s.asked = 0;
  on.rig = S.water ? new Boat(S) : new Rig(S);
  const p = cos(s.pitch),
    // up, from how it stood
    up = [-sin(s.pitch) * cos(s.a) + s.roll * sin(s.a), p, sin(s.pitch) * sin(s.a) + s.roll * cos(s.a)];
  on.rig.place(s.x, s.y + 0.02, s.z, s.a, S.two ? [0, 1, 0] : up);
  on.phase = seated ? 'go' : 'in';
  on.t = 0;
  on.took = S.two || S.kind === 'cycle' || S.water ? 0.7 : S.kind === 'car' ? 1.7 : 1.1;
  on.high = undefined;
  on.lamp = null;
  on.motor = horn.motor(S, s);
  play.ride = ride();
  // the camera reads it before the first step: from 0, 0, 0 it would see another place, and the streets here would be let go
  on.rig.matrix(play.ride.matrix.elements);
  // a scene puts what one sits in just where it is wanted, standing still
  const mine = on;
  play.ride.put = (x, y, z, a) => {
    if (on !== mine) return;
    on.rig.place(x, y, z, a);
    on.rig.matrix(play.ride.matrix.elements);
    [play.me.x, play.me.y, play.me.z] = [x, y, z];
    cut(PI / 2 - a);
  };
  if (seated) on.motor.start();
  cut(seated || was3() ? PI / 2 - s.a : null);
  play.tell('ride', play.ride);
}
const was3 = () => on.was === 'map' || on.was === 'fly';
// ---- getting out ----
function out() {
  const { S, rig, stand: s } = on;
  settle();
  const [x, y, z] = rig.body.at([0, 0, 0]),
    b = boxOf(s),
    c = cos(s.a),
    n = sin(s.a);
  let at = null;
  if (S.water) {
    // onto the pier or the bank if there is one within a long step
    for (let r = 0.6; r < 5 && !at; r += 0.6)
      for (let a = 0; a < 16 && !at; a++) {
        const u = cos(a * 0.3927) * (S.size[0] / 2 + r),
          w = sin(a * 0.3927) * (S.size[1] / 2 + r),
          px = x + c * u + n * w,
          pz = z - n * u + c * w,
          g = solid.ground(px, pz, y + 1.2);
        if (g.water === null && g.y > y - 0.3 && g.y < y + 2.2 && hypot(...solid.push(px, pz, 0.25, g.y + 0.4, 1.2, [0, 0, 0], false)) < 0.3) at = [px, g.y, pz]; // prettier-ignore
      }
    if (!at) {
      const [px, pz] = [x + n * (S.size[1] / 2 + 0.5), z + c * (S.size[1] / 2 + 0.5)];
      at = [px, (solid.wet(px, pz) ?? y) - 1, pz];
    }
  } else {
    // the driver's side, else the other, else behind
    const [u, w] = S.door;
    let best = 9;
    for (const [du, dw] of [
      [u, w],
      [u, -w],
      [-S.size[0] / 2 - 0.6, 0],
      [S.size[0] / 2 + 0.6, 0],
    ]) {
      const px = x + c * du + n * dw,
        pz = z - n * du + c * dw,
        g = solid.ground(px, pz, y),
        o = solid.push(px, pz, 0.26, g.y + 0.4, 1.2, [0, 0, 0], s),
        bad = hypot(o[0], o[1]) + max(0, abs(g.y - y) - 0.5) + (g.water !== null ? 3 : 0) + (du === u && dw > 0 ? 0 : 0.12);
      if (bad < best) ((best = bad), (at = [px + o[0], g.y, pz + o[1]]));
    }
  }
  // beside a car you look along it and a little across it: turned away from it, the camera behind you would stand on its roof
  const side = (at[0] - x) * n + (at[2] - z) * c,
    yaw = S.water || abs(side) < 0.5 ? atan2(at[0] - x, -(at[2] - z)) : PI / 2 - s.a - Math.sign(side) * 0.4;
  play.enter('foot', { x: at[0], y: at[1], z: at[2], yaw, from: 'drive' });
}
// a bike that runs into something hard stops, and whoever sits on it does not
function flung(vx, vz) {
  const { rig, stand: s } = on,
    { v, w } = rig.body,
    [bx, , bz] = v,
    turns = w[1],
    [x, y, z] = rig.body.p,
    o = solid.push(x, z, 0.3, y, 1.2, [0, 0, 0], s);
  settle();
  Object.assign(s, { vx: bx, vz: bz, va: cl(turns, -3, 3), down: rig.tilt < 0 ? -1 : 1, fall: 1.5 });
  play.enter('foot', { x: x + o[0], y: s.y + 0.3, z: z + o[1], yaw: atan2(vx, -vz), from: 'drive' });
  knock(vx * 0.6, vz * 0.6, { from: 'saddle' });
}
// the stand gets what has become of the vehicle
function settle() {
  const { S, rig, stand: s } = on,
    [x, y, z] = rig.body.at([0, 0, 0]),
    R = rig.body.R;
  s.x = x;
  s.z = z;
  s.y = y;
  s.a = rig.body.heading;
  s.roll = S.two ? 0.12 : asin(cl(-R[7], -1, 1));
  s.pitch = asin(cl(R[1] / max(0.2, cos(s.roll)), -1, 1));
  s.vx = s.vz = s.va = 0;
  s.since = 0;
}
function stop(next) {
  if (!on) return;
  if (on.stand) {
    if (on.rig) settle();
    on.stand.driven = false;
    parkedAs = on.stand;
    on.motor?.stop();
    on.car?.show(false);
  }
  vehicles.driving(null);
  rear.sit(null);
  fx.stop();
  E.ride.on = next === 'foot'; // on foot the body sets it itself
  play.hero?.stand?.();
  play.ride = null;
  on = null;
  play.tell('ride', null);
}

// ---- one step ----
const I = { steer: 0, gas: 0, back: 0, brake: false, kind: 'keys' };
function step(dt) {
  const i = play.input;
  if (!on.stand) return arrive(dt);
  on.car ??= fetch(on.stand, on.new && on.wait > 0.1);
  if (!on.car) {
    // the model is still being built: keep the traffic's own in the picture
    on.stand.driven = false;
    on.wait += dt;
    return;
  }
  on.stand.driven = on.stand.mine = true;
  const { S, rig } = on;
  world.wet = E.G.uWet.value;
  on.high = undefined;
  on.t += dt;
  I.steer = i.steer ?? i.move[0];
  I.gas = i.gas ?? max(0, i.move[1]);
  I.back = i.back ?? max(0, -i.move[1]);
  I.brake = !!i.brake;
  I.kind = i.kind;
  const v = rig.speed,
    fast = hypot(rig.body.v[0], rig.body.v[2]);
  if (on.phase === 'in') {
    I.steer = I.gas = I.back = 0;
    I.brake = true;
    on.doors[on.side > 0 ? 0 : 1] = ajar(on.t / on.took);
    if (on.t > on.took * 0.93 && !on.shut) ((on.shut = true), horn.door(S, on.stand, false));
    if (on.t > on.took) {
      on.phase = 'go';
      on.doors[0] = on.doors[1] = 0;
      on.motor.start();
    }
  } else if (on.phase === 'go') {
    if (i.use) {
      on.phase = 'halt';
      on.t = 0;
    }
    keys(i, v);
  } else if (on.phase === 'halt') {
    // brakes first, then gets out; another touch of the pedals calls it off
    if (on.t > 0.4 && (I.gas > 0.4 || i.use)) on.phase = 'go';
    I.gas = 0;
    I.back = v > 0.6 && !S.water ? 1 : 0;
    I.brake = v < 6;
    if (fast < (S.water ? 2.2 : 0.7) || on.t > 6) {
      on.phase = 'out';
      on.t = 0;
      const s = on.stand;
      settle();
      on.side = vehicles.doorOf(boxOf(s), S, s.x + sin(s.a), s.z + cos(s.a)).side;
      on.motor.stop();
      horn.door(S, s, true);
    }
  } else if (on.phase === 'out') {
    I.steer = I.gas = I.back = 0;
    I.brake = true;
    on.doors[on.side > 0 ? 0 : 1] = ajar(1 - on.t / on.took);
    if (on.t > on.took * (on.car?.hinge ? 1 : 0.85)) return void out();
  }
  look(rig.body.p[0], rig.body.p[2]);
  rig.assist = play.assist;
  const h0 = rig.body.heading;
  roadside.strike(rig, S, dt, I);
  const [wasX, , wasZ] = rig.body.v;
  rig.step(dt, I, world);
  on.turned = -wrap(rig.body.heading - h0);
  // for the camera: how fast it turns, whether it pulls away or brakes, and what is left of the last knock
  if (dt > 0) {
    on.bend = (on.bend || 0) + (on.turned / dt - (on.bend || 0)) * (1 - Math.exp(-dt * 5));
    const pull = cl((rig.speed - (on.pace ?? rig.speed)) / dt / 60, -0.12, 0.12) * ss(0, 6, abs(rig.speed));
    on.pull = (on.pull || 0) + (pull - (on.pull || 0)) * (1 - Math.exp(-dt * 3.5));
    on.pace = rig.speed;
    on.shake = (on.shake || 0) * Math.exp(-dt * 5);
  }
  for (const e of rig.events) happened(e);
  // thrown over the handlebar: the bike slides on by itself, and the rider flies
  if (on.flung) return flung(wasX, wasZ);
  if (rig.wheels) seams(fast);
  safety(dt, i, v, fast);
  if (!on) return;
  where(v);
  lamps(dt, i, v);
  hands(dt, v);
  pose(dt, v, fast);
}
function arrive(dt) {
  const { how, id, S } = on,
    { x, z } = play.me;
  on.wait += dt;
  // from afar, and nobody has said which way to look: any good street round there
  const free = how.sudden && how.roam && !how.firm && how.y === undefined && !S.water;
  if (!solid.ready(x, z, free && on.wait < 6 ? 50 : 30) && on.wait < 20) return;
  if (free && on.wait < 8 && (busy({ x, z }, 60) || !furnished(x, z))) return;
  const p =
    how.y !== undefined
      ? { x, z, y: how.y, a: PI / 2 - (how.yaw || 0) }
      : (free && wheel(x, z, (px, pz, yaw) => vehicles.room(id, px, pz, yaw), S)) || vehicles.room(id, x, z, how.yaw ?? null);
  if (!p) {
    say('There is no water near here', 'แถวนี้ไม่มีน้ำ');
    return void play.enter('foot', { x, z });
  }
  on.stand = vehicles.leave({ id, ...p, ...(how.look && { look: how.look }) });
  if (!S.water) {
    // as the road lies there, uphill or across
    const g = solid.ground(p.x, p.z, p.y),
      [c, n] = [cos(p.a), sin(p.a)];
    on.stand.pitch = -asin(cl(g.nx * c - g.nz * n, -0.5, 0.5));
    on.stand.roll = cl(g.nx * n + g.nz * c, -0.4, 0.4);
  }
  on.car = fetch(on.stand, true);
  sit(true);
  where(0);
  if (S.water && how.y === undefined) play.me.y = p.y;
}
// ---- view, reset ----
const VIEWS = ['chase', 'bonnet', 'inside'];
function keys(i, v) {
  if (i.view) {
    view = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length];
    cut(PI / 2 - on.rig.body.heading);
  }
  if (i.lights) on.lamp = !lit();
  if (i.reset) {
    const R = on.rig.body.R;
    if (R[4] < 0.85 || on.rig.down) on.rig.right();
    else back();
  }
}
const lit = () => on.lamp ?? (E.G.uNight.value > 0.25 || weather.rain > 0.3 || weather.haze > 0.6);

// ---- the last good places, for when it ends in a canal ----
const good = [];
let land = null; // the last of them of all, kept when the others are used up: for one that sinks far from any bank
function safety(dt, i, v, fast) {
  const { rig, S } = on,
    b = rig.body,
    [x, y, z] = b.p;
  on.since = (on.since || 0) + dt;
  const fine = S.water ? rig.afloat > 0.3 && !rig.aground : rig.wheels.every((w) => w.on && w.kind !== 'water') && b.R[4] > 0.9;
  if (on.since > 0.8 && fine && fast > 2 && !vehicles.walled(x, y, z)) {
    on.since = 0;
    const [E1, N1] = toCountry(x, z);
    good.push({ E: E1, N: N1, y: y - S.cg[1] + 0.1, a: b.heading, id: on.id });
    land = S.water ? land : good.at(-1);
    if (good.length > 8) good.shift();
  }
  // the pedal down for two seconds and not a metre further (a wall is worked round by itself before that, see swing() in wheels-thing.js): on
  // an island, against a wall, over a kerb. Whoever can simply go the other way is left alone longer. Another car is pushed out of the way, and takes a little longer
  const push = I.brake ? 0 : I.gas > 0.5 ? 1 : I.back > 0.5 ? -1 : 0;
  // by the ground it covers: wedged in, its wheels may push it on at walking pace and it stays where it is
  if (!on.lag || hypot(x - on.lag[0], z - on.lag[1]) > 9) on.lag = [x, z];
  const sway = min(1, dt * 4);
  on.lag[0] += (x - on.lag[0]) * sway;
  on.lag[1] += (z - on.lag[1]) * sway;
  const real = min(fast, hypot(x - on.lag[0], z - on.lag[1]) * 4);
  if (!on.hung || hypot(x - on.hung.x, z - on.hung.z) > 1 || on.phase !== 'go') on.hung = { x, z, t: 0 };
  else if (push && real < 0.7) {
    // (a rowing boat on open water is only slow to start)
    const slow = S.water && fine && !rig.wall ? 5 : ahead(x, z, cos(b.heading) * push, -sin(b.heading) * push) ? 1.4 : 1;
    on.hung.t += dt / slow;
  }
  if (on.hung.t > 2.2 && (on.hung.t > 6 || !clear(-push))) {
    on.hung = null;
    say('Free again', 'หลุดแล้ว');
    return loose();
  }
  // squeezed through between two walls into a house: it does not stay there
  if (!S.water && (on.looked = (on.looked || 0) + dt) > 1) {
    on.looked = 0;
    on.shut = vehicles.walled(x, y, z) ? (on.shut || 0) + 1 : 0;
    if (on.shut > 3) {
      on.shut = 0;
      say('Free again', 'หลุดแล้ว');
      return loose();
    }
  }
  on.sunk = !S.water && rig.wading > 0.95 ? (on.sunk || 0) + dt : 0;
  const under = solid.ground(x, z, y + 1).y - y;
  // set down before the street was there, or before a place had levelled the land: now the wheels are deep in it, and on top is where it belongs
  on.buried = !S.water && under + S.cg[1] > 0.3 && under < 2.2 && fast < 2 ? (on.buried || 0) + dt : 0;
  if (on.buried > 0.4) {
    on.buried = 0;
    rig.place(x, y + under + 0.05, z, b.heading);
  }
  if (on.sunk > 1.4) {
    say('That was the water', 'ตกน้ำแล้ว');
    back();
  } else if ((under > 6 && solid.ready(x, z, 6)) || y < -400 || !Number.isFinite(x)) back();
}
// all wheels on the ground and nothing in the way for two metres ahead (1) or behind (-1)
const C = [0, 0, 0];
function clear(way) {
  const { rig, S, stand } = on;
  if (S.water || !way || rig.down || !rig.wheels.every((w) => w.on)) return false;
  const w = S.size[1] / 2;
  for (const u of [0.7, 1.4, 2])
    for (const q of S.two ? [0] : [-w * 0.6, w * 0.6]) {
      const [x, y, z] = rig.body.at([way * (S.size[0] / 2 + u - w * 0.4), 0, q]),
        o = solid.push(x, z, w * 0.4, y + 0.3, 1, C, stand);
      if (abs(o[0]) + abs(o[1]) > 0.02) return false;
    }
  return true;
}
// hangs fast: onto the street beside it, along the street. With none there, or if that is where it hangs, back to where it last drove well
function loose() {
  const { rig, S, id, stand } = on,
    [x, y, z] = rig.body.p,
    a = rig.body.heading,
    now = performance.now();
  // again within a quarter of a minute: that was no good place, so further on along the street, one way and then the other
  on.again = now - (on.loosed || -1e9) < 15000 ? (on.again || 0) + 1 : 0;
  on.loosed = now;
  const far = on.again * (on.again % 2 ? -16 : 16);
  // (with eight metres of open way before it: else it stands before the same pillar again)
  const p = S.water ? null : vehicles.room(id, x + cos(a) * far, z - sin(a) * far, null, stand, 8);
  if (!p || abs(p.y - y) > 4) return back();
  good.length = 0;
  rig.place(p.x, p.y + 0.05, p.z, p.a);
  cut(PI / 2 - p.a);
}
// in the middle of a river, and no good place is known: the nearest street on a bank. null: it is not in the water, or there is none
function ashore(x, z) {
  if (solid.wet(x, z) === null) return null;
  for (let r = 15; r < 600; r += 15)
    for (let i = 0, n = Math.ceil(r / 4); i < n; i++) {
      const px = x + cos((i / n) * 2 * PI) * r,
        pz = z + sin((i / n) * 2 * PI) * r,
        q = solid.wet(px, pz) === null && solid.street(px, pz, 14);
      if (q && solid.wet(q.x, q.z) === null) return [q.x, q.z];
    }
  return null;
}
// (not where it drove before a jump to another end of the country)
const close_ = (g, far = 400) => {
  const [x, z] = toScene(g.E, g.N);
  return hypot(x - play.me.x, z - play.me.z) < far;
};
// where it can stand near by; null: there is only water, and it has been on dry land
function place() {
  const { rig, id, S } = on,
    [x, y, z] = Number.isFinite(rig.body.p[0]) ? rig.body.p : [play.me.x, play.me.y, play.me.z],
    to = rig.body.heading || 0,
    dry = S.water ? null : ashore(x, z),
    p = vehicles.room(id, ...(dry || [x, z]), PI / 2 - to, on.stand) || { x, y, z, a: to };
  return !S.water && land && close_(land, 3000) && (solid.wet(p.x, p.z) ?? -1e9) - p.y > 1 ? null : p;
}
function back() {
  const { rig, id, S } = on;
  let g = null;
  // a little way back, not just before the edge
  for (let k = max(0, good.length - 3); k >= 0 && !g; k--) if (good[k]?.id === id && close_(good[k])) g = good[k];
  good.length = 0;
  on.sunk = 0;
  const p = g ? null : place();
  if (!g && !p) g = land;
  if (g) {
    const [x, z] = toScene(g.E, g.N);
    rig.place(x, g.y, z, g.a);
  } else {
    rig.place(p.x, p.y + 0.05, p.z, p.a);
  }
  cut(PI / 2 - rig.body.heading);
}
// the joints of an expressway knock under one axle after the other; the gate there beeps when it knows you
function seams(fast) {
  const { rig, S } = on;
  let front = null,
    hit = false;
  for (const w of rig.wheels) {
    const [x, y, z] = w.P;
    if (w.x !== front) hit = w.on && fast > 1 && w.was !== undefined && seam(w.was, w.wasZ, x, z, y);
    if (hit) {
      w.jolt = 0.028;
      if (w.x !== front) horn.joint(fast, S, w.P, view === 'inside');
    }
    front = w.x;
    w.was = x;
    w.wasZ = z;
  }
  if (greeted()) horn.beep(rig.body.p);
}
// ---- what the physics has to tell ----
function happened({ kind, power, at, into, who, h }) {
  const { S, rig, stand: s } = on;
  if (kind === 'person') {
    play.tell('knock', { what: 'person', who, x: h.x, y: h.y, z: h.z, vx: h.vx, vz: h.vz, mass: h.mass, speed: power });
    play.tell('bump', cl(power / 30, 0, 0.35));
    on.shake = max(on.shake || 0, cl(power / 25, 0, 0.45));
    if (power > 1.5) horn.bump(min(power, 9) * 0.5, at, S, 'person');
  } else if (kind === 'bump') {
    // along a wall it touches at every step: one knock is told once, and only a harder one before a quarter of a second is over
    const now = performance.now();
    if (now - (on.knocked || 0) < 250 && power < (on.hard || 0) * 1.4) return;
    on.knocked = now;
    on.hard = power;
    on.shake = max(on.shake || 0, cl(power / 11));
    play.tell('bump', cl(power / 9));
    horn.bump(power, at, S, into === 'ground' ? undefined : into);
    if (power > 2.2 && !S.two && at) {
      const p = rig.body.inside(at),
        l = hypot(p[0], p[2]) || 1,
        // inwards: from the side that was hit
        side = abs(p[0]) / S.size[0] > abs(p[2]) / S.size[1] ? [-Math.sign(p[0]), 0, 0] : [0, 0, -Math.sign(p[2])],
        d = { at: [p[0], cl(p[1], 0.35, S.size[2] * 0.6), p[2]], to: side, deep: min(0.18, 0.015 + power * 0.011) },
        L = (s.dents ??= []),
        old = L.find((q) => hypot(q.at[0] - d.at[0], q.at[2] - d.at[2]) < 0.55);
      if (old) old.deep = min(0.2, max(old.deep, d.deep) + 0.012);
      else if (L.length < 4) L.push(d);
      else L[(l * 1000) & 3] = d;
      fx.glint(at, power);
    }
    if (at && into && into !== 'ground' && !S.water) fx.crash(at[0], at[1], at[2], rig.body.v[0], rig.body.v[2], power);
  } else if (kind === 'land') {
    play.tell('bump', cl(power / 12));
    horn.land(power, rig.body.p);
  } else if (kind === 'splash') {
    play.tell('splash', power);
    fx.splash(at || rig.body.p, power);
    horn.splash(power, rig.body.p);
  } else if (kind === 'shift') horn.gear(S, rig.body.p);
  else if (kind === 'fall') {
    play.tell('fall', rig.body);
    if (power > 6 && on.phase === 'go' && S.seats?.length) on.flung = true;
    play.tell('bump', 0.7);
  }
}
function where(v) {
  const { me } = play,
    b = on.rig.body,
    [x, y, z] = b.at([0, 0, 0]);
  me.x = x;
  me.y = y;
  me.z = z;
  me.yaw = wrap(PI / 2 - b.heading);
  [me.vx, me.vy, me.vz] = b.v;
}
// ---- lamps, indicators, horn, wipers ----
function lamps(dt, i, v) {
  const { S, rig } = on;
  // it gives a signal by itself when you turn slowly and for long
  const hold = abs(I.steer) > 0.55 && abs(v) < 12 && abs(v) > 0.4 ? Math.sign(I.steer) : 0;
  on.held = hold && hold === on.way ? (on.held || 0) + dt : 0;
  on.way = hold;
  if (on.held > 0.35) ((on.ind = hold), (on.done = 0.9));
  else if (on.ind && !hold && (on.done -= dt) < 0) on.ind = 0;
  const want = i.ind ?? on.ind ?? 0;
  if (want !== on.shown) ((on.shown = want), (on.clock = 0));
  on.clock = (on.clock || 0) + dt;
  const blink = want && on.clock % 0.72 < 0.38;
  if (want && blink !== on.blink && S.kind !== 'cycle' && !S.water) horn.tick(blink, view === 'inside');
  on.blink = blink;
  on.flags = (rig.brakes > 0.12 && (I.back > 0.05 || rig.hand || v < 0.5) && !(rig.gear < 0 && v < -0.5) ? 1 : 0) + (blink ? (want < 0 ? 2 : want > 0 ? 4 : 0) : 0) + (want === 2 && blink ? 2 : 0) + (lit() && S.kind !== 'cycle' ? 8 : 0); // prettier-ignore
  on.reverse = rig.gear < 0;
  if (!!i.horn !== !!on.horn) ((on.horn = !!i.horn), horn.horn(S, on.horn, rig.body.p));
  // the wiper finishes what it has begun
  const rain = E.G.uRain.value;
  if (rain > 0.03 || on.wipe > 0) {
    on.wipeTime = rain > 0.5 ? 1.15 : 1.9;
    const was = Math.max(on.wipe, 0) || 0;
    on.wipe = was + dt / on.wipeTime;
    if (S.kind === 'car' || S.kind === 'pickup' || S.kind === 'bus') {
      if (!was || was >= 1) horn.wipe(0, on.wipeTime, view === 'inside');
      else if (was < 0.5 && on.wipe >= 0.5) horn.wipe(1, on.wipeTime, view === 'inside');
    }
    if (on.wipe >= 1) on.wipe = rain > 0.03 ? on.wipe - 1 : -1;
  } else on.wipe = -1;
}
// ---- where hands and feet are ----
const HAND = { l: PI, r: 0 };
/** hands on what turns with the fork: only right once the vehicle stands as it will be seen in this picture */
function holds() {
  const { S, car } = on,
    r = play.ride;
  if (S.tiller) {
    for (const n of [0, 1]) (car.bar(S.tiller[n], r.grips[n]), (r.gripDir[n] = S.holds?.[n] ?? [0.95, 0.05, 0]));
  } else if (S.bars && !S.bars.r) {
    const { at, w } = S.bars;
    for (const n of [0, 1]) {
      const z = n ? w : -w;
      car.bar([at[0], at[1], z], r.grips[n]);
      const q = car.bar([at[0], at[1], z * 0.8], [0, 0, 0]);
      r.gripDir[n] = q.map((e, k) => (e - r.grips[n][k]) / (w * 0.2));
    }
  }
}
function hands(dt, v) {
  const { S, rig } = on,
    r = play.ride,
    lock = S.lock || 0.6;
  on.bars = S.bars?.r ? (rig.steer / lock) * (S.kind === 'bus' ? 9 : S.water ? 5 : 7.4) : S.water ? rig.steer * 0.5 : rig.steer;
  on.tail = S.water ? -rig.steer * (S.shaft?.swing ? S.shaft.swing * 0.62 : 0.5) : undefined;
  if (S.bars?.r) {
    r.roll = 0.8; // the palm lies on the near side of the rim
    // at ten to two; the hands go round with the wheel, then one after the other lets go, crosses over and takes it again
    const { at, tilt, r: R } = S.bars,
      up = [sin(tilt), cos(tilt), 0],
      a = on.bars;
    for (const [k, base, n] of [
      ['l', PI - 0.38, 0],
      ['r', 0.38, 1],
    ]) {
      const span = 2.5, // how far it goes with it from one hold to the next
        held = a - span * Math.round((a + (n ? 0.45 : -0.45)) / span),
        aim = base - held,
        to = n ? 1 : -1;
      // held fast it turns with the wheel, whatever the frame rate
      const off = HAND[k] + held - base,
        left = off * max(0, 1 - dt * 11);
      HAND[k] = aim + left;
      const c = cos(HAND[k]),
        s = sin(HAND[k]),
        g = r.grips[n],
        d = r.gripDir[n],
        free = ss(0.05, 0.6, abs(left));
      r.free[n] = free;
      g[0] = at[0] + up[0] * s * R - cos(tilt) * 0.05 * free;
      g[1] = at[1] + up[1] * s * R + sin(tilt) * 0.05 * free;
      g[2] = at[2] + c * R;
      d[0] = to * up[0] * c;
      d[1] = to * up[1] * c;
      d[2] = -to * s;
    }
  }
  // feet
  if (S.cranks) {
    const { at, r: R, z } = S.cranks,
      a = on.crank || 0,
      c = cos(a) * R,
      s = -sin(a) * R;
    r.pedals = [
      [at[0] - c, at[1] - s + 0.015, -z],
      [at[0] + c, at[1] + s + 0.015, z],
    ];
  } else if (S.feet) {
    // a bike at rest is held up by a foot on the ground
    const k = S.two ? 1 - ss(0.4, 1.8, abs(v)) : 0,
      [L, R] = S.feet;
    r.pedals = [[L[0] - 0.12 * k, L[1] + (0.03 - L[1]) * k, L[2] - 0.13 * k], R];
  } else {
    const [hx, hy, hz] = S.seats[0].hip,
      y = hy - S.well,
      brake = ss(0.02, 0.4, max(rig.brakes || 0, 0) - (rig.gas || 0));
    r.pedals = [
      [hx + 0.74, y + 0.09, hz - 0.2],
      [hx + 0.78 - 0.03 * max(brake * (rig.brakes || 0), (1 - brake) * max(0, rig.gas) * 0.7), y + 0.12 + 0.02 * brake, hz + 0.12 - 0.15 * brake], // prettier-ignore
    ];
  }
}
// ---- what the others read ----
const ride = () => {
  const { S, id, stand } = on;
  return {
    id,
    label: vehicles.labelOf(id, stand.look),
    kind: S.kind,
    S,
    kmh: 0,
    speed: 0,
    gear: 'P',
    revs: 0,
    lit: false,
    can: { horn: true, lights: S.kind !== 'cycle' && id !== 'jetski', brake: !S.water },
    matrix: new THREE.Matrix4(),
    g: [0, 0, 0],
    size: [S.size[1], S.size[2], S.size[0]], // width, height, length
    seat: S.seats[0],
    seats: S.seats,
    grips: [[0, 0, 0], [0, 0, 0]], // prettier-ignore
    free: [0, 0], // how far each hand has let go
    gripDir: [[0, 1, 0], [0, 1, 0]], // prettier-ignore
    pedals: [[0, 0, 0], [0, 0, 0]], // prettier-ignore
    look: [0, 0],
    door: [S.door[0], 0, S.door[1]],
    colour: stand.look.colour, // red, green, blue, linear
    steer: 0,
    lean: 0,
    ind: 0,
    horn: false,
    brake: false,
    stand,
  };
};
const was = [0, 0, 0],
  state = { matrix: null, wheels: [], bars: 0, doors: null, kmh: 0, revs: 0, gear: 0, wipe: -1, flags: 0 };
function pose(dt, v, fast) {
  const { S, rig, car, stand: s } = on,
    r = play.ride,
    b = rig.body,
    R = b.R,
    E1 = S.engine;
  rig.matrix(r.matrix.elements);
  r.speed = v;
  r.kmh = abs(v) * KMH;
  r.revs = E1.max ? cl(rig.revs / E1.max) : cl(rig.revs / 100);
  r.gear = rig.gear < 0 ? 'R' : S.kind === 'cycle' ? undefined : fast < 0.3 && on.phase !== 'go' ? 'P' : E1.kind === 'cvt' || S.water ? (abs(rig.gas) > 0.02 || fast > 0.5 ? 'D' : 'N') : rig.gear; // prettier-ignore
  r.lit = lit();
  r.steer = rig.steer;
  r.lean = rig.lean || asin(cl(-R[7], -1, 1));
  r.ind = on.shown || 0;
  r.horn = !!on.horn;
  r.brake = !!(on.flags & 1);
  r.side = on.side || 1;
  r.door[2] = S.door[1] * r.side;
  // felt: what pushes the people in it about
  if (dt > 0)
    for (let k = 0; k < 3; k++) {
      const a = k ? (k === 1 ? 3 : 6) : 0,
        d = ((b.v[0] - was[0]) * R[a] + (b.v[1] - was[1]) * R[a + 1] + (b.v[2] - was[2]) * R[a + 2]) / dt;
      r.g[k] += (cl(d, -14, 14) - r.g[k]) * min(1, dt * 9);
    }
  [was[0], was[1], was[2]] = b.v;
  // the head turns into the bend, or where the player looks
  const off = wrap(eye.yaw - (PI / 2 - b.heading));
  r.look[0] +=
    ((view === 'chase' ? cl(rig.steer * 0.7 + off * 0.25, -0.8, 0.8) : cl(off, -1.2, 1.2)) - r.look[0]) * min(1, dt * 6);
  r.look[1] = view === 'chase' ? 0 : eye.pitch;
  if (S.paddle) {
    // stroke by stroke; let go it lies across the knees
    const pull = abs(rig.gas) > 0.05 || abs(rig.steer) > 0.2 ? 1 : 0;
    on.effort = (on.effort || 0) + (pull - (on.effort || 0)) * min(1, dt * 3);
    const had = floor(on.crank || 0);
    on.crank = (on.crank || 0) + dt * S.paddle * (rig.gas < -0.05 ? -1 : 1) * on.effort;
    if (floor(on.crank) !== had) play.tell('paddle', ...b.at([-1.2, 0, 0.7])); // the blade goes in
  }
  on.crank = (on.crank || 0) + (S.cranks ? (rig.gas > 0.02 ? (abs(v) / (S.wheels[1].r * E1.gear)) * dt : 0) : 0);
  // ---- the model ----
  if (S.wheels)
    rig.wheels.forEach((w, k) => {
      const q = (state.wheels[k] ??= {});
      q.up = w.up;
      q.turn = w.turn;
      q.steer = w.steer ? rig.steer * w.steer : 0;
    });
  else state.wheels.length = 0;
  // dirt from soft ground, washed off by rain
  const soft = rig.wheels?.reduce((n, w) => n + (w.on ? SURFACE[w.kind]?.dust || 0 : 0), 0) / (rig.wheels?.length || 1) || 0;
  s.dirt = cl((s.dirt || 0) + dt * (soft * min(1, fast / 12) * 0.012 - E.G.uRain.value * 0.006 - (rig.wading > 0.3 ? 0.03 : 0)));
  Object.assign(state, { matrix: r.matrix.elements, bars: on.bars, tail: on.tail, doors: on.doors, kmh: r.kmh, revs: r.revs, gear: rig.gear, wipe: on.wipe, wipeTime: on.wipeTime, crank: on.crank, effort: on.effort, flags: on.flags + (on.reverse ? 32 : 0), dents: s.dents, dirt: s.dirt, view, fast: v }); // prettier-ignore
  car.show(true);
  car.pose(state);
  rear.sit(view === 'inside' && !S.water ? car.group : null, r.matrix);
  holds();
  E.ride.on = true;
  E.ride.matrix.copy(r.matrix);
  // lamps, pools of light and shadow come with those of the traffic
  const [x, y, z] = b.at([0, 0, 0]),
    roll = asin(cl(-R[7], -1, 1));
  vehicles.driving({ k: vehicles.modelFor(on.id), S, x, y, z, a: b.heading, pitch: asin(cl(R[1], -1, 1)), roll, v, spin: 0, flags: on.flags, look: s.look, clear: 40, dx: b.v[0], dz: b.v[2] }); // prettier-ignore
  on.motor.set(rig, view === 'inside' && car.doors ? 1 : view === 'inside' ? 0.4 : 0, x, y, z);
  fx.update(dt, rig, S, r, world);
  body(dt, r);
}
// ---- the player's body: from js/play/hero/, a passer-by sitting there until that has come ----
const stand_in = { who: null };
function body(dt, r) {
  const { hero } = play,
    P = mods?.people,
    inside = view === 'inside' && eye.eyes;
  if (hero?.sit) {
    hero.show?.();
    hero.head?.(!inside);
    r.hinge = on.car?.hinge;
    r.way = on.phase === 'in' ? min(1, on.t / on.took) : on.phase === 'out' ? 1 - min(1, on.t / on.took) : 1; // 0 at the door, 1 seated
    hero.sit(r, dt, 0, play.online?.doing);
  } else if (P?.lead && !inside && on.phase !== 'in' && on.phase !== 'out') {
    stand_in.who ??= P.outfitOf(0.37, 'walk');
    const { hip } = on.S.seats[0],
      [x, y, z] = on.rig.body.at([hip[0] + 0.04, hip[1] - 0.52, hip[2]], [0, 0, 0]);
    P.lead(x, y, z, on.rig.body.heading, 0, 0.2, 0.6, 0, 0.37, stand_in.who, 7);
  }
}

// ---- the picture ----
const P0 = [0, 0, 0];
function camera() {
  if (!on?.rig || !on.car)
    return { at: [play.me.x, play.me.y + 1.5, play.me.z], yaw: eye.yaw, back: 6, up: 0.4, view: 'over', pitch: -0.15 };
  const { S, rig } = on,
    b = rig.body,
    R = b.R,
    m = play.ride.matrix.elements,
    v = rig.speed,
    at = (p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]], // prettier-ignore
    [back1, high, low, fov] = S.view.chase,
    heading = PI / 2 - b.heading,
    tilt = asin(cl(-R[7], -1, 1)),
    pitch = asin(cl(R[1], -1, 1));
  if (view !== 'chase') {
    const inside = view === 'inside',
      p = [...S.view[inside ? 'eye' : 'bonnet']];
    // the head sways: forward under the brakes, outwards in a bend, up and down on bad roads
    if (inside && !eye.calm) {
      const g = play.ride.g;
      p[0] -= cl(g[0] * 0.004, -0.04, 0.05);
      p[1] -= cl(g[1] * 0.0025, -0.03, 0.03);
      p[2] -= cl(g[2] * 0.006, -0.06, 0.06);
    }
    const off = eye.yaw - heading;
    return { at: at(P0), yaw: heading, speed: abs(v), eye: at(p), turned: on.turned || 0, roll: tilt * (S.two ? 0.72 : 1) * cos(off) - pitch * sin(off), tip: pitch * cos(off) + tilt * sin(off), shake: on.shake, fov: inside ? 60 : 62, view, back: 1, up: 0, swing: S.two ? 0.6 : 1, come: on.phase === 'in' ? 5 : 0 }; // prettier-ignore
  }
  // behind: where it goes rather than where it points, looking into the bend, a little lower and further off when it is quick
  const gone = hypot(b.v[0], b.v[2]) > 4 && v > 0 ? wrap(atan2(b.v[0], -b.v[2]) - heading) : 0,
    quick = ss(8, 38, abs(v)),
    p = at([0, 0, 0]);
  return {
    at: [p[0], p[1] + low, p[2]],
    yaw: heading + cl(gone, -0.6, 0.6) * 0.7 + rig.steer * 0.12 * ss(2, 12, v) + cl(on.bend || 0, -1.2, 1.2) * 0.26,
    speed: abs(v),
    back: back1 * (1 + 0.26 * quick + (on.pull || 0)),
    shake: on.shake,
    up: (high - low) * 0.35,
    pitch: -Math.atan(((high - low) * 0.65) / back1) + (S.water ? 0 : pitch * 0.55),
    side: 0,
    fov,
    own:
      S.two || S.water ? null : { x: p[0], z: p[2], yaw: b.heading, hl: S.size[0] / 2, hw: S.size[1] / 2, y1: p[1] + S.size[2] },
    roll: S.two ? tilt * 0.1 : 0,
    view: 'chase',
    come: on.phase === 'in' ? 3.5 / on.took : 0, // behind it by the time the engine runs, whichever side one came from
    clear: S.water, // no blur behind it
    swing: v < -1 ? 0.25 : 1,
  };
}
hooks.shift.push((dx, dz) => {
  on?.rig?.moveBy(dx, dz);
  fx.shift(dx, dz);
});
play.on('crash', (c) => {
  if (on?.rig && hypot(c.x - play.me.x, c.z - play.me.z) < 70) fx.crash(c.x, c.y, c.z, 0, 0, c.speed);
});
// another player ran into us
play.on('pushed', (ix, iz, id, at) => {
  const b = on?.rig?.body;
  if (!b || !Number.isFinite(ix + iz)) return;
  const { S, rig } = on,
    hard = hypot(ix, iz),
    P = b.at([((at?.along ?? 0) * S.size[0]) / 2, 0, ((at?.side ?? 0) * S.size[1]) / 2]).slice();
  P[1] = b.p[1]; // at the height of its middle: it is turned round, not over
  b.hit(P, ix * S.mass, 0, iz * S.mass);
  if (hard > 0.6) happened({ kind: 'bump', power: hard, at: P });
  if (S.two && hard > S.two.falls) rig.fall?.(hard);
});
// what the driver of a car hears you ask: the model can be begun
play.on('hail', (s) => fetch(s));
play.mode_('drive', { start, step, stop, camera });
export async function init(ctx) {
  vehicles.start(ctx);
  ({ mods } = await import('../mods.js'));
  fx.init(ctx);
}
export const state_ = () => on; // for tests
