// node tools/test/page.mjs [lon,lat,dist,yaw,pitch,height] [--phone] [--win] : starts the whole page on a card that draws nothing, lets some
// frames go by, moves the scene to another frame of the country and back, and says what went wrong. LOUD=1 shows messages as they come.
import assert from 'node:assert/strict';
import './dummy/files.mjs';
import { open, card, said, lost, lacking } from './dummy/page.mjs';
import { first, way } from './dummy/first.mjs';
// The sound comes after the first picture, with import('./mod/sound.js'). One import by name, from anywhere in the start, and everybody waits
// for its 200 KB again. Only around.js may be there: it notes trees, houses and roads from the first cell on
const start = first(),
  early = [...start.keys()].filter((f) => f === 'js/mod/sound.js' || (f.startsWith('js/sound/') && f !== 'js/sound/around.js'));
assert(start.size > 100 && start.has('js/sound/around.js'), 'the list of the first scripts is read rightly');
for (const f of early) console.log('  too early, use import():', way(start, f));
globalThis.FORCE_WIN = process.argv.includes('--win') || undefined; // the shaders for Windows
const a = process.argv.slice(2),
  at = a.find((q) => /^[\d.]+,/.test(q)) || '100.605,14.125,300,60,22,8', // near the edge between two frames, on Bangkok's rim
  t0 = Date.now(),
  B = await open(`?still&n=2&lite&at=${at}${a.includes('--phone') ? '&phone' : ''}`),
  { E, C } = B,
  { O, toCountry } = await import('../../js/land/frame.js');
console.log(
  `ready after ${((Date.now() - t0) / 1000).toFixed(0)} s:`,
  E.cells.size,
  'cells,',
  card.draws,
  'draws,',
  JSON.stringify(E.renderer.info.memory),
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function quiet(most = 60000) {
  const t = Date.now();
  for (let i = 0; Date.now() - t < most; i++) {
    E.stream(E.camera.position, C.t);
    await wait(5);
    if (i > 8 && !E.stat.want && E.idle()) return true;
  }
  return false;
}
assert(await quiet(), 'everything arrives');
for (let i = 0; i < 5; i++) tick(0.03);
// where everything drawn is, in country metres: the first corner or instance of each thing
const { Vector3 } = B.THREE;
function places() {
  const out = [];
  E.scene.updateMatrixWorld();
  for (const o of E.scene.children) {
    const s = o.geometry?.boundingSphere;
    if (
      !o.visible ||
      o.name === 'land' || // it follows the eye
      !s ||
      !(s.radius < 1e5) ||
      (Math.hypot(s.center.x, s.center.z) < 3 &&
        !o.position.lengthSq() &&
        !o.matrixWorld.elements[12] &&
        !o.matrixWorld.elements[14])
    )
      continue; // it has no place of its own
    const p = new Vector3().copy(s.center).applyMatrix4(o.matrixWorld);
    if (Math.hypot(...toCountry(p.x, p.z)) < 3) continue; // nor has a sheet over all of Bangkok
    out.push(
      [
        o.name || `(${Object.keys(o.geometry.attributes).join(' ')}; order ${o.renderOrder})`,
        ...toCountry(p.x, p.z).map(Math.round),
        Math.round(p.y),
      ].join(' '),
    );
  }
  return out.sort();
}
const less = (a, b) => {
  const left = new Map();
  for (const q of b) left.set(q, (left.get(q) || 0) + 1);
  return a.filter((q) => !left.get(q) || (left.set(q, left.get(q) - 1), false));
};
const was = places(),
  eye = toCountry(E.camera.position.x, E.camera.position.z),
  from = [O.x, O.z];
// the neighbour across the nearest edge
const { x, z } = E.camera.position,
  to = Math.abs(x) > Math.abs(z) ? [from[0] + 80000 * Math.sign(x), from[1]] : [from[0], from[1] + 80000 * Math.sign(z)];
E.shift(...to);
// (further than 8 km from it the page itself would go back at once)
const near = Math.max(...[E.camera.position.x, E.camera.position.z].map(Math.abs)) < 47000;
for (let i = 0; i < 3; i++) (near ? tick(0) : E.frame(0, C.t, C.d), await wait(5));
assert(O.x === to[0] && O.z === to[1], 'the scene stays in the other frame');
const there = toCountry(E.camera.position.x, E.camera.position.z),
  moved = places();
E.shift(...from);
for (let i = 0; i < 2; i++) (near ? tick(0) : E.frame(0, C.t, C.d), await wait(5));
const back = toCountry(E.camera.position.x, E.camera.position.z);
// Phones let go of Bangkok's blocks and of the Skytrain while the scene is elsewhere. On return they are built again: within apart.reach of the eye
// in the next frames, what lies further off when somebody comes nearer, and until then it waits in the line
const { apart, queue } = await import('../../js/hooks.js'),
  waits = (q) => {
    const [E, N] = q.split(' ').slice(-3).map(Number);
    return Math.hypot(E - back[0], N - back[1]) > apart.reach && Object.keys(queue().left).some((k) => k !== 'streets');
  };
let now = places();
for (let i = 1; i < 900 && less(was, now).some((q) => !waits(q)); i++) {
  tick(0);
  await wait(5);
  if (i % 10 === 0) now = places();
}
assert(
  Math.hypot(there[0] - eye[0], there[1] - eye[1]) < 0.01 && Math.hypot(back[0] - eye[0], back[1] - eye[1]) < 0.01,
  'the eye stays where it was',
);
// What was made by hand for Bangkok rests while the scene is measured from elsewhere; nothing else may be missing or stand somewhere new
const gone = less(was, moved),
  strange = near ? less(moved, was) : [], // far from an edge no whole step can be made there, and what follows the eye would lag behind
  after = [
    ...less(was, now)
      .filter((q) => !waits(q))
      .map((q) => '- ' + q),
    ...less(now, was).map((q) => '+ ' + q),
  ];
console.log(
  was.length,
  'things;',
  gone.length,
  'rest in the other frame,',
  strange.length,
  'stand elsewhere there,',
  after.length,
  'after coming back',
);
for (const q of [...strange.map((q) => 'there: ' + q), ...after.map((q) => 'back: ' + q)].slice(0, +process.env.LINES || 30)) console.log('  ' + q); // prettier-ignore
// shaders and their uniforms
const seen = new Set();
let broken = 0; // shaders that no card would take
for (const S of [E.scene, E.shadowScene]) S?.traverse((o) => [o.material].flat().forEach((m) => {
  const L = lacking(m).filter((n) => n !== 'uB'); // (only the big vehicles call what reads it)
  if (L.some((n) => n.includes('('))) broken++;
  if (L.length && !seen.has(o.name + L)) (seen.add(o.name + L), console.log('  uniforms not set:', o.name || o.type, L.join(' ')));
})); // prettier-ignore
if (lost.size) console.log('  files not there:', [...lost].slice(0, 12).join(' '));
const bad = new Map();
for (const [kind, text] of said) bad.set(kind + ' ' + text.slice(0, 700), 1 + (bad.get(kind + ' ' + text.slice(0, 700)) || 0));
for (const [text, n] of bad) console.log(`${n} x ${text}`);
const fault = said.some((q) => q[0] === 'error') || strange.length || after.length || broken || early.length;
console.log(fault ? 'page: FAULTS' : 'page ok');
process.exit(fault ? 1 : 0);
