// node tools/test/bare-floors.mjs : nothing grows on the terrace and the paths of a place made by hand (js/land/floors.js), and beside them it does.
// The page is set up without a browser at the lower view of Phi Phi.
import './dummy/files.mjs';
import assert from 'node:assert/strict';
const { open } = await import('./dummy/page.mjs'),
  { E, C } = await open('?still&n=1&at=98.776829,7.742406,16,0,18,2&h=12&live'),
  floors = await import('../../js/land/floors.js'),
  { updateMods } = await import('../../js/mods.js'),
  { geo } = await import('../../js/land/frame.js'),
  { hooks } = await import('../../js/hooks.js'),
  woods = new Map(),
  [e, n] = geo(98.776829, 7.742406);
hooks.wild.push((id, w) => id.startsWith('wild ') && (w?.t ? woods.set(id, w) : woods.delete(id)));
let trees = 0,
  on = 0;
for (let i = 0; i < 700; i++) {
  updateMods(0.04, E.camera.position);
  E.stream(E.camera.position, C.t);
  floors.step(E.camera.position);
  await new Promise((r) => setTimeout(r, 30));
  if (i % 50 || i < 200) continue;
  trees = on = 0;
  for (const w of woods.values())
    for (let k = 0; k < w.t.length; k += 4) {
      trees++;
      on += floors.on(w.x + (w.t[k] / 65535) * w.side, -w.z + (w.t[k + 1] / 65535) * w.side);
    }
  if (trees && !on && floors.on(e, n)) break;
}
const map = floors.uniforms.tFloor.value.image.data,
  dots = map.reduce((a, b) => a + (b > 0), 0);
console.log(`${dots} dots of floor round the eye, ${trees} trees, ${on} of them on a floor`, JSON.stringify(floors.stat()));
assert(floors.on(e, n), 'the terrace is not known');
assert(!floors.on(e + 60, n + 60), 'the slope beside it counts as floor');
assert(dots > 200 && dots < map.length / 4 && floors.uniforms.uFloor.value.z > 0, 'the plants are not told');
assert(trees > 1000 && !on, 'trees stand on a floor');
console.log('bare floors ok');
process.exit(0);
