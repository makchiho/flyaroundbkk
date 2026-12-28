// node tools/test/mouth.mjs [lon,lat ...]: where one street runs into another its kerb stops, and the asphalt stays as it was
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { geo } from '../../js/land/frame.js';
import { Mouths } from '../../js/traffic/mouth.js';
const line = (x, y, w, c = 4) => ({ x, y, w, c, f: 0 }),
  X = new Mouths([line([-50, 50], [0, 0], 8), line([0, 0], [0, 60], 6)]);
// the kerb of the long street opens where the short one comes in, and only on that side
const [a, b] = X.gaps(-50, 4, 50, 4).map((t) => t * 100 - 50);
assert(Math.abs(a + 2.76) < 0.01 && Math.abs(b - 2.76) < 0.01, `${a} ${b}`);
assert.equal(X.gaps(-50, -4, 50, -4), null);
// the kerb of the short one ends at the edge of the long one
const [c, d] = X.gaps(3, 0, 3, 60).map((t) => t * 60);
assert(c === 0 && Math.abs(d - 3.76) < 0.01, `${c} ${d}`);

const root = new URL('../../', import.meta.url);
globalThis.fetch = async (url) => {
  const at = new URL(String(url).split('?')[0], root); // files instead of a server
  return new Response(await readFile(at).catch(() => null), { status: 200 });
};
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../js/worker.js');
const ask = (id) => new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } })));
for (const w of process.argv[2] ? process.argv.slice(2) : ['99.4957,18.2935', '98.9867,18.7883']) {
  const id = geo(...w.split(',').map(Number)).map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000)).join('_'), // prettier-ignore
    r = await ask(id);
  assert(!r.err, `${id}: ${r.err}`);
  let points = 0,
    quads = 0,
    cut = 0,
    area = 0,
    bad = 0;
  for (const { g } of r.cells) {
    if (!g) continue;
    points += g.p.length / 3;
    for (let i = 0; i < g.i.length; i += 3) {
      const [p, q, s] = [g.i[i], g.i[i + 1], g.i[i + 2]],
        f = g.a[s * 4 + 3];
      if (!(f >= 0 && f < 32768) || [p, q, s].some((k) => !(k < g.p.length / 3))) bad++;
      quads += 0.5;
      cut += f >= 8192 ? 0.5 : 0;
      area += Math.abs((g.p[q * 3] - g.p[p * 3]) * (g.p[s * 3 + 2] - g.p[p * 3 + 2]) - (g.p[s * 3] - g.p[p * 3]) * (g.p[q * 3 + 2] - g.p[p * 3 + 2])) / 2; // prettier-ignore
    }
  }
  console.log(
    `${id}: ${points} points, ${quads} pieces of asphalt, ${cut} without a kerb on one side or both, ${(area / 1e4).toFixed(2)} hectares`,
  );
  assert(!bad && cut > 0, `${id}: ${bad} bad ones`);
}
console.log('mouth ok');
