// Footprints of the player in the sand: the last 27 steps, which the ground draws itself (uStep in js/shade/land.js). In dry sand they stay for
// a minute and more; where the sea runs up it wipes them out with its next wave.
import { hooks } from '../../hooks.js';
import { land } from '../../land/index.js';
import { own } from '../../land/show.js';
import play from '../../play/index.js';
const V = own.uStep.value, // the first only says whether there are any
  MOST = V.length,
  LAST = 90, // seconds in dry sand
  WET = 20, // seconds where the waves reach, if they have not wiped it out before (js/shade/land.js)
  { sin, cos, hypot, min, max } = Math;
const steps = []; // { x, z, yaw, t, life }, the oldest first
let from = null, // where the last one was
  side = 1,
  now = 0;
hooks.shift.push((dx, dz) => {
  for (const q of from ? [...steps, from] : steps) ((q.x += dx), (q.z += dz));
});
function tread(me) {
  if (play.mode !== 'foot' || me.on !== 'foot') return void (from = null);
  if (!from || hypot(me.x - from.x, me.z - from.z) > 4) return void (from = { x: me.x, z: me.z });
  const dx = me.x - from.x,
    dz = me.z - from.z,
    pace = hypot(me.vx, me.vz) > 3 ? 1.15 : 0.68;
  if (hypot(dx, dz) < pace) return;
  from.x = me.x;
  from.z = me.z;
  side = -side;
  const wide = Math.sin(me.x * 7.3 + me.z * 5.1); // no two steps alike
  const yaw = Math.atan2(dx, -dz),
    x = me.x + cos(yaw) * (0.1 + 0.015 * wide) * side,
    z = me.z + sin(yaw) * (0.1 + 0.015 * wide) * side,
    y = land.at(x, z);
  if (land.kind(x, z) !== 8 || me.y > y + 0.25 || land.water(x, z) > y) return;
  // how far above the sea: land.water() knows it only where there is some, so look a few steps round
  let sea = null;
  for (const r of [3, 7, 12]) for (let k = 0; k < 8 && sea === null; k++) sea = land.water(x + r * sin((k * Math.PI) / 4), z + r * cos((k * Math.PI) / 4)); // prettier-ignore
  steps.push({
    x,
    z,
    yaw: yaw + (0.15 + 0.06 * wide) * side,
    side,
    deep: 0.85 + 0.15 * wide,
    t: now,
    life: sea !== null && y - sea < 0.09 ? WET : LAST,
  });
  if (steps.length > MOST - 1) steps.shift();
}
export function update(dt) {
  now += dt;
  tread(play.me);
  while (steps.length && now - steps[0].t > LAST) steps.shift();
  const near = own.uNear.value;
  V[0].w = steps.length;
  for (let i = 1; i < MOST; i++) {
    const q = steps[i - 1];
    if (q)
      V[i].set(
        q.x - near.x,
        q.z - near.z,
        Math.atan2(sin(q.yaw), cos(q.yaw)) + (q.side < 0 ? 10 : 0),
        // fades in the last third
        now - q.t < q.life ? Math.floor(now - q.t) + 0.95 * q.deep * max(0, min(1, 3 - (3 * (now - q.t)) / q.life)) : 0,
      );
    else V[i].w = 0;
  }
}
