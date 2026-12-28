// node tools/shore.mjs [data folder] : the shores of data/water.png in steps of 5 cm instead of fractions of a millimetre, into js/land/shore.bin.
// It is the largest file before the first picture; so it is less than half as large. Anew whenever data/water.png is new: data/watercut.png counts
// its corners, which keep their order. Read by js/shore.js.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { table } from '../js/data.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  T = await table(new Response(fs.readFileSync(path.join(process.argv[2] || path.join(root, 'data'), 'water.png')))),
  STEP = 20, // to a metre
  N = T.x.length,
  head = new Uint32Array([STEP, T.r.length, T.n.length, N]),
  // each corner as the way from the one before in its ring, x and y, sorted by weight of the bytes: lowest first
  planes = new Uint8Array(N * 6);
[T.x, T.y].forEach((a, c) => {
  let v = 0;
  for (const n of T.n)
    for (let j = 0, was = 0; j < n; j++, v++) {
      const at = Math.round(a[v] * STEP),
        d = at - was,
        z = d < 0 ? -2 * d - 1 : 2 * d;
      was = at;
      if (z >= 1 << 24) throw new Error('too far');
      for (let b = 0; b < 3; b++) planes[(c * 3 + b) * N + v] = (z >>> (8 * b)) & 255;
    }
  if (v !== N) throw new Error('rings and corners do not agree');
});
const bytes = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength),
  o = zlib.deflateSync(Buffer.concat([head, Uint16Array.from(T.r), Uint16Array.from(T.n), planes].map(bytes)), { level: 9 });
fs.writeFileSync(path.join(root, 'js/land/shore.bin'), o);
console.log(N, 'corners,', o.length, 'bytes');
