// node tools/test/online-bodies.mjs : bodies (js/play/hero/) moved as other players move: frames of any length, sudden starts, jumps from place
// to place, one state after the other. Nothing may break, and no foot may be left behind. Never drawn, no server.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { dice } from '../../js/play/online/clock.js';
const root = new URL('../../', import.meta.url).href,
  none = () => {};
const line = 'export let renderer, scene, shadowScene, camera;';
registerHooks({
  resolve: (s, c, next) => (s === 'three' ? next(root + 'lib/three.module.min.js', c) : next(s, c)),
  // a scene to build vehicles into, though nothing is ever drawn
  load(url, c, next) {
    const r = next(url, c);
    if (!url.endsWith('/js/engine.js')) return r;
    const source = String(r.source);
    assert(source.includes(line), 'js/engine.js starts otherwise now');
    return { ...r, source: source.replace(line, 'export let renderer, scene = new THREE.Scene(), shadowScene, camera;') };
  },
});
Object.assign(globalThis, {
  document: { baseURI: root, addEventListener: none, createElement: () => ({ style: {}, getContext: () => null }), querySelector: () => null },
  location: { search: '', href: root, hash: '' },
  matchMedia: () => ({ matches: false, addEventListener: none }),
  addEventListener: none,
  window: globalThis,
}); // prettier-ignore
const hero = await import('../../js/play/hero/index.js'),
  TIMES = [0, 0.001, 0.016, 0.033, 0.1];
let frames = 0;
for (const [what, modes, jumps] of [
  ['walking and running', ['foot'], 0],
  ['with jumps from place to place', ['foot'], 1],
  ['in and out of the water, the air and a chair', ['foot', 'foot', 'air', 'swim', 'sit'], 1],
])
  for (let k = 0; k < 250; k++) {
    const a = hero.extra();
    let x = 0,
      z = 0,
      yaw = 0,
      v = 0,
      mode = 'foot',
      n = k * 5000;
    const r = () => dice(7, n++);
    for (let i = 0; i < 300; i++, frames++) {
      const dt = TIMES[(r() * 5) | 0];
      if (r() < 0.05) v = r() < 0.4 ? 0 : r() * 6;
      if (r() < 0.05) yaw += (r() - 0.5) * 3;
      if (r() < 0.05) mode = modes[(r() * modes.length) | 0];
      if (jumps && r() < 0.02) z += (r() - 0.5) * 20;
      const vx = Math.sin(yaw) * v,
        vz = -Math.cos(yaw) * v;
      a.place((x += vx * dt), 0, (z += vz * dt), yaw);
      try {
        a.pose({ mode, vx, vy: 0, vz }, dt);
      } catch (e) {
        assert.fail(`${what}, number ${k}, frame ${i}: ${e.stack}`);
      }
      for (const p of ['hips', 'footL', 'footR', 'handL', 'handR'])
        assert(Math.hypot(a.points[p][0] - x, a.points[p][2] - z) < 2.2, `${what}, number ${k}, frame ${i}: ${p} at ${a.points[p]} instead of ${x}, ${z}`); // prettier-ignore
    }
    a.free();
  }
// the vehicles, however a stranger's page says they look
const pen = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : none), set: () => true }); // prettier-ignore
document.createElement = () => ({ style: {}, width: 1, height: 1, getContext: () => pen });
const garage = await import('../../js/play/garage/index.js'),
  { SPECS } = await import('../../js/play/vehicles-specs.js');
let built = 0;
for (const id in SPECS) {
  let it = null;
  for (let variant = 0; variant < 8; variant++)
    for (const tone of [0, 7]) {
      const look = { colour: [0.1, 0.2, 0.3], variant, tone, seed: 0.999999 };
      try {
        if (!it || it.dress(look) === false) (it?.done(), (it = garage.make(id, look)), built++);
      } catch (e) {
        assert.fail(`${id}, variant ${variant}, tone ${tone}: ${e.stack}`);
      }
    }
  it.done();
}
console.log('bodies ok,', frames, 'frames;', Object.keys(SPECS).length, 'kinds of vehicles,', built, 'built');
process.exit(0);
