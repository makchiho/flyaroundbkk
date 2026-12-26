// Microseconds an animal costs: its thinking, near and far, and its feet and bones. node tools/dev/animals/bench.mjs
import { settle, plan, wash } from '../../../js/th/animals/habitat.js';
import { Beast, feetOf } from '../../../js/th/animals/life.js';
import { rigOf, newPose } from '../../../js/th/animals/rig.js';
import { KINDS } from '../../../js/th/animals/kinds/index.js';
import { grow } from '../../../js/th/animals/flesh.js';
const w = {
  kind: () => 'town',
  at: () => 0,
  water: () => null,
  town: () => 0.6,
  region: () => 'central',
  sea: () => false,
  ok: () => true,
  free: () => true,
  shore: () => true,
  wall: () => null,
  sites: [],
};
const W = { scene: (E, N) => [E, -N], ground: () => 0, water: () => null, way: () => 1, dry: () => true, push() {} };
const c = {
  T: 3e7,
  dt: 1 / 60,
  hour: 9,
  x: { rain: 0 },
  me: { x: 1e6, y: 0, z: 0, v: 0, still: 0 },
  cars: [],
  w: W,
  say() {},
  calm: true,
};
const cpu = (f) => {
  const a = process.cpuUsage();
  f();
  const b = process.cpuUsage(a);
  return (b.user + b.system) / 1000;
};
for (const k of ['dog', 'pigeon']) {
  let h;
  for (let i = 0; !h; i++) h = settle(i, 0, w).find((h) => h.id === k);
  plan(h, w);
  wash(h, 9);
  const A = grow(KINDS[k], [2]),
    L = Array.from({ length: 100 }, (_, m) => new Beast(h, m)),
    rig = rigOf(KINDS[k], A),
    feet = feetOf(rig),
    out = new Float32Array(4000),
    p = newPose();
  const go = (far) => {
    for (let f = 0; f < 200; f++) {
      c.T += c.dt;
      for (const b of L) b.step(c, far);
    }
  };
  go(false);
  console.log(k, 'step near', (cpu(() => go(false)) / 20).toFixed(4), 'ms/1000, far', (cpu(() => go(true)) / 20).toFixed(4));
  const solve = () => {
    for (let i = 0; i < 20000; i++) {
      p.set(L[0].q);
      feet.step(1 / 60, i * 0.01, 0, 0, 0, 0.6, 0, () => 0, p);
      rig.solve(p, 0, 0, 0, feet.rel, out);
    }
  };
  solve();
  console.log('  feet and bones', (cpu(solve) / 20).toFixed(4));
}
