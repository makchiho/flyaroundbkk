// node tools/test/motorway.mjs: no motorbike, no tuk-tuk and nothing slow turns onto a motorway, cars do (route() in js/traffic/sim.js)
import assert from 'node:assert/strict';
await import('../dev/drive/hook.mjs'); // where to find three
const noop = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : noop),
  apply: () => noop,
  construct: () => noop,
  set: () => true,
});
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('window', globalThis);
set('addEventListener', () => {});
set('location', { search: '', href: 'http://x/', pathname: '/' });
set('document', noop);
for (const k of [
  'matchMedia',
  'navigator',
  'screen',
  'localStorage',
  'devicePixelRatio',
  'innerWidth',
  'innerHeight',
  'Image',
  'Worker',
  'requestAnimationFrame',
])
  set(k, noop);
set('navigator', { userAgent: 'X11; Linux', hardwareConcurrency: 4, platform: 'Linux' });
const sim = await import('../../js/traffic/sim.js'),
  net = await import('../../js/traffic/net.js');
const cell = { cx: 0, cy: 0, key: '0_0' },
  [ox, oy] = net.centre(cell),
  row = (n, f) => Float32Array.from({ length: n }, (_, i) => f(i));
// a street that forks: straight on it stays a street, half left it goes up to a motorway
cell.cars = [
  { x: row(31, (i) => i * 10 - 300), y: row(31, () => 0), h: null, w: 9.2, c: 2, f: 2 },
  { x: row(31, (i) => i * 10), y: row(31, () => 0), h: null, w: 9.2, c: 2, f: 2 },
  { x: row(31, (i) => i * 9.6), y: row(31, (i) => i * 2.8), h: null, w: 7.2, c: 0, f: 3 },
];
sim.enter(cell, []);
sim.focus(ox, oy, 430, 1);
const up = new Map(),
  low = new Set();
for (let k = 0; k < 30 * 240; k++) {
  sim.regulate(1, () => false, false, 1 / 30);
  sim.step(1 / 30);
  for (const v of sim.cars) {
    if (v.lane.moto || v.k === 'tuk') low.add(v);
    if (v.lane.way.c < 0.5 && v.p > 5) up.set(v, v.k + (v.lane.moto ? ' (bike lane)' : ''));
  }
}
const wrong = [...up.keys()].filter((v) => low.has(v) || v.k === 'moto' || v.m === 'cart');
console.log(`${up.size} up on the motorway, ${low.size} motorbikes and tuk-tuks in the streets, ${wrong.length} of them went up`);
assert.ok(up.size > 10 && low.size > 10, 'there is something to see');
assert.equal(wrong.length, 0, 'motorbikes on the motorway');
console.log('motorway ok');
process.exit(0);
