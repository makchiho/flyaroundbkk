// How steep and how bumpy the roads of a map tile are: node tools/dev/drive/grades.mjs [lon,lat ...]
// By class of road, in % of rise: what half, 95 and 99 of 100 metres of road stay under, the steepest, how much the slope changes from one
// piece to the next, and how far the road leaves the ground it is cut into.
import { readFile } from 'node:fs/promises';
import { geo } from '../../../js/land/frame.js';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (url) =>
  new Response(await readFile(new URL(String(url).split('?')[0], root)).catch(() => null), { status: 200 });
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../../js/worker.js');
const land = await import('../../../js/land/height.js'),
  at = process.argv.slice(2).length ? process.argv.slice(2) : ['98.9235,18.8035', '98.2965,7.8965', '98.9867,18.7883'];
const of = (l, p) => {
  let sum = 0;
  const all = l.reduce((n, q) => n + q[1], 0);
  for (const [v, w] of l.sort((a, b) => a[0] - b[0])) if ((sum += w) >= all * p) return v;
  return 0;
};
for (const w of at) {
  const id = geo(...w.split(',').map(Number)).map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000)).join('_'), // prettier-ignore
    r = await new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } }))),
    [a, b] = id.split('_').map(Number),
    by = {};
  r.cells.forEach((D, k) => {
    const ox = -25500 + a * 5000 + ((k % 4) + 0.5) * 1250,
      oy = -30000 + b * 5000 + ((k >> 2) + 0.5) * 1250;
    for (const L of [...(D.cars || []), ...(D.lanes || [])]) {
      if (L.h) continue;
      const q = (by[L.c < 4 ? 'main' : L.c < 6 ? 'street' : 'path'] ??= { grade: [], turn: [], off: [] });
      let was = null;
      for (let i = 1; i < L.x.length; i++) {
        const l = Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
        if (l < 0.5) continue;
        const g = (L.g[i] - L.g[i - 1]) / l;
        q.grade.push([Math.abs(g) * 100, l]);
        if (was !== null) q.turn.push([Math.abs(g - was) * 100, l]);
        q.off.push([Math.abs(L.g[i] - land.at(ox + L.x[i], oy + L.y[i])), l]);
        was = g;
      }
    }
  });
  console.log(w, id);
  for (const [c, q] of Object.entries(by)) {
    const s = (l) => [0.5, 0.95, 0.99, 1].map((p) => of(l, p).toFixed(1).padStart(6)).join('');
    console.log(' ', c.padEnd(7), 'slope', s(q.grade), '  change', s(q.turn), '  off the ground', s(q.off));
  }
}
process.exit(0);
