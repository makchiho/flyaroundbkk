// What the page loads before anything else: js/main.js and all that it imports by name, straight or through others (not what it fetches
// later with import()). These are the first scripts of the packed page too.
//   first()       Map: file -> the file that wants it
//   way(map, f)   how js/main.js comes to f, as text
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)),
  NAMED = /^\s*(?:import|export)\b[^'"`;()]*?\bfrom\s*['"](\.[^'"]+)|^\s*import\s*['"](\.[^'"]+)/gm;
export function first(start = 'js/main.js') {
  const all = new Map([[start, null]]);
  // (a Map goes on to what is added while one walks through it)
  for (const f of all.keys()) {
    const text = fs.readFileSync(ROOT + f, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    for (const m of text.matchAll(NAMED)) {
      const to = path.posix.join(path.posix.dirname(f), m[1] || m[2]);
      if (!all.has(to)) all.set(to, f);
    }
  }
  return all;
}
export const way = (all, f) => (all.get(f) ? way(all, all.get(f)) + ' > ' : '') + f;
