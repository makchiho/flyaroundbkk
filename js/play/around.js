// The traffic round the player: gives its vehicles, moving and parked, to solid.js as boxes, and tells the drivers where the player is, so
// that they stop, wait and hoot (js/traffic/sim.js, guests). When js/play/vehicles.js is there it knows them all itself (solids).
import { play } from './index.js';
import { hooks } from '../hooks.js';
import { each } from '../traffic/about.js';
import { len } from './len.js';
import * as solid from './solid.js';
import { view } from './camera.js';
import { Q } from '../engine.js';
import { O, toCountry } from '../land/frame.js';
import * as boarding from '../traffic/boarding.js';
let TYPES = null,
  Tr = null,
  stood = [], // parked near by
  at = null,
  since = 9;
const me = { x: 0, y: 0, h: 0, r: 0.45, vx: 0, vy: 0, care: false };
const PLAIN = [4.5, 1.8, 1.5];
// b: a box to use again
const box = (v, x, y, z, yaw, speed, b = {}) => {
  const size = TYPES[v.k]?.size || PLAIN;
  b.x = x;
  b.z = z;
  b.y0 = y;
  b.y1 = y + size[2]; // a motorbike with somebody on it is taller than the bike
  b.yaw = yaw;
  b.hl = size[0] / 2;
  b.hw = size[1] / 2;
  b.v = speed;
  b.id = v;
  return b;
};
const boxes = []; // used again
function parked(x, z) {
  stood = [];
  for (const list of Tr.parked.values()) {
    const a = list[0];
    if (!a || Math.abs(a.x - x) > 1900 || Math.abs(a.z - z) > 1900) continue; // another cell
    for (const v of list) if (Math.abs(v.x - x) < 45 && Math.abs(v.z - z) < 45) stood.push(box(v, v.x, v.y || 0, v.z, v.a));
  }
  at = [x, z];
  since = 0;
}
play.movers.push((x, z, r, out) => {
  if (!Tr || !TYPES) return;
  if (play.vehicles?.solids) return play.vehicles.solids(x, z, r, out);
  if (!at || len(at[0] - x, at[1] - z) > 8 || ++since > 60) parked(x, z);
  for (const b of stood) out.push(b);
  let n = 0;
  each(x, z, r, (v) => {
    if (v.rx === undefined) return;
    const L = TYPES[v.k]?.size[0] || 4.5,
      k = v.nose - L / 2; // from the front axle to the middle
    boxes[n] = box(v, v.x + Math.cos(v.an) * k, (v.h + v.rh) / 2, -(v.y + Math.sin(v.an) * k), v.an, v.v, boxes[n]);
    out.push(boxes[n++]);
  });
});
// a driver has lost patience: play.on('hoot', (x, y, z, car) => {})
export function start(ctx, types) {
  ({ Tr } = ctx);
  TYPES = types;
  // the roof of it, and its middle: neither shows
  Tr.sim.seen.behind = (x, y, h) => [0.9, 2.2].every((u) => solid.ray(view.x, view.y, view.z, x, h + u, -y, 0.05, true) < 0.96);
  Tr.sim.told.hoot = (v) => play.tell('hoot', v.x, v.h + 1, -v.y, v);
}
/** does somebody of the traffic stand within a few metres of x, z that way? Then one waits behind them, and does not hang fast */
export const ahead = (x, z, dx, dz) => {
  for (const v of Tr?.sim.cars || []) {
    const a = v.x - x,
      b = -v.y - z,
      f = a * dx + b * dz;
    if (v.v < 1.5 && f > 0 && f < v.L + 7 && Math.abs(a * dz - b * dx) < 2.5) return true;
  }
  return false;
};
let began = 0; // the first drive of somebody new
// next: the mode that is just beginning
export function update(next = play.mode) {
  if (!Tr) return;
  if (next === 'drive') began ||= performance.now();
  if (play.folk && Tr.sim.stops.length) {
    const [E, N] = toCountry(play.me.x, play.me.z);
    boarding.tick(Tr.sim, play.folk, { E, N }, Q.slim, O);
  }
  Tr.sim.calm.on = !!play.newcomer?.() && (!began || performance.now() - began < 150e3);
  Tr.sim.calm.r = next === 'drive' ? 450 : 160;
  const { guests } = Tr.sim,
    i = guests.indexOf(me),
    here = next === 'foot' && play.body.mode !== 'swim' && play.body.mode !== 'dive';
  if (here) {
    me.x = play.me.x;
    me.y = -play.me.z;
    me.h = play.me.y;
    // and where that will be in a moment: whoever walks towards the road is seen on the pavement already
    me.vx = play.body.vx || 0;
    me.vy = -(play.body.vz || 0);
    me.care = !!play.newcomer?.();
    if (i < 0) guests.push(me);
  } else if (i >= 0) guests.splice(i, 1);
}
hooks.shift.push(() => (at = null));
