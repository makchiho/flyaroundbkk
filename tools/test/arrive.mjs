// node tools/test/arrive.mjs : whoever goes to a famous place arrives where its place.js says; whoever goes elsewhere is left alone. Needs js/th/list.js
import './shell.mjs';
import assert from 'node:assert/strict';
const root = new URL('../../', import.meta.url).href,
  { places, arrival } = await import(root + 'js/th/index.js'),
  { site } = await import(root + 'js/th/site.js'),
  { geo } = await import(root + 'js/land/frame.js'),
  { FAMOUS } = await import(root + 'js/play/hud/thailand.js'),
  spots = FAMOUS.map((f) => [f[0], ...geo(f[3], f[4])]);
let n = 0;
for (const p of places.filter((p) => p.arrive)) {
  const { of, x, z, yaw } = p.arrive,
    s = site(p),
    want = s.toCountry(x, z);
  assert.ok([x, z, yaw].every(Number.isFinite), p.id);
  // further out than the fine land reaches from there (300 m), the place stands by its `level` alone, see arrived() in js/th/index.js
  assert.ok(Math.hypot(x, z) < 230 || p.level !== undefined, `${p.id}: arrives far from its zero and says no level`);
  const f = of && spots.find((q) => q[0] === of);
  assert.ok(!of || f, `${p.id}: nothing famous is called ${of}`);
  for (const [e, m] of [[s.E, s.N], ...(f ? [f.slice(1)] : [])]) {
    const a = arrival(e, m, spots);
    assert.equal(a?.id, p.id, p.id);
    assert.ok(Math.hypot(a.E - want[0], a.N - want[1]) < 0.01);
  }
  // yaw 0 looks along -z of the place, which is its bearing on the map
  const b = arrival(s.E, s.N).yaw * (180 / Math.PI) - yaw - (p.yaw || 0);
  assert.ok(Math.abs(b) < 1e-6);
  n++;
}
// a second famous spot of a place
for (const p of places)
  for (const v of p.views ?? []) {
    const f = spots.find((q) => q[0] === v.of);
    assert.ok(f, `${p.id}: nothing famous is called ${v.of}`);
    const a = arrival(f[1], f[2], spots),
      want = site(p).toCountry(v.x, v.z);
    assert.ok(a?.id === p.id && Math.hypot(a.E - want[0], a.N - want[1]) < 0.01, `${v.of}: arrives elsewhere`);
    n++;
  }
// the sights of the city without a place.js: each is famous, not far from its point on the map, and found
const { SIGHTS } = await import(root + 'js/th/sights.js');
for (const [id, { E, N, yaw }] of Object.entries(SIGHTS)) {
  const f = spots.find((q) => q[0] === id);
  assert.ok(f, `nothing famous is called ${id}`);
  assert.ok(Math.hypot(E - f[1], N - f[2]) < 260, `${id}: arrives too far away`);
  const a = arrival(f[1], f[2], spots);
  assert.ok(a.id === id && a.E === E && a.N === N && Math.abs((a.yaw * 180) / Math.PI - yaw) < 1e-6, id);
  n++;
}
assert.equal(arrival(0, 0, spots), null);
// found by its name in the lists of the country, whose point for it lies elsewhere: E, N as those lists have them
for (const [id, name, off] of [['phuket-airport', 'Phuket International Airport', 290], ['karon', 'Karon Beach', 1000], ['karon', 'Karon', 600], ['rawai', 'Rawai Beach', 300], ['si-chum', 'Wat Si Chum', 60], ['koh-kret', 'Ko Kret', 1276]]) {
  const p = places.find((q) => q.id === id), [E, N] = site(p).toCountry(p.arrive.x, p.arrive.z); // prettier-ignore
  assert.equal(arrival(E + off, N, spots, name)?.id, id, `${name} leads elsewhere`);
  assert.notEqual(arrival(E + 100, N, spots, 'Some Other Hotel')?.id, id);
  assert.notEqual(arrival(E + 3000, N, spots, name)?.id, id);
}
// a province sends whoever walks to a famous place or a point of its own (js/play/hud/arrive.js), never far out of it
const { FIRST, SPOTS, arriveAt } = await import(root + 'js/play/hud/arrive.js'),
  { PROVINCES } = await import(root + 'js/play/hud/thailand.js');
for (const id of Object.keys(SPOTS)) assert.ok(FAMOUS.some((f) => f[0] === id), `nothing famous is called ${id}`); // prettier-ignore
for (const [number, to] of Object.entries(FIRST)) {
  const p = PROVINCES.find((q) => q[0] === +number);
  assert.ok(p, `no province ${number}`);
  assert.ok(typeof to === 'object' || FAMOUS.some((f) => f[0] === to), `${p[1]}: nothing famous is called ${to}`);
  const [E, N] = geo(p[3], p[4]),
    a = arriveAt(E, N);
  assert.ok(a && Math.hypot(a.E - E, a.N - N) < 100000, `${p[1]}: arrives too far away`);
  if (a.yaw !== undefined) assert.ok(Math.abs(a.yaw) < 7, `${p[1]}: the bearing is in degrees`);
}
assert.equal(arriveAt(0, 0), null);
console.log(`arrive ok, ${n} places`);
