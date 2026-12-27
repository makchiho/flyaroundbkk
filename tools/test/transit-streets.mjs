// node tools/test/transit-streets.mjs [a_b ...] : the streets of the map against the tracks of js/th/transit, as js/worker.js lays them: none runs
// along the rails, and at each crossing there is still a street (js/soi.js moves small ones to the middle between the houses).
// And whom a songthaew stops for: those on its own side of the road, on its left or less than 7 m to its right, not those across it.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (url) => {
  const b = await readFile(new URL(String(url).split('?')[0], root)).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../js/worker.js');
const rails = await import('../../js/th/transit/clear.js'),
  { readLines } = await import('../../js/th/transit/lines.js');
const read = async (f) => {
  const b = await readFile(new URL('js/th/transit/data/' + f, root));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const lines = await readLines(read),
  ask = (id) => new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } })));
for (const l of lines) if (!l.city) await l.load(read);
let tiles = process.argv.slice(2);
// those with the most crossings, on the Maeklong and Mahachai lines, near Kanchanaburi, Lampang and Chumphon
if (!tiles.length) tiles = ['-1_1', '-3_0', '-4_0', '-19_10', '-10_7', '-19_106', '-8_-21'];
let bad = 0,
  seen = 0,
  bare = 0;
for (const id of new Set(tiles)) {
  const [a, b] = id.split('_').map(Number),
    W = -25500 + a * 5000,
    S = -30000 + b * 5000,
    r = await ask(id);
  assert(!r.err, id + ': ' + r.err);
  if (!r.cells.length) {
    console.log('  no map tile yet:', id);
    continue;
  }
  await rails.need(W, S, W + 5000, S + 5000);
  const roads = [];
  r.cells.forEach((D, k) => {
    const ox = W + ((k % 4) + 0.5) * 1250,
      oy = S + ((k >> 2) + 0.5) * 1250;
    for (const L of [...(D.cars || []), ...(D.lanes || [])])
      roads.push({ L, P: Array.from(L.x, (x, i) => [ox + x, oy + L.y[i], L.h?.[i]]) });
  });
  const along = [],
    dots = new Map();
  for (const { L, P } of roads) {
    let run = 0,
      from = null;
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]],
        n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1;
      for (let k = 1; k <= n; k++) {
        const E = p[0] + ((q[0] - p[0]) * k) / n,
          N = p[1] + ((q[1] - p[1]) * k) / n,
          c = Math.floor(E / 8) + '_' + Math.floor(N / 8);
        dots.has(c) ? dots.get(c).push([E, N]) : dots.set(c, [[E, N]]);
        if (!L.h && !rails.free(E, N, 'wall')) (run++, (from ??= [E, N]));
        else {
          if (run > 45) along.push([run, L.c, ...from.map(Math.round)]);
          run = 0;
          from = null;
        }
      }
    }
    if (run > 45) along.push([run, L.c, ...from.map(Math.round)]);
  }
  // [metres from the crossing to the nearest street]
  const far = [];
  for (const l of lines) {
    if (l.city) continue;
    for (const [s, , w, rank] of l.cross) {
      if (l.same(s)) continue;
      const [E, N] = l.course.at(s, []);
      if (E < W + 20 || E > W + 4980 || N < S + 20 || N > S + 4980) continue;
      let d = 99;
      for (let i = -2; i < 3; i++)
        for (let j = -2; j < 3; j++)
          for (const [x, y] of dots.get(Math.floor(E / 8) + i + '_' + (Math.floor(N / 8) + j)) || [])
            d = Math.min(d, Math.hypot(x - E, y - N));
      far.push([+d.toFixed(1), l.id, Math.round(s), w, rank]);
    }
  }
  const off = far.filter(([d, , , w]) => d > w / 2 + 1);
  seen += far.length;
  bare += off.length;
  bad += along.length;
  console.log(id, roads.length, 'streets,', along.length, 'along the rails', JSON.stringify(along.sort((p, q) => q[0] - p[0]).slice(0, 5)), '|', far.length, 'crossings,', off.length, 'without their street', JSON.stringify(off.slice(0, 8))); // prettier-ignore
}
assert.equal(bad, 0, bad + ' streets on the tracks');
assert(bare <= seen * 0.12, `${bare} of ${seen} crossings without a street`);
console.log(`all well: no street on the tracks, ${bare} of ${seen} crossings without a street`);

// a songthaew that drives east (an = 0) past somebody 12 m ahead, side metres to its left; then the same northwards and westwards
await import('./dummy/files.mjs');
await (await import('./dummy/page.mjs')).open('?still&n=1&lite&at=98.98,18.79,300,0,20');
const { near } = await import('../../js/th/transit/street.js');
for (const an of [0, Math.PI / 2, Math.PI, -2.4])
  // prettier-ignore
  for (const [side, v, stops] of [[3, 8, true], [9, 8, true], [-3, 8, true], [-6.5, 8, true], [-7.5, 8, false], [-14, 8, false], [-14, 0, true]]) {
    const car = { k: 'pickup', vr: 2, x: 0, y: 0, h: 0, an, v, sd: 0.5 },
      ahead = 20,
      E = ahead * Math.cos(an) - side * Math.sin(an),
      N = ahead * Math.sin(an) + side * Math.cos(an),
      got = !!near({ x: E, y: 0, z: -N }, 38, [car]);
    assert.equal(got, stops, `${side} m to the left of a songthaew at ${v} m/s that drives ${an.toFixed(1)}: ${got ? 'it stops' : 'it does not stop'}`);
  }
console.log('all well: it stops for those on its own side of the road only');
process.exit(0);
