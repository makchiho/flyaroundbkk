// What stands along the roads and is hit by a car flies off, tumbles, comes to rest on the real ground and stays there while somebody is near.
// Who comes back later finds it where it belongs. The weights are in weights.js, the tumbling in tumble.js, the drawing in pile.js (air).
//
//   strike(rig, S, dt, I)   js/play/drive.js, once a frame before the vehicle's own steps: everything loose in its way is taken out of it, and the
//                           vehicle loses the speed that its weight costs. Nothing near: a few comparisons
//   update(dt, eye)         every frame: what flies, flies on
//   play.on('knock', ({ what, stuff, x, y, z, vx, vz, mass, speed }) => ...)     one for each thing that was hit, six a picture at most
//   play.on('clatter', ({ what, stuff, x, y, z, mass, speed }) => ...)           it comes down hard: three a picture, three for each thing
import * as THREE from 'three';
import { Q, camera } from '../../engine.js';
import { hooks } from '../../hooks.js';
import { O } from '../../land/frame.js';
import { play } from '../../play/index.js';
import * as solid from '../../play/solid.js';
import { burst } from '../../play/wheels-fx.js';
import * as pile from './pile.js';
import * as stalls from './stalls.js';
import * as company from './company.js';
import * as sets from './sets.js';
import { KINDS } from './catalog.js';
import { WEIGHTS, COLOURS } from './weights.js';
import { shapes } from './solids.js';
import { Tumble, packed, corners } from './tumble.js';
const { abs, min, max, sin, cos, hypot, random } = Math,
  { ROW } = pile,
  NAMES = KINDS.map((k) => k.name),
  LOOSE = NAMES.map((n) => WEIGHTS[n] || null),
  LOOK = 34, // metres round the vehicle in which what is loose is listed
  MOST = 34, // so many fly at once; what else is hit comes apart no more, and the oldest lie down
  KEEP = 170, // so many lie about
  STAY = 60, // seconds at least
  AWAY = 130, // metres from the eye beyond which it may be back, if nobody looks
  FAR = 230;
export const stats = { ms: 0, most: 0, flying: 0, hits: 0 };
let whole = [], // sets.js: near by and still in one piece
  list = [], // what is loose near by: { key, i, no, x, y, z, yaw, r, parts }
  at = null,
  seen = -1,
  due = 0,
  time = 0,
  changed = false,
  settled = false,
  jets = [];
const out = [], // all that has been knocked over: { t: Tumble, no, row, awake, from: { key, i, x, z } | null, ... }
  told = [],
  G = {},
  colour = new THREE.Color();
const ground = (x, z, y) => solid.ground(x, z, y, G),
  push = (x, z, r, y, h, to) => solid.push(x, z, r, y, h, to, false);

// ---- what is near ----
function gather(x, z) {
  list = [];
  pile.near(x, z, LOOK, single);
  whole = [];
  sets.near(x, z, LOOK, (s) => {
    whole.push(s);
    sets.ready(s.name);
  });
}
function single(key, i, no, R, o) {
  if (!LOOSE[no] || !pile.there(key, i) || R[o + 1] < -900) return;
  const s = pile.size(no);
  if (s) list.push({ key, i, no, x: R[o], y: R[o + 1], z: R[o + 2], yaw: R[o + 3], r: s.round * max(abs(R[o + 4]), abs(R[o + 6])), row: R.subarray(o, o + ROW), parts: null }); // prettier-ignore
}
// where one meets it, seen from above: boxes [x, z, cos, sin, half length, half width, top], those it is solid with, else its own outline
function outline(n) {
  if (n.parts) return n.parts;
  const one = Float32Array.from(n.row),
    open = NAMES.indexOf(stalls.kindOf(n.key, n.i)),
    { posts, boxes } = shapes(NAMES, [open < 0 ? n.no : open], one, ROW),
    P = (n.parts = []);
  n.middles = [];
  for (let k = 0; k < posts.length; k += 5) {
    P.push([posts[k], posts[k + 1], 1, 0, posts[k + 2], posts[k + 2], posts[k + 4]]);
    n.middles.push([posts[k], posts[k + 1]]);
  }
  for (let k = 0; k < boxes.length; k += 7) {
    P.push([boxes[k], boxes[k + 1], cos(boxes[k + 2]), sin(boxes[k + 2]), boxes[k + 3], boxes[k + 4], boxes[k + 6]]);
    n.middles.push([boxes[k], boxes[k + 1]]);
  }
  if (P.length) return P;
  const { lo, hi } = pile.size(n.no),
    thin = LOOSE[n.no][2].thin,
    [sx, sy, sz] = [n.row[4], abs(n.row[5]), n.row[6]],
    c = cos(n.yaw),
    s = sin(n.yaw),
    u = thin ? 0 : ((lo[0] + hi[0]) / 2) * sx,
    w = thin ? 0 : ((lo[2] + hi[2]) / 2) * sz;
  P.push([n.x + u * c + w * s, n.z - u * s + w * c, c, s, thin || ((hi[0] - lo[0]) / 2) * abs(sx) * 0.85, thin || ((hi[2] - lo[2]) / 2) * sz * 0.85, hi[1] * sy]); // prettier-ignore
  return P;
}
// two boxes in plan; car: { x, z, c, s, hl, hw }
function meets(car, b) {
  const dx = b[0] - car.x,
    dz = b[1] - car.z,
    cc = car.c * b[2] + car.s * b[3], // how they are turned against each other
    ss = car.s * b[2] - car.c * b[3],
    C = abs(cc),
    S = abs(ss);
  if (abs(dx * car.c - dz * car.s) > car.hl + C * b[4] + S * b[5]) return false;
  if (abs(dx * car.s + dz * car.c) > car.hw + S * b[4] + C * b[5]) return false;
  if (abs(dx * b[2] - dz * b[3]) > b[4] + C * car.hl + S * car.hw) return false;
  return abs(dx * b[3] + dz * b[2]) <= b[5] + S * car.hl + C * car.hw;
}

// ---- the hit ----
const car = { x: 0, y: 0, z: 0, c: 1, s: 0, hl: 0, hw: 0, vx: 0, vz: 0, m: 0, tall: 0 };
export function strike(rig, S, dt, I) {
  if (S.water) return;
  const t = performance.now();
  hit(rig, S, dt, I);
  stats.strike = performance.now() - t;
}
function hit(rig, S, dt, I) {
  const b = rig.body,
    [x, y, z] = b.p,
    now = performance.now();
  if (!at || pile.news !== seen || hypot(x - at[0], z - at[1]) > 12 || now > due) {
    at = [x, z];
    seen = pile.news;
    due = now + 1500;
    gather(x, z);
    need();
  }
  if (!list.length && !out.length && !whole.length) return;
  const R = b.R,
    l = hypot(R[0], R[2]) || 1,
    fx = R[0] / l,
    fz = R[2] / l,
    v = b.v,
    along = v[0] * fx + v[2] * fz,
    aside = -v[0] * fz + v[2] * fx,
    // pressed against it from standstill counts as well: with the foot on the gas nobody is stopped by a stool
    will = I && abs(along) < 1 ? (I.gas > 0.2 ? 1 : I.back > 0.2 ? -1 : 0) : 0,
    ahead = abs(along) * dt + 0.14,
    side = abs(aside) * dt + 0.05,
    foot = b.at([0, 0, 0]);
  car.c = fx;
  car.s = -fz;
  car.hl = S.size[0] / 2 + ahead / 2;
  car.hw = S.size[1] / 2 + side / 2;
  const u = (Math.sign(along || will) * ahead) / 2,
    w = (Math.sign(aside) * side) / 2;
  car.x = foot[0] + fx * u - fz * w;
  car.z = foot[2] + fz * u + fx * w;
  car.y = foot[1];
  car.m = S.mass;
  car.tall = S.size[2];
  car.vx = v[0] + fx * will * 1.2;
  car.vz = v[2] + fz * will * 1.2;
  if (hypot(car.vx, car.vz) < 0.25) return;
  told.length = 0;
  const reach = hypot(car.hl, car.hw);
  for (let k = whole.length; k-- > 0;) {
    const n = whole[k];
    if (hypot(n.x - car.x, n.z - car.z) > reach + n.r || abs(n.y - car.y) > 1.6 || (S.two && n.heavy)) continue;
    if (!meets(car, n.box) && !(n.high && car.tall > 1.68 && meets(car, n.high))) continue;
    const all = sets.apart(n);
    if (!all) continue;
    whole.splice(k, 1);
    seen = pile.news;
    all.K.forEach((no, i) => single(all.id, i, no, all.R, i * ROW));
  }
  for (let k = list.length; k-- > 0;) {
    const n = list[k];
    if (hypot(n.x - car.x, n.z - car.z) > reach + n.r || abs(n.y - car.y) > 1.6) continue;
    const kg = LOOSE[n.no][0];
    if (S.two && kg > 0.6 * S.mass) continue; // it is the motorbike that falls
    const p = outline(n).find((p) => meets(car, p));
    if (!p || !pile.there(n.key, n.i)) continue;
    list.splice(k, 1);
    // the point of it nearest to the bumper: a fence is met at one end
    const to = Math.sign(along || will) * car.hl,
      dx = car.x + car.c * to - p[0],
      dz = car.z - car.s * to - p[1],
      u = max(-p[4], min(p[4], dx * p[2] - dz * p[3])),
      w = max(-p[5], min(p[5], dx * p[3] + dz * p[2]));
    knock(n, car, v, p[0] + u * p[2] + w * p[3], p[1] - u * p[3] + w * p[2]);
  }
  for (const o of out) again(o);
  tell('knock', 6);
}
const tell = (event, most) => {
  if (told.length > 1) told.sort((a, b) => b.mass - a.mass);
  for (let k = 0; k < told.length && k < most; k++) play.tell(event, told[k]);
  told.length = 0;
};
// the side of the vehicle that meets a point: which way out of it, and where on it
const side = { nx: 0, nz: 0, x: 0, z: 0, deep: 0 };
function facing(x, z, r) {
  const dx = x - car.x,
    dz = z - car.z,
    u = dx * car.c - dz * car.s,
    w = dx * car.s + dz * car.c,
    a = car.hl + r - abs(u),
    b = car.hw + r - abs(w),
    fast = car.vx * car.c - car.vz * car.s;
  side.deep = min(a, b);
  // whatever is met while driving on is met by the front, unless it is well past it; what is hit off the middle goes off to that side
  const front = u * fast > 0 && a < b * (1.5 + abs(fast) * 0.3);
  let p, q;
  if (front) ((p = Math.sign(u) || 1), (q = max(-0.8, min(0.8, (w / car.hw) * 0.55))));
  else ((p = 0), (q = Math.sign(w) || 1));
  const l = hypot(p, q);
  side.nx = (p * car.c + q * car.s) / l;
  side.nz = (-p * car.s + q * car.c) / l;
  const uu = max(-car.hl, min(car.hl, u)),
    ww = max(-car.hw, min(car.hw, w));
  side.x = car.x + uu * car.c + ww * car.s;
  side.z = car.z - uu * car.s + ww * car.c;
  return side;
}
// n is knocked away by something at `by` (the car, or a scooter that falls on the next); v: the vehicle's own speed, which it loses
function knock(n, by, v, x = n.x, z = n.z) {
  const [kg, stuff, more] = LOOSE[n.no],
    what = NAMES[n.no],
    f = by === car ? { ...facing(x, z, 0) } : by,
    into = by === car ? by.vx * f.nx + by.vz * f.nz : by.speed;
  outline(n);
  pile.take(n.key, n.i, true);
  changed = settled = true;
  const from = {
    key: n.key,
    i: n.i,
    x: n.x,
    z: n.z,
    y: n.y,
    hole: n.middles?.length ? n.key + ' ' + n.i : null,
    since: time,
    parts: 0,
  };
  if (from.hole) solid.gone(from.hole, n.middles);
  stalls.fell(n.key, n.i, true);
  company.fell(n.key, n.i, true);
  homes.add(from);
  stats.hits++;
  const s = max(into, 0.6);
  if (v && into > 0) {
    // light things cost next to nothing, heavy ones what momentum asks
    const less = min(kg / (kg + by.m), kg <= 60 ? 0.045 : 0.4) * into;
    v[0] -= less * f.nx;
    v[2] -= less * f.nz;
  }
  const crowded = flying() >= MOST,
    first = out.length;
  if (more.into && !crowded) for (const p of more.into) pieces(n, p, from, f, s, by);
  else {
    const o = body(n.no, n.row, from);
    if (o) thrown(o, f, s, by);
    if (more.spill && !crowded && s > 3) for (const p of more.spill) pieces(n, p, from, f, s, by);
  }
  const main = out[first]?.t.v;
  told.push({
    what,
    stuff,
    x: n.x,
    y: n.y + 0.4,
    z: n.z,
    vx: main ? main[0] : f.nx * s,
    vz: main ? main[2] : f.nz * s,
    mass: kg,
    speed: s,
  });
  if (more.burst || s > 4) flies(more.burst || (stuff === 'wood' ? 'splinters' : 'dust'), n, f, s);
}
const flying = () => out.reduce((k, o) => k + (o.awake ? 1 : 0), 0);
// the thing or a piece of it as a body that can tumble; row: where it stands now
const heart = [0, 0, 0];
function body(no, row, from) {
  const s = pile.size(no),
    [kg, , more] = LOOSE[no];
  if (!s) return void pile.ready(NAMES[no]);
  const [sx, sy, sz] = [row[4], abs(row[5]), row[6]],
    lo = [min(s.lo[0] * sx, s.hi[0] * sx), max(0, s.lo[1]) * sy, s.lo[2] * sz],
    hi = [max(s.lo[0] * sx, s.hi[0] * sx), s.hi[1] * sy, s.hi[2] * sz];
  heart[0] = more.points ? 0 : (lo[0] + hi[0]) / 2;
  heart[1] = lo[1] + (hi[1] - lo[1]) * (more.heart ?? 0.45);
  heart[2] = more.points ? 0 : (lo[2] + hi[2]) / 2;
  const yaw = row[3],
    c = cos(yaw),
    q = sin(yaw),
    // (a parasol or a load that hangs over does not make the box it tumbles by as large as itself)
    points = more.points
      ? more.points.map((p, i) => (i % 3 === 0 ? p * sx : i % 3 === 1 ? p * sy - heart[1] : p * sz))
      : corners(lo, hi, heart, 0.88),
    t = new Tumble({
      m: kg * (sx * sy * sz > 0 && kg < 1 ? sy ** 3 : 1),
      x: row[0] + heart[0] * c + heart[2] * q,
      y: row[1] + heart[1],
      z: row[2] - heart[0] * q + heart[2] * c,
      yaw,
      half: [((hi[0] - lo[0]) / 2) * 0.8, ((hi[1] - lo[1]) / 2) * 0.8, ((hi[2] - lo[2]) / 2) * 0.8],
      points,
      ball: more.ball ? more.ball * sy : 0,
      bounce: more.bounce ?? 0.25,
      air: more.air ?? 0.12,
    });
  const o = { t, no, row: Float32Array.from(row), awake: true, from, c: heart.slice(), bangs: 0, quiet: 0, src: null, kg };
  from.parts++;
  out.push(o);
  pile.air.push(o);
  return o;
}
function thrown(o, f, s, by) {
  const { t } = o,
    small = light(o),
    // a bumper meets it low, a wing mirror or a load higher: what is taller than that turns over it
    y = max(t.p[1] + (t.low || -o.c[1]) + 0.05, min(by.y + 0.52, t.p[1] + o.c[1] * 0.9)),
    up = o.kg < 8 ? 0.42 : small ? 0.3 : 0.16,
    l = hypot(1, up);
  // (it is met where it is, not in the middle: how far beside it chance decides)
  const off = (random() - 0.5) * min(0.5, t.half[0]);
  t.kick(t.p[0] - f.nx * 0.1 - f.nz * off, y, t.p[2] - f.nz * 0.1 + f.nx * off, f.nx / l, up / l, f.nz / l, s * (by === car ? 1.02 : 0.8), small ? 0.3 : 0.12); // prettier-ignore
  // it does not stay in front of the car it was hit by
  const on = t.v[0] * f.nx + t.v[2] * f.nz;
  if (by === car && on < s * 1.04) ((t.v[0] += (s * 1.04 - on) * f.nx), (t.v[2] += (s * 1.04 - on) * f.nz));
  // and it goes head over heels, mostly forwards: the bonnet and the wings meet it as well as the bumper
  const spin =
    (small ? min(9, s * 0.7) : min(6.5, 1.2 + s * 0.65)) *
    (random() < 0.75 ? 0.75 + random() * 0.5 : -0.6) *
    (by === car ? 1 : 0.8);
  t.w[0] += f.nz * spin;
  t.w[2] -= f.nx * spin;
  t.w[1] += (random() - 0.5) * min(6, s * 0.4);
  if (!small) t.v[1] = max(t.v[1], min(3, 0.8 + s * 0.18));
  t.v[1] = min(t.v[1], high(o));
}
// how fast something may go up at most: nothing heavy reaches the first floor, however often it is caught
const light = (o) => o.kg < 30;
const high = (o) => (o.kg < 5 ? 5.2 : light(o) ? 3.6 : 2.8);
const small = new Float32Array(ROW);
function pieces(n, [name, many, x, y, z, tone, size, exact], from, f, s, by) {
  const no = NAMES.indexOf(name),
    c = cos(n.yaw),
    q = sin(n.yaw),
    few = Q.slim ? 0.6 : 1;
  for (let k = max(1, Math.round(many * few)); k-- > 0;) {
    if (flying() >= MOST + 6) return;
    const u = (exact || many === 1 ? x : (random() * 2 - 1) * max(x, 0.15)) * n.row[4],
      w = (exact || many === 1 ? z : (random() * 2 - 1) * max(z, 0.1)) * n.row[6],
      g = size * (exact || many === 1 ? 1 : 0.85 + random() * 0.3);
    small.set([n.x + u * c + w * q, n.y + y, n.z - u * q + w * c, n.yaw + (exact ? 0 : random() * 6.28), g, g, g, 0]);
    if (tone === 'own') small.set(n.row.subarray(8, 11), 8);
    else if (tone) colour.set(COLOURS[tone][Math.floor(random() * COLOURS[tone].length)]).toArray(small, 8);
    else small.set([1, 1, 1], 8);
    small[11] = random();
    const o = body(no, small, from);
    if (!o) continue;
    thrown(o, f, s * (0.55 + random() * 0.5), by);
    o.t.v[0] += (random() - 0.5) * s * 0.35;
    o.t.v[2] += (random() - 0.5) * s * 0.35;
    o.t.v[1] += random() * min(3, s * 0.2);
  }
}
// what already lies or flies about is hit once more
function again(o) {
  const { t } = o,
    r = min(0.5, max(t.half[0], t.half[2]) * 0.8);
  if (abs(t.p[0] - car.x) > 6 + r || abs(t.p[2] - car.z) > 6 + r) return;
  const top = t.p[1] + t.high,
    low = t.p[1] + t.low;
  // it drives over what lies flat, and what flies high enough goes over the bonnet
  if (top < car.y + 0.16 || low > car.y + car.tall * 0.62) return;
  const f = facing(t.p[0], t.p[2], r);
  if (f.deep <= 0) return;
  const into = car.vx * f.nx + car.vz * f.nz - (t.v[0] * f.nx + t.v[2] * f.nz);
  if (into <= 0.05) return;
  if (!o.awake) ((settled = true), stats.hits++);
  o.awake = changed = true;
  const y = o.kg < 30 ? max(low + 0.03, min(car.y + 0.5, t.p[1])) : t.p[1] + 0.12;
  t.kick(
    t.p[0] - f.nx * 0.05,
    y,
    t.p[2] - f.nz * 0.05,
    f.nx * 0.96,
    0.28,
    f.nz * 0.96,
    into + t.v[0] * f.nx + t.v[2] * f.nz,
    0.2,
  );
  t.v[1] = min(t.v[1], t.p[1] + t.low > car.y + 0.5 ? 1 : high(o));
  t.p[0] += f.nx * min(f.deep, 0.25);
  t.p[2] += f.nz * min(f.deep, 0.25);
  if (into > 2 && time - o.quiet > 0.5) {
    o.quiet = time;
    o.bangs = 0;
    told.push({
      what: NAMES[o.no],
      stuff: LOOSE[o.no][1],
      x: t.p[0],
      y: t.p[1],
      z: t.p[2],
      vx: t.v[0],
      vz: t.v[2],
      mass: o.kg,
      speed: into,
    });
  }
}
// one scooter falls on the next, a cart into a table
const fall = { nx: 0, nz: 0, x: 0, z: 0, y: 0, speed: 0, m: 0 };
function onto(o) {
  const { t } = o,
    s = hypot(t.v[0], t.v[2]);
  if (s < 0.9 || o.kg < 1.5 || t.p[1] + t.low > o.floor + 0.7) return;
  const r = o.kg > 50 ? 0.62 : min(0.4, t.reach);
  for (let k = list.length; k-- > 0;) {
    const n = list[k];
    if (abs(n.x - t.p[0]) > 3 || abs(n.z - t.p[2]) > 3 || abs(n.y - o.floor) > 1) continue;
    const kg = LOOSE[n.no][0];
    if (o.kg * s < kg * 0.55) continue;
    const hit = outline(n).some((p) => {
      const dx = t.p[0] - p[0],
        dz = t.p[2] - p[1],
        a = max(0, abs(dx * p[2] - dz * p[3]) - p[4]),
        b = max(0, abs(dx * p[3] + dz * p[2]) - p[5]);
      return a * a + b * b < r * r;
    });
    if (!hit || !pile.there(n.key, n.i)) continue;
    list.splice(k, 1);
    const share = o.kg / (o.kg + kg);
    Object.assign(fall, {
      nx: t.v[0] / s,
      nz: t.v[2] / s,
      x: t.p[0],
      z: t.p[2],
      y: n.y + 0.25,
      speed: min(s, max(1.4, 1.5 * s * share)),
      m: o.kg,
    });
    t.v[0] *= 1 - 0.7 * (1 - share);
    t.v[2] *= 1 - 0.7 * (1 - share);
    knock(n, fall, null);
    return;
  }
}

// ---- dust, splinters, leaves, water ----
const EARTH = [0.36, 0.32, 0.27],
  WATER = [0.78, 0.82, 0.86];
const BURST = {
  // large, middling and small ones: of one size they are so many balls, together they are a cloud
  dust: (x, y, z, vx, vz, s, k) => {
    burst(0, x, y, z, vx * 0.25, 0.5, vz * 0.25, 3, 3 * k, EARTH, 1.2);
    burst(0, x, y, z, vx * 0.45, 0.8, vz * 0.45, 3, 5 * k, EARTH, 0.8);
    burst(0, x, y, z, vx * 0.6, 1.1, vz * 0.6, 4.5, 7 * k, EARTH, 0.4);
  },
  splinters: (x, y, z, vx, vz, s, k) => (burst(3, x, y + 0.4, z, vx * 0.8, 2.6, vz * 0.8, 5, 12 * k, [0.42, 0.27, 0.13], 1.3), BURST.dust(x, y, z, vx, vz, s, k * 0.6)), // prettier-ignore
  leaves: (x, y, z, vx, vz, s, k) => burst(3, x, y + 0.5, z, vx * 0.6, 2.2, vz * 0.6, 4, 14 * k, [0.13, 0.27, 0.06], 1.6),
  litter: (x, y, z, vx, vz, s, k) => burst(3, x, y + 0.3, z, vx * 0.6, 2.4, vz * 0.6, 4, 9 * k, [0.7, 0.7, 0.66], 1.7),
  glass: (x, y, z, vx, vz, s, k) => burst(3, x, y + 0.4, z, vx * 0.8, 2.4, vz * 0.8, 5, 12 * k, [0.3, 0.42, 0.34], 0.8),
  sparks: (x, y, z, vx, vz, s, k) => burst(4, x, y + 0.3, z, vx * 0.7, 1.5, vz * 0.7, 5, 9 * k, [1, 0.6, 0.22], 0.7),
  water: (x, y, z, vx, vz, s, k) => (burst(1, x, y + 0.4, z, vx * 0.6, 1.8, vz * 0.6, 3, 5 * k, WATER, 1), burst(3, x, y + 0.5, z, vx * 0.7, 2.8, vz * 0.7, 5, 14 * k, WATER, 1)), // prettier-ignore
  // it stands on the main: a jet for some seconds
  fountain: (x, y, z, vx, vz, s, k) => (BURST.water(x, y, z, vx, vz, s, k), jets.length < 2 && jets.push({ x, y, z, until: time + 9, owed: 0 })), // prettier-ignore
};
function flies(kind, n, f, s) {
  if (s < 1.5 || hypot(n.x - camera.position.x, n.z - camera.position.z) > 90) return;
  const k = min(1, s / 9 + 0.25) * (Q.slim ? 0.5 : 1);
  BURST[kind]?.(n.x, n.y, n.z, f.nx * min(s, 14), f.nz * min(s, 14), s, k);
}

// ---- every picture ----
// the pieces things come apart into must be here before the first crash: they are asked for as soon as something loose is near
let asked = false;
function need() {
  if (asked || !list.length) return;
  asked = NAMES.filter((n) => /^bit|^tableBare$|^stool$|^umbrella$/.test(n)).map((n) => pile.ready(n)).every(Boolean); // prettier-ignore
}
const homes = new Set(); // places from which something is gone
export function update(dt, eye) {
  if (!out.length && !homes.size) return;
  const t0 = performance.now();
  time += dt;
  let n = 0;
  for (const o of out) {
    if (!o.awake) continue;
    const { t } = o;
    n++;
    t.step(dt, ground, push);
    o.floor = G.y ?? t.p[1];
    draw(o);
    changed = true;
    if (t.hard > 1.6 && o.bangs < 3 && time - o.quiet > 0.12) {
      o.bangs++;
      o.quiet = time;
      told.push({ what: NAMES[o.no], stuff: LOOSE[o.no][1], x: t.p[0], y: t.p[1], z: t.p[2], mass: o.kg, speed: t.hard });
      if (o.kg > 40 && t.hard > 2.5)
        flies(LOOSE[o.no][2].bike ? 'sparks' : 'dust', { x: t.p[0], y: o.floor, z: t.p[2] }, { nx: 0, nz: 0 }, t.hard);
    }
    if (t.splash > 1) (burst(1, t.p[0], G.water, t.p[2], 0, 2, 0, 2, 4, WATER, 1), (t.splash = 0));
    if (!t.awake) ((o.awake = false), (settled = true));
  }
  if (n) for (let k = 0, m = out.length; k < m; k++) if (out[k].awake) onto(out[k]);
  const hits = told.filter((e) => 'vx' in e);
  if (hits.length) {
    const rest = told.filter((e) => !('vx' in e));
    told.splice(0, told.length, ...hits);
    tell('knock', 6);
    told.push(...rest);
  }
  tell('clatter', 3);
  for (const j of jets) {
    j.owed += dt * (Q.slim ? 14 : 30);
    const k = Math.floor(j.owed),
      force = min(1, (j.until - time) / 2.5);
    j.owed -= k;
    burst(1, j.x, j.y, j.z, 0, 7.5 * force, 0, 1.2, Math.ceil(k * 0.4), WATER, 0.8);
    burst(3, j.x, j.y + 0.2, j.z, 0, 9 * force, 0, 2.2, k, WATER, 1.2);
  }
  if (jets.length) jets = jets.filter((j) => j.until > time);
  if (homes.size && (tidy += dt) > 0.7) ((tidy = 0), restore(eye));
  if (changed || settled) pile.moved(eye, settled);
  changed = settled = false;
  stats.flying = n;
  stats.ms = performance.now() - t0;
  if (n) stats.most = max(stats.most, stats.ms);
}
let tidy = 0;
function draw(o) {
  const { t, row, c } = o,
    R = t.R;
  row[0] = t.p[0] - (R[0] * c[0] + R[3] * c[1] + R[6] * c[2]);
  row[1] = t.p[1] - (R[1] * c[0] + R[4] * c[1] + R[7] * c[2]);
  row[2] = t.p[2] - (R[2] * c[0] + R[5] * c[1] + R[8] * c[2]);
  packed(t.q, turn);
  row[3] = turn[0];
  row[12] = 200 + turn[1];
  row[13] = turn[2];
}
const turn = [0, 0, 0];
// nobody sees it: far away, or not so far and behind one's back
function unseen(x, z, eye) {
  const dx = x - eye.x,
    dz = z - eye.z,
    d = hypot(dx, dz);
  if (d > FAR) return true;
  if (d < AWAY) return false;
  const m = camera.matrixWorld.elements,
    l = hypot(m[8], m[10]) || 1;
  return -(dx * m[8] + dz * m[10]) / d / l < 0.2;
}
function restore(eye) {
  const gone = new Set();
  let lie = 0;
  for (const h of homes) {
    const lost = !pile.has(h.key);
    if (!lost && (time - h.since < STAY || !unseen(h.x, h.z, eye))) continue;
    if (!lost && out.some((o) => o.from === h && (o.awake || !unseen(o.t.p[0], o.t.p[2], eye)))) continue;
    homes.delete(h);
    gone.add(h);
    back(h);
  }
  for (const [id, { x, z }] of sets.broken)
    if (unseen(x - O.x, z - O.z, eye) && ![...homes].some((h) => h.key === id)) sets.together(id);
  // of far too many the oldest small pieces go first, out of sight, then in sight
  for (const o of out) if (!o.awake) lie++;
  const spare = lie > KEEP ? new Set(out.filter((o) => !o.awake).slice(0, lie - KEEP)) : null;
  if (!gone.size && !spare) return;
  for (let k = out.length; k-- > 0;) if (gone.has(out[k].from) || spare?.has(out[k])) out.splice(k, 1);
  pile.air.length = 0;
  pile.air.push(...out);
  at = null;
  changed = settled = true;
}
function back(h) {
  if (h.hole) solid.gone(h.hole, null);
  pile.take(h.key, h.i, false);
  stalls.fell(h.key, h.i, false);
  company.fell(h.key, h.i, false);
}
/** Everything back in its place at once: somebody has gone far away, or a test begins anew */
export function clear() {
  for (const h of homes) back(h);
  homes.clear();
  for (const id of [...sets.broken.keys()]) sets.together(id);
  out.length = pile.air.length = jets.length = 0;
  at = null;
  changed = settled = true;
}
hooks.shift.push((dx, dz) => {
  at = null;
  list = [];
  whole = [];
  for (const o of out) ((o.t.p[0] += dx), (o.t.p[2] += dz));
  for (const l of [homes, jets]) for (const h of l) ((h.x += dx), (h.z += dz));
});
/** for tests and pictures */
export const lying = () => out.map((o) => ({ what: NAMES[o.no], x: o.t.p[0], y: o.t.p[1], z: o.t.p[2], awake: o.awake, v: hypot(...o.t.v), up: o.t.R[4] })); // prettier-ignore
export const inner = { homes, out, near: () => list, gather };
