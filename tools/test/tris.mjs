// node tools/test/tris.mjs lon,lat,dist,yaw,pitch,height@hour [--drive KMH] [--still] [--full (not only the 2 km round the eye)] [--all] : what the graphics card has to draw a frame in play,
// by the name of the thing. This is the number the budget is about: a still draws all three shadow maps whole and always the river's mirror.
// It moves for 4 seconds, 30 frames each, and says the average and the worst frame. main: the picture. mirror: only while water is in sight
// (nobody can say here whether it is, so it stands by itself). shadow: maps are kept, and the wide ones are drawn in slices.
// Things without a name go by the file that put them into the scene. Cars, people and boats differ from one time to the next.
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const THREE = await import('three'), // found only once files.mjs says where
  a = process.argv.slice(2),
  [at, hour] = (a.find((q) => /^-?[\d.]+,/.test(q)) || '-2287,-455.5,45,-114.8,3,5@18.6').split('@'),
  still = a.includes('--still'),
  speed = a.includes('--drive') ? +a[a.indexOf('--drive') + 1] / 3.6 : 0,
  from = new WeakMap(),
  add = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...l) {
  const by = new Error().stack.match(/\/js\/(?!engine|hooks|mods\.)[\w/-]+\.js:\d+/)?.[0].slice(4);
  for (const o of l) if (o && !from.has(o)) from.set(o, by || 'engine.js');
  return add.apply(this, l);
};
const { E, C } = await open(`?still&n=1${a.includes('--full') ? '' : '&lite'}&at=${at}&h=${hour || 12}${still ? '' : '&live'}`),
  { O } = await import('../../js/land/frame.js'),
  R = E.renderer,
  draw = R.renderBufferDirect,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 400 && (i < 9 || E.stat.want || !E.idle()); i++) {
  E.stream(E.camera.position, C.t);
  await wait(5);
}
const name = (o, m) => {
  for (let q = o; q; q = q.parent) if (q.name) return q.name;
  for (let q = o; q; q = q.parent) if (from.has(q)) return `${m.name || o.type} of ${from.get(q)}`;
  return m.name || o.type;
};
// triangles of one call, worked out here: an endless number of instances means as many as there are places for them
const count = (g, o, k) => {
  if (!o.isMesh) return 0;
  // many pieces of one buffer in one call: only what is on the list, not the whole buffer
  if (o.isBatchedMesh) return o._multiDrawCounts.subarray(0, o._multiDrawCount).reduce((s, n) => s + n, 0) / 3;
  const { start, count: most } = k || g.drawRange,
    n =
      Math.max(
        0,
        Math.min((g.index || g.attributes.position)?.count ?? 0, start + most, g.drawRange.start + g.drawRange.count) - start,
      ) / 3;
  if (o.isInstancedMesh) return n * o.count;
  if (!g.isInstancedBufferGeometry) return n;
  let room = Infinity;
  for (const q of Object.values(g.attributes)) {
    const by = q.meshPerAttribute || q.data?.meshPerAttribute;
    if (by) room = Math.min(room, q.count * by);
  }
  return n * Math.min(g.instanceCount, room);
};
let T;
const kind = (k) => (k.startsWith('shadow') ? 'shadow' : k === 'mirror' ? 'mirror' : k === 'screen' ? 'screen' : 'main');
R.renderBufferDirect = (c, s, g, m, o, k) => {
  draw(c, s, g, m, o, k);
  const q = (T[(c.name || 'main') + ' ' + name(o, m)] ??= [0, 0]);
  q[0] += count(g, o, k);
  q[1]++;
};
// no card answers here whether water is in sight: for the first 30 frames it is, wherever its outline is in the picture
let water = !still;
R.getContext().getQueryParameter = () => water;
const start = [C.t.x + O.x, C.t.z + O.z],
  frames = [],
  say = (n) => Math.round(n).toLocaleString('en').padStart(11),
  dir = new THREE.Vector3().subVectors(C.t, E.camera.position).setY(0).normalize();
for (let i = 0; i < (still ? 1 : 120); i++) {
  T = {};
  water = !still && i < 30;
  if (still) E.frame(0, C.t, C.d);
  else {
    // the place looked at follows its goal, g: moved alone it would glide back
    C.t.addScaledVector(dir, speed / 30);
    C.g.x += (dir.x * speed) / 30;
    C.g.z += (dir.z * speed) / 30;
    window.tick(1 / 30);
    await wait(8);
  }
  frames.push(T);
}
// the figures of the rest begin when the mirror has gone (it stays for a dozen frames after the last water)
const run = still ? frames : frames.slice(50),
  sum = (T, w) => Object.entries(T).reduce((s, [k, q]) => (kind(k.split(' ')[0]) === w ? [s[0] + q[0], s[1] + q[1]] : s), [0, 0]);
const way = Math.hypot(C.t.x + O.x - start[0], C.t.z + O.z - start[1]);
if (!still && way < speed * 4 * 0.8) throw new Error(`it went ${way.toFixed(0)} m only`);
if (!still) console.log(`${way.toFixed(0)} m travelled`);
console.log('            triangles  calls   (worst frame)');
const some = frames.filter((T) => sum(T, 'mirror')[1]),
  drawn = some.length ? some : [{}]; // slower settings draw it every other frame only
let total = [0, 0];
for (const w of ['main', 'shadow', 'mirror']) {
  const l = (w === 'mirror' ? drawn : run).map((T) => sum(T, w)),
    mean = [0, 1].map((j) => l.reduce((n, q) => n + q[j], 0) / l.length);
  console.log(w.padEnd(9), say(mean[0]), String(Math.round(mean[1])).padStart(6), `  (${say(Math.max(...l.map((q) => q[0]))).trim()} in ${Math.max(...l.map((q) => q[1]))} calls)`); // prettier-ignore
  total = total.map((n, j) => n + mean[j]);
  if (w !== 'main')
    console.log(w === 'shadow' ? 'dry      ' : 'with water', say(total[0]), String(Math.round(total[1])).padStart(6));
}
const by = {};
for (const [l, only] of [
  [run, (w) => w !== 'mirror'],
  [still ? [] : drawn, (w) => w === 'mirror'],
])
  // prettier-ignore
  for (const T of l)
    for (const [k, q] of Object.entries(T)) {
      if (!still && !only(kind(k.split(' ')[0]))) continue;
      const s = (by[k] ??= [0, 0]);
      s[0] += q[0] / l.length;
      s[1] += q[1] / l.length;
    }
const L = Object.entries(by).sort((a, b) => b[1][0] - a[1][0]);
for (const [k, [n, d]] of a.includes('--all') ? L : L.slice(0, 40)) console.log(say(n), d.toFixed(1).padStart(6), k);
// the frame with the most shadow: a hitch, if it is much more than the slice of js/shadows.js
const top = run.reduce((a, T) => (sum(T, 'shadow')[0] > sum(a, 'shadow')[0] ? T : a));
console.log('the frame with the most shadow:');
for (const [k, [n, d]] of Object.entries(top)
  .filter(([k]) => k.startsWith('shadow'))
  .sort((a, b) => b[1][0] - a[1][0])
  .slice(0, 12))
  console.log(say(n), String(d).padStart(6), k);
process.exit(0);
