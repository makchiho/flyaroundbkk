// node tools/test/skins.mjs : does any skin of a place declare a name that the engine or the kit declares in the same shader already?
// Such a shader does not compile, and the whole place is gone from the game, without a word from any test that runs without a browser.
import { readdirSync, readFileSync, statSync } from 'node:fs';
const root = new URL('../../', import.meta.url),
  read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\/\/.*$/gm, ''),
  // uniforms, varyings, functions and #defines at the beginning of a line
  names = (s) => {
    const out = new Set();
    for (const [, l] of s.matchAll(/^\s*(?:uniform|varying)\s+(?:highp\s+|mediump\s+|lowp\s+)?\w+\s+([^;]+);/gm))
      for (const n of l.replace(/\[[^\]]*\]/g, '').split(',')) out.add(n.trim());
    for (const [, n] of s.matchAll(/^\s*(?:void|float|int|bool|vec[234]|mat[234])\s+(\w+)\s*\(/gm)) out.add(n);
    for (const [, n] of s.matchAll(/^\s*#define\s+(\w+)/gm)) out.add(n);
    return out;
  },
  taken = new Map();
for (const f of ['js/shade/common.js', 'js/th/kit/shade.js']) for (const n of names(read(f))) taken.set(n, f);
let bad = 0, seen = 0; // prettier-ignore
for (const d of readdirSync(new URL('js/th/', root))) {
  if (d === 'kit' || !statSync(new URL('js/th/' + d, root)).isDirectory()) continue;
  for (const f of readdirSync(new URL(`js/th/${d}/`, root))) {
    if (!f.endsWith('.js')) continue;
    const s = read(`js/th/${d}/${f}`);
    // only files that hand a skin to P.skin(): { glsl, main, uniforms }
    if (!/\bglsl\b/.test(s) || !/\bmain\b/.test(s)) continue;
    const g = [...s.matchAll(/\bglsl\s*(?:=|:)\s*(?:\/\*.*?\*\/\s*)?`([\s\S]*?)`/g)].map((m) => m[1]).join('\n');
    if (!g) continue;
    seen++;
    for (const n of names(g)) if (taken.has(n)) (bad++, console.log(`js/th/${d}/${f}: ${n} is declared in ${taken.get(n)} too`));
  }
}
console.log(bad ? 'BROKEN' : `skins ok (${seen} files, ${taken.size} names taken)`);
process.exit(bad ? 1 : 0);
