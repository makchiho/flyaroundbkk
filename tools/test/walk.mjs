// node tools/test/walk.mjs : steps, ledges, jumps, falls and swimming on a small stage, then a run through Yaowarat with the camera behind
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import * as walk from '../../js/play/walk.js';
import * as camera from '../../js/play/camera.js';
import { landing } from '../../js/play/landing.js';
import { tile, water } from './city.mjs';
import { geo } from '../../js/land/frame.js';
const b = walk.body,
  dt = 1 / 30,
  X = 50000, // far from the city, so that only the stage is there
  Z = 50000,
  go = (seconds, i = {}, yaw = Math.PI / 2) => {
    const news = [];
    for (let k = 0; k < Math.round(seconds / dt); k++)
      news.push(...walk.step(dt, { move: [0, 0], ...i, jump: i.jump && !k }, yaw));
    return news;
  },
  at = (x, z = 0, y = 0) => (walk.put(X + x, Z + z, Math.PI / 2, y), b),
  near = (a, c, e, what) => assert(Math.abs(a - c) < e, `${what}: ${a} is not ${c}`);
// all to the east of 0: stairs, a table 1 m high, a wall of 2 m, one of 3 m, a tower of 9 m
const block = (x, z, hl, hw, top) => [x, z, 0, hl, hw, 0, top];
solid.add('stage', {
  x: X,
  y: 0,
  z: Z,
  boxes: [
    ...[0, 1, 2, 3, 4].flatMap((k) => block(3 + k * 0.4, 0, 0.2, 1, 0.18 * (k + 1))),
    ...block(3, 10, 1, 1, 1),
    ...block(3, 20, 1, 1, 2),
    ...block(3, 30, 1, 1, 3),
    ...block(3, 40, 3, 3, 9),
    ...block(2.3, 50, 0.3, 1, 0.45),
    ...[4, 70, 0, 2, 2, 1.3, 1.8], // boards 1.3 m over the ground
  ],
});
solid.load(X, Z, 90);
const forward = { move: [0, 1] },
  run = { move: [0, 1], run: true };
at(0, 60);
go(2, forward);
near(b.speed, 3.4, 0.1, 'jogs');
go(2, run);
near(b.speed, 6.4, 0.1, 'runs');
const was = b.x;
go(1.5);
assert(b.speed === 0 && b.x - was > 1 && b.x - was < 3.2, `stops within three metres: ${b.x - was}`);
at(0, 60);
go(3, { move: [0, 0.4] });
near(b.speed, 1.3, 0.35, 'walks');
// up the stairs and off the end of them
at(1.5);
let high = 0;
for (let k = 0; k < 130; k++) {
  walk.step(dt, { move: [0, 0.5] }, Math.PI / 2);
  high = Math.max(high, b.y);
}
near(high, 0.9, 0.01, 'climbs stairs');
go(1, forward);
near(b.y, 0, 0.01, 'and comes down again');
// crouching: slowly, under boards one cannot pass upright, and up again only where there is room
at(0, 70);
go(3, forward);
assert(b.x - X < 2.1, 'does not fit upright: ' + (b.x - X));
at(0, 70);
walk.step(dt, { move: [0, 0], duck: true }, Math.PI / 2);
go(0.5);
assert(b.duck && b.low === 1, 'down');
go(4.5, forward);
near(b.speed, 0.85, 0.05, 'creeps');
assert(b.x - X > 3, 'under the boards: ' + (b.x - X));
go(0.5, { jump: true });
assert(b.duck && b.mode === 'foot', 'no room to stand up');
go(0.5, run);
assert(b.duck, 'nor to run');
go(4.5, forward);
assert(b.x - X > 6.5, 'through: ' + (b.x - X));
go(1, { jump: true });
assert(!b.duck && b.low === 0 && b.mode === 'foot' && b.y < 0.01, 'up, without a hop');
// ledges
at(1, 10);
go(1.5, forward);
near(b.x, X + 2 - 0.28, 0.02, 'is held by a table');
let news = go(2, { move: [0, 0], jump: true });
assert(news.includes('climb') && Math.abs(b.y - 1) < 0.01, 'climbs on to the table ' + news + b.y);
at(1.7, 20);
news = go(2, { jump: true });
assert(news.includes('climb') && Math.abs(b.y - 2) < 0.01, 'and on to a wall of two metres ' + news + b.y);
solid.holy.push([X - 5, Z + 15, X + 9, Z + 25]);
at(1.7, 20);
news = go(2, { jump: true });
assert(!news.includes('climb') && b.y === 0, 'but nobody climbs about in a temple');
solid.holy.pop();
at(1.7, 30);
news = go(2, { jump: true });
assert(news.includes('jump') && b.y === 0 && b.mode === 'foot', 'but not three');
// at a run a parapet costs no speed, and one leaps straight off it
at(-2, 10);
for (let k = 0, pressed = 0; k < 90 && b.x < X + 4.5; k++) {
  const jump = (!pressed && b.x > X + 1.2) || (pressed === 1 && b.mode === 'climb' && b.time > 0.15);
  if (jump) pressed++;
  const n = walk.step(dt, { move: [0, 1], run: true, jump }, Math.PI / 2);
  if (n.includes('jump')) news = ['leaps', b.speed];
}
assert(news[0] === 'leaps' && news[1] > 5, 'leaps off a parapet at speed ' + news);
// a jump is half a metre high
at(0, 60);
walk.step(dt, { move: [0, 0], jump: true }, 0);
high = 0;
for (let k = 0; k < 30; k++) (walk.step(dt, { move: [0, 0] }, 0), (high = Math.max(high, b.y)));
near(high, 0.55, 0.12, 'jumps');
// off the tower: falls, lies, gets up
at(3, 40, 9);
near(b.y, 9, 0.01, 'stands on the tower');
news = go(8, forward);
assert(news.includes('fall') && news.includes('up') && b.mode === 'foot' && b.y === 0, 'falls and gets up ' + news);
walk.put(X, Z + 60, 0);
walk.knock(9, 0);
news = go(4);
assert(news.includes('up') && b.x > X + 1.5 && b.x < X + 9, 'knocked over by a car ' + (b.x - X));
// a bench of 45 cm, walked up to at an angle: sits square to it, and gets up when asked to walk
at(1.75, 50);
b.yaw = Math.PI / 2 + 0.4;
const seat = walk.bench();
assert(
  seat && Math.abs(seat.high - 0.45) < 0.01 && Math.abs(Math.abs(seat.yaw) - Math.PI / 2) < 0.05,
  'a seat ' + JSON.stringify(seat),
);
assert(seat.yaw < 0 && seat.x > X + 2.1 && seat.x < X + 2.5, 'looks away from it');
walk.sit(seat);
go(1);
assert(b.mode === 'sit', 'sits');
go(1, forward);
assert(b.mode === 'foot', 'and gets up');
at(1.75, 10);
assert(!walk.bench(), 'a table of a metre is no seat');
// something that moves and has no direction yet must not take the player along into nowhere
at(0, 60);
solid.moving([{ x: X + 40, z: Z, y0: 0, y1: 1, yaw: undefined, hl: 1, hw: 0.4, id: 'bad' }]);
go(0.2, forward);
assert(Number.isFinite(b.x + b.y + b.z), 'still somewhere');
solid.moving([]);
// on the edge of the tower, legs over the side; gets up on the roof and not in the air
at(3, 40, 9);
{
  const from = [b.x, b.z];
  let edge = null;
  for (let k = 0; k < 60 && !(edge = walk.brink()); k++) b.x += 0.1;
  assert(edge && Math.abs(edge.high - 0.45) < 0.01 && Math.abs(edge.yaw - Math.PI / 2) < 0.06, 'an edge ' + JSON.stringify(edge));
  walk.sit(edge);
  go(1);
  assert(b.mode === 'sit' && Math.abs(b.y - 8.55) < 0.01, 'sits on the edge');
  go(0.1, forward);
  assert(b.mode === 'foot' && Math.abs(b.y - 9) < 0.01, 'and gets up on the roof ' + b.mode + b.y);
  b.yaw = -Math.PI / 2;
  [b.x, b.z] = from;
}
// ---- Yaowarat ----
const [x, y] = geo(100.5095, 13.7408),
  z = -y;
for (const id of ['4_5', '5_5', '4_6', '5_6'].filter((_, i) => i < 4))
  for (const [cell, D] of await tile(id)) solid.cell(cell, D);
solid.water(await water());
solid.load(x, z, 250);
const s = walk.pavement(x, z);
walk.put(s.x, s.z, s.yaw, s.y);
let seed = 5,
  yaw = s.yaw,
  worst = 0,
  walls = 0,
  gone = 0,
  far = 0;
const dice = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
camera.cut(yaw);
const seen = {},
  tuk = [];
for (let k = 0; k < 30 * 180; k++) {
  if (k % 20 === 0) yaw += (dice() - 0.5) * 1.6;
  if (k % 60 === 0) solid.load(b.x, b.z, 120);
  const i = { move: [0, 1], run: k % 300 > 150, jump: k % 97 === 0 },
    px = b.x,
    pz = b.z;
  for (const n of walk.step(dt, i, yaw)) seen[n] = (seen[n] || 0) + 1;
  gone += Math.hypot(b.x - px, b.z - pz);
  far = Math.max(far, Math.hypot(b.x - s.x, b.z - s.z));
  if (b.mode === 'foot') {
    const p = solid.push(b.x, b.z, 0.24, b.y + 0.5, 1.2);
    worst = Math.max(worst, Math.hypot(p[0], p[1]));
  }
  const v = camera.follow(
    dt,
    { at: [b.x, b.y + 1.5, b.z], yaw: b.yaw, speed: b.speed, back: 3, up: 0.25, side: 0.45, view: 'over' },
    [yaw - camera.view.yaw, 0],
  );
  // every six seconds: could the flying tuk-tuk come down here?
  if (k % 180 === 0 && b.mode === 'foot') {
    const p = landing(b.x, b.z, b.y);
    tuk.push(!p ? 0 : p.f > 900 ? 2 : 1);
  }
  // from the head to the camera nothing may stand in between, and the camera is in no house
  if (b.mode !== 'climb' && solid.ray(b.x, b.y + 1.5, b.z, v.x, v.y, v.z) < 0.999) walls++;
}
// behind the eyes and back again
{
  const w = {
      at: [b.x, b.y + 1.5, b.z],
      yaw: b.yaw,
      speed: 0,
      back: 3,
      up: 0.25,
      side: 0.45,
      view: 'over',
      eye: [b.x, b.y + 1.6, b.z],
    },
    see = () => {
      for (let k = 0; k < 60; k++) camera.follow(dt, w);
      return camera.view.eyes;
    },
    was = [see()];
  camera.swap();
  was.push(see());
  camera.swap();
  was.push(see());
  if (was.join() !== 'false,true,false') throw new Error('the view through the eyes: ' + was);
}
// in a talk, from whichever side one came: the other's face in the upper half and near the middle, the player beside it
{
  const [x, z] = [51000, 51000],
    y = solid.ground(x, z, 1e3).y;
  for (const from of [0, 1, 2, 3, 4, 5])
    for (const d of [1.1, 1.8, 2.8]) {
      const face = [x, y + 1.52, z - d],
        w = { at: [x, y + 1.42, z], yaw: 0, speed: 0, back: 2.9, up: 0.28, side: 0.42, fov: 54, view: 'over', face };
      camera.cut(from);
      let v;
      for (let k = 0; k < 150; k++) v = camera.follow(dt, w);
      const at = (p) => {
          const [a, b, c] = [p[0] - v.x, p[1] - v.y, p[2] - v.z],
            off = Math.atan2(a, -c) - v.ry;
          return [Math.atan2(Math.sin(off), Math.cos(off)), Math.atan2(b, Math.hypot(a, c)) - v.rx];
        },
        [side, up] = at(face),
        me = at([x, y + 1.55, z]);
      if (process.argv.includes('talk'))
        console.log(from, d, side.toFixed(2), up.toFixed(2), 'player', me.map((q) => q.toFixed(2)).join(' '));
      assert(Math.abs(side) < 0.08 && up > 0.12 && up < 0.36, `talk: the face stands at ${side}, ${up}`);
      assert(Math.abs(me[0]) > 0.22, `talk: the player hides the other one, ${me[0]}`);
    }
}
console.log(
  `Yaowarat: ran ${gone.toFixed(0)} m in 3 minutes, up to ${far.toFixed(0)} m away; deepest in a wall ${worst.toFixed(3)} m; camera behind a wall in ${walls} of 5400 frames`,
  seen,
);
const share = (n) => tuk.filter((v) => v >= n).length / tuk.length;
console.log(
  `the flying tuk-tuk finds room at ${(share(1) * 100).toFixed(0)} % of ${tuk.length} places, with a free way down at ${(share(2) * 100).toFixed(0)} %`,
);
assert(share(1) > 0.6, 'comes when one whistles');
assert(worst < 0.1, 'not in a wall');
assert(walls < 27, 'the camera sees the player');
// ---- across the river at Tha Tien: off the quay, under water and up again, out on the other side ----
const [rx, ry] = geo(100.4888, 13.7455);
for (const id of ['4_5', '4_6']) for (const [cell, D] of await tile(id)) solid.cell(cell, D);
solid.load(rx, -ry, 250);
walk.put(rx - 45, -ry, Math.PI / 2);
const told = [];
let deep = 0;
for (let k = 0; k < 30 * 220 && !told.includes('up'); k++) {
  if (k % 60 === 0) solid.load(b.x, b.z, 100);
  const wet = told.includes('swim') || told.includes('breath'),
    s = k / 30;
  told.push(...walk.step(dt, { move: [0, 1], run: true }, Math.PI / 2, wet && s > 30 && s < 34 ? -0.9 : 0));
  if (b.water !== null) deep = Math.max(deep, b.water - b.y);
}
console.log('the river:', told.join(' '), `| ${deep.toFixed(1)} m down, out ${(b.x - rx + 45).toFixed(0)} m further east`);
assert(told[0] === 'splash' && told.filter((n) => n === 'dive').length === 1 && deep > 1.7, 'dives');
assert(told.at(-1) === 'up' && b.mode === 'foot' && b.x > rx + 180, 'climbs out on the other bank');
// square against a pile in the middle of the river: a stroke aside and on; then against the side of a raft 9 m long
solid.add('pile', { x: rx + 60, y: 0, z: -ry, posts: [0, 0, 0.5, -5, 1], boxes: [20, 0, 0, 1, 4.5, -5, 6] });
solid.load(rx + 60, -ry, 100);
walk.put(rx + 55, -ry, Math.PI / 2, -2.8);
for (const [far, most] of [
  [62, 15],
  [82, 60],
]) {
  // prettier-ignore
  let s = 0;
  while (b.x < rx + far && s < most) (walk.step(dt, { move: [0, 1], run: true }, Math.PI / 2), (s += dt));
  assert(
    b.x >= rx + far && b.mode === 'swim',
    `a swimmer gets past what stands in the water: ${(b.x - rx).toFixed(1)} of ${far} m after ${s.toFixed(0)} s, ${b.mode}`,
  );
}
solid.remove('pile');
// whoever arrives where a raised way lies too low to stand under stands on it, elsewhere on the ground
solid.add('way', {
  x: X,
  y: 0,
  z: Z + 300,
  yaw: 0,
  floors: [-6, 0.7, -6, -6, 0.7, 6, 6, 0.7, 6, -6, 0.7, -6, 6, 0.7, 6, 6, 0.7, -6],
});
solid.load(X, Z + 300);
near(walk.pavement(X, Z + 300).y, 0.7, 0.01, 'arriving on a raised way');
near(walk.pavement(X, Z + 340).y, 0, 0.01, 'arriving on open ground');
// and nobody arrives in the closed hollow of a terrace, however high it is
solid.add('hollow', { x: X, y: 0, z: Z + 380, yaw: 0, walls: [-6, -6, 6, -6, 0, 2.3, 6, -6, 6, 6, 0, 2.3, 6, 6, -6, 6, 0, 2.3, -6, 6, -6, -6, 0, 2.3], floors: [-6, 2.3, -6, -6, 2.3, 6, 6, 2.3, 6, -6, 2.3, -6, 6, 2.3, 6, 6, 2.3, -6] }); // prettier-ignore
solid.load(X, Z + 380);
const out = walk.pavement(X, Z + 380);
assert(Math.max(Math.abs(out.x - X), Math.abs(out.z - Z - 380)) > 6 || out.y > 2, 'arriving in a closed hollow');
// whoever holds forward goes round a cabinet, but not along a house front, not off a quay, and not where both sides are shut
const thing = (z, boxes, extra) => (solid.add('thing' + z, { x: X, y: 0, z: Z + z, boxes, ...extra }), solid.load(X, Z + z));
thing(420, block(3, 0, 0.75, 0.4, 1.5));
for (const off of [-0.6, -0.3, -0.05, 0, 0.05, 0.3, 0.6]) {
  at(0, 420 + off);
  go(5, { move: [0, 1] });
  assert(b.x > X + 9, `round the cabinet from ${off}: ${(b.x - X).toFixed(1)}`);
  near(b.z, Z + 420, 1.2, 'and not far off the way');
}
thing(460, block(3, 0, 0.5, 9, 6));
at(0, 460.2);
go(6, { move: [0, 1] });
near(b.z, Z + 460.2, 0.05, 'stands before a house front');
thing(500, [...block(3, 0, 0.75, 0.4, 1.5), ...block(3, -1.2, 0.75, 0.4, 1.5), ...block(3, 1.2, 0.75, 0.4, 1.5)]);
at(0, 500);
go(6, { move: [0, 1] });
assert(b.x < X + 3 && Math.abs(b.z - Z - 500) < 0.05, 'three side by side are a wall');
// along a wall at a slant, and a pot and a bench stand at its foot: round it, and on; straight at the wall one stands
solid.add('pots', {
  x: X,
  y: 0,
  z: Z,
  boxes: [...block(210, 0.5, 10, 0.5, 3), ...block(208, -0.25, 0.25, 0.25, 1.2), ...block(209.3, -0.2, 0.75, 0.2, 0.9)],
});
solid.load(X + 210, Z, 90);
for (const lean of [1.7, 2, 2.3]) {
  walk.put(X + 206, Z - 0.6, lean, 0);
  go(4, run, lean);
  assert(b.x > X + 210, `hangs on a pot beside a wall, ${lean}, at ${b.x - X}`);
}
walk.put(X + 212, Z - 2, Math.PI, 0);
go(5, run, Math.PI);
near(b.x, X + 212, 0.3, 'straight at a wall one stands');
console.log('walk ok');
