// node tools/test/oncoming.mjs: a player comes the other way and cuts the bend, half in their lane: they go to the edge and past, slowly, and do not stop
// nose to nose; with no room they stop. Nobody drives through anybody, nobody goes over the middle (gives() in js/traffic/sim.js)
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
cell.cars = [{ x: row(61, (i) => i * 10 - 300), y: row(61, () => 0), h: null, w: 7, c: 3, f: 0 }]; // a mountain road, both ways
sim.enter(cell, []);
sim.focus(ox, oy, 430, 1);
/** me: how far to their left of the middle (theirs is the left lane), speed; gives what became of the first car that met me */
function meet(o, speed) {
  for (const v of [...sim.cars]) sim.leave(v);
  const [e] = [...net.edges.values()][0],
    w = e.ways.find((q) => q.dir > 0),
    lane = w.lanes.find((l) => !l.moto),
    side = Math.sign(lane.o);
  let v = null;
  for (let k = 0; !v && k < 200; k++) {
    v = sim.place(lane, 60, { k: 'sedan', m: 'sedan', col: [1, 1, 1], tone: 0, vr: 0, sd: 0.3 });
    if (v.lane.moto) v = null;
  }
  v.v = 9;
  let x = v.x + 75,
    stood = 0,
    close = 1e3,
    over = 1e3,
    t = 0;
  for (; t < 40 && v.x < x + 12; t += 1 / 30) {
    x -= speed / 30;
    sim.foreign.length = 0;
    sim.foreign.push({ x, y: oy + side * o, h: 0, an: Math.PI, hl: 2.2, hw: 0.9, v: speed });
    sim.step(1 / 30);
    const mid = (v.y + v.ry) / 2 - oy; // the car's own middle
    if (Math.abs((v.x + v.rx) / 2 - x) < 4.2) close = Math.min(close, Math.abs(mid - side * o) - 0.9 - v.W / 2);
    over = Math.min(over, mid * side);
    if (v.v < 0.3) stood += 1 / 30;
  }
  sim.foreign.length = 0;
  return { stood: +stood.toFixed(1), close: +close.toFixed(2), over: +over.toFixed(2), t: +t.toFixed(1) };
}
for (let k = 0; k < 3; k++) sim.step(1 / 30);
const cut = meet(0, 5),
  still = meet(0, 0),
  full = meet(1.7, 0);
console.log('cuts the bend', cut, 'stands there', still, 'wholly in their lane', full);
for (const r of [cut, still]) assert.ok(r.stood < 0.5 && r.t < 39 && r.close > 0.1 && r.over > 0.5, JSON.stringify(r));
assert.ok(full.stood > 1 && full.t < 39 && full.close > 0, 'with no room they stop first, then go round');
console.log('oncoming ok');
process.exit(0);
