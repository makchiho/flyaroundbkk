import { readFile } from 'node:fs/promises';
const B = new URL('../../../js/th/transit/', import.meta.url).pathname;
const { readLines } = await import(B + 'lines.js');
const { stretch } = await import(B + 'way.js');
const read = async (n) => {
  const b = await readFile(B + 'data/' + n);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const L = await readLines(read);
export const by = Object.fromEntries(L.map((l) => [l.id, l]));
for (const id of ['namtok']) await by[id].load(read);
export const way = (id, a, b, land = (s, l) => -1.2) => {
  const l = by[id];
  return stretch(l, a, b, (s) => 0.6 + l.raised(s), land).shape;
};
