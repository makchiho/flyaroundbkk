// How being on foot feels, in numbers, in about 20 s: node tools/dev/walk/feel.mjs
// The body on a bare stage (starting, stopping, turning, gaps), then the camera at 60 frames a second behind somebody who runs about in
// Yaowarat and looks round with a hand on the mouse: jerks, how long it hangs close behind the head, what stands right before it.
import * as solid from '../../../js/play/solid.js';
import * as walk from '../../../js/play/walk.js';
import * as camera from '../../../js/play/camera.js';
import { tile, water } from '../../test/city.mjs';
import { geo } from '../../../js/land/frame.js';
const b = walk.body,
  dt = 1 / 60,
  X = 50000,
  Z = 50000,
  E = Math.PI / 2,
  step = (i, yaw = E) => walk.step(dt, { move: [0, 0], ...i }, yaw),
  until = (f, i, yaw, most = 5) => {
    let t = 0;
    while (!f() && t < most) (step(i, yaw), (t += dt));
    return t;
  },
  f2 = (v) => v.toFixed(2);
const rails = (x, z, hl, hw, top) => [
  ...[x, z, 0, hl, hw, 0, top],
  ...[x - hl + 0.09, z, 0, 0.09, hw, top, top + 1.1],
  ...[x + hl - 0.09, z, 0, 0.09, hw, top, top + 1.1],
];
const gaps = [1.5, 2, 2.5, 3, 3.5, 4, 4.5];
solid.add('stage', {
  x: X,
  y: 0,
  z: Z,
  boxes: gaps.flatMap((g, k) => [
    ...[10, 100 + k * 12, 0, 10, 3, 0, 9],
    ...[30 + g, 100 + k * 12, 0, 10, 3, 0, 9],
    ...rails(10, 200 + k * 12, 10, 3, 9),
    ...rails(30 + g, 200 + k * 12, 10, 3, 9),
  ]),
});
solid.load(X, Z + 150, 300);
const fresh = (x = 0, z = 0, y = 0) => walk.put(X + x, Z + z, E, y),
  w = { move: [0, 1] },
  run = { move: [0, 1], run: true };
fresh();
const jog = until(() => b.speed > 3.4 * 0.9, w),
  sprint = until(() => b.speed > 6.4 * 0.9, run);
let x = b.x,
  t = until(() => b.speed < 0.05, {});
console.log(`to a jog ${f2(jog)} s, on to a sprint ${f2(sprint)} s; from a sprint to a stop ${f2(t)} s and ${f2(b.x - x)} m`);
for (const [name, i, deg] of [
  ['jog', w, 90],
  ['jog', w, 180],
  ['sprint', run, 90],
  ['sprint', run, 180],
]) {
  // prettier-ignore
  fresh();
  until(() => false, i, E, 2);
  const yaw = E + (deg * Math.PI) / 180,
    v = b.speed;
  let low = v;
  t = until(() => (low = Math.min(low, b.speed)) && Math.abs(Math.sin((b.yaw - yaw) / 2)) < 0.05, i, yaw);
  console.log(
    `${name}, round by ${deg}: ${f2(t)} s, slowest ${f2(low)}, up to speed again after ${f2(until(() => b.speed > v * 0.9, i, yaw))} s`,
  );
}
// a gap between two roofs: running, jump at the edge (or at the parapet, and again on it)
const over = (z0, g, rail) => {
  fresh(6, z0, 9);
  let pressed = false,
    again = false;
  for (let k = 0; k < 60 * 7; k++) {
    const left = X + 20 - b.x;
    let jump = false;
    if (!pressed && b.mode === 'foot' && left < (rail ? 0.9 : 0.35)) jump = pressed = true;
    else if (rail && pressed && !again && b.mode === 'climb' && b.time > 0.15) jump = again = true;
    step({ ...run, jump });
    if (b.x > X + 20 + g + 1.5 && b.y > 8.9) return 'over';
    if (b.y < 5) return 'fell';
  }
  return 'stuck ' + b.mode;
};
console.log('gap between bare roofs:', gaps.map((g, k) => `${g} m ${over(100 + k * 12, g)}`).join(', '));
console.log('with parapets of 1.1 m:', gaps.map((g, k) => `${g} m ${over(200 + k * 12, g, true)}`).join(', '));
// ---- the camera ----
const [cx, cy] = geo(100.5095, 13.7408),
  cz = -cy;
for (const id of ['4_5', '5_5', '4_6', '5_6']) for (const [cell, D] of await tile(id)) solid.cell(cell, D);
solid.water(await water());
solid.load(cx, cz, 250);
const s = walk.pavement(cx, cz);
// a gap one metre wide near Yaowarat, entered askew, no hand on the mouse: how soon does the camera look along it, and from how far?
for (const askew of [0, 25, 50, -40]) {
  solid.load(-2310, 537, 60);
  const yaw = ((27 + askew) * Math.PI) / 180;
  walk.put(-2310, 537, yaw, 0);
  camera.cut(yaw);
  let near = 0;
  for (let k = 0; k < 60 * 5; k++) {
    walk.step(dt, { move: [0, 1] }, camera.view.yaw);
    camera.follow(dt, { at: [b.x, b.y + 1.42, b.z], yaw: b.yaw, speed: Math.hypot(b.vx, b.vz), way: Math.atan2(b.vx, -b.vz), back: 3.2, up: 0.28, side: 0.42, view: 'over' }); // prettier-ignore
    if (camera.view.back < 1.4) near++;
  }
  console.log(`narrow gap, ${askew} degrees askew: after 5 s and ${f2(Math.hypot(b.x + 2310, b.z - 537))} m it looks ${((camera.view.yaw * 180) / Math.PI - 27).toFixed(0)} degrees off the gap from ${f2(camera.view.back)} m; close for ${f2(near / 60)} s`); // prettier-ignore
}
walk.put(s.x, s.z, s.yaw, s.y);
let seed = +process.argv[2] || 5,
  want = 0, // how fast the hand turns the view
  spin = 0;
const dq = (x, z, a) => x * Math.sin(a) - z * Math.cos(a);
const dice = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647),
  n = 60 * 150,
  sum = { jerks: 0, snaps: 0, close: 0, tight: 0, blocked: 0, before: 0, swings: 0, sunk: 0, nods: 0 },
  places = [],
  tightly = [];
camera.cut(s.yaw);
let was = null,
  far = 3,
  slow = 0,
  tilt = null,
  cost = 0,
  walked = 0;
for (let k = 0; k < n; k++) {
  if (k % 40 === 0) want = dice() < 0.45 ? 0 : (dice() - 0.5) * 3.2;
  if (k % 60 === 0) solid.load(b.x, b.z, 120);
  spin += (want - spin) * 0.12;
  // held up by a wall: the player turns away from it
  if (b.speed < 0.6) slow++;
  else slow = 0;
  if (slow > 40) ((want = 3), (slow = 0));
  const i = { move: [0, 1], run: k % 900 > 500, jump: k % 401 === 0 },
    t0 = performance.now();
  walk.step(dt, i, camera.view.yaw);
  walked += performance.now() - t0;
  const e = { at: [b.x, b.y + 1.42, b.z], yaw: b.yaw, speed: Math.hypot(b.vx, b.vz), back: 2.9 + Math.min(1, b.speed / 6.4) * 0.8, up: 0.28, side: 0.42, view: 'over' }, // prettier-ignore
    t1 = performance.now(),
    v = camera.follow(dt, e, [spin * dt, Math.sin(k / 170) * 0.002]);
  cost += performance.now() - t1;
  // the camera as seen from the body, turned with the view: what moves here is felt as a jerk
  const dx = v.x - b.x,
    dz = v.z - b.z,
    c = Math.cos(v.yaw),
    q = Math.sin(v.yaw),
    now = [dx * c + dz * q, v.y - b.y, -dx * q + dz * c],
    d = was ? Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) : 0;
  if (b.mode === 'foot') {
    if (d > 0.1) sum.jerks++;
    if (d > 0.5) (sum.snaps++, places.push([k / 60, b.x - cx, b.z - cz, ...was, ...now].map((v) => v.toFixed(1)).join(' ')));
    if (v.back < 1.4) (sum.close++, k % 30 === 0 && tightly.push([b.x - cx, b.z - cz].map((v) => v.toFixed(0)).join(' ')));
    if (solid.inside(v.x, v.z, 0.12, v.y - 0.12, 0.24).length) sum.tight++;
    if (solid.ray(b.x, b.y + 1.5, b.z, v.x, v.y, v.z) < 0.999) sum.blocked++;
    // something big within 1.9 m before the lens, to the side of the player
    const near = [-0.55, 0.55, -0.35, 0.35].filter((a) => {
      const h = v.ry + a;
      return solid.ray(v.x, v.y, v.z, v.x + Math.sin(h) * 1.9, v.y, v.z - Math.cos(h) * 1.9, 0) < 1;
    });
    if (near.length) sum.before++;
    // the top of the head (1.72 m) below the lower edge of the picture; a nod: the look tilts faster than 90 degrees a second
    const deep = Math.max(0.05, dq(b.x - v.x, b.z - v.z, v.yaw));
    if (v.rx - Math.atan2(b.y + 1.72 - v.y, deep) > (v.fov * Math.PI) / 360) sum.sunk++;
    if (tilt !== null && Math.abs(v.rx - tilt) > Math.PI / 120) sum.nods++;
    tilt = v.rx;
  }
  // how often it goes in or out by more than 60 cm
  if (Math.abs(v.back - far) > 0.6) ((far = v.back), sum.swings++);
  was = now;
}
const p = (v) => ((v / n) * 100).toFixed(1) + ' %';
console.log(
  `camera over ${n / 60} s: jerks of more than 10 cm a frame ${p(sum.jerks)}, more than half a metre ${sum.snaps} times; in or out by 60 cm ${sum.swings} times; closer than 1.4 m ${p(sum.close)};`,
  `in something ${p(sum.tight)}; player hidden ${p(sum.blocked)}; something big right before it ${p(sum.before)}; head below the picture ${p(sum.sunk)}; nods ${p(sum.nods)}`,
);
console.log(
  `a step costs ${((walked / n) * 1000).toFixed(0)} µs for the body and ${((cost / n) * 1000).toFixed(0)} µs for the camera`,
);
if (process.argv.includes('where')) console.log(places.slice(0, 30).join(' | '), '\nclose at', tightly.join(' | '));
