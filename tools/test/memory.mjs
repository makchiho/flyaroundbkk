// node --expose-gc tools/test/memory.mjs [--phone] : what the page holds on to on a journey. Three places three times, then to and fro over the
// edge between two frames: the third time must not need more than the second, and no step may take long. Runs for some minutes.
import assert from 'node:assert/strict';
import './dummy/files.mjs';
import { open, said } from './dummy/page.mjs';
const phone = process.argv.includes('--phone'),
  B = await open(`?still&n=2&lite&at=98.9867,18.7883,300,20,22,8${phone ? '&phone' : ''}`),
  { E, C } = B,
  { O } = await import('../../js/land/frame.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function quiet(most = 90000) {
  const t = Date.now();
  for (let i = 0; Date.now() - t < most; i++) {
    E.stream(E.camera.position, C.t);
    await wait(5);
    if (i > 8 && !E.stat.want && E.idle()) return true;
  }
  return false;
}
// millions of bytes in the shapes and pictures that are in the scene, everything counted once
function kept() {
  const seen = new Set();
  let shapes = 0,
    pictures = 0;
  const array = (q) => {
    if (!q?.buffer || seen.has(q.buffer)) return 0;
    seen.add(q.buffer);
    return q.byteLength;
  };
  E.scene.traverse((o) => {
    if (o.geometry)
      for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) shapes += array(a?.array || a?.data?.array);
    for (const m of [o.material].flat())
      for (const u of Object.values(m?.uniforms || {})) {
        const t = u?.value;
        if (!t?.isTexture || seen.has(t)) continue;
        seen.add(t);
        pictures +=
          (t.image?.width || 0) *
          (t.image?.height || 0) *
          (t.image?.depth || 1) *
          (t.isDataTexture ? t.image.data?.BYTES_PER_ELEMENT || 1 : 1) *
          4;
      }
  });
  return { shapes: Math.round(shapes / 1e6), pictures: Math.round(pictures / 1e6) };
}
function say(name, ok) {
  globalThis.gc?.();
  const q = {
    ok,
    heap: Math.round(process.memoryUsage().heapUsed / 1e6),
    buffers: Math.round(process.memoryUsage().arrayBuffers / 1e6),
    ...kept(),
    ...E.renderer.info.memory,
    cells: E.cells.size,
    things: E.scene.children.length,
  };
  console.log(name.padEnd(12), JSON.stringify(q));
  return q;
}
const PLACES = [
    ['chiang mai', 98.9867, 18.7883],
    ['phuket', 98.2965, 7.8965],
    ['bangkok', 100.5398, 13.744],
  ],
  rounds = [];
for (let k = 0; k < 3; k++) {
  const now = {};
  for (const [name, lon, lat] of PLACES) {
    const [x, z] = B.ll(lon, lat);
    C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
    for (let i = 0; i < 60; i++) C.update(0.1);
    const ok = await quiet();
    for (let i = 0; i < 3; i++) tick(0.02);
    now[name] = say(name, ok);
  }
  rounds.push(now);
}
// to and fro over an edge, 60 m a frame
const [x0, z0] = B.ll(100.605, 14.03),
  from = { E: x0 + O.x, N: -(z0 + O.z) };
let worst = 0,
  jumps = 0;
const crossing = [];
for (let k = 0; k < 4; k++) {
  for (let i = 0; i <= 400; i += 1) {
    const s = k % 2 ? 400 - i : i,
      was = O.z;
    C.set({ x: from.E - O.x, z: -(from.N + s * 60) - O.z, y: 10, d: 200, yaw: 0, pit: 0.3 });
    const t = performance.now();
    tick(0.02);
    const took = performance.now() - t;
    if (O.z !== was) (jumps++, crossing.push(Math.round(took)));
    else if (i > 5) worst = Math.max(worst, took);
    if (i % 4 === 0) await wait(1);
  }
  await quiet(30000);
  say('edge ' + (k + 1), true);
}
console.log('jumps between frames:', jumps, 'took', crossing.join(' '), 'ms; the longest other step', Math.round(worst), 'ms');
for (const [name] of PLACES) {
  const [first, a, b] = rounds.map((r) => r[name]); // the first round makes what stays for good: the third is held against the second
  assert(first.ok, name + ' arrives the first time');
  assert(a.ok && b.ok, name + ' arrives');
  // a phone closes a page that takes too much: 242 and 273 on 27 December, 308 and 413 before the arrays were let go
  if (phone && globalThis.gc)
    for (const [k, most] of [
      ['heap', 275],
      ['buffers', 320],
    ])
      assert(b[k] <= most, `${name}: ${k} ${b[k]} MB, at most ${most}`);
  for (const k of ['shapes', 'pictures', 'geometries', 'textures', 'things'])
    assert(b[k] <= a[k] * 1.15 + 12, `${name}: ${k} grow from ${a[k]} to ${b[k]}`);
}
assert(jumps >= 2, 'the edge was crossed');
const e = said.filter((q) => q[0] === 'error');
console.log(e.length ? 'memory: FAULTS ' + e[0].slice(1).join(' ').slice(0, 300) : 'memory ok');
process.exit(e.length ? 1 : 0);
