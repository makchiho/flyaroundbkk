// node tools/test/online-bodies.mjs : bodies (js/play/hero/) moved as other players move: frames of any length, sudden starts, jumps from place
// to place, one state after the other. Nothing may break, and no foot may be left behind. Never drawn, no server.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { dice } from '../../js/play/online/clock.js';
const root = new URL('../../', import.meta.url).href,
  none = () => {};
registerHooks({ resolve: (s, c, next) => (s === 'three' ? next(root + 'lib/three.module.min.js', c) : next(s, c)) });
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
console.log('bodies ok,', frames, 'frames');
process.exit(0);
