// The other players as one sees them. The nearest few are built as finely as oneself: the body of js/play/hero/, the vehicles of js/play/garage/.
// Everybody else travels with the crowd that is drawn anyway: people as passers-by (js/mod/people.js), vehicles as traffic (js/traffic.js, with
// their shadows and lamps); only for boats and bicycles there are small models here. Nothing of this costs a thing while nobody is near.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { O, toScene } from '../../land/frame.js';
import { Build, M } from '../../build.js';
import { COMMON } from '../../glsl.js';
import { LM_FS } from '../../lmshade.js';
import { PLAIN_VS } from '../../traffic/river.js';
import { inst, emit, flush } from '../../traffic/fleet.js';
import * as solid from '../solid.js';
import { MODE, BIT, LOOK_MAX } from './wire.js';
import { ACTS } from './words.js';
import { kinds, FLYING, NONE, WET } from './me.js';
const { PI, sin, cos, abs, min, max, hypot, atan, exp } = Math,
  FAR = 1200, // metres up to which a vehicle is drawn; people as far as the crowd is
  FINE = 55, // up to here some are built in full
  BODY = 32;
// ---- what they drive, as traffic knows it: [model, variant, driver's hips, passengers' hips] ----
const SIT = { car: [[0.05, 0.62, 0.36], [0.05, 0.62, -0.36], [-0.85, 0.62, -0.36], [-0.85, 0.62, 0.36]], bike: [[-0.26, 0.82, 0], [-0.62, 0.88, 0]] }; // prettier-ignore
const AS = {
  tuktuk: ['tuk', 0, [[0.22, 0.83, 0], [-0.78, 0.8, -0.3], [-0.78, 0.8, 0.3]]],
  scooter: ['scoot', 0, SIT.bike], motorbike: ['moto', 0, SIT.bike],
  sedan: ['sedan', 0, SIT.car], taxi: ['taxi', 1, SIT.car], sports: ['hatch', 0, SIT.car], offroad: ['suv', 0, SIT.car],
  pickup: ['pickup', 0, [...SIT.car.slice(0, 2), [-1.2, 1.0, -0.5], [-1.2, 1.0, 0.5], [-2, 1.0, -0.5], [-2, 1.0, 0.5]]],
  songthaew: ['pickup', 2, [...SIT.car.slice(0, 2), [-1.2, 1.0, -0.55], [-1.2, 1.0, 0.55], [-1.8, 1.0, -0.55], [-1.8, 1.0, 0.55]]],
  van: ['van', 0, SIT.car], bus: ['bus', 0, [[4.9, 1.6, 0.7], [2, 1.6, -0.8], [2, 1.6, 0.8]]], lorry: ['truck', 1, [[2.9, 1.7, 0.5], [2.9, 1.7, -0.5]]],
  flying: ['tuk', 0, [[0.22, 0.83, 0], [-0.78, 0.8, -0.3], [-0.78, 0.8, 0.3]]],
  bicycle: [null, 0, [[-0.2, 0.95, 0], [-0.6, 0.85, 0]]], samlor: [null, 0, [[0.35, 0.98, 0], [-0.75, 0.8, -0.2], [-0.75, 0.8, 0.2]]],
  longtail: [null, 0, [[-6.8, 0.75, 0], [-1, 0.55, -0.4], [-1, 0.55, 0.4], [1, 0.55, -0.4], [1, 0.55, 0.4]]],
  speedboat: [null, 0, [[-0.2, 0.95, 0.4], [-0.2, 0.95, -0.4], [-1.6, 0.8, -0.5], [-1.6, 0.8, 0.5]]], jetski: [null, 0, [[-0.35, 0.95, 0], [-0.85, 0.95, 0]]],
}; // prettier-ignore
const HALF = { bus: [6, 1.25, 3.1], lorry: [3.7, 1.15, 3.1], longtail: [8.5, 1, 1.6], speedboat: [3.2, 1.1, 1.6], jetski: [1.5, 0.55, 1.1], bicycle: [0.9, 0.3, 1.1], samlor: [1.3, 0.5, 1.5], scooter: [0.95, 0.35, 1.5], motorbike: [1, 0.35, 1.5], tuktuk: [1.55, 0.73, 1.95] }; // prettier-ignore
export const idOf = (k) => (k === FLYING ? 'flying' : k === NONE ? null : (kinds.list[k] ?? 'sedan'));
export const seatsOf = (id) => {
  const s = kinds.specs[id === 'flying' ? 'tuktuk' : id]?.seats;
  return s ? s.map((q) => q.hip) : (AS[id]?.[2] ?? SIT.car);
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

// ---- small models for what the traffic does not have ----
let small = null;
function models() {
  if (small) return;
  small = {};
  const wheel = (b, x, r) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI,
        c = ((i + 1) / 12) * 2 * PI;
      b.rod([x + cos(a) * r, r + sin(a) * r, 0], [x + cos(c) * r, r + sin(c) * r, 0], 0.018, 0.018, 4);
    }
  };
  const hull = (b, S) => {
    // stations from the bow: [x, half width, keel, gunwale]
    for (let i = 0; i < S.length - 1; i++)
      for (const s of [1, -1]) {
        const [x0, w0, k0, g0] = S[i],
          [x1, w1, k1, g1] = S[i + 1],
          a = [b.P(x0, g0, s * w0), b.P(x1, g1, s * w1), b.P(x1, k1 * 0.4, s * w1 * 0.8), b.P(x0, k0 * 0.4, s * w0 * 0.8)],
          c = [a[3], a[2], b.P(x1, -k1, 0), b.P(x0, -k0, 0)];
        for (const q of [a, c]) s > 0 ? b.quad(q[0], q[3], q[2], q[1]) : b.quad(...q);
      }
  };
  const draw = {
    bicycle(b) {
      b.ink(0x181818);
      wheel(b, 0.52, 0.33);
      wheel(b, -0.52, 0.33);
      b.ink(0xffffff, M.metal);
      for (const [p, q] of [[[-0.52, 0.33, 0], [-0.1, 0.3, 0]], [[-0.1, 0.3, 0], [-0.25, 0.82, 0]], [[-0.25, 0.75, 0], [0.36, 0.8, 0]], [[-0.1, 0.3, 0], [0.38, 0.72, 0]], [[-0.52, 0.33, 0], [-0.24, 0.75, 0]], [[0.35, 0.95, 0], [0.52, 0.33, 0]]]) b.rod(p, q, 0.018, 0.018, 5); // prettier-ignore
      b.ink(0x202020).rod([0.34, 0.98, -0.28], [0.34, 0.98, 0.28], 0.014, 0.014, 5).box(-0.27, 0.84, 0, 0.26, 0.06, 0.16);
    },
    samlor(b) {
      b.push().move(0.55, 0, 0);
      draw.bicycle(b);
      b.pop().ink(0xffffff, M.metal).box(-0.75, 0.42, 0, 0.75, 0.3, 0.95).box(-1.12, 0.7, 0, 0.08, 0.5, 0.95);
      b.ink(0x20242a).box(-0.8, 1.72, 0, 0.95, 0.05, 1.0);
      for (const s of [1, -1]) b.rod([-1.15, 0.7, s * 0.45], [-0.85, 1.75, s * 0.45], 0.012, 0.012, 4);
      b.push().move(-0.2, 0, 0.52).ink(0x181818);
      wheel(b, -0.52, 0.33);
      b.move(0, 0, -1.04);
      wheel(b, -0.52, 0.33);
      b.pop();
    },
    longtail(b) {
      b.ink(0x7a4326);
      hull(b, [[8.6, 0.05, -0.8, 1.9], [7, 0.35, -0.1, 1.1], [4.5, 0.8, 0.2, 0.78], [0, 0.95, 0.25, 0.66], [-5, 0.9, 0.22, 0.7], [-7.8, 0.62, 0.1, 0.86]]); // prettier-ignore
      b.ink(0x8a5a34).box(-1, 0.22, 0, 11, 0.06, 1.5);
      for (let x = -5; x <= 3; x += 1.4) b.box(x, 0.42, 0, 0.3, 0.05, 1.6);
      b.ink(0xffffff, M.metal).box(-1, 2, 0, 7, 0.06, 1.9);
      b.ink(0xc8c4b8);
      for (const x of [-4.3, -1, 2.3]) for (const s of [1, -1]) b.rod([x, 0.6, s * 0.86], [x, 2, s * 0.86], 0.02, 0.02, 4);
      b.ink(0x4a4e52, M.metal).box(-7.7, 0.95, 0, 0.8, 0.5, 0.45).rod([-8, 0.9, 0], [-11.5, -0.2, 0], 0.03, 0.03, 5);
      b.ink(0xe0447c).rod([8.2, 1.2, 0], [8.5, 1.8, 0], 0.14, 0.12, 6).ink(0xf0b414).rod([8, 1.1, 0], [8.2, 1.25, 0], 0.16, 0.14, 6); // prettier-ignore
    },
    speedboat(b) {
      b.ink(0xf2f2ee, M.metal);
      hull(b, [[3.3, 0.04, 0, 0.95], [2.2, 0.75, 0.25, 0.9], [0.5, 1.1, 0.35, 0.82], [-2.8, 1.05, 0.35, 0.78], [-2.85, 0.02, 0.3, 0.6]]); // prettier-ignore
      b.ink(0xffffff, M.metal).box(1.5, 0.82, 0, 1.9, 0.08, 1.3).box(0.45, 0.8, 0, 0.5, 0.35, 1.5);
      b.ink(0xb8a888).box(-1, 0.35, 0, 3.4, 0.05, 1.9).box(-0.35, 0.5, 0.4, 0.4, 0.35, 0.45).box(-0.35, 0.5, -0.4, 0.4, 0.35, 0.45).box(-1.8, 0.5, 0, 0.5, 0.3, 1.7); // prettier-ignore
      b.ink(0x20262c, M.glass).box(0.75, 1.15, 0, 0.06, 0.4, 1.5).ink(0x24282c, M.metal).box(-2.95, 0.6, 0, 0.4, 0.8, 0.4);
    },
    jetski(b) {
      b.ink(0xffffff, M.metal);
      hull(b, [
        [1.5, 0.05, 0, 0.55],
        [0.8, 0.42, 0.2, 0.5],
        [-1.3, 0.5, 0.22, 0.42],
        [-1.35, 0.02, 0.2, 0.3],
      ]);
      b.box(0.5, 0.45, 0, 0.9, 0.3, 0.5, 0.6).ink(0x20262c).box(-0.5, 0.45, 0, 1.3, 0.4, 0.36, 0.8).rod([0.25, 0.98, -0.34], [0.25, 0.98, 0.34], 0.02, 0.02, 5); // prettier-ignore
    },
  };
  for (const k in draw)
    later(() => {
      const b = new Build();
      b.at(0, 0, 0);
      draw[k](b);
      const m = inst(b.geo(), 24, E.mat(PLAIN_VS, COMMON + LM_FS, {}, { side: 2 }));
      m.m.name = 'players ' + k;
      small[k] = m;
    });
}

// ---- bodies and vehicles in full ----
let ctx = null,
  garage = null;
const bodies = [], // { a: from hero.extra(), who: Other or null, look }
  cars = []; // { it: from garage.make(), id, who }
export const levels = { bodies: 0, cars: 0, crowd: 0, traffic: 0 }; // for the tests: how many are drawn in which way
const hero = () => ctx?.play.hero;
function dressed(b, o) {
  const look = o.look.look,
    key = look.join();
  if (b.look === key) return;
  b.look = key;
  const H = hero();
  let w = null;
  try {
    if (look[0] === 1) w = H.unpack(look.slice(1));
  } catch {
    // from another version
  }
  b.a.look(w ?? H.random((o.tag % 9973) / 9973));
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
  return b.a;
}
const strip = (b) => ((b.who = null), b.a.show?.(false));
function car(o, id) {
  let c = cars.find((q) => q.who === o);
  if (c && c.id !== id) ((c.who = null), c.it.show(false), (c = null));
  if (!c) {
    c = cars.find((q) => !q.who && q.id === id);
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
        const it = garage.make(id, { seed: (o.tag % 997) / 997, colour: linear(o.look.colour) });
        // it goes its own way, not that of the camera: the antialiasing forgets it as it does the traffic
        for (const k in it.meshes) if (it.meshes[k]) it.meshes[k].material.fragmentShader = it.meshes[k].material.fragmentShader.replace('gl_FragColor.a=.96;', 'gl_FragColor.a=.98;'); // prettier-ignore
        it.show(false);
        cars.push({ it, id, who: null, colour: -1 });
      });
      return null;
    }
    c.who = o;
  }
  if (c.colour !== o.look.colour) c.it.paint?.(linear((c.colour = o.look.colour)));
  return c.it;
}

// ---- one picture ----
const ACT4 = { phone: 1, photo: 1, wai: 6, eat: 10, drink: 11, point: 9, wave: 9, cheer: 9 }, // what the arms of a passer-by can do instead
  POSE = { sitfloor: 3, dance: 4, stretch: 5, cheer: 4 },
  outfits = new Map();
// a passer-by of the crowd in the place of a player; never a monk and never a child
function crowd(P, o, x, y, z, yaw, dt, sitting) {
  const s = o.s,
    v = o.view,
    act = ACTS[s.act] || '',
    arms = ACT4[act] ?? 0,
    seed = 0.05 + ((o.tag % 9973) / 9973) * 0.9,
    key = (o.tag % 9973) * 64 + arms;
  let w = outfits.get(key);
  if (!w) {
    if (outfits.size > 300) outfits.clear();
    outfits.set(key, (w = P.outfitOf(seed, 'bench', arms)));
  }
  const speed = sitting ? 0 : hypot(s.vE, s.vN);
  v.step = ((v.step ?? 0) + (speed * dt) / P.strideOf(max(speed, 0.6), seed, w)) % 1000;
  P.lead(x, y, z, PI / 2 - yaw, min(1, speed / 1.2), v.step, max(speed, 0.6), 0, seed, w, sitting ? 7 : speed > 2.4 ? 1 : speed < 0.3 ? (POSE[act] ?? 0) : 0); // prettier-ignore
  levels.crowd++;
}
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
    if (s.on) {
      const c = carrier?.(s.on.id);
      if (!c) continue;
      const p = at(c, [s.on.x, s.on.y, s.on.z]);
      [x, y, z] = [p.x, p.y, p.z];
      yaw = Math.atan2(c.elements[0], -c.elements[2]) + s.on.yaw;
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
export function draw(others, dt, { riding, mine, people, Tr }) {
  for (const k in levels) levels[k] = 0;
  const parked = Tr?.parked,
    P = people?.lead ? people : null,
    keen = E.Q.near >= 2000;
  let n = 0;
  LIST.sort((a, b) => (a === riding ? -1 : b === riding ? 1 : (a.view.d ?? 1e9) - (b.view.d ?? 1e9)));
  // who is built in full this time; whoever is, stays it a little longer, so that nobody flickers between two pictures
  let left = keen ? 2 : riding ? 1 : 0,
    bod = keen ? 4 : 2;
  for (const c of cars) if (c.who && (!c.who.view?.on || !others.has(c.who.tag) || c.who.view.d > FINE * 1.3)) ((c.who = null), c.it.show(false)); // prettier-ignore
  for (const b of bodies) if (b.who && (!b.who.view?.on || !others.has(b.who.tag) || b.who.view.d > BODY * 1.3)) strip(b);
  const list = parked ? (parked.get('players') ?? (parked.set('players', []), parked.get('players'))) : [];
  if (small) for (const k in small) small[k].n = 0;
  for (const o of LIST) {
    const v = o.view,
      s = o.s;
    if (!v.on) continue;
    const wants = v.d < BODY || (o === riding && v.d < 90);
    let fine = null;
    if (v.id && v.d < FAR) {
      const id = v.id,
        full = id !== 'flying' && left > 0 && (v.d < FINE || o === riding);
      if (full && (fine = car(o, id))) left--;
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
      const [model, variant] = AS[id] ?? AS.sedan;
      if (model && Tr) {
        const p = (list[n] ??= {});
        n++;
        // driven: sixteen less, see traffic.js
        Object.assign(p, { x: v.x, y: v.y, z: v.z, a: PI / 2 - v.yaw, m: model, k: 'player', col: v.colour === o.look.colour ? v.col : (v.col = linear((v.colour = o.look.colour))), vr: variant, tone: 0, sd: (o.tag % 97) / 97, fl: f - 16, pitch: s.pitch, roll: s.roll, spin: -v.turn % (2 * PI), v: hypot(s.vE, s.vN), own: !!fine }); // prettier-ignore
        levels.traffic += fine ? 0 : 1;
      } else if (!fine) {
        models();
        const k = small[id];
        if (k) emit(k, v.x, v.y, v.z, PI / 2 - v.yaw, linear(o.look.colour), 0, s.pitch, s.roll, 0, 0);
      }
    }
    // the person, unless the traffic's own driver sits there already
    const drives = !!v.id,
      there = drives && !fine && !!AS[v.id]?.[0];
    if (there) {
      const b = bodies.find((q) => q.who === o);
      if (b) strip(b);
      continue;
    }
    const host = o.host === 'me' ? mine : o.host,
      a = wants && bod > 0 && hero()?.extra ? body(o) : null;
    if (a) {
      bod--;
      a.show?.(true);
      if (drives) a.sit(ride(o, v.id, v.matrix), dt, 0);
      else if (o.host) a.sit(o.host === 'me' ? ctx.play.ride : ride(host, host.view.id, host.view.matrix), dt, o.seat);
      else {
        a.place(v.x, v.y, v.z, v.yaw);
        const act = ACTS[s.act] || undefined,
          names = ['foot', 'air', 'swim', 'dive', 'climb', 'sit', 'down'];
        a.pose({ mode: names[s.mode] ?? 'foot', vx: s.vE, vy: s.vy, vz: -s.vN, act, t: act ? s.age : undefined }, dt);
      }
      levels.bodies++;
      continue;
    }
    const b = bodies.find((q) => q.who === o);
    if (b) strip(b);
    if (!P || v.d > 400) continue;
    if (drives || o.host) {
      const hip = drives ? (seatsOf(v.id)[0] ?? [0, 0.8, 0]) : v.seat,
        q = at((drives ? v : (host.view ?? host)).matrix, [hip[0] + 0.04, hip[1] - 0.54, hip[2]]); // prettier-ignore
      crowd(P, o, q.x, q.y, q.z, v.yaw, dt, true);
    } else crowd(P, o, v.x, v.y - (s.mode === MODE.swim || s.mode === MODE.dive ? 0.2 : 0), v.z, v.yaw, dt, s.mode === MODE.sit);
  }
  list.length = n;
  if (small) for (const k in small) flush(small[k]);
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
    out.push({ x: v.x, z: v.z, y0: v.y, y1: v.y + h, yaw: PI / 2 - v.yaw, hl, hw, v: walking ? 0 : speed, id: 'player' + o.tag, player: o.tag }); // prettier-ignore
  }
  return out;
}
export const nearest = () => LIST;
export function init(c) {
  ctx = c;
}
export function shift(dx, dz) {
  for (const o of LIST) if (o.view) ((o.view.x += dx), (o.view.z += dz));
}
export function clear() {
  LIST.length = 0;
  for (const c of cars) if (c.who) ((c.who = null), c.it.show(false));
  for (const b of bodies) if (b.who) strip(b);
  ctx?.Tr?.parked?.get('players')?.splice(0);
  if (small) for (const k in small) ((small[k].n = 0), flush(small[k]));
}
export { O, WET, LOOK_MAX };
