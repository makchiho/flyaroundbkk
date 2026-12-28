// What js/play/solid.js holds round one place, in megabytes: node --expose-gc tools/dev/walk/ingame.mjs lon,lat "$(cat tools/dev/walk/weight.js)"
// Counts of shapes by kind, and the memory that comes free when first the blocks and then the sources with their lists are taken away. (Node keeps
// pointers of 8 bytes where Chrome has 4: a page holds about two thirds of it.)
const mb = async () => {
  for (let k = 0; k < 4; k++) (globalThis.gc(), await wait(20));
  const m = process.memoryUsage();
  return [m.heapUsed / 1e6, m.arrayBuffers / 1e6];
};
await settle();
await go(3);
await settle();
const { squares, sources, atlas, wide } = solid.inner(),
  kinds = new Map(),
  seen = new Set(),
  lists = new Map();
let refs = 0;
for (const q of squares.values())
  for (const s of [...q.solid, ...q.flat]) {
    refs++;
    if (!seen.has(s)) (seen.add(s), kinds.set(s.constructor.name, (kinds.get(s.constructor.name) || 0) + 1));
  }
for (const [id, s] of sources) {
  const k = id.replace(/[:/].*/, ''),
    l = lists.get(k) || [0, 0, 0];
  l[0]++;
  l[1] += s.blocks.size;
  l[2] += s.bins.size;
  lists.set(k, l);
}
const n = seen.size;
seen.clear();
const a = await mb();
for (const s of sources.values()) s.blocks.clear();
const sq = squares.size;
squares.clear();
const b = await mb();
const ids = sources.size;
for (const m of [sources, atlas, wide]) m.clear();
solid.near(1e6, 1e6);
const c = await mb();
const d = (p, q) => `${(p[0] - q[0]).toFixed(1)} + ${(p[1] - q[1]).toFixed(1)} MB in arrays`;
return `\n${n} shapes in ${sq} squares (${refs} entries): ${[...kinds].map(([k, v]) => k + ' ' + v).join(', ')}\n  they hold ${d(a, b)}\n${ids} sources (kind: how many, blocks made, blocks in all): ${[
  ...lists,
]
  .map(([k, v]) => k + ' ' + v.join('/'))
  .sort()
  .slice(0, 30)
  .join(', ')}\n  they hold ${d(b, c)}; the whole page ${a[0].toFixed(0)}`;
