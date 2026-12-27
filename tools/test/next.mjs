// node tools/test/next.mjs: js/next/data still says of the streets next door what the squares of Bangkok say (js/next/index.js), and a square
// fetches no other one
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { fresh } from '../next.mjs';
const data = new URL('../../js/next/data/', import.meta.url),
  made = await fresh();
assert.deepEqual((await readdir(data)).sort(), [...made.keys()].sort(), 'the files: run node tools/next.mjs');
for (const [name, A] of made) {
  const b = inflateSync(await readFile(new URL(name, data)));
  assert(b.equals(Buffer.from(A.buffer)), name + ' is out of date: run node tools/next.mjs');
}
const { tile } = await import('./city.mjs'),
  files = globalThis.fetch,
  asked = [],
  told = [];
console.warn = (...a) => told.push(a.join(' '));
globalThis.fetch = (u) => (asked.push(String(u)), files(u));
const cells = await tile('5_6');
assert(cells.length === 16 && cells.some(([, D]) => D.cars?.some((L) => L.piers?.length)), 'a square with bridges on piers');
assert.deepEqual(asked.filter((u) => /data\/t\d/.test(u)).map((u) => u.split('/').pop()), ['t5_6.png']); // prettier-ignore
assert(
  asked.some((u) => u.endsWith('next/data/1_1.bin')),
  'it asks for the streets next door',
);
assert.deepEqual(told, [], 'and gets them');
console.log('next ok', made.size, 'files');
