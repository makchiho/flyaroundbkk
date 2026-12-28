// Who drives where: lanes, following distances, red lights, motorbikes filtering to the front.
import {
  edges,
  light,
  redFor,
  at,
  onWay,
  mould,
  wrap,
  link,
  linking,
  untie,
  forget,
  addCell,
  adding,
  dropCell,
  busyZebra,
  tight,
  clear as aside,
} from './net.js';
import { TYPES, MODELS } from './models.js';
import { CITY } from '../city.js';
import { KEEP } from '../place.js';
import { hooks } from '../hooks.js';
import { home, O } from '../land/frame.js';
import { mixOf, local } from './region.js';
import * as closed from './closed.js';
import { clock as world } from '../play/online/clock.js';
export const cars = new Set();
export let clock = world.time(); // the lights are the same for all players
hooks.shift.push((dx, dz) => {
  for (const v of cars) ((v.x += dx), (v.rx += dx), (v.y -= dz), (v.ry -= dz));
});
// Math.hypot makes a list of its numbers every time, a thousand times a step
const dist = (x, y) => Math.sqrt(x * x + y * y);
const rnd = Math.random,
  pick = (a) => a[(rnd() * a.length) | 0];
// share of the road's capacity in use through the day
const HOURS = [
  0.36, 0.26, 0.18, 0.13, 0.12, 0.24, 0.6, 0.95, 1, 0.92, 0.8, 0.78, 0.8, 0.78, 0.8, 0.88, 0.96, 1, 1, 0.96, 0.86, 0.72, 0.6,
  0.48,
];
export const busy = (h) => {
  const i = Math.floor(h) % 24,
    t = h - Math.floor(h);
  return HOURS[i] * (1 - t) + HOURS[(i + 1) % 24] * t;
};
// private cars: every third one white, then black, greys and silver, few colours
const PAINT = [
    [0.74, 0.74, 0.73],
    [0.74, 0.74, 0.73],
    [0.71, 0.71, 0.7],
    [0.74, 0.74, 0.73],
    [0.68, 0.68, 0.66],
    [0.46, 0.47, 0.48],
    [0.4, 0.41, 0.42],
    [0.2, 0.21, 0.22],
    [0.02, 0.02, 0.022],
    [0.02, 0.02, 0.022],
    [0.03, 0.03, 0.035],
    [0.09, 0.095, 0.1],
    [0.33, 0.012, 0.015],
    [0.02, 0.05, 0.17],
    [0.2, 0.15, 0.1],
    [0.3, 0.27, 0.2],
  ],
  // taxis: [paint, tone]; tone 1 is yellow above, 5 has another colour on the bonnet and boot
  TAXI = CITY.taxis || [[[0.6, 0.38, 0.01], 0]],
  // buses: old ones in cream and red with their windows open, cooled ones in blue, orange or white, new electric ones, a tour coach.
  // [paint, tone, variant]
  BUS = [
    [[0.7, 0.62, 0.45], 5, 1],
    [[0.7, 0.62, 0.45], 5, 1],
    [[0.7, 0.62, 0.45], 5, 1],
    [[0.02, 0.14, 0.52], 4, 2],
    [[0.02, 0.14, 0.52], 4, 2],
    [[0.72, 0.27, 0.02], 2, 2],
    [[0.7, 0.68, 0.66], 6, 2],
    [[0.015, 0.12, 0.42], 0, 3],
    [[0.015, 0.12, 0.42], 0, 3],
    [[0.7, 0.68, 0.66], 0, 4],
    [[0.05, 0.03, 0.2], 2, 4],
  ].filter((b) => CITY.tuktuks || b[2] !== 1),
  // between the towns: coaches, and few of the old open buses
  COACH = [
    [[0.7, 0.68, 0.66], 0, 4],
    [[0.05, 0.03, 0.2], 2, 4],
    [[0.7, 0.68, 0.66], 5, 4],
    [[0.72, 0.27, 0.02], 2, 1],
  ],
  // motorbikes for every one that threads through the queues of Bangkok
  BIKES = CITY.motorbikes ?? 0.12,
  TUK = [
    [[0.02, 0.09, 0.42], 1],
    [[0.02, 0.09, 0.42], 1],
    [[0.02, 0.2, 0.09], 1],
    [[0.45, 0.02, 0.02], 4],
    [[0.55, 0.3, 0.01], 4],
  ];
const bike = () => {
  const r = rnd();
  return r < 0.26
    ? { vr: rnd() < 0.55 ? 1 : 0, tone: 1 }
    : r < 0.52
      ? { vr: 2, tone: 2 + ((rnd() * 4) | 0) }
      : { vr: rnd() < 0.3 ? 1 : 0, tone: 0 };
};
// parked: no drivers wanted, so no buses and few taxis. M: what drives in that part of the country (region.js), null in Bangkok
export function outfit(c, moto, parked = false, M = null) {
  const r = rnd(),
    there = M && local(M, c, moto, parked, rnd);
  let k,
    col = pick(PAINT),
    vr = 0,
    tone = 0;
  if (moto || M?.only === 'bikes') {
    k = 'moto';
    ({ vr, tone } = bike());
  } else if (there) k = there.k;
  else if (c > 4.5)
    k =
      r < 0.46
        ? 'sedan'
        : r < 0.64
          ? 'hatch'
          : r < 0.76
            ? 'suv'
            : r < 0.9
              ? 'pickup'
              : r < 0.97
                ? 'van'
                : parked
                  ? 'sedan'
                  : 'tuk';
  else if (c < 0.5)
    k = r < 0.42 ? 'sedan' : r < 0.54 ? 'hatch' : r < 0.72 ? 'suv' : r < 0.86 ? 'pickup' : r < 0.94 ? 'van' : 'truck';
  else
    k =
      r < 0.52
        ? 'sedan'
        : r < 0.62
          ? 'hatch'
          : r < 0.74
            ? 'suv'
            : r < 0.83
              ? 'pickup'
              : r < 0.9
                ? 'van'
                : r < 0.945
                  ? 'bus'
                  : r < 0.985
                    ? 'tuk'
                    : 'truck';
  if (there?.col || there?.m) return { sd: rnd() * 0.998, col, ...there };
  if (k === 'tuk' && !CITY.tuktuks) k = 'suv';
  if (k === 'sedan' && rnd() < (parked ? 0.12 : 0.6) * (there ? there.cab : (CITY.taxiShare ?? 0.25))) {
    vr = 1;
    [col, tone] = pick(TAXI);
  } else if (k === 'bus') [col, tone, vr] = pick(there ? COACH : BUS);
  else if (k === 'tuk') {
    [col, tone] = pick(TUK);
    vr = rnd() < 0.6 ? 1 : 0;
  } else if (k === 'pickup') {
    const q = rnd();
    vr = there ? there.vr : q < 0.55 ? 0 : q < 0.72 ? 1 : q < 0.86 ? 2 : 3;
    if (vr === 2) col = rnd() < 0.5 ? [0.45, 0.02, 0.02] : [0.02, 0.1, 0.3];
  } else if (k === 'truck') {
    const q = rnd();
    vr = q < 0.55 ? 1 : q < 0.85 ? 2 : 3;
    col =
      vr === 3
        ? [0.02, 0.2, 0.09]
        : rnd() < 0.6
          ? [0.7, 0.7, 0.69]
          : pick([
              [0.02, 0.1, 0.35],
              [0.03, 0.2, 0.12],
              [0.62, 0.35, 0.02],
            ]);
  } else if (k === 'van' && rnd() < 0.7) col = rnd() < 0.6 ? [0.72, 0.72, 0.71] : [0.46, 0.47, 0.48];
  return { k, col, vr, tone, sd: rnd() * 0.998 };
}
const SPEED = (c) => (c < 0.5 ? 23 : c < 1.5 ? 18 : c < 2.5 ? 13 : c < 3.5 ? 11.5 : c < 4.5 ? 9.5 : 5.2);
// vehicles per lane-metre when the road is full, and motorbikes per gap-metre
const LOAD = (c) => (c < 0.5 ? 0.03 : c < 1.5 ? 0.04 : c < 2.5 ? 0.076 : c < 3.5 ? 0.066 : c < 4.5 ? 0.048 : 0.007),
  LOADM = (c) => (c < 1.5 ? 0.006 : c < 4.5 ? 0.042 : 0.008) * BIKES;
// what drives on a way, by the middle of it
const where = ({ e }) => [e.X[e.X.length >> 1] + O.x, e.Y[e.X.length >> 1] - O.z],
  mix = (w) => (w.mix === undefined ? (w.mix = mixOf(...where(w))) : w.mix);
// what never gets faster than this, on whatever road, in m/s
const SLOW = { etan: 4.4, peddler: 3.3, farmtruck: 8.4 };
const pose = new Float64Array(4),
  TAU = Math.PI * 2;
function add(lane, p, i, fit = outfit(lane.way.c, lane.moto, false, mix(lane.way))) {
  const w = lane.way,
    side = fit.m === 'cart' || fit.m in SLOW,
    size = side ? MODELS[fit.m].size : TYPES[fit.k].size,
    m = lane.moto,
    big = fit.k === 'bus' || fit.k === 'truck',
    // every field any file ever sets, from the start and in one order: a field that comes later makes the browser keep them all in slow tables
    v = {
      k: fit.k,
      m: fit.m,
      vr: fit.vr ?? 0,
      tone: fit.tone ?? 0,
      col: fit.col,
      sd: fit.sd,
      lane,
      p,
      v: 0,
      L: size[0],
      wb: m ? 1.2 : size[0] * 0.58,
      nose: (size[0] - (m ? 1.2 : size[0] * 0.58)) / 2, // bodywork ahead of the front axle, which is what p measures
      v0:
        SPEED(w.c) *
        (0.82 + rnd() * 0.3) *
        (m ? 1.12 : fit.m in SLOW ? SLOW[fit.m] / SPEED(w.c) : side ? 0.62 : big ? 0.82 : fit.k === 'tuk' ? 0.85 : 1),
      f: 0.8 + rnd() * 0.45, // how close this driver follows
      a: m ? 2.8 : big ? 1 : 1.7,
      s0: m ? 0.55 + rnd() * 0.5 : 1.5 + rnd() * 1.3,
      j: side ? -0.45 * w.dir : m ? (rnd() - 0.5) * 0.12 : big ? 0 : (rnd() - 0.5) * 0.3,
      path: [],
      ex: 0,
      ey: 0,
      ed: 1e3,
      run: rnd() * 6,
      br: 0,
      ind: 0,
      wait: 0,
      clear: 40, // open road ahead, for the headlights
      block: 1e3, // room to the nearest vehicle crossing in front, in a junction
      zip: 1e3, // to the one whose turn it is before ours where two streams become one
      ahead: 1e3, // and to the nearest one going our way, which only a long wait gets anybody past
      pass: 0, // metres to push on regardless, after waiting long enough
      W: size[1],
      x: 0,
      y: 0,
      h: 0,
      rx: 0,
      ry: 0,
      rh: 0,
      roll: 0,
      an: 0,
      fx: NaN, // the way it points, once mind() has seen it
      fy: NaN,
      el: NaN,
      turned: 0,
      go: 0,
      give: 1e3, // room to somebody in the way
      shy: 0, // a step aside for them
      off: 0,
      past: null,
      dodge: 0,
      wall: null,
      mad: 0,
      said: 0,
      push: 0,
      shove: 0,
      held: 0,
      daze: 0,
      quit: 0,
      fade: 0,
      thin: 0,
      away: 0,
      lost: 0,
      own: false,
      real: false,
      picked: null,
      more: null, // the next one in its square
      due: null,
      stood: 0,
      stop: null,
      served: false,
      called: null,
      doors: false,
      ajar: 0,
      v00: 0,
    };
  mould(v, 'car', 'vr tone ind');
  i === undefined ? lane.q.push(v) : lane.q.splice(i, 0, v);
  route(v);
  at(w, p, lane.o + v.j, pose);
  v.x = pose[0];
  v.y = pose[1];
  v.h = pose[2];
  v.rx = v.x - Math.cos(pose[3]) * v.wb;
  v.ry = v.y - Math.sin(pose[3]) * v.wb;
  v.rh = v.h;
  v.an = pose[3]; // others look at it before its first step
  cars.add(v);
  return v;
}
// Straight on from as many lanes into as many over a short piece, as where a soi joins: everybody stays in lane. Looking for the emptier one, as below,
// both lanes would choose the same: on five metres one car is a full street
function keep(from, to, turn) {
  if (to.len > 40 || Math.abs(turn) > 0.6) return null;
  const a = from.way.lanes.filter((l) => l.moto === from.moto),
    b = to.lanes.filter((l) => l.moto === from.moto);
  return a.length === b.length ? b[a.indexOf(from)] : null;
}
// keep the next few ways decided, so drivers can look past a junction
function pickLane(v) {
  const same = keep(v.lane, v.path[0].way, v.path[0].turn);
  if (same) return ((same.turn = v.path[0].turn), same);
  const n = v.path[0],
    w = n.way,
    L = w.lanes.filter((l) => l.moto === n.moto);
  if (L.length < 2) return n;
  const next = v.path[1]?.turn || 0,
    c = L.length;
  let best = n,
    top = -1e9;
  for (let k = 0; k < c; k++) {
    const u = L[k].q[L[k].q.length - 1],
      room = Math.min(60, u ? u.p - u.L : w.len),
      // turning in, stay on the near side; then be on the side of the next turn
      side =
        (n.turn * KEEP > 0.6 ? k : n.turn * KEEP < -0.6 ? c - 1 - k : Math.abs(k - w.lanes.indexOf(n)) * 0.5) * 9 +
        (next * KEEP > 0.6 ? k * 14 : next * KEEP < -0.6 ? (c - 1 - k) * 14 : 0),
      s = room - side + rnd() * 8;
    if (s > top) [top, best] = [s, L[k]];
  }
  best.turn = n.turn;
  return best;
}
function route(v) {
  while (v.path.length < 3) {
    const last = v.path.length ? v.path[v.path.length - 1] : v.lane,
      all = last.way.options(),
      // cars keep out of what is too narrow for them; motorbikes, tuk-tuks and whatever is slow are not let onto a motorway
      low = v.lane.moto || v.k === 'tuk' || v.m === 'cart' || v.m in SLOW,
      o = all.filter((q) => (v.lane.moto || !q.w.slim) && !(low && q.w.c < 0.5 && last.way.c > 0.5));
    if (!o.length) return;
    let s = 0;
    for (const q of o) s += q.p;
    let r = rnd() * s,
      c = o[0];
    for (const q of o)
      if ((r -= q.p) <= 0) {
        c = q;
        break;
      }
    const L = c.w.lanes.filter((l) => l.moto === !!v.lane.moto);
    let l;
    if (!L.length) l = c.w.lanes[0];
    else if ((l = keep(last, c.w, c.turn))) void 0;
    else if (c.turn * KEEP > 0.6)
      l = L[0]; // turns to the near side hug the kerb, the others take the inside
    else if (c.turn * KEEP < -0.6) l = L[L.length - 1];
    else {
      const i = last.way.lanes.filter((q) => q.moto === last.moto).indexOf(last),
        t = Math.min(L.length - 1, Math.max(0, i + (rnd() < 0.2 ? (rnd() < 0.5 ? 1 : -1) : 0)));
      l = L[t];
    }
    l.turn = c.turn;
    v.path.push(l);
    v.turns = null;
  }
}
// is there room in the street beyond the junction for one more, after those already on their way there
// (made once for every lane and kept: `at` is the round of mind() it was last written in)
let minds = 0;
class Due {
  constructor() {
    this.at = -1;
    this.m = 0.5; // a decimal from the start
  }
}
const due = new WeakMap(); // metres of road spoken for, by the lane they are heading into
function beyond(v) {
  const { path } = v;
  for (let i = 0; i < path.length; i++) if (path[i].way.len >= 24 && !path[i].way.inner) return path[i];
}
function clear(v) {
  const n = beyond(v);
  if (!n) return true;
  const u = n.q[n.q.length - 1],
    z = n.way.zebra[0],
    room = u ? u.p - u.L + (u.v > 1.5 ? 10 : 0) : n.way.len,
    d = due.get(n);
  // (a crossing at the far end of a short stretch does not count, or there would never be room)
  return room - (d && d.at === minds ? d.m : 0) > v.L + 3 + (z && z.s < Math.min(30, n.way.len / 2) ? z.s + z.half : 0);
}
// Metres to the next crossing with people on it, or on which we would come to rest: behind a queue whose tail is `gap` metres off
// ask: gap and lv, how fast that tail goes; the answer lies in ask[0]
const ask = new Float64Array(2);
function zebra(v) {
  const gap = ask[0],
    lv = ask[1];
  let d = -v.p - v.nose;
  for (let i = 0, w = v.lane.way; w; w = v.path[i++]?.way) {
    for (const z of w.zebra) {
      const s = d + z.s - z.half;
      if (s < -0.7) continue;
      if (s > 32) continue;
      if (busyZebra(z, clock) || (lv < 1.2 && gap < s + z.half * 2 + v.L + 1.5)) return void (ask[0] = s);
    }
    d += w.len;
    if (d > 32) break;
  }
  ask[0] = 1e3;
}
// Inside junctions lanes cross, so there drivers look at what is really in front of them
// (squares of 12 m, 4096 lists: two far apart may share one, which only makes for a look too many)
const grid = new Array(4096).fill(null),
  slot = (i, j) => (Math.imul(i, 40009) + Math.imul(j, 9973)) & 4095,
  hot = [];
let hots = 0; // so many of them count
// metres to the nearest part of u in front of v, or a lot
function sees(v, u, spare = 0.25) {
  const dx = u.x - v.x,
    dy = u.y - v.y,
    side = (v.W + u.W) * 0.5 + spare;
  if (dx * v.fx + dy * v.fy < -u.L) return 1e3;
  let best = 1e3;
  // points along its body, close enough together that nothing slips between them
  const each = u.L / Math.ceil(u.L / 2.6);
  for (let t = -u.nose; t < u.L; t += each) {
    const x = dx - u.fx * t,
      y = dy - u.fy * t,
      a = x * v.fx + y * v.fy;
    if (a > 0.3 && a < 9 && a < best && Math.abs(x * v.fy - y * v.fx) < side) best = a;
  }
  return best - 1;
}
// everybody, as a plain list, written anew in every step: going through a set makes a small object for each of them. Lists written anew are never
// emptied, only counted: an empty one gives its memory back and has to grow again, from nothing to nine hundred
const all = [];
let many = 0;
const note = (v) => void (all[many++] = v),
  // nothing behind the last one that counts, or those who are gone would be kept
  trim = (list, n) => {
    for (let i = n; i < list.length && list[i]; i++) list[i] = null;
  };
// those who meet somewhere, by that place
class Meeting {
  constructor() {
    this.of = new WeakMap(); // place -> { at, n, who }
    this.lines = []; // of this round
    this.n = 0;
  }
  add(key, v) {
    let l = this.of.get(key);
    if (!l) this.of.set(key, (l = { at: -1, n: 0, who: [] }));
    if (l.at !== minds) {
      l.at = minds;
      l.n = 0;
      this.lines[this.n++] = l;
    }
    l.who[l.n++] = v;
  }
  done() {
    for (let i = 0; i < this.n; i++) {
      trim(this.lines[i].who, 0);
      this.lines[i] = null;
    }
    this.n = 0;
  }
}
const joint = new Meeting(), // those on ground that two roads share before they meet, by where that is
  bound = new Meeting(); // those about to turn into a lane, by that lane
// whoever is nearer to the end of their street first; as sort() would, for a handful
function queue({ who, n }) {
  for (let i = 1; i < n; i++) {
    const v = who[i],
      rest = v.lane.way.len - v.p;
    let k = i - 1;
    for (; k >= 0; k--) {
      const u = who[k],
        d = u.lane.way.len - u.p - rest;
      if (!(d > 0 || (d === 0 && u.sd > v.sd))) break;
      who[k + 1] = u;
    }
    who[k + 1] = v;
  }
}
function mind() {
  grid.fill(null);
  minds++;
  hots = 0;
  const rest = beat & 2; // far off they look half as often
  for (let i = 0; i < many; i++) {
    const v = all[i];
    const w = v.lane.way,
      idle = w.far && rest;
    if (!idle) v.zip = 1e3;
    const inside = w.inner || (w.sig && w.len - v.p < w.stop);
    if (inside) {
      const n = beyond(v);
      if (n) {
        let d = due.get(n);
        if (!d) due.set(n, (d = new Due()));
        d.m = (d.at === minds ? d.m : 0) + v.L + 2;
        d.at = minds;
      }
    }
    if (w.len - v.p < 22 && v.path[0] && !(w.sig && w.len - v.p > w.stop - v.nose - 1 && light(w, clock) < 2))
      bound.add(v.path[0], v);
    const near = tight(w);
    if (near[1] > 6 && w.len - v.p < near[1] + 30) joint.add(w.to, v);
    const alone = v.ed > v.el + 5 && !inside && v.p - v.L > near[0] && w.len - v.p > near[1] + 8,
      // whoever stands at a red light is seen by others, but has nothing to look out for
      looks = !idle && !alone && !(v.v < 0.05 && w.sig && !inside && light(w, clock) === 0);
    if (looks) hot[hots++] = v;
    else if (!idle) v.block = v.ahead = 1e3;
    if (alone) continue;
    v.fx = Math.cos(v.an);
    v.fy = Math.sin(v.an);
    const k = slot(Math.floor(v.x / 12), Math.floor(v.y / 12));
    v.more = grid[k]; // vehicles of one square hang together in a chain
    grid[k] = v;
  }
  trim(hot, hots);
  // where two roads lie on one another before they meet, their cars drive one behind the other as well, not side by side
  for (let m = 0; m < joint.n; m++) {
    const l = joint.lines[m];
    if (l.n < 2) continue;
    queue(l);
    for (let i = 1; i < l.n; i++) {
      const v = l.who[i],
        c = Math.cos(v.an),
        q = Math.sin(v.an);
      for (let k = i - 1; k >= 0 && k > i - 9; k--) {
        const u = l.who[k];
        if (u.lane.way === v.lane.way) continue;
        const dx = u.x - v.x,
          dy = u.y - v.y;
        if (dx * c + dy * q > 16 + u.L || Math.cos(u.an - v.an) < 0.7) continue;
        // (a metre more than they need: they have to sort themselves before they touch)
        if (Math.abs(dy * c - dx * q) > (v.W + u.W) / 2 + (v.lane.moto || u.lane.moto ? 0.1 : 0.9)) continue;
        if (Math.abs((u.h || 0) - (v.h || 0)) > 2.5) continue;
        v.zip = Math.min(v.zip, Math.max(0.05, dx * c + dy * q - (u.L - u.nose) - v.nose));
        break;
      }
    }
  }
  // two from different lanes into the same one go in one after the other, whoever is nearer first
  for (let m = 0; m < bound.n; m++) {
    const l = bound.lines[m];
    if (l.n < 2) continue;
    queue(l);
    for (let i = 1; i < l.n; i++) {
      const v = l.who[i],
        rest = v.lane.way.len - v.p;
      for (let k = i - 1; k >= 0; k--) {
        const u = l.who[k];
        if (u.lane === v.lane) break; // it follows that one anyway
        if (Math.abs((u.h || 0) - (v.h || 0)) > 2.5) continue;
        const g = rest - (u.lane.way.len - u.p) - (u.L - u.nose) - v.nose;
        if (g > -u.L * 0.6 || u.v > 1) v.zip = Math.min(v.zip, Math.max(0.05, g));
        break;
      }
    }
  }
  joint.done();
  bound.done();
}
// The other half of it, most of it in the step after: mind() says who has to look about, here they do. All in one step made every second one twice as long
function look(from, to) {
  for (let n = Math.floor(hots * from), end = Math.floor(hots * to); n < end; n++) {
    const v = hot[n];
    if (!cars.has(v)) continue;
    v.block = v.ahead = 1e3;
    const x = v.x + v.fx * 3,
      y = v.y + v.fy * 3,
      i0 = Math.floor(x / 12) - 1,
      j0 = Math.floor(y / 12) - 1;
    // a bus is filed under its front axle, and its tail can be a square away
    for (let i = i0; i < i0 + 3; i++)
      for (let j = j0; j < j0 + 3; j++)
        for (let u = grid[slot(i, j)]; u; u = u.more) {
          if (u === v || u.lane === v.lane) continue;
          // the street below an elevated road is another world
          if (Math.abs((u.h || 0) - (v.h || 0)) > 2.5) continue;
          // no part of it within the nine metres that sees() looks at
          const dx = u.x - v.x,
            dy = u.y - v.y,
            most = 11 + u.L;
          if (dx * dx + dy * dy > most * most || dx * v.fx + dy * v.fy < -u.L) continue;
          const along = v.fx * u.fx + v.fy * u.fy > 0.6;
          // settled in their own lanes they pass side by side, and bikes squeeze by with a hand's breadth to spare
          if (along && u.lane.way === v.lane.way && u.ed >= u.el && v.ed >= v.el) continue;
          const spare = !along ? 0.25 : v.lane.moto || u.lane.moto ? -0.12 : 0,
            g = sees(v, u, spare);
          // nose to nose, one of the two goes first
          if (g > 99 || (v.sd < u.sd && sees(u, v, spare) < 99) || !cars.has(u)) continue;
          if (along) v.ahead = Math.min(v.ahead, Math.max(0.05, g));
          else v.block = Math.min(v.block, Math.max(0.05, g));
        }
  }
}
// ---- those whom the simulation does not steer: players ----
// Boxes { x, y (north), h (height), an, hl, hw, v }, given anew every frame by js/play/vehicles.js. Drivers see them as they see each other:
// they queue behind, change lanes or drive round whoever stands in the way, and hoot.
export const foreign = [];
const walls = new Set(); // lanes with one of them on it: lane.wall = [{ p0, p1 from and to, v, o its middle, w half as wide }]
function obstruct() {
  for (const l of walls) l.wall = null;
  walls.clear();
  for (const g of foreign)
    for (const w of live) {
      const e = w.e,
        n = e.X.length;
      if (w !== e.ways[0] || dist(e.X[n >> 1] - g.x, e.Y[n >> 1] - g.y) > e.len + 12) continue;
      let best = 1e9, s = 0, o = 0, tx = 1, ty = 0, h = 0; // prettier-ignore
      for (let i = 1; i < n; i++) {
        const ax = e.X[i - 1],
          ay = e.Y[i - 1],
          l = e.D[i] - e.D[i - 1] || 1,
          ux = (e.X[i] - ax) / l,
          uy = (e.Y[i] - ay) / l,
          t = Math.max(0, Math.min(l, (g.x - ax) * ux + (g.y - ay) * uy)),
          d = dist(ax + ux * t - g.x, ay + uy * t - g.y);
        if (d >= best) continue;
        best = d;
        s = e.D[i - 1] + (g.x - ax) * ux + (g.y - ay) * uy;
        o = (g.y - ay) * ux - (g.x - ax) * uy;
        tx = ux;
        ty = uy;
        h = e.h ? e.h[i] : 0;
      }
      if (best > e.w / 2 + 2 || Math.abs(h - g.h) > 3) continue;
      const c = Math.cos(g.an) * tx + Math.sin(g.an) * ty,
        k = Math.sqrt(Math.max(0, 1 - c * c)),
        along = Math.abs(c) * g.hl + k * g.hw,
        across = k * g.hl + Math.abs(c) * g.hw;
      if (s < -along || s > e.len + along) continue;
      for (const q of e.ways)
        for (const lane of q.lanes) {
          const mid = e.free ? aside(e.free, s, lane.o) : lane.o; // where the street is narrowed its lanes lie elsewhere
          if (Math.abs(o - mid) > across + (lane.moto ? 1 : 1.7)) continue; // who of them would really touch it: see()
          const p = q.dir > 0 ? s : e.len - s;
          (lane.wall ??= []).push({
            p0: p - along,
            p1: p + along,
            v: g.v * c * q.dir,
            face: c * q.dir,
            given: false,
            o,
            w: across,
            mid,
          });
          walls.add(lane);
        }
    }
}
const impatient = [];
// waiting behind one who does not move: the next lane if it is free, else round the outside when nobody comes the other way
function around(v) {
  const { lane } = v,
    w = lane.way,
    b = v.wall;
  for (const n of w.lanes) {
    if (n === lane || n.moto !== lane.moto || Math.abs(n.o - lane.o) > 4.2) continue;
    if (n.wall?.some((c) => c.p0 < v.p + 30 && c.p1 > v.p - v.L && Math.abs(c.o - c.mid - v.j) < c.w + v.W / 2 + 0.3)) continue;
    if (n.q.some((u) => u.p > v.p - v.L - 4 - u.v * 1.6 && u.p - u.L < v.p + 5)) continue;
    const { x, y } = v,
      q = lane.q;
    q.splice(q.indexOf(v), 1);
    v.lane = n;
    at(w, v.p, n.o + v.j, pose);
    v.ex = x - pose[0];
    v.ey = y - pose[1];
    v.el = Math.max(4, Math.min(12, b.p0 - v.p)); // across by the time it is there
    v.ed = 0;
    v.turned = 0.6;
    v.ind = (n.o - lane.o) * w.dir > 0 ? 1 : 2;
    let i = n.q.length;
    while (i > 0 && n.q[i - 1].p < v.p) i--;
    n.q.splice(i, 0, v);
    v.mad = 0;
    return;
  }
  if (Math.abs(b.v) > 0.4 || v.mad < 3) return;
  const small = w.e.c > 4.5, // in a lane two wheels go on the verge, where no house stands
    half = w.e.w / 2 - v.W / 2 + (small ? 0.6 : -0.1),
    room = b.w + v.W / 2 + (small ? 0.3 : 0.5),
    s = w.dir > 0 ? v.p : w.len - v.p,
    sides = [b.o + room, b.o - room]
      .filter((o) => Math.abs(o) < half && (!w.e.free || Math.abs(aside(w.e.free, s, o) - o) < 0.1))
      .sort((p, q) => Math.abs(p - b.mid) - Math.abs(q - b.mid));
  if (!sides.length) return;
  const other = w.e.ways.find((q) => q !== w),
    // over the middle only when nobody comes
    over = other && sides[0] * other.lanes[0].o > 0,
    from = w.len - v.p;
  if (over && other.lanes.some((l) => l.q.some((u) => u.p < from + 4 && u.p > from - 45))) return;
  // a long one swings out wider, as far as the street allows
  const wide = Math.sign(sides[0] - b.o) * Math.max(0, v.wb - 3) * 0.08;
  v.dodge = (Math.abs(sides[0] + wide) < half ? sides[0] + wide : sides[0]) - b.mid - v.j;
  v.past = b;
}
// pushed by somebody: dx, dy metres it gives way; it stands for a moment and says what it thinks
export function knock(v, dx, dy, hard) {
  const t = Math.min(1, v.ed / Math.max(v.el || 1, 0.1)),
    k = 1 - t * t * (3 - 2 * t);
  v.ex = v.ex * k + dx;
  v.ey = v.ey * k + dy;
  v.ed = 0;
  v.el = 16;
  // a light shove from behind does not brake it: whoever kept the gas down against the tail of a queue held the car there for ever
  if (hard > 1 || dx * Math.cos(v.an ?? 0) + dy * Math.sin(v.an ?? 0) <= 0) v.v *= Math.max(0, 1 - hard * 0.3);
  if (hard > 1) {
    v.daze = Math.max(v.daze || 0, 1.2 + v.sd * 2);
    if (!v.said || clock - v.said > 2) ((v.said = clock), told.hoot?.(v));
  }
}
// Whoever is no part of the traffic, the player above all: { x, y (north), h, r, vx, vy, care } with r how much room they take to each side.
// Drivers see them from further off than one another, stop, and do not lose patience, only hoot(car). vx, vy: metres a second they walk;
// who is about to step off the kerb is seen before. care: somebody new here, for whom they stand on the brakes as hard as it takes.
export const guests = [];
export const told = { hoot: null };
const near = new Float64Array(4),
  walks = new Float64Array(1); // how far off u is for meets(), and its answer
// How far along its own path v comes upon u, metres, or a lot; and whether a small step aside (v.shy) does it. The driver rolls on in thought: the
// front along the lane, the tail drawn after it, as they will really go. Straight ahead of a bend may lie the other kerb, and a bus cuts the corner
// soon: u walks (vx, vy), and is where its legs will have taken it by the time v is there
function meets(v, u, soon) {
  const far = walks[0];
  let way = v.lane.way,
    o = v.lane.o + v.j,
    gone = 0,
    k = 0,
    rx = v.rx,
    ry = v.ry,
    most = -1e3,
    side = 0,
    where = null, // where that is: street, metres along it, and how the car lies there
    mid = 0,
    spot = 0,
    comes = 1e3;
  const off = v.off || 0,
    wb = Math.max(v.wb, 0.5),
    wide = v.W * 0.5 + u.r + 0.1,
    pace = Math.max(v.v, 2.5);
  for (let d = 0; d < Math.min(36, far * 1.4 + 3) + v.L; d += 1) {
    while (v.p + d - gone > way.len) {
      const n = v.path[k++];
      if (!n) break;
      gone += way.len;
      way = n.way;
      o = n.o + (Math.abs(v.j) > 0.3 ? -0.45 * way.dir : v.j);
    }
    near[0] = v.p + d - gone;
    near[1] = o + off;
    onWay(way, near);
    const x = near[0] - rx,
      y = near[1] - ry,
      l = Math.sqrt(x * x + y * y) || 1,
      c = x / l,
      s = y / l;
    rx = near[0] - c * wb;
    ry = near[1] - s * wb;
    const t = soon ? Math.min(3, Math.max(0, d + v.nose) / pace) : 0,
      ux = t ? u.x + u.vx * t : u.x,
      uy = t ? u.y + u.vy * t : u.y,
      along = (ux - near[0]) * c + (uy - near[1]) * s;
    if (along > v.nose + u.r || along < v.nose - v.L - u.r) continue;
    const left = (uy - near[1]) * c - (ux - near[0]) * s,
      // who walks along the street needs no more room than who stands; who comes across it does
      need = soon ? wide + Math.min(0.5, Math.abs(u.vy * c - u.vx * s)) : wide,
      short = need - Math.abs(left);
    if (short > most) {
      most = short;
      side = Math.sign(left) * way.dir; // on which side of it, as lanes are counted
      where = way;
      mid = o + off;
      spot = v.p + d - gone;
    }
    if (short > 0 && comes > 99) comes = Math.max(d + v.nose - 0.4, 0.05);
  }
  walks[0] = comes;
  if (soon) return;
  // whoever stands at the edge is passed a little further out
  if (most > -0.25) {
    const step = -side * (most + 0.25),
      far = side * (2 * wide - most + 0.25); // round the other side of them
    // beside somebody who runs one would drive on the wrong side for ever
    const slow = u.vx * v.fx + u.vy * v.fy < v.v0 - 2.2;
    if (most < 0.7 && fits(v, where, spot, mid + step)) v.shy = off + step;
    else if (slow && fits(v, where, spot, mid + step, true)) v.shy = off + step;
    else if (slow && fits(v, where, spot, mid + far, true)) v.shy = off + far;
    else if (off && slow) v.shy = off;
  } else if (most > -0.7 && off) v.shy = off;
}
// is there room for v so far from the middle of its street? free: and does nobody come the other way, if it needs their half
function fits(v, w, p, o, free = false) {
  if (Math.abs(o) > w.e.w * 0.5 + (free && w.e.c > 4.5 ? 0.35 : 0.1) - v.W * 0.5) return false; // (in a lane a wheel may go on the verge)
  if (!free) return true;
  if (w.e.free && Math.abs(aside(w.e.free, w.dir > 0 ? p : w.len - p, o) - o) > 0.1) return false;
  const other = w.e.ways.find((q) => q !== w);
  if (!other || (Math.abs(v.off || 0) > 0.6 && w === v.lane.way && p - v.p < 5)) return true; // (beside them already)
  const s = Math.sign(other.lanes[0].o);
  if (o * s + v.W * 0.5 < 0.2) return true;
  const from = w.len - p;
  return !other.lanes.some((l) => l.q.some((u) => u.p < from + 12 && u.p > from - 45));
}
function giveWay() {
  for (let i = 0; i < many; i++) {
    const v = all[i];
    v.give = 1e3;
    v.shy = 0;
    for (const u of guests) {
      const x = u.x - v.x,
        y = u.y - v.y,
        far = Math.sqrt(x * x + y * y);
      if (v.rx === undefined || far > 36 || Math.abs((v.h || 0) - u.h) > 2.5) continue;
      const a = x * v.fx + y * v.fy - u.r;
      if (a < -0.5) {
        if (a > -v.L - 1 && v.off && !v.past) v.shy = v.off; // until its tail is past as well
        continue;
      }
      // still on its way over from another lane or street: straight ahead
      if ((v.ed < v.el || v.past) && a < 34 && Math.abs(x * v.fy - y * v.fx) < v.W * 0.5 + u.r + 0.25)
        v.give = Math.min(v.give, Math.max(a, 0.05));
      walks[0] = far;
      meets(v, u, false);
      let comes = walks[0];
      // where they will be by the time it gets there, for whoever is about to step off the kerb
      if (u.vx * u.vx + u.vy * u.vy > 0.16) {
        walks[0] = far;
        meets(v, u, true);
        comes = Math.min(comes, walks[0]);
      }
      v.give = Math.min(v.give, comes);
      // in somebody's first minutes even the hardest braking is right
      if (u.care) v.v = Math.min(v.v, Math.sqrt(22 * Math.max(0, comes - v.nose - 0.1)));
    }
  }
}
// ---- bus stops: { x, y } in metres of Bangkok, the middle of a shelter. Whoever knows one pushes it. The city's buses stop there from the kerb lane ----
export const stops = [];
const MOTION = [0.9, 1.4]; // seconds from standing to open doors, and from shut ones to going on
// where on a way they stop: how far along the front of the bus comes to stand, or nothing
function halt(w) {
  if (w.halts === stops.length) return w.halt;
  w.halts = stops.length;
  w.halt = null;
  const l = w.lanes.find((q) => !q.moto);
  if (!l || w.c > 5.5) return null;
  for (const s of stops) {
    let best = 8,
      p = 0;
    for (let d = 1; d < w.len; d += 2) {
      const q = at(w, d, l.o, near),
        m = dist(q[0] + O.x - s.x, q[1] - O.z - s.y);
      if (m < best) ((best = m), (p = d));
    }
    // two shelters side by side are one stop, and the bus goes up to the one in front
    if (p > 6 && p < w.len - 6 && (!w.halt || p > w.halt.p)) {
      // E, N, a: the shelter and which way the road runs there
      const a = at(w, p, l.o, near)[3];
      w.halt = {
        lane: l,
        p: p + 2.5,
        last: w.halt?.last ?? -99,
        E: s.x,
        N: s.y,
        a,
        key: Math.round(s.x) + '_' + Math.round(s.y),
      };
    }
  }
  return w.halt;
}
/** the stops on the streets that are simulated */
export const halts = () => (stops.length ? live.map(halt).filter(Boolean) : []);
/** metres to where it stops for those who wait there; 1e3: goes by. Opens and shuts its doors (v.doors, and v.ajar from 0 to 1 how far; v.stop: where), which others may show and sound */
function calls(v, w, dt) {
  const h = halt(w);
  v.ajar = Math.max(0, Math.min(1, (v.ajar || 0) + (v.doors ? dt / 0.9 : -dt / 1.1)));
  v.doors = false;
  if (
    !h ||
    h.lane !== v.lane ||
    v.called === h ||
    v.vr === 4 ||
    v.own ||
    v.quit ||
    (calm.on && driver.at && !v.stood) ||
    (!v.due && (v.sd * 37.7) % 1 > 0.6)
  )
    return 1e3;
  const s = h.p - v.p - v.nose;
  if (s > 45 || (!v.stood && (s < -2 || (v.v > 1 && s < (v.v * v.v) / 7)))) return 1e3;
  if (v.v < 0.1 && (s < 2.5 || v.stood)) {
    const stay = 10 + ((v.sd * 91.3) % 1) * 5;
    v.stood = (v.stood || 0) + dt;
    v.stop = h;
    v.doors = v.stood > MOTION[0] && v.stood < MOTION[0] + stay;
    h.last = clock;
    if (v.stood > MOTION[0] + stay + MOTION[1]) ((v.called = h), (v.stood = 0), (v.due = v.served = false));
  }
  return Math.max(s, 0.02);
}
// Where the player stands by a stop, no more than so many seconds pass without a bus: the next one is on its way, from where nobody looks
const EVERY = 20; // and a red light or two on its way
function summon(spot, first = false) {
  const me = middle; // of what is simulated: the eye
  if (!stops.length || !me || (calm.on && driver.at)) return; // nor does a bus pull in right before their first ride
  let w = null,
    h = null,
    best = 160;
  // the stop nearest to the eye that has had none for a while
  for (const q of live) {
    const g = halt(q);
    if (!g || (!first && (Math.abs(clock - g.last) < EVERY || (g.next > clock && g.next < clock + 5)))) continue;
    at(q, g.p, g.lane.o, near);
    const d = dist(near[0] - me.x, near[1] - me.y);
    if (d < best) [w, h, best] = [q, g, d];
  }
  if (!w) return;
  h.next = clock + 4;
  {
    let coming = false;
    for (const v of cars) coming ||= v.due === h;
    if (coming) return;
    // on this road already, if there is room for it behind the back of whoever looks
    for (let p = Math.min(h.p - 45, w.len - 20); p > 8; p -= 4) {
      const q = at(w, p + 5, h.lane.o, near),
        [x, y, z] = q;
      if (!first && (dist(x - me.x, y - me.y) < 60 || !spot?.(x, y, z) || !spot(...at(w, Math.max(0, p - 14), h.lane.o, near))))
        continue;
      const v = place(h.lane, first ? Math.min(p, 14) : p, { ...busFit(), sd: rnd() * 0.998 }, 6);
      v.due = h;
      v.v = v.v0 * 0.6;
      return;
    }
    // back along what leads here
    let k = w,
      far = h.p;
    const path = [h.lane];
    for (let i = 0; i < 6 && far < 420; i++) {
      const from = k.from.in.filter(
        (q) => q.on && !q.dead && q.e !== k.e && q.c < 4.5 && !q.slim && q.lanes.some((l) => !l.moto),
      );
      if (!from.length) return;
      const a = (q) => Math.abs(wrap(q.a1 - k.a0));
      k = from.reduce((p, q) => (a(q) < a(p) ? q : p));
      const l = k.lanes.find((q) => !q.moto);
      far += k.len;
      if (far > 70 && k.len > 16 && unseenAt(k, k.len * 0.5) && unseenAt(k, k.len)) {
        const v = place(l, k.len * 0.5, { ...busFit(), sd: rnd() * 0.998 }, 8);
        v.path = path.slice(0, 3);
        v.due = h;
        v.v = v.v0 * 0.6;
        return;
      }
      path.unshift(l);
    }
  }
}
const busFit = () => {
  const [col, tone, vr] = pick(BUS.filter((b) => b[2] !== 4));
  return { k: 'bus', col, tone, vr };
};
// Nothing comes or goes where somebody would see it, nor so near that they would miss it when they turn round: seen.not(x, y) is set by
// js/traffic.js for every picture; without it (in the tools, or before the first picture) nobody looks
// behind(x, y, h): does a house stand between; js/play/around.js knows. It takes longer, and is asked only about who holds up a jam
export const seen = { not: null, behind: null, NEAR: 170, JAM: 75 };
const unseen = (v) => !seen.not || seen.not(v.x, v.y),
  // may it dissolve, for whoever sits at the wheel at x, y?
  away = (v, g) => {
    const d = dist(v.x - g.x, v.y - g.y);
    return d > seen.NEAR || (d > seen.JAM && !!seen.behind?.(v.x, v.y, v.h) && seen.behind(v.rx, v.ry, v.rh));
  };
const spot4 = [0, 0, 0, 0],
  unseenAt = (w, p) => !seen.not || (at(w, p, 0, spot4), seen.not(spot4[0], spot4[1]));
let beat = 0;
/** Takes a vehicle out of the traffic */
export const leave = (v) => {
  const q = v.lane.q,
    i = q.indexOf(v);
  if (i >= 0) q.splice(i, 1);
  cars.delete(v);
};
/** and puts it back where it left */
export function join(v) {
  const { q } = v.lane;
  let i = q.length;
  while (i > 0 && q[i - 1].p < v.p) i--;
  q.splice(i, 0, v);
  v.v = 0;
  cars.add(v);
}
const lies = new Float64Array(2); // how far along its street x, y is, and how far from the middle of the lane
/** where that is on the lane of v, looked for some way behind and before where it was: [metres along, metres off, heading of the lane], or null */
export function beside(v, x, y) {
  const w = v.lane.way;
  if (w.dead || !w.on || w.e.shut || w.e.still) return null;
  lies[1] = 1e9;
  for (let p = Math.max(0.1, v.p - 30); p < Math.min(w.len, v.p + 60); p += 0.5) {
    at(w, p, v.lane.o + v.j, spot4);
    const d = dist(spot4[0] - x, spot4[1] - y);
    if (d < lies[1]) ((lies[1] = d), (lies[0] = p));
  }
  if (lies[1] > 1e8) return null;
  return [lies[0], lies[1], at(w, lies[0], v.lane.o + v.j, spot4)[3], spot4[0], spot4[1]];
}
/** Whoever was pushed out of the traffic drives on from where it stands: x, y its front axle, an its heading. false: there is no room yet */
export function rejoin(v, x, y, an) {
  const b = beside(v, x, y);
  if (!b) return false;
  const [p, , , lx, ly] = b;
  for (const u of v.lane.q) if (u.p - u.L < p + 1.5 && u.p > p - v.L - 1.5) return false;
  v.p = p;
  join(v);
  v.x = x;
  v.y = y;
  v.an = an;
  v.rx = x - Math.cos(an) * v.wb;
  v.ry = y - Math.sin(an) * v.wb;
  v.ex = x - lx;
  v.ey = y - ly;
  v.ed = 0;
  v.el = 7 + b[1] * 4;
  v.turned = 0;
  v.wait = v.mad = v.daze = v.held = 0;
  v.past = null;
  return true;
}
/** puts one of our own there, fit as outfit() gives it, and takes away who is in its place or within so many metres ahead */
export function place(lane, p, fit, ahead = 22) {
  for (const u of [...lane.q]) if (u.p > p - 22 && u.p - u.L < p + ahead) leave(u);
  let i = lane.q.length;
  while (i > 0 && lane.q[i - 1].p < p) i--;
  return add(lane, p, i, fit);
}
const onTime = () => (clock = world.time());
world.onJump.push(onTime);
/** a short run lets queues form and gaps even out, before anybody has seen them */
export function settle() {
  for (let i = 0; i < 14; i++) step(0.35);
  summon(null, true);
  onTime();
}
// Players on a lane ahead of v that begins d metres on: how much room it has (front[0]), and how fast they go (front[1]). Outside of step(), where a
// function within the loop would make every number of every vehicle anew
// (numbers of the file itself would be objects as well)
const front = new Float64Array(2);
// Somebody comes the other way and cuts the bend, half in our lane: whoever sees that drives slowly along the edge and past, instead of
// stopping nose to nose. Never over the middle; where there is too little room it goes as far as it can and stops there
function gives(v, b, g) {
  const w = v.lane.way,
    out = Math.sign(b.mid),
    side = b.mid + v.j,
    edge = w.e.w / 2 - v.W / 2 - 0.1,
    want = Math.min(edge, out * b.o + b.w + v.W / 2 + 0.35);
  if (out * (side - b.o) < 0 || want < out * side || w.e.ways.length < 2) return false;
  if (w.e.free && Math.abs(aside(w.e.free, w.dir > 0 ? v.p : w.len - v.p, out * want) - out * want) > 0.1) return false;
  if (Math.abs(b.v) < 0.5 && want < out * b.o + b.w + v.W / 2 + 0.05) {
    if (v.past) v.past = null;
    return false; // round the outside after a while, if nobody comes: around()
  }
  b.given = true;
  v.past = b;
  v.dodge = out * want - side;
  const now = side + (v.off || 0);
  return Math.abs(b.o - now) > b.w + v.W / 2 + 0.05 || (g > 9 && want >= out * b.o + b.w + v.W / 2 + 0.1);
}
function barred(v, wall, d) {
  for (const b of wall) {
    const g = d + b.p0 - v.p - v.nose;
    if (!d && b.face < -0.5 && g > -v.L && g < 32 && (!v.past || v.past.given)) {
      if (Math.abs(b.o - b.mid - v.j) > b.w + v.W / 2 + 0.2) continue;
      if (gives(v, b, g)) continue;
    }
    if (
      Math.abs(b.o - b.mid - v.j) > b.w + v.W / 2 + 0.2 ||
      d + b.p1 < v.p - 1 ||
      g < -v.L * 0.5 ||
      g > front[0] ||
      (v.past && !v.past.given && Math.abs(b.o - v.past.o) < 1.5 && Math.abs(b.v) < 1)
    )
      continue;
    // behind one who stands, room enough to swing out, and for whoever looks over its shoulder. The tail of a bus comes
    // across later than its front, so it starts from further back
    front[0] = Math.max(Math.abs(b.v) < 1 ? Math.min(g, Math.max(g - 4.5 - Math.max(0, v.wb - 3), 0.6)) : g, 0.05);
    front[1] = Math.max(0, b.v);
    v.wall = d ? null : b;
  }
}
// are all of them behind its tail? (out here: a function inside the loop would make an object for every vehicle)
function behind(v, wall) {
  for (let i = 0; i < wall.length; i++) if (!(wall[i].p1 < v.p - v.L)) return false;
  return true;
}
export function step(seconds) {
  // (numbers of its own: written over what was handed in, it would be an object, a new one for every vehicle)
  const whole = +seconds;
  let dt = whole;
  clock += dt;
  // follows the world's clock without a leap that anybody would see
  const late = world.time() - clock;
  clock += Math.abs(late) > 30 ? late : Math.max(-0.3 * dt, Math.min(0.3 * dt, late));
  if (foreign.length || walls.size) obstruct();
  for (const w of live) {
    // far streets take every second step, twice as long: the picture carries their cars on in between (js/traffic.js)
    w.owe = (w.owe || 0) + whole;
    if (w.far && whole < 0.13 && (beat ^ w.far) & 1) continue; // half of them now, the others next time
    dt = w.had = w.owe;
    w.owe = 0;
    const l = light(w, clock);
    for (const lane of w.lanes) {
      const q = lane.q;
      for (let i = 0; i < q.length; i++) {
        const v = q[i],
          rest = w.len - v.p;
        let gap = 1e3,
          lv = v.v0,
          v0 = v.v0;
        if (i > 0) {
          const u = q[i - 1];
          gap = u.p - u.L - v.p;
          lv = u.v;
        } else {
          let d = rest;
          for (let k = 0; k < v.path.length; k++) {
            const n = v.path[k];
            if (n.way.dead) {
              v.path.length = 0;
              break;
            }
            if (n.q.length) {
              const u = n.q[n.q.length - 1];
              gap = d + u.p - u.L;
              lv = u.v;
              break;
            }
            d += n.way.len;
            if (d > 45) break;
          }
        }
        // a player ahead, on this street or the next
        v.wall = null;
        if (walls.size) {
          front[0] = gap;
          front[1] = lv;
          if (lane.wall) barred(v, lane.wall, 0);
          if (v.past?.given) v0 = Math.min(v0, 4.5);
          for (let k = 0, d = rest; k < v.path.length && d < 60; d += v.path[k++].way.len)
            if (v.path[k].wall) barred(v, v.path[k].wall, d);
          gap = front[0];
          lv = front[1];
        }
        v.mad = v.wall && v.v < 1.5 && gap < 9 ? (v.mad || 0) + dt : 0;
        if (v.mad > 2.2 + v.sd * 2.5) impatient.push(v);
        if (v.mad > 2.2 + v.sd * 3 && clock - (v.said || -99) > 3.5 + v.sd * 4) ((v.said = clock), told.hoot?.(v));
        if (v.past && (!lane.wall || behind(v, lane.wall))) v.past = null;
        v.clear = gap - v.nose;
        // signals: this way's own, then the next one's if it is close
        if (v === lead && l < 2) held = 0;
        if (l < 2 && w.sig) {
          const s = rest - w.stop - v.nose + (lane.moto ? w.ahead + v.j : 0);
          if (s > -1.5 && (l === 0 || s > (v.v * v.v) / 5) && s + 0.5 < gap) {
            gap = Math.max(s, 0.02) + v.s0 * 0.8;
            lv = 0;
          }
        } else if (i === 0 && rest < 40 && v.path[0]?.way.sig && light(v.path[0].way, clock) < 2) {
          const n = v.path[0].way,
            s = rest + n.len - n.stop - v.nose;
          if (s > 0 && s < gap) {
            gap = s + v.s0 * 0.8;
            lv = 0;
          }
        }
        // keep the box clear when the street beyond is full; not everyone does
        if (i === 0 && w.sig && l === 2 && v.sd > 0.06) {
          const s = rest - w.stop - v.nose + (lane.moto ? w.ahead : 0);
          if (s > -1 && s < 14 && s + 0.5 < gap && !clear(v) && !(v === lead && (held += dt) > 1.5)) {
            gap = Math.max(s, 0.02) + v.s0 * 0.8;
            lv = 0;
          }
        }
        // the road ends here
        if (i === 0 && rest < 45 && !v.path.length && rest < gap && !unseen(v)) {
          gap = Math.max(rest - 0.5, 0.02) + v.s0 * 0.8;
          lv = 0;
        }
        // people on a crossing, or no room yet beyond it
        if (rest < 40 || w.zebra.length) {
          ask[0] = gap;
          ask[1] = lv;
          zebra(v);
          const s = ask[0];
          if (s < 30 && s + 0.4 < gap && (s > 0.3 || v.v < 1) && s > (v.v * v.v) / 12) {
            gap = Math.max(s, 0.02) + v.s0 * 0.7;
            lv = 0;
          }
        }
        // somebody merging into our lane, or across the way
        if (v.ahead < gap && !(v.push > 0)) {
          gap = v.ahead;
          lv = Math.min(lv, v.v * 0.5);
        }
        // the turn of another one at a zip: no pushing in there, there is always one whose turn it is
        if (v.zip < gap && v.wait < 14) {
          gap = v.zip;
          lv = Math.min(lv, v.v * 0.5);
        }
        if (v.block < gap && v.pass <= 0) {
          gap = v.block;
          lv = 0;
        }
        // those who wait at the stop
        if (v.k === 'bus' && stops.length) {
          const s = calls(v, w, dt);
          if (s + 0.8 * v.s0 < gap) {
            gap = s + 0.8 * v.s0;
            lv = 0;
          }
        }
        if (v.give < gap) {
          gap = v.give;
          lv = 0;
          if (v.wait > 1.2 + v.sd * 5 && v.give < 9) {
            told.hoot?.(v);
            v.wait = -4 * v.sd; // and again after a while
          }
        }
        // coming up to the next street, take whichever of its suitable lanes is emptiest
        if (i === 0 && rest < 14 && v.picked !== v.path[0] && v.path[0] && !v.due) v.picked = v.path[0] = pickLane(v);
        // slow for the corner
        let bend = v.path[0] ? v.path[0].way.a0 - w.a1 : 0;
        bend -= TAU * Math.round(bend / TAU); // wrap()
        const t = Math.abs(bend);
        if (t > 0.35 && rest < 30) v0 = Math.min(v0, Math.sqrt((t > 1 ? 16 : 40) + 3.4 * Math.max(rest, 0)));
        if (v.ed < 9 && v.turned > 0.8) v0 = Math.min(v0, 4.6);
        const s0 = v.s0,
          ds = s0 + v.v * v.f + (v.v * (v.v - lv)) / (2 * Math.sqrt(v.a * 2.4)),
          r = v.v / Math.max(v0, 0.5);
        let a = v.a * (1 - r * r * r * r - (gap < 200 ? (Math.max(ds, s0) / Math.max(gap, 0.12)) ** 2 : 0));
        a = Math.max(v.give < 1e3 && gap === v.give ? -8.5 : -7, Math.min(a, v.a)); // with somebody before the bonnet the foot goes right down
        if (v.held > 0 || v.daze > 0) ((a = -6), (v.held -= dt), (v.daze -= dt)); // somebody wants to get in, or it has just been hit
        // nobody waits for ever inside a junction
        v.wait = v.v < 0.15 && !(w.sig && l < 2) ? v.wait + dt : Math.min(0, v.wait);
        if (v.wait > 1.6 + v.sd * 2.5 && v.block < 1e3) v.pass = 6;
        // two who merge give each other a moment, then one of them goes, and goes the whole way: if a hand's breadth
        // were enough to make it patient again, everybody behind it would stand through the next green light
        if (v.wait > 1.8 + v.sd * 3 && v.ahead < 1e3) v.push = 8;
        if (v.wait > 15 && i === 0 && w.len < 40 && !(v.give < 99)) v.shove = 5;
        const shoved = v.shove > 0 && i === 0 && !v.wall && !(v.give < 99);
        if (shoved) a = v.a;
        const was = v.v;
        v.v = Math.max(0, v.v + a * dt);
        if (gap < s0 * 0.5 && !shoved) v.v = Math.min(v.v, Math.max(0, gap));
        const d = ((v.v + was) / 2) * dt;
        v.p += d;
        v.run += d;
        v.br = a < -0.7 || v.v < 0.25 ? Math.min(1, v.br + dt * 6) : Math.max(0, v.br - dt * 4);
        v.go = d;
        if (v.pass > 0) v.pass -= d;
        if (v.push > 0) v.push -= d;
        if (v.shove > 0) v.shove -= d;
        // indicators
        v.ind = rest < 45 && t > 0.5 ? (bend > 0 ? 1 : 2) : v.ed < 12 && v.turned > 0.5 ? v.ind : 0;
      }
      // move the leaders on to their next street
      while (q.length && q[0].p >= w.len) {
        const v = q[0];
        if (v.path[0]?.way.dead) ((v.path.length = 0), route(v));
        const n = v.path[0];
        if (!n || n.way.dead || !n.way.on) {
          // the end of the road as far as the map goes: it stops there until nobody looks
          if (!unseen(v)) {
            v.p = w.len - 0.01;
            v.v = 0;
            break;
          }
          q.shift();
          cars.delete(v);
          continue;
        }
        q.shift();
        v.path.shift();
        v.p -= w.len;
        const ox = v.x,
          oy = v.y;
        v.lane = n;
        if (Math.abs(v.j) > 0.3) v.j = -0.45 * n.way.dir; // one with a sidecar, towards the middle
        v.turned = Math.abs(wrap(n.way.a0 - w.a1));
        if (!(v.m in SLOW)) v.v0 = SPEED(n.way.c) * (0.82 + ((v.sd * 7.7) % 1) * 0.3) * (n.moto ? 1.12 : 1);
        at(n.way, v.p, n.o + v.j, pose);
        v.ex = ox - pose[0];
        v.ey = oy - pose[1];
        v.el = Math.min(20, Math.max(7, dist(v.ex, v.ey) * 2.6));
        v.ed = 0;
        // slot in behind whoever is already there
        let i = n.q.length;
        while (i > 0 && n.q[i - 1].p < v.p) i--;
        n.q.splice(i, 0, v);
        route(v);
      }
    }
  }
  for (const v of impatient) if (v.wall && cars.has(v)) around(v);
  impatient.length = 0;
  many = 0;
  cars.forEach(note);
  trim(all, many);
  // bodies: the front axle follows the lane, the rear axle is towed behind it
  for (let i = 0; i < many; i++) {
    const v = all[i];
    const { way } = v.lane;
    if (way.owe) continue; // not its turn
    dt = way.had || whole;
    if (v.past || v.off || v.shy)
      v.off =
        (v.off || 0) +
        ((v.past ? v.dodge : v.shy || 0) - (v.off || 0)) *
          Math.min(1, (v.go || 0) * (v.past || v.shy ? 0.45 : 0.22) + (v.past ? dt * 0.5 : 0));
    if (Math.abs(v.off) < 0.01) v.off = 0;
    pose[0] = v.p;
    pose[1] = v.lane.o + v.j + (v.off || 0) + (v.lane.moto ? Math.sin(v.p * 0.11 + v.sd * 60) * 0.12 : 0);
    onWay(v.lane.way, pose);
    let x = pose[0],
      y = pose[1];
    if (v.ed < v.el) {
      const t = v.ed / v.el,
        k = 1 - t * t * (3 - 2 * t);
      x += v.ex * k;
      y += v.ey * k;
    }
    v.ed += v.go || 0; // goes on counting: who has long been in its lane need not look about for others
    v.x = x;
    v.y = y;
    v.h = pose[2];
    let dx = x - v.rx,
      dy = y - v.ry,
      d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.01 || d > v.wb + 9) {
      dx = Math.cos(pose[3]) * v.wb;
      dy = Math.sin(pose[3]) * v.wb;
      d = v.wb;
      v.rh = pose[2];
    }
    const an = Math.atan2(dy, dx);
    if (v.lane.moto && dt > 0) {
      let turn = an - (v.an ?? an);
      turn = (turn - TAU * Math.round(turn / TAU)) / dt;
      v.roll += (Math.max(-0.5, Math.min(0.5, (turn * v.v) / 9.8)) - v.roll) * Math.min(1, dt * 5);
    }
    v.an = an;
    v.rx = x - (dx / d) * v.wb;
    v.ry = y - (dy / d) * v.wb;
    v.rh += (v.h - v.rh) * Math.min(1, (v.go || 0) / v.wb + (v.h ? 0 : 1));
  }
  // (one call for both halves: a branch not taken yet when the browser compiles this throws it all away once it is)
  const odd = (++beat & 1) === 1;
  if (odd) mind();
  look(odd ? 0 : 0.25, odd ? 0.25 : 1); // so that both steps weigh the same
  giveWay();
}
// streets fuller than others of their kind: f(east, north) gives how many times as full, for the middle of a street
export const crawl = [];
// out in the country roads are far emptier than between houses (128: no lamps, 8: not even asphalt)
const EMPTY = (e) => (e.f & 8 ? 0.06 : e.f & 128 ? (e.c < 1.5 ? 0.45 : e.c < 2.5 ? 0.3 : 0.15) : 1);
// For somebody new here (on, set by js/play/around.js) the queues at the lights round about stay short: one red light at most before the first corner
// r: how far off such a light may be, further for whoever drives up to it than for whoever is on foot beside it
export const calm = { on: false, r: 160 };
const short = (w) => (calm.on && w.sig && middle && dist(w.sig.x - middle.x, w.sig.y - middle.y) < calm.r ? 0.07 : 1);
const thick = (w) =>
  short(w) *
  (w.thick ??=
    mix(w)?.only === 'none'
      ? 0 // an island where nothing drives
      : home()
        ? crawl.reduce((n, f) => n * f(w.e.X[w.e.X.length >> 1], w.e.Y[w.e.Y.length >> 1]), EMPTY(w.e))
        : EMPTY(w.e));
const bikes = (w) => LOADM(w.c) * (mix(w)?.bikes ?? 1);
// cars per metre of lane; on an island without them a few songthaews, or motorbikes in their place
const carLoad = (w) => LOAD(w.c) * (mix(w)?.only ? 0.4 : 1);
const want = (w, dens) =>
  (w.e.shut || w.e.still ? 0 : w.len) * dens * thick(w) * (w.cars * carLoad(w) + (w.lanes.length - w.cars) * bikes(w));
// fill a street in one go: queues at the lights, open spacing elsewhere
function fill(w, dens) {
  if (w.len < 26 || w.e.shut || w.e.still) return; // the inside of a junction fills by itself
  const red = redFor(w, clock);
  for (const lane of w.lanes) {
    const rate = (lane.moto ? bikes(w) : carLoad(w)) * dens * thick(w);
    if (!rate) continue;
    let p = w.len - 1,
      n = 0;
    if (red) {
      p = w.len - w.stop - (lane.moto ? 0.4 - w.ahead : 1.1);
      n = Math.min(12, Math.floor(red * rate * 6 * (0.5 + rnd())));
    }
    while (p > 2) {
      const queued = n-- > 0;
      if (!queued) p -= -Math.log(1 - rnd() * 0.999) * Math.max(0.5, 1 / rate - 8);
      if (p <= 2) break;
      const v = add(lane, p);
      // no tails left sticking out into the junction behind
      if (p < v.L) {
        leave(v);
        break;
      }
      v.v = queued ? 0 : v.v0 * 0.7;
      p -= v.L + v.s0 + (queued ? rnd() * 0.6 : 2);
    }
  }
}
// ---- only the streets near the eye have cars on them ----
let live = [],
  gates = []; // the ways by which traffic enters
export const alive = () => live.length;
const clearWay = (w) => {
  for (const q of w.lanes) {
    for (const v of q.q) cars.delete(v);
    q.q.length = 0;
  }
};
// wake the streets within R of a point (metres east and north), put the rest to sleep; gives how many were woken
let middle = null;
export function focus(x, y, R, dens) {
  const all = focusing(x, y, R, dens);
  let q;
  while (!(q = all.next()).done);
  return q.value;
}
/** The same a few streets at a time. Whoever breaks off in between has to call focus(). Until the end those that wake stand still, far away */
export function* focusing(x, y, R, dens) {
  middle = { x, y };
  const next = [];
  let woke = 0,
    n = 0;
  for (const [key, list] of edges)
    for (const e of list) {
      if (!(++n & 127)) yield;
      if (edges.get(key) !== list) break; // let go meanwhile
      const m = e.X.length >> 1,
        d = dist(e.X[m] - x, e.Y[m] - y) - e.len * 0.5,
        on = d < (e.on ? R + 90 : R);
      if (on !== !!e.on) {
        e.on = on;
        for (const w of e.ways) {
          w.on = on;
          w.owe = 0;
          on ? fill(w, dens) : clearWay(w);
        }
        if (on) woke++;
        n |= 127; // enough for one go
      }
      if (!on) continue;
      next.push(...e.ways);
      for (const w of e.ways) w.far = d > 200 ? 2 + (next.length & 1) : 0;
    }
  yield;
  live = next.filter((w) => !w.dead);
  // cars come in from the streets beyond
  gates = live.filter((w) => w.len > 8 && !w.e.shut && !w.e.still && !w.from.in.some((q) => q.on && q.e !== w.e));
  return woke;
}
// Whoever sits at the wheel, if anybody: { x, y (north), an, v }, from js/play/vehicles.js. A jam is part of the city, but only for a while: from
// a quarter of a minute in a queue on, fewer come in and, well away from the player, some dissolve (`quit`, 0 there .. 1 gone).
export const driver = { at: null, jam: 0 };
const quits = new Set();
let opens = 0,
  lead = null, // the first of the queue that the player stands in, at a light
  held = 0; // seconds of green it has let go by for want of room beyond
// the first of all that stand in a row before whoever sits at the wheel. forEach: for..of over a Set makes an object for every one of them
const wheel = new Float64Array(4); // x, y, cosine and sine
let queued = null;
const before = (u) => {
  if (queued) return;
  const dx = u.x - wheel[0],
    dy = u.y - wheel[1],
    a = dx * wheel[2] + dy * wheel[3];
  if (a > 0 && a < 16 && Math.abs(dy * wheel[2] - dx * wheel[3]) < 3 && u.v < 1.5) queued = u;
};
function ease(dt) {
  const { at: g } = driver;
  queued = null;
  if (g && Math.abs(g.v) < 1.5) {
    wheel[0] = g.x;
    wheel[1] = g.y;
    wheel[2] = Math.cos(g.an);
    wheel[3] = Math.sin(g.an);
    cars.forEach(before);
  }
  // what holds the player up is the queue in front: it goes first, one by one, from where nobody makes out a single car any more
  const head = queued?.lane.q[0];
  lead = head && head.lane.way.sig ? head : null;
  if (queued && driver.jam > 4 && (opens += dt) > (lead && !clear(lead) ? 0.7 : driver.jam > 14 ? 1.6 : 1e9)) {
    opens = 0;
    // where the first of the queue wants to go there has to be room by the time it is green
    const far = [queued.lane, ...queued.path, ...(lead ? lead.path : [])]
      .flatMap((l) => [...l.q])
      .filter((v) => (v.lane !== queued.lane || v.p > queued.p) && !v.quit && !v.own && v.v < 2 && away(v, g));
    const v = far[(rnd() * far.length) | 0];
    if (v) ((v.quit = 0.01), quits.add(v));
  }
  driver.jam = Math.max(0, Math.min(60, driver.jam + (queued ? dt : !g || Math.abs(g.v) > 4 ? -0.6 * dt : 0)));
  for (const v of quits) {
    v.quit += dt / 1.4;
    if (v.quit < 1) continue;
    quits.delete(v);
    if (cars.has(v)) leave(v);
  }
  const t = Math.max(0, Math.min(1, (driver.jam - 12) / 25));
  return t * t * (3 - 2 * t);
}
let pace = 3, // how fast traffic moves on average, m/s
  turn = 0,
  owed = 0,
  tick = 0;
// Hold the numbers near what the hour calls for. Traffic flows in where streets enter the circle; elsewhere it changes only
// where nobody is looking.
// spot(x, y, h): is that right behind somebody's back. hidden(way), for the tools: nothing changes in the others, whatever `seen` says
// (a number that a function within regulate() adds to would be a new object at every step)
const total = new Float64Array(1),
  count = (v) => void (total[0] += v.v);
export function regulate(dens, hidden, hurry, dt = 0, spot = null) {
  if (!live.length) return;
  if (hurry) {
    // the hour was changed by hand: thin out or top up in proportion
    for (const w of live) {
      const W = want(w, dens);
      let have = 0;
      for (const l of w.lanes) have += l.q.length;
      if (have > W * 1.15 + 1) {
        for (const l of w.lanes) for (const v of [...l.q]) if (rnd() > (W * 1.05) / have && unseen(v)) leave(v);
      } else if (have < W * 0.6)
        for (const l of w.lanes) {
          const m = Math.round(((l.moto ? bikes(w) : carLoad(w)) * dens * thick(w) * w.len - l.q.length) * 0.9 + rnd() - 0.5);
          for (let k = 0; k < m; k++) squeeze(l);
        }
    }
    return;
  }
  // when hardly anybody moves, let fewer in and thin out where nobody looks, or the whole circle would lock up
  total[0] = 0;
  cars.forEach(count);
  const sum = total[0];
  pace += (sum / Math.max(1, cars.size) - pace) * Math.min(1, dt / 12);
  dens *= 0.35 + 0.65 * Math.max(0, Math.min(1, (pace - 0.7) / 1.5));
  const less = ease(dt);
  dens *= 1 - 0.6 * less;
  const load = (w) => {
    let n = 0;
    for (const l of w.lanes) n += l.q.length;
    return n;
  };
  tick += dt;
  if (tick > 0.4) {
    for (const w of gates) {
      const W = want(w, dens);
      // a vehicle every couple of seconds on each lane of a busy road, and no more than the street is meant to hold
      if (W && load(w) < W * 1.1 + 0.5 && rnd() < Math.min(0.95, tick * dens * w.cars * (w.c < 4.5 ? 0.45 : 0.03)))
        squeeze(w.lanes[(w.gate = ((w.gate || 0) + 1) % w.lanes.length)], true);
    }
    tick = 0;
    summon(spot);
  }
  for (owed = Math.min(owed + (live.length * dt) / 0.8, 200); owed > 1; owed--) {
    const w = live[turn++ % live.length],
      W = want(w, dens),
      have = load(w);
    // whoever has been stuck for long, and not at a red light, is quietly taken off the road
    const may = !hidden || hidden(w);
    if (may) for (const l of w.lanes) if (l.q.length && l.q[0].wait > 25 && unseen(l.q[0])) leave(l.q[0]);
    // the last ones in a street that has been closed
    if ((w.e.shut || w.e.still) && have) for (const l of w.lanes) if (l.q.length && !l.q[0].own && unseen(l.q[0])) leave(l.q[0]);
    if (less > 0.2 && have > W + 0.5) {
      const { q } = pick(w.lanes),
        v = q[(rnd() * q.length) | 0];
      if (v && !v.quit && !v.own && driver.at && away(v, driver.at)) ((v.quit = 0.01), quits.add(v));
    }
    if (may && have < W * 0.8 && w.len > 14) squeeze(pick(w.lanes));
    else if (may && have > W * 1.3 + 2) {
      const l = pick(w.lanes);
      if (l.q.length && unseen(l.q[l.q.length - 1])) leave(l.q[l.q.length - 1]);
    }
  }
}
function squeeze(lane, start) {
  const p = start ? 1 : 3 + rnd() * Math.max(1, lane.way.len - 6),
    q = lane.q;
  let i = 0;
  while (i < q.length && q[i].p > p) i++;
  if (i > 0 && q[i - 1].p - q[i - 1].L - p < 3) return;
  if (i < q.length && p - 6 - q[i].p < 3) return;
  if (!unseenAt(lane.way, p)) return;
  const v = add(lane, p, i);
  if (i < q.length - 1 && p - v.L - q[i + 1].p < 1) return leave(v);
  v.v = i > 0 ? Math.min(v.v0 * 0.6, q[i - 1].v) : v.v0 * 0.6;
}
export function enter(cell, small) {
  addCell(cell, small);
  link();
}
/** the same bit by bit; whoever calls ties the streets together afterwards, relink(), before the next focus() */
export const entering = adding;
/** A street made by hand has no ways of the traffic, or few (js/th/chiang-khan): the lanes to it end a little before its line. While it is closed
 * those have a barrier as well (mouths.js) and nobody drives there: [street, its end] of each */
export function loose() {
  const out = [];
  let all = null;
  for (const c of closed.lines()) {
    // (none of the streets about is anywhere near most of them)
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (let i = 0; i < c.length; i += 2) {
      x0 = Math.min(x0, c[i] - O.x - 30);
      x1 = Math.max(x1, c[i] - O.x + 30);
      y0 = Math.min(y0, c[i + 1] + O.z - 30);
      y1 = Math.max(y1, c[i + 1] + O.z + 30);
    }
    const by = (e, i) => e.X[i] > x0 && e.X[i] < x1 && e.Y[i] > y0 && e.Y[i] < y1;
    all = [];
    for (const l of edges.values()) for (const e of l) if (by(e, 0) || by(e, e.X.length - 1)) all.push(e);
    if (!all.length) continue;
    let long = 0;
    for (let i = 2; i < c.length; i += 2) long += dist(c[i] - c[i - 2], c[i + 1] - c[i - 1]);
    const near = (e, i) => closed.off(c, e.X[i] + O.x, e.Y[i] - O.z);
    for (const e of all) if (e.shut && near(e, 0) < 7) long -= 2 * e.len;
    if (long < 0) continue; // most of it is known to the traffic
    const alone = (e, n) => [...n.out, ...n.in].every((w) => w.e === e);
    for (const e of all) {
      if (e.shut || e.len < 6 || (alone(e, e.a) && alone(e, e.b))) continue; // a scrap that leads nowhere
      for (const n of [e.a, e.b]) if (near(e, n === e.a ? 0 : e.X.length - 1) < 25 && alone(e, n)) out.push([e, n]);
    }
  }
  return out;
}
// A side street from which the only way on is the closed one is still as well: cars would drive through the barrier and be gone. So is
// every street that comes in half-way along it, also where it goes on at the other side: there is a barrier on both, and people between them.
function still() {
  const was = [],
    shut = [];
  for (const l of edges.values())
    for (const e of l) {
      if (e.still) was.push(e);
      if (e.shut) shut.push(e);
      e.still = false;
    }
  let now = 0;
  const within = (n) => new Set([...n.out, ...n.in].map((w) => w.e).filter((e) => e.shut)).size > 1;
  let ends = new Set([...shut.flatMap((e) => [e.a, e.b]), ...loose().map((q) => q[1])]);
  while (ends.size) {
    const next = new Set();
    for (const n of ends) {
      const open = new Set([...n.out, ...n.in].map((w) => w.e).filter((e) => !e.shut && !e.still));
      if (open.size !== 1 && !within(n)) continue;
      for (const e of open) {
        e.still = true;
        now++;
        next.add(e.a === n ? e.b : e.a);
      }
    }
    ends = next;
  }
  return now !== was.length || was.some((e) => !e.still);
}
/** test(e): is this street closed to traffic now (closed.js)? Who is in it dissolves, who was on the way there takes another.
 * Gives the streets that have changed, or null. Who would be seen dissolving drives on, and is gone when nobody looks */
export function close(test) {
  const changed = [];
  for (const l of edges.values())
    for (const e of l) {
      const on = !!test(e);
      if (on !== !!e.shut) ((e.shut = on), changed.push(e));
    }
  if (!still() && !changed.length) return null;
  forget();
  for (const v of cars) {
    if (v.lane.way.e.shut || v.lane.way.e.still) {
      if (!v.own && unseen(v)) leave(v);
      else if (v.lane.way.e.shut) route(v);
      continue;
    }
    const k = v.path.findIndex((l) => l.way.e.shut || l.way.e.still);
    if (k < 0) continue;
    v.path.length = k;
    v.picked = null;
    route(v);
  }
  gates = gates.filter((w) => !w.e.shut && !w.e.still);
  return changed;
}
export function exit(k, apart = false) {
  const l = edges.get(k);
  if (!l) return;
  for (const e of l) for (const w of e.ways) clearWay(w);
  live = live.filter((w) => w.e.cell.key !== k);
  gates = gates.filter((w) => w.e.cell.key !== k);
  dropCell(k);
  if (!apart) link();
}
export const relink = link;
export const relinking = linking;
export { untie };
export const point = (w, p, o) => at(w, p, o, [0, 0, 0, 0]);
