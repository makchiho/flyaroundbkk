// node tools/test/worker.mjs [a_b ...] : map tiles of the country through js/worker.js, as the page sees them: that nothing in them is out of
// bounds, that roads, houses and trees keep to the ground, and how long a tile takes
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { geo } from '../../js/land/frame.js';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (url) => {
  const at = new URL(String(url).split('?')[0], root); // files instead of a server
  return new Response(await readFile(at).catch(() => null), { status: 200 });
};
let answer;
globalThis.name = 'squares, phone'; // there one square works at a time, which is the harder case
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../js/worker.js');
const land = await import('../../js/land/height.js');
const ask = (id) => new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } })));
const tileAt = (lon, lat) => geo(lon, lat).map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000)).join('_'); // prettier-ignore
const wanted = process.argv.slice(2),
  names = wanted.length ? wanted : ['98.9867,18.7883', '98.2965,7.8965', '98.9212,18.8047', '100.62,14.02'];
for (const w of names) {
  const id = w.includes(',') ? tileAt(...w.split(',').map(Number)) : w,
    t0 = performance.now(),
    r = await ask(id),
    ms = performance.now() - t0;
  assert(!r.err, `${id}: ${r.err}`);
  if (!r.cells.length) {
    console.log('  not made yet:', w, id);
    continue;
  }
  // the cells about whoever lands there first, and the rest after them: the same as all of them at once
  if (w === names[0]) {
    const soon = [5, 6, 9],
      parts = [];
    await new Promise((ok) => {
      answer = (m) => (parts.push(m), m.more ? setTimeout(() => self.onmessage({ data: { rest: true } })) : ok());
      self.onmessage({ data: { id, soon } });
    });
    assert.deepEqual(parts[0].which, soon, `${id}: the wanted cells come first`);
    const cells = [];
    for (const p of parts) p.which.forEach((k, i) => (cells[k] = p.cells[i]));
    for (let k = 0; k < 16; k++) assert(isDeepStrictEqual(cells[k], r.cells[k]), `${id}: cell ${k} is another one in parts`);
    // let go of while it was on its way and asked for once more: each answer says which question it belongs to, or half a square passes for a whole one
    const got = { 7: [], 8: [] };
    await new Promise((ok) => {
      let open = 2;
      answer = (m) => {
        got[m.no].push(...m.which);
        if (!m.more && !--open) ok();
      };
      self.onmessage({ data: { id, no: 7, soon } });
      self.onmessage({ data: { id, no: 8 } });
      const rest = setInterval(() => (open ? self.onmessage({ data: { rest: true } }) : clearInterval(rest)), 20);
    });
    for (const no in got)
      assert.equal(new Set(got[no]).size * 100 + got[no].length, 1616, `${id}: question ${no} got ${got[no]}`);
  }
  const [a, b] = id.split('_').map(Number),
    sum = { boxes: 0, outlines: 0, roads: 0, lanes: 0, bridges: 0, trees: 0, lamps: 0, bytes: 0, deck: 0, off: 0, plinth: 0 };
  const off = [];
  r.cells.forEach((D, k) => {
    const ox = -25500 + a * 5000 + ((k % 4) + 0.5) * 1250,
      oy = -30000 + b * 5000 + ((k >> 2) + 0.5) * 1250;
    sum.boxes += D.n?.[2] || 0;
    for (let i = 0; i < (D.ag?.length || 0); i += 2) sum.plinth = Math.max(sum.plinth, D.ag[i + 1]);
    sum.outlines += D.poly ? D.poly.i.length / 3 : 0;
    sum.trees += D.t ? D.t.length / 4 : 0;
    sum.lamps += D.lamps ? D.lamps.length / 5 : 0;
    for (const L of [...(D.cars || []), ...(D.lanes || []), ...(D.decks || [])]) {
      D.cars?.includes(L) ? sum.roads++ : sum.lanes++;
      assert(L.g?.length === L.x.length, 'every road has its height');
      if (L.h) sum.bridges++;
      for (let i = 0; i < L.x.length; i++) {
        assert(Number.isFinite(L.g[i]), 'a number');
        if (L.h) sum.deck = Math.max(sum.deck, L.h[i]);
        else off.push(Math.abs(L.g[i] - land.at(ox + L.x[i], oy + L.y[i])));
      }
    }
    // a bridge that is drawn is one that bears: js/play/cells.js knows only these lines, and under any other one falls into the canal
    if (D.d) {
      const up = [...(D.cars || []), ...(D.lanes || []), ...(D.decks || [])].filter((L) => L.h),
        over = (x, y) =>
          up.some((L) =>
            [...L.x.keys()].slice(1).some((i) => {
              const [ax, ay] = [L.x[i - 1], L.y[i - 1]],
                [dx, dy] = [L.x[i] - ax, L.y[i] - ay],
                t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
              return Math.hypot(x - ax - t * dx, y - ay - t * dy) < L.w / 2 + 12; // (piers stand beside a narrow one)
            }),
          );
      for (let i = 0; i < D.d.p.length; i += 3)
        if (!D.halls)
          assert(over(D.d.p[i], -D.d.p[i + 2]), `${id}: a bridge without a floor at ${ox + D.d.p[i]}, ${oy - D.d.p[i + 2]}`);
    }
    for (const q of [D.g, D.d, D.e, D.poly]) if (q) for (const v of q.p) assert(Number.isFinite(v), 'corners are numbers');
    const size = (o) =>
      ArrayBuffer.isView(o) ? o.byteLength : o && typeof o === 'object' ? Object.values(o).reduce((n, v) => n + size(v), 0) : 0;
    sum.bytes += size(D);
  });
  off.sort((p, q) => p - q);
  sum.off = off[Math.floor(off.length * 0.99)];
  sum.worst = off[off.length - 1]; // beside a cliff it may be much
  assert(sum.off < 6, `${id}: roads ${sum.off} m off the ground`);
  for (const k in sum) sum[k] = Math.round(sum[k] * 10) / 10;
  console.log(id, Math.round(ms) + ' ms', JSON.stringify(sum));
}
// the far view of a frame, if one has been made: everything in it near its frame and none of it in the air
const { mapIndex } = await import('../../js/land/mapfiles.js');
for (const k of ((await mapIndex(new URL('th/map/', root).href)).far || []).slice(0, 2)) {
  const [X, Z] = k.split('_').map(Number),
    r = await new Promise((ok) => ((answer = ok), self.onmessage({ data: { id: 'far ' + k, beyond: [X, Z] } })));
  assert(!r.err, `${k}: ${r.err}`);
  let boxes = 0,
    dots = 0;
  for (const q of Object.values(r.sky)) boxes += q.a.length / 4;
  for (const q of Object.values(r.major))
    if (q.g)
      for (let i = 0; i < q.g.p.length; i += 3, dots++) {
        const [x, y, z] = q.g.p.subarray(i, i + 3);
        assert(Math.max(Math.abs(x), Math.abs(z)) < 60000 && Math.abs(y - land.distant(X * 80000 + x, -Z * 80000 - z)) < 60, `${k}: ${[x, y, z]}`); // prettier-ignore
      }
  console.log('far', k, { squares: Object.keys(r.major).length, boxes, dots });
}
// A square of the start comes in two parts, what is in sight first: together they are the square, cell for cell, and the second waits to be called
if (!wanted.length) {
  const url = new URL('data/t5_5.png', root).href,
    whole = await new Promise((ok) => ((answer = ok), self.onmessage({ data: { id: '5_5', url } }))),
    parts = [],
    soon = [2, 3, 7, 14];
  let more;
  const both = new Promise((ok) => (more = ok));
  answer = (m) => {
    parts.push(m);
    if (!m.more) more();
  };
  self.onmessage({ data: { id: '5_5', url, soon } });
  while (!parts.length) await new Promise((r) => setTimeout(r, 20));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(parts.length, 1, 'the second part waits');
  self.onmessage({ data: { rest: true } });
  await both;
  assert.deepEqual(parts[0].which, soon);
  assert.deepEqual(parts.map((m) => m.cells.length), [4, 12]); // prettier-ignore
  for (const m of parts) m.cells.forEach((D, i) => assert.deepEqual(D, whole.cells[m.which[i]], 'cell ' + m.which[i]));
}
console.log('worker ok');
