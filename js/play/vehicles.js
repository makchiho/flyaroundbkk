// Everything that stands about and can be taken: cars parked in the streets, cars in the traffic that have stopped, what players left behind,
// boats at the piers. What you drive yourself is js/play/drive.js; the numbers of each are in vehicles-specs.js.
//
//   play.vehicles.near(x, y, z, r)     null or { ride, door: [x, y, z], yaw, side, way: corners to go round, label, busy }: the nearest one that
//                                      would let you in
//   play.vehicles.hail(ride)           somebody comes to take it: a car of the traffic stops, its driver gets out and waits at the kerb
//   play.vehicles.solids(x, z, r, out) all of them as boxes { x, z, y0, y1, yaw, hl, hw, v, id, ride }, for walking and bumping into
//   play.vehicles.list, bring(id)      the garage: puts one beside you, or under you when you drive
//   leave({...}), take(ride), shove    for drive.js
//
// A vehicle standing about (a "stand") keeps the look the traffic gave it: { id, k: its model there, x, y, z, a, pitch, roll,
// look: { colour, variant, tone, seed } }. It is drawn by js/traffic.js with the rest, see strays there.
import { SPECS, LIST } from './vehicles-specs.js';
import { MODELS, modelOf } from '../traffic/models.js';
import { paintOf } from './garage/index.js';
import { play } from './index.js';
import { bank } from './bank.js';
import * as solid from './solid.js';
import { among } from './lanes.js';
import { each } from '../traffic/about.js';
import { hooks } from '../hooks.js';
import { toCountry, toScene } from '../land/frame.js';
import { CITY } from '../city.js';
import { KEEP } from '../place.js';
import { dice } from './online/clock.js';
import { swell, sky, tick } from './wheels-waves.js';
import { now as weather } from '../mod/weather.js';
import { view } from './camera.js';
import { veil } from './between.js';
import { knock, slide, home, pick, lies } from './shunt.js';
const { abs, hypot, min, max, sin, cos, atan2, asin, sign, PI } = Math,
  TAU = 2 * PI,
  wrap = (a) => a - TAU * Math.round(a / TAU);
// my name of each model of the traffic, and the other way round
const NAMES = { taxi: 'taxi', sedan: 'sedan', hatch: 'hatch', suv: 'suv', pickup: 'pickup', van: 'van', bus: 'bus', truck: 'lorry', tuk: 'tuktuk', moto: 'moped', scoot: 'scooter', peddler: 'samlor', farmtruck: 'etan' }, // prettier-ignore
  MODEL = {
    tuktuk: 'tuk',
    scooter: 'scoot',
    moped: 'moto',
    motorbike: 'roadster',
    songthaew: 'pickup',
    lorry: 'truck',
    etan: 'farmtruck',
  }, // the rest are called the same
  SIX = { bus: 2, lorry: 1, soundtruck: 1, songthaew: 2, taxi: 1 }; // the variant that a new one has
export { paintOf };
export const modelFor = (id) => MODEL[id] || id;
export const nameOf = (m, variant) =>
  m === 'pickup' && variant === 2 ? 'songthaew' : NAMES[m] || (SPECS[m] && m !== 'etan' ? m : null);
const PLAIN = { en: 'Saloon', th: 'รถเก๋ง' }; // the taxis' body without the sign
/** One gets on it, not in: a saddle, no floor */
export const astride = (id) => !!SPECS[id]?.two || id === 'jetski' || id === 'samlor';
export const labelOf = (id, look) => (id === 'taxi' && look.variant !== 1 ? PLAIN : SPECS[id].label);
let Tr = null,
  crowd = null; // js/mod/people.js draws the drivers who have got out

export const stands = [];
const MOST = 40;
/** Puts one somewhere. o = { id, x, z, y?, a (heading from east towards north), look?, pitch?, roll? } */
export function leave(o) {
  const S = SPECS[o.id] ?? { id: null, size: MODELS[o.k].size, mass: 260, door: [0, 1], cg: [0, 0.5, 0] }, // (a street kitchen: nobody gets in)
    seed = o.look?.seed ?? Math.random(),
    look = {
      variant: SIX[o.id] || 0,
      tone: o.id === 'taxi' ? 1 : 0,
      seed,
      colour: o.look?.colour ?? paintOf(o.id, seed * 97),
      ...o.look,
    },
    s = {
      pitch: 0,
      roll: 0,
      vx: 0,
      vz: 0,
      va: 0,
      dents: null,
      dirt: 0,
      down: 0,
      ...o,
      look,
      k: o.k ?? modelFor(o.id),
      S,
      since: 0,
    };
  if (s.y === undefined) s.y = S.water ? (solid.wet(s.x, s.z) ?? 0) : solid.ground(s.x, s.z, (play.me.y ?? 0) + 1).y;
  stands.push(s);
  // the oldest one far away goes, but never one of the last three that the player drove
  if (stands.length > MOST) {
    const mine = stands.filter((q) => q.drove).sort((a, b) => b.drove - a.drove).slice(0, 3), // prettier-ignore
      i = stands.findIndex((q) => q !== s && !q.driven && !mine.includes(q) && hypot(q.x - play.me.x, q.z - play.me.z) > 400);
    if (i >= 0) stands.splice(i, 1);
  }
  return s;
}
const gone = (s) => {
  const i = stands.indexOf(s);
  if (i >= 0) stands.splice(i, 1);
};

// ---- what is near ----
let stood = [], // parked by js/traffic.js close to the player: { v, list }
  at = null,
  since = 99;
function parked(x, z) {
  if (at && hypot(at[0] - x, at[1] - z) < 8 && ++since < 60) return stood;
  stood = [];
  for (const list of Tr.parked.values()) {
    const a = list[0];
    if (!a || abs(a.x - x) > 1900 || abs(a.z - z) > 1900) continue; // another cell
    for (const v of list) if (abs(v.x - x) < 60 && abs(v.z - z) < 60) stood.push({ v, list });
  }
  at = [x, z];
  since = 0;
  return stood;
}
hooks.shift.push((dx, dz) => {
  at = null;
  for (const o of [...stands, ...folk]) ((o.x += dx), (o.z += dz));
  for (const f of folk) for (const p of f.path) ((p[0] += dx), (p[1] += dz));
});
const box = (id, k, x, y, z, yaw, v, ride) => {
  const [L, W, H] = SPECS[ride.id]?.size || MODELS[k].size;
  return { x, z, y0: y - (SPECS[ride.id]?.water ? 0.6 : 0), y1: y + H, yaw, hl: L / 2, hw: W / 2, v, id, ride };
};
const modelIn = (v) => (v.m ??= modelOf(v.k, v.vr, v.tone, v.sd)),
  // the two on the bench of a tuk-tuk (variant 1) get off when you take it
  lookOf = (v) => ({ colour: v.col, variant: v.k === 'tuk' ? 0 : v.vr, tone: v.tone, seed: v.sd });
// everything within r of a place, as boxes; what you sit in yourself is left out
export function solids(x, z, r, out = []) {
  if (!Tr) return out;
  for (const { v, list } of parked(x, z)) {
    if (abs(v.x - x) > r + 6 || abs(v.z - z) > r + 6 || v.taken) continue;
    out.push(box(v, modelIn(v), v.x, v.y || 0, v.z, v.a, 0, { from: 'parked', v, list, id: nameOf(modelIn(v), v.vr) }));
  }
  each(x, z, r + 8, (v) => {
    if (v.rx === undefined || v.an === undefined || v.fade > 0.5) return;
    out.push(box(v, modelIn(v), (v.x + v.rx) / 2, (v.h + v.rh) / 2, -(v.y + v.ry) / 2, v.an, v.v, { from: 'traffic', v, id: nameOf(modelIn(v), v.vr) })); // prettier-ignore
  }, Tr.sim); // prettier-ignore
  for (const s of stands)
    if (!s.driven && abs(s.x - x) < r + 8 && abs(s.z - z) < r + 8) {
      const b = box(s, s.k, s.x, s.y, s.z, s.a, s.homing ? s.go || 0 : s.vx * cos(s.a) - s.vz * sin(s.a), {
        from: 'stand',
        v: s,
        id: s.id,
      });
      if (s.down) b.y1 = s.y + 0.55; // it lies
      out.push(b);
    }
  return out;
}
// where one stands to get into it: beside the driver's place, on whichever side is free and nearer to x, z
const D = [0, 0, 0];
export function doorOf(b, S, x, z) {
  const [u, w] = S.door,
    c = cos(b.yaw),
    s = sin(b.yaw),
    place = (side) => [b.x + c * u + s * w * side, b.z - s * u + c * w * side],
    // a car is entered on the driver's side when that is possible at all
    likes = (side) => {
      const [px, pz] = place(side),
        o = solid.push(px, pz, 0.24, b.y0 + 0.4, 1.1, D, b.id),
        bias = S.wheels?.length > 3 && side < 0 ? 2.2 : 0;
      return hypot(px - x, pz - z) + bias + hypot(o[0], o[1]) * 12;
    },
    side = likes(1) <= likes(-1) ? 1 : -1,
    [px, pz] = place(side);
  return { door: [px, b.y0, pz], side, yaw: atan2(-s * side, -c * side) };
}
// the way there on foot, round its corners: [[x, z], ...] without the door itself
function roundTo(b, x, z, px, pz) {
  const c = cos(b.yaw),
    s = sin(b.yaw),
    L = b.hl + 0.55,
    W = b.hw + 0.5,
    inn = (X, Z) => [(X - b.x) * c - (Z - b.z) * s, (X - b.x) * s + (Z - b.z) * c],
    from = inn(x, z),
    to = inn(px, pz),
    // does the straight line meet the vehicle?
    meets = ([u0, w0], [u1, w1]) => {
      for (let k = 0.05; k < 1; k += 0.1)
        if (abs(u0 + (u1 - u0) * k) < b.hl + 0.25 && abs(w0 + (w1 - w0) * k) < b.hw + 0.22) return true;
      return false;
    },
    corner = (i) => [i & 1 ? L : -L, i & 2 ? W : -W],
    ways = [[], [0], [1], [2], [3], [0, 2], [2, 0], [1, 3], [3, 1]].map((w) => w.map(corner));
  let best = [],
    short = 1e9;
  for (const w of ways) {
    const all = [from, ...w, to];
    let d = 0;
    for (let i = 1; i < all.length && d < 1e9; i++)
      d += meets(all[i - 1], all[i]) ? 1e9 : hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
    if (d < short) ((short = d), (best = w));
  }
  return best.map(([u, w]) => [b.x + c * u + s * w, b.z - s * u + c * w]);
}
export function near(x, y, z, r = 4) {
  let best = null,
    far = r;
  for (const b of solids(x, z, r + 2)) {
    const { ride } = b;
    // only what stands or nearly stands, not whoever drives by
    if (!ride.id || ride.v?.led || abs(b.v) > 0.5 || y < b.y0 - 2 || y > b.y1 + 1) continue;
    const dx = x - b.x,
      dz = z - b.z,
      u = max(0, abs(dx * cos(b.yaw) - dz * sin(b.yaw)) - b.hl),
      w = max(0, abs(dx * sin(b.yaw) + dz * cos(b.yaw)) - b.hw),
      d = hypot(u, w);
    // your own goes before those of strangers; and your boat lies beyond the railing of a quay
    const mine = ride.from === 'stand' && ride.v.mine;
    if (d >= r + (mine && SPECS[ride.id]?.water ? 1.5 : 0)) continue;
    const first = d - (mine ? r + 1.5 : 0);
    if (first < far) ((far = first), (best = b));
  }
  if (!best) return null;
  const { ride } = best,
    S = SPECS[ride.id];
  const d = doorOf(best, S, x, z);
  return { ride, ...d, way: roundTo(best, x, z, d.door[0], d.door[2]), label: labelOf(ride.id, ride.from === 'stand' ? ride.v.look : { variant: ride.v.vr }), astride: astride(ride.id), busy: false }; // prettier-ignore
}

/** Is what near() has offered still where its door was? Else it has driven on */
export function still({ ride, door: [x, , z] }) {
  const { v } = ride,
    [px, pz] = ride.from === 'traffic' ? [(v.x + v.rx) / 2, -(v.y + v.ry) / 2] : [v.x, v.z];
  return (
    !v.driven &&
    (ride.from === 'traffic' ? Tr.sim.cars.has(v) : ride.from !== 'stand' || stands.includes(v)) &&
    hypot(px - x, pz - z) < SPECS[ride.id].size[0] / 2 + 2
  );
}
// ---- taking one ----
/** Makes a stand of it, whatever it was: from now on it belongs to nobody but the player. */
export function take(ride) {
  if (ride.from === 'stand') return ride.v;
  const { v, id } = ride;
  let s;
  if (ride.from === 'parked') {
    const i = ride.list.indexOf(v);
    if (i >= 0) ride.list.splice(i, 1);
    v.taken = true;
    at = null;
    s = leave({
      id,
      k: id ? undefined : modelIn(v),
      x: v.x,
      z: v.z,
      y: v.y || 0,
      a: v.a,
      roll: SPECS[id]?.two ? 0.12 : 0,
      look: lookOf(v),
    });
  } else {
    const h = (v.h + v.rh) / 2;
    s = leave({ id, k: id ? undefined : modelIn(v), x: (v.x + v.rx) / 2, z: -(v.y + v.ry) / 2, y: h + 0.04, a: v.an, pitch: Math.atan((v.h - v.rh) / v.wb), look: lookOf(v) }); // prettier-ignore
    s.car = v; // it can go on as if nothing had happened
    s.lights = true;
    Tr.sim.leave(v);
  }
  ride.from = 'stand';
  ride.v = s;
  return s;
}
export function hail(ride) {
  const was = ride.from,
    s = take(ride);
  s.asked = 14; // seconds that the driver waits for you to get in
  if (was === 'traffic') out(s);
  play.tell('hail', s);
  return s;
}
// ---- the driver of a car you took: gets out, goes to the kerb and waits there ----
const folk = [];
function out(s) {
  const S = s.S,
    P = crowd;
  if (!P?.lead) return;
  const c = cos(s.a),
    n = sin(s.a),
    spot = (u, w) => [s.x + c * u + n * w, s.z - n * u + c * w],
    q = solid.street(s.x, s.z, 14),
    seed = s.look.seed;
  // the near kerb, a little ahead of the car
  let [kx, kz] = spot(S.size[0] / 2 + 1.5, -KEEP * 3);
  if (q) {
    const side = (s.x - q.x) * -q.dz + (s.z - q.z) * q.dx < 0 ? -1 : 1,
      go = q.dx * c - q.dz * n > 0 ? 1.5 : -1.5,
      w = side * (q.half + min(1, max(0.5, q.verge * 0.6)));
    kx = q.x - q.dz * w + q.dx * go;
    kz = q.z + q.dx * w + q.dz * go;
    // the edge of the map's line may lie in the other carriageway: on until the cars end
    for (let k = 0; k < 24 && among(kx, kz, s.y); k++) ((kx -= q.dz * side * 0.5), (kz += q.dx * side * 0.5));
  }
  const [dx, dz] = spot(...S.door),
    front = spot(S.size[0] / 2 + 0.7, S.door[1] * 0.8),
    across = spot(S.size[0] / 2 + 0.7, -S.door[1] * 0.8);
  folk.push({ s, seed, who: P.outfitOf(seed, 'walk'), idle: P.outfitOf(seed, 'stand'), x: dx, z: dz, y: s.y, a: s.a, v: 0, step: seed, path: S.two ? [[kx, kz]] : [front, across, [kx, kz]], wait: S.two ? 0.5 : 1, hurt: S.two && s.vx * s.vx + s.vz * s.vz > 4 ? { p: null, t: 0, down: false } : null }); // prettier-ignore
}
// Whoever was on a motorbike that is run into goes down with it: for so long one of the people in the street (js/th/folk), who can fall
function thrown(f, dt) {
  const h = f.hurt,
    all = play.folk;
  if (!h.p) {
    if (!all?.put) return void (f.hurt = null);
    const [E, N] = toCountry(f.x, f.z);
    h.p = all.put({ id: 'rider ' + f.seed, E, N, y: f.y, yaw: PI / 2 - f.a, row: f.who });
    h.push = [f.s.vx * 0.85, f.s.vz * 0.85];
  }
  const p = h.p.person;
  h.t += dt;
  if (p && !h.down) h.down = !!all.knock(p, h.push);
  // up again, or it never came to that
  if (h.down ? p?.fall && h.t < 14 : h.t < 0.4) return;
  if (h.down && p) ((f.x = p.x), (f.y = p.y), (f.z = p.z), (f.a = PI / 2 - p.yaw));
  h.p.remove();
  f.hurt = null;
}
function people(dt) {
  const P = crowd;
  for (let i = folk.length; i--;) {
    const f = folk[i],
      far = hypot(f.x - play.me.x, f.z - play.me.z);
    if (far > 160) {
      f.hurt?.p?.remove();
      folk.splice(i, 1);
      continue;
    }
    if (f.hurt && (thrown(f, dt), f.hurt)) continue;
    if ((f.wait -= dt) > 0) f.v = 0;
    else if (f.path.length) {
      const [tx, tz] = f.path[0],
        d = hypot(tx - f.x, tz - f.z);
      if (d < 0.12) f.path.shift();
      else {
        f.v = min(1.35, f.v + dt * 2);
        const k = min(1, (f.v * dt) / d);
        f.x += (tx - f.x) * k;
        f.z += (tz - f.z) * k;
        f.a += wrap(atan2(-(tz - f.z), tx - f.x) - f.a) * min(1, dt * 8);
      }
      if (!f.path.length && f.back) {
        folk.splice(i, 1);
        f.back();
        continue;
      }
    } else {
      // stands and looks after you
      f.v = max(0, f.v - dt * 4);
      f.a += wrap(atan2(-(play.me.z - f.z), play.me.x - f.x) - f.a) * min(1, dt * 2.5);
    }
    const g = solid.ground(f.x, f.z, f.y);
    f.y += (g.y - f.y) * min(1, dt * 12);
    const who = f.v > 0.1 ? f.who : f.idle;
    f.step = (f.step + (f.v * dt) / P.strideOf(max(f.v, 0.6), f.seed, who)) % 1000;
    P.lead(f.x, f.y, f.z, f.a, min(1, f.v / 1.2), f.step, max(f.v, 0.6), 0, f.seed, who, 0);
  }
}
// nobody came: the driver gets in again and drives on
function goOn(s) {
  const v = s.car,
    f = folk.find((q) => q.s === s),
    away = () => {
      if (!stands.includes(s) || s.driven) return;
      s.car = null;
      if (v.lane.way.dead || !v.lane.way.on || hypot(s.x - (v.x + v.rx) / 2, s.z + (v.y + v.ry) / 2) > 0.6) return;
      gone(s);
      Tr.sim.join(v);
    };
  if (!f) return away();
  returns(s, f, away);
}

// ---- pushed about ----
// h = { jx, jz: the knock in newton seconds, dx, dz: how far it has to make room, hard }
export function shove(b, h) {
  const { ride } = b;
  if (!ride) return;
  const m0 = massOf(b);
  // one of the traffic that only gets a push stays in its lane; a real knock takes it out of the row, see js/play/shunt.js
  // (nor does one that is pushed on and on: after half a metre it gives in)
  if (ride.from === 'traffic' && h.jx * h.jx + h.jz * h.jz > 0) b.id.heaved = (b.id.heaved || 0) * 0.995 + hypot(h.dx, h.dz);
  if (ride.from === 'traffic' && !(b.id.heaved > 0.5) && (h.hard < 2 || hypot(h.jx, h.jz) < m0 * 0.7)) {
    const k = 0.6 / m0;
    Tr.sim.knock(b.id, h.dx + h.jx * k * 0.2, -(h.dz + h.jz * k * 0.2), h.hard);
    return;
  }
  if (ride.from === 'parked' && h.hard < 0.25 && hypot(h.dx, h.dz) < 0.004) return;
  const was = ride.from,
    s = take(ride);
  s.x += h.dx;
  s.z += h.dz;
  knock(s, h, m0 * (h.light ?? 1));
  s.asked = 0;
  if (s.car?.lane && !s.driven) {
    // its driver needs a moment, then drives on (the first tuk-tuk has none: js/play/hud/first.js)
    s.hurt = max(s.hurt || 0, 1.6 + s.look.seed * 2.5);
    s.homing = false;
    s.held = 0;
    s.lane ??= s.car.lane;
    if (was === 'traffic') {
      Tr.sim.told.hoot?.(s.car);
      if (s.S.two && s.down) out(s);
    }
  }
  if (h.hard > 1.5) dent(s, h.x, s.y + s.S.size[2] * 0.42, h.z, h.jx, h.jz, h.hard);
}
/** A dent where it was hit; kept on the vehicle for as long as it stands about */
export function dent(s, x, y, z, jx, jz, hard) {
  const c = cos(s.a),
    n = sin(s.a),
    dx = x - s.x,
    dz = z - s.z,
    l = hypot(jx, jz) || 1,
    d = { at: [dx * c - dz * n, y - s.y, dx * n + dz * c], to: [(jx * c - jz * n) / l, 0, (jx * n + jz * c) / l], deep: min(0.16, 0.02 + hard * 0.014) }, // prettier-ignore
    L = (s.dents ??= []),
    close = L.find((q) => hypot(q.at[0] - d.at[0], q.at[2] - d.at[2]) < 0.5);
  if (close) close.deep = min(0.2, max(close.deep, d.deep) + 0.01);
  else if (L.length < 4) L.push(d);
  else L[(Math.random() * 4) | 0] = d;
}
function settle(s, dt) {
  const { S } = s;
  s.since += dt;
  if (S.water) {
    // boats ride on the waves
    const w = solid.wet(s.x, s.z);
    if (w !== null) {
      const c = cos(s.a),
        n = sin(s.a),
        l = S.size[0] * 0.35,
        b = S.size[1] * 0.4,
        h = (u, v) => swell(s.x + c * u + n * v, s.z - n * u + c * v);
      s.y = w + (h(l, 0) + h(-l, 0) + h(0, b) + h(0, -b)) / 4;
      s.pitch = Math.atan((h(l, 0) - h(-l, 0)) / (2 * l));
      s.roll = Math.atan((h(0, -b) - h(0, b)) / (2 * b));
    }
  }
  if (s.led) return; // somebody of the story steers it: js/play/missions/world.js
  if (!S.water) return void (s.homing || slide(s, dt, W));
  const v = hypot(s.vx, s.vz);
  if (v < 0.02 && abs(s.va) < 0.02) {
    s.vx = s.vz = s.va = 0;
    return;
  }
  const slow = max(0, 1 - ((0.5 * v + 0.1) * dt) / max(v, 0.001));
  if (solid.wet(s.x + s.vx * dt, s.z + s.vz * dt) !== null) {
    s.x += s.vx * dt;
    s.z += s.vz * dt;
  } else s.vx = s.vz = 0; // a boat is not pushed up the bank
  s.a += s.va * dt;
  s.vx *= slow;
  s.vz *= slow;
  s.va *= Math.exp(-dt * 0.8);
  const r = min(0.8, S.size[1] / 2);
  for (const u of [S.size[0] / 2 - r, r - S.size[0] / 2]) {
    const px = s.x + cos(s.a) * u,
      pz = s.z - sin(s.a) * u,
      o = solid.push(px, pz, r, s.y + 0.35, 1, D, false);
    if (abs(o[0]) + abs(o[1]) < 1e-4) continue;
    s.x += o[0];
    s.z += o[1];
    s.vx *= 0.3;
    s.vz *= 0.3;
  }
}
const massOf = (b) => b.ride?.v?.S?.mass ?? SPECS[b.ride?.id]?.mass ?? b.m ?? (b.ride && !b.ride.id ? 260 : 1200);
export { massOf };
// what a vehicle that slides about needs to know: js/play/shunt.js
const FIXED = { fixed: true };
const W = {
  push: solid.push,
  // only what stands still: a bike that lies is so low that it would climb onto its own box, higher with every picture
  ground: (x, z, y) => solid.ground(x, z, y - 0.3, FIXED), // (a kerb it gets over)
  solids,
  // everybody, the player too
  all(x, z, r, out) {
    solids(x, z, r, out);
    others(x, z, r, out);
    if (own && !own.S.water) out.push({ x: own.x, z: own.z, y0: own.y, y1: own.y + 1.5, yaw: own.a, hl: own.S.size[0] / 2, hw: own.S.size[1] / 2, v: own.v, id: own }); // prettier-ignore
    else if (play.mode === 'foot') out.push({ x: play.me.x, z: play.me.z, y0: play.me.y, y1: play.me.y + 1.7, yaw: 0, hl: 0.5, hw: 0.5, v: 0, id: play.me }); // prettier-ignore
  },
  shove,
  mass: massOf,
  tell: (x, y, z, speed, mass, into) => play.tell('crash', { x, y, z, speed, mass, into }),
};
// ---- whoever was hit in the traffic goes back to it ----
/** the place on its lane so many metres on from where it stands: { x, z, a, p } */
function lane(v, x, z, on) {
  const { way, o } = v.lane;
  let best = 1e9,
    p = v.p;
  for (let q = max(0.5, v.p - 15); q <= min(way.len - 0.5, v.p + 70); q += 0.5) {
    const [px, py] = Tr.sim.point(way, q, o + v.j),
      d = hypot(px - x, -py - z);
    if (d < best) ((best = d), (p = q));
  }
  const [tx, ty, , a] = Tr.sim.point(way, min(way.len - 0.3, p + on), o + v.j);
  return { x: tx, z: -ty, a, p, d: best };
}
function mend(s, dt) {
  const v = s.car,
    way = v.lane.way;
  if (s.homing) {
    if (!pick(s, dt)) return;
    const c = cos(s.a),
      n = sin(s.a),
      T = lane(v, s.x + (c * v.wb) / 2, s.z - (n * v.wb) / 2, 7),
      how = way.dead || !way.on ? 'stuck' : home(s, T, dt, W);
    s.spin = ((s.spin || 0) + (s.go || 0) * dt * 3) % 6283;
    if (!how) return;
    s.homing = false;
    s.hurt = undefined;
    if (how === 'stuck') {
      // it cannot get on: it stands there with its lamps blinking, and the others go round it. Another try later
      s.hurt = 12;
      s.held = 0;
      s.tried = false;
      return;
    }
    const [x, y] = [s.x + (c * v.wb) / 2, -(s.z - (n * v.wb) / 2)],
      [px, py] = Tr.sim.point(way, T.p, v.lane.o + v.j);
    Object.assign(v, { p: T.p, x, y, h: s.y, ex: x - px, ey: y - py, el: 9, ed: 0, rx: x - c * v.wb, ry: y - n * v.wb, rh: s.y, an: s.a, off: 0, shy: 0, past: null, daze: 0, wait: 0, dents: s.dents, heaved: 0 }); // prettier-ignore
    gone(s);
    Tr.sim.join(v);
    v.v = max(0.5, s.go || 0);
    return;
  }
  if (hypot(s.vx, s.vz) > 0.1 || s.fall) return;
  if ((s.hurt -= dt) > 0) return;
  const f = folk.find((q) => q.s === s);
  s.go = 0;
  s.tried = s.backing = false;
  if (!f) return void (s.homing = true);
  if (f.back) return;
  returns(s, f, () => (stands.includes(s) && !s.driven ? (s.homing = true) : 0));
}
// the driver at the kerb goes back to the door
function returns(s, f, back) {
  const c = cos(s.a),
    n = sin(s.a),
    [u, w] = s.S.door;
  f.path = [...(s.S.two ? [] : [[s.x + c * (s.S.size[0] / 2 + 0.7) + n * w * 0.8, s.z - n * (s.S.size[0] / 2 + 0.7) + c * w * 0.8]]), [s.x + c * u + n * w, s.z - n * u + c * w]]; // prettier-ignore
  f.back = back;
}

// has a boat got room there: water under its whole length, nothing standing in it, no pier over it
function floats(S, x, z, a) {
  const c = cos(a),
    n = sin(a),
    r = S.size[1] / 2 + 0.15;
  for (const u of [0, 0.5, -0.5, 0.25, -0.25]) {
    const px = x + c * u * S.size[0],
      pz = z - n * u * S.size[0],
      w = solid.wet(px, pz);
    if (w === null || solid.ground(px, pz, w + 1).water === null || solid.ground(px, pz, w + 1).y > w - 0.4) return false;
    const o = solid.push(px, pz, r, w, 1.4, D);
    if (abs(o[0]) + abs(o[1]) > 0.02) return false;
  }
  return true;
}

// ---- boats at the piers ----
const moored = new Set();
let asked = 0;
function moor(dt) {
  if ((asked -= dt) > 0 || !solid.ready(play.me.x, play.me.z)) return;
  asked = 1.5;
  const [E, N] = toCountry(play.me.x, play.me.z);
  for (const [pe, pn] of [...(CITY.piers || []), ...piers]) {
    const key = pe + ',' + pn;
    if (moored.has(key) || hypot(pe - E, pn - N) > 230) continue;
    const [x, z] = toScene(pe, pn);
    if (!solid.ready(x, z, 30)) continue;
    moored.add(key);
    // which way the water lies, and how the bank runs
    let wx = 0,
      wz = 0;
    for (let a = 0; a < 24; a++)
      for (const r of [8, 16, 26]) {
        const u = cos((a / 24) * TAU),
          w = sin((a / 24) * TAU);
        if (solid.wet(x + u * r, z + w * r) !== null) ((wx += u), (wz += w));
      }
    const l = hypot(wx, wz);
    if (!l && solid.wet(x, z) === null) continue;
    const ux = l > 1 ? wx / l : 1,
      uz = l > 1 ? wz / l : 0,
      p = [Math.round(pe), Math.round(pn)];
    let first = 0;
    while (first < 30 && solid.wet(x + ux * first, z + uz * first) === null) first += 0.5;
    for (let i = 0; i < 2; i++) {
      const id = i || dice(...p, 1) < 0.62 ? (i ? (dice(...p, 2) < 0.5 ? 'jetski' : 'speedboat') : 'longtail') : 'speedboat',
        S = SPECS[id],
        bank = atan2(-ux, -uz);
      // further out, or further along, until it has room
      for (let k = 0; k < 12; k++) {
        const off = first + S.size[1] / 2 + 1.1 + (k % 4) * 1.5,
          along = (i ? 1 : -1) * (3 + S.size[0] / 2 + (k >> 2) * 6),
          bx = x + ux * off - uz * along,
          bz = z + uz * off + ux * along;
        if (!floats(S, bx, bz, bank) || stands.some((s) => hypot(s.x - bx, s.z - bz) < 5)) continue;
        // looks where there is more water, and there must be enough to get away
        const a = run(bx, bz, bank) > run(bx, bz, bank + PI) ? bank : bank + PI;
        if (run(bx, bz, a) < 25 || !clear(S, bx, bz, a)) continue;
        leave({ id, x: bx, z: bz, a, look: { seed: dice(...p, i, 5) } });
        break;
      }
    }
  }
}
export const piers = []; // more of them, from whoever knows the map: [E, N] in country metres

// ---- a new one ----
// the height to look for a street from: the player's own on a bridge, otherwise the ground's, so that nothing lands on an awning
const level = (x, z) => {
  const l = solid.bare(x, z);
  if (Number.isFinite(play.me.y) && abs(play.me.y - l) >= 4) return play.me.y;
  // a road on a bank or a low bridge: from the ground beneath it one would be put under the deck
  const q = solid.street(x, z, 8);
  return q && q.off < q.half + 1 && q.y > l && q.y < l + 4 ? q.y : l;
};
// metres of water ahead of a heading, and the heading that has the most
function run(x, z, a) {
  let d = 0;
  while (d < 160 && solid.wet(x + cos(a) * d, z - sin(a) * d) !== null) d += 4;
  const y = (solid.wet(x, z) ?? 0) + 0.5;
  return min(d, 160 * solid.ray(x, y, z, x + cos(a) * 160, y, z - sin(a) * 160, 0));
}
// room for the whole width of a boat on its first metres ahead: the thin line of run() slips past a corner of the bank
function clear(S, x, z, a) {
  const y = solid.wet(x, z);
  for (let d = S.size[0] / 2; d < S.size[0] / 2 + 20; d += 1.5) {
    const px = x + cos(a) * d,
      pz = z - sin(a) * d,
      o = solid.push(px, pz, S.size[1] / 2 + 0.3, y, 1.4, D);
    if (solid.wet(px, pz) === null || abs(o[0]) + abs(o[1]) > 0.02) return false;
  }
  return true;
}
function open(x, z) {
  let best = 0;
  for (let i = 1; i < 24; i++) if (run(x, z, (i / 24) * TAU) > run(x, z, best)) best = (i / 24) * TAU;
  return best;
}
/** Where a boat lies so that somebody at x, z can step aboard: the nearest water with room for it, and enough ahead to get away. Or null.
 *  to: the way one is going (as a): a few metres further off will do, if it lies that way there and has open water behind it, where the camera is */
export function berth(id, x, z, far = 40, to = null) {
  const S = SPECS[id];
  let first = null;
  for (let r = 1; r < far; r += 1.25)
    for (let i = 0, n = Math.ceil(r * 2.5); i < n; i++) {
      const px = x + cos((i / n) * TAU) * r,
        pz = z + sin((i / n) * TAU) * r;
      if (solid.wet(px, pz) === null) continue;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        const well = to === null || (cos(a - to) > 0.6 && run(px, pz, a + PI) > 16);
        if ((first && !well) || !floats(S, px, pz, a) || run(px, pz, a) < 30 || !clear(S, px, pz, a)) continue;
        const spot = { x: px, z: pz, y: solid.wet(px, pz), a };
        if (well) return spot;
        first = spot;
        far = min(far, r + 9);
      }
    }
  return first;
}
/** A free place for it near x, z: on the street, keeping left, or on the water. -> { x, z, y, a } or null */
/** Inside a house that has no way out for a vehicle: a roof over it, and wherever one looks a wall, or a gap too narrow for a car. The houses are
 *  hollow, and a lane of the map may run on under one */
export function walled(x, y, z) {
  if (solid.ground(x, z, 1e3, { fixed: true }).y < y + 2.4) return false;
  for (let i = 0; i < 32; i++) {
    const c = cos((i / 32) * TAU),
      s = sin((i / 32) * TAU);
    if (
      [0, 0.7, -0.7].every(
        (w) => solid.ray(x - s * w, y + 0.9, z + c * w, x + c * 45 - s * w, y + 0.9, z + s * 45 + c * w, 0, true) === 1,
      )
    )
      return false;
  }
  return true;
}
export function room(id, x, z, yaw = null, me = null) {
  const S = SPECS[id];
  if (S.water) {
    for (let r = 0; r < 260; r += r < 40 ? 4 : 12)
      for (let i = 0, n = max(1, Math.ceil(r / 3)); i < n; i++) {
        const u = cos((i / n) * TAU),
          w = sin((i / n) * TAU),
          px = x + u * r,
          pz = z + w * r,
          m = S.size[0] * 0.55;
        if ([[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => solid.wet(px + a, pz + b) === null)) continue; // prettier-ignore
        const o = solid.push(px, pz, S.size[0] * 0.4, solid.wet(px, pz), 1.5, D);
        if (abs(o[0]) + abs(o[1]) > 0.01) continue;
        return { x: px, z: pz, y: solid.wet(px, pz), a: yaw === null ? open(px, pz) : PI / 2 - yaw };
      }
    return null;
  }
  const q = solid.street(x, z, 60),
    free = (px, pz, a, y) => {
      for (const u of [-0.35, 0, 0.35]) {
        const o = solid.push(px + cos(a) * u * S.size[0], pz - sin(a) * u * S.size[0], S.size[1] / 2 + 0.15, y + 0.4, 1.2, D, me);
        if (hypot(o[0], o[1]) > 0.02) return false;
      }
      return !walled(px, y, pz);
    };
  // set right on an elevated road it stays up there, whatever street runs below
  const up = level(x, z);
  if (yaw !== null && up - solid.bare(x, z) >= 4) {
    const a = PI / 2 - yaw,
      c = cos(a),
      s = sin(a),
      floor = (px, pz, y) => solid.ground(px, pz, y, { fixed: true }).y;
    for (const along of [0, -7, 7, -14, 14, -22, 22, 32])
      for (const side of [0, 1.5, -1.5, 3, -3, 5, -5]) {
        const px = x + c * along + s * side,
          pz = z - s * along + c * side,
          y = floor(px, pz, up + abs(along) * 0.1);
        if (abs(y - up) > 0.5 + abs(along) * 0.12) continue;
        const l = S.size[0] / 2,
          b = S.size[1] / 2;
        // all four corners on the road
        if ([l, -l].some((u) => [b, -b].some((w) => abs(floor(px + c * u + s * w, pz - s * u + c * w, y + 0.6) - y) > 0.8)))
          continue;
        if (free(px, pz, a, y)) return { x: px, z: pz, y, a };
      }
  }
  if (q) {
    const to = yaw === null ? 1 : sign(q.dx * sin(yaw) - q.dz * cos(yaw)) || 1,
      ux = q.dx * to,
      uz = q.dz * to,
      left = KEEP * min(max(0, q.half - S.size[1] / 2 - 0.3), q.half < 2.6 ? 0.4 : q.half * 0.5);
    for (const along of [0, 7, -7, 14, -14, 22, -22, 32, -32, 45, -45]) {
      const px = q.x + ux * along + uz * left,
        pz = q.z + uz * along - ux * left,
        g = solid.ground(px, pz, level(px, pz)),
        a = atan2(-uz, ux);
      if (free(px, pz, a, g.y)) return { x: px, z: pz, y: g.y, a };
    }
  }
  // no street, and only water here: on the bank then, not at the bottom
  if (solid.wet(x, z) !== null) {
    const dry = bank(x, z, S, me);
    if (dry) return dry;
  }
  const g = solid.ground(x, z, level(x, z));
  return { x, z, y: g.y, a: yaw === null ? 0 : PI / 2 - yaw };
}
const say = (en, th) => play.tell('hint', { en, th }, 4);
/** From the garage: beside you, or under you when you are driving */
function bring(id) {
  if (!SPECS[id]) return id === 'flying' ? play.enter('fly', {}) : false;
  const { me } = play;
  if (play.mode === 'drive') return play.enter('drive', { ride: id, again: true });
  const p = room(id, me.x, me.z);
  if (!p) return (say('There is no water near here', 'แถวนี้ไม่มีน้ำ'), false);
  leave({ id, ...p, mine: true });
  play.tell('brought', id, p);
  if (hypot(p.x - me.x, p.z - me.z) > 25) say('It is waiting on the nearest street', 'จอดรออยู่ที่ถนนใกล้ ๆ');
  return true;
}

// ---- every frame ----
let own = null; // what the player drives, told by drive.js: { k, x, y, z, a, pitch, roll, v, spin, flags, look, S, clear }
export const driving = (o) => (own = o);
const others = (x, z, r, out) => play.online?.solids?.(x, z, r, out);
function draw(show, eye, dt) {
  dt = min(dt, 0.1);
  sky.wind = weather.rain;
  tick();
  if (!play.paused) {
    for (const s of stands) {
      settle(s, dt);
      if (s.car?.lane && !s.driven && s.hurt !== undefined) mend(s, dt);
      else if (s.car?.lane && !s.driven && (s.asked -= dt) < 0 && !folk.some((f) => f.s === s && f.back)) goOn(s);
    }
    people(dt);
    if (play.mode !== 'map') moor(dt);
  }
  for (const s of stands) {
    if (s.driven) {
      s.drove = performance.now(); // see leave()
      continue;
    }
    const d = (s.x - eye.x) ** 2 + (s.z - eye.z) ** 2;
    if (d > 480 ** 2) continue;
    const { colour, variant, tone, seed } = s.look;
    // lamps: on the way 8, standing 16; whoever was hit blinks on both sides until the driver goes on
    const goes = s.led || s.homing,
      hurt = s.hurt !== undefined && !s.homing,
      blink = hurt && s.since % 0.72 < 0.38 ? 6 : 0;
    show(s.k, d + (s.y - eye.y) ** 2, s.x, s.y + lies(s), s.z, s.a, colour, (s.S.two && !goes ? 5 : variant) + 8 * tone, s.pitch, s.S.two && !goes ? s.roll || 0.12 : s.roll, s.led ? (s.spin = ((s.spin || 0) + s.v * dt * 3) % 6283) : (s.spin ?? seed * 6), (goes ? 8 : 16 + (s.car ? 8 : 0)) + (hurt && hypot(s.vx, s.vz) > 0.5 ? 1 : 0) + blink + seed); // prettier-ignore
  }
  if (own) {
    const { colour, variant, tone, seed } = own.look;
    show(
      own.k,
      1,
      own.x,
      own.y,
      own.z,
      own.a,
      colour,
      variant + 8 * tone,
      own.pitch,
      own.roll,
      own.spin,
      own.flags + seed,
      own.clear,
      true,
    );
  }
  tellTraffic();
  // whoever comes between the lens and your own is drawn thin
  const out = own && !own.S.water && !view.eyes && play.mode === 'drive';
  about.length = 0;
  veil(
    out ? solids(view.x, view.z, 9, about) : about,
    view,
    out ? { x: own.x, y: own.y, z: own.z, half: own.S.size[0] / 2 } : null,
    dt,
  );
}
const about = [];
// the drivers of the traffic see what does not belong to them
const seen = [];
function tellTraffic() {
  const { foreign } = Tr.sim;
  foreign.length = 0;
  const put = (x, z, h, an, hl, hw, v) => foreign.push({ x, y: -z, h, an, hl, hw, v });
  if (Tr.sim.driver) Tr.sim.driver.at = own && !own.S.water ? { x: own.x, y: -own.z, an: own.a, v: own.v } : null;
  if (own && !own.S.water) put(own.x, own.z, own.y, own.a, own.S.size[0] / 2, own.S.size[1] / 2, own.v);
  for (const s of stands)
    if (!s.driven && !s.S.water && hypot(s.x - play.me.x, s.z - play.me.z) < 400) put(s.x, s.z, s.y, s.a, s.S.size[0] / 2, s.S.size[1] / 2, s.led ? s.v : (s.homing && s.go) || 0); // prettier-ignore
  seen.length = 0;
  others(play.me.x, play.me.z, 150, seen);
  for (const b of seen) put(b.x, b.z, b.y0, b.yaw, b.hl, b.hw, b.v);
}
const top = (S) => Math.round((S.top ? S.top * 3.6 : { tuktuk: 70, frog: 65, scooter: 90, moped: 95, motorbike: 180, bicycle: 32, samlor: 22, songthaew: 125, van: 155, bus: 85, lorry: 95, sports: 280, offroad: 155, hatch: 165, suv: 175, pickup: 165, taxi: 175, sedan: 185 }[S.id]) / 5) * 5; // prettier-ignore
export const list = LIST.map((id) => ({
  id,
  label: SPECS[id].label,
  kind: SPECS[id].kind,
  price: SPECS[id].price,
  top: top(SPECS[id]),
}));
list.splice(1, 0, { id: 'flying', label: { en: 'Flying tuk-tuk', th: 'ตุ๊กตุ๊กบินได้' }, kind: 'tuktuk', price: 0, top: 400 }); // js/mod/bird.js
export function start(ctx) {
  Tr = ctx.Tr;
  import('../mods.js').then((m) => (crowd = m.mods.people));
  Tr.strays.push(draw);
  play.vehicles = { near, still, astride, hail, solids, list, bring, stands, piers };
}
export { others };
