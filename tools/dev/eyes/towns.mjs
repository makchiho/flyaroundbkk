// Which of the 77 provincial towns the map sends people to have their land (th/land) and their streets and houses (th/map) in the repository?
//   node tools/dev/eyes/towns.mjs
// A workshop has samples only (th-samples). The lists of the whole country lie in .work/th once a page has been opened there (tools/dev/serve.py).
import { existsSync, readFileSync } from 'node:fs';
import { geo } from '../../../js/land/frame.js';
import { PROVINCES } from '../../../js/play/hud/thailand.js';
const at = (f) => new URL('../../../' + f, import.meta.url),
  whole = existsSync(at('.work/th/map/index.json')) && existsSync(at('.work/th/land/index.json')),
  read = (f) => JSON.parse(readFileSync(at((whole ? '.work/th/' : 'th/') + f))),
  land = new Set(read('land/index.json').tiles),
  map = read('map/index.json').land,
  none = { land: [], map: [] };
for (const [, name, , lon, lat] of PROVINCES) {
  const [E, N] = geo(lon, lat),
    a = Math.floor((E + 25500) / 5000),
    b = Math.floor((N + 30000) / 5000);
  if (a >= 0 && a < 14 && b >= 0 && b < 11) continue; // Bangkok's own files
  const [A, B] = [a >> 2, b >> 2],
    id = A + '_' + B;
  if (!land.has(id)) none.land.push(name);
  // the first number has a bit for each of the sixteen squares of 5 km
  if (!(((map[id]?.[0] ?? 0) >> ((b & 3) * 4 + (a & 3))) & 1)) none.map.push(name);
}
console.log(whole ? 'The whole country:' : 'Only what is on this disk, which may be samples:');
console.log(none.land.length, 'without land:', none.land.join(', '));
console.log(none.map.length, 'without streets and houses:', none.map.join(', '));
