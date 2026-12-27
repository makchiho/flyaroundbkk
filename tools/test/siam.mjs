// What js/th/roadside/siam.js sets on the pavements of Rama I Road: on the paving, in nothing else, and with room to walk past. SHOW=1 names all.
import '../test/dummy/files.mjs';
import assert from 'node:assert/strict';
import { open } from './dummy/page.mjs';
const B = await open('?still&live&n=1&lite&at=300,120,60,0,25,0&h=16.5');
const solid = await import('../../js/play/solid.js'),
  { hooks } = await import('../../js/hooks.js'),
  { O } = await import('../../js/land/frame.js'),
  { THINGS, KERB, at, rows } = await import('../../js/th/roadside/siam.js'),
  SOFT = { cone: 0.2, stools: 0.5, planter: 0.45, aboard: 0.4 }; // half their width, where nobody bumps into them
const load = async (x, z) => {
  for (let i = 0, k = 0; i < 3000 && k < 40; i++) {
    window.tick(1 / 30);
    solid.load(x, z, 45); // after the tick: that clears what is far from whoever flies
    if (solid.ready(x, z, 45) && hooks.groundY) k++;
    await new Promise((r) => setTimeout(r, 3));
  }
  assert(solid.ready(x, z, 45), 'the ground did not come');
};
let wrong = 0;
await load(THINGS[0][1], -KERB.south[0][1]);
const { R } = rows(() => 0.15);
const mine = THINGS.map((t, i) => ({ x: R[i * 16], z: R[i * 16 + 2], yaw: R[i * 16 + 3], name: t[3] }));
for (const [i, m] of mine.entries()) {
  const x = m.x - O.x,
    z = m.z - O.z,
    said = [],
    [l, w] = SOFT[m.name]
      ? [SOFT[m.name], SOFT[m.name]]
      : m.name === 'scooter'
        ? [0.8, 0.25]
        : m.name === 'winStand'
          ? [1.2, 0.5]
          : [0.95, 0.45];
  if (Math.hypot(x - load.x, z - load.z) > 25 || load.x === undefined) (([load.x, load.z] = [x, z]), await load(x, z));
  solid.remove('rama1');
  for (const u of [-1, -0.5, 0, 0.5, 1])
    for (const v of [-1, 0, 1]) {
      const px = x + u * l * Math.cos(m.yaw) + v * w * Math.sin(m.yaw),
        pz = z - u * l * Math.sin(m.yaw) + v * w * Math.cos(m.yaw),
        g = solid.ground(px, pz, 0.6);
      if (g.kind === 'asphalt') said.push('on the road');
      if (g.y > 0.6) said.push('up on ' + g.y.toFixed(2));
      const s = solid.inside(px, pz, 0.05, 0.4, 1.6)[0];
      if (s) said.push(`in ${s.kind} ${s.hl?.toFixed(1) ?? ''} high ${s.y1?.toFixed(1)}`);
    }
  if (m.name !== 'tent') mine.forEach((o, j) => o.name !== 'tent' && j < i && Math.hypot(o.x - m.x, o.z - m.z) < (m.name === o.name && /scooter|cone/.test(m.name) ? 0.6 : 1.4) && said.push('on ' + o.name)); // prettier-ignore
  // across the pavement here: the widest way free
  const [side, e] = THINGS[i];
  let run = 0,
    most = 0;
  for (let d = 0.3; d < 14; d += 0.1) {
    const [E, N] = at(side, e, d);
    if (d > 1.5 && solid.inside(E - O.x, -N - O.z, 0.05, 0.4, 1.6).some((q) => q.constructor.name === 'Wall')) break; // behind it is a room
    const own = mine.some((o) => Math.hypot(o.x - E, o.z + N) < 0.75);
    if (own || solid.inside(E - O.x, -N - O.z, 0.05, 0.4, 1.6).length || solid.ground(E - O.x, -N - O.z, 0.6).kind === 'asphalt')
      run = 0;
    else most = Math.max(most, (run += 0.1));
  }
  if (most < 1.6) said.push('leaves ' + most.toFixed(1) + ' m to walk');
  if (said.length) wrong++;
  if (said.length || process.env.SHOW) console.log(THINGS[i].slice(0, 4).join(' '), '->', [...new Set(said)].join(', ') || 'free, way ' + most.toFixed(1)); // prettier-ignore
}
const g = B.mods.people.groups().get('rama1');
assert(g?.a.length >= 8 * 24, 'nobody waits');
// nobody stands in anybody, nor in a stand
for (let i = 0; i < g.a.length; i += 24) {
  const [x, , z] = g.a.subarray(i, i + 3);
  for (let j = 0; j < i; j += 24) assert(Math.hypot(g.a[j] - x, g.a[j + 2] - z) > 0.5, `two people at ${x},${z}`);
  await load(x, z);
  const s = solid.inside(x, z, 0.15, 0.4, 1.6)[0];
  for (const m of mine) {
    if (m.name === 'tent') continue;
    const dx = x + O.x - m.x,
      dz = z + O.z - m.z,
      u = dx * Math.cos(m.yaw) - dz * Math.sin(m.yaw),
      v = dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw);
    if (Math.abs(u) < 1.1 && Math.abs(v) < 0.65) (wrong++, console.log('someone at', x, z, 'in', m.name));
  }
  if (s) (wrong++, console.log('someone at', x, z, 'in', s.kind));
}
assert.equal(wrong, 0, wrong + ' stand wrong');
// "Walk" on the start screen: put down just there, on a good place, with four metres free ahead
const spot = await import('../../js/play/spot.js'),
  [sx, sz] = [spot.START[0] - O.x, -spot.START[1] - O.z];
await load(sx, sz);
const p = spot.choose(sx, sz, spot.START[2]);
assert(p.sure && Math.hypot(p.x - sx, p.z - sz) < 0.01, 'put down elsewhere');
assert.equal(spot.faults(p, p.yaw), 0, 'the start has faults');
for (const m of mine) {
  const e = m.x - spot.START[0],
    n = -m.z - spot.START[1],
    on = e * Math.sin(p.yaw) + n * Math.cos(p.yaw),
    by = e * Math.cos(p.yaw) - n * Math.sin(p.yaw);
  assert(!(on > -3 && on < 4 && Math.abs(by) < 1.2), m.name + ' stands before the first picture');
}
console.log('siam ok', mine.length);
process.exit();
