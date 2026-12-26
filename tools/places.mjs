// Writes js/th/list.js from the place.js of every folder in js/th, and checks them: node tools/places.mjs
import { readdirSync, existsSync, writeFileSync } from 'node:fs';
const dir = new URL('../js/th/', import.meta.url),
  rows = [];
for (const name of readdirSync(dir).sort()) {
  if (!existsSync(new URL(name + '/place.js', dir)) || !existsSync(new URL(name + '/index.js', dir))) continue;
  const { place } = await import(new URL(name + '/place.js', dir));
  const bad = ['id', 'name', 'local', 'lon', 'lat', 'reach', 'about'].filter((k) => place[k] === undefined);
  if (place.id !== name) bad.push('id is not the name of the folder');
  if (bad.length) (console.error('!!', name, 'lacks:', bad.join(', ')), (process.exitCode = 1));
  if (JSON.stringify(place) !== JSON.stringify(JSON.parse(JSON.stringify(place)))) console.error('!!', name, 'is not plain data');
  if (!place.example) rows.push(place);
}
writeFileSync(
  new URL('list.js', dir),
  `// Every place of the country that is modelled by hand, as plain data: written by node tools/places.mjs from js/th/*/place.js, not by hand.
// The page, the workers that draw the land and the streets, and Node all read it.
export const list = [
${rows.map((r) => '  ' + JSON.stringify(r) + ', // prettier-ignore\n').join('')}];
`,
);
console.log(rows.length, 'places:', rows.map((r) => r.id).join(', '));
