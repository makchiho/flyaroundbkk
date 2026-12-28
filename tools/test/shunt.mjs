// node tools/test/shunt.mjs [-v]: what was hit slides, spins and stops, does not go through walls; a row of parked scooters falls over one after the
// other; and a car that stands askew after it finds its own way back into the lane
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { knock, slide, home, pick, lies } from '../../js/play/shunt.js';
const loud = process.argv.includes('-v'),
  { hypot, abs, cos, sin, PI } = Math,
  DT = 1 / 60;
const stand = (id, x, z, a, more) => ({ id, S: SPECS[id], x, z, y: 0, a, vx: 0, vz: 0, va: 0, roll: 0, pitch: 0, down: 0, since: 0, look: { seed: 0.5 }, ...more }); // prettier-ignore
const box = (s) => ({ x: s.x, z: s.z, y0: 0, y1: 1.5, yaw: s.a, hl: s.S.size[0] / 2, hw: s.S.size[1] / 2, v: s.vx * cos(s.a) - s.vz * sin(s.a), id: s, ride: { v: s, id: s.id } }); // prettier-ignore
const world = (list, wall = 1e9) => {
  const told = [],
    solids = (x, z, r, out) => (list.forEach((s) => hypot(s.x - x, s.z - z) < r + 4 && out.push(box(s))), out);
  return {
    told,
    push: (x, z, r, y, h, o) => ((o[0] = Math.min(0, wall - r - x)), (o[1] = 0), o),
    ground: () => ({ y: 0 }),
    solids,
    all: solids,
    shove: (b, h) => ((b.ride.v.x += h.dx), (b.ride.v.z += h.dz), knock(b.ride.v, h)),
    tell: (x, y, z, speed, mass, into) => told.push({ speed, into }),
  };
};
const run = (list, W, secs) => {
  for (let t = 0; t < secs; t += DT) for (const s of list) slide(s, DT, W);
};
// rammed in the tail corner at 10 m/s
let s = stand('sedan', 0, 0, 0),
  W = world([s]);
knock(s, { jx: 1240 * 8, jz: 0, x: -2.2, z: 0.7, hard: 10 });
run([s], W, 5);
if (loud) console.log('rammed:', s.x.toFixed(1), 'm on, turned', ((s.a * 180) / PI).toFixed(0), 'degrees');
assert.ok(s.x > 3 && s.x < 14, 'it is shoved some metres: ' + s.x);
assert.ok(abs(s.a) > 0.25 && abs(s.a) < 4, 'and turns: ' + s.a);
assert.ok(s.vx === 0 && s.va === 0, 'and comes to rest');
// against a wall
s = stand('hatch', 0, 0, 0);
W = world([s], 6);
knock(s, { jx: 1040 * 14, jz: 0, x: -1.9, z: 0, hard: 14 });
let far = 0;
for (let t = 0; t < 4; t += DT) (slide(s, DT, W), (far = Math.max(far, s.x + s.S.size[0] / 2)));
assert.ok(far < 6.3 && W.told.some((e) => e.into === 'wall'), 'a wall holds it: ' + far);
// a car pushes the next
const a = stand('sedan', 0, 0, 0),
  b = stand('taxi', 5.4, 0.3, 0);
W = world([a, b]);
knock(a, { jx: 1240 * 7, jz: 0, x: -2.2, z: 0, hard: 9 });
run([a, b], W, 5);
assert.ok(b.x > 6 && b.x - a.x > 4.2, `the next one gets it too: ${a.x}, ${b.x}`);
// scooters in a row, 70 cm apart: the first one takes them all along, one after the other
const row = Array.from({ length: 8 }, (_, i) => stand(i % 2 ? 'scooter' : 'moped', 0, i * 0.7, 0, { roll: 0.12 }));
W = world(row);
knock(row[0], { jx: 0, jz: 170 * 1.2, x: 0, z: -0.3, hard: 3 });
const when = row.map(() => 0);
for (let t = 0; t < 6; t += DT) row.forEach((q, i) => (slide(q, DT, W), q.down && !when[i] && (when[i] = t || DT)));
if (loud) console.log('row falls at', when.map((t) => t.toFixed(2)).join(' '));
assert.ok(
  row.every((q) => q.down && abs(q.roll) > 1.3 && lies(q) > 0.1),
  'the whole row lies',
);
assert.ok(when.every((t, i) => !i || t >= when[i - 1]) && when[7] > when[0] + 0.4 && when[7] < 3, 'one after the other');
for (let t = 0; t < 2 && !pick(row[3], DT); t += DT);
assert.ok(!row[3].down && !row[3].roll, 'and can be picked up');
// home: from every angle and up to four metres off its lane, which runs along x
for (const [z, turn] of [
  [2, 0.4],
  [-3, -1],
  [1, 2],
  [-2, PI],
  [0, -PI / 2],
  [4, 1.2],
]) {
  // prettier-ignore
  s = stand('sedan', 0, z, turn);
  W = world([s]);
  let t = 0,
    how = '';
  for (; t < 40 && !how; t += DT) {
    const c = cos(s.a),
      n = sin(s.a);
    how = home(s, { x: s.x + c * 1.3 + 7, z: 0, a: 0 }, DT, W);
    assert.ok(Number.isFinite(s.x + s.z + s.a), 'numbers' + n);
  }
  if (loud)
    console.log(`from ${z} m, ${((turn * 180) / PI).toFixed(0)} degrees: ${how} after ${t.toFixed(1)} s, ${s.x.toFixed(0)} m on`);
  assert.equal(how, 'there', `from ${z} m, ${turn}`);
}
// what lies is itself something one can step on (js/play/solid.js): it must not climb up its own side
assert.match(readFileSync(new URL('../../js/play/vehicles.js', import.meta.url), 'utf8'), /ground: \(x, z, y\) => solid\.ground\(x, z, y(?: - [\d.]+)?, (?:FIXED|\{ fixed: true \})\)/); // prettier-ignore
console.log('shunt ok');
