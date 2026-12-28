// The other players as one sees them. The nearest few are built as finely as oneself: the body of js/play/hero/, the vehicles of js/play/garage/.
// Further off everybody is the coarser file of the same figure (afar.js), and a passer-by of the crowd (js/mod/people.js) while that is on its
// way or if they wear something else. Vehicles travel as traffic (js/traffic.js, with their shadows and lamps). Nothing of this costs a thing while nobody is near.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { O, toScene, toCountry } from '../../land/frame.js';
import { MODELS } from '../../traffic/models.js';
import * as solid from '../solid.js';
import { MODE, BIT, LOOK_MAX } from './wire.js';
import { ACTS } from './words.js';
import * as craft from './craft.js';
import * as afar from './afar.js';
import { part } from './apart.js';
import { kinds, FLYING, NONE, WET } from './me.js';
const { PI, sin, cos, abs, min, max, hypot, atan, exp } = Math,
  FAR = 1200, // metres up to which a vehicle is drawn; people as far as the crowd is
  FINE = 55, // up to here some are built in full
  BODY = 32;
// ---- what they drive, as traffic knows it: [model, variant, driver's hips, passengers' hips] ----
const SIT = { car: [[0.05, 0.62, 0.36], [0.05, 0.62, -0.36], [-0.85, 0.62, -0.36], [-0.85, 0.62, 0.36]], bike: [[-0.26, 0.82, 0], [-0.62, 0.88, 0]] }; // prettier-ignore
// [name in js/traffic/models.js, variant, hips until the garage has told them, 1: that model has nobody on it]
const AS = {
  tuktuk: ['tuk', 0, [[0.22, 0.83, 0], [-0.78, 0.8, -0.3], [-0.78, 0.8, 0.3]]], flying: ['tuk', 0, [[0.22, 0.83, 0], [-0.78, 0.8, -0.3], [-0.78, 0.8, 0.3]]],
  etan: ['farmtruck', 0, [[0.02, 1.08, 0.36], [0.02, 1.08, -0.36], [-1.0, 0.92, 0.5], [-1.0, 0.92, -0.5]]],
  frog: ['frog', 0, [[0.2, 0.7, 0], [-0.45, 0.7, 0.42], [-0.95, 0.7, -0.42]]],
  scooter: ['scoot', 0, SIT.bike], moped: ['moto', 0, SIT.bike], motorbike: ['roadster', 5, SIT.bike, 1],
  bicycle: ['bicycle', 5, [[-0.2, 0.95, 0], [-0.6, 0.85, 0]], 1], samlor: ['samlor', 5, [[0.35, 0.98, 0], [-0.75, 0.8, -0.2], [-0.75, 0.8, 0.2]], 1],
  taxi: ['taxi', 1, SIT.car], songthaew: ['pickup', 2, SIT.car], bus: ['bus', 2, [[4.9, 1.6, 0.7], [2, 1.6, -0.8], [2, 1.6, 0.8]]], lorry: ['truck', 1, [[2.9, 1.7, 0.5], [2.9, 1.7, -0.5]]],
  longtail: ['longtail', 0, [[-6.8, 0.75, 0], [-1, 0.55, -0.4], [-1, 0.55, 0.4]], 1], kolae: ['kolae', 0, [[-3.9, 1.0, 0.1], [-1, 0.55, -0.4], [-1, 0.55, 0.4]], 1],
  speedboat: ['speedboat', 0, [[-0.2, 0.95, 0.4], [-0.2, 0.95, -0.4], [-1.6, 0.8, -0.5], [-1.6, 0.8, 0.5]], 1], jetski: ['jetski', 0, [[-0.35, 0.95, 0], [-0.85, 0.95, 0]], 1],
}, // prettier-ignore
  as = (id) => (AS[id] ??= [id, 0, SIT.car]), // the rest are called the same
  modelOf = (id) => (MODELS[as(id)[0]] ? as(id)[0] : null);
const HALF = { bus: [6, 1.25, 3.1], lorry: [3.7, 1.15, 3.1], longtail: [8.5, 1, 1.6], kolae: [8.5, 1.05, 1.6], speedboat: [3.2, 1.1, 1.6], jetski: [1.5, 0.55, 1.1], bicycle: [0.9, 0.3, 1.1], samlor: [1.3, 0.5, 1.5], scooter: [0.95, 0.35, 1.5], motorbike: [1, 0.35, 1.5], tuktuk: [1.55, 0.73, 1.95] }; // prettier-ignore
export const idOf = (k) =>
  k === FLYING ? 'flying' : k === NONE ? null : craft.craftOf(k) ? 'wing-' + craft.craftOf(k) : (kinds.list[k] ?? 'sedan');
export const seatsOf = (id) => {
  const s = kinds.specs[id === 'flying' ? 'tuktuk' : id]?.seats;
  return s ? s.map((q) => q.hip) : as(id)[2];
};
export const halfOf = (id) => {
  const s = kinds.specs[id]?.size;
  return s ? [s[0] / 2, s[1] / 2, s[2]] : (HALF[id] ?? [2.2, 0.9, 1.5]);
};
const linear = (c) => [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2];
/** The matrix of a vehicle from where it is and how it lies: x forward, y up, z to the right */
export function place(m, x, y, z, yaw, pitch, roll) {
  const cp = cos(pitch),
    sp = sin(pitch),
    sy = sin(yaw),
    cy = cos(yaw),
    cr = cos(roll),
    sr = sin(roll), // prettier-ignore
    f = [sy * cp, sp, -cy * cp],
    u = [-sy * sp, cp, cy * sp],
    r = [cy, 0, sy],
    e = m.elements;
  for (let i = 0; i < 3; i++) {
    e[i] = f[i];
    e[4 + i] = u[i] * cr + r[i] * sr;
    e[8 + i] = r[i] * cr - u[i] * sr;
  }
  e[3] = e[7] = e[11] = 0;
  e[12] = x;
  e[13] = y;
  e[14] = z;
  e[15] = 1;
  return m;
}
const v3 = new THREE.Vector3(),
  at = (m, p) => v3.set(p[0], p[1], p[2]).applyMatrix4(m);

// how the vehicle of somebody looks, for js/play/garage/
const paint = ({ colour, variant, tone, seed }) => ({ colour: linear(colour), variant, tone, seed });

// ---- bodies and vehicles in full ----
let ctx = null,
  garage = null;
const bodies = [], // { a: from hero.extra(), who: Other or null, look, of: who wears it, ready }
  cars = []; // { it: from garage.make(), id, who }
export const levels = { bodies: 0, cars: 0, afar: 0, crowd: 0, traffic: 0 }; // for the tests: how many are drawn in which way
const hero = () => ctx?.play.hero;
function dressed(b, o) {
  const look = o.look.look,
    key = look.join();
  if (b.look === key) return;
  b.look = key;
  // the clothes are cut in a worker: until then the simple figure stays, or nobody would be there; whoever only changes keeps the old ones on
  if (b.of !== o) ((b.ready = false), b.a.show?.(false));
  b.of = o;
  const H = hero();
  let w = null;
  try {
    if (look[0] === 1) w = H.unpack(look.slice(1));
  } catch {
    // from another version
  }
  Promise.resolve(b.a.look(w ?? H.random(o.tag % 9973))).then(() => b.look === key && (b.ready = b.a.figure !== null));
}
function body(o) {
  let b = bodies.find((q) => q.who === o);
  if (!b) {
    b = bodies.find((q) => !q.who);
    if (!b) {
      const a = hero().extra?.();
      if (!a) return null;
      bodies.push((b = { a, who: null, look: '' }));
    }
    b.who = o;
  }
  dressed(b, o);
  return b;
}
const strip = (b) => ((b.who = null), b.a.show?.(false));
function car(o, id) {
  let c = cars.find((q) => q.who === o);
  // a taxi of another make is built anew, everything else is painted over
  const fits = (q) => q.id === id && (q.of === o.look || q.it.dress(paint(o.look)) !== false);
  if (c && !fits(c)) ((c.who = null), c.it.show(false), (c = null));
  if (!c) {
    c = cars.find((q) => !q.who && fits(q));
    if (!c) {
      if (garage === null) {
        garage = false;
        import('../garage/index.js').then((g) => (garage = g), () => {}); // prettier-ignore
      }
      if (!garage?.make || car.busy) return null;
      const old = cars.length > 5 && cars.findIndex((q) => !q.who);
      if (cars.length > 5) {
        if (old < 0) return null;
        cars.splice(old, 1)[0].it.done();
      }
      car.busy = true;
      later(() => {
        car.busy = false;
        const it = garage.make(id, paint(o.look));
        // it goes its own way, not that of the camera: the antialiasing forgets it as it does the traffic
        for (const k in it.meshes) if (it.meshes[k]?.material.fragmentShader) it.meshes[k].material.fragmentShader = it.meshes[k].material.fragmentShader.replace('gl_FragColor.a=.96;', 'gl_FragColor.a=.98;'); // prettier-ignore
        it.show(false);
        cars.push({ it, id, who: null, of: o.look });
      });
      return null;
    }
    c.who = o;
  }
  c.of = o.look;
  return c.it;
}

// ---- one picture ----
// by the clock of the game and not by what they send: a late line would leave them standing there with their arms down. Held where the hands are up and the head is no longer bowed
const posing = (o) => eyes.on?.who.has(o) && { look: eyes.on.look, ...(eyes.on.act && { act: eyes.on.act, t: Math.min(1.42, (performance.now() - eyes.on.since) / 1000) }) }; // prettier-ignore
const ACT4 = { phone: 1, photo: 1, wai: 6, eat: 10, drink: 11, point: 9, wave: 9, cheer: 9 }, // what the arms of a passer-by can do instead
  POSE = { sitfloor: 3, dance: 4, stretch: 5, cheer: 4 },
  outfits = new Map();
// which figure somebody is: a name of FIGURES in js/play/hero/figures.js, or null
function figureOf(o) {
  const look = o.look.look;
  if (o.view.worn !== look && hero()) {
    o.view.worn = look;
    o.view.figure = null;
    try {
      if (look[0] === 1) o.view.figure = hero().unpack(look.slice(1)).figure ?? null;
    } catch {
      // from another version
    }
  }
  return o.view.figure ?? null;
}
// a passer-by of the crowd in the place of a player; never a monk and never a child
// who sleeps in a bed or a tent sits there quietly for the others
const actOf = (s) => (ACTS[s.act] === 'sleep' ? 'sitfloor' : ACTS[s.act] || '');
function crowd(P, o, x, y, z, yaw, dt, sitting, swims = 0) {
  const s = o.s,
    v = o.view,
    act = actOf(s),
    speed = sitting || v.craft ? 0 : s.on ? hypot(s.on.vx, s.on.vz) : hypot(s.vE, s.vN),
    figure = figureOf(o);
  const drawn = figure && afar.show(figure, v, x, y, z, yaw, dt, speed, act, sitting, swims) ? 1 : 0; // then the crowd only gives the soft shade on the ground
  if (swims && !drawn) y -= 0.2;
  if (!P || (drawn && (sitting || swims || v.d > 120))) return;
  const arms = ACT4[act] ?? 0,
    seed = 0.05 + ((o.tag % 9973) / 9973) * 0.9,
    key = (o.tag % 9973) * 64 + arms;
  let w = outfits.get(key);
  if (!w) {
    if (outfits.size > 300) outfits.clear();
    outfits.set(key, (w = P.outfitOf(seed, 'bench', arms)));
  }
  v.step = ((v.step ?? 0) + (speed * dt) / P.strideOf(max(speed, 0.6), seed, w)) % 1000;
  P.lead(x, y, z, PI / 2 - yaw, min(1, speed / 1.2), v.step, max(speed, 0.6), 0, seed, w, sitting ? 7 : speed > 2.4 ? 1 : speed < 0.3 ? (POSE[act] ?? 0) : 0, drawn); // prettier-ignore
  levels.crowd += 1 - drawn;
}
const flat = { y: 0, nx: 0, ny: 1, nz: 0 };
const LIST = [],
  ride = (o, id, m) => {
    // what the body wants to know about the seat it sits on, as js/play/garage/SEAMS.md has it
    const v = o.view,
      S = kinds.specs[id === 'flying' ? 'tuktuk' : id],
      r = (v.ride ??= { matrix: m, g: [0, 9.81, 0], look: [0, 0], speed: 0 });
    if (r.id !== id) {
      const seats =
          S?.seats ??
          seatsOf(id).map((hip) => ({ style: id === 'scooter' || id === 'motorbike' ? 'bike' : 'car', hip, lean: 0.1 })),
        b = S?.bars ?? { at: [seats[0].hip[0] + 0.6, seats[0].hip[1] + 0.25, 0], w: 0.33 },
        w = b.w ?? b.r ?? 0.19,
        h = seats[0].hip;
      Object.assign(r, { id, seats, seat: seats[0], grips: [[b.at[0], b.at[1], b.at[2] - w], [b.at[0], b.at[1], b.at[2] + w]], gripDir: b.w ? [[0, 0, 1], [0, 0, -1]] : [[-0.35, 0.94, 0], [-0.35, 0.94, 0]], pedals: [[h[0] + 0.55, max(0.12, h[1] - 0.5), h[2] - 0.12], [h[0] + 0.55, max(0.12, h[1] - 0.5), h[2] + 0.12]] }); // prettier-ignore
    }
    r.speed = hypot(o.s.vE, o.s.vN);
    return r;
  };
/** Where everybody is just now. others: Net.others; carrier(id): the matrix of a train or ferry; hidden(o); mine: my own vehicle, if any */
export function settle(others, dt, eye, { carrier, hidden, mine }) {
  LIST.length = 0;
  for (const o of others.values()) {
    const v = (o.view ??= { matrix: new THREE.Matrix4(), turn: 0, on: false });
    v.on = false;
    if (!o.s || !o.look || o.s.mode === MODE.away || hidden(o)) continue;
    LIST.push(o);
  }
  // vehicles and walkers first: whoever sits needs to know where
  for (const o of LIST) {
    if (o.host) continue;
    const s = o.s,
      v = o.view,
      m = v.matrix;
    let [x, z] = toScene(s.E, s.N),
      y = s.y,
      yaw = s.yaw,
      id = null;
    // I have just run into them (crash.js)
    if (o.answer?.on) {
      o.answer.step(dt, performance.now(), s.vE, -s.vN);
      x += o.answer.x;
      z += o.answer.z;
      yaw -= o.answer.a;
    }
    if (s.on) {
      const c = carrier?.(s.on.id);
      if (!c) continue;
      const p = at(c, [s.on.x, s.on.y, s.on.z]);
      [x, y, z] = [p.x, p.y, p.z];
      yaw = Math.atan2(c.elements[0], -c.elements[2]) + s.on.yaw;
      (v.deck ??= new THREE.Matrix4()).copy(c);
      const [E, N] = toCountry(x, z);
      o.deck = { E, N, y };
    } else if (s.mode === MODE.drive || s.mode === MODE.boat || s.mode === MODE.fly) id = idOf(o.look.kind) ?? 'sedan';
    v.d = hypot(x - eye.x, y - eye.y, z - eye.z);
    if (s.mode === MODE.foot && v.d < 60 && !s.on) {
      // the ground here may be a hand's breadth higher or lower than over there: kerbs, finer or coarser land
      const g = solid.ground(x, z, y),
        off = g && abs(g.y - y) < 0.45 ? g.y - y : 0;
      v.up = (v.up ?? off) + (off - (v.up ?? off)) * (1 - exp(-10 * dt));
      y += v.up;
    }
    v.x = x;
    v.y = y;
    v.z = z;
    v.yaw = yaw;
    v.id = id;
    v.craft = id ? craft.craftOf(o.look.kind) : null;
    v.on = true;
    place(m, x, y, z, yaw, id ? s.pitch : 0, id ? s.roll : 0);
    if (id) v.turn = (v.turn + ((s.vE * sin(yaw) + s.vN * cos(yaw)) * dt) / 0.29) % (200 * PI);
  }
  for (const o of LIST) {
    const v = o.view,
      h = o.host === 'me' ? mine : o.host?.view;
    if (!o.host || !h?.on || !h.id) continue;
    const hip = seatsOf(h.id)[o.seat] ?? [-0.6, 0.8, 0],
      p = at(h.matrix, hip);
    Object.assign(v, { x: p.x, y: p.y, z: p.z, yaw: h.yaw, id: null, d: hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z), on: true, seat: hip }); // prettier-ignore
  }
}
/** And how it looks. riding: whose vehicle I sit in */
export function draw(others, dt, { riding, mine, people }) {
  for (const k in levels) levels[k] = 0;
  afar.begin();
  craft.clear();
  const P = people?.lead ? people : null,
    keen = E.Q.near >= 2000;
  let n = 0;
  LIST.sort((a, b) => (a === riding ? -1 : b === riding ? 1 : (a.view.d ?? 1e9) - (b.view.d ?? 1e9)));
  // who is built in full this time; whoever is, stays it a little longer, so that nobody flickers between two pictures
  let left = keen ? 2 : riding ? 1 : 0,
    bod = keen ? 4 : 2;
  for (const c of cars) if (c.who && (!c.who.view?.on || !others.has(c.who.tag) || c.who.view.d > FINE * 1.3)) ((c.who = null), c.it.show(false)); // prettier-ignore
  for (const b of bodies) if (b.who && (!b.who.view?.on || !others.has(b.who.tag) || b.who.view.d > BODY * 1.3)) strip(b);
  for (const o of LIST) {
    const v = o.view,
      s = o.s;
    if (!v.on) continue;
    if (v.craft) {
      craft.show(o); // with its pilot, except for the basket of a balloon: there one stands oneself
      const b = v.craft !== 'balloon' && bodies.find((q) => q.who === o);
      if (b) strip(b);
      if (v.craft !== 'balloon') continue;
    }
    const wants = v.d < BODY || (o === riding && v.d < 90);
    let fine = null,
      soon = null; // a body that is being made
    if (v.id && !v.craft && v.d < FAR) {
      const id = v.id,
        full = id !== 'flying' && left > 0 && (v.d < FINE || o === riding);
      if (full && (fine = car(o, id))) {
        left--;
        // built, but its driver is not yet: the simple one with its simple driver a moment longer
        const b = !as(id)[3] && wants && bod > 0 && hero()?.extra ? body(o) : null;
        if (b && !b.ready) ((fine = null), (soon = b));
      }
      const f =
        (s.bits & BIT.brake ? 1 : 0) + (s.bits & BIT.left ? 2 : 0) + (s.bits & BIT.right ? 4 : 0) + (s.bits & BIT.lights ? 8 : 0);
      if (fine) {
        const speed = hypot(s.vE, s.vN),
          steer = speed > 0.6 ? max(-0.6, min(0.6, atan((s.turn * 2.4) / speed))) : 0,
          wheels = kinds.specs[id]?.wheels ?? [];
        v.steer = (v.steer ?? 0) + (steer - (v.steer ?? 0)) * (1 - exp(-6 * dt));
        fine.show(true);
        fine.pose({ matrix: v.matrix.elements, wheels: wheels.map((w) => ({ up: 0, steer: w.steer ? v.steer : 0, turn: (v.turn * 0.29) / (w.r || 0.3) })), bars: v.steer * (kinds.specs[id]?.bars?.r ? 7 : 1), kmh: speed * 3.6, revs: 0.2 + min(0.6, speed / 40), gear: 2, wipe: -1, crank: v.turn * 0.5, flags: f + (s.bits & BIT.back ? 32 : 0) }); // prettier-ignore
        levels.cars++;
      } else {
        const c = cars.find((q) => q.who === o);
        if (c) ((c.who = null), c.it.show(false));
      }
      if (modelOf(id)) {
        const p = (list[n] ??= { o });
        n++;
        p.o = o;
        p.flags = f;
        p.own = !!fine;
        if (v.colour !== o.look.colour) v.col = linear((v.colour = o.look.colour));
        levels.traffic += fine ? 0 : 1;
      }
    }
    // the person, unless the traffic's own driver sits there already
    const drives = !!v.id && !v.craft,
      there = drives && !fine && !as(v.id)[3];
    if (there) {
      const b = bodies.find((q) => q.who === o);
      if (soon) bod--;
      else if (b) strip(b);
      continue;
    }
    const host = o.host === 'me' ? mine : o.host,
      b = wants && bod > 0 && hero()?.extra ? body(o) : null;
    if (b) bod--;
    if (b?.ready) {
      const a = b.a;
      a.show?.(true);
      const act = actOf(s) || undefined,
        doing = { act, t: act ? s.age : undefined },
        in_ = drives ? ride(o, v.id, v.matrix) : o.host === 'me' ? { ...ctx.play.ride, matrix: mine.matrix } : o.host && ride(host, host.view.id, host.view.matrix); // prettier-ignore
      if (in_) a.sit(in_, dt, drives ? 0 : o.seat, doing);
      else if (s.on) {
        // in the axes of the carriage, or the feet would stay behind on the rails
        flat.y = s.on.y;
        a.aboard?.(v.deck);
        a.place(s.on.x, s.on.y, s.on.z, s.on.yaw + PI / 2);
        a.pose({ mode: s.bits & BIT.sits ? 'sit' : 'foot', vx: s.on.vx, vy: 0, vz: s.on.vz, ground: () => flat, ...doing }, dt);
      } else {
        a.aboard?.(null);
        a.place(v.x, v.y, v.z, v.yaw);
        const names = ['foot', 'air', 'swim', 'dive', 'climb', 'sit', 'down'];
        flat.y = v.y;
        a.pose({ mode: names[s.mode] ?? 'foot', ...(v.craft ? { vx: 0, vy: 0, vz: 0, ground: () => flat } : { vx: s.vE, vy: s.vy, vz: -s.vN }), ...doing, ...(!s.mode && posing(o)) }, dt); // prettier-ignore
      }
      levels.bodies++;
      continue;
    }
    const old = !b && bodies.find((q) => q.who === o);
    if (old) strip(old);
    if (v.d > 400) {
      const f = v.d < 1200 && figureOf(o);
      if (f) afar.call(f); // so that it is there when they come nearer
      continue;
    }
    if (drives || o.host) {
      const hip = drives ? (seatsOf(v.id)[0] ?? [0, 0.8, 0]) : v.seat,
        q = at((drives ? v : (host.view ?? host)).matrix, [hip[0] + 0.04, hip[1] - 0.54, hip[2]]); // prettier-ignore
      crowd(P, o, q.x, q.y, q.z, v.yaw, dt, true);
    } else
      crowd(
        P,
        o,
        v.x,
        v.y,
        v.z,
        v.yaw,
        dt,
        s.mode === MODE.sit || (!!s.on && !!(s.bits & BIT.sits)),
        s.mode === MODE.swim ? 1 : s.mode === MODE.dive ? 2 : 0,
      );
  }
  list.length = n;
  levels.afar = afar.end(keen ? afar.STEPS.fine : afar.STEPS.plain);
}
// what js/traffic.js draws for us and gives light and shadow, see strays there
const list = [];
function stray(show, eye) {
  for (const { o, flags, own } of list) {
    const v = o.view,
      s = o.s,
      id = v.id;
    if (!v.on || !id) continue;
    show(modelOf(id), (v.x - eye.x) ** 2 + (v.y - eye.y) ** 2 + (v.z - eye.z) ** 2, v.x, v.y, v.z, PI / 2 - v.yaw, v.col, (as(id)[1] === 5 ? 5 : o.look.variant) + 8 * o.look.tone, s.pitch, s.roll, -v.turn % (2 * PI), flags + min(0.998, o.look.seed), 40, own); // prettier-ignore
  }
}
// The cars of js/traffic.js, which only I see, and the others: drivers stop for whoever walks, and what is in the way all the same fades
const walkers = [], // in the list of those the drivers stop for
  boxes = [],
  half = (v) => {
    const s = MODELS[v.m ?? v.k]?.size;
    return s ? [s[0] / 2, s[1] / 2] : [2.2, 0.9];
  };
export function traffic(dt) {
  const sim = ctx?.Tr?.sim;
  if (!sim?.cars || !sim.guests) return;
  const e = E.camera.position;
  for (const w of walkers.splice(0)) {
    const i = sim.guests.indexOf(w);
    if (i >= 0) sim.guests.splice(i, 1);
  }
  boxes.length = 0;
  for (const o of LIST) {
    const v = o.view;
    // in a vehicle of somebody else, a train or the air there is nothing to part
    if (!v?.on || o.host || o.s.on || v.craft || hypot(v.x - e.x, v.z - e.z) > 150) continue;
    const [hl, hw] = v.id ? halfOf(v.id) : [0.3, 0.3];
    boxes.push({ x: v.x, y: -v.z, h: v.y, an: PI / 2 - v.yaw, hl, hw, vx: o.s.vE, vy: o.s.vN });
    if (!v.id && walkers.length < 16) walkers.push({ x: v.x, y: -v.z, h: v.y, r: 0.45 });
  }
  sim.guests.push(...walkers);
  for (const v of part(sim.cars, boxes, { x: e.x, y: -e.z }, half, dt)) sim.leave?.(v);
}
/** What moves about, as boxes for those who drive or walk: { x, z, y0, y1, yaw, hl, hw, v, id }. yaw as solid.moving() has it: x along the box */
export function solids(x, z, r, out = [], walking = false) {
  for (const o of LIST) {
    const v = o.view;
    if (!v?.on || !v.id || o.ghost || abs(v.x - x) > r + 8 || abs(v.z - z) > r + 8) continue;
    const speed = hypot(o.s.vE, o.s.vN);
    // whoever walks can lean on a vehicle that stands, but nobody is run over by another player
    if (walking && speed > 1.5) continue;
    const [hl, hw, h] = halfOf(v.id);
    const m = kinds.specs[v.id]?.mass ?? 1200;
    // the way it really goes, for after a knock that is not the way it points
    const vx = walking ? 0 : o.s.vE + (o.answer?.vx ?? 0),
      vz = walking ? 0 : -o.s.vN + (o.answer?.vz ?? 0);
    if (!walking && passes?.(o)) continue;
    out.push({ vx, vz, x: v.x, z: v.z, y0: v.y, y1: v.y + h, yaw: PI / 2 - v.yaw, hl, hw, v: walking ? 0 : speed, id: 'player' + o.tag, player: o.tag, m, hit: (q) => push?.(o, q.jx / m, q.jz / m) }); // prettier-ignore
  }
  return out;
}
export const nearest = () => LIST;
/** does one of them sit there, in a train or boat? x, y, z: the hips */
export function taken(x, y, z, below = Infinity) {
  for (const o of LIST) {
    const v = o.view;
    if (v?.on && o.tag < below && o.s.on && o.s.bits & BIT.sits && hypot(v.x - x, v.y + 0.52 - y, v.z - z) < 0.42) return true;
  }
  return false;
}
export const eyes = { on: null }; // a picture together: { look: [x, y, z] of the camera, who: Set of those in it, act: the gesture all make or null, since }
let push = null, // told when I run into one
  passes = null; // is it one that has just knocked me?
export function init(c) {
  ctx = c;
  push = c.push;
  passes = c.passes;
  c.Tr?.strays?.push(stray);
}
export function shift(dx, dz) {
  for (const o of LIST) if (o.view) ((o.view.x += dx), (o.view.z += dz));
}
export function clear() {
  LIST.length = 0;
  traffic(9); // whatever had faded is there again
  for (const c of cars) if (c.who) ((c.who = null), c.it.show(false));
  for (const b of bodies) if (b.who) strip(b);
  list.length = 0;
  afar.begin();
  afar.end(afar.STEPS.plain);
}
export { O, WET, LOOK_MAX };
