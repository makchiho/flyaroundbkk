// Yi Peng: on the evening of the full moon of the twelfth month (in November, or the last day of October) and on the evenings beside it, the people
// of Chiang Mai let lanterns of thin paper rise into the sky, by the thousand, and set small oil lamps along walls and gates. On other evenings only now and
// then one goes up. Seen from the streets, from the mountain and from the air.
// Which lantern hangs where is a function of the hour and of the clock of all players, so that everybody sees the same sky. Two draw calls for all lanterns,
// one for all lamps. update(dt, eye) from js/mods.js; here `force(0..1)` makes it a festival for tests.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { land } from '../../land/index.js';
import { geo, toScene } from '../../land/frame.js';
import * as people from '../../mod/people.js';
import { standing } from '../index.js';
import { clock } from '../../play/online/clock.js';
import { here } from '../../sky/index.js';
import { dayOf, heavens } from '../../sky/almanac.js';
import { dice } from '../kit/ruins.js';
import { lamps as light } from '../folk/lamps.js';
import { mirror } from '../../shade/mirror.js';
const { abs, cos, exp, floor, hypot, max, min, sin, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));

// ---- when ----
const moons = new Map();
/** the day of the full moon of the twelfth month of a year, in days since 2000 */
export function fullMoon(year) {
  if (!moons.has(year)) {
    let best = 0,
      day = 0;
    for (let d = dayOf(year, 10, 31); d <= dayOf(year, 11, 29); d++) {
      const { full } = heavens(18.79, 98.99, d, 20);
      if (full > best) [best, day] = [full, d];
    }
    moons.set(year, day);
  }
  return moons.get(year);
}
/** the viewer of places (js/th/view.js) has a level lawn */
export const floorOf = { at: (x, z) => land.at(x, z) };
/** tests: seconds of the clock to show instead of now */
export const when = { t: null };
let forced = null;
/** tests and festivals out of season: 0..1, null: by the calendar */
export const force = (k) => (forced = k);
/** how much of a festival a day is: 1 on the evening itself, less on the two beside it, a trace on all others */
export function festival(day) {
  if (forced !== null) return forced;
  const year = new Date(Date.UTC(2000, 0, 1) + day * 864e5).getUTCFullYear(),
    off = abs(day - fullMoon(year));
  return off === 0 ? 1 : off === 1 ? 0.7 : off === 2 ? 0.3 : 0.012;
}
const evening = (h) => ss(18.2, 19, h) * (1 - ss(22.6, 23.8, h)) + (h < 0.6 ? 0.05 : 0);

/** how much of the festival is on at this moment. Loy Krathong is the same evening, so Sukhothai asks as well */
export const tonight = () => evening(E.hour) * festival(here.day);

// ---- where they are let go: longitude, latitude, radius in metres, share ----
const SITES = [
  [98.99345, 18.78775, 30, 0.35], // the square before Tha Phae gate
  [99.004123, 18.787238, 20, 0.22], // the landing on the river below Nawarat bridge
  [99.0031, 18.7822, 30, 0.05], // the bank at the iron bridge
  [98.9866, 18.787, 40, 0.07], // Chedi Luang and the crossing by it
  [98.9813, 18.7886, 35, 0.05], // Phra Singh
  [98.9865, 18.7954, 50, 0.06], // the north gate
  [98.9882, 18.7812, 50, 0.05], // the south gate
  [98.9784, 18.7884, 50, 0.04], // the west gate
  [99.011, 18.7985, 400, 0.1], // villages round about
  [98.968, 18.77, 700, 0.06],
  [99.02, 18.772, 700, 0.07],
];
const COUNT = 5000,
  ROUND = 720, // seconds: after so long each lantern is let go again
  HELD = 16, // seconds in the hands of people, until the air in it is hot
  LIFE = 560, // ... and until the flame dies
  WAVES = 9; // so many times a round everybody at a place lets go at once
const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;
const ALL = (() => {
  const r = dice(1212),
    n = phone ? COUNT / 2 : COUNT,
    out = [];
  SITES.forEach(([lon, lat, R, share], s) => {
    for (let i = 0; i < n * share; i++) {
      const a = r() * 2 * PI, d = R * Math.sqrt(r()), wave = r() < 0.7; // prettier-ignore
      out.push({
        s, x: sin(a) * d, z: cos(a) * d,
        at: wave ? ((((r() * WAVES) | 0) + s * 0.37) / WAVES) * ROUND + r() ** 1.6 * 40 : r() * ROUND, // when in the round
        rank: r(), fast: 0.85 + r() * 0.4, seed: r() * 6.28, big: 0.86 + r() * 0.32, warm: r(),
      }); // prettier-ignore
    }
  });
  return out;
})();

// ---- what they look like ----
// a tall cylinder of tissue paper, a little wider above, with a domed top and an open mouth, stretched over a ring of bamboo; the flame hangs in the mouth
function shell(seg, near) {
  const P = [], U = [], I = [], prof = near ? [[0.27, 0], [0.285, 0.06], [0.31, 0.3], [0.33, 0.6], [0.335, 0.78], [0.3, 0.9], [0.2, 0.975], [0, 1]] : [[0.27, 0], [0.33, 0.62], [0.27, 0.93], [0, 1]]; // prettier-ignore
  prof.forEach(([r, y], j) => {
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * 2 * PI;
      // the paper sags between the seams
      const k = near ? 1 - 0.035 * abs(sin(a * 2)) * (1 - y) : 1;
      P.push(sin(a) * r * k, y, cos(a) * r * k);
      U.push(i / seg, y);
      if (j && i) {
        const c = j * (seg + 1) + i, b = c - seg - 1; // prettier-ignore
        I.push(b - 1, b, c, b - 1, c, c - 1);
      }
    }
  });
  if (near) {
    // the flame: two leaves crossed, marked by u = -1
    for (const a of [0, PI / 2]) {
      const b = P.length / 3, w = 0.055; // prettier-ignore
      for (const [x, y] of [[-w, 0.02], [w, 0.02], [w * 0.7, 0.12], [0, 0.23], [-w * 0.7, 0.12]]) (P.push(cos(a) * x, y, sin(a) * x), U.push(-1, y)); // prettier-ignore
      I.push(b, b + 1, b + 2, b, b + 2, b + 4, b + 4, b + 2, b + 3);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(U), 2));
  g.setIndex(I);
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  return g;
}
const VS = `
attribute vec2 aU;
attribute vec4 iP, iQ;  // where; size, glow, tilt, how far the paper is blown up
uniform float uPix;     // metres a pixel covers a metre from the eye
varying vec3 vC;
varying vec4 vU;
void main() {
  float d = distance(iP.xyz, cameraPosition), px = d * uPix, s = iQ.x;
  // far off none is smaller than a point of light; what it gains in size it loses in part in strength
  float wide = max(s, px * 1.7);
  vec3 p = position;
  p.xz *= mix(.62 + .3 * p.y, 1., iQ.w);
  float a = iP.w;
  p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
  p.x += p.y * iQ.z;
  p.z += p.y * iQ.z * .6;
  vU = vec4(aU, iQ.y * pow(s / wide, 1.15), smoothstep(8., 60., d));
  vC = p;
  vec4 v = viewMatrix * vec4(iP.xyz + p * wide, 1.);
  gl_Position = projectionMatrix * v;
}`;
const FS = `
uniform float uRefl;
varying vec3 vC;
varying vec4 vU;
void main() {
  vec3 c;
  if (vU.x < -.5) c = mix(vec3(9., 5.2, 1.9), vec3(9., 2.6, .4), smoothstep(.1, .24, vU.y));
  else {
    // lit from the flame in its mouth: nearly white at the hem, deep orange under the crown; seams and creases of the paper
    float y = vU.y, seam = abs(fract(vU.x * 4.) - .5) * 2., fold = sin(vU.x * 75. + y * 9.) * .5 + sin(y * 31. + vU.x * 21.) * .5;
    float k = (.42 + 1.9 * exp(-y * 2.6)) * (1. - .42 * smoothstep(.93, 1., seam) * (1. - vU.w)) * (1. + .12 * fold * (1. - vU.w));
    c = mix(vec3(1., .17, .018), vec3(1., .43, .10), exp(-y * 2.4)) * k * 1.15;
    c *= gl_FrontFacing ? 1. : 1.5;
    if (y < .035 && vU.w < .5) c = vec3(.10, .05, .02) * (1. - vU.w);
  }
  c *= vU.z;
  // a flame is far brighter than a screen can show: the river, which gives back a tenth of it, shows that
  gl_FragColor = vec4(c * (uRefl < -.5 ? 5. : 1.), 1.);
}`;
// the oil lamps: a clay cup with a flame, and the light it throws on what it stands on
const CUP_FS = `
varying vec3 vC;
varying vec4 vU;
void main() {
  vec3 c = vU.x < -.5 ? mix(vec3(8., 4.4, 1.3), vec3(7., 1.9, .25), smoothstep(.9, 2., vC.y)) : vec3(.30, .11, .04) * (.25 + 1.6 * smoothstep(.2, 1., vC.y));
  gl_FragColor = vec4(c * vU.z, 1.);
}`;
function cup() {
  const P = [], U = [], I = [], n = 6; // prettier-ignore
  [[0.55, 0], [1, 0.8], [0.7, 0.74]].forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI; P.push(sin(a) * r, y, cos(a) * r); U.push(0, y); if (j && i) { const c = j * (n + 1) + i, b = c - n - 1; I.push(b - 1, b, c, b - 1, c, c - 1); } } }); // prettier-ignore
  for (const a of [0, PI / 2]) { const b = P.length / 3; for (const [x, y] of [[-0.22, 0.8], [0.22, 0.8], [0.26, 1.2], [0, 2.3], [-0.26, 1.2]]) (P.push(cos(a) * x, y, sin(a) * x), U.push(-1, y)); I.push(b, b + 1, b + 2, b, b + 2, b + 4, b + 4, b + 2, b + 3); } // prettier-ignore
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(U), 2));
  g.setIndex(I);
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  return g;
}

let sets = null;
const uPix = { value: 0.001 };
function layer(g, most, fs) {
  const data = ['iP', 'iQ'].map((k) => {
    const b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, b);
    return b;
  });
  const m = new THREE.Mesh(g, E.moving(E.mat(VS, fs, { uPix, uRefl: mirror.uRefl }, { side: THREE.DoubleSide })));
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.visible = false;
  m.name = 'yi peng';
  E.scene.add(m);
  let n = 0;
  return {
    m,
    clear: () => (n = 0),
    put(x, y, z, turn, size, glow, tilt, full) {
      if (n === most) return;
      data[0].array.set([x, y, z, turn], n * 4);
      data[1].array.set([size, glow, tilt, full], n++ * 4);
    },
    done() {
      g.instanceCount = n;
      m.visible = n > 0;
      if (n) for (const b of data) (b.clearUpdateRanges(), b.addUpdateRange(0, n * 4), (b.needsUpdate = true));
    },
  };
}
// ---- the places in scene metres: worked out again when the scene shifts or the land arrives ----
let sites = null,
  stale = 0;
hooks.shift.push(() => ((sites = null), (stale = 0)));
function place() {
  sites = SITES.map(([lon, lat]) => {
    const [x, z] = toScene(...geo(lon, lat));
    return { x, z, y: floorOf.at(x, z) };
  });
}
/** the places that stand, which say where their lamps and lanterns are (P.festival); the viewer puts its own here */
export const stand = { all: () => standing.values() };
const cupsOf = []; // [x, y, z] in scene metres
const states = []; // of each place with rings: seconds since the lantern of each ring was taken up, -1: none
const held = new Map(); // lantern -> [x, y, z, free, state, number of the ring]: whose hands it leaves; free: nobody is seen holding it, it comes up out of the crowd
// The lanterns of a place that says where people hold one: a ring holds one at a time, the others go up from among the guests
function deal(s, rings, crowd, state) {
  rings.forEach((q, i) => q.push(false, state, i));
  const busy = rings.map(() => -99),
    r = dice(77 + s);
  for (const o of ALL.filter((o) => o.s === s).sort((a, b) => a.at - b.at)) {
    const k = busy.findIndex((t) => o.at > t + HELD + 7);
    if (k >= 0) {
      busy.push(...busy.splice(k, 1).map(() => o.at));
      const [q] = rings.splice(k, 1);
      rings.push(q);
      held.set(o, q);
    } else if (crowd.length) {
      const [x, y, z, R] = crowd[floor(r() * crowd.length)], a = r() * 2 * PI, d = R * Math.sqrt(r()); // prettier-ignore
      held.set(o, [x + sin(a) * d, y, z + cos(a) * d, true]);
    }
  }
}
let heard = '';
function hear() {
  const all = [...stand.all()].filter((p) => p.rows.festival && p.state === 'on'),
    sign = all.map((p) => [p.tag, ...p.at, p.y0]).join();
  if (sign === heard) return;
  heard = sign;
  lit = -1;
  part();
  cupsOf.length = 0;
  held.clear();
  states.length = 0;
  for (const p of all) {
    const to = ([x, y, z]) => ((q) => [q[0], y + p.y0, q[1]])(p.toScene(x, z));
    cupsOf.push(...(p.rows.festival.lamps || []).map(to));
    const { rings, crowd = [] } = p.rows.festival,
      s = rings ? sites.findIndex((q) => hypot(q.x - p.at[0], q.z - p.at[1]) < 60) : -1;
    if (s < 0) continue;
    p.rows.festival.site = s;
    states.push((p.rows.festival.state = rings.map(() => -1)));
    deal(s, rings.map(([x, z, y = 0]) => to([x, y, z])), crowd.filter((q) => q[2] > 1).map(([x, z, , r, y = 0]) => [...to([x, y, z]), r]), states.at(-1)); // prettier-ignore
  }
}
// those who come for the evening alone: they are there from dusk until the last lamps go out
const guests = new Set();
let share = 0;
function part() {
  for (const k of guests) people.remove(k);
  guests.clear();
  share = 0;
}
function gather(k) {
  const want = k > 0.25 ? (k > 0.65 ? 1 : 0.5) : 0;
  if (want === share) return;
  part();
  share = want;
  if (!want) return;
  const few = E.Q.near < 2000 ? 0.6 : 1;
  for (const p of stand.all()) {
    const seats = p.rows.festival?.seats;
    if (seats && p.state === 'on') {
      const key = p.id + ':feast';
      guests.add(key);
      people.seat(key, seats.filter((q, i) => ((q[5] ?? i) * 7) % 10 < 10 * want * few).map(([x, y, z, t, kind]) => ((q) => [q[0], -q[1], y - 0.47 + p.y0, facing(p, t), kind])(p.toScene(x, z)))); // prettier-ignore
    }
    if (p.rows.festival?.crowd && p.state === 'on')
      p.rows.festival.crowd.forEach(([x, z, n, r, h, turn], i) => {
        const key = p.id + ':feast' + i,
          [X, Z] = p.toScene(x, z),
          m = Math.round(n * want * few);
        if (m < 1) return;
        guests.add(key);
        people.crowd(key, X, -Z, (h ?? p.ground(x, z)) + p.y0, m, r, turn === undefined ? undefined : facing(p, turn));
      });
  }
}
// a turn in a place, as js/mod/people.js counts it
const facing = (p, turn) => ((a) => Math.atan2(-cos(a), sin(a)))((turn * PI) / 180 + p.site.turn);
let lit = -1;

/** where lantern o is t seconds into the round: writes x, y, z, glow, tilt, how full, or gives false when it is not there */
const at = { near: 0, floor: 0, x: 0, y: 0, z: 0, glow: 0, tilt: 0, full: 0 };
function fly(o, t) {
  let a = t - o.at;
  a -= floor(a / ROUND) * ROUND;
  if (a > LIFE) return false;
  // where a place has people for it, they start from their hands
  const ring = held.get(o),
    p = sites[o.s],
    X = ring ? ring[0] : p.x + o.x,
    Z = ring ? ring[2] : p.z + o.z,
    u = max(0, a - HELD) * o.fast,
    // slowly off the hands, then a steady climb that tires with the flame
    h = 1.3 * (u - 6 * (1 - exp(-u / 6))) * (1 - 0.32 * (u / LIFE)),
    // a night breeze from the mountain, stronger higher up; each finds its own way in it
    w = (u * 0.35 + (h * h) / 900) * (0.45 + 1.1 * o.warm),
    q = o.seed,
    // and so they fan out over the whole sky instead of going up as one pillar
    c = cos(0.37 + (o.rank * 7.3 - floor(o.rank * 7.3) - 0.5) * 1.9),
    d = sin(0.37 + (o.rank * 7.3 - floor(o.rank * 7.3) - 0.5) * 1.9),
    wide = min(70, h * 0.24);
  at.x = X + w * c + sin(u * 0.021 + q) * wide + sin(u * 0.31 + q * 3) * min(0.5, h * 0.1);
  at.z = Z + w * d + cos(u * 0.017 + q * 2) * wide + cos(u * 0.27 + q) * min(0.5, h * 0.1);
  // held by the hoop at the height of the chest, then over their heads
  if (ring?.[4] && a < HELD + 14 && !(ring[4][ring[5]] >= 0 && ring[4][ring[5]] < a)) ring[4][ring[5]] = a;
  at.near = h;
  at.floor = ring ? ring[1] : p.y;
  at.y = (ring ? ring[1] : p.y) + mix(0.95, 1.5, ss(HELD * 0.6, HELD, a)) + h + 0.04 * sin(a * 1.3 + q);
  at.full = ss(0, HELD * 0.8, a);
  const flicker = 1 + 0.07 * sin(a * 7.3 + q * 9) + 0.05 * sin(a * 13.1 + q * 4);
  at.glow = mix(0.35, 1, at.full) * flicker * (1 - ss(LIFE * 0.8, LIFE, a)) * mix(0.8, 1.15, o.warm);
  at.tilt = 0.09 * sin(a * 0.7 + q) * min(1, h);
  return true;
}
/** seconds since they last let go all at once at place s (js/sound/lanterns.js) */
export const risen = (s, t) => ((((t - HELD - ((s * 0.37) / WAVES) * ROUND) % (ROUND / WAVES)) + ROUND / WAVES) % (ROUND / WAVES));
let since = 0;
export function update(dt, eye) {
  const k = tonight();
  // Chiang Mai lies at 18.79 north, 98.99 east; from 30 km away nothing of it is seen any more
  const north = abs(here.lat - 18.79) < 0.3 && abs(here.lon - 98.98) < 0.3,
    // lamps and guests are for every place that has them (P.festival), the lanterns for Chiang Mai alone
    near = k > 0 && (north || [...stand.all()].some((p) => p.rows.festival && p.state === 'on'));
  if (!near) {
    if (sets) for (const s of sets) s.m.visible = false;
    light.held.length = 0;
    if (guests.size) part();
    lit = -1;
    return;
  }
  sets ??= [layer(shell(16, true), 260, FS), layer(shell(6, false), ALL.length, FS), layer(cup(), 1600, CUP_FS)];
  if (!sites || (stale -= dt) < 0) (place(), hear(), gather(k), (stale = 3));
  uPix.value = (2 * Math.tan((E.camera.fov * PI) / 360)) / max(300, innerHeight);
  const [full, far, cups] = sets,
    t = (when.t ?? clock.time()) % (ROUND * 1000);
  full.clear();
  far.clear();
  for (const s of states) s.fill(-1);
  light.held.length = 0;
  for (const o of ALL) {
    if (!north) break;
    if (o.rank > k || !fly(o, t)) continue;
    const d = hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
    // it lights the faces of those who hold it, and for a moment those it leaves behind
    if (d < 24 && at.near < 5) light.held.push([at.x, at.y + 0.25, at.z, at.floor, 1.5 * at.glow * (1 - at.near / 5)]);
    (d < 70 ? full : far).put(at.x, at.y, at.z, o.seed, 1.05 * o.big, at.glow, at.tilt, at.full);
  }
  full.done();
  far.done();
  // the lamps flicker, all of them written anew ten times a second
  if ((since += dt) < 0.1 && lit === k) return;
  since = 0;
  lit = k;
  cups.clear();
  if (k > 0.2)
    for (let i = 0; i < cupsOf.length; i++) {
      const [x, y, z] = cupsOf[i];
      if (hypot(x - eye.x, z - eye.z) < 900) cups.put(x, y, z, i, 0.055, 0.75 + 0.35 * sin(t * (5 + (i % 5)) + i * 2.4) ** 2, 0, 1); // prettier-ignore
    }
  cups.done();
}
