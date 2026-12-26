// Cars that only one player sees and the other players: nobody stands inside a car, and no car goes that is not in the way.
// node tools/test/online-apart.mjs
import assert from 'node:assert/strict';
import { part, touch } from '../../js/play/online/apart.js';
const half = () => [2.2, 0.9],
  eye = { x: 0, y: 0 },
  car = (x, y, an, v) => ({ x: x + Math.cos(an) * 1.3, y: y + Math.sin(an) * 1.3, rx: x - Math.cos(an) * 1.3, ry: y - Math.sin(an) * 1.3, an, v, h: 0 }), // prettier-ignore
  walker = (x, y, vx = 0, vy = 0) => ({ x, y, h: 0, an: 0, hl: 0.3, hw: 0.3, vx, vy }),
  driver = (x, y, an, v) => ({ x, y, h: 0, an, hl: 2.2, hw: 0.9, vx: Math.cos(an) * v, vy: Math.sin(an) * v }),
  box = (v) => ({ x: (v.x + v.rx) / 2, y: (v.y + v.ry) / 2, an: v.an, hl: 2.2, hw: 0.9 });
// t seconds of both, in frames of dt. -> the most a car showed while they were in one another, and the least it showed at all
function run(v, o, t = 6, dt = 1 / 60) {
  let inside = 0,
    least = 1;
  for (let i = 0; i < t / dt; i++) {
    for (const k of ['x', 'rx']) v[k] += Math.cos(v.an) * v.v * dt;
    for (const k of ['y', 'ry']) v[k] += Math.sin(v.an) * v.v * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    part([v], [o], eye, half, dt);
    const shows = 1 - (v.fade || 0);
    least = Math.min(least, shows);
    if (touch(box(v), o)) inside = Math.max(inside, shows);
  }
  return { inside, least, end: 1 - (v.fade || 0) };
}
for (const [what, v, o] of [
  ['a car drives at 50 km/h through somebody who stands', car(-40, 0, 0, 14), walker(0, 0)],
  ['a friend drives head on into a car, both 60 km/h', car(-50, 0, 0, 16.7), driver(50, 0.4, Math.PI, 16.7)],
  ['a friend crosses the way of a car', car(-28, 0, 0, 14), driver(0, -28, Math.PI / 2, 14)],
  ['a friend runs through a car that waits', car(0, 0, 0, 0), walker(0, -9, 0, 5)],
])
  for (const dt of [1 / 60, 1 / 20]) {
    const r = run({ ...v }, { ...o }, 6, dt);
    assert(r.inside < 0.12, `${what}: still ${Math.round(r.inside * 100)} % there, ${1 / dt} pictures a second`);
    assert.equal(r.end, 1, what + ': it never came back');
    if (dt < 0.02) console.log('ok  ', what + ':', Math.round(r.inside * 100), '% of it left where they meet, back afterwards');
  }
{
  const v = car(0, 0, 0, 0),
    gone = (t) => Array.from({ length: t * 60 }, () => part([v], [walker(0, 0)], eye, half, 1 / 60).length).some(Boolean);
  assert(!gone(2.5) && gone(1.5), 'a car that stays gone has to leave the traffic, but not at once');
  console.log('ok   a car that stands where somebody stays leaves the traffic after a while');
}
for (const [what, v, o] of [
  ['oncoming traffic one lane further', car(-50, 0, 0, 16.7), driver(50, 3, Math.PI, 16.7)],
  ['a car a metre and a half behind a friend at a light', car(0, 0, 0, 0), driver(5.9, 0, 0, 0)],
  ['a friend on the kerb beside a car', car(-40, 0, 0, 11), walker(0, 1.6)],
  ['a car on the bridge above', { ...car(-40, 0, 0, 14), h: 6 }, walker(0, 0)],
  ['the one I sit in', { ...car(-40, 0, 0, 14), own: true }, walker(0, 0)],
]) {
  assert.equal(run(v, o).least, 1, what + ' fades without need');
  console.log('ok  ', what + ' stays as it is');
}
