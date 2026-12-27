// node tools/test/hills.mjs : on foot where the ground is not level: up the road to Doi Suthep, over the slope beside it, through Chiang Mai
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import * as walk from '../../js/play/walk.js';
import { land } from '../../js/land/index.js';
import { country } from './city.mjs';
const dt = 1 / 30,
  b = walk.body;
let seed = 11;
const dice = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
for (const [name, lon, lat] of [
  ['Doi Suthep', 98.9216, 18.8049],
  ['Doi Inthanon', 98.4867, 18.5885],
  ['Chiang Mai', 98.9931, 18.787],
]) {
  const { x, z, cells } = await country(lon, lat);
  for (const [c, D] of cells) solid.cell(c, D);
  solid.load(x, z, 250);
  const s = walk.pavement(x, z, 200),
    seen = {};
  assert(Math.hypot(s.x - x, s.z - z) < 210, 'a place to stand near by');
  walk.put(s.x, s.z, s.yaw, s.y);
  let yaw = s.yaw,
    gone = 0,
    deep = 0,
    under = 0,
    jumps = 0,
    [low, high] = [1e9, -1e9];
  for (let k = 0; k < 30 * 150; k++) {
    if (k % 25 === 0) yaw += (dice() - 0.5) * 1.8;
    // back towards the middle when it gets too far for the heights that are loaded
    if (Math.hypot(b.x - x, b.z - z) > 260) yaw = Math.atan2(x - b.x, b.z - z);
    if (k % 60 === 0) solid.load(b.x, b.z, 80);
    const [px, py, pz] = [b.x, b.y, b.z];
    for (const n of walk.step(dt, { move: [0, 1], run: k % 300 > 200 }, yaw)) seen[n] = (seen[n] || 0) + 1;
    gone += Math.hypot(b.x - px, b.z - pz);
    if (b.mode !== 'foot') continue;
    const p = solid.push(b.x, b.z, 0.24, b.y + 0.5, 1.2);
    deep = Math.max(deep, Math.hypot(p[0], p[1]));
    if (Math.abs(b.y - py) > 0.55) jumps++;
    // a road may lie in a cutting, but not deeper than its banks
    if (b.y < land.at(b.x, b.z) - 6) under++;
    low = Math.min(low, b.y);
    high = Math.max(high, b.y);
  }
  console.log(
    `${name}: from ${s.y.toFixed(1)} m, walked ${gone.toFixed(0)} m between ${low.toFixed(1)} and ${high.toFixed(1)} m; deepest in a wall ${deep.toFixed(3)} m, ${jumps} jolts, ${under} under the ground`,
    seen,
  );
  assert(deep < 0.1 && !under && jumps < 5 && gone > 250);
}
// where a place made by hand has taken the map's streets away one arrives at the very spot, not on the next street of the map
{
  const { x, z, cells } = await country(98.29645, 7.89366);
  for (const [c, D] of cells) solid.cell(c, D);
  solid.load(x, z, 250);
  const s = walk.pavement(x, z);
  console.log(`Bangla Road: asked for, and put down ${Math.hypot(s.x - x, s.z - z).toFixed(1)} m away`);
  assert(Math.hypot(s.x - x, s.z - z) < 5);
}
console.log('hills ok');
