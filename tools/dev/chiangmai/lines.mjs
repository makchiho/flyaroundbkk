// node tools/dev/chiangmai/lines.mjs PLACE PART[:LEVEL] … : which lines of the code lay the triangles of a part (or row of copies) of a place, as on a phone.
// "a.js:12 < b.js:30": line 12 of a, called from line 30 of b. DESK=1: as on a computer. TOP=12.
import { readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url).href,
  { Shape } = await import(root + 'js/th/kit/mesh.js'),
  { Smith } = await import(root + 'js/th/kit/smith.js'),
  [name, ...parts] = process.argv.slice(2),
  { place, build } = await import(root + `js/th/${name}/index.js`),
  files = async (f) => readFileSync(new URL(f, root)),
  S = new Smith(place, { small: !process.env.DESK, files });
await S.open(build);
Error.stackTraceLimit = 30;
const face = Shape.prototype.face;
for (const q of parts) {
  const [part, level = 1] = q.split(':'),
    rows = S.P.parts.findIndex((p) => p.name === part), copy = S.P.sets.findIndex((c) => c.name === part), by = new Map(); // prettier-ignore
  if (rows < 0 && copy < 0) {
    console.log(`no ${part}; there are: ${[...S.P.parts, ...S.P.sets].map((p) => p.name).join(', ')}`);
    continue;
  }
  let n = 0;
  Shape.prototype.face = function (...a) {
    n++;
    const L = [...new Error().stack.matchAll(/js\/th\/([\w/-]+\.js):(\d+)/g)].map((m) => m[1].replace(name + '/', '') + ':' + m[2]).filter((s) => !s.startsWith('kit/mesh.js') && !s.startsWith('kit/smith.js')); // prettier-ignore
    const key = L.slice(0, 2).join(' < ');
    by.set(key, (by.get(key) ?? 0) + 1);
    return face.apply(this, a);
  };
  await (rows < 0 ? S.copy(copy, +level) : S.part(rows, +level));
  Shape.prototype.face = face;
  console.log(`${part}, level ${level}: ${n}`);
  for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP || 12))) console.log(`  ${v}  ${k}`);
}
