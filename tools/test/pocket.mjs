// node tools/test/pocket.mjs: who is caught between walls is let out, where they last walked; who leans on a wall, stands in a small room with a
// door, on a roof or behind a low wall is left alone
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import * as walk from '../../js/play/walk.js';
import * as pocket from '../../js/play/pocket.js';
const X = 50000,
  Z = 50000,
  dt = 1 / 30,
  b = walk.body,
  wall = (x, z, hl, hw, top = 3) => [x, z, 0, hl, hw, 0, top],
  room = (x, half, door) => [
    ...wall(x - half - 0.1, 0, 0.1, half + 0.2),
    ...wall(x, -half - 0.1, half + 0.2, 0.1),
    ...wall(x, half + 0.1, half + 0.2, 0.1),
    ...(door ? wall(x + half + 0.1, -half / 2 - 0.25, 0.1, half / 2 - 0.25) : wall(x + half + 0.1, 0, 0.1, half + 0.2)),
  ];
solid.add('stage', {
  x: X,
  y: 0,
  z: Z,
  boxes: [...room(10, 0.5), ...room(20, 1, true), ...room(30, 3), ...wall(40, 0, 0.6, 0.6, 9), ...wall(52, 0, 1, 9)],
});
solid.load(X, Z, 90);
// pushes that way for so many seconds; the place one is taken to, or null
const push = (x, y, secs, yaw = Math.PI / 2, i = {}) => {
  walk.put(X + x, Z, yaw, y);
  pocket.forget();
  for (let t = 0; t < secs; t += dt) {
    walk.step(dt, { move: [0, 1], run: true, jump: Math.random() < 0.05, ...i }, yaw + t * 1.1);
    const up = pocket.step(dt, b, 1);
    if (up) return { ...up, t };
  }
  return null;
};
walk.put(X - 20, Z, Math.PI / 2, 0);
for (let t = 0; t < 4; t += dt) (walk.step(dt, { move: [0, 1] }, Math.PI / 2), assert(!pocket.step(dt, b, 1)));
const q = push(10, 0, 12);
assert(q && q.t > 4 && q.t < 6, 'let out of the hollow after ' + q?.t);
assert(q.x < X + 5 && q.x > X - 20 && Number.isFinite(q.y), 'and back where one walked');
assert(!push(20, 0, 9), 'a small room with a door');
assert(!push(30, 0, 9), 'a yard without a door is wide enough');
assert(!push(40, 9, 9, 0, { move: [0, 0], jump: false }), 'a narrow roof');
walk.put(X + 50.6, Z, Math.PI / 2, 0);
for (let t = 0; t < 12; t += dt)
  (walk.step(dt, { move: [0, 1] }, Math.PI / 2), assert(!pocket.step(dt, b, 1), 'leans on a wall'));
console.log('pocket ok');
