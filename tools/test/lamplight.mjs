// node tools/test/lamplight.mjs : the lamps of the hand-made places on the map of the town's light (js/th/lamplight.js), without a picture.
// Is it bright under a lamp and dark far from it, true to its place when the frame moves, does it go with its place, is Yaowarat's own map
// there again in Bangkok, and does no step hold a frame up? Says `lamplight ok`.
import './dummy/files.mjs';
const nothing = new Proxy(function () {}, {
  get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing),
  apply: () => nothing,
  construct: () => nothing,
  set: () => true,
});
Object.assign(globalThis, {
  window: globalThis,
  document: nothing,
  addEventListener() {},
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: new URL('http://localhost/'),
  innerWidth: 800,
  innerHeight: 450,
  devicePixelRatio: 1,
});
const { hooks, jobs } = await import('../../js/hooks.js'),
  { G } = await import('../../js/engine.js'),
  { LightMap, lightAt, setAvenues } = await import('../../js/lightmap.js'),
  { shine } = await import('../../js/th/lamplight.js'),
  { O } = await import('../../js/land/frame.js');
let bad = 0,
  worst = 0,
  count = 0, // steps of work: the game does one or two in a frame
  clock = 5000;
const real = performance.now.bind(performance);
performance.now = () => clock; // the map is made again once a second at most
const is = (ok, what) => ok || (bad++, console.log('FAULT', what)),
  work = () => {
    while (jobs.length) {
      const t = real();
      jobs.shift().f();
      worst = Math.max(worst, real() - t);
      count++;
    }
  },
  look = (E, N) => {
    clock += 2000;
    for (const f of hooks.under) f({ x: E - O.x, y: 2, z: -N - O.z });
    work();
  },
  sum = (E, N) => lightAt(E, N).slice(0, 3).reduce((a, b) => a + b), // prettier-ignore
  lamp = (E, N, y = 4) => ({ E, N, y, r: 8, s: 0.4, c: [1, 0.6, 0.3] });
G.uNight.value = 1;
setAvenues({ x: -3000, y: 3000, cell: 24, w: 256, h: 256, map: new Float32Array(256 * 256 * 4).fill(0.01) });
const town = new LightMap({ slot: 0, x: -2790, y: -30, cell: 2, w: 480, h: 440, at: [512, 0] });
town.build([[-2300, -500, 8, 40, 20, 10]]);
work();
const own = sum(-2300, -500);
is(own > 0.05, 'Yaowarat has no light of its own');
const [E, N] = [-23000, -664000],
  row = Array.from({ length: 300 }, (_, i) => lamp(E + (i % 20) * 9, N + Math.floor(i / 20) * 9));
shine('th:a', row);
worst = count = 0;
look(E, N);
is(count <= 10, 'whoever arrives waits ' + count + ' steps for the first light');
is(sum(E, N) > 0.8 && sum(E + 40, N) > 0.3, 'the light round the feet does not come first: ' + sum(E, N));
const quick = count;
look(E, N);
is(G.uLocA.value[0].z < 1 / 380, 'the whole map does not follow');
const all = count;
is(sum(E, N) > 0.8, 'dark under a lamp: ' + sum(E, N));
is(sum(E - 60, N) === 0, 'light where no lamp is');
is(Math.abs(lightAt(E, N)[3] * 32 - 7) < 0.6, 'the lamp hangs at ' + lightAt(E, N)[3] * 32 + ' instead of 7');
const before = sum(E, N);
O.x += 80000;
for (const f of hooks.shift) f(-80000, 0);
is(Math.abs(sum(E, N) - before) < 1e-3, 'the map stays behind when the frame moves');
O.x -= 80000;
for (const f of hooks.shift) f(80000, 0);
look(E + 100, N);
is(Math.abs(sum(E, N) - before) < 0.1, 'another light from another spot: ' + sum(E, N));
shine('th:a', null);
look(E + 100, N);
is(sum(E, N) === 0, 'the lamps stay when their place has gone');
shine('th:b', [lamp(-30000, 0)]);
look(-30000, 0);
is(sum(-30000, 0) > 0.8 && G.uLocA.value[0].x < -20000, 'no light at the second place');
look(-2300, -500);
is(Math.abs(sum(-2300, -500) - own) < 1e-3, 'Yaowarat has not got its map back');
is(worst < 16, `a step takes ${worst.toFixed(1)} ms`);
console.log(
  bad
    ? 'lamplight: FAULTS'
    : `lamplight ok (longest step ${worst.toFixed(1)} ms, 300 lamps; first light after ${quick} steps, all of it after ${all})`,
);
process.exit(bad ? 1 : 0);
