// node tools/test/lost-hills.mjs: the small hills that were given back (js/land/hills.js): the files are whole and small, neighbouring tiles agree
// along their common edge, coarse and fine heights agree, and Bangkok's own ground has none
import assert from 'node:assert';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (u) => new Response(readFileSync(fileURLToPath(String(u))));
const { raise, raiseWide } = await import('../../js/land/hills.js'),
  { squares } = await import('../../js/land/hills/list.js'),
  dir = fileURLToPath(new URL('../../js/land/hills/', import.meta.url)),
  files = readdirSync(dir).filter((f) => f.endsWith('.png'));
assert.deepEqual(files.map((f) => f.slice(0, -4)).sort(), [...squares].sort());
const size = files.reduce((s, f) => s + statSync(dir + f).size, 0);
assert(size < 1e6, 'at most a megabyte: ' + size);
let most = 0,
  points = 0;
const near = (a, b, what) => assert(Math.abs(a - b) < 1e-3, what);
for (const k of [...squares].filter((_, i) => i % 6 === 0 || squares.size < 9)) {
  const [a, b] = k.split('_').map(Number),
    wide = await raiseWide(new Float32Array(513 * 513), 513, a, b),
    fine = new Map();
  for (let B = 0; B < 4; B++)
    for (let A = 0; A < 4; A++) {
      const h = await raise(new Float32Array(1025 * 1025), 1025, 4 * a + A, 4 * b + B),
        c = await raise(new Float32Array(513 * 513), 513, 4 * a + A, 4 * b + B),
        w = fine.get(A - 1 + '_' + B),
        s = fine.get(A + '_' + (B - 1));
      fine.set(A + '_' + B, h);
      for (let j = 0; j < 513; j++)
        for (let i = 0; i < 513; i++) {
          const v = c[j * 513 + i];
          near(v, h[2 * j * 1025 + 2 * i], 'the finer heights pass through the others');
          if (!(i % 4) && !(j % 4)) near(v, wide[(j / 4 + 128 * B) * 513 + i / 4 + 128 * A], 'the wide square');
          most = Math.max(most, v);
          points += v > 0;
        }
      for (let i = 0; i < 1025; i++) {
        if (w) near(h[i * 1025], w[i * 1025 + 1024], 'the edge in the west');
        if (s) near(h[i], s[1024 * 1025 + i], 'the edge in the south');
      }
    }
}
assert(points > 500 && most > 30 && most < 200, `${points} points, ${most} m`);
// across the border of two squares of 80 km
const pair = [...squares].map((k) => k.split('_').map(Number)).find(([a, b]) => squares.has(a + 1 + '_' + b));
for (let B = 0; B < 4; B++) {
  const [l, r] = await Promise.all(
    [4 * pair[0] + 3, 4 * pair[0] + 4].map((A) => raise(new Float32Array(1025 * 1025), 1025, A, 4 * pair[1] + B)),
  );
  for (let i = 0; i < 1025; i++) near(l[i * 1025 + 1024], r[i * 1025], 'the edge of a square');
}
for (let B = 0; B < 2; B++)
  for (let A = 1; A < 3; A++) assert(!(await raise(new Float32Array(513 * 513), 513, A, B)).some(Boolean), 'Bangkok');
console.log('lost-hills ok:', files.length, 'files,', Math.round(size / 1e3), 'kB, the highest gets', most, 'm');
