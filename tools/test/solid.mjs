// node tools/test/solid.mjs : walks through real streets of Bangkok and looks whether one ends up in a wall or falls through a bridge
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import { shape as towers } from '../../js/massing.js';
import { hooks } from '../../js/hooks.js';
import { tile, water } from './city.mjs';
import { geo } from '../../js/land/frame.js';
import { CITY } from '../../js/city.js';
const S = 1250,
  { x: GX, y: GY } = CITY.grid,
  at = (lon, lat) => {
    const [E, N] = geo(lon, lat);
    return [E, -N];
  },
  have = new Set(),
  lines = [];
async function around(x, z, r = 700) {
  for (const u of [-r, r])
    for (const w of [-r, r]) {
      const id = Math.floor((x + u - GX) / 5000) + '_' + Math.floor((-(z + w) - GY) / 5000);
      if (have.has(id)) continue;
      have.add(id);
      for (const [cell, D] of await tile(id)) {
        towers(D, GX + cell.cx * S, -(GY + cell.cy * S), S); // as js/massing.js does on the page
        for (const f of hooks.cell) f(cell, D);
        lines.push({ cell, D, x: GX + (cell.cx + 0.5) * S, z: -(GY + (cell.cy + 0.5) * S) });
      }
    }
}
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
// a random walk of so many metres that turns away from walls, in steps of 10 cm
function stroll(name, [x, z], metres, seed = 7) {
  const r = 0.28,
    rand = dice(seed),
    from = [x, z];
  let way = rand() * 6.28,
    y = solid.ground(x, z).y,
    gone = 0,
    bumps = 0,
    worst = 0;
  const asked = []; // every question once more at the end, to see how long they take
  while (gone < metres) {
    solid.load(x, z, 40);
    if (rand() < 0.004) way += rand() - 0.5;
    const nx = x + Math.sin(way) * 0.1,
      nz = z - Math.cos(way) * 0.1,
      p = solid.push(nx, nz, r, y + 0.45, 1.25),
      g = solid.ground(nx + p[0], nz + p[1], y);
    asked.push([nx, nz, y]);
    gone += 0.1;
    if (g.y > y + 0.46 || g.water !== null || Math.hypot(p[0], p[1]) > 0.35) {
      way += 1 + rand() * 2;
      bumps++;
      continue;
    }
    if (p[2]) {
      way += (rand() - 0.5) * 0.4;
      bumps++;
    }
    x = nx + p[0];
    z = nz + p[1];
    y = g.y;
    // now nothing may be left to push, and the head may not be in a wall
    const q = solid.push(x, z, r - 0.02, y + 0.45, 1.25);
    worst = Math.max(worst, Math.hypot(q[0], q[1]));
  }
  // processor time and not the clock on the wall: the machine may be busy with other things
  const was = process.cpuUsage(),
    out = [0, 0, 0],
    g = {};
  for (const [u, w, h] of asked) {
    solid.push(u, w, r, h + 0.45, 1.25, out);
    solid.ground(u, w, h, g);
  }
  const { user, system } = process.cpuUsage(was),
    us = (user + system) / asked.length / 2;
  console.log(
    `${name}: ${metres} m, ended ${Math.hypot(x - from[0], z - from[1]).toFixed(0)} m away at height ${y.toFixed(2)}, ${bumps} bumps,`,
    `deepest in a wall ${worst.toFixed(3)} m, ${us.toFixed(1)} us of processor time a question`,
  );
  return { worst, us };
}
const t0 = performance.now(),
  W = await water();
solid.water(W);
console.log('water', Math.round(performance.now() - t0), 'ms', W.top.length, 'sheets', W.bank.length, 'banks');
const PLACES = {
  Yaowarat: [100.5095, 13.7408],
  Siam: [100.532, 13.7442],
  'Tha Tien': [100.4925, 13.7455],
  Thonburi: [100.4835, 13.7265],
};
for (const [name, p] of Object.entries(PLACES)) {
  const [x, z] = at(...p);
  await around(x, z);
  let t = performance.now();
  solid.load(x, z, 300);
  t = performance.now() - t;
  console.log(name, 'built in', t.toFixed(0), 'ms', JSON.stringify(solid.stat), 'squares');
  const s = solid.street(x, z, 160);
  assert(s, 'a street near ' + name);
  const w = stroll(name, [s.x, s.z], 1000);
  assert(w.worst < 0.12, 'not in a wall');
  assert(w.us < 50, 'quick');
}
// along every elevated road near by: the deck carries, and nothing stands in the way of its middle
{
  let [x, z] = at(100.5385, 13.7575); // Victory Monument to Makkasan: expressway, ramps, railway
  await around(x, z, 1500);
  let holes = 0,
    stops = 0,
    n = 0;
  const seen = [];
  for (const c of lines) {
    for (const L of c.D.cars || []) {
      if (!L.h || L.c >= 8) continue;
      for (let i = 0; i + 1 < L.x.length; i++) {
        const l = Math.hypot(L.x[i + 1] - L.x[i], L.y[i + 1] - L.y[i]);
        for (let s = 0; s < l; s += 3) {
          const t = s / l,
            px = c.x + L.x[i] + (L.x[i + 1] - L.x[i]) * t,
            pz = c.z - L.y[i] - (L.y[i + 1] - L.y[i]) * t,
            h = L.h[i] + (L.h[i + 1] - L.h[i]) * t;
          if (Math.hypot(px - x, pz - z) > 1400) continue;
          solid.load(px, pz, 200);
          n++;
          const g = solid.ground(px, pz, h + 0.2);
          if (g.y < h - 0.25) seen.push(['hole', ++holes, px.toFixed(0), pz.toFixed(0), h, g.y, L.w, L.c].join(' '));
          const p = solid.push(px, pz, 0.8, g.y + 0.4, 1.2);
          if (Math.hypot(p[0], p[1]) > 0.05) {
            stops++;
            seen.push([px.toFixed(0), pz.toFixed(0), h.toFixed(1), L.w, L.c, p[0].toFixed(2), p[1].toFixed(2)].join(' '));
          }
        }
      }
    }
  }
  console.log(
    `decks: ${n} spots, ${holes} holes, ${stops} blocked`,
    seen.filter((_, i) => i % Math.ceil(seen.length / 12) === 0),
  );
  assert(holes === 0, 'nobody falls through a bridge');
}
// the river, and what is made by hand
{
  const [x, z] = at(100.4899, 13.7445); // the middle of the river at Tha Tien
  await around(x, z, 300);
  solid.load(x, z, 200);
  const g = solid.ground(x, z, 0);
  assert(g.kind === 'water' && g.water === -1.6 && g.y < -3, 'the river is wet');
  let bank = 0;
  for (let u = 0; u < 400 && !bank; u++) if (solid.wet(x + u, z) === null) bank = u;
  const p = solid.push(x + bank - 0.2, z, 0.5, -2.5, 1.5);
  assert(p[2] && Math.hypot(p[0], p[1]) > 0.1, 'who swims comes to the bank');
  // a house and one with an outline are there with their rooms, and plain again
  const { cell, D } = lines.find((l) => l.D.a?.length && l.D.poly?.n?.length && Math.hypot(l.x - x, l.z - z) < 2500),
    mid = [GX + (cell.cx + 0.5) * S, -(GY + (cell.cy + 0.5) * S)],
    i = [...Array(D.a.length / 4).keys()].map((k) => k * 4).find((k) => D.b[k + 1] > 80 && D.a[k + 2] > 300 && D.a[k + 3] > 300 && !(D.b[k + 3] >> 8)), // prettier-ignore
    hx = (D.a[i] / 65535 - 0.5) * S,
    hz = (0.5 - D.a[i + 1] / 65535) * S,
    [ox, oz] = [D.poly.p[0], D.poly.p[2]],
    inside = () => solid.push(mid[0] + hx, mid[1] + hz, 0.3, 1, 1.5)[2] > 0,
    edge = () => solid.push(mid[0] + ox, mid[1] + oz, 0.3, 1, 1.5)[2] > 0;
  const solids = [1, hx, hz, 1, 1, 0.3, -0.2, 0.2, 0, hx + 1, hz, 0.1, 1, 0, 0, 3];
  solid.load(mid[0] + hx, mid[1] + hz, 30);
  solid.load(mid[0] + ox, mid[1] + oz, 30);
  const full = solid.stat.shapes;
  assert(inside() && edge(), 'plain houses are solid');
  assert(solid.homes(cell, 'a', { boxes: [i], rings: [0], solids }));
  assert.equal(solid.stat.shapes, full + 2, 'two out, two in, and their roofs stay');
  const roof = solid.ground(mid[0] + hx, mid[1] + hz, 400).y;
  assert(roof > 3.5, 'nobody falls through the roof of a house with rooms: ' + roof);
  assert(!inside(), 'one can stand in the room');
  assert.equal(solid.ground(mid[0] + hx, mid[1] + hz, 0.3).kind, 'wood');
  assert(solid.ray(mid[0] + hx, 1.5, mid[1] + hz, mid[0] + hx + 2, 1.5, mid[1] + hz) < 0.5, 'thin walls stop the view');
  solid.homes(cell, 'a', { boxes: [i], solids: [] });
  assert(!inside() && edge(), 'the other one is back');
  solid.homes(cell, 'a', null);
  assert(inside() && solid.stat.shapes === full, 'and both');
  // after a jump far away the outlines are gone, and so may be all of the cell: nobody falls over that, and with them back it is plain again
  const kept = D.poly;
  const other = [...Array(kept.n?.length || 0).keys()].find((k) => k > 0 && kept.n[k] !== undefined) ?? 1;
  D.poly = null;
  assert(solid.homes(cell, 'b', { boxes: [], rings: [other * 4], solids: [] }), 'rooms for a house whose outline is gone');
  assert(solid.homes(cell, 'b', null));
  D.poly = kept;
  assert(inside() && edge() && solid.stat.shapes === full, 'as if nothing had been');
  // a hut turned by 30 degrees with a door, a stair and a post
  const X = x + 5000,
    Z = z;
  solid.add('test', {
    x: X,
    y: 1,
    z: Z,
    yaw: Math.PI / 6,
    boxes: [0, 0, 0, 2, 1, 0, 3],
    posts: [5, 0, 0.2, 0, 4],
    walls: [8, -3, 8, 3, 0, 2],
    floors: [-6, 0, -1, -6, 0, 1, -4, 2, -1, -4, 2, -1, -6, 0, 1, -4, 2, 1],
    kinds: [1, 1],
  });
  solid.load(X, Z, 50);
  const place = (u, w) => [
    X + u * Math.cos(Math.PI / 6) + w * Math.sin(Math.PI / 6),
    Z - u * Math.sin(Math.PI / 6) + w * Math.cos(Math.PI / 6),
  ];
  const stair = solid.ground(...place(-5, 0), 1.5);
  assert(Math.abs(stair.y - 2) < 1e-6 && stair.kind === 'wood' && stair.ny < 0.75, 'on the ramp');
  assert.equal(solid.ground(...place(0, 0), 4).y, 4, 'on the roof');
  const e = solid.push(...place(2.1, 0), 0.3, 1.2, 1.7);
  assert(Math.abs(Math.hypot(e[0], e[1]) - 0.2) < 1e-6, 'out of the wall');
  const a = place(-10, 0.5),
    b = place(10, 0.5);
  assert(Math.abs(solid.ray(a[0], 2.9, a[1], b[0], 2.9, b[1]) - 0.295) < 1e-6, 'sees the ramp first');
  assert(Math.abs(solid.ray(a[0], 3.5, a[1], b[0], 3.5, b[1]) - 0.4) < 1e-6, 'then the hut');
  assert(solid.ray(a[0], 4.5, a[1], b[0], 4.5, b[1]) === 1, 'and over it nothing');
  solid.moving([{ x: X + 20, z: Z, y0: 1, y1: 2.5, yaw: 0, hl: 2, hw: 1, id: 'car' }]);
  assert(solid.push(X + 22.1, Z, 0.3, 1.2, 1.7)[2] === 1 && solid.push(X + 22.1, Z, 0.3, 1.2, 1.7, [], 'car')[2] === 0, 'cars');
  assert.equal(solid.ground(X + 20, Z, 2).on, 'car');
  solid.remove('test');
  assert.equal(solid.ray(a[0], 3.5, a[1], b[0], 3.5, b[1]), 1, 'gone');
}
// a floor made anew is there again at once for whoever stands on it, not a few pictures later: they fell through the raft of a hut into the lake
{
  const raft = (y) =>
    solid.add('raft', { x: 30, y, z: 40, floors: [-4, 0, -4, 4, 0, -4, 4, 0, 4, -4, 0, -4, 4, 0, 4, -4, 0, 4] });
  solid.near(30, 40);
  raft(50);
  assert.equal(solid.ground(30.5, 40, 50.3).y, 50);
  solid.remove('raft');
  raft(50.2);
  assert.equal(solid.ground(30.5, 40, 50.5).y.toFixed(2), '50.20');
  solid.remove('raft');
}
// a cell whose streets run on over its edge says nothing about the ground beyond that: under a raised road nobody knew of yet one was put down
{
  const cx = Math.floor(-GX / S),
    c = { cx, cy: Math.floor(-GY / S), full: true },
    x = GX + (cx + 1) * S,
    z = -(GY + (c.cy + 0.5) * S);
  for (const k of [cx - 1, cx, cx + 1, cx + 2]) solid.uncell({ cx: k, cy: c.cy });
  solid.cell(c, { space: [-S / 2, S / 2 + 200, 0, -S / 2, S / 2] });
  solid.load(x, z, 120);
  assert.equal(solid.ready(x - 80, z, 12), true, 'its own ground');
  assert.equal(solid.ready(x + 80, z, 12), false, 'the neighbour has not come');
  solid.cell({ ...c, cx: cx + 1 }, {});
  solid.load(x, z, 120);
  assert.equal(solid.ready(x + 80, z, 12), true, 'the neighbour has come');
  for (const k of [cx, cx + 1]) solid.uncell({ cx: k, cy: c.cy });
}
// the bank of a road is where it is seen, however far it reaches: beside a raised road one drove metres under the picture
{
  const was = hooks.dug,
    x = GX - 9 * S,
    z = 12 * S;
  hooks.dug = (u) => 40 + (u - x) * 0.5;
  const g = solid.ground(x + 6, z, 44);
  assert.equal(g.y, 43);
  assert(g.nx < -0.4 && Math.abs(Math.hypot(g.nx, g.ny, g.nz) - 1) < 1e-6, 'and leans as it does');
  assert(Math.abs(solid.ray(x, 45, z, x + 20, 45, z) - 0.5) < 0.01, 'the camera stops at it');
  hooks.dug = was;
}
console.log('solid ok');
