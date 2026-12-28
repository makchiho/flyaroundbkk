// node tools/test/folkclose.mjs [-v]: the table and the buffer behind the detailed bodies, without a picture: people come near, are made,
// fade in, change to the finer body, go away again. Checks what the card would be told, and what the budget says.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url).href,
  three = root + 'lib/three.module.min.js',
  ENGINE = `import * as THREE from '${three}';
// a card that only remembers what was written into its buffers
let on=null;const gl={createBuffer:()=>({}),bindVertexArray(){},getParameter:()=>null,bindBuffer:(t,b)=>(on=b),
  bufferData:(t,n)=>(on.bytes=new Uint8Array(n)),
  bufferSubData:(t,at,a,from,n)=>on.bytes.set(new Uint8Array(a.buffer,a.byteOffset+from*a.BYTES_PER_ELEMENT,n*a.BYTES_PER_ELEMENT),at)};
export const renderer={getContext:()=>gl};
export const G={},Q={near:3000},scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),mat=(vs,fs)=>({vertexShader:vs,fragmentShader:fs});`;
registerHooks({
  resolve: (name, c, next) =>
    name === 'three'
      ? { url: three, shortCircuit: true }
      : name.endsWith('/engine.js')
        ? { url: 'data:text/javascript,' + encodeURIComponent(ENGINE), shortCircuit: true }
        : next(name, c),
});
// the tailor's workshop, here in the same thread
globalThis.Worker = class {
  terminate() {}
  constructor() {
    this.ready = [];
    Worker.one = this;
  }
  postMessage(job) {
    globalThis.postMessage = (d) => this.ready.push(d);
    globalThis.onmessage({ data: job });
  }
};
globalThis.onmessage = null;
await import('../../js/th/folk/tailor.js');
const { sortOf } = await import('../../js/play/hero/shade.js'),
  { Close } = await import('../../js/th/folk/close.js'),
  { dressFor, whoIs } = await import('../../js/th/folk/cast.js'),
  { fit } = await import('../../js/th/folk/fit.js'),
  { Stir } = await import('../../js/th/folk/stir.js'),
  { dice } = await import('../../js/play/online/clock.js');
const tick = () => new Promise((f) => setTimeout(f, 2)),
  C = new Close({ big: 1, small: 4 }),
  N = 4;
const people = Array.from({ length: N }, (_, i) => {
  let k = 0;
  const look = dressFor(() => dice(5, i, k++), ['walker', 'office', 'market', 'monk'][i]),
    who = whoIs(look, 0, 0.2 * i + 0.1, null, 'bangkok'),
    p = { id: 'p' + i, x: i, y: 0, z: -3, yaw: 0, d: 3 + i, seed: 0.2 * i + 0.1, speed: 0, go: 0, steps: 0, look, who, mode: 2, mood: 'plain', seat: 0 };
  if (!who.close) return null;
  p.fit = fit(look, 0, who);
  p.stir = new Stir(p, p.fit.look, who.size * 1.7);
  p.body = p.stir.poser;
  return p;
}).filter(Boolean); // prettier-ignore
const eye = { x: 0, y: 1.6, z: 0 },
  frame = (list) => {
    for (const p of list) p.stir.step(1 / 30, 1, { wx: 'clear' });
    C.show(list, eye, 1 / 30);
    const o = Worker.one;
    while (o?.ready.length) o.onmessage({ data: o.ready.shift() });
  };
let most = 0;
const wait = async (list, until, secs = 100) => {
  const t = performance.now();
  while (!until()) {
    frame(list);
    most = Math.max(most, C.stats.tris);
    await tick();
    assert.ok(performance.now() - t < secs * 1000, 'nothing came of it: ' + JSON.stringify(C.stats));
  }
};
await wait(people, () => people.every((p) => p.shown >= 1) && people[0].places.big?.t >= 1);
assert.equal(C.stats.faults, 0);
assert.ok(people[0].places.big && !people[0].places.small, 'the coarser body should have gone');
assert.ok(people.slice(1).every((p) => p.places.small && !p.places.big));
assert.ok(C.data.every(Number.isFinite), 'the table has a hole');
const KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5125: Uint32Array, 5126: Float32Array },
  held = (a) => new KIND[a.type](a.buffer.bytes.buffer), // what the card has
  I = held(C.g.index),
  rows = C.g.attributes.aRow.array;
for (const m of C.meshes)
  for (let k = 0; k < m._multiDrawCount; k++) {
    const from = m._multiDrawStarts[k] / 4,
      n = m._multiDrawCounts[k],
      row = rows[I[from]];
    assert.ok(n > 0 && n % 3 === 0 && from + n <= I.length);
    for (let i = from; i < from + n; i++) assert.equal(rows[I[i]], row, 'a triangle between two people');
    // each with the shader that knows what it is made of
    const kind = C.meshes.indexOf(m),
      info = held(C.g.attributes.aInfo);
    if (kind % 2)
      for (let i = from + 2; i < from + n; i += 3)
        assert.equal(sortOf(info[I[i] * 4], info[I[i] * 4 + 1]), kind === 1 ? 1 : 2, 'cloth drawn as something else');
  }
// bones in the right place: the head some 1.5 m above the ground and near its owner
const { BONE } = await import('../../js/play/hero/rig.js');
for (const p of people) {
  const q = p.places.big ?? p.places.small,
    o = (q.row * C.data.length) / C.places.length + BONE.head * 12,
    a = held(C.g.attributes.position);
  // the first corner that hangs on the head alone, brought to its place
  for (let i = q.v; i < q.v + 9000; i++) {
    const b = held(C.g.attributes.aBones),
      s = held(C.g.attributes.aShares);
    if (b[i * 4] !== BONE.head || s[i * 4] < 250) continue;
    const at = [0, 1, 2].map((r) => a[i * 3] * C.data[o + r * 4] + a[i * 3 + 1] * C.data[o + r * 4 + 1] + a[i * 3 + 2] * C.data[o + r * 4 + 2] + C.data[o + r * 4 + 3]); // prettier-ignore
    const x = at[0] + eye.x - p.x,
      y = at[1] + eye.y,
      z = at[2] + eye.z - p.z;
    assert.ok(
      Math.hypot(x, z) < 0.35 && y > 1.2 && y < 2,
      `the head of ${p.id} is at ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`,
    );
    break;
  }
}
{
  const t = [];
  for (let i = 0; i < 300; i++) {
    const a = performance.now();
    for (const p of people) p.stir.step(1 / 30, 1, { wx: 'clear' });
    const b = performance.now();
    C.show(people, eye, 1 / 30);
    t.push([b - a, performance.now() - b]);
  }
  const mid = (k) => t.map((q) => q[k]).sort((a, b) => a - b)[150] / people.length;
  if (process.argv.includes('-v'))
    console.log('a frame for one person:', mid(0).toFixed(3), 'ms to move,', mid(1).toFixed(3), 'ms to hand over');
}
// what goes to the card: rows of those who are there, bodies only when no place holds the same one already
{
  let loads = 0;
  const load = C.load;
  C.load = (...a) => (loads++, load.apply(C, a));
  const sent = () => C.tables.map((t) => [...t.rows].sort((a, b) => a - b)),
    clear = () => C.tables.forEach((t) => t.rows.clear()),
    there = () => C.places.filter((q) => q.who).map((q) => q.row);
  for (let i = 0; i < 40; i++) frame(people);
  clear();
  C.drawn = 1;
  const had = C.data;
  frame(people);
  assert.notEqual(C.data, had, 'the two tables take turns');
  assert.equal(C.was.image.data, had);
  assert.deepEqual(sent()[C.tables.indexOf(C.table)], there(), 'only the rows of those who are there');
  assert.deepEqual(sent()[C.tables.indexOf(C.was)], [], 'the last picture is on the card already');
  // away and back again
  for (let i = 0; i < 40; i++) frame([]);
  assert.equal(there().length, 0);
  await wait(people, () => people.every((p) => p.shown >= 1) && people[0].places.big?.t >= 1);
  assert.equal(loads, 0, 'whoever comes back finds their body where they left it');
  for (const p of people) {
    const q = p.places.big ?? p.places.small,
      o = (q.row * C.data.length) / C.places.length + C.data.length / C.places.length - 38 * 4;
    assert.equal(q.key, p.fit.key);
    for (const t of C.tables)
      assert.deepEqual([...t.image.data.subarray(o, o + 32 * 4)], [...p.fit.sheet.subarray(0, 32 * 4)], 'their colours');
  }
  // somebody new is written piece by piece, never more than one piece in a picture, and is not shown before they are whole
  for (const q of C.places) q.key = null;
  let pieces = 0;
  const write = C.write;
  C.write = (all) => {
    const w = C.writing && { ...C.writing };
    write.call(C, all);
    if (!w) return;
    pieces++;
    const now = C.writing ?? { v: w.mesh.pos.length / 3 };
    assert.ok(now.v - w.v <= 4000, 'more than a piece at once');
    if (C.writing) assert.ok(!w.place.who && !w.place.key, 'shown before it is whole');
  };
  for (let i = 0; i < 40; i++) frame([]);
  await wait(people, () => people.every((p) => p.shown >= 1) && people[0].places.big?.t >= 1);
  assert.ok(loads >= people.length && pieces > loads);
  for (const q of C.places)
    if (q.who) {
      const { mesh } = C.shapes.get(q.kind + q.key);
      for (const k in C.at) {
        const w = C.at[k].itemSize;
        assert.deepEqual(held(C.at[k]).subarray(q.v * w, q.v * w + mesh[k].length), mesh[k], 'a piece is missing: ' + k);
      }
      for (let i = 0; i < mesh.index.length; i++) assert.equal(I[q.i + i], mesh.index[i] + q.v);
    }
  delete C.write;
  // at 60 km/h past somebody: the crowd's figure does. Riding along with them, or on foot, they are dressed
  const by = (speed) => {
    for (let i = 0; i < 40; i++) frame([]);
    const p = people[0],
      z = p.z;
    let most = 0;
    for (p.z = -16; p.z < 4; p.z += speed / 30) (frame([p]), (most = Math.max(most, p.shown)));
    p.z = z;
    return most;
  };
  assert.equal(by(60 / 3.6), 0, 'dressed for nothing');
  assert.equal(by(1.5), 1);
  C.load = load;
}
// every corner of every garment is somewhere and hangs on some bone, whatever is worn
{
  const { make } = await import('../../js/play/hero/build.js'),
    { CUTS } = await import('../../js/th/folk/robes.js'),
    { BONE } = await import('../../js/play/hero/rig.js');
  for (const cut of [
    { hem: 0.1, radius: [0.115, 0.11, 0.09], gather: 0.05, ease: 0.02 },
    { hem: 0.46, radius: [0.1, 0.092, 0.092] },
  ]) {
    const M = make({ ...people[0].fit.look, legs: { cut, stuff: 'linen' }, hair: { kind: 'long' } }, 0.22, CUTS);
    assert.ok(M.pos.every(Number.isFinite), 'corners that are nowhere');
    for (let i = 0; i < M.shares.length; i += 4)
      assert.ok(M.shares[i] + M.shares[i + 1] + M.shares[i + 2] + M.shares[i + 3] > 250, 'a corner that hangs on no bone');
    let sides = 0;
    // below the crotch the cloth of a leg follows its own leg and never the other one
    for (let i = 0; i < M.info.length / 4; i++) {
      const [x, y] = [M.pos[i * 3], M.pos[i * 3 + 1]];
      if (M.info[i * 4 + 1] !== 5 || y > 0.6) continue;
      sides++;
      let own = 0;
      for (let k = 0; k < 4; k++)
        if (
          ['thigh', 'thighT', 'midThigh', 'midKnee', 'shin', 'foot', 'toe'].some(
            (b) => BONE[b + (x > 0 ? 'L' : 'R')] === M.bones[i * 4 + k],
          )
        )
          own += M.shares[i * 4 + k];
      assert.ok(own > 245, `cloth at ${x.toFixed(2)} ${y.toFixed(2)} hangs on something else than its leg: ${own}`);
    }
    assert.ok(sides > 100, 'trousers: ' + sides);
  }
}
// an open mouth has something behind it at every fineness: teeth, which uv calls 9, and a hollow. Else one looks out of the back of the head
{
  const { make } = await import('../../js/play/hero/build.js');
  for (const detail of [0.22, 0.35]) {
    const M = make(people[0].fit.look, detail),
      uv = Object.entries(M).find(([k]) => k.toLowerCase() === 'uv')[1];
    assert.ok(
      uv.some((x, i) => i % 2 === 0 && x > 8.9),
      `no teeth at ${detail}`,
    );
  }
}
// a headscarf in the stories has the colour it was given, and covered arms go with it
{
  const { body } = await import('../../js/play/missions/bodies.js'),
    { number: N } = await import('../../js/traffic/figure.js'),
    r = body('mina', { body: 'girl', tall: 1.4, hair: ['headscarf', 'd9b9b4'], top: ['dress', '6e8fb8'] }).row;
  assert.equal(Math.floor(r[0] / 16) % 16, N.hair.scarf);
  assert.equal(r[1] % 8, N.arm.long);
  assert.equal(r[7], 0xd9 + 256 * 0xb9 + 65536 * 0xb4);
}
// away again: nothing stays behind
await wait([], () => C.places.every((q) => !q.who), 10);
assert.ok(C.meshes.every((m) => m._multiDrawCount === 0 && !m.visible));
if (process.argv.includes('-v')) console.log(people.length, 'people, at most', most, 'triangles,');
console.log('bodies near the player: ok');
