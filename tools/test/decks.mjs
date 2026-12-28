// node tools/test/decks.mjs: a jam in the street below an elevated road does not stop those up there (js/traffic/sim.js), and whoever is up there
// is told of the street up there (js/play/solid.js street).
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
cell.cars = [
  { x: row(41, (i) => i * 10 - 200), y: row(41, () => 0), h: row(41, () => 14), w: 11.6, c: 0, f: 6 },
  { x: row(41, () => 0), y: row(41, (i) => i * 10 - 200), h: null, w: 9.2, c: 2, f: 2 },
];
sim.enter(cell, []);
sim.focus(ox, oy, 430, 1);
let deck = 0,
  low = 0,
  n = 0,
  m = 0,
  crossing = 0;
let shut = false;
for (let k = 0; k < 30 * 90; k++) {
  // on both sides of the crossing somebody stands across the street below, so it is full of cars that do not move
  sim.foreign.length = 0;
  // (from the moment on when there is one under the bridge: else it was chance whether anybody got caught there)
  shut ||= [...sim.cars].some((v) => !v.lane.moto && !(v.h > 10) && Math.abs(v.y - oy) < 3);
  if (shut) for (const d of [-7, 7]) sim.foreign.push({ x: ox, y: oy + d, h: 0, an: 0, hl: 5, hw: 1, v: 0 });
  sim.regulate(1, (w, p) => p === 1, false, 1 / 30); // in at the ends of the streets only
  sim.step(1 / 30);
  if (k < 30 * 30) continue;
  for (const v of sim.cars) {
    if (v.lane.moto) continue;
    if (v.h > 10) ((deck += v.v), n++);
    else ((low += v.v), m++, Math.abs(v.y - oy) < 6 && crossing++);
  }
}
deck *= 3.6 / n;
low *= 3.6 / m;
console.log(
  `deck ${deck.toFixed(1)} km/h, street below ${low.toFixed(1)} km/h, ${(crossing / 1800).toFixed(1)} cars under the deck`,
);
assert.ok(crossing > 0, 'somebody stands under the deck');
assert.ok(deck > 35, 'the elevated road flows');
console.log('decks ok');
