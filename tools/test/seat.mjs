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
            ? `${q.n} trees, ${q.off.length} apart, worst ${q.worst.toFixed(2)} m; room for others: ${q.room}`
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
  assert(!given.length || out.every((q) => q.room === 'ok'));
  assert(out.filter((q) => q.room === 'ok').length > out.length / 2);
  console.log('seat ok,', n, 'trees');
  process.exit(0);
}
// the squares of the woods as they come and go
const { hooks } = await import('../../js/hooks.js'),
  woods = new Map();
hooks.wild.push((id, w) => id.startsWith('wild ') && (w?.t ? woods.set(id, w) : woods.delete(id)));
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
const look = () => {
  const drawn = [];
  E.scene.traverse((o) => {
    const w = /^tree (arm|near|mid)$/.exec(o.name)?.[1];
    if (!w || !o.visible) return;
    const g = o.geometry,
      kind = SPECIES[o.material.uniforms.uSlot.value].id,
      a = g.attributes.iA.data.array;
    for (let k = 0; k < g.instanceCount; k++)
      drawn.push({ w, kind, x: a[k * 8], z: a[k * 8 + 1], h: a[k * 8 + 2], y: a[k * 8 + 7] });
  });
  return drawn;
};
let drawn = [];
for (let i = 0; i < 300; i++) {
  await wait(50);
  drawn = look();
  if (drawn.length > 60 && i > 40) break;
}
const off = [],
  seen = new Set();
let n = 0,
  worst = 0;
for (const t of drawn) {
  const key = t.x.toFixed(1) + ' ' + t.z.toFixed(1);
  if (seen.has(key) || t.h < 6 || ['shrub', 'banana', 'bamboo', 'mangrove', 'hibiscus'].includes(t.kind)) continue;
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
// somebody builds there (hooks.room): the trees go, from the picture and from what is solid, and come back when the thing is gone
// Only trees of the woods (hooks.wild) do so; those a town brings with its map stay
const ours = (q) =>
    [...woods.values()].some((w) => {
      const u = ((q.x + O.x - w.x) / w.side) * 65535,
        v = ((w.z - q.z - O.z) / w.side) * 65535;
      if (u < 0 || v < 0 || u > 65535 || v > 65535) return false;
      for (let i = 0; i < w.t.length; i += 4) if (Math.abs(w.t[i] - u) < 4 && Math.abs(w.t[i + 1] - v) < 4) return true;
      return false;
    }),
  t = drawn.find((t) => t.h >= 6 && t.h < 30 && ours(t)),
  wild = drawn.filter(ours),
  around = (l) =>
    l.filter((q) => wild.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 0.1) && Math.hypot(q.x - t.x, q.z - t.z) < 11.5).length,
  until = async (what) => {
    for (let i = 0; i < 200; i++, await wait(50)) {
      E.stream(E.camera.position, C.t);
      if (what()) return true;
    }
    return false;
  };
let room = 'no tree to try it with';
if (t && [...posts].some((p) => Math.hypot(p.x - O.x - t.x, p.z - O.z - t.z) < 0.2)) {
  const many = around(drawn);
  for (const f of hooks.room) f('test', Float64Array.of(t.x + O.x, -(t.z + O.z), 12));
  const gone = await until(() => around(look()) === 0);
  posts.clear();
  solid.load(t.x, t.z, 40);
  const others = posts.size,
    left = [...posts].filter((p) => Math.hypot(p.x - O.x - t.x, p.z - O.z - t.z) < 11.5).length;
  for (const f of hooks.room) f('test', null);
  const back = await until(() => around(look()) === many);
  room = gone && !left && others && back ? 'ok' : `${many} trees, gone ${gone}, ${left} still solid of ${others}, back ${back}`;
}
console.log('SEAT ' + JSON.stringify({ n, off, worst, room }));
process.exit(0);
