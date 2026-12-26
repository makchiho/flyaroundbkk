// node tools/dev/ground/find.mjs A B kind... : where in land tile A_B a kind of ground (KIND in js/land/index.js) lies in large patches, for looking at it.
// Prints { E, N } for look() of js/land/test.html, and the height. Tiles there are: th/land/index.json
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (u) => {
  try {
    return new Response(await readFile(new URL(String(u).split('?')[0], root)), { status: 200 });
  } catch {
    return new Response('', { status: 404 });
  }
};
const F = await import(new URL('js/land/files.js', root).href);
const [A, B, ...K] = process.argv.slice(2).map(Number);
const T = await F.tile(A, B),
  k = F.cover(T),
  n = 2048,
  h = F.heights(T, 513);
const c = {};
for (const x of k) c[x] = (c[x] || 0) + 1;
console.log(c, T.c);
for (const q of K) {
  const best = [];
  for (let j = 24; j < n - 24; j += 12)
    for (let i = 24; i < n - 24; i += 12) {
      if (k[j * n + i] !== q) continue;
      let m = 0;
      for (let y = -20; y <= 20; y += 4) for (let x = -20; x <= 20; x += 4) m += k[(j + y) * n + i + x] === q;
      best.push([m, i, j]);
    }
  best.sort((a, b) => b[0] - a[0]);
  console.log(
    q,
    best
      .slice(0, 40)
      .filter((_, i) => i % 13 === 0)
      .map(
        ([m, i, j]) =>
          `${m}/121 {E:${Math.round(-25500 + A * 20000 + (i + 0.5) * 9.766)},N:${Math.round(-30000 + B * 20000 + (j + 0.5) * 9.766)}} h ${(h[(j >> 2) * 513 + (i >> 2)] * 0.05 - 100).toFixed(0)}`,
      )
      .join('  '),
  );
}
