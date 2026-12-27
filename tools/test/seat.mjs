// node tools/test/seat.mjs [lon,lat ...] : does every trunk one bumps into stand where its tree is drawn? The page is set up without a browser at each
// place in turn, a process each, and the models round the eye (js/trees.js) are held against the solid posts (js/play/solid.js).
import './dummy/files.mjs';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
const PLACES =
    '98.5946,19.3315 98.933,18.809 98.44,19.36 98.4867,18.5885 98.53,8.91 98.262,8.62 98.2470,8.6560 103.454,14.928 99.986926,13.420845 100.775,18.783',
  given = process.argv.slice(2);
if (given[0] !== '--one') {
  const list = given.length ? given : PLACES.split(' '),
    out = [];
  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(3, cpus().length - 1)) }, async () => {
      for (let p; (p = list.shift());) {
        const r = await new Promise((ok) =>
          execFile(process.execPath, [new URL(import.meta.url).pathname, '--one', p], { timeout: 100000 }, (e, o) => ok([e, o])),
        );
        const line = r[1].split('\n').find((l) => l.startsWith('SEAT ')),
          q = line && JSON.parse(line.slice(5));
        console.log(
          p,
          q
            ? `${q.n} trees, ${q.off.length} apart, worst ${q.worst.toFixed(2)} m`
            : 'did not come up: ' + String(r[0]).slice(0, 200),
        );
        if (q) for (const l of q.off.slice(0, 5)) console.log('   ' + l);
        out.push(q);
      }
    }),
  );
  assert(out.every(Boolean), 'a place did not come up');
  const n = out.reduce((s, q) => s + q.n, 0);
  assert(given.length || n >= 200, 'only ' + n + ' trees');
  assert(out.every((q) => !q.off.length));
  console.log('seat ok,', n, 'trees');
  process.exit(0);
}
const { open } = await import('./dummy/page.mjs'),
  { E, C } = await open(`?still&n=1&at=${given[1]},30,0,20,2&h=12&live`),
  solid = await import('../../js/play/solid.js'),
  { Post } = await import('../../js/play/shapes.js'),
  { O } = await import('../../js/land/frame.js'),
  { SPECIES } = await import('../../js/species.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 400 && (i < 9 || E.stat.want || !E.idle()); i++) {
  E.stream(E.camera.position, C.t);
  await wait(5);
}
// every trunk that is made solid
const posts = new Set(),
  box = Post.prototype.box;
Post.prototype.box = function () {
  if (this.kind === 'wood') posts.add(this);
  return box.call(this);
};
let drawn = [];
for (let i = 0; i < 300; i++) {
  await wait(50);
  drawn = [];
  E.scene.traverse((o) => {
    const w = /^tree (arm|near|mid)$/.exec(o.name)?.[1];
    if (!w || !o.visible) return;
    const g = o.geometry,
      kind = SPECIES[o.material.uniforms.uSlot.value].id,
      a = g.attributes.iA.data.array;
    for (let k = 0; k < g.instanceCount; k++)
      drawn.push({ w, kind, x: a[k * 8], z: a[k * 8 + 1], h: a[k * 8 + 2], y: a[k * 8 + 7] });
  });
  if (drawn.length > 60 && i > 40) break;
}
const off = [],
  seen = new Set();
let n = 0,
  worst = 0;
for (const t of drawn) {
  const key = t.x.toFixed(1) + ' ' + t.z.toFixed(1);
  if (seen.has(key) || t.h < 6 || ['shrub', 'banana', 'bamboo', 'mangrove'].includes(t.kind)) continue;
  seen.add(key);
  solid.load(t.x, t.z, 12);
  // the wooden post nearest to its foot, whatever else stands there
  let d = 9;
  for (const p of posts) d = Math.min(d, Math.hypot(p.x - O.x - t.x, p.z - O.z - t.z));
  n++;
  if (d < 9) worst = Math.max(worst, d);
  if (d > 0.2)
    off.push(
      `${t.w} ${t.kind} ${t.h.toFixed(1)} m at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}: ${d === 9 ? 'nothing solid' : d.toFixed(2) + ' m'}`,
    );
}
console.log('SEAT ' + JSON.stringify({ n, off, worst }));
process.exit(0);
