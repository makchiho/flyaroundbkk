// Moving things: road traffic, trains on the elevated lines, boats on the river.
//   sim.js decides who is where on the streets around the eye; net.js is the street graph; models.js, shade.js and fleet.js draw the vehicles;
//   lights.js throws their light on the road; flow.js carries the streams in the distance; river.js is everything afloat.
import { cleared } from './extras/ground.js';
import { kept } from './th/pads.js';
import * as THREE from 'three';
import { G, alt, mat, cells, Q, scene, S, GX, GY, renderer, hour, camera } from './engine.js';
import { COMMON } from './glsl.js';
import { LM_FS } from './lmshade.js';
import { Build, M } from './build.js';
import { calm, hooks, later } from './hooks.js';
import { MODELS, modelOf } from './traffic/models.js';
import * as fleet from './traffic/fleet.js';
import * as net from './traffic/net.js';
import * as sim from './traffic/sim.js';
import * as lights from './traffic/lights.js';
import * as flow from './traffic/flow.js';
import * as river from './traffic/river.js';
import { settled, hero, heroReady, inDistrict } from './traffic/hero.js';
import { home, O } from './land/frame.js';
import { here } from './sky/index.js';
import * as closed from './traffic/closed.js';
import * as mouths from './traffic/mouths.js';
import * as express from './traffic/express.js';
import { yards } from './traffic/yards.js';
import { clock } from './play/online/clock.js';
import { mixOf, day } from './traffic/region.js';
import { now as weather } from './mod/weather.js';
export { net, sim, parked, river, express };
export let count = 0;

const { inst, lay, flush } = fleet;

// ---- parked cars along the small streets ----
const parked = new Map();
hooks.shift.push((dx, dz) => {
  for (const P of parked.values()) for (const v of P) ((v.x += dx), (v.z += dz));
  at = waking = parking = null;
  if (tying) (sim.untie(), (tying = null), (loose = true));
  if (been) ((been.x += dx), (been.z += dz));
});
// Where the real kerb is known, keep to it: gives the sideways offset for a vehicle standing `gap` metres from the kerb,
// or null when there is no kerb within reach and it would stand in the road
function kerb(x, y, nx, ny, side, o, gap) {
  if (!inDistrict(x + nx * o, y + ny * o)) return o;
  const up = (d) => hero.isRaised(x + nx * d, -(y + ny * d));
  if (up(0)) return null;
  for (let d = 1; d < 9; d += 0.5) if (up(side * d)) return d > gap + 1.2 ? side * (d - gap) : null;
  return null;
}
// a few streets at a time: a full square of them takes up to 10 ms
function* park(cell, small) {
  const [ox, oy] = net.centre(cell),
    out = [];
  let s = cell.cx * 7919 + cell.cy * 104729;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (const L of small) {
    if (L.f & (4 | 8 | 128)) continue;
    yield;
    const n = L.x.length,
      at = [ox + L.x[n >> 1] + O.x, oy + L.y[n >> 1] - O.z];
    const there = mixOf(...at);
    if (there?.only === 'none') continue; // an island where nothing drives
    const p = L.c < 5.5 ? 0.5 : 0.3,
      half = L.w / 2,
      // out of Bangkok there is a verge: in a lane a car stands on that, one here and one there
      verge = !!there && L.w < 7,
      // a car leaves 2.5 m to drive through: in a small soi it stands half on the pavement
      by = verge ? Math.max(half + 0.45, 3.5 - half) : Math.max(half - 0.55, 3.4 - half),
      long = L.room ? L.x.reduce((s, x, i) => (i ? s + Math.hypot(x - L.x[i - 1], L.y[i] - L.y[i - 1]) : 0), 0) : 0,
      // how far to that side the next house stands, `at` metres along; js/soi.js looks 1.3 m past the edge of the road and no further
      open = (side, at) => {
        if (!L.room) return 99;
        const k = Math.min(L.room.length / 2 - 1, Math.round((at / (long || 1)) * (L.room.length / 2 - 1)));
        return side > 0 ? L.room[k * 2 + 1] : -L.room[k * 2];
      };
    let taken = 0; // the side where cars stand: on both only where a third one fits between them
    for (const side of [1, -1]) {
      if (r() > (L.c < 5.5 ? 0.75 : 0.5)) continue;
      let next = 9 + r() * 12;
      for (let i = 1, d = 0; i < n; i++) {
        const dx = L.x[i] - L.x[i - 1],
          dy = L.y[i] - L.y[i - 1],
          l = Math.hypot(dx, dy);
        while (next < d + l) {
          const t = next - d;
          next += 5.6 + r() * 1.2 + (r() < 0.25 ? 14 * r() : 0);
          if (r() > p || t < 4 || l - t < 4) continue;
          const moto = r() < (verge ? 0.5 : 0.22),
            f = sim.outfit(5, moto, true, there),
            x = ox + L.x[i - 1] + (dx / l) * t,
            y = oy + L.y[i - 1] + (dy / l) * t,
            o = kerb(x, y, -dy / l, dx / l, side, side * (moto ? half - 0.2 : by), moto ? 0.7 : 1.15);
          if (there?.only === 'bikes' && !moto) continue;
          if (o === null || cleared(x - (dy / l) * o, y + (dx / l) * o)) continue;
          // now and then a street kitchen on its side-car, drawn up along the kerb
          const stall = moto && r() < 0.12;
          if (!moto) {
            if ((!verge && by > half + 0.2) || (taken === -side && (verge || L.w < 6.2))) continue;
            if (verge && open(side, d + t) < half + 1.2) continue;
            taken ||= side;
            if (verge) next += 12 + r() * 30;
          }
          // (every field from the start and in one order, or the browser keeps them in slow tables)
          out.push({
            k: f.k,
            m: stall ? 'cart' : f.m,
            vr: f.vr ?? 0,
            col: f.col,
            sd: f.sd,
            tone: f.k === 'moto' ? 0 : (f.tone ?? 0),
            x: x - (dy / l) * o,
            z: -(y + (dx / l) * o),
            a: Math.atan2(dy, dx) + (side < 0 ? Math.PI : 0) + (moto && !stall ? side * 1.1 : (r() - 0.5) * 0.04),
            // on a hill it leans with the road, unless it stands across it
            y: L.g ? L.g[i - 1] + ((L.g[i] - L.g[i - 1]) * t) / l + 0.042 : undefined,
            pitch: L.g && !(moto && !stall) ? Math.atan((L.g[i] - L.g[i - 1]) / l) * side : 0,
            fl: 0,
            rider: undefined,
            taken: false,
          });
          net.mould(out[out.length - 1], 'parked', 'vr tone');
          const v = out[out.length - 1]; // where it stands counts too, not only the middle of its road: else it sticks in the wall of a temple
          if (closed.on(x + O.x, y - O.z) || !kept(x + O.x, y - O.z, 'parked') || !kept(v.x + O.x, -v.z - O.z, 'parked'))
            out.pop(); // only now: the dice of all the others must not change
        }
        d += l;
      }
    }
  }
  parked.set(cell.key, out);
  apart(cell.key);
}
// Poles, stalls and signs come on their own (js/th/roadside), before the cars or after them: whoever would stand in one is not there.
const stuff = new Map(), // key -> squares of BIN metres -> [x, z, radius, ...] in country metres of what reaches a car whose middle is there
  BIN = 16,
  square = (x, z) => Math.floor(x / BIN) * 1048576 + Math.floor(z / BIN);
function apart(key) {
  const P = parked.get(key),
    bins = stuff.get(key);
  if (!P || !bins) return;
  for (let i = P.length - 1; i >= 0; i--) {
    const v = P[i],
      c = Math.cos(v.a),
      s = Math.sin(v.a),
      [hl, hw] = v.k === 'moto' ? [1.1, 0.5] : [2.75, 1.1],
      all = bins.get(square(v.x + O.x, v.z + O.z));
    if (!all) continue;
    for (let k = 0; k < all.length; k += 3) {
      const dx = all[k] - v.x - O.x,
        dz = all[k + 1] - v.z - O.z;
      if (Math.abs(dx * c - dz * s) > hl + all[k + 2] || Math.abs(dx * s + dz * c) > hw + all[k + 2]) continue;
      P.splice(i, 1);
      break;
    }
  }
}
hooks.stuff.push((key, { posts, boxes }) => {
  const bins = new Map(),
    put = (x, z, r) => {
      const far = (r + 2.75) * 1.42; // to the corner of a car that stands askew
      for (let i = Math.floor((x - far) / BIN); i <= (x + far) / BIN; i++)
        for (let j = Math.floor((z - far) / BIN); j <= (z + far) / BIN; j++) {
          const k = i * 1048576 + j;
          bins.has(k) ? bins.get(k).push(x, z, r) : bins.set(k, [x, z, r]);
        }
    };
  for (let k = 0; k < posts.length; k += 5) put(posts[k] + O.x, posts[k + 1] + O.z, posts[k + 2]);
  // a box counts as round, of its middle size: a rail along the road does not clear the whole of it
  for (let k = 0; k < boxes.length; k += 7) put(boxes[k] + O.x, boxes[k + 1] + O.z, (boxes[k + 2] + boxes[k + 3]) / 2);
  stuff.set(key, bins);
  apart(key);
});

// ---- streets closed to traffic at certain hours ----
// a street is closed when its whole length lies on the line: both ends and the middle
const there = (e, i) => closed.on(e.X[i] + O.x, e.Y[i] - O.z),
  isShut = (e) => !!(there(e, 0) && there(e, e.X.length - 1) && there(e, e.X.length >> 1));
closed.onChange.push(() => {
  const changed = sim.close(isShut);
  shuts = true;
  parking = null;
  if (!changed) return;
  mouths.place();
  // nobody stays parked there, and in the morning they are back, each where it was
  for (const e of changed) if (!e.shut) parked.delete(e.cell.key);
  for (const P of parked.values())
    for (let i = P.length - 1; i >= 0; i--) if (closed.on(P[i].x + O.x, -P[i].z - O.z, 9)) P.splice(i, 1);
});
let asked = 0;
function hours(dt) {
  if ((asked -= dt) > 0) return;
  asked = 1.5;
  closed.tick(hour, clock.date().weekday, here.day); // a feast goes by the day the sky shows
}

// ---- set-up and streaming ----
const small = new Map(); // decoded minor streets, by cell, folded into one array each: the city has some fifty thousand of them
const fold = (list) => {
  const size = (L) => 7 + L.x.length * (L.g ? 3 : 2) + (L.room?.length || 0),
    a = new Float32Array(list.reduce((n, L) => n + size(L), 0));
  let o = 0;
  for (const L of list) {
    a.set([L.x.length, L.w, L.c, L.f, L.cf, L.g ? 1 : 0, L.room?.length || 0], o);
    a.set(L.x, o + 7);
    a.set(L.y, o + 7 + L.x.length);
    if (L.g) a.set(L.g, o + 7 + L.x.length * 2);
    if (L.room) a.set(L.room, o + size(L) - L.room.length);
    o += size(L);
  }
  return a;
};
const unfold = (a) => {
  const out = [];
  for (let o = 0; o < a.length;) {
    const [n, w, c, f, cf, hilly, free] = a.subarray(o, o + 7);
    o += 7;
    const row = (k) => Array.from(a.subarray(o + k * n, o + k * n + n));
    out.push({ x: row(0), y: row(1), w, c, f, cf, ...(hilly && { g: row(2) }) });
    o += (hilly ? 3 : 2) * n;
    if (free) out.at(-1).room = a.slice(o, (o += free));
  }
  return out;
};
let seen = null;
const density = () => sim.busy((day.h = hour)) * (Q.near < 2000 ? 0.5 : 1);
export function init() {
  lights.init();
  flow.init(Q.near < 2000);
  fleet.init();
  river.init(inst, lay, flush);
  trainInit();
  hooks.cell.push((cell, D) => {
    if (cell.cars.length || D.g)
      later(() => {
        if (cells.get(cell.key) !== cell) return;
        small.set(cell.key, fold(net.minor(D)));
        flow.put(cell.key, flow.slots(cell));
      });
  });
  hooks.drop.push((c) => {
    small.delete(c.key);
    parked.delete(c.key);
    parking = null;
    stuff.delete(c.key);
    flow.drop(c.key);
    if (comes === c.key) coming = null;
    sim.exit(c.key);
  });
  hooks.hour.push(() => (seen = null));
  // the lamps of the district's signals keep time with the cars
  heroReady.then(() => sim.stops.push(...(hero?.data?.props?.shelter || []).map(({ x, y }) => ({ x, y })))).catch(() => {});
  heroReady.then(() => hero && import('./hero/furniture.js').then((m) => m.setClock?.(() => sim.clock))).catch(() => {});
}
// metres to the nearest of a cell's roads that run far beyond it
const longs = new WeakMap(); // the list of its lines -> those
function beyond(c, eye) {
  let l = longs.get(c.cars);
  if (!l) longs.set(c.cars, (l = c.cars.filter((L) => L.c < 4.5 && !(L.f & 64) && [L.x, L.y].some((a) => a.some((v) => Math.abs(v) > S / 2 + 60))))); // prettier-ignore
  let best = 1e9;
  const [ox, oy] = l.length ? net.centre(c) : [0, 0];
  for (const { x, y } of l)
    for (let i = 1; i < x.length; i++) {
      const ax = x[i - 1] + ox - eye.x,
        ay = y[i - 1] + oy + eye.z,
        dx = x[i] - x[i - 1],
        dy = y[i] - y[i - 1],
        t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + dx * t, ay + dy * t));
    }
  return best;
}
// the simulated circle: wide enough that a car leaving it is only a few pixels long
export let reach = 0;
let at = null,
  leapt = true; // the eye has come from somewhere else, not driven or flown here
let loose = false, // streets have come or gone and are not tied together yet
  shutting = false, // they are, but it is not known yet which of them are closed
  other = false, // and who drives where has to be settled anew
  coming = null, // the square that is being let in, bit by bit
  comes = '', // its key
  tying = null, // the crossings, the same way
  waking = null, // and the streets that wake up or go to sleep round the eye
  parking = null, // and what is parked in one square
  shuts = true, // there was a closed street about when that was last looked at
  been = null, // where the eye was a picture ago
  squares = 0,
  busy = false; // more of them may wait to be let in
const looked = new THREE.Vector3(1e9, 0, 0);
// goes on with one of those four for as long as a picture may lend; true: it is done
function some(work) {
  const until = performance.now() + 1.2;
  do if (work.next().done) return true;
  while (performance.now() < until);
  return false;
}
// Which streets are closed. Only where there is one within 2.5 km: no street is let in from further off
function shutter(eye) {
  shutting = false;
  other = true;
  const now = closed.lines().some((l) => closed.off(l, eye.x + O.x, -eye.z - O.z) < 2500);
  if (!now && !shuts) return;
  shuts = now;
  if (sim.close(isShut) || now) mouths.place();
}
function stream(eye, dens) {
  const high = alt();
  reach = high > 1100 ? 0 : Math.min(650, 430 + high * 0.5) * (Q.near < 2000 ? 0.7 : 1);
  if (!settled) return 0;
  // Under way one thing at a time, and each of them bit by bit: a square of streets that comes or goes, the crossings that follow from it, what is
  // closed, its parked cars, who drives where. Together they take as long as three pictures do. After a landing all at once: nobody sees it
  // stand still then
  // (nor after a cut of a scene, which is seen: there it goes on bit by bit)
  const jump = !been || (Math.hypot(been.x - eye.x, been.z - eye.z) > 60 && !(calm.on && !calm.dark));
  (been ??= new THREE.Vector3()).copy(eye);
  if (jump) {
    if (coming) for (; !coming.next().done;);
    if (coming || tying) loose = true;
    if (waking) at = null;
    if (tying) sim.untie();
    coming = tying = waking = parking = null;
  } else if (waking) {
    if (some(waking)) waking = null;
    return 0;
  } else if (parking) {
    if (some(parking)) parking = null;
    return 0;
  } else if (coming) {
    if (some(coming)) coming = null;
    return 0;
  } else if (tying) {
    if (some(tying)) ((tying = null), (shutting = true));
    return 0;
  } else if (shutting) {
    shutter(eye);
    return 0;
  }
  let change = false;
  // (which of them are in reach changes only with a few metres, or when one has been loaded or let go)
  const look = jump || busy || small.size !== squares || Math.hypot(looked.x - eye.x, looked.z - eye.z, looked.y - reach) > 8;
  if (look) looked.set(eye.x, reach, eye.z);
  squares = small.size;
  busy = false;
  if (look)
    for (const [k, c] of cells) {
      if (!small.has(k)) continue;
      const dx = Math.max(0, Math.abs(c.mid.x - eye.x) - S / 2),
        dz = Math.max(0, Math.abs(c.mid.z - eye.z) - S / 2),
        // a long road lies in the cell of its middle, and can pass here all the same
        d = Math.min(Math.hypot(dx, dz), Math.hypot(dx, dz) < 1500 ? beyond(c, eye) : 1e9),
        inn = net.edges.has(k);
      if (!inn && reach && d < reach + 100) {
        coming = sim.entering(c, unfold(small.get(k)));
        comes = k;
        if (jump) coming = void [...coming];
        change = true;
      } else if (inn && (!reach || d > reach + 420)) {
        sim.exit(k, true);
        change = true;
      }
      if (change && !jump) {
        loose = busy = true;
        return 0;
      }
    }
  // once for all that came and went together
  if (jump) {
    if (change || loose || shutting) {
      sim.relink();
      shutter(eye);
    }
    loose = false;
  } else if (loose) {
    loose = false;
    tying = sim.relinking();
    return 0;
  }
  // cars are parked along the kerbs, so those have to be there first
  if (!hero || hero.built !== false || !home())
    for (const k of net.edges.keys())
      if (!parked.has(k)) {
        parking = park(cells.get(k), unfold(small.get(k)));
        if (!jump) return 0;
        for (; !parking.next().done;);
        parking = null;
      }
  if (!other && at && Math.hypot(at.x - eye.x, at.z - eye.z, (at.y - eye.y) * 0.8) < 45) return 0;
  leapt = !at || Math.hypot(at.x - eye.x, at.z - eye.z) > 400;
  at = eye.clone();
  other = false;
  if (jump || leapt) return sim.focus(eye.x, -eye.z, reach, dens);
  waking = sim.focusing(eye.x, -eye.z, reach, dens);
  return 0;
}
// how far above the plan's level the asphalt lies: a few centimetres in the city, none in the measured district but for its humps
export const tarmac = (x, y, h) => (h < 0.6 && hero?.built && inDistrict(x, y) ? hero.swell(x, y) + 0.004 : 0.042);
// the same for one vehicle after the other: x, y and h in q, and the answer there as well. The two it asks are taken out of their file once: asked for
// through it, the browser cannot build them into this, and every number handed on is an object
const road = new Float64Array(4);
let inside = null,
  swell = null;
function level(q) {
  q[3] = 0.042;
  if (q[2] < 0.6 && inside?.(q[0], q[1])) (swell(q), (q[3] += 0.004));
}
const frustum = new THREE.Frustum(),
  pm = new THREE.Matrix4(),
  sides = new Float64Array(24); // of what the lens sees: six planes, as plain numbers
const inView = (x, y, z, r) => {
  for (let i = 0; i < 24; i += 4) if (sides[i] * x + sides[i + 1] * y + sides[i + 2] * z + sides[i + 3] < -r) return false;
  return true;
};
// The parked ones in reach, of all the thousands: looked through again after a few metres, or when one has come or gone
let about = [],
  where = new Float64Array(0), // x and z of each, side by side: a thousand and a half are looked through in every picture
  from = { x: 1e9, z: 0, n: 0 };
function around(eye) {
  let n = parked.size * 1e6;
  for (const P of parked.values()) n += P.length;
  if (n === from.n && (from.x - eye.x) ** 2 + (from.z - eye.z) ** 2 < 144) return about;
  from = { x: eye.x, z: eye.z, n };
  about = [];
  for (const P of parked.values()) for (const v of P) if ((v.x - eye.x) ** 2 + (v.z - eye.z) ** 2 < 495 ** 2) about.push(v);
  if (where.length < about.length * 2) where = new Float64Array(about.length * 3);
  about.forEach((v, i) => ((where[2 * i] = v.x), (where[2 * i + 1] = v.z)));
  return about;
}
const fwd = new THREE.Vector3();
// would nobody notice what comes or goes at x, y (north)? Far enough off, or behind the lens and not so near that it was there a moment ago
const lens = new Float64Array(5), // x, y, where it points, and how far is far enough, squared
  unseen = (x, y) => {
    const dx = x - lens[0],
      dy = y - lens[1],
      d = dx * dx + dy * dy;
    return d > lens[4] || (d > sim.seen.NEAR ** 2 && dx * lens[2] + dy * lens[3] < 0);
  };
// Whatever is not of the simulation and stands or drives about all the same: vehicles that players left or steer (js/play/vehicles.js).
// f(show, eye, dt) is asked every frame and calls show(model, d2, x, y, z, heading, colour, variant + 8 * tone, pitch, roll, spin, flags + seed,
// clear metres ahead + v / 30, bare): bare gives light and shadow only, for what draws itself
export const strays = [];
export let lag = 0; // how far the simulation is behind the picture, seconds
let rolled = false;
// what is about, by distance: three bands of those that drive, two of those that stand. Written over in every picture and counted, never emptied: an
// empty list gives its memory back and has to grow again
const near = [[], [], []],
  still = [[], []],
  nears = new Int32Array(3),
  stills = new Int32Array(2),
  from0 = new Float64Array(3), // the eye, x and z, and how far one looks, squared
  sort = (v) => {
    const dx = v.x - from0[0],
      dy = v.y + from0[1],
      d2 = dx * dx + dy * dy;
    if (d2 > from0[2]) return;
    const b = d2 < 40000 ? 0 : d2 < 230400 ? 1 : 2;
    near[b][nears[b]++] = v;
  },
  // nothing is held behind the last one that counts
  trim = (l, n) => {
    for (let i = n; i < l.length && l[i]; i++) l[i] = null;
  };
let n = 0; // so many in lights.list
const show = (k, d2, x, y, z, a, col, look, pitch, roll, spin, fl, ahead = 40, bare = false) => {
  if (!bare) fleet.put(k, d2, x, y, z, a, col, look, pitch, roll, spin, fl);
  if (n >= lights.MAX || MODELS[k].afloat) return;
  const { list } = lights,
    i = n++ * 8;
  list[i] = x;
  list[i + 1] = y;
  list[i + 2] = z;
  list[i + 3] = a;
  list[i + 4] = lights.KIND[k];
  list[i + 5] = fl;
  list[i + 6] = Math.tan(pitch);
  list[i + 7] = 1 + ahead;
};
const rise = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
/** thirty steps a second will do; in between everyone rolls straight on. Whoever rides along in the traffic asks for it earlier in the frame */
export function roll(dt) {
  rolled = true;
  lag += Math.min(dt, 1.2);
  while (lag >= 0.03) {
    const t = Math.min(lag, 0.12);
    sim.step(t);
    lag -= t;
  }
}
export function update(dt, eye) {
  const night = G.uNight.value;
  const L = (lights.uni.uLights.value = Math.max(rise(0.12, 0.6, night), 0.75 * weather.rain));
  lights.uni.uMist.value = 0.012 * night + 0.1 * weather.rain + 0.05 * weather.haze;
  renderer.getDrawingBufferSize(lights.RES.value);
  lens[0] = eye.x;
  lens[1] = -eye.z;
  lens[2] = fwd.x;
  lens[3] = -fwd.z;
  lens[4] = Math.max(reach * 0.8, sim.seen.NEAR) ** 2;
  sim.seen.not = unseen;
  const dens = density(),
    fresh = stream(eye, dens) > sim.alive() * 0.15;
  // on the way new streets begin far off and even out by themselves: a run ahead would take 60 ms and move every car in sight
  if (fresh && leapt) sim.settle();
  hours(dt);
  // set by hand to another hour, all at once; as the hour goes by itself the streets fill and empty where nobody looks
  if (seen !== null && Math.abs(dens - seen) > 0.08 && !fresh) sim.regulate(dens, null, true);
  seen = dens;
  if (!rolled) roll(dt);
  rolled = false;
  // right behind the back of somebody on foot, who does not stand there
  const spot = (x, y, h) =>
    sim.guests.length > 0 &&
    Math.abs(h - eye.y) < 9 &&
    (x - eye.x) * fwd.x + (-y - eye.z) * fwd.z < -3 &&
    sim.guests.every((u) => Math.hypot(u.x - x, u.y - y) > 14);
  if (reach) sim.regulate(dens, null, false, Math.min(dt, 1.2), spot);
  mouths.tick(Math.min(dt, 0.2));
  express.tick(Math.min(dt, 0.2), eye);

  camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (let i = 0; i < 6; i++) {
    const { normal, constant } = frustum.planes[i];
    sides[4 * i] = normal.x;
    sides[4 * i + 1] = normal.y;
    sides[4 * i + 2] = normal.z;
    sides[4 * i + 3] = constant;
  }
  fleet.begin();
  const A = fleet.arg; // see there
  // two passes, so that the vehicles close enough for shadows and pools come first in the shared list
  const R2 = reach * reach,
    list = lights.list;
  let close = 0,
    lit = 0;
  n = 0;
  // everything once by its distance, then band by band
  nears.fill(0);
  stills.fill(0);
  from0[0] = eye.x;
  from0[1] = eye.z;
  from0[2] = R2;
  // forEach: for..of over a Set makes an object for every one of them
  sim.cars.forEach(sort);
  inside = home() && hero?.built ? hero.inArea : null; // see inDistrict()
  swell = hero?.swellAt;
  yards(eye, parked);
  const stood = around(eye);
  for (let i = 0; i < stood.length; i++) {
    const dx = where[2 * i] - eye.x,
      dz = where[2 * i + 1] - eye.z,
      d2 = dx * dx + dz * dz;
    if (d2 >= 230400) continue;
    const b = d2 < 40000 ? 0 : 1;
    still[b][stills[b]++] = stood[i];
  }
  for (let b = 0; b < 3; b++) trim(near[b], nears[b]);
  for (let b = 0; b < 2; b++) trim(still[b], stills[b]);
  for (let b = 0; b < 3; b++) {
    for (let j = 0; j < nears[b]; j++) {
      const v = near[b][j];
      const go = v.v * (lag + (v.lane.way.owe || 0)),
        cx = (v.x + v.rx) / 2 + Math.cos(v.an) * go,
        cy = (v.y + v.ry) / 2 + Math.sin(v.an) * go,
        ex = cx - eye.x,
        ez = -cy - eye.z,
        d2 = ex * ex + ez * ez;
      const k = (v.m ??= modelOf(v.k, v.vr, v.tone, v.sd)),
        id = lights.KIND[k];
      const h = (v.h + v.rh) / 2;
      road[0] = cx;
      road[1] = cy;
      road[2] = h;
      level(road);
      const y = h + road[3];
      if (!inView(cx, y, -cy, d2 < 3600 ? 30 : 9)) continue;
      const slope = (v.h - v.rh) / v.wb,
        dy = y - eye.y,
        moto = v.k === 'moto',
        gone = v.fade || v.quit || v.thin ? Math.round(Math.max(v.fade || 0, v.quit || 0, v.thin || 0) * 15) : 0, // where another player is, see js/play/online/apart.js, it dissolves in a jam, or it hides your own
        fl = (v.br > 0.5 ? 1 : 0) + (v.ind === 1 ? 2 : v.ind === 2 ? 4 : 0) + (L > 0.02 + v.sd * 0.55 || moto ? 8 : 0) + v.sd;
      if (gone > 14) continue;
      // js/th/transit/street.js draws the one that the player sits in, with an inside
      if (!v.own) {
        A[0] = cx;
        A[1] = y;
        A[2] = -cy;
        A[3] = v.an;
        A[4] = (v.real && v.m === 'frog' ? 0 : v.vr) + 8 * v.tone + (v.ajar ? 0.45 * v.ajar : 0);
        A[5] = Math.atan(slope);
        A[6] = -v.roll;
        A[7] = -(v.run / MODELS[k].trim[0][2]) % 6.2832;
        A[8] = fl + 32 * gone;
        A[9] = d2 + dy * dy;
        fleet.send(k, v.col);
      }
      if (n < lights.MAX && gone < 8) {
        const i = n++ * 8;
        list[i] = cx;
        list[i + 1] = y;
        list[i + 2] = -cy;
        list[i + 3] = v.an;
        list[i + 4] = id;
        list[i + 5] = fl;
        list[i + 6] = slope;
        list[i + 7] = 1 + Math.floor(Math.max(0, Math.min(40, v.clear))) + Math.min(0.99, v.v / 30);
      }
    }
    if (b < 2)
      for (let j = 0; j < stills[b]; j++) {
        const v = still[b][j];
        const ex = v.x - eye.x,
          ez = v.z - eye.z,
          d2 = ex * ex + ez * ez;
        const y = (v.y ??= tarmac(v.x, -v.z, 0));
        if (!inView(v.x, y + 1, v.z, 9)) continue;
        const k = (v.m ??= modelOf(v.k, v.vr, v.tone, v.sd)),
          id = lights.KIND[k],
          fl = 16 + v.sd + (v.fl || 0); // sixteen: nobody inside
        A[0] = v.x;
        A[1] = y;
        A[2] = v.z;
        A[3] = v.a;
        A[4] = (v.k === 'moto' && !v.rider ? 5 : v.vr) + 8 * v.tone;
        A[5] = v.pitch || 0;
        A[6] = v.k === 'moto' && !v.rider && v.m !== 'cart' ? 0.12 : 0;
        A[7] = v.sd * 6;
        A[8] = v.k === 'moto' && v.rider ? fl - 16 : fl;
        A[9] = d2 + (eye.y - y) ** 2;
        fleet.send(k, v.col);
        if (n < lights.MAX) {
          const i = n++ * 8;
          list[i] = v.x;
          list[i + 1] = y;
          list[i + 2] = v.z;
          list[i + 3] = v.a;
          list[i + 4] = id;
          list[i + 5] = fl;
          list[i + 6] = v.pitch ? Math.tan(v.pitch) : 0;
          list[i + 7] = 41;
        }
      }
    if (b === 0) {
      for (const f of strays) f(show, eye, dt);
      close = n;
    } else if (b === 1) lit = n;
  }
  lights.draw(lit, close, n);
  fleet.end();
  flow.update(sim.clock, Math.min(1, dens), reach, eye);
  // the elevated lines and the river are Bangkok's
  if (home()) {
    trains(dt, eye);
    river.update(dt, eye, L);
  } else quiet();
  count = n + river.count;
}

// ---- trains. The hero district may run its own: skipTrains((x, z) => true) leaves out the cars there ----
let skip = null;
export const skipTrains = (f) => (skip = f);
const rails = [],
  runs = [];
let carsT;
function trainInit() {
  const b = new Build();
  b.at(0, 0, 0);
  b.ink(0xe9ebec, M.metal).box(0, 1, 0, 21.4, 1.0, 3.1);
  b.ink(0x1a2228, M.metal).box(0, 2, 0, 21.3, 0.95, 3.06);
  b.ink(0xe9ebec, M.metal).box(0, 2.95, 0, 21.4, 0.65, 3.1, 0.97);
  b.ink(0x1c3f8f, M.metal).box(0, 1.25, 0, 21.44, 0.35, 3.14);
  b.ink(0xb3202a, M.metal).box(0, 1.62, 0, 21.44, 0.12, 3.14);
  b.ink(0x9a9fa3, M.metal).box(-4, 3.6, 0, 4, 0.35, 1.8).box(5, 3.6, 0, 4, 0.35, 1.8);
  b.ink(0x2a2c2e).box(0, 0.45, 0, 18, 0.6, 2.2);
  b.ink(0xcfe6ff, M.lamp);
  for (const s of [1, -1]) for (let i = 0; i < 8; i++) if (i % 2) b.box(-9.4 + i * 2.7, 2.08, s * 1.53, 1.7, 0.78, 0.04);
  carsT = inst(b.geo(), 160, mat(river.PLAIN_VS, COMMON + LM_FS, {}, { side: 2 }));
}
// one car of a train, as arg in fleet.js: x, height, z, heading, and nothing else
const rail = new Float64Array(9),
  PLAIN = [1, 1, 1];
const railAt = (T, s) => {
  const D = T.D;
  let a = 0,
    b = D.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    D[m] <= s ? (a = m) : (b = m);
  }
  const t = Math.min(1, (s - D[a]) / Math.max(D[b] - D[a], 0.01));
  rail[0] = T.x[a] + (T.x[b] - T.x[a]) * t;
  rail[1] = T.h[a] + (T.h[b] - T.h[a]) * t + 0.15;
  rail[2] = -(T.y[a] + (T.y[b] - T.y[a]) * t);
  rail[3] = Math.atan2(T.y[b] - T.y[a], T.x[b] - T.x[a]);
};
export function setRails(list) {
  // join track pieces end to end into long runs
  const used = new Set(),
    key = (x, y) => Math.round(x / 6) + ',' + Math.round(y / 6),
    st = {};
  list.forEach((L, i) => {
    const k = key(L.x[0], L.y[0]);
    (st[k] ??= []).push(i);
  });
  const near = (x, y) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const q = st[Math.round(x / 6) + a + ',' + (Math.round(y / 6) + b)];
        if (q) for (const i of q) if (!used.has(i)) return i;
      }
    return -1;
  };
  const heads = list.map((_, i) => i).sort((a, b) => list[b].x.length - list[a].x.length);
  for (const i of heads) {
    if (used.has(i)) continue;
    let X = [],
      Y = [],
      H = [],
      j = i;
    while (j >= 0) {
      used.add(j);
      const L = list[j];
      for (let q = X.length ? 1 : 0; q < L.x.length; q++) {
        X.push(L.x[q]);
        Y.push(L.y[q]);
        H.push(L.h ? L.h[q] : 0);
      }
      j = near(X[X.length - 1], Y[Y.length - 1]);
    }
    const D = new Float32Array(X.length);
    for (let q = 1; q < X.length; q++) D[q] = D[q - 1] + Math.hypot(X[q] - X[q - 1], Y[q] - Y[q - 1]);
    const T = { x: X, y: Y, h: H, D, len: D[D.length - 1] };
    if (T.len > 900 && H.reduce((a, b) => a + b, 0) / H.length > 6) rails.push(T);
  }
  for (const T of rails) {
    const n = Math.max(1, Math.round(T.len / 2600));
    for (let i = 0; i < n; i++) runs.push({ T, s: ((i + Math.random() * 0.6) / n) * T.len, v: 15, w: 0 });
  }
}
function quiet() {
  if (!carsT.n && !river.count) return;
  carsT.n = 0;
  flush(carsT);
  river.quiet();
}
function trains(dt, eye) {
  carsT.n = 0;
  for (const t of runs) {
    if (t.w > 0) t.w -= dt;
    else {
      t.s += t.v * dt;
      if (t.s % 1100 < t.v * dt) t.w = 9;
    }
    if (t.s > t.T.len - 90) t.s = 0;
    for (let c = 0; c < 4; c++) {
      railAt(t.T, t.s + c * 21.9);
      if (Math.abs(rail[0] - eye.x) > 5000 || Math.abs(rail[2] - eye.z) > 5000) break;
      if (skip?.(rail[0], rail[2])) continue;
      lay(carsT, rail, PLAIN);
    }
  }
  flush(carsT);
}
