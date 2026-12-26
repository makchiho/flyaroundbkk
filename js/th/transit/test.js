// Sky, land and what travels on it, nothing else: for quick pictures (S/tools/page.js) and for looking around in a browser.
//   js/th/transit/test.html : drag to turn, WASD to walk, Q and E for the height
// await look({ x, z, up, yaw, pit, far, h, dt }): yaw in degrees from north, clockwise. show(['engine', 'third', ...], { livery }) puts a row
// of cars on a straight, or on a curve. await line('north', 12000, { left, up, turn, h, t }): beside a real line, so many metres to its left,
// looking `turn` degrees to the left of its direction; t: seconds on the clock; meet('north', 12000): the clock when the next train is there.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { land } from '../../land/index.js';
import { O, geo, frameOf } from '../../land/frame.js';
import { CARS } from './cars.js';
import { K, livery } from './kinds.js';
import { Shape } from './shape.js';
import * as M from './many.js';
import { text } from './text.js';
import * as T from './index.js';
const R = Math.PI / 180,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, {
  near: 2500,
  load: 100,
  trees: 250,
  shadow: 1024,
  tier: 1,
  mirror: false,
  keen: !/live/.test(location.search),
});
const eye = { x: 0, z: 0, up: 1.7, yaw: 0, pit: 0, far: 60, y: null },
  focus = new THREE.Vector3();
let base = 0; // height of the ground at the test track
function pose() {
  const y = (eye.y ?? base) + eye.up,
    a = eye.yaw * R,
    b = eye.pit * R,
    dx = Math.sin(a) * Math.cos(b),
    dz = -Math.cos(a) * Math.cos(b),
    d = eye.far;
  E.camera.position.set(eye.x, y, eye.z);
  E.camera.lookAt(eye.x + dx, y + Math.sin(b), eye.z + dz);
  focus.set(eye.x + dx * d, y + Math.sin(b) * d, eye.z + dz * d);
  return d;
}
const pools = new Map(),
  pool = (name, l) => {
    const k = name + l;
    if (!pools.has(k)) pools.set(k, M.many(CARS[name].make(l, text).arrays(), 40, { name: k }));
    return pools.get(k);
  };
let lined = false; // on a real line instead of the test track
let row = [],
  extra = null,
  way = 0;
function draw(dt) {
  if (lined) return T.update(dt, E.camera.position);
  M.begin(E.camera.position);
  way += dt * 0;
  for (const c of row) M.emit(pool(c.name, c.lod), c.x, base + 0.45, c.z, c.a, 0, 0, c.liv, c.flags, c.seed, way, 0);
  extra?.(M);
  M.flush();
}
// a: heading of the row in radians to the left from east; r: radius of a curve to the left, 0 straight
export function show(list, { x = 0, z = 0, a = 0, r = 0, lod = 0, flags = 1, liv = 'purple', add = false } = {}) {
  if (!add) row = [];
  for (const [i, k] of list.entries()) {
    const [name, l = liv] = k.split(':'),
      car = CARS[name],
      L = car.pitch / 2;
    const step = (d) => {
      if (r) a += d / r / 2;
      x += Math.cos(a) * d;
      z -= Math.sin(a) * d;
      if (r) a += d / r / 2;
    };
    step(-L);
    row.push({ name, lod, x, z, a, liv: livery[l], flags, seed: 0.13 + ((i * 0.37) % 1) });
    step(-L);
  }
}
export const put = (f) => (extra = f);
let now = 0;
T.transit.time = () => now;
T.transit.play = false; // nobody gets on here, so the game's own parts are not needed
const load = async (id) => {
  if (!T.transit.ready) await T.init();
  const l = T.transit.lines.find((q) => q.id === id);
  if (!l.course) {
    l.asked ??= T.ask('line', { line: id }).then((d) => l.take(d));
    await l.asked;
  }
  return l;
};
export async function line(id, s, o = {}) {
  const l = await load(id),
    p = l.course.at(typeof s === 'string' ? (s = l.stations.find((q) => q.en === s || q.th === s).s + (o.on || 0)) : s, []),
    left = o.left ?? 8,
    e = p[0] - p[3] * left,
    n = p[1] + p[2] * left,
    [x, z] = frameOf(e, n);
  O.x = x;
  O.z = z;
  lined = true;
  row = [];
  if (o.t !== undefined) now = o.t;
  await land.need?.(e, n, 400);
  eye.x = e - x;
  eye.z = -n - z;
  eye.yaw = 90 - Math.atan2(p[3], p[2]) / R - (o.turn ?? 0);
  // first once round for the land, then again: the height of the rails is read from it
  for (let i = 0; i < 400; i++) {
    pose();
    E.stream(E.camera.position, focus);
    await wait(15);
    if (i > 5 && land.ready(eye.x, eye.z) && E.idle()) break;
  }
  eye.y = (o.rail ?? true) ? T.railTop(l, s) : land.at(eye.x, eye.z);
  for (let i = 0; i < 500; i++) {
    pose();
    T.update(0, E.camera.position);
    await wait(20);
    if (i > 20 && T.settled()) break;
  }
  await look({ up: 1.7, pit: 0, far: 25, ...o, x: eye.x, z: eye.z, y: eye.y, yaw: eye.yaw });
  console.log(JSON.stringify(T.count()));
}
// beside a pier: await port('phiphi', 1, { off, along, up, turn, t }): so many metres out from the shore, turned from the way to the land
export async function port(id, i, o = {}) {
  if (!T.transit.ready) await T.init();
  while (!T.transit.boats) await wait(30);
  const v = T.transit.boats.find((q) => q.id === id),
    q = v.stations[i],
    c = Math.cos(q.out),
    s = Math.sin(q.out),
    off = o.off ?? 60,
    al = o.along ?? 0,
    e = q.E + c * off - s * al,
    n = q.N + s * off + c * al,
    [x, z] = frameOf(e, n);
  O.x = x;
  O.z = z;
  lined = true;
  row = [];
  if (o.t !== undefined) now = o.t;
  Object.assign(eye, {
    x: e - x,
    z: -n - z,
    y: 0,
    up: 2.5,
    pit: 0,
    far: 60,
    yaw: 90 - (Math.atan2(-s, -c) + (o.turn ?? 0) * R) / R,
  });
  for (let i = 0; i < 700; i++) {
    pose();
    E.stream(E.camera.position, focus);
    T.update(0, E.camera.position);
    await wait(20);
    if (i > 30 && land.ready(eye.x, eye.z) && E.idle() && T.settled()) break;
  }
  await look({ up: 2.5, ...o, x: eye.x, z: eye.z, y: 0, yaw: eye.yaw });
  console.log(JSON.stringify(T.count()));
}
// the clock when a boat lies at that pier, `later` seconds after it came
export function berth(id, i, later = 30, after = 3e7) {
  const v = T.transit.boats.find((q) => q.id === id),
    c = v.calls.find((c) => c.station === v.stations[i]);
  return after + ((c.come + later - v.since(0, after) + v.round) % v.round);
}
// on an airfield: await field('cnx', { s, left, up, turn, t }): metres along the main runway from the landing end and to its left
export async function field(id, o = {}) {
  if (!T.transit.ready) await T.init();
  while (!T.transit.fields) await wait(30);
  const f = T.transit.fields.find((q) => q.id === id),
    r = o.leave ? f.leave : f.land,
    s = o.s ?? 300,
    l = o.left ?? 40,
    e = o.at ? o.at[0] : r.a[0] + r.ux * s - r.uy * l,
    n = o.at ? o.at[1] : r.a[1] + r.uy * s + r.ux * l,
    [x, z] = frameOf(e, n);
  O.x = x;
  O.z = z;
  lined = true;
  row = [];
  if (o.t !== undefined) now = o.t;
  Object.assign(eye, { x: e - x, z: -n - z, y: 0, up: 2.5, pit: 0, far: 60, yaw: 90 - r.dir / R - (o.turn ?? 0) });
  for (let i = 0; i < 900; i++) {
    pose();
    E.stream(E.camera.position, focus);
    T.update(0, E.camera.position);
    await wait(20);
    if (i > 30 && f.ready && land.ready(eye.x, eye.z) && E.idle() && T.settled()) break;
  }
  await look({ up: 2.5, ...o, x: eye.x, z: eye.z, y: f.top(e, n), yaw: eye.yaw });
  console.log(JSON.stringify(T.count()));
}
/** the clock `x` seconds after a landing there, and after that of a plane of the kind, if one is named */
export function landing(id, x, kind = null, after = 3e7) {
  const f = T.transit.fields.find((q) => q.id === id);
  let no = Math.ceil(after / f.beat);
  while (!f.slot(no) || (kind && f.slot(no)[1] !== kind)) no++;
  return no * f.beat + x;
}
export async function meet(id, s, kind = null, after = 3e7) {
  const l = await load(id);
  if (typeof s === 'string') s = l.stations.find((q) => q.en === s || q.th === s).s;
  for (let t = after; t < after + 20000; t += 2) {
    let hit = false;
    l.each(t, s - 30, s + 30, (no, way) => (hit ||= !kind || l.kindOf(no) === kind));
    if (hit) return t;
  }
  return null;
}
export async function look(o = {}) {
  for (const k in o) if (k in eye) eye[k] = o[k];
  if (o.fov) E.camera.fov = o.fov;
  if (o.h) E.setHour(o.h);
  let still = 0;
  for (let i = 0; i < 900 && still < 4; i++) {
    pose();
    E.stream(E.camera.position, focus);
    await wait(15);
    still = E.idle() ? still + 1 : 0;
  }
  for (let i = 0; i < (o.n || 5); i++) {
    const d = pose();
    draw(o.dt || 0);
    E.frame(i ? o.dt || 0 : 0.016, focus, d);
    await wait(0);
  }
  console.log(JSON.stringify({ y: +E.camera.position.y.toFixed(1), transit: M.tally(), tris: E.stat.tris, calls: E.stat.calls }));
}
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
E.camera.fov = 50;
{
  const [e, n] = geo(100.35, 14.2),
    [x, z] = frameOf(e, n);
  O.x = x;
  O.z = z;
  eye.x = Math.round(e - x);
  eye.z = Math.round(-n - z);
  await land.need?.(e, n, 400);
  base = land.at(eye.x, eye.z);
}
Object.assign(window, {
  port,
  berth,
  line,
  meet,
  T,
  look,
  show,
  put,
  E,
  land,
  THREE,
  O,
  M,
  CARS,
  K,
  Shape,
  eye,
  X: eye.x,
  Z: eye.z,
  text,
});
document.title = 'ready';
