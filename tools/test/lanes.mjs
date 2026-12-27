// js/play/lanes.js: a wide road is one line on the map and two carriageways on the ground. Is one among the cars on both, and not on the strip
// between them, beside them, under a viaduct or in a small lane, also after the scene is measured from another point? node tools/test/lanes.mjs
import './dummy/files.mjs';
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { among, traffic } = await import('../../js/play/lanes.js'),
  { on } = await import('../../js/traffic/net.js'),
  { O } = await import('../../js/land/frame.js');
const street = (y, w, c, over) => {
  const X = [-60, 0, 60],
    Y = [y, y, y];
  return { X, Y, D: [0, 60, 120], w, c, over };
};
const list = [street(8, 7, 2), street(-8, 7, 2), street(40, 3, 5.2), street(80, 7, 2, [6, 6, 6])];
let bad = 0;
const want = (what, is, should) => is !== should && (bad++, console.log('BAD', what, 'says', is));
want('before the traffic is there', among(0, -8, 0, 'asphalt'), false);
traffic({ edges: new Map([['a', list]]), on });
const all = (when, dz = 0) => {
  for (const [what, north, kind, should] of [
    ['the one carriageway', 8, 'asphalt', true],
    ['the other carriageway', -8, 'asphalt', true],
    ['its edge', -11.3, 'asphalt', true],
    ['the strip between them', 0, 'asphalt', false],
    ['the pavement', 13, 'concrete', false],
    ['paving over the line', 8, 'concrete', false],
    ['a small lane', 40, 'asphalt', false],
    ['under a viaduct', 80, 'asphalt', false],
  ])
    want(what + when, among(5, -north + dz, 0, kind), should);
};
all('');
for (const e of list) for (let i = 0; i < e.Y.length; i++) e.Y[i] -= 80000;
O.z -= 80000;
all(', from another point', 80000);
console.log(bad ? bad + ' bad' : 'lanes ok');
process.exit(bad ? 1 : 0);
