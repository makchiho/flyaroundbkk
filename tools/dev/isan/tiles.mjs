// node tools/dev/isan/tiles.mjs [NAME ...]: the land and map tiles round places of js/th, and which of them are not in th/ yet
import { existsSync, readFileSync } from 'node:fs';
import { geo } from '../../../js/land/frame.js';
const root = new URL('../../../', import.meta.url);
const index = (f) => (existsSync(new URL(f, root)) ? JSON.parse(readFileSync(new URL(f, root), 'utf8')) : {});
const land = new Set(index('th/land/index.json').tiles ?? []), map = index('th/map/index.json').land ?? {}; // prettier-ignore
const names = process.argv.slice(2);
if (!names.length) names.push('phanom-rung', 'phimai', 'that-phanom', 'nong-wang', 'pha-sorn-kaew', 'lotus-lake');
const all = new Set();
for (const n of names) {
  const { place: p } = await import(new URL(`js/th/${n}/place.js`, root)), [E, N] = geo(p.lon, p.lat), r = Math.max(2500, p.reach ?? 0); // prettier-ignore
  const A = (e) => Math.floor((e + 25500) / 20000), B = (s) => Math.floor((s + 30000) / 20000), a = (e) => Math.floor((e + 25500) / 5000), b = (s) => Math.floor((s + 30000) / 5000); // prettier-ignore
  const L = [], M = []; // prettier-ignore
  for (let i = A(E - r); i <= A(E + r); i++) for (let j = B(N - r); j <= B(N + r); j++) L.push(`${i}_${j}`);
  for (let i = a(E - r); i <= a(E + r); i++) for (let j = b(N - r); j <= b(N + r); j++) M.push([i, j]);
  const has = ([i, j]) => { const c = map[`${i >> 2}_${j >> 2}`]; return !!c && !!((c[0] >> ((i & 3) + 4 * (j & 3))) & 1); }; // prettier-ignore
  L.forEach((t) => all.add(t));
  console.log(`${n}: E ${Math.round(E)} N ${Math.round(N)}, stands in land ${A(E)}_${B(N)}; land ${L.map((t) => t + (land.has(t) ? '' : ' (missing)')).join(', ')}; map ${M.map((t) => t.join('_') + (has(t) ? '' : '*')).join(' ')}`); // prettier-ignore
}
console.log(`all land tiles: ${[...all].join(' ')}   (* or (missing): not in th/ yet)`);
