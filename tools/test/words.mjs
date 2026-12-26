// node tools/test/words.mjs : every word the interface asks for is there, in English and in Thai, and none lies about unused
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORDS } from '../../js/play/hud/say.js';
const dir = new URL('../../js/play/', import.meta.url),
  files = [
    ...fs
      .readdirSync(new URL('hud/', dir))
      .filter((f) => f.endsWith('.js'))
      .map((f) => 'hud/' + f),
    'map.js',
    'input.js',
  ],
  all = files.map((f) => [f, fs.readFileSync(new URL(f, dir), 'utf8')]),
  missing = [];
for (const [f, s] of all.filter((q) => q[0] !== 'hud/say.js'))
  for (const [, k] of s.matchAll(/(?:\bt\(\s*|data-t(?:-label)?=\\?"|dataset\.t(?:Label)? = )'?([a-z_]+)(?=['"\\])/g))
    if (!WORDS[k] && !k.endsWith('_')) missing.push(`${k} (${f})`);
assert.deepEqual(missing, [], 'words that are asked for and not there');
// a key that is written twice keeps only its last words, and nobody is told
const keys = [
  ...all
    .find(([f]) => f === 'hud/say.js')[1]
    .split('};')[0]
    .matchAll(/^  (\w+): \[/gm),
].map((m) => m[1]);
assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'words that are there twice'); // prettier-ignore
const thai = /[\u0e01-\u0e3a\u0e40-\u0e7f]/;
for (const [k, w] of Object.entries(WORDS)) {
  assert.ok(Array.isArray(w) && w.length === 2 && w[0] && w[1], `${k}: in both languages`);
  assert.ok(!thai.test(w[0]), `${k}: the English comes first`);
  for (const hole of w[0].match(/\{\w+\}/g) || []) assert.ok(w[1].includes(hole), `${k}: ${hole} is missing in Thai`);
}
const text = all
    .filter(([f]) => f !== 'hud/say.js')
    .map((q) => q[1])
    .join('\n'),
  own = all
    .find(([f]) => f === 'hud/say.js')[1]
    .split('};')
    .slice(1)
    .join('};'),
  idle = Object.keys(WORDS).filter((k) => !new RegExp(`['"\`_]${k}['"\`]|\\b${k}\\b['"]|['"\`,\\s]${k}[:,\\s]`).test(text + own));
console.log('words ok', Object.keys(WORDS).length, idle.length ? 'perhaps unused: ' + idle.join(' ') : '');
