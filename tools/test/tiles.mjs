// Builds many map tiles from all over the country as the page's worker does, and names every one that breaks (then its houses, streets and
// trees would all be missing) or that takes very long.
//   node tools/test/tiles.mjs [seconds = 60] [part = 0] [of how many parts = 1]
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
const root = new URL('../../', import.meta.url),
  [secs = 60, part = 0, parts = 1] = process.argv.slice(2).map(Number);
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
const ids = [
  ...new Set((await readdir(new URL('th/map/', root))).map((f) => f.match(/^(-?\d+_-?\d+)[a-d]?\.\w+$/)?.[1]).filter(Boolean)),
].sort();
// the same mixed order every time, so that a short run sees every corner of the country
const mixed = ids.map((id, i) => [(i * 7919) % 104729, id]).sort((a, b) => a[0] - b[0]).map((a) => a[1]).filter((_, i) => i % parts === part); // prettier-ignore
const bad = [],
  slow = [],
  t0 = performance.now();
let n = 0;
for (const id of mixed) {
  if (performance.now() - t0 > secs * 1000) break;
  const t = performance.now(),
    r = await ask(id),
    ms = performance.now() - t;
  n++;
  if (r.err) bad.push(`${id}: ${r.err}`);
  slow.push([ms, id]);
}
slow.sort((a, b) => b[0] - a[0]);
console.log(`${n} of ${ids.length} tiles, middle ${Math.round(slow[slow.length >> 1][0])} ms, slowest ${slow.slice(0, 4).map(([ms, id]) => `${id} ${Math.round(ms)} ms`).join(', ')}`); // prettier-ignore
if (bad.length) console.log(`${bad.length} break:\n` + bad.slice(0, 12).join('\n'));
assert(!bad.length, `${bad.length} of ${n} tiles break`);
console.log('tiles ok');
