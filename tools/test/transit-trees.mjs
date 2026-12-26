// No tree of the country grows on the tracks: node tools/test/transit-trees.mjs (looks at the line south of Lampang, in the samples of the land)
import { readFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (u) => {
  try {
    return new Response(await readFile(new URL(String(u).split('?')[0], root)), { status: 200 });
  } catch {
    return new Response('', { status: 404 });
  }
};
const { woods } = await import(new URL('js/land/woods.js', root).href);
const { readLines } = await import(new URL('js/th/transit/lines.js', root).href);
const base = new URL('js/th/transit/data/', root),
  read = async (f) => {
    const b = await readFile(new URL(f, base));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
const l = (await readLines(read)).find((q) => q.id === 'north');
await l.load(read);
const P = [0, 0, 0, 0, 0],
  cells = new Map();
let near = 0,
  least = 99,
  n = 0,
  ms = 0;
for (let s = 622000; s < 630000; s += 2) {
  l.course.at(s, P);
  const a = Math.floor((P[0] + 25500) / 625),
    b = Math.floor((P[1] + 30000) / 625),
    k = a + ' ' + b;
  if (!cells.has(k)) {
    const t = performance.now();
    const w = await woods({ a, b });
    ms = Math.max(ms, performance.now() - t);
    const q = w.trees ?? w.out ?? w;
    const T = [];
    const A = Array.isArray(q) || ArrayBuffer.isView(q) ? q : Object.values(q).find(ArrayBuffer.isView);
    for (let i = 0; i < A.length; i += 4)
      T.push([-25500 + (a + A[i] / 65535) * 625, -30000 + (b + A[i + 1] / 65535) * 625, (A[i + 2] & 255) / 7]);
    cells.set(k, T);
    n += T.length;
  }
  for (const t of cells.get(k)) {
    const d = Math.hypot(t[0] - P[0], t[1] - P[1]);
    if (d < least) least = d;
    if (d < 6) near++;
  }
}
if (!n) console.log('no land tile here: run tools/dev/setup.sh first');
console.log(
  cells.size,
  'cells',
  n,
  'trees; nearest to the middle of the line',
  least.toFixed(2),
  'm;',
  near,
  'hits within 6 m; slowest cell',
  ms.toFixed(0),
  'ms',
);
console.log(near ? 'trees on the track' : 'all well');
process.exit(near || !n ? 1 : 0);
